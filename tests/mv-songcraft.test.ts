/* THE SONG IS THE WHOLE SECTION — mv-songcraft.ts. The owner, 2026-12-31: "I've heard nearly the same identical song" ·
 * "bring a thinking capable writer in for this" · "Each song and lyrics need specifically crafted … and most importantly
 * unique" · subgenres ("trap, drill, freestyle") · "write the song and lyrics around the time sent also". */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SONG_CLICHES, SUBGENRES, hookOf, isSoundBrief, recentLine, songCraft, songForm, soundLine, soundNoteOf, subgenreOf } from "../app/lib/mv-songcraft.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("every beat has its subgenres, and a picked one is found only under its own beat", () => {
  const eng = read("app/lib/film-engine.server.ts");
  for (const g of ["rap", "pop", "rock", "rnb", "country"]) {
    assert.ok(new RegExp(`\\n  ${g}:\\s*\\{ label:`).test(eng), `${g} is a beat`);
    assert.ok(SUBGENRES[g].length >= 4, g);
    assert.equal(new Set(SUBGENRES[g].map((s) => s.key)).size, SUBGENRES[g].length);
    for (const s of SUBGENRES[g]) assert.ok(/^[a-z]+$/.test(s.key) && s.label && s.sound.split(" ").length >= 8, `${g}/${s.key}`);
  }
  for (const k of ["trap", "drill", "freestyle"]) assert.ok(subgenreOf("rap", k), k); // his three
  assert.equal(subgenreOf("pop", "drill"), null);
  assert.equal(subgenreOf("rap", ""), null);
  assert.equal(subgenreOf("rap", " DRILL ")?.label, "Drill");
});

test("the craft brief makes the song this request's own: angle, details, hook, flow, arc — its style, its length, not the last ones", () => {
  const plain = songCraft({ genreLabel: "Rap / Hip-Hop", seconds: 60 });
  for (const w of ["THE ANGLE", "THE DETAILS", "THE HOOK", "THE FLOW", "THE ARC", "NOT IN THIS SONG", "THE SOUND", "PRODUCTION BRIEF", "THE LENGTH IS 1:00"]) assert.ok(plain.includes(w), w);
  for (const c of SONG_CLICHES) assert.ok(plain.includes(`"${c}"`), c);
  assert.ok(!plain.includes("THE STYLE ASKED FOR") && !plain.includes("THE MAKER'S OWN WORDS") && !plain.includes("THE LAST SONGS"));
  const full = songCraft({ genreLabel: "Rap / Hip-Hop", style: subgenreOf("rap", "drill"), note: soundNoteOf('slow & dark,\n "female" hook {x}'), recent: [{ title: "Headline City", hook: "Came up from nothing" }], featured: 1, seconds: 180 });
  assert.ok(full.includes("THE STYLE ASKED FOR — Drill (drill: about 142 bpm"));
  assert.ok(full.includes('THE MAKER\'S OWN WORDS ABOUT THE SOUND — "slow & dark, female hook x".'), "the maker's words go in clean: one line, no quotes or braces");
  assert.ok(full.includes('THE LAST SONGS WRITTEN HERE') && full.includes('"Headline City" (hook: "Came up from nothing")'));
  assert.ok(full.includes("a featured singer's verse changes the flow"));
  assert.ok(full.includes("THE LENGTH IS 3:00") && full.includes("a full song"));
  assert.equal(recentLine([]), "");
  assert.equal(recentLine([{ title: "", hook: "" }]), "");
});

test("a song is built for its length: each length has its own form", () => {
  const forms = [10, 20, 30, 60, 120, 180].map((s) => songForm(s));
  assert.equal(new Set(forms).size, forms.length, "six lengths, six forms");
  assert.ok(forms[0].includes("ONE HOOK and nothing else") && forms[0].includes("10 seconds"));
  assert.ok(forms[2].includes("a short VERSE") && forms[3].includes("VERSE 1 — HOOK — VERSE 2") && forms[4].includes("BRIDGE") && forms[5].includes("OUTRO"));
  for (const f of forms) assert.ok(f.includes("It ends ON the video's last scene"));
});

test("the singer is sent the song's own production brief — or, for a few words of mood, the genre's line as before", () => {
  const fixed = "hard-hitting modern hip-hop / rap, punchy 808 bass";
  const voiceSex = "male vocals, a man singing lead. ";
  // a few words: exactly what was sent before this change
  assert.equal(soundLine({ voiceSex, genreLabel: "Rap / Hip-Hop", fixed, mood: "dark trap energy", noIntro: " Vocals start right away — no instrumental intro." }), `${voiceSex}${fixed}. Vocals start right away — no instrumental intro. dark trap energy`.slice(0, 300));
  assert.equal(soundLine({ genreLabel: "Country", fixed: "heartfelt modern country", mood: "" }), "heartfelt modern country.");
  // a brief: it leads, under the genre's name; never over 300; the "no intro" ask is kept whole; cut at a word
  const brief = "Cold 142 bpm drill: sliding 808 bass, skittering hats, a detuned music-box piano loop; the lead is rapped low and clipped, almost whispered, menace under control; a mournful sung hook answers him; a lonely four a.m. bus-stop feeling carried through every bar of the whole track";
  assert.ok(isSoundBrief(brief) && !isSoundBrief("dark trap energy"));
  const sent = soundLine({ voiceSex, genreLabel: "Rap / Hip-Hop", fixed, mood: brief, noIntro: " Vocals start right away — no instrumental intro." });
  assert.ok(sent.length <= 300, String(sent.length));
  assert.ok(sent.startsWith(`${voiceSex}Rap / Hip-Hop. Cold 142 bpm drill:`) && sent.endsWith("Vocals start right away — no instrumental intro."));
  assert.ok(!sent.includes(fixed), "the standing sentence every rap got is not what leads any more");
  const short = soundLine({ voiceSex, genreLabel: "Rap / Hip-Hop", fixed, mood: brief.split(";")[0] + "; a lonely feeling through it" });
  assert.ok(short.endsWith("a lonely feeling through it"));
  assert.equal(hookOf(["a / b", "c / b", "d"]), "b");
  assert.equal(hookOf(["only one", "another"]), "only one");
});

test("the song's writer thinks first, is given the craft, and its sound reaches the singer", () => {
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.includes('...(tmpl.lipSyncSinger ? { think: (/^(?:low|medium|high)$/.test(process.env.SONG_WRITER_EFFORT || "") ? process.env.SONG_WRITER_EFFORT : opts.songEffort || (scenes > 24 ? "low" : "medium"))'));
  assert.ok(eng.includes('thinkModel: (process.env.SONG_WRITER_MODEL || "").trim() || "claude-opus-5-5"'));
  assert.ok(eng.includes("${songCraft({ genreLabel, style: subgenreOf(genreKey, opts.songStyle), note: soundNoteOf(opts.songNote), recent: pastSongs, featured: featured.length, seconds: videoSecs })}${songShape}"));
  assert.ok(!eng.includes("Write a catchy ${genreLabel} SONG"));
  assert.ok(eng.includes("writeSongLog(opts.shopId, { title: String(parsed.title || \"\"), hook: hookOf("));
  const pipe = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(pipe.includes("soundLine({ voiceSex, genreLabel: g.label, fixed: g.song, mood: treatment.musicMood, noIntro })"));
  assert.ok(pipe.includes('featureNames: opts.featureNames, songEffort: "low",'), "Start writes the song and draws its pictures in one request");
});
