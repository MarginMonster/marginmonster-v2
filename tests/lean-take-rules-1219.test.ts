// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
// THE TAKE'S OWN WORDS NEVER ARGUE WITH THE WRITER'S (12-19 — the code review of the laundromat fixes, every case its reviewers
// ran): a scream is heard only when a person screams; a line is said looking at a thing only when the SPEAKER looks there and
// stays; a name is "called" only where it is called; trousers are added only to a line that names nothing but a top; a creature
// is drawn outside only when the writer put it out there and the camera inside; and the creature in a picture is drawn from its
// OWN photo (renderFigureInto) — never from its name.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addressedIn, creatureHeight, emptyPlaceVisual, guidePrompt, leanCalls, lineForTake, lookedAtThing, loudIn, outsideSightOf, revealOf, roomSaidEmpty, silentTail, startsOn, voicesLocked, wholeOutfit } from "../app/lib/lean-scenes.ts";
import { leanFilm, type LeanDeps, type LeanFilmIn } from "../app/lib/lean-scenes.server.ts";

const PEOPLE = [
  { name: "DANIEL", id: "own-daniel" },
  { name: "MEI", id: "mei" },
  { name: "OMAR", id: "omar" },
  { name: "VALENTINA", id: "valentina" },
  { name: "THE KEEPER", id: "keeper", creature: true },
];
const HEARD = " No words — the scream is heard out loud.";
const QUIET = " Nobody speaks.";

test("a scream is heard only when a PERSON screams — never one held in, a creature's face, a kettle, a portrait or a headline", () => {
  for (const s of ["DANIEL and MEI at the folding table clutch each other and scream.", "MEI screams.", "MEI lets out a scream.", "MEI, too scared to move, screams.", "She screams and drops the towel.",
    // (12-20: a short run of actions, commas and all, before the scream — the customer's own words on "Level Five, Row Ten")
    "MEI turns, sees her and screams, clutching DANIEL, who drops the keys again.", "DANIEL drops the keys, stands, then screams."]) assert.equal(silentTail(s, PEOPLE), HEARD, s);
  for (const s of [
    "Close on MEI: she tries to scream but no sound comes out.", "MEI screams, but no sound comes out.", "Close on the kettle: it screams on the stove, steam pouring out.",
    "Close on the newspaper on the floor: the headline reads SCREAM QUEEN FOUND.", "MEI opens her mouth to scream, but no sound comes out.", "MEI is too scared to scream.",
    "MEI refuses to scream.", "A scream catches in MEI's throat.", "MEI's scream dies in her throat.", "MEI clamps a hand over her mouth to stop herself screaming.",
    "DANIEL covers MEI's mouth before she can scream.", "MEI didn't scream.", "Nobody in the laundromat screams.", "No one in the crowded room screams.", "MEI is unable to scream.",
    "MEI fails to scream.", "MEI stops screaming and listens.", "The screaming outside suddenly stops. Silence.", "MEI screams, silently, into her hands.",
    "A scream that makes no sound twists MEI's face.", "Wide: in the far corner beside the water heater, THE KEEPER stands still, half hidden, its mouth open in a scream.",
    "THE KEEPER stands motionless behind the water heater, its jaw frozen in a scream.", "MARY stands at the end of the hall, her face twisted mid-scream.",
    "On the wall, the old portrait of a screaming woman.", "Close on the poster: Munch's The Scream.", "MEI's frozen scream face in the photo on the fridge.",
    "The sun sinks; the last gasp of daylight fades over the lake.", "THE KEEPER screams.",
  ]) assert.equal(silentTail(s, PEOPLE), QUIET, s);
});

test("a line is said looking at a thing only when the SPEAKER looks there, means to, and keeps looking", () => {
  // (kept: the speaker's own look that stays)
  assert.equal(lookedAtThing("Medium: MEI at the folding table stares past the camera at the front window, a towel falling from her hands. DANIEL beside her is still folding, facing down.", "MEI", PEOPLE), "the front window");
  assert.equal(lookedAtThing("DANIEL turns and looks at the front window. The sidewalk beyond the glass is empty.", "DANIEL", PEOPLE), "the front window");
  // (not the speaker's, denied, moved on, or a person)
  for (const [visual, speaker] of [
    ["Close on DANIEL's face: he looks down at the ornament, then slowly turns his head toward the dark corner.", "DANIEL"],
    ["MEI glances at the clock, then out at the street.", "MEI"],
    ["Medium: MEI looks at the clock. She turns to OMAR, arms crossed.", "MEI"],
    ["Close on MEI: she grabs OMAR's hand and he turns to the river.", "MEI"],
    ["Medium: MEI watches OMAR stare at the closed door.", "MEI"],
    ["MEI grabs DANIEL as THE KEEPER turns toward the window.", "MEI"],
    ["Medium: MEI pours the tea while DANIEL stares at the window over the sink.", "MEI"],
    ["Medium: DANIEL watches MEI, who stares at the window over the sink.", "DANIEL"],
    ["Medium: DANIEL stands alone at the shelves. VALENTINA's voice drifts down from upstairs as DANIEL stares at the ceiling.", "VALENTINA"],
    ["MEI hands DANIEL the cup and he looks at the window.", "MEI"],
    ["MEI nudges DANIEL, who glances at the clock.", "MEI"],
    ["MEI's brother looks at the TV.", "MEI"],
    ["Medium: MEI glances at the window over the sink. She turns back to DANIEL, smiling.", "MEI"],
    ["MEI stares at the front door. Then she looks at DANIEL.", "MEI"],
    ["Medium: MEI stands at the table beside DANIEL and can't look at the photo on the fridge.", "MEI"],
    ["MEI doesn't look at the window.", "MEI"], ["MEI tries not to look at the body.", "MEI"], ["MEI can't look at the mirror.", "MEI"],
    ["MEI refuses to look at the photo.", "MEI"], ["MEI, not daring to look at the window, grips DANIEL's arm.", "MEI"],
    ["Medium: MEI looks at the menu, then at the waiter.", "MEI"], ["MEI turns to the waiter.", "MEI"], ["MEI turns to the class.", "MEI"],
    ["MEI glances at the window, then at the clock.", "MEI"], ["Medium: DANIEL drops the cake on the floor. MEI looks at the camera, deadpan.", "MEI"],
  ] as const) assert.equal(lookedAtThing(visual, speaker, PEOPLE), "", visual);
});

