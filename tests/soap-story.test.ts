/* SOAPS (app/lib/soap-story.ts) — the episode made safe, who is in it and how they are built, its seconds, its price, what each model is asked. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { soapLengthOf, soapShotsMax, elsewhere, SOAP_IDEA_MAX, SOAP_CAST_MAX, SOAP_PLACES, soapMakeAsk, soapStock, soapStyleOf, soapRan, SOAP_CAST, SOAP_FOODS, SOAP_KINDS, soapActor, soapDressAsk, soapWhoAsk, soapWear, soapGoesOn, ownSoapActor, soapCastOf, soapTrimAsk, soapWords, soapWordsMax, SOAP_COGS, SOAP_LENGTHS, soapAsk, soapBuild, soapCaptions, soapOpenAsk, soapEngineOf, soapMinutes, soapSecondsOf, soapStillThere, soapStopped, soapStoryIn, soapTakeAsk, soapTimes, soapTokens } from "../app/lib/soap-story.ts";
import { cardsOffCuts, spokenWords } from "../app/lib/narrated-core.ts";
import { TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const RAW = { title: "TEST", world: "animals", seconds: 15, place: "A kitchen at night, a closed back door.", wear: { mittens: "a blue wrap dress", tom: "a white shirt", snow: "a black gown", ava: "a hat" }, shots: [
  { cast: ["mittens", "tom"], see: "Medium shot of both. She holds up his jacket", by: "mittens", say: "\"Whose fur is this, Tom?\"" },
  { cast: ["tom"], see: "Close on him, ears flat.", by: "tom", say: "It's mine." },
  { cast: ["mittens"], see: "Close on her.", by: "mittens", say: "You're orange." },
  { cast: ["mittens", "tom"], see: "The door opens.", by: "snow", say: "Tom. You forgot your tie." },
  { cast: ["mittens"], see: "Close on her eyes.", by: "", say: "" },
] };
test("an episode is made safe: only this world's cast, eight at most, a speaker is seen, quotes are ours to add", () => {
  const s = soapStoryIn(RAW)!;
  assert.deepEqual(soapStoryIn(JSON.stringify(s)), s);
  assert.equal(s.shots[0].say, "Whose fur is this, Tom?"); assert.deepEqual(s.shots[3].cast, ["mittens", "tom", "snow"]); assert.ok(!("ava" in s.wear));
  const crowd = soapStoryIn({ ...RAW, shots: [...RAW.shots.slice(0, 4), { cast: ["leo", "ava", "mittens"], see: "Leo walks in.", by: "leo", say: "Hello." }] })!;
  assert.deepEqual(crowd.shots[4], { cast: ["leo", "mittens"], see: "Leo walks in.", by: "leo", say: "Hello." });
  const full = soapStoryIn({ ...RAW, shots: [{ ...RAW.shots[0], cast: SOAP_CAST.filter((a) => a.world === "animals").slice(0, 12).map((a) => a.id) }, ...RAW.shots.slice(1)] })!; assert.equal(soapCastOf(full).length, SOAP_CAST_MAX);
  assert.equal(soapStoryIn({ ...RAW, world: "food" }), null); assert.equal(soapStoryIn({ ...RAW, place: "" }), null); assert.equal(soapStoryIn("not json"), null);
  assert.equal(soapStoryIn({ ...RAW, shots: RAW.shots.map((x) => ({ ...x, say: "" })) }), null, "somebody has to speak");
});
test("the shots fill the episode exactly, one after another, a long line longer than a short one", () => {
  for (const seconds of SOAP_LENGTHS) { const t = soapTimes(soapStoryIn({ ...RAW, seconds })!); assert.equal(t[0].from, 0); assert.equal(t[t.length - 1].to, seconds); assert.ok(t.every((x, i) => x.to > x.from && (!i || x.from === t[i - 1].to))); assert.ok(t[0].to - t[0].from > t[1].to - t[1].from); }
});
test("captions sit where the lines were heard, misheard words and all; unheard, on their own shots", () => {
  const s = soapStoryIn(RAW)!, heard = [2.3, 2.6, 2.9, 3.2, 3.6, 5.3, 5.6, 7, 7.4, 10.2, 11, 11.3, 11.6, 12].map((start) => ({ start, end: start + 0.25 }));
  const c = soapCaptions(s, heard);
  assert.deepEqual(c.map((x) => x.text), ["Whose fur is this, Tom?", "It's mine.", "You're orange.", "Tom. You forgot your tie."]);
  assert.ok(Math.abs(c[0].from - 2.22) < 0.02 && Math.abs(c[1].from - 5.22) < 0.02 && Math.abs(c[3].from - 10.12) < 0.02, JSON.stringify(c));
  assert.ok(c.every((x, i) => x.to > x.from && (!c[i + 1] || x.to <= c[i + 1].from)));
  const plan = soapTimes(s); assert.ok(soapCaptions(s, []).every((x) => plan.some((p) => x.from >= p.from && x.to <= p.to)));
});
test("sold at our share at both lengths; every face is in the repository, and a soap star is never named as a look", () => {
  for (const n of SOAP_LENGTHS) { const cost = SOAP_COGS.script + SOAP_COGS.picture + SOAP_COGS.dressed + SOAP_COGS.captions + SOAP_COGS.second * n; assert.ok(soapTokens(n) % 5 === 0 && 1 - cost / (soapTokens(n) * TOKEN_VALUE_ANNUAL) >= 0.3, String(soapTokens(n))); }
  for (const a of SOAP_CAST) { assert.ok(fs.statSync(new URL(`../public/soaps/${a.id}.jpg`, import.meta.url)).size > 5000, a.id); assert.ok(!new RegExp(`\\b${a.name}\\b`).test(a.look), a.name); }
  for (const f of ["demo.mp4", "demo.jpg"]) assert.ok(fs.existsSync(new URL(`../public/soaps/${f}`, import.meta.url)), f);
  assert.equal(new Set(SOAP_CAST.map((a) => a.id)).size, SOAP_CAST.length);
});
test("two women and two men of every species at the least, six children — and a child is only ever asked for as a child", () => {
  const an = SOAP_CAST.filter((a) => a.world === "animals"), grown = an.filter((a) => !a.kid), kids = an.filter((a) => a.kid);
  for (const k of SOAP_KINDS.filter((x) => x !== "Kids")) for (const sex of ["f", "m"]) assert.ok(grown.filter((a) => a.kind === k && a.sex === sex).length >= 2, `${k} ${sex}`);
  // every food has its woman and its man, side by side in the list
  for (const k of SOAP_FOODS) { const x = SOAP_CAST.filter((a) => a.kind === k), w = x.filter((a) => a.sex === "f"), m = x.filter((a) => a.sex === "m"); assert.ok(w.length >= 5 && w.length === m.length, k);
    const word = (l: string): string => l.match(/strawberry|blueberry|raspberry|blackberry|cherry|avocado|lime|banana|peach|watermelon|pineapple|lemon|tomato|onion|potato|broccoli|corn|chili|toast|brie|cheese|pizza|egg|donut/)![0].replace("brie", "cheese"); w.forEach((a, i) => assert.equal(word(a.look), word(m[i].look))); }
  assert.equal(kids.length, 6); assert.ok(kids.every((k) => k.kind === "Kids")); assert.equal(new Set(SOAP_CAST.map((a) => a.name)).size, SOAP_CAST.length);
  for (const k of kids) assert.ok(/CHILD/.test(soapBuild(k)) && !/curvy|bust|glamorous|masculine/.test(soapBuild(k)), k.id);
  for (const g of grown) assert.ok(/grown/.test(soapBuild(g)) && /dressed|masculine/.test(soapBuild(g)), g.id);
});
test("a maker's own creature acts like any other: only when it is theirs, by its own picture, in either world", () => {
  const mine = ownSoapActor({ rowId: "abc", name: "Bubbles", desc: 'a pink "axolotl"\nwith frills', gender: "f", img: "/renders/x.jpg" });
  const raw = { ...RAW, shots: RAW.shots.map((x) => ({ ...x, cast: x.cast.map((c) => (c === "tom" ? "own:abc" : c)), by: x.by === "tom" ? "own:abc" : x.by })) };
  assert.ok(!soapCastOf(soapStoryIn(raw)!).some((a) => a.own), "not handed over, not in it");
  const s = soapStoryIn(raw, [mine])!, o = soapOpenAsk(s, [mine]);
  assert.ok(soapCastOf(s, [mine]).some((a) => a.id === "own:abc")); assert.ok(o.refs.includes("own:abc") && o.ask.includes("a pink axolotl with frills") && !/bust|masculine man/.test(soapBuild(mine)));
  assert.ok(soapTakeAsk(s, undefined, [mine]).ask.includes('BUBBLES says: "It\'s mine."'));
  assert.ok(soapAsk({ world: "food", idea: "", cast: ["own:abc"], seconds: 15, lang: "English", own: [mine] }).includes("own:abc (Bubbles"));
});
test("what the maker typed is followed: kept whole, held against the script once, and it may go from place to place", () => {
  assert.ok(SOAP_IDEA_MAX >= 1500); const long = "He finds a kitten under a hedge. ".repeat(40).trim(), p = soapAsk({ world: "animals", idea: long, cast: ["tom"], seconds: 30, lang: "English" });
  assert.ok(p.includes(long)); assert.ok(!soapAsk({ world: "animals", idea: "", cast: [], seconds: 15, lang: "English" }).includes("ORDER"));
  const s = soapStoryIn({ ...RAW, idea: long, shots: RAW.shots.map((x, i) => (i === 3 ? { ...x, where: "A garden at dawn" } : x)) })!;
  assert.equal(s.idea, long); assert.deepEqual(soapStoryIn(JSON.stringify(s)), s); assert.equal(s.shots[3].where, "A garden at dawn"); assert.ok(!("where" in s.shots[0]));
  const after = soapTakeAsk({ ...s, shots: [...s.shots.slice(0, 4), { cast: ["mittens"], see: "Close on her.", by: "", say: "" }] }).ask; assert.ok(after.includes("(still here: A garden at dawn) Close on her."));
  assert.ok(fs.readFileSync(new URL("../app/lib/soap-story.server.ts", import.meta.url), "utf8").includes("refs: [`${base}${picture}`, ...t.refs"), "the opening picture is the take's @Image1");
  const t = soapTakeAsk(s).ask; assert.ok(t.includes("NEW PLACE, a clean cut to: A garden at dawn.") && t.includes("WHERE IT STARTS") && !soapTakeAsk(soapStoryIn(RAW)!).ask.includes("NEW PLACE"));
  assert.ok(soapTrimAsk(s).includes("word for word"));
});
test("a cut is a cut only when it goes somewhere, or some time has passed", () => {
  assert.ok(!elsewhere("The kitchen counter", "The kitchen stove") && !elsewhere("The ring", "The ring") && !elsewhere("Pearl's living room with a fireplace glowing", "Pearl's living room, door to hallway"));
  assert.ok(elsewhere("A suburban street in heavy rain at night", "Pearl's living room with a fireplace") && elsewhere("Pearl's living room", "Pearl's living room, the next morning, soft daylight"));
  const w = ["A street in heavy rain at night", "A living room with a fireplace", "The living room, by the fireplace", "The living room the next morning", "The living room, morning"], s = soapStoryIn({ ...RAW, place: "A street, then a room", shots: RAW.shots.map((x, i) => ({ ...x, where: w[i] })) })!;
  assert.equal(s.place, w[0]); assert.deepEqual(s.shots.map((x) => x.where || ""), ["", w[1], "", w[3], ""]); assert.deepEqual(soapStoryIn(JSON.stringify(s)), s);
});
test("a script with too much talking goes back once with the count it has to come down to", () => {
  const s = soapStoryIn({ ...RAW, shots: RAW.shots.map((x) => ({ ...x, say: x.say && "one two three four five six seven eight nine ten" })) })!;
  assert.ok(soapWords(s) > soapWordsMax(15)); const p = soapTrimAsk(s); assert.ok(p.includes("come to 40 words") && p.includes("25 words or fewer") && p.includes(JSON.stringify(s)));
});
test("the writer is given who was picked, the idea as an order, the words there is time for, and the last episode", () => {
  const p = soapAsk({ world: "animals", idea: 'he hid a "second phone"', cast: ["tom", "ava", "snow"], seconds: 15, lang: "Spanish" });
  for (const w of ["tom (Tom", "snow (Snow", "THE MAKER'S ORDER", "WINS over every rule below except rule 9", "he hid a 'second phone'", "in Spanish", "27 spoken words", "nothing sexual", "no child is hurt"]) assert.ok(p.includes(w), w);
  assert.ok(!p.includes("ava (") && !p.includes("mittens (") && !p.includes("THIS IS EPISODE"));
  const n = soapAsk({ world: "animals", idea: "", cast: [], seconds: 30, lang: "English", after: soapStoryIn(RAW) });
  assert.ok(n.includes('THIS IS EPISODE 2 of "TEST"') && n.includes('Snow: "Tom. You forgot your tie."'));
});
test("the next episode is the same moment: same room, same clothes, and the last picture shows the room", () => {
  const one = soapStoryIn(RAW)!, two = soapGoesOn(soapStoryIn({ ...RAW, episode: 2, place: "Another room.", wear: { mittens: "a suit", tom: "a hat", snow: "a coat" } })!, one);
  assert.equal(two.place, one.place); assert.equal(two.wear.mittens, "a blue wrap dress"); assert.equal(two.wear.snow, "a black gown"); assert.equal(soapGoesOn(one, null), one);
  const p = soapOpenAsk(two, [], true); assert.deepEqual(p.refs, ["mittens", "tom"]); assert.ok(p.ask.includes("Reference picture 3 is THIS SAME PLACE") && !soapOpenAsk(two).ask.includes("SAME PLACE"));
  const n = soapAsk({ world: "animals", idea: "", cast: [], seconds: 15, lang: "English", after: one }); assert.ok(n.includes("Mittens, a blue wrap dress") && n.includes("the SAME clothes"));
});
test("everybody is dressed: jewellery is not clothes, and whoever comes in later is drawn in this episode's clothes first", () => {
  const s = soapStoryIn({ ...RAW, wear: { mittens: "a blue wrap dress", snow: "a silver pendant" } })!, snow = soapActor("snow")!, tom = soapActor("tom")!;
  assert.equal(soapWear(s, soapActor("mittens")!), "a blue wrap dress"); assert.equal(soapWear(s, snow), "the complete outfit of their reference picture, with a silver pendant"); assert.equal(soapWear(s, tom), "the complete outfit of their reference picture");
  assert.ok(soapDressAsk(s, snow).includes("fully clothed in the complete outfit"));
  for (const ask of [soapOpenAsk(s).ask, soapTakeAsk(s).ask]) assert.ok(ask.includes("fully clothed from neck to knee in every shot"));
  assert.ok(soapWhoAsk([snow]).includes("exactly one character, a white long-haired Persian cat with long platinum-blonde waves (human hair), and nobody else")); assert.ok(soapOpenAsk(s, [], true).ask.includes("Its people are NOT in the new picture"));
  for (const w of ["a charcoal three-piece suit", "scrubs", "a red plaid shirt and jeans"]) assert.equal(soapWear({ wear: { tom: w } }, tom), w);
});
test("the opening picture holds only who is in the first shot; whoever comes later is brought to the take by their own portrait", () => {
  const s = soapStoryIn(RAW)!, o = soapOpenAsk(s), t = soapTakeAsk(s);
  assert.deepEqual(o.refs, ["mittens", "tom"]); assert.ok(o.ask.includes("reference picture 2") && !o.ask.includes("Persian") && o.ask.includes("a blue wrap dress") && !/\b(Tom|Mittens)\b/.test(o.ask.replace(/THE MOMENT.*/, "")));
  assert.deepEqual(t.refs, ["snow"]); assert.ok(t.ask.includes("Start exactly on @Image1") && t.ask.includes("the one in @Image2"));
  assert.ok(t.ask.includes('SNOW says: "Tom. You forgot your tie."') && t.ask.includes("Nobody speaks.") && t.ask.includes("0-"));
});

