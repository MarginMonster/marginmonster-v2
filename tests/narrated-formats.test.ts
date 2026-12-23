import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { STORY_MOODS, TELL_ENGINES, TELL_FORMATS, TELL_TITLES, factsIn, packTell, readTell, tellFormat, tellIn, tellTitle } from "../app/lib/narrated-formats.ts";
import { FILM_HEROES } from "../app/lib/film-heroes.ts";
import { NARRATOR_VOICES } from "../app/lib/character-voices.ts";
import { STORY_ENGINES, storyEngineOf, storyEngineRate } from "../app/lib/film-engine-costs.ts";
import { filmQuote } from "../app/lib/film-length.ts";
import { isFormatName } from "../app/lib/film-series.ts";
import * as dict from "../app/lib/ui-i18n-dict.ts";

const FACT = { fact: "Humpback whales were hunted until 1966.", source: "NOAA", url: "https://www.fisheries.noaa.gov/species/humpback-whale" };

test("every format has its cover, a told hero, a narrator with a sample, and its words in every language", () => {
  const told = new Set(FILM_HEROES.filter((h) => h.told === "narrated").map((h) => h.id));
  const langs = Object.values(dict).filter((x): x is Record<string, Record<string, string>> => !!x && typeof x === "object" && "ur" in (x as object))[0];
  for (const f of TELL_FORMATS) {
    assert.ok(fs.existsSync(`public/narrated/${f.key}.jpg`), f.key);
    assert.ok(told.has(f.hero), f.hero);
    const v = NARRATOR_VOICES.find((x) => x.id === f.narrator);
    assert.ok(v && fs.existsSync(`public/voice-samples/characters/${v.key}.mp3`), f.narrator);
    if (f.truth) assert.ok(f.brief, `${f.key} tells its writer what it is`);
    assert.ok(isFormatName(f.title), f.title);
    if (langs) for (const [l, d] of Object.entries(langs)) for (const w of [f.name, f.line, f.ask, ...f.ideas]) assert.ok(d[w], `${l}: ${w}`);
  }
  for (const m of STORY_MOODS) assert.ok(told.has(m.hero), m.hero);
  assert.equal(new Set(TELL_TITLES).size, TELL_FORMATS.length);
});

test("video's two qualities are engines a story may be moved on, priced by the cost table: 8 and 11.5 a second; pictures 1.5", () => {
  for (const id of Object.values(TELL_ENGINES)) assert.ok(STORY_ENGINES.some((e) => e.id === id), id);
  assert.equal(storyEngineRate(storyEngineOf(TELL_ENGINES.hd)!), 8);
  assert.equal(storyEngineRate(storyEngineOf(TELL_ENGINES.full)!), 11.5);
  assert.equal(filmQuote({ way: "narrated", still: true, scenes: 6 }).rate, 1.5);
});

test("an order is read once from this tab: held to what is offered, and never older than ten minutes", () => {
  const o = { tell: { format: "crime" as const, idea: "x", facts: [FACT] }, idea: "the painting that vanished", hero: "horror", still: false, engine: TELL_ENGINES.hd, narrator: "char:nar-campfire", secs: 9999, aspect: "9:16" as const, captions: "highlight" as const };
  const back = readTell(packTell(o, 1000), 2000)!;
  assert.equal(back.hero, "shortstory", "a format's own hero, whatever was asked");
  assert.equal(back.secs, 300);
  assert.equal(back.tell.facts!.length, 1);
  assert.equal(readTell(packTell(o, 1000), 1000 + 11 * 60_000), null);
  assert.equal(readTell(packTell({ ...o, tell: { format: "nope" as never } }, 1000), 1000), null);
  assert.equal(readTell(packTell({ ...o, tell: { format: "story" }, hero: "comedy" }, 1), 1)!.hero, "comedy");
  assert.equal(tellIn({ format: "scary", facts: [FACT] })!.facts, undefined, "a story carries no facts");
  assert.equal(tellTitle({ format: "facts" }), "Facts");
  assert.equal(tellFormat("x"), null);
  assert.deepEqual(factsIn([{ fact: "short", url: "https://a.b" }, { fact: "a long enough fact", url: "javascript:alert(1)" }]), []);
});