test("a name is CALLED only where it is called — never a common word or somebody spoken about", () => {
  for (const [line, name] of [["Mei, what? There's nothing.", "MEI"], ["Dan... who's that out there?", "DANIEL"], ["Oh my god, Dan, it's in here!", "DANIEL"], ["Come here, Mei. Now.", "MEI"], ["Get behind me, Mei.", "MEI"]] as const) assert.equal(addressedIn(line, name), true, line);
  for (const [line, name] of [["No. And stop calling me that.", "ANDRES"], ["Look. The door's open.", "THEO"], ["Please. Will you just listen?", "WILLOW"], ["Okay. Max two minutes, then we go.", "MAXINE"], ["Sure. Carl said the same thing.", "CARLOS"], ["You know what? Rosa was right.", "ROSALIND"], ["Mark my words.", "MARKUS"]] as const) assert.equal(addressedIn(line, name), false, line);
});

test("a line that trails off: a full stop after a whole thought, a dash where it breaks off, a question stays a question, dots alone are no line", () => {
  assert.equal(lineForTake("Mei, there's nothing out there..."), "Mei, there's nothing out there.");
  assert.equal(lineForTake("I was going to tell you, but..."), "I was going to tell you, but—");
  assert.equal(lineForTake("And the winner is..."), "And the winner is—");
  assert.equal(lineForTake("If you'd just let me..."), "If you'd just let me—");
  assert.equal(lineForTake("Who is that..."), "Who is that?");
  assert.equal(lineForTake("Daniel..."), "Daniel.");
  assert.equal(lineForTake("..."), "");
  assert.equal(lineForTake("Who's there?…"), "Who's there?");
  // (a turn of dots alone is dropped from the take — never "says: '.'")
  const [c] = leanCalls({ scenes: [{ visual: "Medium: MEI and DANIEL at the kitchen table.", caption: "MEI: ... DANIEL: What is this?", where: "Kitchen: a table, two chairs" }], people: PEOPLE, genre: "romance", targetSeconds: 4 } as never);
  assert.doesNotMatch(guidePrompt(c, "romance"), /: "\."/);
  assert.match(guidePrompt(c, "romance"), /"What is this\?"/);
});

test("trousers only for a line that names NOTHING BUT a top — never on a skirt, a tutu, hose, a hat, her hair or a cut-off line", () => {
  assert.equal(wholeOutfit("wearing a cream-colored top"), "wearing a cream-colored top and dark trousers");
  for (const w of [
    "wearing a tank top and a miniskirt", "wearing an old t-shirt and pajama bottoms", "wearing a t-shirt and a tutu", "wearing only an oversized t-shirt", "wearing nothing but a long t-shirt",
    "wearing a hoodie and sweats", "wearing a sweater vest and khakis", "wearing a tweed jacket and corduroys", "wearing a hoodie and cargos", "wearing a tee and culottes", "wearing a linen shirt and grey hose",
    "wearing a white shirt and a dhoti", "wearing a peasant blouse and a dirndl", "wearing a moss-green wool tunic over a linen shirt, a wide leather belt and worn boots", "wearing a top hat",
    "wearing a cream-colored top, her hair in a bun", "wearing a grey hoodie, hands in pockets", "wearing a white polo shirt, khakis and brown loafers", "wearing a navy hoodie, grey sweats and white sneakers",
    "wearing a cream-colored ribbed knit top with a scoop neck", "wearing a tutu and a t-shirt",
  ]) assert.equal(wholeOutfit(w), w, w);
  assert.equal(wholeOutfit("wearing an oversized beige trench coat over a turtleneck", "HANA, wearing an oversized beige trench coat over a turtleneck, a pleated midi skirt and loafers"), "wearing an oversized beige trench coat over a turtleneck");
});

test("a take loud by its own words is never also told 'No booms'; a quiet one is", () => {
  const take = (visual: string) => leanCalls({ scenes: [{ visual, where: "Living room: a sofa, a front window" }], people: PEOPLE, genre: "horror", targetSeconds: 4 } as never)[0];
  for (const v of ["Wide: lightning flashes and thunder booms outside the window. MEI and DANIEL freeze.", "Wide: the parked car behind OMAR and MEI explodes in a ball of fire.", "Medium: DANIEL slams the basement door shut behind him."]) {
    assert.equal(loudIn(take(v)), true, v);
    assert.doesNotMatch(guidePrompt(take(v), "horror"), /No booms or stingers/, v);
  }
  assert.match(guidePrompt(take("Wide: MEI and DANIEL sit on the sofa, quiet."), "horror"), /No booms or stingers\./);
});