test("whoever the story mentions is in it: a father is invented, drawn, speaks as himself, and is the same man next time", () => {
  const dad = { id: "new1", name: "Frank", sex: "m", kid: false, look: "an old grey-muzzled tabby cat in glasses", voice: "a gruff old man's voice", like: "mittens" };
  const raw = { ...RAW, extras: [dad, { ...dad, id: "new2", name: "Nobody" }, { ...dad, id: "leo" }], wear: { ...RAW.wear, new1: "a brown cardigan and trousers" }, shots: RAW.shots.map((x, i) => (i === 3 ? { cast: ["mittens", "new1"], see: "Frank steps in.", by: "new1", say: "Is this him?" } : x)) };
  const s = soapStoryIn(raw)!; assert.deepEqual(s.extras!.map((x) => x.id), ["new1"], "only who is really in it, and no id of ours"); assert.deepEqual(soapStoryIn(JSON.stringify(s)), s);
  const frank = soapCastOf(s).find((a) => a.id === "new1")!; assert.ok(frank.made && !frank.own);
  const t = soapTakeAsk(s); assert.deepEqual(t.refs, ["new1"]); assert.ok(t.ask.includes('FRANK says: "Is this him?"') && t.ask.includes("FRANK is an old grey-muzzled tabby cat") && t.ask.includes("a brown cardigan"));
  const m = soapMakeAsk(s, frank, true); assert.ok(m.includes("FAMILY of the character in reference picture 2") && m.includes("DIFFERENT person") && m.includes("a brown cardigan and trousers") && !/bust|curvy/.test(m)); assert.ok(!soapMakeAsk(s, frank, false).includes("FAMILY"));
  const next = soapGoesOn(soapStoryIn({ ...raw, episode: 2, extras: [{ ...dad, look: "a young cat" }] })!, s); assert.equal(next.extras![0].look, dad.look);
  assert.ok(soapAsk({ world: "animals", idea: "", cast: [], seconds: 15, lang: "English", after: s }).includes("new1 (Frank"));
  const p = soapAsk({ world: "animals", idea: "Her father walks in", cast: ["mittens"], seconds: 15, lang: "English" }); assert.ok(p.includes("YOU ARE NOT LIMITED TO THE CAST") && p.includes("is INVENTED by you") && !p.includes("played by whoever"));
  assert.ok(!soapStoryIn({ ...raw, extras: [{ ...dad, pic: "https://x.com/a.jpg" }] })!.extras![0].pic, "a picture is one of ours or none");
});
test("the language, the captions and the place that were picked go where they are used", () => {
  const s = soapStoryIn({ ...RAW, lang: "ur", captions: "highlight" })!; assert.equal(s.lang, "ur"); assert.equal(s.captions, "highlight"); assert.ok(soapTakeAsk(s).ask.includes("They speak Urdu")); assert.ok(!soapTakeAsk(soapStoryIn({ ...RAW, lang: "en" })!).ask.includes("They speak"));
  assert.ok(!("lang" in soapStoryIn({ ...RAW, lang: "xx" })!));
  const p = soapAsk({ world: "food", idea: "", cast: [], seconds: 15, lang: "English", place: SOAP_PLACES[2].say }); assert.ok(p.includes(`THE PLACE THE MAKER CHOSE: ${SOAP_PLACES[2].say}`));
  for (const x of SOAP_PLACES) assert.ok(fs.existsSync(new URL(`../public/soaps/room/${x.key}.webp`, import.meta.url)), x.key);
  const ran = soapRan(s, []); assert.equal(ran.length, s.shots.length); assert.ok(ran.every((x) => x > 0) && Math.abs(ran.reduce((a, b) => a + b, 0) - 15) < 0.5, String(ran));
});

