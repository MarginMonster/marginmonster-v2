// AN ACTED ANIME THAT FLOWS (2026-11-29 — the owner: "Acted anime is rough and doesn't 'flow' much like an actual cartoon").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DRAWN_CAMERA_LEAD, KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";
import * as st from "../app/lib/acted-staging.ts";

const read = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p), "utf8").replace(/\r\n/g, "\n");

test("a drawn clip's people ACT and its camera glides — a live-action clip and a 3D cartoon are told what they were", () => {
  const d = clipRules({ cartoon: true, sing: false, drawn: "1990s hand-painted cel anime" });
  for (const note of [d.look, d.lookTight]) {
    assert.ok(note.startsWith("Keep EVERYONE and the setting EXACTLY as in the starting image"));
    assert.ok(note.includes("The speakers hold their places and") && /hair and clothes stir/.test(note));
    assert.ok(!/Nobody moves except/.test(note));
  }
  assert.ok(d.steady.startsWith(`${DRAWN_CAMERA_LEAD} — level, no rotation, tilt or flip, and nobody leaves the frame.`));
  assert.ok(d.steady.includes("The ONLY audio is the spoken voice and faint room tone — no music or sound effects."));
  assert.ok(!d.steady.includes("LOCKED"));
  assert.ok(/linework stays clean and steady in every frame/.test(d.style) && /never 3D/.test(d.style));
  const c = clipRules({ cartoon: true, sing: false });
  assert.ok(c.steady.startsWith("The camera stays LOCKED and level") && /Nobody moves except natural talking/.test(c.look));
  assert.ok(clipRules({ cartoon: false, sing: false }).steady.startsWith("The camera stays LOCKED and level"));
  // (a SUNG drawn film keeps the sung camera's own audio rule)
  assert.ok(clipRules({ cartoon: true, sing: true, drawn: "x" }).steady.includes("Keep ONLY the sung vocal"));
});

test("it still fits what the engine reads", () => {
  const d = clipRules({ cartoon: true, sing: false, drawn: "1990s hand-painted cel anime" });
  const voice = "x".repeat(1500);
  const { prompt } = fitClipPrompt({ voice, voiceDesc: "", ...d });
  assert.ok(prompt.length <= KLING_PROMPT_MAX);
  assert.ok(prompt.includes(DRAWN_CAMERA_LEAD), "the camera rule is never the part given up");
});

test("a staging's own camera takes the place of the glide, as it does of the locked camera", () => {
  assert.equal(st.DRAWN_CAMERA_LEAD, DRAWN_CAMERA_LEAD, "the two files say the same words");
  const src = read("app", "lib", "acted-staging.ts");
  assert.ok(src.includes("steady.includes(CAMERA_LOCKED) ? steady.replace(CAMERA_LOCKED, camera) : steady.replace(DRAWN_CAMERA_LEAD, camera)"));
  assert.ok(!src.includes("base.steady.replace(CAMERA_LOCKED"), "every staging goes through cameraOf");
});

test("the drawn master: a feature anime's line, light and painted place — and nothing written in it", () => {
  assert.ok(/crisp, confident ink linework/.test(st.DRAWN_FILM) && /rim light/.test(st.DRAWN_FILM) && /hand-painted in rich detail/.test(st.DRAWN_FILM));
  assert.ok(!/demon|slayer|ufotable|ghibli|piece/i.test(st.DRAWN_FILM), "a quality, never somebody's show");
  assert.ok(/NO lettering anywhere in the place/.test(st.DRAWN_NO_WRITING));
  const p = st.stagedTwoShot({ staging: "levels", cartoon: true, setting: "a ramen bar at night", personA: "OMAR", personB: "MEI", act: "she slides the box across", mood: "", look: "", consistency: "", roomNote: "", faceNote: "", thingNote: "", comp: "vertical 9:16", drawn: "1990s cel anime" } as Parameters<typeof st.stagedTwoShot>[0]);
  assert.ok(p.includes(st.DRAWN_FLAT) && p.includes(st.DRAWN_FILM) && p.includes(st.DRAWN_NO_WRITING) && p.includes("both faces turned toward us and readable"));
  const img = read("app", "lib", "image-generation.server.ts");
  assert.ok(img.includes("`${DRAWN_FLAT} ${DRAWN_FILM} Both faces turned toward us, ${comp}, ${DRAWN_NO_WRITING}, no watermark.`"));
});

test("a drawn film is a NEW CAMERA on every shot in a place, cut straight — a live-action film chains as it did", () => {
  const src = read("app", "lib", "film-dialogue.server.ts");
  assert.ok(src.includes("} else if (sinceAnchor >= ANCHOR_EVERY || (drawn && i > 0 && (!!prevFrameUrl || tr === \"angle\"))) {"));
  assert.ok(src.includes("const ANCHOR_EVERY = 8;"));
  assert.ok(src.includes("const ang = drawn ? (i === treatment.scenes.length - 1 ? DRAWN_ANGLES[3] : DRAWN_ANGLES[anchorCount++ % DRAWN_ANGLES.length]) : ANCHOR_ANGLES[anchorCount++ % ANCHOR_ANGLES.length];"), "…and it ends on the close one");
  assert.equal(src.split("softSeams.add(i); if (drawn) hardSeams.add(i);").length - 1, 2, "a written angle and a dealt one: both cut straight");
  const angles = src.slice(src.indexOf("const DRAWN_ANGLES = ["), src.indexOf("const DRAWN_SAME"));
  assert.equal((angles.match(/^\s+"/gm) || []).length, 5);
  assert.ok(!/over-the-shoulder|from behind/.test(angles), "never an angle that turns a face away");
  assert.ok(!/low angle|from (?:slightly )?above|nearer to whoever/.test(angles.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n")), "framings only: an angle that re-poses somebody drew a standing man kneeling");
  assert.ok(src.includes("Nobody has knelt, crouched, sat down, stood up or changed sides"));
  assert.ok(src.includes("both faces turned toward us; no lettering anywhere."));
  assert.ok(/push-in toward the middle of the picture, everybody staying whole inside the frame$/.test(DRAWN_CAMERA_LEAD), "a push-in toward the speaker slid the other one out of the frame");
});
