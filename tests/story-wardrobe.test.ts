/* A TOLD STORY DRESSES EACH PERSON ONCE — and their face is the portrait's (app/lib/story-wardrobe.ts, 2026-12-12).
 *
 * A told horror film made through the customer door: a man in a dark T-shirt in bed, in his portrait's suit seconds later
 * (holding a torch nobody wrote), in a black shirt in the hallway — and another man altogether in two of its six pictures.
 * What a person wears is now decided once for the whole story, by rule, and said in every picture they are in.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { entryWorn, DAY_NAMED, NIGHTCLOTHES, NIGHTCLOTHES_OWN_WORLD, NIGHT_HANDS, abedIn, faceHeld, nightHands, storyWardrobe, wornLine, wornSaid } from "../app/lib/story-wardrobe.ts";
import { storyCastPrompt, storyFix, fitStoryPrompt, NOTHING_WRITTEN } from "../app/lib/story-picture.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const sc = (words: string, o: { in?: boolean; night?: boolean } = {}) => ({ words, in: o.in !== false, night: !!o.night });

test("the words dress somebody only when they say so of THAT person", () => {
  assert.deepEqual(wornSaid("WIDE: MARA, in her pale green nurse's scrubs, pushes a trolley down the ward.", "MARA"), { worn: "her pale green nurse's scrubs", change: false, over: false, night: false });
  assert.equal(wornSaid("CLOSE: Edda wearing a long white wedding dress at the altar.", "Edda")?.worn, "a long white wedding dress");
  assert.equal(wornSaid("Tomas stands at the gate dressed in a grey school uniform.", "Tomas")?.worn, "a grey school uniform");
  assert.equal(wornSaid("OMAR wears a navy suit and a white shirt.", "OMAR")?.worn, "a navy suit and a white shirt");
  // a place, a feeling, a thing that is only near them: nothing
  assert.equal(wornSaid("CLOSE: OMAR, in the guest bedroom, sits bolt upright in bed, eyes wide.", "OMAR"), null);
  assert.equal(wornSaid("OMAR stands in a dark hallway where a coat hangs on a hook.", "OMAR"), null);
  assert.equal(wornSaid("OMAR wears a frown as he reads.", "OMAR"), null);
  assert.equal(wornSaid("OMAR, his hand in his coat pocket, waits.", "OMAR"), null);
  assert.equal(wornSaid("MEI waits in a dress shop.", "MEI"), null);
  // somebody else's clothes, and clothes they do NOT wear
  assert.equal(wornSaid("The figure in a black coat watches OMAR from the stairs.", "OMAR"), null);
  assert.equal(wornSaid("OMAR watches as LENA, in a red dress, crosses the room.", "OMAR", ["LENA"]), null);
  assert.equal(wornSaid("OMAR watches as LENA, in a red dress, crosses the room.", "LENA", ["OMAR"])?.worn, "a red dress");
  assert.equal(wornSaid("OMAR, no longer wearing his jacket, sits down.", "OMAR"), null);
  assert.equal(wornSaid("OMAR's coat hangs by the door.", "OMAR"), null);
  assert.equal(wornSaid("", "OMAR"), null);
  assert.equal(wornSaid("OMAR in a suit.", ""), null);
});

test("a change, a thing worn over, and nightwear are told apart", () => {
  assert.equal(wornSaid("OMAR pulls on a yellow raincoat and steps out.", "OMAR")?.change, true);
  assert.equal(wornSaid("MEI, now in a hospital gown, sits on the bed.", "MEI")?.change, true);
  assert.equal(wornSaid("MEI in a hospital gown sits on the bed.", "MEI")?.change, false);
  const coat = wornSaid("OMAR, wearing a long brown coat, knocks.", "OMAR");
  assert.ok(coat?.over && !coat.night);
  assert.equal(wornSaid("OMAR, wearing a brown coat over a grey sweater, knocks.", "OMAR")?.over, false);
  assert.equal(wornSaid("LENA, in her striped pyjamas, stands at the window.", "LENA")?.night, true);
});

test("in bed for the night — never a ward, a nap or a seat", () => {
  assert.ok(abedIn("CLOSE: OMAR, in the guest bedroom, sits bolt upright in bed, eyes wide."));
  assert.ok(abedIn("MEI lies under the covers, staring at the ceiling."));
  assert.ok(abedIn("PRIYA wakes to a sound downstairs.", true));
  assert.ok(!abedIn("PRIYA wakes to a sound downstairs.", false), "waking is a bed only at night");
  assert.ok(!abedIn("OMAR lies in a hospital bed, a drip in his arm."));
  assert.ok(!abedIn("OMAR is asleep on the sofa, the television on.", true));
  assert.ok(!abedIn("MEI dozes asleep at her desk.", true));
  assert.ok(!abedIn("OMAR walks down the hallway.", true));
});

test("ONE outfit a person for the whole story — the film that was wrong", () => {
  // (as it was written: no scene says what he wears; he is in bed first, and the night never ends)
  const scenes = [
    sc("CLOSE: OMAR, in the guest bedroom, sits bolt upright in bed, eyes wide. Something woke him.", { night: true }),
    sc("MEDIUM: OMAR stands beside the bed, listening, the door ajar.", { night: true }),
    sc("WIDE: OMAR walks down the dark hallway toward the stairs.", { night: true }),
    sc("WIDE: the empty kitchen, a chair pulled out.", { in: false, night: true }),
    sc("OVER THE SHOULDER: OMAR at the foot of the stairs, the thing above him.", { night: true }),
    sc("CLOSE: OMAR's face, lit from below, as he understands.", { night: true }),
  ];
  const worn = storyWardrobe({ name: "OMAR", scenes });
  assert.equal(worn[3], null);
  for (const k of [0, 1, 2, 4, 5]) assert.deepEqual(worn[k], { worn: NIGHTCLOTHES, from: "night" }, `scene ${k + 1}`);
  // …and the sentence is the same sentence in every one of them
  const lines = [0, 1, 2, 4, 5].map((k) => wornLine("OMAR", worn[k], 1));
  assert.equal(new Set(lines).size, 1);
  assert.ok(lines[0].includes(`OMAR wears exactly this: ${NIGHTCLOTHES}`) && lines[0].includes("Reference image 1 gives OMAR's face, hair and beard only"));
  // (a world of its own has no pyjamas)
  assert.equal(storyWardrobe({ name: "OMAR", scenes, ownWorld: true })[0]?.worn, NIGHTCLOTHES_OWN_WORLD);
});

test("no bed, no words about clothes: the portrait's clothes, in every scene", () => {
  const worn = storyWardrobe({ name: "MEI", scenes: [sc("MEI unlocks the café at dawn."), sc("MEI wipes the counter as LENA comes in."), sc("MEI and LENA laugh at the window table.")], others: ["LENA"] });
  assert.ok(worn.every((w) => w?.from === "portrait"));
  assert.equal(wornLine("MEI", worn[0], 2), "MEI wears exactly the clothes of reference image 2 — the same garments in the same colours in every scene of this story, never a different top.");
});

test("the story's own dress is worn all along; a change holds from its scene on", () => {
  // said first in scene 2, as a state: she wore it in scene 1 too
  const nurse = storyWardrobe({ name: "MARA", scenes: [sc("MARA walks into the ward."), sc("MARA, in her pale green scrubs, checks a chart."), sc("MARA at the window.")] });
  assert.deepEqual(nurse.map((w) => w?.worn), ["her pale green scrubs", "her pale green scrubs", "her pale green scrubs"]);
  assert.ok(nurse.every((w) => w?.from === "story"));
  // a CHANGE does not reach back
  const rain = storyWardrobe({ name: "OMAR", scenes: [sc("OMAR at his kitchen table."), sc("OMAR pulls on a yellow raincoat at the door."), sc("OMAR on the pier in the rain.")] });
  assert.deepEqual(rain.map((w) => w?.from), ["portrait", "story", "story"]);
  assert.ok(rain[2]?.over);
  assert.equal(wornLine("OMAR", rain[2], 1), "OMAR wears a yellow raincoat over exactly the clothes of reference image 1 — the same garments in the same colours in every scene of this story, never a different top.");
});

test("the writer's ONE outfit, off the cast entry, is carried word for word", () => {
  assert.equal(entryWorn("a warm Middle Eastern man in his late thirties with a groomed beard, wearing a white button-down shirt and grey trousers."), "a white button-down shirt and grey trousers");
  assert.equal(entryWorn("a warm Middle Eastern man in his late thirties with a groomed beard"), "");
  assert.equal(entryWorn(""), "");
  const scenes = [sc("OMAR unlocks the shop."), sc("OMAR lies in bed, awake.", { night: true }), sc("In the morning OMAR opens the shutters.")];
  const worn = storyWardrobe({ name: "OMAR", entry: "a white button-down shirt and grey trousers", scenes });
  assert.deepEqual(worn.map((w) => w?.from), ["story", "night", "story"]);
  assert.equal(worn[0]?.worn, "a white button-down shirt and grey trousers");
  assert.equal(worn[2], worn[0], "the same outfit after the night");
  assert.ok(wornLine("OMAR", worn[0], 1).startsWith("OMAR wears exactly this: a white button-down shirt and grey trousers — "));
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes("entry: entryWorn(castEntry((o.treatment.cast || []).find((e) => sameCharacter(entryName(e), name)) || \"\").look)"));
});

test("nightclothes last the night: the day the words name ends them", () => {
  const worn = storyWardrobe({ name: "LENA", scenes: [
    sc("LENA lies in bed, eyes open in the dark.", { night: true }),
    sc("LENA stands at the top of the stairs.", { night: true }),
    sc("The next morning, LENA pours coffee in a sunlit kitchen."),
    sc("LENA at her office window."),
  ] });
  assert.deepEqual(worn.map((w) => w?.from), ["night", "night", "portrait", "portrait"]);
  // "three in the morning" is the night (the scene is at night: story-picture.ts → storyNight)
  const late = storyWardrobe({ name: "LENA", scenes: [sc("LENA lies in bed.", { night: true }), sc("At three in the morning LENA is in the kitchen.", { night: true })] });
  assert.equal(late[1]?.from, "night");
  assert.ok(DAY_NAMED.test("By afternoon the house was quiet.") && !DAY_NAMED.test("The clock in the hall stopped."));
  // her own nightwear, when the words name it, is the nightwear
  const own = storyWardrobe({ name: "LENA", scenes: [sc("LENA, in her striped pyjamas, sits up in bed.", { night: true }), sc("LENA creeps down the stairs.", { night: true }), sc("In the morning LENA walks to school.")] });
  assert.deepEqual(own.map((w) => w?.worn), ["her striped pyjamas", "her striped pyjamas", ""]);
});

test("the sentences: short, one a person, nothing for nobody", () => {
  assert.equal(wornLine("", { worn: "", from: "portrait" }, 1), "");
  assert.equal(wornLine("OMAR", null, 1), "");
  assert.equal(wornLine("OMAR", { worn: "", from: "portrait" }, 0), "");
  assert.ok(wornLine("OMAR", { worn: `a "grey" suit.`, from: "story" }, 1).includes("exactly this: a grey suit —"));
  assert.ok(wornLine("OMAR", { worn: "x".repeat(400), from: "story" }, 1).length < 420);
  const face = faceHeld("OMAR", 1);
  assert.ok(face.startsWith("OMAR's face is exactly the face in reference image 1") && face.includes("the same beard at the same length or the same clean-shaven chin"));
  assert.ok(face.length < 260);
  assert.equal(faceHeld("", 1), "");
});

test("no light in a hand the words do not put one in", () => {
  assert.equal(nightHands("OMAR sits bolt upright in bed.", true), NIGHT_HANDS);
  assert.equal(nightHands("OMAR sweeps a flashlight across the cellar.", true), "", "a light the words name is theirs to hold");
  assert.equal(nightHands("OMAR sits bolt upright in bed.", false), "");
});

test("wired: every told picture says the outfit and the face of each person in it", () => {
  const nar = read("app", "lib", "narrated-story.server.ts");
  const fn = nar.slice(nar.indexOf("export async function narratedSceneSeeds"), nar.indexOf("export async function", nar.indexOf("export async function narratedSceneSeeds") + 10));
  // decided from EVERY scene of the story, not only the ones drawn here
  // (…in one function shared with the piece's record — narrated-story.server.ts → storyWardrobes / wardrobeTrace)
  const shared = nar.slice(nar.indexOf("function storyWardrobes("), nar.indexOf("export type WardrobeTrace"));
  assert.ok(shared.includes("scenes: scenes.map((s, k) => ({ words: `${s?.visual || \"\"} ${s?.caption || \"\"}`, in: presentIn(name, s?.visual || \"\"), night: nightAt[k] }))"));
  assert.ok(fn.includes("const wornIn = storyWardrobes({ treatment: o.treatment, picked, tmpl, idea });"));
  assert.ok(fn.includes("if (wardrobeOn) here.forEach((c, n) => { if ((c.kind || \"person\") !== \"person\") return; notes.push(wornLine(c.name, wornIn(c.name, i), n + 1)); if (cam !== \"detail\") notes.push(faceHeld(c.name, n + 1, wornIn(c.name, i).from === \"night\" ? \"\" : headwearOf(c.look) || headwearOf(castEntry((o.treatment.cast || []).find((e) => sameCharacter(entryName(e), c.name)) || \"\").look))); });"));
  assert.ok(fn.includes("if (wardrobeOn && nightHands(visual, night)) notes.push(nightHands(visual, night));"));
  assert.ok(fn.includes("const wardrobeOn = process.env.STORY_WARDROBE !== \"off\";"), "and it can be switched off");
  // said among the scene's notes, which are in the prompt before the lock
  assert.ok(fn.indexOf("notes.push(wornLine(") < fn.indexOf("const promptOf = "));
});

test("the look and the redraw know a beard", () => {
  assert.ok(storyCastPrompt(1).includes("a full OR SHORT beard against a clean-shaven chin is false too"));
  assert.ok(storyCastPrompt(1).includes("too small, too dark or too turned away to tell is NOT a difference"));
  assert.ok(storyFix({ seen: [false], panels: false }, ["OMAR"]).includes("the same age, the same beard or the same clean-shaven chin"));
});

test("a scene's ask with the new sentences still fits the second model", () => {
  const notes = `${wornLine("OMAR", { worn: NIGHTCLOTHES, from: "night" }, 1)} ${faceHeld("OMAR", 1)} `.repeat(12);
  const fitted = fitStoryPrompt(`OMAR sits bolt upright in bed. ${notes}${NOTHING_WRITTEN}`);
  assert.ok(fitted.length <= 4000 && fitted.endsWith(NOTHING_WRITTEN));
});