test("a soap opens on its biggest moment, unless the order starts calmly (the owner, 12-23: attention)", () => {
  const p = soapAsk({ world: "animals", idea: "", cast: [], seconds: 15, lang: "English" }); assert.ok(p.includes("THE FIRST SECOND STOPS A THUMB") && p.includes("unless the order starts calmly") && p.includes("nothing sexual"));
});

test("any animal the maker names is made, styled like the rest of the cast (the owner, 12-23)", () => {
  const pen = { id: "new1", name: "Pip", sex: "f", kid: false, look: "an emperor penguin, black and white feathers, long black hair", voice: "bright", like: "" };
  const s = soapStoryIn({ ...RAW, extras: [pen], shots: RAW.shots.map((x, i) => (i === 3 ? { cast: ["mittens", "new1"], see: "Pip walks in.", by: "new1", say: "Surprise." } : x)) })!, pip = soapCastOf(s).find((a) => a.id === "new1")!;
  const m = soapMakeAsk(s, pip, false); assert.ok(m.includes("an emperor penguin") && m.includes("Reference picture 1 shows only the STYLE") && m.includes("hourglass") && !m.includes("picture 2"));
  assert.ok(/of exactly the age/.test(soapBuild({ ...pip, look: "an old walrus with a grey moustache" })), "an old one stays old");
  assert.equal(soapStyleOf(pip), "mittens"); assert.equal(soapStyleOf({ world: "food", sex: "m" }), "marzano"); for (const id of ["mittens", "oscar", "bean", "scarlett", "marzano"]) assert.ok(soapActor(id), id);
  assert.ok(soapAsk({ world: "animals", idea: "A penguin and a flamingo fall in love", cast: [], seconds: 15, lang: "English" }).includes("ANY kind the order names is right"));
  const page = fs.readFileSync(new URL("../app/routes/web.soaps.tsx", import.meta.url), "utf8"); assert.ok(page.includes('!touched ? { ours: "1" }') && page.includes("const cast = own2 ? []"));
});

