// THE LAUNDROMAT, ROUND 2 (12-19, "Spin Cycle Visitor" — the film, frame by frame): the idea said "late at night" and the room
// was drawn by day; the dryer door's close-up, sent nobody, cut to the whole laundromat with the two who were folding gone; and
// THE KEEPER, told "outside on the sidewalk, through the glass", stood inside in front of the window.
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyPlaceVisual, guidePrompt, leanCalls, lineForTake, lookedAtThing, oneShotLine, outsideSightOf, silentTail, startsOn, timeSentence, wholeOutfit } from "../app/lib/lean-scenes.ts";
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
  { visual: "Medium: DANIEL turns and looks at the front window. The sidewalk beyond the glass is empty. MEI grabs DANIEL's sleeve.", caption: "DANIEL: Mei, there's nothing out there...", where: WHERE, secs: 3 },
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
  assert.match(guidePrompt(keeperAlone, "horror"), /\nOne continuous shot, no cuts: the camera stays at the window, looking out through the glass\.\n/);
  // (inside: its face in the round window of a dryer; a hallway beyond a door; the people's own take — none of them)
  const keeper = PEOPLE[2];
  const shot = (visual: string) => ({ elements: [keeper], shots: [{ index: 0, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: visual, plain: visual, shows: ["KEEPER"] }] }) as never;
  assert.equal(outsideSightOf(shot("Close on the round dryer window: @Element1's face fills the glass from inside the drum.")), null);
  assert.equal(outsideSightOf(shot("@Element1 stands in the hallway outside the bedroom door, still.")), null);
  assert.ok(outsideSightOf(shot("Through the kitchen window: @Element1 stands in the yard by the fence, staring in.")));
  assert.equal(outsideSightOf({ elements: [PEOPLE[1], keeper], shots: [{ index: 0, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: "x", plain: "@Element2 stands outside on the sidewalk beyond the glass.", shows: [] }] } as never), null);
  env("LEAN_OUTSIDE_FRAME", "off", () => assert.equal(outsideSightOf(keeperAlone), null));
});

test("after a cutaway to the creature alone, the two carry on from their own last frame — the reveal with the creature still starts fresh", () => {
  const calls = leanCalls({ scenes: SCRIPT, people: PEOPLE, genre: "horror", targetSeconds: 20, topic: IDEA } as never);
  const at = (pred: (c: (typeof calls)[number]) => boolean) => calls.findIndex(pred);
  const keeperOut = at((c) => !!outsideSightOf(c));
  const afterIt = keeperOut + 1;
  assert.deepEqual(calls[afterIt].shots[0].shows, ["DANIEL", "MEI"]);
  const lastTwo = calls.slice(0, keeperOut).map((c, n) => ({ c, n })).filter(({ c }) => { const s = c.shots[c.shots.length - 1].shows || []; return s.length === 2 && s.includes("DANIEL") && s.includes("MEI"); }).pop()!.n;
  assert.equal(startsOn(calls, afterIt), lastTwo, "the take after THE KEEPER's cutaway starts on the two's own last frame");
  // (the last take has THE KEEPER in it: never carried from a frame without him)
  assert.equal(startsOn(calls, calls.length - 1), -1);
  env("LEAN_CARRY_PAST_THING", "off", () => assert.equal(startsOn(calls, afterIt), -1));
});

