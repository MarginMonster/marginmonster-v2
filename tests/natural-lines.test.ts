/* PEOPLE TALK LIKE PEOPLE (natural-lines.ts, 2026-12-06 — the owner: "robot language… no slang… perfect English
 * sentences"). Pins: the talk rule is general (no genre, story or era named as a rule of its own), says the story's world
 * decides how people speak, and keeps children's films clean; the free line length is offered only where the lean engine
 * will make the film (the same switch it obeys); and the writer's brief uses both. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FREE_LINES, freeLinesFor, talkLikePeople } from "../app/lib/natural-lines.ts";

test("the talk rule asks for real speech, fitted to who they are and the world they are in", () => {
  const t = talkLikePeople();
  for (const w of [/contractions/i, /slang/i, /half-sentences/i, /never sound alike/i, /long ago or in another world/i, /never name a feeling/i]) assert.match(t, w);
  // general: never one genre's or one film's words
  assert.doesNotMatch(t, /\b(horror|comedy|romance|italian|boss|client|nurse)\b/i);
});

test("a children's film never curses; any other may, mildly, where those people would", () => {
  assert.match(talkLikePeople({ child: true }), /no cursing at all/i);
  assert.doesNotMatch(talkLikePeople({ child: true }), /mild curse/i);
  assert.match(talkLikePeople(), /mild curse only where/i);
});

test("free line lengths: short lines allowed and mixed, still capped", () => {
  assert.match(FREE_LINES, /a word or two/i);
  assert.match(FREE_LINES, /MIX them/);
  assert.match(FREE_LINES, /up to about 18 words/);
  assert.doesNotMatch(FREE_LINES, /15-18/);
});

test("free lines follow the lean switch: admin-only by default, everyone when on, nobody when off, never a told film", () => {
  assert.equal(freeLinesFor({ admin: true, acted: true, env: {} }), true);
  assert.equal(freeLinesFor({ admin: false, acted: true, env: {} }), true); // (lean for every customer since 2026-12-09)
  assert.equal(freeLinesFor({ admin: false, acted: true, env: { ACTED_LEAN: "admin" } }), false);
  assert.equal(freeLinesFor({ admin: false, acted: true, env: { ACTED_LEAN: "on" } }), true);
  assert.equal(freeLinesFor({ admin: true, acted: true, env: { ACTED_LEAN: "off" } }), false);
  assert.equal(freeLinesFor({ admin: true, acted: false, env: { ACTED_LEAN: "on" } }), false);
});

test("the writer's brief: the talk rule on every acted film, the old window kept word for word where lines are not free, no grow pass on free lines", () => {
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  // ENGLISH ONLY — the owner can't spot-check the other languages: any other is written exactly as before
  assert.match(src, /const talkEnglish = langCode === "en";\r?\n  [\s\S]{0,420}const freeLines = !!opts\.freeLines && \(talkEnglish \|\| /);
  assert.match(src, /\(talkEnglish \? `\$\{talkLikePeople\(\{ child: !!tmpl\.childSafe \}\)\}\\n` : ""\)/);
  assert.match(src, /\$\{freeLines \? FREE_LINES : "Each line fills MOST of the ~10-second shot WITHOUT overrunning it: a two-sentence beat of about 15-18 words/);
  assert.match(src, /!freeLines && GENRE_FILMS\.some/);
  const route = readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8");
  assert.match(route, /const args = \{ shopId: shop\.id, template: tmpl\.key, topic, \.\.\.\(ownPeople \? \{ ownPeople \} : \{\}\), freeLines,/);
});

/* ---- "its still kind of flat" + the client drawn as a black cut-out (2026-12-06) ---- */
import { NO_FLAT_TONE, SEEN_PLAINLY } from "../app/lib/natural-lines.ts";
import { plainPeople, shotFeeling, unflat } from "../app/lib/lean-scenes.ts";