test("the secret comes out in the first shot (12-23: a wedding soap opened on a toast)", () => {
  assert.ok(soapAsk({ world: "animals", idea: "", cast: [], seconds: 15, lang: "English" }).includes("comes out in the FIRST shot"));
});

test("a new character is never styled after one of its own kind, and nobody is shown our own error words (12-23)", () => {
  const at = (sex: "f" | "m", look: string, kid = false) => soapStyleOf({ world: "animals", sex, kid, look });
  assert.equal(at("f", "adult cat with sleek grey fur"), "roxy"); assert.equal(at("m", "a ginger tabby"), "max"); assert.equal(at("f", "a flamingo"), "mittens"); assert.equal(at("f", "a small kitten", true), "peanut");
  assert.equal(soapStyleOf({ world: "food", sex: "f", look: "a strawberry" }), "violet"); assert.equal(soapStyleOf({ world: "food", sex: "m", look: "an old tomato" }), "lorenzo");
  for (const id of ["roxy", "max", "peanut", "violet", "lorenzo"]) assert.ok(soapActor(id), id);
  assert.ok(fs.readFileSync(new URL("../app/routes/web.soaps.tsx", import.meta.url), "utf8").includes("That one did not come out right"));
});

test("who a drawn character is, is held loosely; that they are dressed is not (the owner, 12-23)", () => {
  const s = fs.readFileSync(new URL("../app/lib/soap-story.server.ts", import.meta.url), "utf8");
  assert.ok(s.includes("if (j.dressed && (j.right || near)) return u;") && s.includes("if (near) return near;") && s.includes("if (j.dressed) near = u;"));
});