test("the creature outside is drawn there only when the writer put it OUT THERE with the camera in — never a shower, a dryer, a reflection or a camera in the street", () => {
  const k = (visual: string) => ({ elements: [PEOPLE[4]], shots: [{ index: 0, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: visual, plain: visual }] }) as never;
  for (const v of [
    "Close on the bathroom: @Element1 stands on the other side of the glass shower door, a dark shape in the steam.",
    "Close on the round dryer window: @Element1's face, beyond the glass, stares out from inside the drum.",
    "Close on the oven door: beyond the glass, @Element1's face stares out from inside the oven.",
    "@Element1 stands beyond the glass door of the walk-in freezer, frost on its face.",
    "Close on the aquarium: @Element1's face looms beyond the glass of the big tank, among the fish.",
    "Close on the dark front window: in the glass, the reflection of THE KEEPER standing right behind the camera, inside; outside, the street is empty.",
    "In the dark car, THE KEEPER sits in the back seat, seen in the rear-view mirror; on the street beyond the windshield nothing moves.",
    "Through the glass door to the back corridor: THE KEEPER stands in the corridor outside, under a flickering tube light.",
    "Close on the round dryer window: THE KEEPER's face presses against the glass from inside the drum; outside the glass, the laundromat is empty.",
    "Wide from the street: THE KEEPER stands on the sidewalk in front of the laundromat's lit window, its back to the glass, facing the camera.",
    "Wide, outside on the porch: @Element1 stands beside the front window, its back to the glass.",
  ]) assert.equal(outsideSightOf(k(v)), null, v);
  assert.ok(outsideSightOf(k("POV through the front window: THE KEEPER stands on the empty sidewalk outside under a streetlight, staring in.")));
  // (a place with no window is never given "daylight outside the windows")
  assert.doesNotMatch(emptyPlaceVisual("Basement: concrete floor, shelves, one bare bulb hanging from the ceiling", "day"), /daylight outside the windows/);
});

test("past a cutaway to the creature only when NONE of its shots shows our people and no time passes in it", () => {
  const W = "Laundromat: folding table, a row of dryers along the back wall, a long counter by the door, front glass window, bright buzzing lights";
  const people = [{ name: "DANIEL", id: "own-daniel" }, { name: "MEI", id: "mei" }, { name: "THE KEEPER", id: "keeper", creature: true }];
  const moved = [
    { visual: "Wide: DANIEL and MEI stand at the folding table, folding towels.", caption: "MEI: Last load.", where: W },
    { visual: "Wide from inside, through the front glass: THE KEEPER stands alone on the empty sidewalk outside, perfectly still.", where: W },
    { visual: "Medium: DANIEL and MEI stand frozen at the folding table, staring at the front window.", caption: "DANIEL: Tell me you see that.", where: W },
    { visual: "Wide: THE KEEPER stands at the end of the row of dryers. DANIEL and MEI scramble behind the long counter by the door.", where: W },
    { visual: "Close on THE KEEPER: its head tilts slowly, listening.", where: W },
    { visual: "Medium: behind the counter, DANIEL and MEI crouch low, holding their breath.", caption: "DANIEL: Don't. Move.", where: W },
  ];
  const calls = leanCalls({ scenes: moved, people, genre: "horror", targetSeconds: 20 } as never);
  const last = calls.findIndex((c) => c.shots.some((s) => s.index === 5));
  assert.equal(startsOn(calls, last), -1, "they moved behind the counter in the take it would skip");
  const dawn = [
    { visual: "Wide: DANIEL and MEI stand at the folding table, folding towels.", caption: "MEI: Last load.", where: W },
    { visual: "Wide from inside, through the front glass: hours later, grey dawn light; THE KEEPER still stands outside on the sidewalk.", where: W },
    { visual: "Medium: DANIEL and MEI sit slumped on the floor against the dryers, exhausted.", caption: "MEI: It's still there.", where: W },
  ];
  const c2 = leanCalls({ scenes: dawn, people, genre: "horror", targetSeconds: 12 } as never);
  assert.equal(startsOn(c2, c2.length - 1), -1, "hours passed in the cutaway");
});

// THE CREATURE IS DRAWN FROM ITS OWN PHOTO: a mocked run (no network) of a film whose creature is seen outside the window
const BASE = "https://easymodeapp.com";
function deps(into: Array<{ room: string; figure: string; ask: string }>, asked: Array<Record<string, unknown>>, drawn: string[], env: Record<string, string> = {}): LeanDeps {
  let n = 0;
  return {
    env: () => env,
    base: () => BASE,
    falEnabled: () => true,
    isAdminShop: async () => true,
    kept: async () => undefined,
    voiceFor: async () => "",
    sizeOf: async () => [1920, 1080],
    drawPlace: async (p) => { drawn.push(p.visual); return `/renders/lean-place-${drawn.length}.jpg`; },
    drawInto: async (p) => { into.push(p); return "/renders/keeper-outside.jpg"; },
    lookOutside: async () => true,
    lookSight: async () => true,
    submit: async (_m, body) => { asked.push(body as Record<string, unknown>); return `rid-${++n}`; },
    poll: async (_m, rid) => `https://v3b.fal.media/files/${rid}.mp4`,
    fetchClip: async (url) => `/data/renders/${url.split("/").pop()}`,
    onDisk: () => true,
    finish: async () => "asset-lean-1",
    log: (l) => { if (process.env.SHOW_LEAN_LOG) console.log(l); },
  } as LeanDeps;
}
const WHERE = "Laundromat: folding table, a row of dryers along the back wall, front glass window, bright buzzing lights";
function outsideFilm(scenes: unknown[]): LeanFilmIn {
  return {
    shopId: "shop-1", jobId: "job-outside", topic: "mei and omar fold towels in an empty laundromat late at night; the keeper stands outside staring in",
    template: { key: "horror", name: "Horror Story", sceneHint: "a dark scene" },
    treatment: { title: "Open Late", scenes, cast: ["MEI, a woman wearing a cream sweater and blue jeans", "OMAR, a man wearing a grey hoodie and black jeans"] },
    cast: [{ name: "Mei", faceUrl: "/avatars/mei_0.jpg" }, { name: "Omar", faceUrl: "/avatars/omar_0.jpg" }, { name: "The Keeper", faceUrl: "/avatars/keeper_0.jpg", kind: "monster", role: "threat" }],
    photoreal: true, engine: "kling3", aspect: "16:9", chosen: "kling4",
    resume: {}, ckpt: async () => {},
  } as unknown as LeanFilmIn;
}
const OUTSIDE = [
  { visual: "Wide: MEI and OMAR stand at the folding table, folding towels.", caption: "MEI: Last load, I swear.", where: WHERE },
  { visual: "POV through the front window: THE KEEPER stands on the empty sidewalk outside under a streetlight, staring in.", where: WHERE },
  { visual: "Medium: MEI and OMAR stand frozen at the folding table, staring at the front window.", caption: "OMAR: Mei. Don't move.", where: WHERE },
];

