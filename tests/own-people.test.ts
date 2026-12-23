/* WHOEVER THE IDEA MENTIONS IS IN THE FILM, in every room and every language (the owner, 2026-12-23) */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ALSO_PEOPLE, OWN_PEOPLE, leanBriefFrom } from "../app/lib/lean-brief.ts";
const read = (f: string): string => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const long = (cast: string, genre = "HORROR film") => [`Write a short ${genre}, acted: dread.`, 'THEME / what it\'s about: "Two kids, Ali and Sara, run from a ghost". Tell EXACTLY this.', cast, "LANGUAGE: write every caption — the words that are spoken — and the title in Urdu.", "THE LENGTH IS 20 SECONDS — metered.", genre.startsWith("HORROR") ? "This is FICTIONAL entertainment." : "SAFETY: keep it general."].join("\n");

test("nobody picked: the page is written for the idea's own people, a child a child, in the language asked", () => {
  const p = leanBriefFrom(long(OWN_PEOPLE), { scenes: 6, genre: "horror" })!;
  assert.ok(p.includes("everybody it names or mentions, exactly as it says they are") && p.includes("A child is a child") && p.includes("LANGUAGE: write every caption"));
  assert.ok(!p.includes("add them to \"cast\" after the chosen ones") && !/exactly two/.test(p));
});
test("somebody picked: they play what fits them, and a father, a sister, a child are their own — in horror too", () => {
  const cast = "THE CAST IS ALREADY CHOSEN — write the story for exactly these characters: OMAR — a man. Use these exact names. THE CHOSEN CAST PLAY THE IDEA'S ROLES: old text.";
  for (const genre of ["horror", "comedy"]) {
    const p = leanBriefFrom(long(cast, genre === "horror" ? "HORROR film" : "COMEDY"), { scenes: 6, genre })!;
    assert.ok(p.includes(ALSO_PEOPLE), genre); assert.ok(!/Do not add any other named|ONE more role/.test(p), genre);
    assert.equal(p.includes("The creature or the figure is never one of these."), genre === "horror");
  }
  assert.ok(ALSO_PEOPLE.includes("A grown-up never plays a child"));
});
test("the pair that stood in the room is sent as ours, and gives way to the idea's own people", () => {
  const page = read("app/routes/web.film.tsx");
  assert.ok(page.includes('castOurs.current = hallPicks.length ? "" : hallIds.join(",");'), "a pick is never ours");
  assert.ok(page.includes('{ intent: "previewFilmTreatment", ...oursSent(),') && page.includes('{ intent: "previewFilmScenes", ...oursSent(),'), "acted and told");
  assert.ok(page.includes('const storyCast = ownPeople ? castSent.filter((c) => c.role === "threat" || c.kind === "monster") : castSent;'), "the creature the maker chose stays");
  assert.ok(page.includes("ownPeople ? pickedCast.filter((r) => r === pickedMonster) : pickedCast"), "…and the pair is not sent with the film either");
});