test("A FACT WITH NO PAGE BEHIND IT IS DROPPED: only what the search returned counts as a source", async () => {
  const src = fs.readFileSync("app/lib/story-facts.server.ts", "utf8");
  // (the pure part, read on its own: the module's own network client is the bundler's)
  const { sourced } = await import("data:text/javascript;base64," + Buffer.from(
    (await import("typescript")).default.transpileModule(src.slice(src.indexOf("/** what a page's address"), src.indexOf("export const factsAsk")), { compilerOptions: { module: 99, target: 9 } }).outputText
      .replace(/^/, `const factsIn = (r) => r.filter((x) => x.fact && x.url);\n`)).toString("base64"));
  const seen = [{ url: "https://fisheries.noaa.gov/species/humpback-whale/", title: "Humpback Whale" }];
  assert.equal(sourced([FACT], seen).length, 1, "the same page, however its address is written");
  assert.equal(sourced([{ ...FACT, url: "https://made-up.example/whales" }], seen).length, 0);
  assert.equal(sourced([FACT, FACT], seen).length, 1, "said once");
  assert.ok(/if \(facts\.length < FACTS_MIN\) throw new NoFacts/.test(src));
});

test("a true script is written from its facts and read against them; one that cannot be checked is not handed over", () => {
  const w = fs.readFileSync("app/lib/story-true.server.ts", "utf8"), film = fs.readFileSync("app/routes/web.film.tsx", "utf8");
  assert.ok(w.includes("Never add a fact, a figure, a quote, a name or a cause from memory"));
  assert.ok(w.includes('throw new Error("the script could not be checked against its facts")'));
  assert.ok(film.includes("if (tell && tf?.truth) {") && film.includes("if (e instanceof NoFacts) return json({ error"));
  assert.ok(film.includes('searchParams.get("tell") !== "1"') && film.includes("roomDraws.current = true;"));
});

test("a film of another time says its time in EVERY picture, and the button names the format", () => {
  const w = fs.readFileSync("app/lib/story-true.server.ts", "utf8"), film = fs.readFileSync("app/routes/web.film.tsx", "utf8");
  assert.ok(w.includes('visual: inItsTime(nobodyUnless(String(s?.visual || "").trim()), era)'));
  assert.ok(w.includes("Everything in the picture belongs to that time."));
  assert.ok(film.includes('const heroTitle = tellName || hero?.name'));
});

test("a thin white frame is cut off; a sky or a wall that touches one side is not", async () => {
  const { whiteFrame, readingTempo } = await import("../app/lib/narrated-core.ts");
  const rep = (c: string) => `Stream #0:0: Video: mjpeg, yuvj420p, 1536x2752, 25 fps\n[x] crop=${c}`;
  const f = whiteFrame(rep("1488:2700:24:24"))!;
  assert.ok(f.x >= 24 + 6 && f.x + f.w <= 1536 - 24 - 6 && f.y >= 24 + 6 && f.w % 2 === 0, JSON.stringify(f));
  assert.equal(whiteFrame(rep("1536:2400:0:352")), null, "a white sky at the top");
  assert.equal(whiteFrame(rep("1536:2752:0:0")), null);
  assert.equal(whiteFrame(rep("900:2752:318:0")), null, "a picture on a wide white page is not a frame to trim");
  // …and a reading runs what was asked, never hurried
  assert.equal(readingTempo(29.5, 30, 0.8), 1);
  assert.equal(readingTempo(32, 30, 0.8), 1.096);
  assert.equal(readingTempo(60, 30, 0.8), 1.16);
  assert.equal(readingTempo(60, 0, 0.8), 1, "nothing asked: as it was read");
});
test("a picture with nobody in its words says so, and one with somebody is left alone", () => {
  // (read out of the file: it imports the server's own modules)
  const src = fs.readFileSync("app/lib/story-true.server.ts", "utf8");
  const re = new RegExp(/const SOMEBODY = \/(.+)\/i;/.exec(src)![1], "i");
  for (const v of ["Wide underwater photograph of a dark trench wall", "Close-up of a red deep-sea shrimp in black water", "A pale snailfish on grey seafloor"]) assert.ok(!re.test(v), v);
  for (const v of ["A baker hands a loaf across a stall, people passing", "Close on an old man's hands on a rope", "A runner alone on a wet road", "A human heart beating"]) assert.ok(re.test(v), v);
  assert.ok(src.includes("inItsTime(nobodyUnless("));
});
