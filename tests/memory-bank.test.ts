/* THE MEMORY BANK (app/lib/memory-bank.ts — the owner, 2026-12-29: "Remember that Time… describe a memory and who who in it,
 * then build it through ai and custom cast creation. Like a memory bank"). What a memory may hold, the words its film is made
 * from, how it reaches the Movie Maker whole, and that the section stays his to place. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { MEMORY_LOOKS, MEMORY_PEOPLE_MAX, MEMORY_ROOM, MEMORY_STORY_MAX, MEMORY_TITLE_MAX, cleanMemory, filmIsOfMemory, memoryCastIds, memoryIdea, memoryLook, memoryTitle } from "../app/lib/memory-bank.ts";
import { IDEA_MAX } from "../app/lib/premise-rules.ts";
import { IDEA_HANDOFF_MS, packHandoff, readHandoff } from "../app/lib/idea-route.ts";
import { ROOM_ORDER } from "../app/lib/film-rooms.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
const LAKE = { story: "We drove to the lake in Dad's old red truck. The dog jumped in before anyone else and Grandma laughed so hard she dropped the picnic basket.", whenText: "Summer 1987", place: "Lake Erie", look: "homevideo", people: [{ name: "Rose", who: "my grandmother, silver hair, blue cardigan" }, { name: "Dad", who: "", castId: "cav123", castName: "OMAR" }] };

test("a memory is cleaned, never trusted: too short is refused, people are capped, nobody twice, the look is one of ours", () => {
  assert.deepEqual(cleanMemory({ story: "short" }), { ok: false, error: "Tell us a little more about what happened." });
  assert.equal(cleanMemory(null).ok, false);
  const c = cleanMemory({ ...LAKE, look: "hologram", people: [...LAKE.people, { name: "rose", who: "again" }, { name: "", who: "nobody" }, { name: "Sam" }, { name: "Ana" }, { name: "Extra" }] });
  assert.ok(c.ok);
  if (!c.ok) return;
  assert.equal(c.memory.look, "film");
  assert.deepEqual(c.memory.people.map((p) => p.name), ["Rose", "Dad", "Sam"]);
  assert.equal(c.memory.people.length, MEMORY_PEOPLE_MAX);
  assert.equal(c.memory.title, "We drove to the lake in Dad's old red truck");
  assert.equal(cleanMemory({ story: "x".repeat(5000) }).ok && (cleanMemory({ story: "x".repeat(5000) }) as { memory: { story: string } }).memory.story.length, MEMORY_STORY_MAX);
  assert.equal(memoryLook("photo"), "photo");
});

test("the card's title comes from the telling: one sentence, two when the first is a word, never longer than the card", () => {
  assert.equal(memoryTitle("Oh no. The cake had the wrong name on it. Everyone laughed."), "Oh no. The cake had the wrong name on it");
  const long = memoryTitle("The summer we spent every single evening on the porch listening to the radio with the neighbours until the fireflies came out");
  assert.ok(long.length <= MEMORY_TITLE_MAX && long.endsWith("…") && !/\s…$/.test(long));
});

test("the film's words: the telling word for word, then when, where, who and how; a true memory adds nothing; never past a room's box", () => {
  const c = cleanMemory(LAKE);
  assert.ok(c.ok);
  if (!c.ok) return;
  const idea = memoryIdea(c.memory);
  assert.ok(idea.startsWith("Remember that time: Summer 1987, Lake Erie. We drove to the lake in Dad's old red truck."));
  assert.ok(idea.includes(LAKE.story), "their words, unchanged");
  assert.ok(idea.includes("Who was there: Rose (my grandmother, silver hair, blue cardigan); Dad, played by OMAR."), "a picked cast member is NAMED: the room keeps them only then");
  assert.equal(cleanMemory({ story: LAKE.story, people: [{ name: "Dad", who: "", castName: "OMAR" }] }).ok && JSON.stringify((cleanMemory({ story: LAKE.story, people: [{ name: "Dad", who: "", castName: "OMAR" }] }) as { memory: { people: unknown[] } }).memory.people), '[{"name":"Dad","who":""}]', "no name without the pick");
  assert.ok(idea.includes("home video") && idea.includes("belong to that time") && idea.endsWith("nothing happens that was not told."));
  assert.deepEqual(memoryCastIds(c.memory), ["cav123"]);
  // the longest memory anybody can keep still fits, and still ends on the rule
  const big = cleanMemory({ story: "Grandpa told the same joke again. ".repeat(40), whenText: "w".repeat(99), place: "p".repeat(99), look: "photo", people: [1, 2, 3].map((n) => ({ name: `Person number ${n} with a long name here`, who: "d".repeat(200) })) });
  assert.ok(big.ok);
  if (!big.ok) return;
  const bigIdea = memoryIdea(big.memory);
  assert.ok(bigIdea.length <= IDEA_MAX, String(bigIdea.length));
  assert.ok(bigIdea.endsWith("nothing happens that was not told."));
  // no when: no claim about an era
  const bare = cleanMemory({ story: LAKE.story });
  assert.ok(bare.ok && !memoryIdea(bare.memory).includes("belong to that time") && !memoryIdea(bare.memory).includes("Who was there"));
  for (const l of MEMORY_LOOKS) assert.ok(l.ask.startsWith("Filmed like "), l.key);
});

test("a film is found again by the words it was made from", () => {
  const c = cleanMemory(LAKE);
  assert.ok(c.ok);
  if (!c.ok) return;
  assert.equal(filmIsOfMemory(JSON.stringify({ style: "FILM", prompt: memoryIdea(c.memory) }), c.memory), true);
  assert.equal(filmIsOfMemory(JSON.stringify({ style: "FILM", prompt: "Remember that time: another day entirely." }), c.memory), false);
  assert.equal(filmIsOfMemory(null, c.memory), false);
  const quoted = cleanMemory({ story: 'She said "never again" and then did it twice more before lunch.' });
  assert.ok(quoted.ok && filmIsOfMemory(JSON.stringify({ prompt: memoryIdea(quoted.memory) }), quoted.memory), "quotes survive the JSON");
});

test("the telling reaches the room WHOLE: the handoff carries it past 400 only when both ends ask", () => {
  const c = cleanMemory(LAKE);
  assert.ok(c.ok);
  if (!c.ok) return;
  const idea = memoryIdea(c.memory), now = 1_800_000_000_000;
  assert.ok(idea.length > 400);
  assert.equal(readHandoff(packHandoff(idea, now, IDEA_MAX), now + 1000, IDEA_MAX), idea);
  assert.equal(readHandoff(packHandoff(idea, now, IDEA_MAX), now + 1000)!.length, 400, "every other reader still takes 400");
  assert.equal(readHandoff(packHandoff(idea, now, IDEA_MAX), now + IDEA_HANDOFF_MS + 1, IDEA_MAX), null);
  const film = read("app/routes/web.film.tsx");
  assert.ok(film.includes("readHandoff(window.sessionStorage.getItem(IDEA_HANDOFF_KEY), Date.now(), IDEA_MAX)"));
  // …and its people EXACTLY: the room stands nobody of its own beside them (a stand-in played the grandmother, live, 12-29)
  assert.ok(read("app/routes/web.memories.tsx").includes("navigate(`/web/film?room=${MEMORY_ROOM}&idea=1&cast=exact`);"));
  assert.ok(film.includes('if (searchParams.get("cast") === "exact") setCastExact(true);') && film.includes('rest.delete("cast");'));
  assert.ok(film.includes("const hallOn = roomSynced && !pageHasWork && isHouse(room) && !castExact;") && film.includes("useEffect(() => { if (!roomKey) setCastExact(false); }, [roomKey]);"));
  assert.ok(ROOM_ORDER.includes(MEMORY_ROOM), "the room a memory is filmed in exists");
});

test("the page: his to place (admin-only behind one switch), two-step remove, nothing spent, no medical claim, every word translated", () => {
  const page = read("app/routes/web.memories.tsx");
  assert.ok(page.includes('isAdminEmail(email) || process.env.MEMORY_BANK_OPEN === "on"'));
  assert.equal((page.match(/if \(!open\(account\.email\)\) throw new Response\("Not found", \{ status: 404 \}\);/g) || []).length, 2, "the loader and the action");
  assert.ok(!/spendTokens|enqueue|createJob/.test(page), "the bank spends nothing: the Movie Maker does, in the open");
  assert.ok(page.includes("arm === m.id") && page.includes('intent: "remove"') && page.includes("Yes, remove it"));
  assert.ok(page.includes("p.castId && mine.has(p.castId) ?") && page.includes("castName: mine.get(p.castId)"), "somebody is only played by this shop's own cast, under the name the shop has for them");
  assert.ok(page.includes("dangerouslySetInnerHTML={{ __html: HELPURR_CSS + CSS }}"));
  // not linked from anywhere until he says where it goes
  for (const f of ["app/routes/web.tsx", "app/components/film/FilmPremiere.tsx", "app/lib/dont-know.ts"]) assert.ok(!read(f).includes("/web/memories"), f);
  const words = [page, read("app/lib/memory-bank.ts")].join("\n").toLowerCase();
  for (const w of ["dementia", "alzheimer", "therapy", "therapeutic", "treat", "cure", "clinical"]) assert.ok(!new RegExp(`["'\`>][^"'\`<]*\\b${w}`).test(words.replace(/\/\*[\s\S]*?\*\//g, "")), `no medical claim: ${w}`);
  // the words that reach t() through a name (looks, nudges, what the server says) are in every language too
  const rq = createRequire(import.meta.url), ts = rq("typescript");
  const mod = { exports: {} as { UI_DICT: Record<string, Record<string, string>> } };
  new Function("module", "exports", "require", ts.transpileModule(read("app/lib/ui-i18n-dict.ts"), { compilerOptions: { module: 1, target: 9 } }).outputText)(mod, mod.exports, rq);
  const nudges = [...page.matchAll(/^  "([^"\n]+)",$/gm)].map((m) => m[1]);
  assert.equal(nudges.length, 5);
  const said = ["Tell us a little more about what happened.", "Your memory bank is full. Remove one to keep another.", "We couldn't keep that just now. Try again in a moment.", "Kept. It's in your memories below."];
  for (const s of said) assert.ok(page.includes(s) || read("app/lib/memory-bank.ts").includes(s), s);
  for (const w of [...MEMORY_LOOKS.flatMap((l) => [l.name, l.line]), ...nudges, ...said]) for (const l of ["es", "fr", "de", "zh", "ur"]) assert.ok(mod.exports.UI_DICT[l][w], `${l}: ${w}`);
});