test("a TONE never asks for a flat read — the writer is told, and the lean engine takes the word out", () => {
  assert.match(NO_FLAT_TONE, /never says "flat", "monotone" or "deadpan"/);
  // the three TONEs "Fluent in Panic" was written with
  assert.equal(unflat("flat, urgent"), "urgent");
  assert.equal(unflat("quiet, flat with dread"), "quiet, with dread");
  assert.equal(unflat("flat, already resigned"), "already resigned");
  assert.equal(unflat("deadpan"), "");
  assert.equal(unflat("monotone and tired"), "tired");
  assert.equal(unflat("soft, barely a whisper"), "soft, barely a whisper", "anything else is kept");
  assert.equal(unflat("deflated, a flatmate's sigh"), "deflated, a flatmate's sigh", "only the word itself");
  assert.equal(shotFeeling({ feel: "alarmed, bracing", tone: "quiet, flat with dread" }).tone, "quiet, with dread");
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.match(src, /never flat or monotone\.\$\{talkEnglish \? ` \$\{NO_FLAT_TONE\}` : ""\}/);
});

test("anyone seen is a real person — never a silhouette — outside horror", () => {
  assert.match(SEEN_PLAINLY, /NEVER a silhouette, a shadow, a dark shape or an outline/);
  // the shot that made the black cut-out
  assert.equal(plainPeople("Far off through the glass partition, the office doors swing open and a man's silhouette steps through, right on time.", "comedy"),
    "Far off through the glass partition, the office doors swing open and a man steps through, right on time.");
  assert.equal(plainPeople("The silhouette of the client appears at the door.", "drama"), "the client appears at the door.");
  assert.equal(plainPeople("A dark silhouette waits by the lift.", "thriller"), "a person waits by the lift.");
  assert.equal(plainPeople("Omar, silhouetted against the window, turns.", "romance"), "Omar, seen clearly against the window, turns.");
  assert.equal(plainPeople("Mei pours coffee.", "comedy"), "Mei pours coffee.");
  // horror's half-seen thing is on purpose
  assert.equal(plainPeople("A tall silhouette stands at the end of the hall.", "horror"), "A tall silhouette stands at the end of the hall.");
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes('${tmpl.key !== "horror" ? `${SEEN_PLAINLY}\\n` : ""}'));
  const lean = readFileSync(new URL("../app/lib/lean-scenes.ts", import.meta.url), "utf8");
  assert.match(lean, /plainPeople\(String\(s\.visual \|\| ""\), o\.genre\)/);
});

test("…and in code: every TONE of an English acted film loses 'flat' the moment the script is back (the writer kept writing it)", () => {
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  const at = src.indexOf("if (talkEnglish && tmpl.dialogue && !narrated) list = list.map((s) => (s.tone ? { ...s, tone: unflat(s.tone) } : s));");
  assert.ok(at > 0 && at > src.indexOf("let list = (parsed.scenes || []).filter((s) => s && s.visual).slice(0, scenes);"));
  // the two TONEs "Fluent Till Monday" came back with
  assert.equal(unflat("flat, pointed, a little exasperated"), "pointed, a little exasperated");
  assert.equal(unflat("flat, trying not to laugh"), "trying not to laugh");
});

/* ---- "the client realistically wouldn't run in like his best friend and grab him" / "it never actually makes it to the
 * 'funny' part" (2026-12-06, "Fluent Till Monday") ---- */
import { BEHAVE_BY_RELATIONSHIP, PAYOFF_LANDS } from "../app/lib/natural-lines.ts";

test("people behave as their relationship allows — every acted film", () => {
  assert.match(BEHAVE_BY_RELATIONSHIP, /a client, a boss, a stranger or somebody just met keeps a polite distance/);
  assert.match(BEHAVE_BY_RELATIONSHIP, /never a hug, a grab, an arm round the shoulder or a clap on the back/);
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("`${BEHAVE_BY_RELATIONSHIP}\\n` +"));
});

