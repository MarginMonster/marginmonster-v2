/* THE MUSIC ROOM IS FOR EVERYBODY, AND WHAT THEY ASK FOR IS IN IT. The owner, 2027-01-01: "Dont forget that we are global. So
 * genres right now may be biased towards USA. Add if we missing big ones" · "What about if a tough ass rapper wants a Chinese
 * traditional beat / Or someone wants a clip with 6 girls in baclavas" · "They think it, we can make it type of deal". */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SING_RATE, SONG_LANGS, googleSings, songLangFor, songLangOf, songWordsFor } from "../app/lib/mv-song.ts";
import { SUBGENRES, hardBrief, hitsHard } from "../app/lib/mv-songcraft.ts";
import { GENRE_PACE } from "../app/lib/mv-pace.ts";
import { addOthersPrompt, othersCheckPrompt, othersPhrase, othersWrong, parseOthersCheck, castFaults, castFix, castMotionLine, castStillPrompt, clearAir, othersAsked, othersCount, soloEditPrompt, soloStillPrompt } from "../app/lib/mv-cast.ts";
import { readSongSetup } from "../app/lib/mv-own-song.ts";

const read = (f: string) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ENGINE = read("app/lib/film-engine.server.ts");
const rows = ENGINE.slice(ENGINE.indexOf("export const GENRES: Record"), ENGINE.indexOf("export const GENRE_KEYS"));
const KEYS = [...rows.matchAll(/^ {2}([a-z]+):\s*\{ label:/gm)].map((m) => m[1]);

test("the world's genres are there, each whole: styles, a pace, a singing speed, an engine", () => {
  for (const k of ["rap", "pop", "rock", "rnb", "country", "latin", "afro", "kpop", "desi", "reggae", "arabic", "electronic"]) assert.ok(KEYS.includes(k), k);
  for (const k of KEYS) {
    assert.ok((SUBGENRES[k] || []).length >= 4, `${k}: styles`);
    assert.ok(GENRE_PACE[k] && SING_RATE[k] > 1, `${k}: pace and speed`);
    if (k !== "country") assert.ok(googleSings(k), k);
    assert.ok(songWordsFor(k, 30) > 20, `${k}: words for 30 seconds`);
  }
});

test("a song is sung in the language tapped, else the genre's own, else the account's", () => {
  assert.equal(songLangFor("latin", "", "en"), "es");
  assert.equal(songLangFor("kpop", "", "en"), "ko");
  assert.equal(songLangFor("arabic", "", "fr"), "ar");
  assert.equal(songLangFor("desi", "", "ur"), "ur", "an Urdu account's song stays Urdu");
  assert.equal(songLangFor("rap", "", "de"), "de");
  assert.equal(songLangFor("latin", "en", "en"), "en", "a tap wins");
  assert.equal(songLangFor("rap", "xx", "xx"), "en");
  assert.equal(songLangOf("KO"), "ko");
  for (const l of Object.values(SONG_LANGS)) assert.ok(l.name && l.native);
  assert.ok(ENGINE.includes("const langCode = sungIn || normalizeContentLang(shopLang);"));
  assert.equal(readSongSetup({ genre: "kpop", seconds: 30, lang: "ko" })?.lang, "ko", "kept with the song");
  assert.equal(readSongSetup({ genre: "kpop", seconds: 30 })?.lang, "", "an older song");
});

test("songs in the tested alphabets go to the engine that sang them", () => {
  const src = read("app/lib/music-generation.server.ts");
  const re = new RegExp(/const otherAlphabet = \/(.+)\/u\.test\(raw\)/.exec(src)![1], "u");
  for (const ok of ["막차 놓친 밤에", "बारात आई गली में", "ਖੜਕਾ ਦੇ ਢੋਲ", "علّي الصوت", "آواز دو", "末班车开走", "もう一駅だけ ロー", "Señor ção", "one more stop"]) assert.ok(!re.test(ok), ok);
  assert.ok(re.test("последний автобус"), "never heard on it: the usual engine");
});

test("a hard rapper over a traditional Chinese beat keeps the guzheng AND stays hard", () => {
  const asked = "A traditional Chinese beat, guzheng and erhu, very hard";
  assert.ok(hitsHard("rap", "", asked));
  const brief = hardBrief({ genre: "rap", mood: "142 bpm half-time. A plucked guzheng riff and a mournful erhu over booming 808s, cracking snare.", asked });
  assert.match(brief, /guzheng/); assert.match(brief, /erhu/); assert.match(brief, /^Hard-hitting/);
});

test("six women in balaclavas are in the picture, kept by the check, and told to the video model", () => {
  const visual = "a dark parking garage, six women in black balaclavas lean on a car behind the artist";
  assert.ok(othersAsked(visual) && othersAsked("her crew on the hood") && othersAsked("a gospel choir in red robes"));
  assert.ok(!othersAsked("the artist alone on a rooftop, no people around") && !othersAsked("a man walks past a shop"));
  const solo = soloStillPrompt({ genre: "Rap / Hip-Hop", role: "perform", frame: "a medium shot", visual, micOk: false });
  assert.match(solo, /the other people the setting names are all there too/); assert.match(solo, /six women in black balaclavas/);
  assert.match(soloEditPrompt({ role: "perform", frame: "a medium shot", visual, micOk: false }), /add ALL the other people the setting names/);
  const two = castStillPrompt({ genre: "Rap / Hip-Hop", role: "perform", frame: "a medium shot", visual, costars: 1, micOk: false });
  assert.ok(!/EXACTLY two DIFFERENT/.test(two) && /AND the other people the setting names/.test(two));
  assert.equal(othersCount(visual), 6); assert.equal(othersCount("her crew of bikers"), 0); assert.equal(othersCount("12 backup dancers"), 12);
  assert.match(solo, /EXACTLY 6 women in black balaclavas/); assert.match(solo, /7 people in all/);
  assert.ok(castFaults({ people: 5, mic: "none", seen: [true] }, 1, false, true, false, 6) > 0, "four of the six is not six");
  assert.match(castFix({ people: 5, mic: "none", seen: [true] }, 1, false, true, undefined, 6), /there must be 7/);
  assert.equal(castFaults({ people: 7, mic: "none", seen: [true] }, 1, false, true, false, 6), 0);
  assert.match(solo, /no smoke/); assert.equal(clearAir("a smoky jazz bar"), "", "…unless they asked for it");
  const seen = { people: 8, mic: "none" as const, seen: [true, true] };
  assert.equal(castFaults(seen, 2, false, true, false, true), 0, "eight people is what was asked");
  assert.ok(castFaults(seen, 2, false, true) > 0, "…and is still a fault where nobody asked");
  assert.ok(!/no extra person/.test(castFix(seen, 2, false, true, undefined, true)));
  assert.ok(castFaults({ ...seen, seen: [true, false] }, 2, false, true, false, true) > 0, "a missing star is still a fault");
  assert.match(castMotionLine(1, true, true), /masks/); assert.ok(!/The same two people/.test(castMotionLine(1, true, true)));
  assert.ok(read("app/lib/music-video-pipeline.server.ts").includes("others ? OTHERS_MOTION_LINE : ` ${ONE_PERSON}`"));
  assert.ok(ENGINE.includes("WHAT THEY ASKED FOR IS IN IT"));
});

test("a picture that came back short has exactly the missing ones added", () => {
  const p = addOthersPrompt("a parking garage, six women in black balaclavas", 4, 6, 1);
  assert.match(p, /Add exactly 2 more so that there are 6/); assert.match(p, /women in black balaclavas/); assert.match(p, /7 people in all/); assert.ok(!/CHANGE the other people/.test(p));
  // (and where they are the WRONG people, everybody else is changed into them)
  const w = addOthersPrompt("a parking garage, six women in black balaclavas", 7, 6, 1, 7);
  assert.match(w, /CHANGE the other people/); assert.match(w, /Take 1 of them out/);
  assert.ok(addOthersPrompt("x ".repeat(300), 1, 12, 3).length < 860, "fits the picture call");
  const src = read("app/lib/music-video-pipeline.server.ts");
  assert.equal(src.split("await wholeGroup(img,").length - 1, 2, "the storyboard and one scene redrawn");
});

test("the group is named in the scene's own words, and looked at: strangers in party dresses are not six women in balaclavas", () => {
  const who = "young women in black balaclavas and tracksuits";
  assert.equal(othersPhrase("Medium shot at night: he raps to camera, six young women in black balaclavas and tracksuits standing motionless in a V behind him."), who);
  assert.equal(othersPhrase("six young women in black balaclavas and tracksuits lined up beside it"), who);
  assert.equal(othersPhrase("two of the six women in black balaclavas blurred behind him"), "women in black balaclavas");
  assert.equal(othersPhrase("3 backup dancers wearing gold"), "backup dancers wearing gold");
  assert.equal(othersPhrase("the artist alone on a rooftop"), "");
  assert.match(soloEditPrompt({ role: "perform", frame: "a medium shot", visual: `night, he raps, six ${who} standing behind him`, micOk: false }), /EXACTLY 6 young women in black balaclavas and tracksuits — EVERY one of the 6/);
  // (car shots gave half the picture to empty floor; an establishing wide keeps its room)
  const cutShot = (frame: string) => soloEditPrompt({ role: "broll", frame, visual: `night, six ${who} beside the car`, micOk: false });
  assert.match(cutShot("a medium shot"), /no stretch of empty floor/); assert.ok(!/empty floor/.test(cutShot("an establishing wide shot")));
  assert.ok(cutShot("a medium shot").length <= 1140 && cutShot("a medium shot").includes("beside the car")); // (well inside SOLO_EDIT_MAX, the setting whole)
  assert.match(othersCheckPrompt(who), /do NOT match/); assert.match(othersCheckPrompt(who), /partly hidden/);
  assert.deepEqual(parseOthersCheck('I see… {"others": 7, "match": 0}'), { others: 7, match: 0 }); assert.equal(parseOthersCheck("no idea"), null);
  // (it pointed at nobody, and called seven "six": each one is written down first)
  assert.match(othersCheckPrompt(who), /for EACH head one short numbered line/);
  assert.deepEqual(parseOthersCheck('1. far left: yes {edge}\n2. left: yes\n{"others": 2, "match": 2}'), { others: 2, match: 2 });
  assert.equal(othersWrong({ others: 6, match: 6 }, 6), 0); assert.ok(othersWrong({ others: 6, match: 0 }, 6) > othersWrong({ others: 6, match: 5 }, 6)); assert.equal(othersWrong({ others: 7, match: 7 }, 6), 0); assert.equal(othersWrong({ others: 5, match: 5 }, 6), 1); assert.equal(othersWrong({ others: 3, match: 3 }, 2), 1);
});

test("the picker ticks everybody who is picked, and 'Leave it empty' only while nobody is", () => {
  const house = read("app/components/film/HorrorHouse.tsx");
  assert.ok(house.includes("on: where >= 0, note: where >= 0") && house.includes("on: !inSlot && nobodyYet"));
});

test("bigger people on a computer never stand behind the Step 1 note", () => {
  const css = read("app/components/film/GenreHall.tsx");
  assert.match(css, /hv-hallcast:has\(\.hv-hc:not\(\.is-add\)\) \.hv-step1\{display:none;\}/);
  assert.match(css, /hv-hc\{height:calc\(var\(--th\)\*1\.18\);\}/);
});

test("nobody is called a busker", () => {
  for (const f of ["app/lib/film-houses.ts", "app/lib/ui-i18n-dict.ts", "app/lib/film-engine.server.ts"]) assert.ok(!/busker/i.test(read(f)), f);
});
