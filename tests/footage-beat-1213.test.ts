// 2026-12-13, POV "The Corridor" (Crook, 83e965f3): the first frame was a true back view, but she never turned her head —
// the timed beat sat last, behind rules that hold things as they are; from behind her neck was upright, her arms ordinary;
// the kept redraw's beam shrank to a small oval.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { timedBeatOf, oneChangeLine, beatsUnclocked, TIMED_START_SHARE } from "../app/lib/timed-beat.ts";
import { oneTakePrompt, carriedPrompt, POV_WALK, TAKE_PROMPT_MAX, CHANGES_STAY } from "../app/lib/take.ts";
import { castSignature, heldSignature } from "../app/lib/figure-pose.ts";
import { withStopPoint } from "../app/lib/stop-point.ts";
import { PREVIEW_STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

const src = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const LINE = "I walk slowly down the abandoned TEST corridor, my flashlight reaching the far end where a gaunt woman stands with her back to the camera, facing the wall; at about 6 seconds she slowly turns her head to look at it, and the shot ends holding on her turned face.";
const IDEA = "A gaunt woman stands at the far end, back to the camera, facing the wall. At about 6 seconds she slowly turns her head.";
const crook = PREVIEW_STOCK_CHARACTERS.find((c) => c.id === "crook")!;

test("a timed action is found, and started early enough to finish on screen", () => {
  const b = timedBeatOf([LINE], 10)!;
  assert.equal(b.said, 6);
  assert.equal(b.at, Math.round(10 * TIMED_START_SHARE));
  assert.equal(b.words, "she slowly turns her head to look at it, and the shot ends holding on her turned face");
  assert.equal(timedBeatOf(["at about 2 seconds the door creaks open slowly"], 10)!.at, 2);
  assert.equal(timedBeatOf(["she stands still"], 10), null);
  // a clock of second ranges that add up to the take: the walk bounded, the action, what it comes to — held from 70%
  assert.equal(oneChangeLine(b, true, 10, true), "THE ONE THING THAT CHANGES, plainly, on screen, on this clock: 0 to 4 seconds, the view walks closer, and by 4 seconds it has STOPPED, a few steps away; 4 to 7 seconds, she slowly turns her head to look at it, and the shot ends holding on her turned face — ONLY THE HEAD turns, slowly, over the shoulder; the body keeps facing the way it faced, never turning round; 7 to 10 seconds, the face is turned to the camera, SEEN, and held. The starting pose is the FIRST FRAME only — nothing below stops this.");
  assert.match(oneChangeLine(b, false, 10, false), /0 to 4 seconds, everything is as the first frame has it; .* 7 to 10 seconds, it is done, and what it came to is held\./);
  assert.match(oneChangeLine(b, false, 12, false), /0 to 4 seconds.*4 to 8 seconds.*8 to 12 seconds/);
});

test("the beats lose the lifted action — clock and words — once", () => {
  const b = timedBeatOf([LINE], 10)!;
  assert.deepEqual(beatsUnclocked(["she stands still", "at about 6 seconds she slowly turns her head to look at it, and the shot ends holding on her turned face"], b), ["she stands still", "the one thing above goes on."]);
  assert.deepEqual(beatsUnclocked(["at 3 seconds the light flickers"]), ["the light flickers"]);
});

const TAKE = () => ({ who: "the gaunt woman", still: "The flashlight beam runs down the TEST corridor to its far end, where a gaunt woman stands with her back to the camera, facing the wall.", seconds: 10, tod: "night", genre: "scare", sound: "footsteps on tile",
  beats: withStopPoint(["the view walks slowly down the corridor toward her; she stands motionless, back to the camera", "the view keeps walking closer; she does not move", "at about 6 seconds she slowly turns her head to look at it, and the shot ends holding on her turned face"], IDEA, "the figure") }) as never;

test("THE take direction: the change right after the opening, before every rule; whole; under the cap", () => {
  const keeps = castSignature(crook.continuity, true);
  const p = oneTakePrompt(TAKE(), "pov", "<<<image_1>>>", { asIs: "a gaunt woman at the far end, back to the camera", seen: true, opening: true, there: true, faceHidden: true, line: LINE, keeps });
  assert.ok(p.length <= TAKE_PROMPT_MAX, String(p.length));
  const change = p.indexOf("THE ONE THING THAT CHANGES");
  assert.ok(change > p.indexOf("It starts on the first frame") && change < p.indexOf("0 to "), "after the opening, before the time line");
  assert.ok(change < p.indexOf("WHO THEY ARE NEVER CHANGES") && change < p.indexOf("HELD THE WHOLE TAKE"), "before the constants");
  assert.match(p, /4 to 7 seconds, she slowly turns her head to look at it, and the shot ends holding on her turned face — ONLY THE HEAD turns, slowly, over the shoulder; the body keeps facing the way it faced, never turning round; 7 to 10 seconds, the face is turned to the camera, SEEN, and held/);
  assert.ok(!/0 to 3 seconds:/.test(p), "the thirds give way to the clock");
  assert.equal(p.split("slowly turns her head").length - 1, 1, "said once");
  assert.ok(p.endsWith("No voice, no music."), "the end is never cut");
  assert.ok(p.includes(heldSignature(keeps, 10)), "the signature, whole — held on the clock");
  // the rules never forbid it
  assert.ok(!/above anything before it/.test(p));
  assert.match(POV_WALK, /Whoever is ahead stays there, moving only as the words have them; the view halts on the clock below\./);
});

test("a carried moment says it too, right after its opening", () => {
  const p = carriedPrompt(TAKE(), "pov", "<<<image_1>>>", { asIs: "a gaunt woman at the far end", seen: true, there: true, line: LINE });
  assert.ok(p.indexOf("THE ONE THING THAT CHANGES") < p.indexOf("AS IT STANDS"));
  assert.ok(p.length <= TAKE_PROMPT_MAX);
});

test("squeezed, the rule a timed action already says goes before a word of the beats", () => {
  const long = { ...(TAKE() as object), still: "x", beats: ["a ".repeat(140) + "end", "b ".repeat(140) + "end", "at about 6 seconds she slowly turns her head toward the camera and holds"] } as never;
  const p = oneTakePrompt(long, "pov", "<<<image_1>>>", { asIs: "y ".repeat(200), seen: true, opening: true, there: true, faceHidden: true, keeps: castSignature(crook.continuity, true) });
  assert.ok(p.length <= TAKE_PROMPT_MAX);
  assert.ok(!p.includes(CHANGES_STAY));
  assert.match(p, /THE ONE THING THAT CHANGES/);
});

test("the stop-point limits WHERE only", () => {
  const b = withStopPoint(["one", "two", "three"], IDEA, "the figure");
  assert.match(b[2], /WHERE IT ENDS, as the idea says: the figure stops at the far end and does not come closer, and is still there in the last frame — doing there whatever the words have the figure do\./);
});

test("the body's signature shows from behind; only the face is waived — in the still and the take", () => {
  const back = castSignature(crook.continuity, true);
  assert.match(back, /^ALWAYS, EVERY FRAME, EVEN FROM BEHIND \(the body shows it from any side\): her limbs, which are far too long, and her neck, bent hard to one side/);
  assert.match(back, /only the face may be hidden\.$/);
  assert.match(castSignature(crook.continuity), /^ALWAYS, EVERY FRAME, whatever they do:/);
  const ff = src("app/lib/footage-film.server.ts");
  assert.match(ff, /const sig = pictured && !as && d\.seen \? castSignature\(AVATAR_BY_ID\[pictured\.id\]\?\.continuity, !!pose\?\.hidesFace\) : "";/);
  assert.match(ff, /const prompt = sig \? `\$\{scene\} \$\{sig\}` : scene;/);
  const ts = src("app/lib/take.server.ts");
  assert.match(ts, /const faceHidden = !!opts\.carried\?\.there && !!poseFrom\(take\.still, take\.beats\[0\], opts\.carried\?\.line, opts\.idea\)\?\.hidesFace;/);
  assert.match(ts, /castSignature\(AVATAR_BY_ID\[castFig\.id\]\?\.continuity, !!pose\?\.hidesFace\)/);
});

test("every redraw says the camera's own light right after the pose — the POV's tall pool", () => {
  const ts = src("app/lib/take.server.ts");
  assert.match(ts, /\$\{look\.light \? `\$\{look\.light\} ` : ""\}`;/);
  assert.match(src("app/lib/footage-film.server.ts"), /\.\.\.\(camera === "pov" && aspect === "9:16" \? \{ light: POV_TALL_LIGHT \} : \{\}\)/);
});

test("the film's line reaches the take; ?timing shows each moment's steps", () => {
  assert.equal(src("app/lib/footage-film.server.ts").split('line: film.moments[i]?.line || ""').length - 1, 2);
  assert.match(src("app/routes/web.archive.tsx"), /castCheck: x\.castCheck \?\? null, steps: x\.steps \?\? null, rollLog: x\.rollLog \?\? null/);
});