test("the guests are of the same world as the cast (12-23)", () => {
  const s = soapStoryIn(RAW)!; assert.ok(soapTakeAsk(s).ask.includes("There are no humans in this world")); assert.ok(soapTakeAsk(s).ask.includes(s.world === "food" ? "food-headed" : "animal-headed"));
});

test("Start leaves for the writers' room, and filming shows the film rolling, as a film does (the owner, 12-23)", () => {
  const s = fs.readFileSync(new URL("../app/routes/web.soaps.tsx", import.meta.url), "utf8");
  assert.ok(s.includes("<WritersRoom t={t}") && s.includes("<RenderRoom t={t}") && s.includes("{!inside ? <section") && !s.includes("so-wait\" role"));
});

test("a soap is any length to 30 s and any shape, by the films' own controls (the owner, 12-23)", () => {
  assert.equal(soapLengthOf(20), 20); assert.equal(soapLengthOf(17), 15); for (const n of SOAP_LENGTHS) assert.ok(soapShotsMax(n) >= 4 && soapWordsMax(n) > n);
  assert.equal(soapStoryIn({ ...RAW, shape: "16:9" })!.shape, "16:9"); assert.equal(soapStoryIn({ ...RAW, shape: "4:7" })!.shape, undefined); assert.ok(soapOpenAsk(soapStoryIn({ ...RAW, shape: "16:9" })!).ask.includes("widescreen"));
  const s = fs.readFileSync(new URL("../app/routes/web.soaps.tsx", import.meta.url), "utf8"); assert.ok(s.includes("<LengthSlider") && s.includes("so-arr") && s.includes("setShape(x)"));
});

