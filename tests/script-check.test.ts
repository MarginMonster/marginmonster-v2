/* THE SCRIPT CHECK (script-check.ts, 2026-12-07 — the owner: "accuracy buffs"). Pinned on the two real scripts of the day:
 * "The Interpreter Favor" (every line labelled OMAR — MEI never speaks) and "Fluent In Trouble" (right cast, no seating). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scriptCheck } from "../app/lib/script-check.ts";

const CAST = ["MEI, a gentle East Asian woman", "OMAR, a warm Middle Eastern man", "the client, a silver-haired man in a charcoal suit"];

test("the renamed-cast script is flagged: MEI never speaks", () => {
  const scenes = [
    { caption: "OMAR: I need you to sit next to me in there. Right now." },
    { caption: "OMAR: In there, with the client who thinks you speak Italian?" },
    { caption: "OMAR: Fine. But you're buying my lunch for the rest of the month." },
  ];
  const items = scriptCheck({ scenes, cast: CAST, chosen: ["MEI", "OMAR"], targetSeconds: 52 });
  assert.deepEqual(items[0], { ok: true, text: "MEI 0 lines · OMAR 3 lines" });
  assert.ok(items.some((i) => !i.ok && i.text === "MEI never speaks"), JSON.stringify(items));
});

test("a line by somebody not in the cast is flagged by name", () => {
  const items = scriptCheck({ scenes: [{ caption: "MEI: Hi." }, { caption: "BOSS: Who's this?" }, { caption: "OMAR: Nobody." }], cast: CAST, chosen: ["MEI", "OMAR"] });
  assert.equal(items[0].ok, false);
  assert.ok(items.some((i) => !i.ok && i.text === "Lines by someone not in the cast: BOSS"));
});

test("the writer's extra people, how long it runs, and the seating", () => {
  const scenes = [
    { caption: "", secs: 4, staging: "Omar alone at his desk" },
    { caption: "MEI: Why does this say 'I am a strong cheese'?", staging: "" },
    { caption: "OMAR: I told the boss I speak Italian. Fluently.", staging: "" },
    { beat: "insert", caption: "", secs: 3 },
  ];
  const items = scriptCheck({ scenes, cast: CAST, chosen: ["MEI", "OMAR"], targetSeconds: 52 });
  assert.ok(items.some((i) => i.ok && i.text === "Also in it: the client (gets a face of their own)"));
  // (the run as the film and its price time it — lean-scenes.ts → leanRunSeconds: four shots of 15 s stretch to 18, never 52;
  //  the check said "52 s, held to the length asked" above a price for 18 — the review, 12-19)
  assert.ok(items.some((i) => !i.ok && i.text === "Runs about 18 s of the 52 s asked"), JSON.stringify(items));
  const near = scriptCheck({ scenes, cast: CAST, chosen: ["MEI", "OMAR"], targetSeconds: 17 });
  assert.ok(near.some((i) => i.ok && i.text === "Runs about 17 s of the 17 s asked (held to the length asked)"), JSON.stringify(near));
  assert.ok(items.some((i) => !i.ok && i.text === "2 of 3 shots have no seating"), "an insert has nobody to seat");
  // no length asked (today's engine): no length or seating line
  const old = scriptCheck({ scenes, cast: CAST, chosen: ["MEI", "OMAR"] });
  assert.ok(!old.some((i) => /Runs about|seating/.test(i.text)));
  assert.deepEqual(scriptCheck({ scenes: [], cast: CAST }), []);
});

test("a clean script is all ticks", () => {
  const scenes = [
    { caption: "MEI: Why does this say cheese?", staging: "Mei and Omar at his desk" },
    { caption: "OMAR: Long story.", staging: "Mei and Omar at his desk" },
  ];
  const items = scriptCheck({ scenes, cast: CAST.slice(0, 2), chosen: ["MEI", "OMAR"], targetSeconds: 8 });
  assert.ok(items.every((i) => i.ok), JSON.stringify(items));
});

test("the storyboard shows it above Generate, for an acted film only", () => {
  const page = readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8");
  const at = page.indexOf("const items = scriptCheck({ scenes: tr.scenes || [], cast: tr.cast, chosen: pickedStars.map((r) => r.name), targetSeconds: tr.targetSeconds, genre: tmpl?.key, env: runEnvNow });");
  assert.ok(at > 0);
  assert.ok(at < page.indexOf("<button type=\"submit\" className={`fs-go${storySent ? \" is-sent\" : \"\"}`}", at));
  assert.ok(page.lastIndexOf("{isStoryboard && !narrated && (seeds?.treatment || treatment) && (() => {", at) > 0);
});

test("Start draws the writer's extra people's faces for a lean film, and the storyboard shows them in the check", () => {
  const page = readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8");
  assert.ok(page.includes("const figs = leanFiguresOf(treatment.cast, storyCast.map((c) => ({ name: c.name, id: \"chosen\" })), tmpl.key, ownThing?.name);"));
  assert.ok(page.includes("if (Object.keys(faces).length || Object.keys(figureStock).length) treatment = { ...treatment, faces, ...(Object.keys(figureStock).length ? { figureStock } : {}) };"));
  assert.ok(page.includes("const id = stockForLook(f.look, [...taken, ...Object.values(figureStock)], roster); if (id) figureStock[f.id] = id;"));
  assert.ok(page.includes("<img src={tr.faces![f.id]} alt=\"\" width={48} height={48}"));
  // EVERY ROLE IS CAST (the owner, 2026-12-07: "require select or choose someone from cast for the role"): one our actors fill
  // when the words name no man or woman (a child is drawn — no child actors), and the maker can pick another above Generate
  assert.ok(page.includes("const free = roster.find((r) => ![...taken, ...Object.values(figureStock)].includes(r.id));"));
  assert.ok(page.includes("onClick={() => setRole(f.id, r.id)}"));
  assert.ok(page.includes("setSeeds((prev) => (prev ? { ...prev, treatment: recast(prev.treatment) } : prev));"), "the board's script carries the pick to Generate");
});

test("the script's own third person is cast, not a stranger (\"THE CLIENT\" read as \"CLIENT\")", async () => {
  const { scriptCheck } = await import("../app/lib/script-check.ts");
  const items = scriptCheck({ scenes: [{ caption: "MEI: Hi." }, { caption: "THE CLIENT: I understood every word." }], cast: ["MEI, a woman", "OMAR, a man", "THE CLIENT, a woman in her fifties"], chosen: ["MEI", "OMAR"] });
  assert.ok(!items.some((i) => /not in the cast/.test(i.text)), JSON.stringify(items));
  assert.ok(items.some((i) => /THE CLIENT 1 line/.test(i.text)));
});

test("a speaker the cast does not name is cast at Start, so one of our actors plays them (\"THE BOSS: It had lemons on it.\")", () => {
  const page = readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8");
  const at = page.indexOf("const uncast = [...new Set((treatment.scenes || []).flatMap((s) => turnsOf(s.caption).map((t) => t.speaker)).filter(Boolean))].filter((sp) => !known.has(head(sp)));");
  assert.ok(at > 0);
  assert.ok(at < page.indexOf("const figs = leanFiguresOf(treatment.cast, storyCast.map((c) => ({ name: c.name, id: \"chosen\" })), tmpl.key, ownThing?.name);"), "before the figures are cast");
  assert.ok(page.includes("cast: [...treatment.cast, ...uncast.slice(0, 2).map((sp) => `${sp}, an adult the story mentions`)]"));
});

test("A NAME WITH AN INITIAL is a name everywhere (the owner's film, 2026-12-21: 'Madalynn S 0 lines', and no scene picture)", async () => {
  const { turnsOf } = await import("../app/lib/lean-scenes.ts");
  const { speakersIn } = await import("../app/lib/film-seeds.ts");
  const { scriptCheck: check } = await import("../app/lib/script-check.ts");
  assert.deepEqual(turnsOf("DANIEL S: Told you. ANNA B.: It's quiet."), [{ speaker: "DANIEL", line: "Told you." }, { speaker: "ANNA", line: "It's quiet." }]);
  assert.deepEqual(speakersIn("DANIEL S: Told you."), ["DANIEL"]);
  const got = check({ scenes: [{ caption: "DANIEL S: Told you." }, { caption: "ANNA B: It's quiet." }], chosen: ["Anna B", "Daniel S"], cast: ["Anna B, a cook", "Daniel S, a driver"] });
  assert.ok(got.every((x) => x.ok), JSON.stringify(got));
  // the engine and the picture read a label with the same expression
  const { readFileSync } = await import("node:fs");
  for (const f of ["film-dialogue.server.ts", "film-dialogue-avatar.server.ts", "film-seeds.ts"]) assert.ok(readFileSync(new URL(`../app/lib/${f}`, import.meta.url), "utf8").includes("{1,20})(?: \\p{Lu}\\.?)?:/gu"), f);
});
