import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";
import { KNOWN_FOR_COUNT, KNOWN_FOR_MAX, knownForClean } from "../app/lib/known-for.ts";

const read = (...p: string[]) => readFileSync(new URL(`../${p.join("/")}`, import.meta.url), "utf8");

test("every stock creature and legend is KNOWN FOR three short things (the owner 12-17)", () => {
  for (const c of [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].filter((x) => x.kind === "monster" || x.legend)) {
    assert.equal(c.knownFor?.length, KNOWN_FOR_COUNT, c.id);
    for (const k of c.knownFor || []) assert.ok(k.length <= KNOWN_FOR_MAX, `${c.id}: "${k}" is too long to edit in the box`);
  }
});

test("the member's lines are kept short and three at most", () => {
  assert.deepEqual(knownForClean(["  a  b ", "", 7, "c", "d", "e"]), ["a b", "c", "d"]);
  assert.equal(knownForClean(["x".repeat(200)])[0].length, KNOWN_FOR_MAX);
});

test("the writer is handed them as a choice — one if it lifts the story, never all", () => {
  const engine = read("app", "lib", "film-engine.server.ts");
  assert.ok(engine.includes("KNOWN FOR (things that can happen when it is around — use ONE if it makes this story better, two at most, none if they do not fit; never all of them)"));
  assert.ok(engine.includes("Array.isArray(c?.knownFor) && c.knownFor.length ? c.knownFor : stock?.knownFor"), "the member's own words first, else the stock creature's");
  const page = read("app", "routes", "web.film.tsx");
  assert.ok(page.includes("cast: storyCast.map((c) => ({ name: c.name, desc: c.look, kind: c.kind, faceUrl: c.faceUrl, ...(c.role ? { role: c.role } : {}), ...(c.knownFor?.length ? { knownFor: c.knownFor } : {}) })"));
  assert.ok(!page.includes("known={knownBox}"), "(12-17: on the creature's ID card, not under the idea)");
  assert.ok(read("app", "routes", "web.presenters.tsx").includes("<KnownForBox t={t} name={c.name} lines={knownLines} own={c.custom}"));
  assert.ok(read("app", "components", "CharacterForge.tsx").includes("fd.set(\"avatarKnownFor\", JSON.stringify(knownNew))"), "asked when a creature is made");
});

test("a member's own creature keeps what it is known for ON THE ACCOUNT (the owner 12-17: \"have it store all custom character data\")", () => {
  const schema = read("prisma", "schema.prisma");
  assert.ok(/model CustomAvatar \{[\s\S]*?\n  knownFor  String\?/.test(schema), "a nullable column — prisma db push at boot adds it");
  const lib = read("app", "lib", "custom-avatars.server.ts");
  assert.ok(lib.includes("where: { id: avatarId.slice(CUSTOM_PREFIX.length), shopId }"), "only the shop's own row is written");
  assert.ok(lib.includes("...(knownForOfRow(r).length ? { knownFor: knownForOfRow(r) } : {}),"), "read back with the character");
  const page = read("app", "routes", "web.film.tsx");
  assert.ok(page.includes("if (intent === \"saveKnownFor\") {"));
  assert.ok(read("app", "routes", "web.presenters.tsx").includes("if (c.custom) { if (knownTimer.current)"), "own creatures save to the account; stock edits stay on the device");
  assert.ok(page.includes("const knownOf = (id: string): string[] => d.customKnown?.[id] || knownEdits[id] || [];"));
});

test("Grey and every newer creature are found in BOTH lists, on the page and for the writer (12-17: Grey showed as a member's own creature)", () => {
  assert.ok([...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].some((c) => c.id === "grey" && c.knownFor?.length === 3));
  assert.equal(read("app", "routes", "web.film.tsx").includes("PREVIEW_STOCK_CHARACTERS"), false, "the Movie Maker never reads the preview list (stock-preview.test)");
  assert.ok(read("app", "lib", "film-engine.server.ts").includes("const stock = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((s) => s.id === stockIdOfFace(c?.faceUrl));"));
});
