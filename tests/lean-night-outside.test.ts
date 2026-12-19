// THE LAUNDROMAT, ROUND 2 (12-19, "Spin Cycle Visitor" — the film, frame by frame): the idea said "late at night" and the room
// was drawn by day; the dryer door's close-up, sent nobody, cut to the whole laundromat with the two who were folding gone; and
// THE KEEPER, told "outside on the sidewalk, through the glass", stood inside in front of the window.
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyPlaceVisual, guidePrompt, leanCalls, oneShotLine, outsideSightOf, timeSentence } from "../app/lib/lean-scenes.ts";
import { lightIn } from "../app/lib/film-length.ts";

const PEOPLE = [
  { name: "DANIEL", id: "own-daniel", look: "a heavyset bearded man in a trucker cap and a grey hoodie" },
  { name: "MEI", id: "mei" },
  { name: "THE KEEPER", id: "keeper", creature: true },
];
const WHERE = "Laundromat: folding table, a row of dryers along the back wall, front glass window, bright buzzing lights";
const SCRIPT = [
  { visual: "Wide: DANIEL and MEI stand at a folding table in the middle of the laundromat, both facing the table, folding towels.", caption: "MEI: Thirds? Seriously? Who folds like that?", where: WHERE, secs: 4 },
  { visual: "Close on the door of one dryer in the row along the back wall. It slowly swings open by itself and stops.", where: WHERE, secs: 3 },
  { visual: "Medium: DANIEL and MEI stand frozen at the folding table, both staring at the open dryer.", caption: "DANIEL: I shut that. I know I did.", where: WHERE, secs: 4 },
  { visual: "Wide from inside, through the front glass: THE KEEPER stands alone on the empty sidewalk outside under a streetlight, perfectly still.", where: WHERE, secs: 3 },
  { visual: "Medium: DANIEL turns and looks at the front window. The sidewalk beyond the glass is empty.", caption: "DANIEL: Mei, there's nothing out there...", where: WHERE, secs: 3 },
  { visual: "Wide: THE KEEPER stands at the end of the row of dryers, jaw hanging open. DANIEL and MEI at the folding table clutch each other and scream.", where: WHERE, secs: 3 },
];
const IDEA = "daniel and mei fold clothes in an empty laundromat late at night. a dryer door swings open by itself.";
const env = (k: string, v: string | undefined, f: () => void): void => {
  const was = process.env[k];
  if (v === undefined) delete process.env[k]; else process.env[k] = v;
  try { f(); } finally { if (was === undefined) delete process.env[k]; else process.env[k] = was; }
};

test("the idea's night reaches every take and the room's picture — and a place that says its own time keeps it", () => {
  const calls = leanCalls({ scenes: SCRIPT, people: PEOPLE, genre: "horror", targetSeconds: 20, topic: IDEA } as never);
  assert.ok(calls.length >= 4);
  for (const c of calls) {
    assert.equal(c.light, "night");
    assert.match(guidePrompt(c, "horror"), /^WHERE: @Image1 is Laundromat at night\. Keep the room exactly as in the picture\.$/m);
  }
  const ask = emptyPlaceVisual(calls[0].where, calls[0].light);
  assert.match(ask, /It is night: any window or glass door shows only the dark outside, a streetlight at most, and the place's own lights are on\./);
  // (the WHERE already says it: said once, never twice)
  assert.equal(timeSentence("Basement at night: concrete floor, one bare bulb", "night"), "");
  // (no time anywhere: nothing added, the WHERE line as it was)
  const plain = leanCalls({ scenes: SCRIPT.map((s) => ({ ...s, visual: s.visual.replace(/ under a streetlight/, "") })), people: PEOPLE, genre: "horror", targetSeconds: 20, topic: "they fold clothes" } as never);
  for (const c of plain) {
    assert.equal(c.light, undefined);
    assert.match(guidePrompt(c, "horror"), /^WHERE: @Image1 is Laundromat\. Keep the room exactly as in the picture\.$/m);
  }
  assert.doesNotMatch(emptyPlaceVisual(WHERE), /It is night|daytime/);
  // (the place's own shots outrank the idea: a morning written into the shot is day)
  const morning = leanCalls({ scenes: [{ ...SCRIPT[0], visual: `${SCRIPT[0].visual} Morning sun comes in the front window.` }, SCRIPT[1]], people: PEOPLE, genre: "horror", targetSeconds: 8, topic: IDEA } as never);
  assert.equal(morning[0].light, "day");
  // (furniture is never a time: a nightstand is not night)
  assert.equal(lightIn("Bedroom: a bed, a nightstand, a lamp"), "");
  env("LEAN_TIME_OF_DAY", "off", () => {
    const off = leanCalls({ scenes: SCRIPT, people: PEOPLE, genre: "horror", targetSeconds: 20, topic: IDEA } as never);
    for (const c of off) assert.equal(c.light, undefined);
  });
});

test("a take sent nobody is one continuous shot that never shows the rest of the room; a creature's own take never cuts", () => {
  const calls = leanCalls({ scenes: SCRIPT, people: PEOPLE, genre: "horror", targetSeconds: 20, topic: IDEA } as never);
  const door = calls.find((c) => !c.elements.length && c.shots.some((s) => s.index === 1));
  assert.ok(door, "the dryer door's take is sent nobody");
  assert.match(guidePrompt(door!, "horror"), /\nOne continuous shot, no cuts: the camera stays on it and never shows the rest of the room\.\n/);
  const people = calls.filter((c) => c.elements.some((p) => !p.creature));
  for (const c of people) assert.equal(oneShotLine(c), "");
  env("LEAN_ONE_SHOT", "off", () => assert.equal(oneShotLine(door!), ""));
});

test("the creature seen outside through the glass starts on a picture drawn with it there — never a dryer's window or a door", () => {
  const calls = leanCalls({ scenes: SCRIPT, people: PEOPLE, genre: "horror", targetSeconds: 20, topic: IDEA } as never);
  const out = calls.map((c) => outsideSightOf(c)).filter(Boolean);
  assert.equal(out.length, 1, "only the sidewalk shot");
  assert.equal(out[0]!.thing.id, "keeper");
  assert.match(out[0]!.words, /on the empty sidewalk outside/);
  const keeperAlone = calls.find((c) => outsideSightOf(c))!;
  assert.match(guidePrompt(keeperAlone, "horror"), /\nOne continuous shot, no cuts\.\n/);
  // (inside: its face in the round window of a dryer; a hallway beyond a door; the people's own take — none of them)
  const keeper = PEOPLE[2];
  const shot = (visual: string) => ({ elements: [keeper], shots: [{ index: 0, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: visual, plain: visual, shows: ["KEEPER"] }] }) as never;
  assert.equal(outsideSightOf(shot("Close on the round dryer window: @Element1's face fills the glass from inside the drum.")), null);
  assert.equal(outsideSightOf(shot("@Element1 stands in the hallway outside the bedroom door, still.")), null);
  assert.ok(outsideSightOf(shot("Through the kitchen window: @Element1 stands in the yard by the fence, staring in.")));
  assert.equal(outsideSightOf({ elements: [PEOPLE[1], keeper], shots: [{ index: 0, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: "x", plain: "@Element2 stands outside on the sidewalk beyond the glass.", shows: [] }] } as never), null);
  env("LEAN_OUTSIDE_FRAME", "off", () => assert.equal(outsideSightOf(keeperAlone), null));
});
