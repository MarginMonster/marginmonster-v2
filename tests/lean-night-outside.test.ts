// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
// THE LAUNDROMAT, ROUND 2 (12-19, "Spin Cycle Visitor" — the film, frame by frame): the idea said "late at night" and the room
// was drawn by day; the dryer door's close-up, sent nobody, cut to the whole laundromat with the two who were folding gone; and
// THE KEEPER, told "outside on the sidewalk, through the glass", stood inside in front of the window.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addressedIn, emptyPlaceVisual, guidePrompt, leanCalls, lineForTake, lookedAtThing, oneShotLine, outdoorPlace, outsideSightOf, revealOf, silentTail, startsOn, throughGlass, timeSentence, wearOf, wholeOutfit } from "../app/lib/lean-scenes.ts";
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
  // (the window line only when the run really starts the take on the at-window picture — atWindow)
  assert.match(guidePrompt(keeperAlone, "horror"), /\nOne continuous shot, no cuts\.\n/);
  assert.match(guidePrompt({ ...keeperAlone, atWindow: true }, "horror"), /\nOne continuous shot, no cuts: the camera stays at the window, looking out through the glass\.\n/);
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
  // (the last take has THE KEEPER in it: never carried from a frame without him — unless he is DRAWN into it, 12-19: the owner,
  //  "They are in the room, not in the room, changing positions in different scenes". The frame before is the two's own, and
  //  THE KEEPER is drawn into it where the words put him: revealOf)
  const lastIn = startsOn(calls, calls.length - 1);
  assert.equal(lastIn, calls.length - 2, "the two's own frame, just before");
  assert.match(revealOf(calls, calls.length - 1, lastIn), /KEEPER/i, "with THE KEEPER drawn into it");
  env("LEAN_REVEAL_FRAME", "off", () => assert.equal(startsOn(calls, calls.length - 1), -1));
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
  // (the three lines of "Open Door Hours", as its writer worded them)
  assert.equal(lookedAtThing("Medium: MEI at the folding table stares past the camera at the front window, a towel falling from her hands. DANIEL beside her is still folding, facing down.", "MEI", PEOPLE), "the front window");
  assert.equal(lookedAtThing("Medium: DANIEL turns his head to the window and steps back against the table, gripping its edge. MEI backs away beside him.", "DANIEL", PEOPLE), "the window");
  assert.equal(lookedAtThing("Medium: DANIEL and MEI press together against the folding table, facing the dryers, DANIEL drops his folded shirt, MEI clutches his arm.", "MEI", PEOPLE), "the dryers");
  assert.equal(lookedAtThing("MEI looks over her shoulder at the door.", "MEI", PEOPLE), "the door");
  assert.equal(lookedAtThing("MEI, eyes fixed on the window, backs up.", "MEI", PEOPLE), "the window");
  assert.equal(lookedAtThing("MEI stares at the window and grabs DANIEL's arm.", "MEI", PEOPLE), "the window", "another name that is not a look target");
  for (const notThing of ["DANIEL turns his back to the window.", "MEI turns the knob to the right.", "MEI stares at the camera.", "MEI looks away toward the door.", "MEI peers into the dark hallway, then whispers to DANIEL.", "MEI glances at the window, then at THE KEEPER."]) assert.equal(lookedAtThing(notThing, notThing.startsWith("DANIEL") ? "DANIEL" : "MEI", PEOPLE), "", notThing);
  const window = [{ visual: "Medium: MEI at the folding table glances at the front window, eyes wide. DANIEL stands beside her.", caption: "MEI: Oh my god, the window.", where: WHERE, secs: 3 }];
  const [c] = leanCalls({ scenes: window, people: PEOPLE, genre: "horror", targetSeconds: 3, topic: IDEA } as never);
  const g = guidePrompt(c, "horror");
  assert.match(g, /@Element\d says, still looking at the front window( \([^)]*\))?: "Oh my god, the window\."/);
  assert.doesNotMatch(g, /says to @Element\d[^"]*"Oh my god/);
  assert.match(g, /Only the quoted lines are spoken\. No booms or stingers\. No music\. No text on screen\.$/);
  // (a line that NAMES the other person is still said to them — eyes on the thing)
  assert.equal(addressedIn("Mei, what? There's nothing.", "MEI"), true);
  assert.equal(addressedIn("Dan... who's that out there?", "DANIEL"), true);
  assert.equal(addressedIn("Oh my god, Dan, it's in here!", "DANIEL"), true);
  for (const [line, name] of [["Oh my god, the window.", "DANIEL"], ["Danger. Get out.", "DANIEL"], ["Mark my words.", "MARKUS"], ["Oh my God.", "DANIEL"], ["Wait, where'd it go?", "MEI"]] as const) assert.equal(addressedIn(line, name), false, `${line} / ${name}`);
  const vocative = [{ visual: "Medium: MEI at the folding table stares past the camera at the front window. DANIEL beside her is still folding.", caption: "MEI: Dan... who's that out there?", where: WHERE, secs: 3 }];
  assert.match(guidePrompt(leanCalls({ scenes: vocative, people: PEOPLE, genre: "horror", targetSeconds: 3, topic: IDEA } as never)[0], "horror"), /@Element\d says to @Element\d, still looking at the front window( \([^)]*\))?: "Dan\.\.\. who's that out there\?"/);
  const was = process.env.LEAN_LINE_EYES;
  process.env.LEAN_LINE_EYES = "off";
  try { assert.match(guidePrompt(leanCalls({ scenes: window, people: PEOPLE, genre: "horror", targetSeconds: 3, topic: IDEA } as never)[0], "horror"), /says to @Element\d/); } finally { if (was === undefined) delete process.env.LEAN_LINE_EYES; else process.env.LEAN_LINE_EYES = was; }
});

