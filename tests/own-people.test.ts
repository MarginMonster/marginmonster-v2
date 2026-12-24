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
  assert.ok(page.includes("const storyCast = castSent.filter((c) => (isThing(c) ? !thingSaid : !ownPeople)).filter((c) => !soloName || isThing(c) || c.name === soloName);"), "a creature gives way only to one the idea describes");
  assert.ok(page.includes("?.ownThing : !(treatment as { ownPeople?: boolean } | null)?.ownPeople))"), "…and neither is sent with the film either");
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

import { thingIn } from "../app/lib/lean-scenes.ts";
test("a monster the idea describes is made as described (the owner, 12-23: \"monster could be described also. cast will be specifically for locking a look\")", () => {
  assert.deepEqual(thingIn({ name: "ghost", look: "a glowing white floating girl in a long pale dress" }), { name: "THE GHOST", look: "a glowing white floating girl in a long pale dress" });
  assert.equal(thingIn({ name: "THE THING", look: "" }), null); assert.equal(thingIn(null), null); assert.equal(thingIn({ name: "THE", look: "a long pale shape there" }), null);
  const cast = ["Ali — a 9-year-old boy, short black hair", "THE GHOST — a glowing white floating girl in a long pale dress"];
  const f = leanFiguresOf(cast, [], "horror", "THE GHOST"); assert.deepEqual(f.map((x) => [x.name, !!x.creature]), [["Ali", false], ["THE GHOST", true]]);
  assert.equal(leanFiguresOf(cast, [], "horror").length, 1, "nobody's own: it is not in the cast");
  assert.deepEqual(leanFiguresOf(["HARE — a boastful brown hare, long ears", "MONA, a woman of thirty with a cat on her sweater"], [], "drama").map((x) => !!x.other), [true, false], "an animal is drawn as one; a woman stays a woman");
  const p = leanBriefFrom(long(OWN_PEOPLE).replace("LANGUAGE:", "THE THREAT — the idea's own: THE GHOST — a glowing white girl. It is drawn once, from these words.\nLANGUAGE:"), { scenes: 6, genre: "horror" })!;
  assert.ok(p.includes("the idea's own: THE GHOST"));
  const page = read("app/routes/web.film.tsx"); assert.ok(page.includes('storyMonster && !anomalyChosen.current ? { filmMonsterOurs: "1" }'), "one that was tapped is locked");
});
test("every language is told to think in its own", () => { const s = read("app/lib/film-engine.server.ts"); assert.ok(s.includes("Every spoken line is THOUGHT in that language") && !/talkEnglish && storyFormat|talkEnglish && tmpl\.dialogue/.test(s)); });

import { emptyPlaceVisual, isCrowded } from "../app/lib/lean-scenes.ts";
test("a crowded market is crowded (12-23: Ali and Sara burst into a market with nobody in it)", () => {
  for (const w of ["Market: bright shop lights, crowded noisy stalls, a busy street edge", "a busy night bazaar in Lahore", "a school hall full of students", "a wedding tent packed with guests"]) assert.ok(isCrowded(w), w);
  for (const w of ["a dark empty road", "a deserted market, the stalls closed", "a kitchen at night", "she is busy with the dishes"]) assert.ok(!isCrowded(w), w);
  assert.ok(isCrowded("Market: bright stalls", "they burst into the crowd. Nobody speaks.") && !isCrowded("an empty market", "a crowd once stood here"));
  assert.ok(emptyPlaceVisual("a crowded night market in Lahore", "night").includes("It is full of people") && !emptyPlaceVisual("a crowded night market in Lahore", "night").includes("empty of people"));
  assert.ok(emptyPlaceVisual("a dark road", "night").includes("empty of people") && emptyPlaceVisual("a night market", "night", true).includes("full of people"));
});

import { sideNotes } from "../app/lib/lean-scenes.ts";
test("the monster stays on its side of them (12-23, the owner: behind them, then in front of them… rough to watch)", () => {
  const call = { elements: [{ name: "ALI", id: "a" }, { name: "SARA", id: "s" }, { name: "GHOST", id: "g", creature: true }] } as never;
  const n = sideNotes(call, ["Wide: @Element1 and @Element2 run down the road, looking back over their shoulders. @Element3 floats close behind them.", "Wide: @Element3 floats fast along the road toward the lens. @Element1 and @Element2 run ahead of it.", "Close on @Element1's face.", "Medium: @Element2 stops, turns and faces @Element3."]);
  assert.ok(n[0].includes("@Element3 stays BEHIND @Element1 and @Element2") && n[0].includes("toward the camera")); assert.ok(n[1].includes("after them") && !n[1].split("@Element3 stays")[0].includes("toward the lens") && n[1].includes("away from it, toward the camera"));
  assert.equal(n[2], "Close on @Element1's face.", "a shot without it says nothing of it"); assert.ok(n[3].includes("@Element3 is IN FRONT of @Element2"));
  const run = sideNotes(call, ["Wide: @Element1 and @Element2 run away from @Element3, screaming. Whoever screams, freezes or backs away turns to face @Element3."])[0]; assert.ok(!run.includes("turns to face") && run.includes("BEHIND"), "nobody running from it is told to turn round");
  assert.deepEqual(sideNotes({ elements: [{ name: "ALI", id: "a" }] } as never, ["@Element1 runs away."]), ["@Element1 runs away."]);
});