test("lines end where they end, a scream is heard, a line said looking at a thing stays on it, and no trailer booms", () => {
  assert.equal(lineForTake("Mei, there's nothing out there..."), "Mei, there's nothing out there.");
  assert.equal(lineForTake("Who's there?…"), "Who's there?");
  assert.equal(lineForTake("I... I shut that."), "I... I shut that.");
  assert.equal(silentTail("DANIEL and MEI at the folding table clutch each other and scream."), " No words — the scream is heard out loud.");
  assert.equal(silentTail("MEI cries out and drops the towel."), " No words — the cry is heard out loud.");
  assert.equal(silentTail("THE KEEPER stands still at the end of the row."), " Nobody speaks.");
  assert.equal(silentTail('MEI reads the note: "Scream all you want."'), " Nobody speaks.");
  for (const held of ["MEI's mouth opens in a silent scream.", "DANIEL stifles a scream.", "MEI keeps from screaming, a hand over her mouth.", "DANIEL is about to scream.", "MEI screams without a sound.", "No one screams.", "MEI tries not to scream.", "DANIEL screams silently into his sleeve."]) assert.equal(silentTail(held), " Nobody speaks.", held);
  assert.equal(silentTail("MEI, not moving, screams."), " No words — the scream is heard out loud.");
  assert.equal(silentTail("They both gasp."), " No words — the gasp is heard out loud.");
  assert.equal(lookedAtThing("Medium: MEI at the folding table glances at the front window, eyes wide, and drops the towel.", "MEI", PEOPLE), "the front window");
  assert.equal(lookedAtThing("DANIEL turns and looks at the front window. The sidewalk beyond the glass is empty.", "DANIEL", PEOPLE), "the front window");
  assert.equal(lookedAtThing("DANIEL looks at MEI and laughs.", "DANIEL", PEOPLE), "");
  assert.equal(lookedAtThing("MEI turns to the other person at the table.", "MEI", PEOPLE), "");
  assert.equal(lookedAtThing("DANIEL glances at the front window.", "MEI", PEOPLE), "", "someone else's look is not the speaker's");
  assert.equal(lookedAtThing("MEI glances at the front window, then at DANIEL.", "MEI", PEOPLE), "", "the look ends on a person");
  assert.equal(lookedAtThing("MEI looks at the dryer and then back at him.", "MEI", PEOPLE), "", "the look ends on him");
  assert.equal(lookedAtThing("MEI turns to the others.", "MEI", PEOPLE), "", "people in a plural are people");
  assert.equal(lookedAtThing("MEI stares at the figure outside, frozen.", "MEI", PEOPLE), "the figure outside");
  const window = [{ visual: "Medium: MEI at the folding table glances at the front window, eyes wide. DANIEL stands beside her.", caption: "MEI: Oh my god, the window.", where: WHERE, secs: 3 }];
  const [c] = leanCalls({ scenes: window, people: PEOPLE, genre: "horror", targetSeconds: 3, topic: IDEA } as never);
  const g = guidePrompt(c, "horror");
  assert.match(g, /@Element\d says, still looking at the front window( \([^)]*\))?: "Oh my god, the window\."/);
  assert.doesNotMatch(g, /says to @Element\d[^"]*"Oh my god/);
  assert.match(g, /Only the quoted lines are spoken\. No booms or stingers\. No music\. No text on screen\.$/);
  const was = process.env.LEAN_LINE_EYES;
  process.env.LEAN_LINE_EYES = "off";
  try { assert.match(guidePrompt(leanCalls({ scenes: window, people: PEOPLE, genre: "horror", targetSeconds: 3, topic: IDEA } as never)[0], "horror"), /says to @Element\d/); } finally { if (was === undefined) delete process.env.LEAN_LINE_EYES; else process.env.LEAN_LINE_EYES = was; }
});

test("a clothing line that names only a top is finished with one plain choice for the legs — never doubled, never on a dress", () => {
  assert.equal(wholeOutfit("wearing a cream-colored top"), "wearing a cream-colored top and dark trousers");
  assert.equal(wholeOutfit("wearing a brown and green plaid shirt over a grey t-shirt"), "wearing a brown and green plaid shirt over a grey t-shirt and dark trousers");
  assert.equal(wholeOutfit("wearing a plain dark crew-neck t-shirt"), "wearing a plain dark crew-neck t-shirt and dark trousers");
  for (const whole of ["wearing a white button-down shirt and grey trousers", "wearing a red summer dress", "wearing hospital scrubs", "wearing a charcoal suit and open-collar shirt", "wearing a cream cardigan and blue jeans", "wearing a long white nightgown", "wearing a black hooded robe", "wearing a jumpsuit and a denim jacket", "wearing a sari and a shawl", "wearing a linen tunic"]) assert.equal(wholeOutfit(whole), whole, whole);
  assert.equal(wholeOutfit(""), "");
  const was = process.env.LEAN_WHOLE_OUTFIT;
  process.env.LEAN_WHOLE_OUTFIT = "off";
  try { assert.equal(wholeOutfit("wearing a cream-colored top"), "wearing a cream-colored top"); } finally { if (was === undefined) delete process.env.LEAN_WHOLE_OUTFIT; else process.env.LEAN_WHOLE_OUTFIT = was; }
});