test("the payoff lands with a shot to spare — told to the part that ends a film, never to horror", () => {
  assert.match(PAYOFF_LANDS, /no later than the SECOND-TO-LAST shot, so the LAST shot is the reaction to it/);
  assert.match(PAYOFF_LANDS, /clear by the second spoken line/);
  // the owner: "the writer needs to take the length of desired content into consideration… full circle within the requested time"
  assert.match(PAYOFF_LANDS, /FULL CIRCLE inside the length asked/);
  assert.match(PAYOFF_LANDS, /cut the build-up, never the payoff or the reaction/);
  assert.doesNotMatch(PAYOFF_LANDS, /\b(joke|comedy|funny|client|Italian)\b/i, "any genre's turn, not one film's");
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes('(ends && tmpl.key !== "horror" ? `${PAYOFF_LANDS}\\n` : "") +'));
});

/* ---- "any clocks should be digital… Tell this to the writer and not the engine" (2026-12-06) ---- */
import { CLOCKS_DIGITAL } from "../app/lib/natural-lines.ts";

test("every clock the writer writes is digital — acted AND told stories; a world before them has none", () => {
  assert.match(CLOCKS_DIGITAL, /EVERY CLOCK IS DIGITAL/);
  assert.match(CLOCKS_DIGITAL, /Never a clock face with hands/);
  assert.match(CLOCKS_DIGITAL, /A story set before digital clocks existed .* shows no clock at all/);
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.equal(src.split("`${CLOCKS_DIGITAL}\\n` +").length - 1, 2, "said in the acted brief and the told-story brief");
  const grammar = readFileSync(new URL("../app/lib/acted-grammar.ts", import.meta.url), "utf8");
  assert.ok(grammar.includes("a close shot of ONE THING with NOBODY in the frame: a digital clock on the wall"), "the insert example is digital");
  assert.ok(!grammar.includes("NOBODY in the frame: a clock on the wall"));
});

test("the PLAN is told the same: people seen plainly (not horror), strangers' distance, the payoff (not horror), digital clocks", () => {
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes('!horrorFilm ? SEEN_PLAINLY : "", BEHAVE_BY_RELATIONSHIP, !horrorFilm ? PAYOFF_LANDS : "", CLOCKS_DIGITAL] });'));
  assert.ok(src.indexOf('!horrorFilm ? SEEN_PLAINLY : ""') > src.indexOf('if (part === "plan") return reviewBrief('));
});

test("the seating field is asked of a film the lean engine makes — and the writer's answer may carry it", async () => {
  const { STAGING_FIELD } = await import("../app/lib/natural-lines.ts");
  assert.match(STAGING_FIELD, /^• STAGING — where the people of this shot are/);
  assert.match(STAGING_FIELD, /the SAME words, letter for letter/);
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("(freeLines ? `${STAGING_FIELD}\\n` : \"\") +"));
  assert.ok(src.includes('staging: { type: "string" }'));
});

test("the writer is told the SECONDS and how the model spends them — on a lean film; the seconds ride on the script", async () => {
  const { secondsBudget } = await import("../app/lib/natural-lines.ts");
  const b = secondsBudget(52);
  assert.match(b, /^THE LENGTH IS 52 SECONDS — the film is metered in seconds, not shots\./);
  assert.match(b, /1 second for a glance or a cut-in, several for a held beat/);
  assert.match(b, /never more than 8 seconds to any shot/);
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("(freeLines && Number(opts.targetSeconds) > 0 ? `${secondsBudget(Number(opts.targetSeconds))}\\n` : \"\") +"));
  assert.ok(src.includes("...(freeLines && Number(opts.targetSeconds) > 0 ? { targetSeconds: Math.round(Number(opts.targetSeconds)) } : {})"));
  const route = readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8");
  // (ONE TAKE, 12-20: an acted film is written to whole takes — 0:20 as before, 0:40, 1:00: film-length.ts → heldSeconds)
  assert.ok(route.includes("const heldTo = Math.max(ACTED_CLIP_SECONDS, heldSeconds(scenes));") && route.includes("targetSeconds: Math.min(heldTo, Math.round(scenes * OLD_SHOT_SECONDS))") && route.includes("clampScenes(leanShotCount(Math.min(scenes, heldTo / OLD_SHOT_SECONDS)))"));
});

