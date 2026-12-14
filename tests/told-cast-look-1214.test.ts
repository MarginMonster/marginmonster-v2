import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toldCastEntry } from "../app/lib/story-wardrobe.ts";
import { creatureStandIn } from "../app/lib/narrated-core.ts";

/* 2026-12-14 — TEST: the owner's test avatar Daniel, the roster's The Keeper (live 784e8199). */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const daniel = "a heavyset man in his thirties with a full dark beard and brown eyes, wearing a black baseball cap, a red and black plaid flannel shirt over a grey t-shirt and blue jeans";
const wrote = "Daniel, a man in his forties with a lean weathered face, short grey-flecked hair and a tired stoop, wearing a navy short-sleeved porter coverall with a hospital ID badge and black work boots";

test("a picked person's entry is their own look and cap — the writer gives only the outfit", () => {
  const e = toldCastEntry("Daniel", daniel, wrote);
  assert.equal(e, "Daniel, a heavyset man in his thirties with a full dark beard and brown eyes, in a black baseball cap, wearing a navy short-sleeved porter coverall with a hospital ID badge and black work boots");
  assert.ok(!/weathered|grey-flecked|stoop|flannel/.test(e));
  assert.equal(toldCastEntry("Daniel", "a man with a short beard", "Daniel, an old man"), "Daniel, a man with a short beard", "no outfit written: the look alone");
  const f = src("../app/lib/film-engine.server.ts");
  assert.ok(f.includes("if (own && own.desc && own.kind !== \"monster\" && (own.kind || keepGuess(peelMark(own.desc).text).kind) === \"person\") cast[i] = toldCastEntry(own.name, peelMark(own.desc).text, peelMark(cast[i]).text);"));
});

test("the one creature a scene calls 'a hooded shape' is in it", () => {
  assert.equal(creatureStandIn("WIDE: a hooded shape stands far down the corridor", ["The Keeper"], []), "a hooded shape");
  assert.equal(creatureStandIn("the dark cloaked figure waits by the lift", ["The Keeper"], ["Daniel"]), "the dark cloaked figure");
  assert.equal(creatureStandIn("a hooded shape behind The Keeper", ["The Keeper"], ["The Keeper"]), "", "named already: nothing added");
  assert.equal(creatureStandIn("a hooded shape far off", ["The Keeper", "MOTHMAN"], []), "", "two creatures: it could be either");
  assert.equal(creatureStandIn("the shape of the bed under the sheet", ["The Keeper"], []), "", "'the shape of' is no creature");
  assert.equal(creatureStandIn("a figure at the door", ["The Keeper"], []), "", "a plain figure could be anyone");
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("standIns.forEach((w, k) => { if (w) who[k].picked.push(picked.findIndex((c) => c.name === creatures[0])); });"));
  assert.ok(n.includes("if (standIns[k]) notes.push(`In these words, \"${standIns[k]}\" is ${creatures[0]}.`);"));
});

test("where each scene was set is on the record: its place, whether that place has a sheet, whether its picture had it", async () => {
  const { placeTrace } = await import("../app/lib/story-picture.ts");
  const one = placeTrace({ treatment: { title: "TEST", cast: [], places: ["the closed ward: a long dark ward"], scenes: [{ visual: "At the closed ward: a pillow" }, { visual: "At the closed ward: WIDE: Daniel" }] } as never });
  assert.deepEqual(one.scenes.map((s) => [s.place, s.sheeted]), [["the closed ward", true], ["the closed ward", true]]);
  const split = placeTrace({ treatment: { title: "TEST", cast: [], places: ["the open ward: a long ward", "the corridor: a dark corridor"], scenes: [{ visual: "At the open ward: Daniel" }, { visual: "At the corridor: Daniel" }] } as never });
  assert.deepEqual(split.scenes.map((s) => [s.place, s.sheeted]), [["the open ward", false], ["the corridor", false]], "a place seen once has no sheet");
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("try { timing.places = { ...placeTrace({ treatment, castRef: storyCastRef || null, idea: opts.topic }), ...(placePassed ? { passed: placePassed } : {}) }; if (sceneGoes) timing.goes = sceneGoes; }"));
  assert.ok(/await alive\(\);\r?\n        placePassed\[i\] = withPlace;/.test(n));
  assert.ok(src("../app/routes/web.film.tsx").includes("const places = isAdminEmail(account.email) ? { ...(await import(\"../lib/narrated-story.server\")).placeTrace({ treatment: tr0, castRef: r.castRef, idea: topic }), passed: r.placePassed || [], goes: r.sceneGoes || [] } : undefined;"));
});