test("…but somebody who is NOT running still turns to what appears behind them", () => {
  const call = { elements: [{ name: "MEI", id: "a" }, { name: "MARY", id: "g", creature: true }] } as never, w = "@Element2 suddenly stands right behind @Element1. @Element1 screams. Whoever screams, freezes or backs away turns to face @Element2.";
  assert.deepEqual(sideNotes(call, [w]), [w]);
});

import { openingAsk } from "../app/lib/lean-scenes.ts";
test("a scene opens with everybody already in it, on the right side of each other (12-23: they ran in from behind the camera, toward the ghost)", () => {
  const call = { where: "Road", elements: [{ name: "ALI", id: "a", look: "a 9-year-old boy in a green kurta" }, { name: "SARA", id: "s", look: "a girl in a red cardigan" }, { name: "GHOST", id: "g", creature: true }], shots: [{ index: 0, plain: "Wide: @Element1 and @Element2 run toward the camera, screaming. @Element3 floats behind them." }] } as never;
  const o = openingAsk(call, 'Wide: ALI and SARA run toward the camera, screaming "Run!" THE GHOST floats behind them.')!;
  assert.deepEqual(o.who.map((w) => w.name), ["ALI", "SARA", "GHOST"]); assert.ok(o.ask.includes("Picture 2 is ALI, a 9-year-old boy") && o.ask.includes("Picture 4 is GHOST"));
  assert.ok(o.ask.includes("GHOST is behind ALI and SARA: farther from the camera") && o.ask.includes("their faces and chests toward us") && !o.ask.includes("Run!"));
  const enter = openingAsk({ where: "Room", elements: [{ name: "MEI", id: "m" }, { name: "MARY", id: "g", creature: true }], shots: [{ index: 0, plain: "@Element1 sits. @Element2 appears at the door." }] } as never, "MEI sits on the bed. MARY appears at the door.")!;
  assert.deepEqual(enter.who.map((w) => w.name), ["MEI"], "who comes in during the shot is not there yet");
  assert.equal(openingAsk({ where: "Road", elements: [{ name: "GHOST", id: "g", creature: true }], shots: [{ index: 0, plain: "@Element1 stands." }] } as never, "THE GHOST stands."), null, "its own first sight has a way of its own");
});

import { placedAtHome } from "../app/lib/lean-scenes.ts";
test("a film is set where its language is lived in, unless the idea names a place", () => {
  assert.equal(placedAtHome([{ where: "Market: crowded stalls" }], "ur", "Two kids run to the market")[0].where, "Market in Pakistan: crowded stalls");
  assert.equal(placedAtHome([{ where: "Market: stalls" }], "ur", "Two kids lost in London")[0].where, "Market: stalls"); assert.equal(placedAtHome([{ where: "Market: stalls" }], "en", "x")[0].where, "Market: stalls");
});

test("somebody alone in the idea is alone in the film, and has a storyboard (the owner, 12-24)", () => {
  const page = read("app/routes/web.film.tsx"), own = read("app/lib/own-people.server.ts"), film = read("app/lib/film-dialogue.server.ts");
  assert.ok(own.includes("alone: a.alone === true") && page.includes('brings.alone && form.get("filmCastOurs") === "1"'), "only the room's own pair gives way, never a pick");
  assert.ok(page.includes("?.filter((g) => !soloName || g.name.trim().toLowerCase() === soloName.trim().toLowerCase())"), "the other one is not named in the men-and-women list either");
  assert.ok(page.includes("onlyCast: soloName") && page.includes("const filmStars = (treatment as { ownPeople?: boolean } | null)?.ownPeople ? [] : pickedStars.filter("));
  assert.ok(film.includes("if (opts.seedsOnly && !isTwoHander && story) {") && film.indexOf("const boardShotOf = async") < film.indexOf("if (opts.seedsOnly && !isTwoHander && story) {"));
});
test("with the idea's own people, the room's pair is not named to the writer anywhere (12-24: \"Omar and Mei\" came back as Daniel and Joan T)", () => {
  const page = read("app/routes/web.film.tsx"); assert.equal(page.split("castGenders: ownPeople ? undefined : parseCastGenders(").length - 1, 2, "acted and told");
});