test("no stock soap lines, and nothing their last soaps already said (the owner, 12-23: 'let me explain' three times running)", () => {
  const p = soapAsk({ world: "food", idea: "", cast: [], seconds: 15, lang: "English", used: ["Stop the wedding!"] }); assert.ok(p.includes("NO STOCK SOAP LINES") && p.includes('"Stop the wedding!"'));
  const with_ = (say: string) => soapStoryIn({ ...RAW, shots: RAW.shots.map((x, i) => (i === 0 ? { ...x, by: x.cast[0], say } : x)) })!;
  assert.ok(soapStock(with_("Scarlett, let me explain!")) && soapStock(with_("I can explain everything!")) && !soapStock(with_("Who told you?")) && !soapStock(with_("Let me explain."), "he says let me explain"));
});

test("one writer, taught, and a walk to a new place is one unbroken shot (12-24)", () => {
  const src = fs.readFileSync(new URL("../app/lib/soap-story.server.ts", import.meta.url), "utf8"); assert.ok(!src.includes("soapCheckAsk") && src.includes('told(ask, "high")') && !src.includes('"medium"'));
  const ask = soapAsk({ world: "animals", idea: "They run out of the kitchen into the garden", cast: [], seconds: 20, lang: "English" }); assert.ok(ask.includes("BOTH places in the frame") && ask.includes("piece by piece") && ask.includes("WHAT YOU KNOW ABOUT HOW THESE FILMS ARE MADE"));
  const base = soapStoryIn(RAW)!, raw = { ...base, place: "A kitchen at night, one lamp", shots: base.shots.map((x, i) => (i === 1 ? { ...x, where: "A garden at dawn, wet grass", walk: true } : { ...x, walk: true })) };
  const s = soapStoryIn(raw)!; assert.equal(s.shots[1].walk, true); assert.ok(!s.shots[0].walk); assert.match(soapTakeAsk(s).ask, /they get there in this one unbroken shot, the place they leave and the new one both in the frame: A garden at dawn/);
});

