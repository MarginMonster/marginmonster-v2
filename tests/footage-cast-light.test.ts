/* LIT BY THE PLACE, NEVER BY THE PORTRAIT (2026-12-13 — the owner: "These two … don't match the lighting of the scene.
 * They read as pasted in"). The scene still copied the portrait's studio light with the identity. Test draws (four
 * cases, old vs new): the new words on the strongest model put the figure in the room's light, its colour and its
 * shadow. Every still somebody cast is in is told so, drawn on the strongest model, looked at once, and redrawn once. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAST_LIT_QUESTION, castHeld, castLitFix, placeLightWords, readCastLit, seenSmallFilter } from "../app/lib/footage-cast.ts";
import { footageScenePrompt } from "../app/lib/footage-film.ts";
import { takeStillPrompt } from "../app/lib/take.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the portrait gives only WHO; the light is the place's, named; the pasted-in looks are refused by name", () => {
  const h = castHeld("the second reference image", placeLightWords({ camera: "house", tod: "night" }));
  for (const s of ["gives ONLY who it is: never its light, its colours, its exposure or its background", "ITS LIGHT COMES ONLY FROM THIS PLACE: the security camera's own infrared night vision", "BUT IT MUST READ: it is clearly visible at a glance even when the picture is small", "Never lost in black, never a faint grey smudge", "take the place's colour cast", "casts a shadow where it touches the floor", "Never studio light, never an even front light, never a rim light", "greyer than the walls", "a pale face under a warm lamp is warm-pale"]) assert.ok(h.includes(s), s);
  assert.ok(castHeld().startsWith("It is EXACTLY the one in the reference image") && castHeld().includes("ITS LIGHT COMES ONLY FROM THIS PLACE."));
});

test("the light of each place: infrared at night on a house camera, else the time of day's own", () => {
  assert.match(placeLightWords({ camera: "house", tod: "night" }), /infrared night vision — black and white only/);
  assert.match(placeLightWords({ camera: "house" }), /infrared/);
  assert.doesNotMatch(placeLightWords({ camera: "house", tod: "night", ir: false }), /infrared/);
  assert.match(placeLightWords({ camera: "house", tod: "day" }), /daylight/);
  assert.match(placeLightWords({ camera: "phone", tod: "night" }), /lamps, or the one weak light there is/);
  assert.match(placeLightWords({ camera: "phone", tod: "evening" }), /evening light/);
  assert.equal(placeLightWords({ camera: "phone" }), "");
});

test("every still a cast figure is in is told: the film's moment, one take, the house camera", () => {
  const o = { kind: "scare" as const, camera: "phone" as const, aspect: "9:16" as const, place: "A TEST hallway.", thing: "a TEST pale woman", filmer: "" };
  const light = placeLightWords({ camera: "phone", tod: "night" });
  const two = footageScenePrompt(o, { still: "A TEST hallway; she waits in the far doorway.", seen: true }, 2, { on: true, light });
  assert.ok(two.includes(castHeld("the second reference image", light)));
  assert.ok(takeStillPrompt({ still: "A TEST hallway; she stands in the far doorway, facing the phone.", genre: undefined } as never, "9:16", true, light).includes(castHeld("the reference image", light)));
  const srv = src("../app/lib/footage-film.server.ts"), house = src("../app/lib/house-take.server.ts"), take = src("../app/lib/take.server.ts");
  assert.ok(srv.includes("light: placeLightWords({ camera, tod, ir: opts.ir })"));
  assert.ok(house.includes('castHeld("the second reference image", placeLightWords({ camera: "house", tod: o.tod, ir }), pose)'));
  assert.ok(take.includes("pictured ? placeLightWords({ camera }) : \"\"") && take.includes("!!pictured, \"[take] the scene:\", { castIn: !!castFig, cast: castFig, record: (c) => castCheck.push(c), seen: { look: camera }, marks: true, ...(pose?.hidesFace ? { backView: true } : {}), ...(pose ? { pose } : {}), ...(castFig && pictured && AVATAR_BY_ID[castFig.id]?.continuity ? { signature: castSignature(AVATAR_BY_ID[castFig.id]?.continuity, !!pose?.hidesFace) } : {}) });"), "one take: the strongest model with somebody cast");
  assert.ok(house.includes("!!o.best || castIn, `[house-take] ${what}:`, { castIn, cast, record: (c) => castChecks.push(c), seen: { look: \"house\", ir }, ...(backView ? { backView: true } : {}), ...(pose ? { pose } : {}), ...(signature ? { signature } : {}) });"));
});

test("THE LOOK: one question, read; pasted → one redraw with the reason, never a loop; no figure → no look", () => {
  assert.match(CAST_LIT_QUESTION, /PASTED IN/);
  assert.deepEqual(readCastLit('{"pasted": true, "why": "She is lit evenly from the front while the doorway is dark."}'), { pasted: true, visible: true, posed: true, signed: true, marked: false, why: "She is lit evenly from the front while the doorway is dark.", missing: [] });
  assert.deepEqual(readCastLit('Sure: {"pasted": false, "why": "matches"}'), { pasted: false, visible: true, posed: true, signed: true, marked: false, why: "matches", missing: [] });
  // (2026-12-13 — the figure LOST IN THE DARK: a second question, of the still as it is seen — small, through the camera's look)
  assert.match(CAST_LIT_QUESTION, /480 pixels wide/); assert.match(CAST_LIT_QUESTION, /"visible"/);
  assert.deepEqual(readCastLit('{"pasted": false, "visible": false, "why": "a grey smudge in a black doorway"}'), { pasted: false, visible: false, posed: true, signed: true, marked: false, why: "a grey smudge in a black doorway", missing: [] });
  assert.ok(castLitFix("too dark", true, false).includes("lost in the dark") && castLitFix("too dark", true, false).includes("MORE of it reaches them") && !castLitFix("too dark", true, false).includes("pasted"));
  assert.match(seenSmallFilter("vhs"), /^scale=352:-2.*scale=480:-2/); assert.match(seenSmallFilter("house"), /^hue=s=0/); assert.equal(seenSmallFilter("phone"), "scale=480:-2:flags=bilinear");
  assert.equal(readCastLit("no idea"), null);
  assert.ok(castLitFix("too bright").includes("(too bright)") && castLitFix("").startsWith("THE LAST PICTURE WAS WRONG"));
  const take = src("../app/lib/take.server.ts");
  const fn = take.slice(take.indexOf("export async function drawClothed("), take.indexOf("/** THE LOOK FOR A FIGURE PASTED IN"));
  assert.equal(fn.split("castLitLook(").length - 1, 3, "the first, the kept redraw (for its pose), the third");
  assert.equal(fn.slice(0, fn.indexOf("} else if (look.marks || look.entrance)")).split("await drawPicture(").length - 1, 3, "three stills at most");
  assert.ok(fn.includes("const fixed = lit && (lit.pasted || lost) ? `${input.prompt} ${castLitFix(lit.why, lost, lit.pasted, back)}` : input.prompt;"), "the redraw is told why");
  assert.ok(fn.includes("castLitLook(url, await seenSmall(drawn, look.seen), back, look.pose, look.signature, !!look.marks, colouring)") && fn.includes("if (lit?.pasted || lost || misposed || unsigned || unlike || stamped || doubled) {"), "a lost figure is redrawn too — the same one redraw");
  assert.ok(fn.includes("if (look.castIn) {"), "only when somebody cast is in it");
});

test("THE TAKE: the second picture is who, never the light — she stays lit as in the first", () => {
  assert.ok(src("../app/lib/take.ts").includes("${ref} is the place, everyone in it and the light; ${fig} is only who ${pron} is — never ${her} light, colours or background: ${pron} stays lit exactly as in ${ref}."));
});
