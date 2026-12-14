import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FEAR_CAMS, FEAR_DEFAULT, FEAR_LEVELS, FEAR_TAKE, JUMP_WRITER, STING_LIMIT, fearLevelOf, fearOf, fearWriterLines, jumpClock, stingMix } from "../app/lib/scare-dial.ts";
import { optionRows } from "../app/lib/footage-options.ts";
import { fearTakeLines } from "../app/lib/take.ts";
import { houseScarePrompt, houseScare } from "../app/lib/house-cam.ts";
import { footageOptsOf, footageOptsPayload } from "../app/lib/footage-film.ts";
import { UI_DICT } from "../app/lib/ui-i18n-dict.ts";

/* THE SCARY METER AND THE JUMPSCARE (the owner 2026-12-13: "We need a Scary meter on these, and or Jumpscare toggle. Where
 * the creature speeds towards camera and inhuman rate"). One control on all six "More horror" makers. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("three stops, Scary to start; an old POV 1–5 reads onto them; the jump is off unless asked — or the idea asks", () => {
  assert.deepEqual(FEAR_LEVELS, ["uneasy", "scary", "terrifying"]);
  assert.equal(FEAR_DEFAULT, "scary");
  assert.deepEqual([fearLevelOf(undefined), fearLevelOf("terrifying"), fearLevelOf("1"), fearLevelOf(3), fearLevelOf("5"), fearLevelOf("purple")], ["scary", "terrifying", "uneasy", "scary", "terrifying", "scary"]);
  assert.deepEqual(fearOf("uneasy", undefined, "she stands at the end of the hall"), { level: "uneasy", jump: false });
  assert.equal(fearOf("scary", "1").jump, true);
  assert.equal(fearOf("scary", "0", "and then a jumpscare").jump, true, "the idea's own words turn it on");
  assert.equal(fearOf("scary", "0", "she rushes at the camera").jump, true);
});

test("ONE row, the same on all six makers, last — right above REC", () => {
  for (const [cam, bell] of [["phone", false], ["camcorder", false], ["house", false], ["house", true], ["vhs", false], ["pov", false]] as const) {
    const rows = optionRows(cam, bell);
    assert.equal(rows[rows.length - 1], "fear", `${cam}${bell ? " doorbell" : ""}`);
  }
  assert.ok(!optionRows("bodycam").includes("fear"));
  assert.deepEqual([...FEAR_CAMS].sort(), ["camcorder", "house", "phone", "pov", "vhs"]);
  // every new word in five languages
  for (const lang of ["es", "fr", "de", "zh", "ur"] as const) for (const w of ["Uneasy", "Scary", "Terrifying", "Jumpscare", "How scary", "Off", "On"]) assert.ok(UI_DICT[lang]?.[w], `${lang}: ${w}`);
  const page = src("../app/routes/web.found-footage.tsx");
  assert.ok(page.includes('if (row === "fear") return (') && page.includes('<Chips name="jump" label={t("Jumpscare")}'));
  assert.ok(!page.includes('type="range" min={POV_SCARY_MIN}'), "the POV's own slider is gone: one control everywhere");
  assert.ok(page.includes('fear: form.get("fear"), jump: form.get("jump"),'));
});

test("the fields ride the job: the form → the options → the queue → the writer and the take", () => {
  const o = footageOptsOf("phone", { fear: "terrifying", jump: "1" } as never);
  assert.deepEqual(o.fear, { level: "terrifying", jump: true });
  assert.deepEqual({ f: footageOptsPayload("phone", o, {}).takeFear, j: footageOptsPayload("phone", o, {}).takeJump }, { f: "terrifying", j: true });
  assert.equal(footageOptsOf("bodycam", { fear: "terrifying" } as never).fear, undefined);
  assert.ok(src("../app/lib/job-queue.server.ts").includes('fear: ck("takeFear"), jump: payload.takeJump === true,'));
  assert.deepEqual(fearWriterLines({ level: "uneasy", jump: true }).length, 2);
  assert.match(JUMP_WRITER, /from exactly where it already is/);
  assert.match(JUMP_WRITER, /with children there it goes at the camera only/);
  // the jump only on the film's last take; the sting with it
  const srv = src("../app/lib/footage-film.server.ts");
  assert.ok(srv.includes("jump: fOpts.fear.jump && i === film.moments.length - 1"));
  assert.ok(srv.includes("sting: jumpClock(film.moments[i].seconds || fOpts.seconds, { camera }).at"));
});

test("the rush on the clock: 2–3 s from the end, 0.6 s long, from where they are, filling the frame; fixed stays bolted, held jerks back", () => {
  const ten = jumpClock(10, { camera: "phone", who: "The Neighbour" });
  // (a hand-held rush starts 2.5 s from the end — 2026-12-14, "End of the Hallway": the face held only half a second)
  assert.deepEqual([ten.at, ten.hit], [7.5, 8.3]);
  // (2026-12-14, Layer 2: never a run — a wrong movement, said first; the stillness before it after)
  assert.match(ten.line, /^THE JUMPSCARE at 7\.5 seconds: The Neighbour does NOT run: head dead level, locked on the lens, the body lurching at it in sudden jerks, each one far closer, limbs snapping into place a beat late, elbows at wrong angles, from where they are, in this same frame, the same room behind — never a cut, never just appearing at the lens; 8\.3 to 10 seconds their WHOLE FACE FILLS THE FRAME, forehead to chin, both eyes, never closer, held, readable, never blown white; the camera jerks back in the hand, no cut\. Before it: 0 to 6\.8 seconds exactly as written, every action done plainly, where they stand and the way they face held; at 6\.8 seconds DEAD still, and the head snaps to the other side\. The same look through the rush\.$/);
  assert.match(jumpClock(10, { camera: "house" }).line, /the camera stays bolted, the frame never moves/);
  assert.match(jumpClock(8, { camera: "vhs", kids: true }).line, /^THE JUMPSCARE at 5\.5 seconds: .* Only at the camera — nobody else is touched\./);
  assert.match(jumpClock(12, { camera: "pov" }).line, /the view jerks back/);
  assert.deepEqual(fearTakeLines(undefined, 10, "phone", "It", false), []);
  assert.deepEqual(fearTakeLines({ level: "scary", jump: false }, 10, "phone", "It", false), [], "Scary is what the makers did before");
  assert.equal(fearTakeLines({ level: "uneasy", jump: false }, 10, "phone", "It", false)[0], FEAR_TAKE.uneasy);
});

test("the house take says it and still fits; the ready-made card keeps its end", () => {
  const bed = houseScare("overbed")!;
  const p = houseScarePrompt(bed, "<<<image_1>>>", { ir: true, seconds: 15, fear: { level: "terrifying", jump: true } });
  assert.ok(p.length <= 2400 && p.endsWith("No voice at all. No music."), `${p.length}`);
  assert.ok(p.includes("THE JUMPSCARE at 13 seconds:") && p.includes("Before it: 0 to 12.3 seconds exactly as written") && p.includes("the camera stays bolted"));
  // (the meter's own line is kept while it fits — on a long ready-made card with a jump it goes before the card's own
  //  actions and end: "The Back Door (2)" lost its feet-wipe when the actions went first)
  assert.ok(typeof FEAR_TAKE.terrifying === "string");
});

test("the sting: mixed in at the rush, under the peak ceiling; a take with no sound gets none", () => {
  const m = stingMix("st0", 7.6, "ast");
  assert.ok(m.includes("adelay=7600|7600") && m.includes(`alimiter=limit=${STING_LIMIT}`) && m.endsWith("[ast]"));
  assert.ok(STING_LIMIT <= 0.9);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes('const stung = typeof sting === "number" && Number.isFinite(sting) && hasAudioStream(inPath);'));
});