test("what the writer wrote for a shot arrives whole (12-24: cut at 260 letters, mid-sentence)", () => {
  const base = soapStoryIn(RAW)!, long = "One unbroken shot, the camera travelling left to right with her. " + "She walks past the table and the window, out of the door and into the rain. ".repeat(6).trim();
  const s = soapStoryIn({ ...base, shots: base.shots.map((x, i) => (i ? x : { ...x, see: long })) })!; assert.equal(s.shots[0].see, long); assert.ok(soapTakeAsk(s).ask.includes(long));
});

test("a soap can be filmed on Wan, as written, by an admin; everybody else's is Kling's (12-24)", () => {
  assert.equal(soapStoryIn({ ...soapStoryIn(RAW)!, engine: "wan30" })!.engine, "wan30"); assert.equal(soapStoryIn({ ...soapStoryIn(RAW)!, engine: "sora" })!.engine, undefined);
  const src = fs.readFileSync(new URL("../app/lib/soap-story.server.ts", import.meta.url), "utf8"), page = fs.readFileSync(new URL("../app/routes/web.soaps.tsx", import.meta.url), "utf8");
  assert.ok(src.includes('if (engine === "wan30") made.take.input.enable_prompt_expansion = false;') && page.includes("if (!admin) delete story.engine;"));
});

test("no human legs, no human guests (12-24)", () => {
  const s = soapStoryIn(RAW)!, t = soapTakeAsk(s).ask;
  assert.ok(t.includes("ONLY the characters named here") && !/waiters, passers-by/.test(t) && /Any leg or arm the clothes leave bare/.test(t) && /wear shoes/.test(t) && !/only on head, neck, arms and hands/.test(t));
});

test("Wan films a soap unless an admin asks for Kling (12-24)", () => { const s = soapStoryIn(RAW)!; assert.equal(soapEngineOf(s), "wan30"); assert.equal(soapEngineOf({ ...s, engine: "kling4" }), "kling4"); });
test("no word is said for four seconds (12-24)", () => {
  const w = spokenWords([{ word: "Póntelo.", start: 10.636, end: 13.28 }, { word: "上", start: 8.775, end: 12.677 }, { word: "perro.", start: 5.8, end: 6.1 }]);
  assert.ok(w[0].end < 12 && w[1].end < 9.6 && w[2].end === 6.1 && w[0].start === 10.636);
});

test("a caption does not sit over the next shot (12-24)", () => {
  const w = (text: string, t0: number, t1: number) => ({ text, t0, t1 }), c = cardsOffCuts([{ text: "DE CHIEN", t0: 2.6, t1: 4.4, words: [w("DE", 2.6, 2.8), w(" CHIEN", 2.8, 4.4)] }, { text: "OUI", t0: 6.4, t1: 6.9 }], [3.5, 6.5]);
  assert.ok(Math.abs(c[0].t1 - 3.48) < 1e-9 && c[0].words![1].t1 < 3.5); assert.equal(c[1].t1, 6.9);
});