test("the writer believes it is a genius artistic director — faithful to the idea; the first words of every English story film", async () => {
  const { DIRECTOR_GENIUS } = await import("../app/lib/natural-lines.ts");
  assert.match(DIRECTOR_GENIUS, /^You are a genius artistic director and screenwriter/);
  assert.match(DIRECTOR_GENIUS, /faithful to it, never swapping it for another/);
  assert.match(DIRECTOR_GENIUS, /comes full circle inside the time you are given/);
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  const at = src.indexOf("(talkEnglish && storyFormat && !tmpl.lipSyncSinger ? `${DIRECTOR_GENIUS}");
  assert.ok(at > 0 && at < src.indexOf("`Write ${brief}.\\n` +"), "before 'Write …'");
});

/* ---- THE CHOSEN CAST IS HELD IN CODE (2026-12-07, "The Interpreter Favor": the plan put MEI's description under OMAR's name) ---- */
test("castHeld: the maker's people rebuilt from the cast they chose — the writer's mix-up undone, its own extras kept", async () => {
  const { castHeld } = await import("../app/lib/natural-lines.ts");
  const chosen = [{ name: "MEI", desc: "a gentle East Asian woman in her mid twenties with sleek dark hair" }, { name: "OMAR", desc: "a warm Middle Eastern man in his late thirties with a groomed beard" }];
  const written = ["OMAR, a warm Middle Eastern man in his late thirties with a groomed beard", "OMAR, a gentle East Asian woman in her mid twenties with sleek dark hair and a soft smile", "the client, a silver-haired man in his fifties in a grey suit"];
  const h = castHeld(written, chosen);
  assert.equal(h.fixed, true);
  assert.deepEqual(h.cast, ["MEI, a gentle East Asian woman in her mid twenties with sleek dark hair", "OMAR, a warm Middle Eastern man in his late thirties with a groomed beard", "the client, a silver-haired man in his fifties in a grey suit"]);
  const right = ["MEI, a gentle East Asian woman in her mid twenties with sleek dark hair", "OMAR, a warm Middle Eastern man in his late thirties with a groomed beard"];
  assert.equal(castHeld(right, chosen).fixed, false, "a right list is left as it is");
  assert.deepEqual(castHeld(written, []).cast, written, "nobody chosen: the writer's list");
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("const held = castHeld(plan.cast, castChosen, castPlainFor);"), "the plan's cast, before any scene is asked");
  assert.ok(src.includes("cast.splice(0, cast.length, ...castHeld(cast, castChosen, castPlainFor).cast.slice(0, 5));"), "and the script's");
});

test("the payoff is HEARD and the film starts at once (\"Fluent In Trouble\": its twist lived only in the plan; 11 s before a word)", async () => {
  const { PAYOFF_LANDS } = await import("../app/lib/natural-lines.ts");
  assert.match(PAYOFF_LANDS, /THE PAYOFF IS HEARD: the turn is SAID out loud in a line/);
  assert.match(PAYOFF_LANDS, /never left only in the plan, a silent shot or a screen nobody reads/);
  assert.match(PAYOFF_LANDS, /the first line is spoken within its first 4 seconds — a wordless opening shot is 3 seconds at most/);
  // ("The Italian Hour", 2026-12-07: the client's own reveal came out of OMAR's mouth — "He says he studied in London")
  assert.match(PAYOFF_LANDS, /said BY THE ONE IT IS ABOUT when they are in the room/);
  assert.match(PAYOFF_LANDS, /nobody relays it/);
});

test("a shot's seating survives the writer's tidy-up (\"The Italian Hour\": 12 of 12 shots lost it)", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n"); // (a Windows checkout has CRLF)
  const tidy = src.slice(src.indexOf("list = list.map((s, i) => ({\n    visual: s.visual,"));
  assert.ok(tidy.slice(0, 6000).includes("{ staging: String((s as { staging?: unknown }).staging).replace(/\\s+/g, \" \").trim().slice(0, 240) }"));
});