test("a creature outside is found however the writer words it — never one inside by a window", () => {
  const k = (visual: string) => ({ elements: [{ name: "THE KEEPER", id: "keeper", creature: true }], shots: [{ index: 0, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: visual, plain: visual }] }) as never;
  for (const outside of ["POV: through the front window, THE KEEPER stands still on the empty sidewalk under a streetlight, hood facing the glass, staring in.", "Through the glass, THE KEEPER stands on the far side of the window, still.", "THE KEEPER waits in the pouring rain, seen through the window.", "Through the window: THE KEEPER, across the empty street, does not move."]) assert.ok(outsideSightOf(k(outside)), outside);
  for (const inside of ["THE KEEPER stands in the corner by the window, staring in silence.", "THE KEEPER stands inside by the window, hood down.", "Close on the dryer window: THE KEEPER's face behind the round glass door."]) assert.equal(outsideSightOf(k(inside)), null, inside);
});

test("the creature outside is read in its own clause — inside by a window, behind a bathroom door, or in a front yard is not it", () => {
  const k = (visual: string, where?: string) => ({ elements: [{ name: "THE KEEPER", id: "keeper", creature: true }], shots: [{ index: 0, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: visual, plain: visual }], ...(where ? { where } : {}) }) as never;
  for (const inside of [
    "THE KEEPER stands motionless by the front window, moonlight from outside on its face.",
    "THE KEEPER stands between the dryers; behind it, through the window, the street outside is empty.",
    "Inside, THE KEEPER presses its back against the window glass; outside, a car passes.",
    "THE KEEPER stands just inside the glass door, rain streaking the window.",
    "Through the frosted glass of the bathroom door, THE KEEPER's shape stands on the other side of the door, perfectly still.",
    "THE KEEPER stands beyond the glass door of the shower, a dark shape behind the steam.",
    "Beyond the glass partition of the office, THE KEEPER stands in the dark hallway, watching.",
  ]) assert.equal(outsideSightOf(k(inside)), null, inside);
  assert.equal(outsideSightOf(k("Wide on the front yard: THE KEEPER stands on the lawn outside the lit front window, perfectly still.", "Front yard at night: a lawn, a porch, the house's lit front window")), null, "an outdoor place");
  assert.ok(outsideSightOf(k("Wide from inside, through the front glass: THE KEEPER stands on the empty sidewalk outside under a streetlight.", "Laundromat: folding table, front glass window")), "the laundromat's own outside sight");
  assert.equal(outdoorPlace("Backyard shed: dusty shelves"), false);
  assert.equal(outdoorPlace("Parking lot at night: two cars"), true);
  assert.equal(outdoorPlace("Laundromat: folding table"), false);
  assert.equal(throughGlass("POV: through the front window, @Element1 stands still"), true);
  assert.equal(throughGlass("Wide on the whole empty laundromat: every dryer still. Outside the front window, @Element1 stands on the sidewalk."), false);
});

test("trousers are never put over a skirt — not one the line was cut short of, not a sundress, not a bathrobe", () => {
  assert.equal(wholeOutfit("wearing a faded denim jacket over a white cotton t-shirt", "MEI, a young woman wearing a faded denim jacket over a white cotton t-shirt, a long flowing black skirt"), "wearing a faded denim jacket over a white cotton t-shirt");
  for (const w of ["wearing a yellow tank top and a sundress", "wearing a cropped white top and a denim miniskirt", "wearing a grey t-shirt under a bathrobe", "wearing a navy polo shirt and khakis"]) assert.equal(wholeOutfit(w), w, w);
  assert.equal(wearOf("MEI, a young East Asian woman wearing a faded denim jacket over a white cotton t-shirt, a long flowing black skirt"), "wearing a faded denim jacket over a white cotton t-shirt, a long flowing black skirt");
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