test("the creature outside the window is drawn INTO the room's picture from its own photo — the take starts on it, at the window", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  assert.equal(await leanFilm(outsideFilm(OUTSIDE), deps(into, asked, drawn)), "asset-lean-1");
  assert.equal(into.length, 1, "drawn once");
  assert.match(into[0].figure, /\/cast-elements\/keeper\/front\.jpg(?:\?v=\d+)?$/, "picture 2 is the Keeper's own photo");
  assert.equal(into[0].room, "", "the view at the window is drawn from words and the photo — an image editor never moves picture 1's camera");
  assert.match(into[0].ask, /^A photograph from inside the laundromat at night, the camera close to its window and looking straight out through the glass/);
  assert.match(into[0].ask, /the character in picture 1, exactly as in picture 1/);
  assert.doesNotMatch(into[0].ask, /picture 2/);
  assert.match(into[0].ask, /small and perfectly still/);
  assert.doesNotMatch(into[0].ask, /POV through|Nobody speaks|There is only ONE/, "the writer's framing label and the take's own sentences stay out of the picture's ask");
  assert.ok(drawn.every((v) => !/KEEPER|Keeper/.test(v)), "the empty room is never asked for the creature by name");
  const keeperTake = asked.find((b) => b.start_image_url === `${BASE}/renders/keeper-outside.jpg`);
  assert.ok(keeperTake, "the Keeper's take starts on the drawn picture");
  assert.match(String(keeperTake!.prompt), /the camera stays at the window, looking out through the glass/);
  assert.deepEqual(keeperTake!.image_urls, [`${BASE}/renders/keeper-outside.jpg`], "@Image1 is the window view too — never the room's wide behind the camera");
  if (process.env.SHOW_LEAN_LOG) console.log("ASK:", into[0].ask);
});

test("the creature outside the room's WIDE is drawn into the room's own picture — no window line, the room's camera", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  const wide = [OUTSIDE[0], { visual: "Wide on the whole empty laundromat: every dryer still. Outside the front window, THE KEEPER stands on the sidewalk, watching.", where: WHERE }, OUTSIDE[2]];
  assert.equal(await leanFilm(outsideFilm(wide), deps(into, asked, drawn)), "asset-lean-1");
  assert.equal(into.length, 1);
  assert.match(into[0].room, /\/renders\/lean-place-\d\.jpg$/, "picture 1 is the room's own picture");
  assert.match(into[0].ask, /^Keep picture 1 exactly/);
  const keeperTake = asked.find((b) => b.start_image_url === `${BASE}/renders/keeper-outside.jpg`);
  assert.ok(keeperTake);
  assert.doesNotMatch(String(keeperTake!.prompt), /stays at the window/);
});

test("LEAN_DRAW_INTO=off: as before — the room path, never the two-picture call", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  process.env.LEAN_DRAW_INTO = "off";
  try { assert.equal(await leanFilm(outsideFilm(OUTSIDE), deps(into, asked, drawn)), "asset-lean-1"); } finally { delete process.env.LEAN_DRAW_INTO; }
  assert.equal(into.length, 0);
  assert.ok(drawn.some((v) => /exactly as in the reference photo|the character in the reference photo/.test(v)));
});

