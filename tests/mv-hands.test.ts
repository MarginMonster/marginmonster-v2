/* THE HANDS SAY THE WORDS — lib/mv-hands(.server).ts (the owner, 2027-01-02: "A is actually how rappers do it"). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { bpmOf, handsAsk, handsPerform, handsShown, mostHits, readHits, shotWords } from "../app/lib/mv-hands.ts";

const read = (p: string) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
// the seven seconds he saw, as they were heard (the shot begins at 5 s)
const song = ([["sign", 4.6, 4.95], ["Starter", 5.27, 5.65], ["in", 5.71, 5.79], ["a", 5.83, 5.89], ["jar", 5.95, 6.21], ["fed", 6.27, 6.53], ["nightly", 6.61, 7.08], ["Stacked", 7.44, 7.78], ["tips", 7.84, 8.1], ["signed", 8.82, 9.38], ["Flour", 9.74, 10.02]] as const).map(([word, start, end]) => ({ word, start, end }));

test("a shot is given the words sung in it, at their seconds into it", () => {
  const w = shotWords(song, 1, 5);
  assert.deepEqual(w.map((x) => x.word), ["Starter", "in", "a", "jar", "fed", "nightly", "Stacked", "tips", "signed"], "the word before it and the one in its last breath are its neighbours'");
  assert.ok(Math.abs(w[0].start - 0.27) < 0.001 && Math.abs(w[6].start - 2.44) < 0.001);
});
test("what the writer answers is held to real words, our own times, room between them and decent hands", () => {
  const words = shotWords(song, 1, 5), shots = [{ n: 1, visual: "a bakery kitchen", words }];
  const hits = readHits({ shots: [{ n: 1, hits: [
    { word: 6, move: "One flat palm lands on top of the other." }, { word: 0, move: "one hand chops down in front of the chest" }, { word: 1, move: "a chop on a word that says nothing" }, { word: 4, move: "two fingers tap the rim of an invisible jar" },
    { word: 3, move: "fingers make a gun shape at the camera" }, { word: 99, move: "a word that is not there at all" }, { word: 8, move: "two fingers flick a signature in the air" }, { word: 5, move: "a hand wipes across the mouth slowly" }] },
    { n: 7, hits: [{ word: 0, move: "a shot nobody asked about" }] }] }, shots, 5);
  assert.deepEqual(Object.keys(hits), ["1"]);
  assert.deepEqual(hits[1].map((h) => [h.at, h.word]), [[0.3, "Starter"], [2.4, "Stacked"], [3.8, "signed"]]);
  for (const bad of [null, {}, { shots: "x" }, { shots: [null] }, { shots: [{ n: 1, hits: "x" }] }]) assert.deepEqual(readHits(bad, shots, 5), {});
  assert.ok(mostHits(5) === 6 && mostHits(7) === 8 && mostHits(10) === 9);
});
test("the engine is told the shot he liked: the word, the second, the gesture, and rest between", () => {
  const hits = [{ at: 0.3, word: "Starter", move: "one hand chops down" }, { at: 2.4, word: "Stacked", move: "One flat palm lands on top of the other" }];
  const rap = handsPerform({ genre: "rap", genreLabel: "Rap / Hip-Hop", perform: "raps to camera with swagger — easy natural hand gestures to the beat", hits, bpm: 93 });
  assert.ok(rap.startsWith("The artist raps to camera with swagger. ") && !rap.includes("easy natural hand gestures"), "the old, loose words would fight the new ones");
  assert.ok(rap.includes("At 0.3 s, on 'Starter', one hand chops down. At 2.4 s, on 'Stacked', one flat palm lands on top of the other.") && rap.includes("about 93 beats a minute") && rap.includes("snaps to its point exactly on that word"));
  const slow = handsPerform({ genre: "rnb", genreLabel: "R&B / Soul", perform: "sings to camera", hits, bpm: 0 });
  assert.ok(slow.includes("comes to its point") && !slow.includes("beats a minute"));
  const full = Array.from({ length: 9 }, (_, i) => ({ at: i, word: "w".repeat(30), move: "m".repeat(110) }));
  assert.ok(handsPerform({ genre: "rap", genreLabel: "Rap / Hip-Hop", perform: "raps", hits: full, bpm: 93 }).length < 2000);
  const ask = handsAsk({ genre: "country", genreLabel: "Country", D: 5, shots: [{ n: 1, visual: "a porch", words: shotWords(song, 1, 5) }] });
  assert.ok(ask.includes("few and honest") && ask.includes("0:Starter") && ask.includes("keeps holding it") && ask.includes("No weapon or gun shapes"));
});
test("only hands that are in the picture and free, and the song's own tempo", () => {
  assert.ok(handsShown("a MEDIUM shot of the artist performing straight to camera, framed from the waist up", false) && handsShown("a cool, composed WIDE shot of the artist performing to camera, full body", false));
  assert.ok(!handsShown("a MEDIUM CLOSE-UP of the artist performing to camera — head and shoulders in frame", false) && !handsShown("a MEDIUM shot", true));
  assert.equal(bpmOf([0.25, 0.89, 1.54, 2.18, 2.82, 3.46]), 94); assert.equal(bpmOf([1, 2]), 0);
});
test("it never costs a video anything else: asked once, kept over a restart, and filmed as before when it fails", () => {
  const p = read("app/lib/music-video-pipeline.server.ts"), s = read("app/lib/mv-hands.server.ts"), lab = read("app/routes/api.lab-mv-hands.tsx");
  assert.ok(p.includes("if (resume.ckHands)") && p.includes("await ckpt({ ckHands: JSON.stringify(made) })") && p.includes("filmed without them"));
  assert.ok(p.includes("const hits = shot.role === \"perform\" ? (await handsReady)[i] || [] : [];") && p.includes("The artist ${g.perform}. Keep the movement NATURAL and VARIED"), "a shot without them is asked for as it was");
  assert.ok(s.includes("MV_HANDS") && s.includes("return {}; }"));
  assert.ok(lab.includes("!isAdminEmail(who.account.email)"));
});
