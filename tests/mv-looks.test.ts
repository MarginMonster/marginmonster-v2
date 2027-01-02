import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { faceLine, looksAsk, mannerOf, readLooks, stockPortrait, wornOutfits } from "../app/lib/mv-looks.ts";
import { STYLE_PROMPT_MAX, castStylePrompt } from "../app/lib/mv-cast.ts";

const raw = [{ name: "jamal", wear: "black leather jacket over a white tank, thin gold chain, dark jeans.", manner: "cold stare, chin up, jaw set, no smile" }, { name: "MEI", wear: "red satin bomber", manner: "calm" }, { name: "Somebody", wear: "a hat", manner: "loud" }];
const people = [{ img: "/avatars/jamal_0.jpg", name: "JAMAL" }, { img: "/avatars/mei_0.jpg", name: "MEI" }];

test("the song's writer says what each person wears and how they carry themselves", () => {
  const ask = looksAsk(["JAMAL", "MEI"]);
  assert.match(ask, /one entry for each of JAMAL, MEI/); assert.match(ask, /no smile/); assert.match(ask, /never screaming, snarling or sobbing/);
  assert.match(looksAsk([""]), /THE ARTIST/);
  const looks = readLooks(raw, ["JAMAL", "MEI"]);
  assert.deepEqual(looks.map((l) => l.name), ["JAMAL", "MEI"]); assert.equal(mannerOf(looks, "Jamal"), "cold stare, chin up, jaw set, no smile");
  assert.equal(readLooks([{ name: "THE ARTIST", wear: "a suit", manner: "" }], [""])[0].wear, "a suit");
  for (const bad of [undefined, null, "x", [], [null], [{ name: "MEI" }]]) assert.equal(mannerOf(readLooks(bad, ["JAMAL"]), "JAMAL"), "");
});

test("one switch dresses them, and never over an outfit the maker picked", () => {
  const looks = readLooks(raw, ["JAMAL", "MEI"]);
  assert.deepEqual(wornOutfits({ mode: "keep", looks, people, picked: {} }), {});
  assert.match(wornOutfits({ mode: "story", looks, people, picked: {} })["/avatars/jamal_0.jpg"], /^black leather jacket/);
  const w = wornOutfits({ mode: "story", looks, people, picked: { "/avatars/jamal_0.jpg": "a navy suit" } });
  assert.deepEqual(w, { "/avatars/jamal_0.jpg": "a navy suit", "/avatars/mei_0.jpg": "red satin bomber" });
  assert.ok(stockPortrait("/avatars/jamal_0.jpg") && !stockPortrait("/renders/me.jpg") && !stockPortrait("/avatars/jamal_2.jpg"));
});

test("the pictures and the clips ask for the song's manner, and read as before without one", () => {
  const o = { genreLabel: "Rap / Hip-Hop", look: "a real rap video", perform: "raps to camera" };
  const p = castStylePrompt({ ...o, outfit: "x".repeat(160), manner: "y".repeat(90), realism: "z".repeat(60) });
  assert.match(p, /their manner: y+/); assert.ok(p.length <= STYLE_PROMPT_MAX, String(p.length));
  assert.match(castStylePrompt(o), /with a natural, genuine expression that fits the song \(never angry or snarling\)/);
  assert.match(faceLine(""), /NOT angry, snarling or aggressive/);
  const pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8"), route = fs.readFileSync("app/routes/web.film.tsx", "utf8"), eng = fs.readFileSync("app/lib/film-engine.server.ts", "utf8");
  assert.equal(pipe.split("looks: treatment.looks").length - 1, 2, "the storyboard and the video are drawn from the same looks");
  assert.ok(eng.includes("tmpl.lipSyncSinger ? MUSIC_SCHEMA :") && eng.includes("looksAsk([(opts.artistName"));
  assert.ok(route.includes("mvWorn(useTr)") && route.includes("mvWorn(seeds?.treatment || treatment)"), "what is drawn is what is filmed");
});

test("no film crew in the picture, and a crowd is not the artist over and over", async () => {
  // "Wok Stay Hot", 2027-01-01: a camera and two crewmen stood in the restaurant, and the dancers were six more of JAMAL
  const { castStillPrompt, soloEditPrompt, soloStillPrompt } = await import("../app/lib/mv-cast.ts");
  const crowd = "Night, a parking lot: a crowd of young dancers hit sharp moves around JAMAL", alone = "Night, JAMAL walks down a brick alley";
  for (const mk of [(visual: string) => soloEditPrompt({ role: "broll", frame: "a wide shot", visual, micOk: false }), (visual: string) => soloStillPrompt({ genre: "Rap", role: "broll", frame: "a wide shot", visual, micOk: false }), (visual: string) => castStillPrompt({ genre: "Rap", role: "broll", frame: "a wide shot", visual, costars: 1, micOk: false })]) {
    assert.match(mk(crowd), /OWN face, hair, age and clothes: nobody else has the artist's face/); assert.doesNotMatch(mk(alone), /nobody else has the artist's face/);
    for (const v of [crowd, alone]) { assert.match(mk(v), /no film crew or cameras in view/); assert.doesNotMatch(mk(v), /cinema camera/); }
  }
  // a group that is meant to match still does
  const six = soloEditPrompt({ role: "broll", frame: "a medium shot", visual: "Night, six young women in black balaclavas and tracksuits beside the car", micOk: false });
  assert.match(six, /EVERY one of the 6 looks exactly like that/); assert.match(six, /None of them is the artist again/); assert.doesNotMatch(six, /OWN face, hair, age and clothes/);
  assert.match(castStylePrompt({ genreLabel: "Rap", look: "a real rap video" }), /ALONE in the picture: nobody behind them, no film crew or cameras/);
});