// (the review of "Open Door Hours", 12-19: the dryer close-up cut to a wide of the EMPTY laundromat, and the last take — DANIEL
//  and MEI only — showed the room without THE KEEPER, who had just stood inside)
test("everyone still in the frame stays: the take after the creature stood inside starts on that frame and keeps it in", () => {
  const W = "Laundromat: folding table, a row of dryers along the back wall, front glass window, bright buzzing lights";
  const people = [{ name: "DANIEL", id: "own-daniel" }, { name: "MEI", id: "mei" }, { name: "THE KEEPER", id: "keeper", creature: true }];
  const film = (last: string) => leanCalls({ scenes: [
    { visual: "Wide: DANIEL and MEI stand at the folding table, folding towels.", caption: "MEI: Last load.", where: W },
    { visual: "Wide: THE KEEPER stands inside at the far end of the row of dryers. DANIEL and MEI by the folding table cling together.", where: W },
    { visual: last, caption: "MEI: Oh my god, Dan, it's in here!", where: W },
  ], people, genre: "horror", targetSeconds: 12 } as never);
  const calls = film("Medium: DANIEL and MEI press together against the folding table, facing the dryers.");
  const i = calls.findIndex((c) => c.shots.some((s) => s.index === 2));
  const k = calls.findIndex((c) => c.shots.some((s) => s.index === 1));
  assert.notEqual(i, k, "its own take");
  assert.equal(startsOn(calls, i), k, "starts on the frame with THE KEEPER still in it");
  const gone = film("Medium: DANIEL and MEI press together against the folding table, staring at the empty end of the row.");
  assert.equal(startsOn(gone, gone.findIndex((c) => c.shots.some((s) => s.index === 2))), -1, "the words say it went");
  assert.equal(startsOn(calls, i, { ...process.env, LEAN_CARRY_STAYING: "off" }), -1);
  const alone = film("Medium: MEI stands alone at the folding table, facing the dryers.");
  assert.equal(startsOn(alone, alone.findIndex((c) => c.shots.some((s) => s.index === 2))), -1, "alone: nobody else is kept");
  const walked = leanCalls({ scenes: [
    { visual: "Wide: DANIEL and MEI stand at the folding table, folding towels.", caption: "MEI: Last load.", where: W },
    { visual: "Wide: DANIEL and MEI at the folding table; DANIEL walks out the front door into the night.", where: W },
    { visual: "Medium: MEI keeps folding, facing the dryers.", caption: "MEI: Fine. Go.", where: W },
  ], people, genre: "horror", targetSeconds: 12 } as never);
  assert.equal(startsOn(walked, walked.findIndex((c) => c.shots.some((s) => s.index === 2))), -1, "he walked out in the shot before: not kept");
  const keeper = calls[k].elements.find((e) => e.creature)!;
  const c = { ...calls[i], elements: [...calls[i].elements, keeper], staying: [keeper.name] };
  assert.match(guidePrompt(c, "horror"), /@Element3 is still there, in the same spot in the room as in the first picture\. It is solid and real, lit by the room's own light\./);
  assert.doesNotMatch(guidePrompt(calls[i], "horror"), /still there/);
});

test("the close shot of a thing starts on its own close picture, drawn from the room's — and that picture is its place", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  const d = { ...deps(into, asked, drawn), drawInto: async (p: { room: string; figure: string; ask: string }) => { into.push(p); return p.figure ? "/renders/keeper-outside.jpg" : "/renders/close-thing.jpg"; } } as LeanDeps;
  const scenes = [OUTSIDE[0], { visual: "Close on one dryer door in the row along the wall. It slowly swings open by itself, and stops.", where: WHERE }, OUTSIDE[2]];
  assert.equal(await leanFilm(outsideFilm(scenes), d), "asset-lean-1");
  const close = into.filter((p) => !p.figure);
  assert.equal(close.length, 1, "drawn once, with no figure");
  assert.match(close[0].room, /\/renders\/lean-place-\d\.jpg$/, "picture 1 is the room's own picture");
  assert.match(close[0].ask, /^A NEW photograph, taken in the place shown in picture 1, for the first instant of this shot of a film: "Close on one dryer door in the row along the wall\."/);
  assert.match(close[0].ask, /Nothing has moved yet: what happens next in the shot \("It slowly swings open by itself, and stops\."\) has not begun\./);
  assert.doesNotMatch(close[0].ask, /Nobody speaks/);
  const take = asked.find((b) => b.start_image_url === `${BASE}/renders/close-thing.jpg`);
  assert.ok(take, "the take starts on it");
  assert.deepEqual(take!.image_urls, [`${BASE}/renders/close-thing.jpg`], "and it is the take's @Image1 — no wide to cut to");
  // (a take of people is never given it)
  assert.ok(asked.filter((b) => b !== take).every((b) => (b.image_urls as string[])[0] !== `${BASE}/renders/close-thing.jpg`));
});

