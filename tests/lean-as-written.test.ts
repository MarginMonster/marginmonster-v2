/* THE SCRIPT IS FILMED AS IT IS WRITTEN — every acted genre (2026-12-19).
 *
 * The owner: "keep fixing the the code that rewrites script after writer. please we need accurate stories that are actually
 * good" and "we will need all of the genres up to par on the good fixes and intelligent writer system."
 *
 * What stood between the writer and the film, found by replaying the live chain with the model calls faked:
 *   - a "held" check written for the engine before this one sent three of seven correctly written shots back to lose the
 *     opening line and "backs away"; a 5-second shot was set to 12; the creature was glued onto the last shot in code;
 *   - an unused cast name was glued onto "a hand" ("DANIEL (MEI (a hand)) reaches for the dryer door");
 *   - "The house at night: the kitchen" and "…: the upstairs hallway" were made one place;
 *   - an answer one shot long lost its ending; "MEI (whispering): Go." lost its speaker;
 *   - the head writer was handed the page's short rules inside 17,000 characters of older, contrary checks;
 *   - every genre but horror was written from 47,000 characters that put both people in every shot.
 *
 * These pin the pure parts (lean-brief.ts, head-writer.ts, film-length.ts) and, by its source, that film-engine.server.ts
 * skips each older pass for a script written on the page. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEAN_BRIEF_RULES_BEFORE, LEAN_BRIEF_RULES_SHORT, LEAN_TREATMENT_SCHEMA, leanBriefFrom, leanCaption, leanFieldsFor, leanRulesFor, leanRulesNow, leanShotsKept } from "../app/lib/lean-brief.ts";
import { beatCheckNote, coldReadNote, fitAsk, headWriterAsk, nameTheUnnamed, roomCheckNote, takeFit } from "../app/lib/head-writer.ts";
import { oneRoomOneName, placeNameOf } from "../app/lib/film-length.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const numbers = (rules: string): number[] => rules.split("\n").map((l) => Number((/^(\d+)\. /.exec(l) || [])[1])).filter(Boolean);

test("the rules are the film's own: a creature's two only where there is a creature, the ending by genre, numbered in a row", () => {
  const horror = leanRulesFor({ genre: "horror", creature: true });
  assert.equal(horror, LEAN_BRIEF_RULES_SHORT);
  // (UPDATED 2026-12-20: rules 10 and 11 — WRITE WHAT WE SEE, A WARNING IS ANSWERED — and rule 9's example, from the Room Nine
  //  rerun; the owner: "Do what you think is right". Every genre has them; the creature's two and the ending are 12–14.)
  assert.deepEqual(numbers(horror), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
  assert.match(horror, /FEAR IS AN ACTION/);
  assert.match(horror, /WHEN THE CREATURE IS FIRST SEEN/);
  assert.match(horror, /Most shots have no line\./);
  assert.match(horror, /they get away, or it gets them/);
  for (const genre of ["comedy", "thriller", "action", "romance", "scifi", "fantasy", "mystery", "testmovie", "moral"]) {
    const r = leanRulesFor({ genre });
    // (UPDATED 2026-12-23: a comedy has four of its own after them — the owner: "Yes do it")
    assert.deepEqual(numbers(r), Array.from({ length: genre === "comedy" ? 19 : 15 }, (_, i) => i + 1), genre);
    assert.doesNotMatch(r, /CREATURE|creature|FEAR IS AN ACTION|Most shots have no line|it gets them/, genre);
    assert.match(r, /THE LAST SHOT ENDS IT: the story's turn lands there, and we see it\./, genre);
    // (the rules every genre shares, word for word with horror's)
    for (const n of [1, 2, 4, 5, 7, 8, 10, 11, 12]) assert.ok(r.includes(horror.split("\n")[n]), `${genre} rule ${n}`);
    // (12-19: rules 8 and 9 — where a thing is, where everyone stays — took the page from ~2,000 to ~2,300 characters)
    // (UPDATED 2026-12-20: rules 10, 11 and rule 9's example took them to ~2,390)
    assert.ok(r.length < (genre === "comedy" ? 4010 : 3550), `${genre}: ${r.length} chars`);
  }
  assert.ok(horror.length < 4100, String(horror.length)); // (UPDATED 2026-12-20: ~2,840 with rules 10, 11 and rule 9's example; ~2,960 with the last shot's one big move)
  assert.match(horror, /one big move we see happen \(it grabs one of them; they run out the door\)\. Never a pose: nobody just looms, stares or cowers\./);
  // (LEAN_BRIEF_FULL=on brings the 22 back for a horror film only — another genre has no such set)
  assert.equal(leanRulesNow({ LEAN_BRIEF_FULL: "on" }, { genre: "comedy" }), leanRulesFor({ genre: "comedy" }));
});

test("a place is asked for by NAME and by what is in it; the count is the writer's, the seconds the engine's", () => {
  const r = leanRulesFor({ genre: "comedy" });
  assert.match(r, /4\. WHERE is written "Name: the few things in it" \("Basement: concrete floor, wooden stairs, one metal shelf"\), in the SAME words every time we are there\. Whatever a shot uses \(a door, a window, the stairs\) is in its WHERE\. It is filmed as one continuous take, and the video model makes the cuts between your shots\. Stay in ONE place unless the idea goes somewhere else\./);
  assert.match(r, /5\. CHANGING PLACES\./); assert.match(r, /a dream, a vision, a teleport/);
  assert.match(r, /8\. MAKE IT FIT: nobody trims it later\. A silent shot is 3 seconds, a spoken one its words divided by 3 \(in Chinese, characters by 5\), plus 1\.5\./);
  assert.match(r, /3\. NAME EVERYONE WHO IS IN THE SHOT, in capitals, in that shot's own words — never only "he" or "she"\. Name NOBODY who is not in it/);
});

test("the answer is asked for — and shaped — in only what the engine reads", () => {
  const f = leanFieldsFor({ creature: false });
  for (const gone of ["staging", "\"beat\"", "\"who\"", "\"solo\"", "\"button\"", "\"places\"", "keyObject", "\"figure\"", "\"feel\""]) assert.ok(!f.includes(gone), gone);
  for (const kept of ["\"title\"", "\"musicMood\"", "\"cast\"", "\"scenes\"", "\"visual\"", "\"where\"", "\"caption\"", "\"tone\"", "\"secs\""]) assert.ok(f.includes(kept), kept);
  assert.match(leanFieldsFor({ creature: true }), /"figure": the creature's NAME in capitals/);
  assert.deepEqual(Object.keys(LEAN_TREATMENT_SCHEMA.properties.scenes.items.properties), ["visual", "where", "caption", "tone", "secs"]);
  assert.deepEqual([...LEAN_TREATMENT_SCHEMA.properties.scenes.items.required], ["visual", "where", "caption"]);
});

const LONG_COMEDY = [
  "You are a genius artistic director…",
  "Write a short COMEDY SKETCH: two people, one escalating misunderstanding.",
  'THEME / what it\'s about: "a man returns a toaster he never bought". Tell EXACTLY this.',
  "EVERY CHARACTER IS OUR OWN: when the idea names a character that already exists, it is only a hint.",
  "THE CAST IS ALREADY CHOSEN — write the story for exactly these characters: OMAR — a man; MEI — a woman. Use these exact names in every scene and never rename them. THE CHOSEN CAST PLAY THE IDEA'S ROLES: long old text.",
  "CAST GENDERS — honour these EXACTLY: OMAR is MALE; MEI is FEMALE.",
  "ALWAYS THE SAME TWO — both are in every shot.",
  "THE LENGTH IS 23 SECONDS — the film is metered in seconds.",
  "• THE TITLE — two to five words, and its own.",
  "IT IS TODAY'S REAL WORLD unless the idea says otherwise: places look real.",
  "SAFETY: keep it general and true — invent NO statistics. CHILDREN STAY CHILDREN.",
  "LAST, BEFORE YOU ANSWER: read it again.",
].join("\n");

test("any acted genre is briefed on the page: the maker's own lines word for word, the genre's own safety line, none of the two-hander rules", () => {
  const lean = leanBriefFrom(LONG_COMEDY, { scenes: 7, genre: "comedy" })!;
  assert.ok(lean, "a comedy has a page");
  assert.match(lean, /^You are a film director and screenwriter who writes short comedy films people watch twice\./);
  assert.ok(lean.includes("Write a short COMEDY SKETCH: two people, one escalating misunderstanding."));
  assert.ok(lean.includes('THEME / what it\'s about: "a man returns a toaster he never bought". Tell EXACTLY this.'));
  assert.ok(lean.includes("EVERY CHARACTER IS OUR OWN: when the idea names a character that already exists, it is only a hint."), "the originals-only line is kept");
  assert.ok(lean.includes("OMAR — a man; MEI — a woman."));
  assert.ok(lean.includes("CAST GENDERS — honour these EXACTLY"));
  assert.ok(lean.includes("SAFETY: keep it general and true — invent NO statistics. CHILDREN STAY CHILDREN."));
  assert.ok(lean.includes("Write it as at most 7 consecutive SHOTS, 23 seconds in all and never over."));
  assert.ok(lean.includes(leanRulesFor({ genre: "comedy" })));
  assert.ok(lean.includes(leanFieldsFor({ creature: false, more: true })), "outside horror the fields let in the one more person a story turns on");
  assert.doesNotMatch(lean, /ALWAYS THE SAME TWO|both are in every shot|THE THREAT|FEAR IS AN ACTION|This is FICTIONAL/);
  // (12-19: rules 8 and 9 — where a thing is, where everyone stays — added ~340 characters)
  assert.ok(lean.length < 13700, String(lean.length)); // (12-24: +its genre paragraph, ~450) (12-24: what three filmed tests taught — arriving once, clothes, whose hand — ~500 characters) (12-23: whoever the idea mentions is in it, ~350 characters) // (UPDATED 2026-12-20: rules 10, 11 and rule 9's example added ~400 characters; the last shot's one big move ~120 more)
  // (a long brief that cannot be read safely is used whole: no page)
  assert.equal(leanBriefFrom(LONG_COMEDY.replace(/^SAFETY:.*$/m, ""), { scenes: 7, genre: "comedy" }), null);
  // (A HORROR FILM TODAY'S ENGINE FILMS — a creature in a customer's cast — IS LEFT AS IT WAS: the rules as they stood before
  //  12-19, word for word, and the fields that engine reads. Checked against the live code call by call with the free replay.)
  const horrorLong = LONG_COMEDY.replace("SAFETY: keep it general and true — invent NO statistics.", "This is FICTIONAL horror for an entertainment video.");
  const old = leanBriefFrom(horrorLong, { scenes: 7, genre: "horror", oldFields: true })!;
  assert.match(old, /"staging"/);
  assert.ok(old.includes(LEAN_BRIEF_RULES_BEFORE));
  assert.ok(!old.includes("WHEN THE CREATURE IS FIRST SEEN STANDING OR HIDING"));
  assert.equal(LEAN_BRIEF_RULES_BEFORE.split("\n").length, 11, "the head line and the ten rules");
  assert.ok(LEAN_BRIEF_RULES_BEFORE.includes("3. NAME WHO IS IN THE SHOT, in capitals, and nobody else. The creature is named the same way. A name puts that face in the picture."));
  assert.ok(LEAN_BRIEF_RULES_BEFORE.includes("4. WHERE is the room and the few things in it, in the SAME words every time we are there. At most three places."));
  assert.ok(LEAN_BRIEF_RULES_BEFORE.includes("7. THE SHOTS ADD UP to the length given."));
  assert.equal(leanRulesNow({}, { genre: "horror", creature: true, before: true }), LEAN_BRIEF_RULES_BEFORE);
  const now = leanBriefFrom(horrorLong, { scenes: 7, genre: "horror" })!;
  assert.doesNotMatch(now, /"staging"/);
  assert.ok(now.includes(LEAN_BRIEF_RULES_SHORT));
});

test("a line reaches the engine as NAME: words — a bracketed direction is the tone, a sound with no words is something the person does", () => {
  assert.deepEqual(leanCaption("MEI (whispering): Go.", ""), { caption: "MEI: Go.", tone: "whispering", visual: "" });
  assert.deepEqual(leanCaption("DANIEL: (softly) You hear that?", ""), { caption: "DANIEL: You hear that?", tone: "softly", visual: "" });
  // (a tone the writer gave is kept)
  assert.deepEqual(leanCaption("MEI (whispering): Go.", "urgent"), { caption: "MEI: Go.", tone: "urgent", visual: "" });
  assert.deepEqual(leanCaption("MEI: (screams)", "", "Close on MEI at the dryer."), { caption: "", tone: "", visual: "Close on MEI at the dryer. MEI screams." });
  // (already in the shot's words: said once)
  assert.deepEqual(leanCaption("MEI: (screams)", "", "Close on MEI: MEI screams and backs away."), { caption: "", tone: "", visual: "Close on MEI: MEI screams and backs away." });
  // (as written: nothing to shape)
  assert.deepEqual(leanCaption("DANIEL: Last load.", "tired", "v"), { caption: "DANIEL: Last load.", tone: "tired", visual: "v" });
  assert.deepEqual(leanCaption("", "", "v"), { caption: "", tone: "", visual: "v" });
  assert.deepEqual(leanCaption("MEI: It's 3:15, Daniel.", ""), { caption: "MEI: It's 3:15, Daniel.", tone: "", visual: "" });
});

test("an answer a shot or two long keeps every shot; a longer one keeps its ENDING", () => {
  assert.deepEqual(leanShotsKept([1, 2, 3, 4, 5, 6, 7], 7), { shots: [1, 2, 3, 4, 5, 6, 7], dropped: 0 });
  assert.deepEqual(leanShotsKept([1, 2, 3, 4, 5, 6, 7, 8, 9], 7), { shots: [1, 2, 3, 4, 5, 6, 7, 8, 9], dropped: 0 }, "7 asked: up to 9 are kept");
  assert.deepEqual(leanShotsKept([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 7), { shots: [1, 2, 3, 4, 5, 6, 7, 8, 11], dropped: 2 }, "the last shot is never the one cut");
  assert.deepEqual(leanShotsKept([1, 2, 3], 7), { shots: [1, 2, 3], dropped: 0 });
});

const SCRIPT = [
  { where: "Laundromat: washers, a folding table, a front window", visual: "Medium: DANIEL and MEI fold towels at the table.", caption: "DANIEL: Last load." },
  { where: "Laundromat: washers, a folding table, a front window", visual: "Wide: THE KEEPER stands outside the window.", caption: "" },
];

test("the head writer of a page script gets the page's own rules and a short list of story checks — not 17,000 characters of the old engine's", () => {
  const rules = leanRulesFor({ genre: "horror", creature: true });
  const ask = headWriterAsk({ idea: "Two friends fold laundry; something watches.", genre: "Horror Film", cast: ["DANIEL, a man", "MEI, a woman"], scenes: SCRIPT, seconds: 23, rules, lean: true, creature: true });
  assert.ok(ask.includes(rules), "the same rules the writer had");
  assert.ok(ask.length < 8600, String(ask.length)); // (UPDATED 2026-12-20: rules 10, 11 and rule 9's example added ~400 characters; the last shot's one big move ~120 more)
  assert.match(ask, /^You are the HEAD WRITER, giving a short horror film's script its last read before it is filmed\./);
  assert.match(ask, /THE IDEA'S EVENTS ARE ALL ON SCREEN, IN ORDER/);
  assert.match(ask, /THE WORLD STAYS STRAIGHT/);
  assert.match(ask, /NOBODY TALKS TO THE CREATURE/);
  assert.match(ask, /a shot that already works is left word for word/);
  // (what the older ask says against the rules, or about another brief — words the older ask really has: the review, 12-19,
  //  found the old pattern matched neither ask, so it could not tell them apart; the way back, below, must match them)
  const OLD_ASK = /PROMPT FOR THE VIDEO MODEL|that same spot EMPTY and dark|rule 16|rules 11 and 12/i;
  assert.doesNotMatch(ask, OLD_ASK);
  // (the answer's shape is what film-engine.server.ts → takeHeadWriter reads)
  assert.match(ask, /Return "problems" .* and "shots": one entry per shot, in order, each \{ "speaker": .* "line": .* "visual": .* "where": /);
  // a comedy: its own check, no creature's
  const comedy = headWriterAsk({ idea: "x", genre: "Comedy Film", cast: ["OMAR", "MEI"], scenes: SCRIPT, rules: leanRulesFor({ genre: "comedy" }), lean: true });
  assert.match(comedy, /IT IS FUNNY/);
  assert.doesNotMatch(comedy, /THE CREATURE IS BUILT UP|NOBODY TALKS TO THE CREATURE/);
  // the readers' notes make it a fix pass
  assert.match(headWriterAsk({ idea: "x", genre: "Horror Film", cast: ["DANIEL"], scenes: SCRIPT, rules, lean: true, creature: true, coldRead: "They were lost at: who is outside" }), /THIS IS A FIX PASS: change ONLY the shots these notes are about/);
  // the way back
  process.env.HEAD_WRITER_LEAN = "off";
  try { const old = headWriterAsk({ idea: "x", genre: "Horror Film", cast: ["DANIEL"], scenes: SCRIPT, rules, lean: true, creature: true }); assert.ok(old.length > 10000); assert.match(old, OLD_ASK); }
  finally { delete process.env.HEAD_WRITER_LEAN; }
});

test("the readers' notes for a page script carry no other brief's rule numbers; a missing event gets a shot of its own", () => {
  assert.doesNotMatch(coldReadNote({ story: "s", point: "p", lost: [], broken: ["the light is on again"] }, "Horror Film", true), /rule \d/);
  assert.match(coldReadNote({ story: "s", point: "p", lost: [], broken: ["the light is on again"] }, "Horror Film"), /rule 7/);
  const lean = beatCheckNote({ missing: ["an ornament rolls to his feet"] }, true);
  assert.match(lean, /each one needs a shot of its OWN/);
  assert.match(lean, /never squeeze it into a shot that already shows something else/);
  assert.doesNotMatch(lean, /rule \d/);
  assert.equal(beatCheckNote({ missing: [] }, true), "");
});

test("a page script may come back to a place: the room check does not ask for one unbroken stretch", () => {
  const scenes = [
    { where: "Kitchen: a table, a fridge", visual: "Medium: DANIEL pours water.", caption: "DANIEL: You hear that?" },
    { where: "Hallway: a coat rack, the front door", visual: "Wide: MEI opens the front door.", caption: "" },
    { where: "Kitchen: a table, a fridge", visual: "Medium: DANIEL turns to the window.", caption: "" },
  ];
  assert.equal(roomCheckNote(scenes, {}, ["DANIEL", "MEI"], { lean: true }), "");
  assert.match(roomCheckNote(scenes, {}, ["DANIEL", "MEI"]), /cuts BACK/);
  // (a speaker who is not in their shot is still a note — said without the old rule numbers)
  const off = roomCheckNote([{ where: "Kitchen: a table, a fridge", visual: "Medium: DANIEL pours water.", caption: "MEI: Did you lock it?" }], {}, ["DANIEL", "MEI"], { lean: true });
  // (…raised, never an empty note that passes — the review, 12-19)
  assert.match(off, /MEI speaks but this shot does not show MEI/);
  assert.doesNotMatch(off, /rules 11 and 12|rule 16/);
});

test("the length fit of a page script shortens lines first and never drops an event of the idea, the first or the last shot", () => {
  const ask = fitAsk({ idea: "x", genre: "Horror Film", scenes: SCRIPT, runs: 30, target: 23, lean: true });
  assert.match(ask, /FIRST shorten lines/);
  assert.match(ask, /NEVER drop a shot in which something the idea names happens, the first shot, or the last shot\./);
  assert.doesNotMatch(ask, /silent beats first/i);
  assert.match(ask, /each \{ "keep": true or false, "line": /);
  // (…and what comes back is held to it: the first shot of a page script stays even when the answer drops it — the review,
  //  12-19, found the sentences asserted while takeFit dropped the first shot)
  const three = [{ caption: "", visual: "Wide: MEI folds towels." }, { caption: "", visual: "Wide: MEI folds another towel." }, { caption: "MEI: Daniel?", visual: "Close on MEI." }];
  const fit = takeFit(three, { shots: [{ keep: false, line: "" }, { keep: false, line: "" }, { keep: true, line: "" }] }, { lean: true });
  assert.deepEqual(fit.scenes.map((s) => s.visual), ["Wide: MEI folds towels.", "Close on MEI."]);
  assert.equal(takeFit(three, { shots: [{ keep: false, line: "" }, { keep: true, line: "" }, { keep: true, line: "" }] }).scenes.length, 2, "today's engine: as before");
});

test("only a CREATURE nobody named is named — never a hand, a man or a woman", () => {
  const scenes = [{ visual: "Wide: a tall dark figure stands outside the window." }, { visual: "Close: a hand reaches for the dryer door." }, { visual: "Medium: the man folds a towel while a woman watches." }];
  assert.deepEqual(nameTheUnnamed(scenes, ["The Keeper"], {}, { lean: true }).map((s) => s.visual), [
    "Wide: THE KEEPER (a tall dark figure) stands outside the window.",
    "Close: a hand reaches for the dryer door.",
    "Medium: the man folds a towel while a woman watches.",
  ]);
  // (what the older pass did to the same shots, given the whole cast — the bug this replaces)
  assert.match(nameTheUnnamed(scenes, ["DANIEL", "MEI", "The Keeper"], {})[1].visual || "", /\(a hand\)/);
});

test("a place is its NAME: two rooms of one house stay two, two wordings of one room become one — with everything either says is in it", () => {
  const w = (ws: string[]): string[] => oneRoomOneName(ws.map((where) => ({ where })), {}, { byName: true }).scenes.map((s) => String(s.where));
  assert.deepEqual(w(["The house at night: the kitchen", "The house at night: the upstairs hallway", "The house at night: the kitchen"]), ["The house at night: the kitchen", "The house at night: the upstairs hallway", "The house at night: the kitchen"]);
  assert.deepEqual(w(["Basement: concrete floor, wooden stairs, one metal shelf", "Basement at night: concrete, the wooden stairs, a shelf, a water heater", "Basement stairs: wooden steps down from the hall door"]),
    // (…and the night the second wording names is the night it is drawn in — the review, 12-19, places-7)
    ["Basement at night: concrete floor, wooden stairs, one metal shelf, a water heater", "Basement at night: concrete floor, wooden stairs, one metal shelf, a water heater", "Basement stairs: wooden steps down from the hall door"]);
  // (the window the story needs is in the room that gets drawn)
  assert.deepEqual(w(["Laundromat at night: bright lights, a row of dryers, a folding table", "Laundromat: a row of dryers, a big front window"]),
    ["Laundromat at night: bright lights, a row of dryers, a folding table, a big front window", "Laundromat at night: bright lights, a row of dryers, a folding table, a big front window"]);
  // (two rooms of one building that SHARE a word — "a window" — are still two rooms; the kitchen's second wording is the kitchen)
  assert.deepEqual(w(["The house: the kitchen, a table, a window over the sink", "The house: the bedroom, a bed, a window", "The house: the kitchen, a round table"]),
    ["The house: the kitchen, a table, a window over the sink", "The house: the bedroom, a bed, a window", "The house: the kitchen, a table, a window over the sink"]);
  // (one name, nothing shared, no rooms named: one place — never a second park drawn)
  assert.deepEqual(w(["Park: a bench, a lamp post", "Park: the pond, ducks"]), ["Park: a bench, a lamp post, the pond, ducks", "Park: a bench, a lamp post, the pond, ducks"]);
  assert.deepEqual(placeNameOf("The Laundromat at night: dryers"), { name: "laundromat", things: "dryers" });
  assert.equal(placeNameOf("the basement corner by the shelves"), null);
  // (the older guess made the two rooms of the house one — it stays the way for any other script)
  assert.equal(new Set(oneRoomOneName([{ where: "The house at night: the kitchen" }, { where: "The house at night: the upstairs hallway" }], {}).scenes.map((s) => s.where)).size, 1);
  assert.equal(oneRoomOneName([{ where: "A: x" }, { where: "A: y" }], { FILM_PLACE_BY_NAME: "off" }, { byName: true }).merged.length, 0);
});

test("film-engine.server.ts: a script written on the page for the lean engine skips every older pass — and LEAN_OLD_PASSES=on is the way back", () => {
  const src = fs.readFileSync(path.join(root, "app/lib/film-engine.server.ts"), "utf8");
  const has = (text: string): void => assert.ok(src.includes(text), text);
  // the page: horror as before, any other acted genre the lean engine films
  // (…the lean engine being the one that FILMS it: written at its pace, and not sent to today's engine by its cast — the
  //  route passes the price's own prediction, lean-fallback.ts → leanFallbackWhy)
  has(`const leanFilm = freeLines && opts.leanEngine !== false;`);
  has(`const pageRules = (): string => leanRulesNow(process.env, { genre: tmpl.key, creature: tmpl.key === "horror", before: oldWay });`);
  has(`const leanPage = oneCall && (langCode === "en" || (process.env.LEAN_BRIEF_LANGS || "").trim().toLowerCase() !== "en") && (tmpl.key === "horror" || (leanGenres !== "horror" && leanFilm && !oldPasses && !tmpl.childSafe)) && (!series || leanFilm)`);
  has(`leanBriefFrom(promptLong, { scenes, genre: tmpl.key, oldFields: oldWay, ...(series ? { series: seriesPageBrief(series) } : {}) })`);
  // (LEAN_OLD_PASSES=on — the way back — gives back the older passes AND the page as it was before them: its old fields, its
  //  old rules. The review, 12-19: with only the passes back, they rewrote a script that had none of the fields they read.)
  has(`const oldPasses = (process.env.LEAN_OLD_PASSES || "").trim().toLowerCase() === "on" || (process.env.LEAN_BRIEF_FULL === "on" && tmpl.key === "horror");`);
  has(`const oldWay = !leanFilm || oldPasses;`);
  has(`const asWritten = !!leanPage && leanFilm && !oldPasses;`);
  const route = fs.readFileSync(path.join(root, "app/routes/web.film.tsx"), "utf8");
  assert.ok(route.includes("const leanEngine = freeLines && madeLean(String(priceEngineOfFilm({"), "the route predicts the engine the price is made with — from the cast, the engine picked and the voices locked that it sends");
  assert.ok(route.includes("topic, ...(ownThing ? { ownThing } : {}), ...(ownPeople ? { ownPeople } : {}), freeLines, ...(freeLines ? { leanEngine } : {}), "), "…and tells the writer");
  // the answer's shape, the ending, the captions
  has(`asWritten ? LEAN_TREATMENT_SCHEMA : TREATMENT_SCHEMA`);
  has(`const shotsKept = asWritten ? leanShotsKept(shotsBack, scenes) : { shots: shotsBack.slice(0, scenes), dropped: 0 };`);
  has(`const c = leanCaption(s.caption, s.tone, s.visual, capNames, { creatures: threatNames, where: String(s.where ?? "") });`);
  // each older pass, off for it
  has(`const truthOn = acted && grammar.beats && grammar.restraint && scriptTruthOn() && !asWritten;`);
  has(`const everyHeld = acted && grammar.beats && !horrorHeld && everyGenreOn() && !asWritten;`);
  has(`if (acted && grammar.beats && list.length >= 2 && (horrorHeld || everyHeld) && !asWritten) {`);
  has(`whereCut(s.where.trim(), asWritten ? PLACE_WORDS_MAX : 120)`);
  has(`list = asWritten ? held.scenes.map((x, i) => ({ ...x, visual: list[i].visual, ...(list[i].secs !== undefined ? { secs: list[i].secs } : {}) })) : held.scenes;`);
  has(`const unseen = asWritten ? [] : unseenLines(written, wheres).filter(`);
  has(`if (acted && grammar.beats && lengthFitOn() && tmpl.dialogue && !narrated && list.length && !asWritten) {`);
  has(`if (actedThreat && list.length && !asWritten) {`);
  assert.equal(src.split("if (acted && grammar.beats && !asWritten) {").length - 1, 1, "the first place-line pass");
  assert.equal(src.split("if (grammar.beats && !asWritten) {").length - 1, 1, "the second place-line pass");
  // the head writer, the room check, the fit, the places and the naming — in their page form
  assert.equal(src.split("lean: asWritten, creature: tmpl.key === \"horror\" }), {").length - 1, 2, "both head-writer calls");
  has(`roomCheckNote(oneRoomOneName(list as Array<{ visual?: string; caption?: string; where?: string; beat?: string }>, process.env, { byName: asWritten, fixed: placesSettled }).scenes, process.env, asWritten && threatNames.length > 1 ? headCast.filter((c) => !threatNames.some((t) => nameTok(String(c)) === nameTok(t))) : headCast, { lean: asWritten })`);
  has(`fitAsk({ idea: topic || "", genre: tmpl.name || tmpl.key, scenes: list, runs, target: asked, lean: !!leanFilm })`);
  has(`const names = asWritten ? (threatNames.length === 1 ? threatNames : []) : [...(cast || []).map(String), ...picked.map((p) => p.name)];`);
});

test("one writer: a script written on the page goes to the camera as its writer left it (the owner, 12-23)", () => {
  const src = fs.readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("const oneWriter = asWritten &&") && src.includes("else try {\n      const { headWriterAsk"));
  assert.match(leanRulesFor({ genre: "drama" }), /READ IT BACK BEFORE YOU ANSWER/); assert.doesNotMatch(leanRulesFor({ genre: "horror", creature: true }), /run toward the camera and it is behind/);
});
