/* THE BEAT CREATOR (beat-maker.ts, BeatMaker.tsx, api.mv-beat.tsx) — the owner, 2027-01-02: "This needs to feel like a BEAT CREATOR,
 * fully unique" · "can we make it to where a common civilian understands". What is pinned: plain words only, a picture for every
 * instrument, a beat asked for with no voice on it, and the page's picker left as it is for everyone but the operator. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BEAT_FEELS, BEAT_HAS_MAX, BEAT_OWN_MAX, BEAT_SPEEDS, BEAT_THINGS, beatNote, beatPrompt, beatStart, beatThings, cleanPick } from "../app/lib/beat-maker.ts";

const read = (f: string) => fs.readFileSync(f, "utf8");
const KINDS = ["rap", "pop", "rock", "rnb", "country", "latin", "afro", "kpop", "desi", "reggae", "arabic", "electronic"];

test("plain words: nothing on the buttons is a producer's word", () => {
  const shown = [...BEAT_FEELS, ...BEAT_SPEEDS, ...BEAT_THINGS].map((x) => x.label).join(" | ");
  assert.doesNotMatch(shown, /\b(bpm|808|tempo|sub|hi-?hats?|synth|reverb|key of|minor|major|half-?time|swing|stem|loop)\b/i);
  assert.equal(BEAT_FEELS.length, 6);
  assert.deepEqual(BEAT_SPEEDS.map((s) => s.key), ["slow", "medium", "fast"]);
});

test("every instrument has its photograph", () => {
  for (const x of BEAT_THINGS) assert.ok(fs.statSync(`public/music-page/inst/i-${x.key}.jpg`).size > 2000, x.key);
  assert.equal(new Set(BEAT_THINGS.map((x) => x.key)).size, BEAT_THINGS.length);
});

test("every kind of song starts from a beat of its own, its own instruments first", () => {
  for (const g of KINDS) {
    const s = beatStart(g), list = beatThings(g);
    assert.ok(s.has.length >= 1 && s.has.length <= BEAT_HAS_MAX, g);
    assert.equal(list.length, BEAT_THINGS.length, g);
    assert.equal(new Set(list.map((x) => x.key)).size, BEAT_THINGS.length, g);
    for (const k of s.has) assert.ok(list.findIndex((x) => x.key === k) < 8, `${g}: ${k} is on the first screen`);
  }
  assert.notDeepEqual(beatStart("rap"), beatStart("country"));
  assert.deepEqual(beatStart("no such kind"), beatStart("pop"));
});

test("what comes from a page is put right", () => {
  const p = cleanPick({ feel: "evil", has: ["guzheng", "guzheng", "kazoo", "erhu", "bass", "drums"], speed: "warp", own: 'rain\n"on a roof" {x} ' + "z".repeat(300) }, "rap");
  assert.equal(p.feel, beatStart("rap").feel);
  assert.deepEqual(p.has, ["guzheng", "erhu", "bass"]);
  assert.equal(p.speed, beatStart("rap").speed);
  assert.ok(p.own.length <= BEAT_OWN_MAX);
  assert.doesNotMatch(p.own, /["{}\n]/);
  assert.deepEqual(cleanPick("nonsense", "pop"), beatStart("pop"));
  assert.deepEqual(cleanPick({ has: [] }, "pop").has, []);
});

test("a hard rapper can have a Chinese beat: the note and the ask both carry what was tapped", () => {
  const pick = cleanPick({ feel: "hype", has: ["guzheng", "erhu", "bass"], speed: "fast", own: "rain on a tin roof" }, "rap");
  const note = beatNote(pick);
  assert.ok(note.length <= 200);
  assert.match(note, /guzheng/);
  assert.match(note, /erhu/);
  assert.match(note, /fast tempo/);
  assert.match(note, /rain on a tin roof/);
  const ask = beatPrompt({ genreLabel: "Rap / Hip-Hop", style: "trap: 140 bpm half-time, rapped vocals with attitude", pick });
  assert.match(ask, /guzheng/i);
  assert.match(ask, /erhu/i);
  assert.match(ask, /trap/, "the style's own name survives the singing being left out");
  assert.match(ask, /Instrumental only: no vocals/);
  assert.doesNotMatch(ask, /rapped vocals/);
});

test("the beat is the operator's to make until he says: the route refuses anyone else, and the page keeps the picker", () => {
  const route = read("app/routes/api.mv-beat.tsx");
  assert.ok(route.indexOf("isAdminEmail(who.account.email)") > 0 && route.indexOf("isAdminEmail(who.account.email)") < route.indexOf("startScriptJob("), "refused before anything is made");
  assert.ok(route.indexOf("mayMakeBeat(") < route.indexOf("startScriptJob("), "counted before it is queued");
  assert.match(route, /"beat", async \(\) => json\(\{ beat: \{ url: `\/renders\/\$\{await beatToDisk\(prompt\)\}` \} \}\), \{ error: FAILED \}, "song"\)/);
  const page = read("app/routes/web.film.tsx");
  assert.match(page, /const mvDeckNode = d\.leanAdmin \? \(\s*<BeatMaker /);
  assert.match(page, /\) : \(\s*<StyleDeck genre/);
  assert.match(page, /onChange=\{\(m, n\) => \{ setBeatMade\(m\); setMvSound\(n\); \}\}/, "what is tapped is the song's sound");
});

test("the beat's file is one the site serves, and it is trimmed with a soft end", () => {
  const server = read("app/lib/beat-maker.server.ts");
  assert.match(server, /`beat-\$\{id\}\.mp3`/);
  assert.match(server, /afade=t=out/);
  assert.match(server, /google\/lyria-3/);
  assert.match(server, /is_instrumental: true/);
  assert.match(read("app/routes/renders.$file.tsx"), /\^\[a-zA-Z0-9_-\]\+\\\.\(mp4\|mp3\|/);
});

test("the creator never promises the very recording: it says a fresh take", () => {
  const ui = read("app/components/film/BeatMaker.tsx");
  assert.match(ui, /Your song is sung over a fresh take of this beat\./);
  assert.doesNotMatch(ui, /sung over this beat|this exact beat/i);
  assert.match(ui, /<style dangerouslySetInnerHTML=\{\{ __html: BEAT_MAKER_CSS \}\} \/>/);
});