test("the run keeps everyone still in the carried frame in the take: THE KEEPER stays where he stands", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  const d = { ...deps(into, asked, drawn), lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg` } as LeanDeps;
  const scenes = [
    OUTSIDE[0], OUTSIDE[1], OUTSIDE[2],
    { visual: "Wide: THE KEEPER stands inside at the far end of the row of dryers. MEI and OMAR by the folding table cling together.", where: WHERE },
    { visual: "Medium: MEI and OMAR press together against the folding table, facing the dryers.", caption: "MEI: Oh my god, it's in here!", where: WHERE },
  ];
  assert.equal(await leanFilm(outsideFilm(scenes), d), "asset-lean-1");
  const take = asked.find((b) => /it's in here/.test(String(b.prompt)));
  assert.ok(take);
  assert.match(String(take!.start_image_url), /\/renders\/last-/, "it starts on the frame before it");
  assert.deepEqual(take!.image_urls, [take!.start_image_url], "the frame it starts on is its @Image1 too");
  assert.equal((take!.elements as unknown[]).length, 3, "MEI, OMAR and THE KEEPER");
  assert.match(String(take!.prompt), /@Element3 is still there, in the same spot in the room as in the first picture\. It is solid and real, lit by the room's own light\./);
  if (process.env.SHOW_LEAN_LOG) console.log(String(take!.prompt));
});

// (the owner, of "Open Door Hours", 12-19: "They are in the room, not in the room, changing positions in different scenes")
test("the creature revealed inside: the take starts on the frame before, with the creature drawn into it — the people stay put", () => {
  const W = "Laundromat: folding table, a row of dryers along the back wall, front glass window, bright buzzing lights";
  const people = [{ name: "DANIEL", id: "own-daniel" }, { name: "MEI", id: "mei" }, { name: "THE KEEPER", id: "keeper", creature: true }];
  const film = (reveal: string) => leanCalls({ scenes: [
    { visual: "Wide: DANIEL and MEI stand at the folding table, folding towels.", caption: "MEI: Last load.", where: W },
    { visual: "Medium: DANIEL turns his head to the window and steps back against the table. MEI backs away beside him.", caption: "DANIEL: Wait, where'd it go?", where: W },
    { visual: reveal, where: W },
  ], people, genre: "horror", targetSeconds: 12 } as never);
  const calls = film("Wide: THE KEEPER stands inside at the far end of the row of dryers. DANIEL and MEI by the folding table cling together.");
  const i = calls.findIndex((c) => c.shots.some((s) => s.index === 2));
  const k = calls.findIndex((c) => c.shots.some((s) => s.index === 1));
  assert.equal(startsOn(calls, i), k, "starts on the frame before");
  assert.match(revealOf(calls, i, k), /KEEPER/i, "with the creature drawn into it");
  const walksIn = film("Wide: THE KEEPER walks in through the front door. DANIEL and MEI by the folding table cling together.");
  const wi = walksIn.findIndex((c) => c.shots.some((s) => s.index === 2));
  assert.equal(revealOf(walksIn, wi, walksIn.findIndex((c) => c.shots.some((s) => s.index === 1))), "", "walking in is filmed, never drawn in");
  assert.equal(startsOn(calls, i, { ...process.env, LEAN_REVEAL_FRAME: "off" }), -1);
});

test("the run draws the revealed creature into the frame before and starts there; the take after keeps it in", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  const d = {
    ...deps(into, asked, drawn),
    lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`,
    drawInto: async (p: { room: string; figure: string; ask: string }) => { into.push(p); return /\/renders\/last-/.test(p.room) ? "/renders/revealed.jpg" : "/renders/keeper-outside.jpg"; },
    lookReveal: async () => true,
  } as LeanDeps;
  const scenes = [
    OUTSIDE[0], OUTSIDE[1], OUTSIDE[2],
    { visual: "Wide: THE KEEPER stands inside at the far end of the row of dryers. MEI and OMAR by the folding table cling together.", where: WHERE },
    { visual: "Medium: MEI and OMAR press together against the folding table, facing the dryers.", caption: "MEI: Oh my god, it's in here!", where: WHERE },
  ];
  assert.equal(await leanFilm(outsideFilm(scenes), d), "asset-lean-1");
  const rev = into.filter((p) => /\/renders\/last-/.test(p.room));
  assert.equal(rev.length, 1, "drawn once into the frame before");
  assert.match(rev[0].figure, /\/cast-elements\/keeper\/front\.jpg(?:\?v=\d+)?$/, "from its own photo");
  assert.match(rev[0].ask, /^Keep picture 1 exactly — the same room, the same 2 people in the same places and the same poses/);
  assert.match(rev[0].ask, /stands inside at the far end of the row of dryers/);
  // (its OWN size, from its sheet — "a tall figure": the owner, "the keeper was child sized", 12-19)
  assert.match(rev[0].ask, /Its size: a full head taller than the tallest of the people, were it standing beside them — it only looks smaller than the people because it is farther from the camera/);
  const revealTake = asked.find((b) => b.start_image_url === `${BASE}/renders/revealed.jpg`);
  assert.ok(revealTake, "the reveal take starts on the drawn frame");
  // (…and the drawn frame is its @Image1 too: Kling 4 opened on a start picture only when the room picture did not contradict it —
  //  the bench of 12-19, "Dryer Nine")
  assert.deepEqual(revealTake!.image_urls, [`${BASE}/renders/revealed.jpg`]);
  const lastTake = asked.find((b) => /it's in here/.test(String(b.prompt)));
  assert.equal((lastTake!.elements as unknown[]).length, 3, "and the take after keeps THE KEEPER in");
});

// ("Dryer Nine", the free check of 12-19: the take where THE KEEPER stands inside started on nothing — the frame before it was
//  DANIEL's POV out of the window, and before that THE KEEPER alone outside — so Kling would have placed the two anew)
const NINE_W = "Laundromat: folding table, row of dryers along the right wall, front glass window onto a dark sidewalk, bright ceiling lights";
const NINE = [
  { visual: "Wide: DANIEL and MEI stand at a folding table in the middle of the laundromat, both facing each other, folding towels. The place is bright and empty.", caption: "MEI: God, it's so quiet in here tonight.", where: NINE_W, secs: 4 },
  { visual: "Close on the door of one dryer in the row along the wall. It swings slowly open by itself, the empty drum showing.", where: NINE_W, secs: 3 },
  { visual: "Medium: MEI at the folding table turns toward the dryers, a towel gripped to her chest. DANIEL beside her stares at the open door, frozen.", caption: "DANIEL: Okay, that's... that's not normal, right?", where: NINE_W, secs: 3 },
  { visual: "Wide: THE KEEPER stands alone on the dark sidewalk outside the front glass window, in a black hooded robe, cracked bone skull face staring in, jaw hanging open.", where: NINE_W, secs: 4 },
  { visual: "Medium: MEI at the folding table, facing the front glass window, points at it with a shaking hand and drops her towel. DANIEL beside her turns toward the window.", caption: "MEI: Daniel... someone's outside.", where: NINE_W, secs: 3 },
  { visual: "DANIEL's POV: through the front glass window, the sidewalk is empty and dark. DANIEL's hand drops a towel onto the floor in the corner of the shot.", caption: "DANIEL: Where? There's nobody...", where: NINE_W },
  { visual: "Wide: THE KEEPER stands alone at the far end of the row of dryers, tall in its black hooded robe, jaw hanging open, beside the open dryer door. DANIEL and MEI back against the folding table, MEI clutching DANIEL's arm.", where: NINE_W, secs: 3 },
];
const NINE_PEOPLE = [{ name: "DANIEL", id: "own-daniel" }, { name: "MEI", id: "mei" }, { name: "THE KEEPER", id: "keeper", creature: true }];