test("the next episode opens where the last one STOPPED (12-24)", () => {
  const one = soapStoryIn(RAW)!; assert.deepEqual(soapStopped(one), { place: one.place, at: null });
  const moved = { ...one, shots: one.shots.map((x, i) => (i === 1 ? { ...x, where: "The parking lot at night." } : x)) }, st = soapStopped(moved);
  assert.equal(st.place, "The parking lot at night."); assert.ok(st.at! > soapTimes(moved)[1].from && st.at! < moved.seconds);
  assert.equal(soapGoesOn(soapStoryIn({ ...RAW, episode: 2 })!, moved).place, "The parking lot at night.");
});

test("somebody invented for the last episode is still in the next one (12-24)", () => {
  const ruby = { id: "new1", name: "Ruby", sex: "f" as const, look: "a grey cat", voice: "sweet" }, one = { ...soapStoryIn(RAW)!, extras: [ruby] };
  const raw = { ...RAW, extras: [], shots: RAW.shots.map((x: { cast: string[] }, i: number) => (i ? x : { ...x, cast: [...x.cast.slice(0, 1), "new1"] })) };
  assert.ok(!soapStoryIn(raw)!.shots[0].cast.includes("new1"));
  const two = soapStoryIn(soapStillThere(raw, one))!; assert.ok(two.shots[0].cast.includes("new1")); assert.equal(two.extras![0].name, "Ruby");
});

test("a soap says how long it really takes (12-24)", () => {
  for (const n of SOAP_LENGTHS) { const [a, b] = soapMinutes(n); assert.ok(a < b && b >= 8); } assert.deepEqual(soapMinutes(15), [6, 9]); assert.deepEqual(soapMinutes(30), [7, 15]);
  assert.equal(soapSecondsOf(JSON.stringify({ seconds: 20 })), 20); assert.equal(soapSecondsOf("{"), 30);
});

test("characters are unlimited (12-24)", () => {
  const api = fs.readFileSync(new URL("../app/routes/api.character.tsx", import.meta.url), "utf8"), soaps = fs.readFileSync(new URL("../app/lib/soap-story.server.ts", import.meta.url), "utf8");
  assert.ok(!/MAX_CUSTOM_PRESENTERS|delete one to create another/.test(api)); assert.ok(!/customAvatar\.findMany\([^\n]*take:/.test(soaps));
});

test("voices are unlimited too, and stay with admins until they have a price (12-24)", () => {
  const v = fs.readFileSync(new URL("../app/lib/voice-clone.server.ts", import.meta.url), "utf8"); assert.ok(!/MAX_VOICE_CLONES|remove one to add another/.test(v) && /return isAdminEmail\(account\.email\);/.test(v));
});

test("THEIR OWN LOOK (the owner's switch, 12-29): the cast wear their picture's outfit, the writer is told, and an episode keeps it", () => {
  const story = soapStoryIn(RAW)!, kept = soapStoryIn({ ...RAW, keepLook: true })!, mittens = soapActor("mittens")!;
  assert.ok(soapWear(story, mittens).includes("blue wrap dress") && !story.keepLook, "dressed for the story unless asked");
  assert.equal(kept.keepLook, true);
  assert.equal(soapWear(kept, mittens), "the complete outfit of their reference picture, unchanged");
  const ask = (keepLook?: boolean) => soapAsk({ world: "animals", idea: "", cast: ["mittens", "tom"], seconds: 15, lang: "English", keepLook });
  assert.ok(ask(true).includes("8b. THE CAST KEEP THEIR OWN LOOK") && !ask().includes("8b."));
  const srv = fs.readFileSync(new URL("../app/lib/soap-story.server.ts", import.meta.url), "utf8"), page = fs.readFileSync(new URL("../app/routes/web.soaps.tsx", import.meta.url), "utf8");
  assert.ok(srv.includes("const keepLook = o.after ? !!o.after.keepLook : !!o.keepLook;"), "the next episode keeps what its show began with");
  assert.ok(page.includes('keepLook: form.get("clothes") !== "story"') && page.includes('useState<"own" | "story">("own")'), "their own look unless the maker picks the story's clothes");
});
