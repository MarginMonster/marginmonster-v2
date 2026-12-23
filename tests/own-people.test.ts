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
  assert.ok(page.includes('castOurs.current = hallPicks.length && !(hallSaved && !hallHeld) ? "" : (hallPicks.length ? hallPicks : hallIds).join(",");'), "a pick is never ours");
  assert.ok(page.includes('{ intent: "previewFilmTreatment", ...oursSent(),') && page.includes('{ intent: "previewFilmScenes", ...oursSent(),'), "acted and told");
  assert.ok(page.includes('const storyCast = ownPeople ? castSent.filter((c) => c.role === "threat" || c.kind === "monster") : castSent;'), "the creature the maker chose stays");
  assert.ok(page.includes("ownPeople ? pickedCast.filter((r) => r === pickedMonster) : pickedCast"), "…and the pair is not sent with the film either");
});
import { seriesPageBrief } from "../app/lib/film-series.ts";
test("a next episode brings the invented people back, by name, look and face, and lets new ones in", () => {
  const brief = seriesPageBrief({ id: "a", title: "The Dark Road", episode: 2, recap: "ALI: Run!", characters: ["ALI, a boy of nine in a school shirt", "SARA, a girl of seven"] } as never);
  assert.ok(brief.includes("EPISODE 2") && brief.includes("ALI, a boy of nine") && brief.includes("Anybody new the idea mentions joins them") && !/THE TWO WHO TALK/.test(brief));
  const p = leanBriefFrom(long(OWN_PEOPLE).replace("THEME / what it's about:", "WHAT HAPPENS IN THIS EPISODE:"), { scenes: 6, genre: "horror", series: brief })!;
  assert.ok(p.includes("SARA, a girl of seven") && p.includes("Two kids, Ali and Sara"));
  assert.ok(leanBriefFrom(long(OWN_PEOPLE).split("\n").filter((l) => !l.startsWith("THEME")).join("\n"), { scenes: 6, genre: "horror", series: brief })!.includes("Decide what happens next"), "no idea typed: what happens next is the writer's");
  const page = read("app/routes/web.film.tsx"); assert.ok(page.includes("const back = seriesHit?.figures;") && page.includes("back?.faces[f.id]"));
});

import { childLook, leanFiguresOf } from "../app/lib/lean-scenes.ts";
test("a child is read as a child however the line is written (12-23: Ali, nine, was handed MEI's face)", () => {
  const f = leanFiguresOf(["Ali — a 9-year-old Pakistani boy, short black hair, round face, a blue sweater", "SARA, an 8-year-old girl with two braids", "THE FATHER: a man of about forty, short beard"], [], "horror");
  assert.deepEqual(f.map((x) => [x.name, childLook(x.look)]), [["Ali", true], ["SARA", true], ["THE FATHER", false]]);
  assert.ok(f[0].look.startsWith("a 9-year-old Pakistani boy"));
});
test("ours stay when the idea names them; every language is written on the page", () => {
  assert.ok(read("app/routes/web.film.tsx").includes("const ownPeople = !saidOurs && ownPeopleSaid;"));
  assert.ok(read("app/lib/film-engine.server.ts").includes('const freeLines = !!opts.freeLines && (talkEnglish || '));
});