test("the creature revealed inside reaches past a POV and past the creature alone outside, to the people's own last frame", () => {
  const calls = leanCalls({ scenes: NINE, people: NINE_PEOPLE, genre: "horror", targetSeconds: 23 } as never);
  const at = (shot: number) => calls.findIndex((c) => c.shots.some((s) => s.index === shot));
  const reveal = at(6), people = at(2);
  assert.equal(at(5), at(4), "the POV rides in the take of the two at the table");
  assert.equal(startsOn(calls, reveal), people, "the two's own last frame, from before the cutaway and the POV");
  assert.match(revealOf(calls, reveal, people), /KEEPER/i, "with THE KEEPER drawn into it");
  // (the switches: each one alone puts the take back on nothing)
  for (const k of ["LEAN_POV_CARRY", "LEAN_REVEAL_PAST_THING"]) {
    process.env[k] = "off";
    try { assert.equal(startsOn(calls, reveal), -1, k); } finally { delete process.env[k]; }
  }
  // (the people ARRIVING where the creature stands: never looked past — the frame of the creature alone is theirs to walk into)
  const walkIn = NINE.slice(0, 6).concat([{ ...NINE[6], visual: "Wide: DANIEL and MEI walk into the back room, where THE KEEPER stands alone at the far end of the row of dryers." }]);
  const c2 = leanCalls({ scenes: walkIn, people: NINE_PEOPLE, genre: "horror", targetSeconds: 23 } as never);
  assert.notEqual(startsOn(c2, c2.length - 1), calls.findIndex((c) => c.shots.some((s) => s.index === 2)));
});

test("a line that trails off is a question only when its LAST sentence is one", () => {
  assert.equal(lineForTake("Where? There's nobody..."), "Where? There's nobody.");
  assert.equal(lineForTake("Okay. Who is that..."), "Okay. Who is that?");
  process.env.LEAN_LINE_LAST_SENTENCE = "off";
  try { assert.equal(lineForTake("Where? There's nobody..."), "Where? There's nobody?"); } finally { delete process.env.LEAN_LINE_LAST_SENTENCE; }
});

test("the room is said empty only by words about the PLACE — never an empty sidewalk outside it", () => {
  assert.equal(roomSaidEmpty("Wide on the whole empty laundromat: every dryer still. Outside the front window, THE KEEPER stands", "Laundromat"), true);
  assert.equal(roomSaidEmpty("The kitchen is empty. Outside the window a shape waits.", "Daniel's kitchen"), true);
  assert.equal(roomSaidEmpty("Nobody is inside. THE KEEPER waits on the porch.", "Farmhouse"), true);
  assert.equal(roomSaidEmpty("Wide: THE KEEPER stands alone on the dark sidewalk outside the front glass window, staring in.", "Laundromat"), false);
  assert.equal(roomSaidEmpty("THE KEEPER stands alone on the empty sidewalk outside", "Laundromat"), false);
});

test("the creature alone outside a room the words never call empty is seen from the window — the room's wide would lose the people", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  const alone = [OUTSIDE[0], { visual: "Wide: THE KEEPER stands alone on the dark sidewalk outside the front glass window, staring in.", where: WHERE }, OUTSIDE[2]];
  assert.equal(await leanFilm(outsideFilm(alone), deps(into, asked, drawn)), "asset-lean-1");
  assert.equal(into.length, 1);
  assert.equal(into[0].room, "", "drawn at the window, from words and the photo");
  assert.match(into[0].ask, /^A photograph from inside the laundromat at night, the camera close to its window/);
  const keeperTake = asked.find((b) => b.start_image_url === `${BASE}/renders/keeper-outside.jpg`);
  assert.ok(keeperTake);
  assert.match(String(keeperTake!.prompt), /the camera stays at the window, looking out through the glass/);
  // (LEAN_OUTSIDE_AT_WINDOW=off: the room's own camera, as before)
  const into2: Array<{ room: string; figure: string; ask: string }> = [], asked2: Array<Record<string, unknown>> = [], drawn2: string[] = [];
  process.env.LEAN_OUTSIDE_AT_WINDOW = "off";
  try { await leanFilm(outsideFilm(alone), deps(into2, asked2, drawn2)); } finally { delete process.env.LEAN_OUTSIDE_AT_WINDOW; }
  assert.match(into2[0].room, /\/renders\/lean-place-\d\.jpg$/);
});

test("a creature is drawn at its OWN size from its sheet — the tall ones a head taller than the people, never child-sized", () => {
  assert.match(creatureHeight("keeper"), /^a full head taller than the tallest of the people/);
  assert.match(creatureHeight("bigfoot"), /^a giant, far taller than any person/);
  assert.match(creatureHeight("howl"), /^far taller than any of the people/);
  assert.equal(creatureHeight("bunny"), "as tall as a grown man");
  assert.equal(creatureHeight("mary"), "a grown adult's full size, never child-sized");
  assert.equal(creatureHeight("someone-unknown"), "a grown adult's full size, never child-sized");
  process.env.LEAN_CREATURE_HEIGHT = "off";
  try { assert.equal(creatureHeight("keeper"), ""); } finally { delete process.env.LEAN_CREATURE_HEIGHT; }
});