test("nothing is read off a thing; the viewer follows from what is seen and heard — every acted film", async () => {
  const { NOTHING_READ, VIEWER_FOLLOWS } = await import("../app/lib/natural-lines.ts");
  assert.match(NOTHING_READ, /a note, a phone or laptop screen, a sign, a letter is SHOWN, never READ/);
  assert.match(NOTHING_READ, /Only a time or a short number on a digital display may be read on screen/);
  assert.match(VIEWER_FOLLOWS, /the first lines SAY who this is about, what is at stake and when/);
  assert.match(VIEWER_FOLLOWS, /a line is only in a shot where the one it is said TO is in the picture/);
  assert.match(VIEWER_FOLLOWS, /a silent reaction lasts 3 seconds at most/);
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("`${NOTHING_READ}\\n` +") && src.includes("`${VIEWER_FOLLOWS}\\n` +"));
});

test("a lean film's shots MUST say their seating (the strict answer format requires it) and the writer has room for it", () => {
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes('items: { ...TREATMENT_SCHEMA_GRAMMAR.properties.scenes.items, required: ["visual", "staging"] }'));
  assert.ok(src.includes("const TREATMENT_SCHEMA = acted && grammar.on ? (freeLines ? TREATMENT_SCHEMA_STAGED : TREATMENT_SCHEMA_GRAMMAR) : TREATMENT_SCHEMA_PLAIN;"));
  assert.ok(src.includes("narrated ? 2400 : freeLines ? (scenes > 8 ? 9000 : 3200) : 1500,"));
});

test("the third person may speak — and says their own reveal (\"The Italian Lifeline\": the client's reveal came out of Omar's and Mei's mouths)", async () => {
  const { FIGURE_PRESENT } = await import("../app/lib/natural-lines.ts");
  assert.doesNotMatch(FIGURE_PRESENT, /NEVER speak/);
  assert.match(FIGURE_PRESENT, /two short lines at the most, each labelled with their name in capitals/);
  assert.match(FIGURE_PRESENT, /THEY say it, in their own words; nobody relays it/);
});

test("castHeld keeps the outfit the writer gave a chosen person; the rule asks one outfit a film", async () => {
  const { castHeld, WARDROBE_FIXED } = await import("../app/lib/natural-lines.ts");
  const r = castHeld(["MEI, a woman wearing a white button-down shirt", "OMAR, a man"], [{ name: "MEI", desc: "an East Asian woman in her twenties" }, { name: "OMAR", desc: "a man in his thirties" }]);
  assert.equal(r.cast[0], "MEI, an East Asian woman in her twenties, wearing a white button-down shirt");
  assert.equal(r.cast[1], "OMAR, a man in his thirties");
  assert.match(WARDROBE_FIXED, /one outfit that fits who they are/);
});

test("the idea's parts go to who fits them, and every brief and plan carries the outfit and the parts", async () => {
  const { IDEA_PARTS } = await import("../app/lib/natural-lines.ts");
  assert.match(IDEA_PARTS, /a man's part to a man, a woman's to a woman/);
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.equal(src.split("`${CLOCKS_DIGITAL}\\n` + `${WARDROBE_FIXED}\\n` + `${IDEA_PARTS}\\n` +").length - 1, 2);
  assert.ok(src.includes("WARDROBE_FIXED, IDEA_PARTS, PREMISE_HOLDS, !horrorFilm ? SEEN_PLAINLY"));
  const { wearOf } = await import("../app/lib/lean-scenes.ts");
  assert.equal(wearOf("THE CLIENT, a silver-haired woman in her fifties, trim navy blazer and a leather portfolio under one arm"), "wearing trim navy blazer and a leather portfolio under one arm");
});

test("the premise holds in every line — what a character can't do they never do; each keeps to their languages", async () => {
  const { PREMISE_HOLDS } = await import("../app/lib/natural-lines.ts");
  assert.match(PREMISE_HOLDS, /what the idea says a character CAN'T do, they never do/);
  assert.match(PREMISE_HOLDS, /Each person speaks only the languages the story gives them/);
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.equal(src.split("`${PREMISE_HOLDS}\\n` +").length - 1, 2);
});