test("the reveal drawing is checked against the creature's size, and drawn up to three times", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  const sizes: Array<string | undefined> = [];
  let looks = 0;
  const d = {
    ...deps(into, asked, drawn),
    lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`,
    drawInto: async (p: { room: string; figure: string; ask: string }) => { into.push(p); return /\/renders\/last-/.test(p.room) ? `/renders/revealed-${into.length}.jpg` : "/renders/keeper-outside.jpg"; },
    // (the first two drawings too small, or twice over; the third right)
    lookReveal: async (_url: string, size?: string) => { sizes.push(size); return ++looks >= 3; },
  } as LeanDeps;
  const scenes = [
    OUTSIDE[0], OUTSIDE[1], OUTSIDE[2],
    { visual: "Wide: THE KEEPER stands inside at the far end of the row of dryers. MEI and OMAR by the folding table cling together.", where: WHERE },
  ];
  assert.equal(await leanFilm(outsideFilm(scenes), d), "asset-lean-1");
  assert.equal(into.filter((p) => /\/renders\/last-/.test(p.room)).length, 3, "drawn three times");
  assert.ok(sizes.every((x) => /a full head taller than the tallest of the people/.test(String(x))), "each check told the size");
  const revealTake = asked.find((b) => /revealed-\d+\.jpg$/.test(String(b.start_image_url)));
  assert.ok(revealTake, "the take starts on the third drawing");
});

test("a reveal drawing that is real but shorter than asked is kept in reserve: the people never lose their places over it", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  const logs: string[] = [];
  const d = {
    ...deps(into, asked, drawn),
    log: (m: string) => { logs.push(m); },
    lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`,
    drawInto: async (p: { room: string; figure: string; ask: string }) => { into.push(p); return /\/renders\/last-/.test(p.room) ? `/renders/revealed-${into.length}.jpg` : "/renders/keeper-outside.jpg"; },
    // (every drawing real, none as tall as asked)
    lookReveal: async () => "small" as const,
  } as LeanDeps;
  const scenes = [
    OUTSIDE[0], OUTSIDE[1], OUTSIDE[2],
    { visual: "Wide: THE KEEPER stands inside at the far end of the row of dryers. MEI and OMAR by the folding table cling together.", where: WHERE },
  ];
  assert.equal(await leanFilm(outsideFilm(scenes), d), "asset-lean-1");
  const rev = into.filter((p) => /\/renders\/last-/.test(p.room));
  assert.equal(rev.length, 3, "drawn three times looking for the size");
  const first = rev.length ? asked.find((b) => /revealed-\d+\.jpg$/.test(String(b.start_image_url))) : undefined;
  assert.ok(first, "the take still starts on a drawing");
  assert.match(String(first!.start_image_url), /revealed-\d+\.jpg$/);
  assert.ok(logs.some((l) => /no drawing of [A-Za-z ]+ came out as tall as asked: the first real one is kept/.test(l)), "and says so: " + logs.filter((l) => /drawn into the frame before|tall as asked/.test(l)).join(" | "));
});

test("the reveal check is handed the frame before; when no drawing keeps the people in place, the take starts on that frame as it was", async () => {
  const into: Array<{ room: string; figure: string; ask: string }> = [], asked: Array<Record<string, unknown>> = [], drawn: string[] = [];
  const befores: Array<string | undefined> = [];
  const logs: string[] = [];
  const d = {
    ...deps(into, asked, drawn),
    log: (m: string) => { logs.push(m); },
    lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`,
    drawInto: async (p: { room: string; figure: string; ask: string }) => { into.push(p); return /\/renders\/last-/.test(p.room) ? `/renders/revealed-${into.length}.jpg` : "/renders/keeper-outside.jpg"; },
    // (every drawing re-framed the shot or moved someone)
    lookReveal: async (_url: string, _size?: string, before?: string) => { befores.push(before); return false; },
  } as LeanDeps;
  const scenes = [
    OUTSIDE[0], OUTSIDE[1], OUTSIDE[2],
    { visual: "Wide: THE KEEPER stands inside at the far end of the row of dryers. MEI and OMAR by the folding table cling together.", where: WHERE },
  ];
  assert.equal(await leanFilm(outsideFilm(scenes), d), "asset-lean-1");
  const rev = into.filter((p) => /\/renders\/last-/.test(p.room));
  assert.equal(rev.length, 3);
  assert.ok(befores.length === 3 && befores.every((b) => /\/renders\/last-/.test(String(b))), "the check sees the frame before: " + befores.join(", "));
  assert.match(rev[0].ask, /If a place those words name is not in picture 1, it stands at the nearest place in picture 1 that fits — the camera never moves/);
  const take = asked.find((b) => /\/renders\/last-/.test(String(b.start_image_url)));
  assert.ok(take, "the take starts on the frame before, as it was");
  assert.deepEqual(take!.image_urls, [take!.start_image_url]);
  assert.ok(logs.some((l) => /could not be drawn into the frame before without moving anyone: the take starts on that frame as it was/.test(l)));
  process.env.LEAN_REVEAL_KEEP_FRAME = "off";
  try {
    const asked2: Array<Record<string, unknown>> = [];
    await leanFilm(outsideFilm(scenes), { ...d, ...deps([], asked2, []), lastFrame: d.lastFrame, drawInto: d.drawInto, lookReveal: async () => false } as LeanDeps);
    assert.ok(!asked2.some((b) => /\/renders\/last-/.test(String(b.start_image_url)) && /in here|far end of the row of dryers/.test(String(b.prompt)) && (b.elements as unknown[]).length === 3), "off: no first frame, as before");
  } finally { delete process.env.LEAN_REVEAL_KEEP_FRAME; }
});

test("a take locks its voices only when everyone who speaks in it has one", () => {
  const call = { elements: [{ name: "Daniel", id: "own-daniel" }, { name: "MEI", id: "mei" }], voiced: ["Daniel", "MEI"] };
  const has = (id: string) => (id === "mei" ? "voice-mei" : "");
  assert.equal(voicesLocked(call, has), false, "Daniel has none: none locked");
  assert.equal(voicesLocked({ ...call, voiced: ["MEI"] }, has), true, "only MEI speaks: hers is locked");
  assert.equal(voicesLocked(call, (id) => "v-" + id), true);
  process.env.LEAN_VOICES_ALL = "off";
  try { assert.equal(voicesLocked(call, has), true); } finally { delete process.env.LEAN_VOICES_ALL; }
});
