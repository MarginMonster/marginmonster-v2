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
  assert.ok(eng.includes("${songCraft({ genreLabel, style: subgenreOf(genreKey, opts.songStyle), note: soundNoteOf(opts.songNote), recent: pastSongs, featured: featured.length, seconds: videoSecs, hard: songHard })}${ownAsk || songShape}"));
  assert.ok(!eng.includes("Write a catchy ${genreLabel} SONG"));
  assert.ok(eng.includes("writeSongLog(opts.shopId, { beat: String(parsed.musicMood || \"\"), title: String(parsed.title || \"\"), hook: hookOf("));
  const pipe = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(pipe.includes("singer: hardLine(genre, opts.artistGender, mood, !roomy) || singerLine(genre, opts.artistGender, !roomy), ...(roomy ? { max: SOUND_MAX_FULL } : {})"), "the whole brief where the engine has room for it");
  assert.ok(pipe.includes("const soundOf = (mood: string | null | undefined) => soundFor(mood, fullLength || !!shortModel);") && pipe.includes("const oldStyle = soundFor(treatment.musicMood, fullLength);"), "and the 300 characters the old short engine takes, kept behind it");
  assert.ok(pipe.includes("songPath = await singToDisk(sheet, soundOf(treatment.musicMood), {"), "the song's own brief is what the singer is given");
  assert.ok(pipe.includes('featureNames: opts.featureNames, songEffort: "low",'), "Start writes the song and draws its pictures in one request");
});

test("the Music room asks for the style under the beat and how it should sound, and both reach the writer", () => {
  const ui = read("app/routes/web.film.tsx");
  assert.ok(ui.includes('const mvStylesNode = songSource === "write" && (SUBGENRES[filmGenre] || []).length > 0 ? ('), "a song we write only — a brought song has its own style");
  assert.ok(ui.includes('onClick={() => { setMvStyle(sg.key); setTreatment(null); }}>{sg.label}</button>'));
  assert.ok(ui.includes('useEffect(() => { setMvStyle((s) => (subgenreOf(filmGenre, s) ? s : "")); }, [filmGenre]);'), "a style never outlives its beat");
  // (the song is one step — 2027-01-01: the kinds of song to hear, then their own words for the beat)
  assert.ok(ui.includes('value={mvSound} maxLength={300}') && ui.indexOf("<SoundStrip genres") > 0 && ui.slice(ui.indexOf("<StyleDeck genre"), ui.indexOf("</StyleDeck>")).includes("hv-mv-beatbox"));
  assert.equal(ui.split('filmGenre, ...(tmpl?.lipSyncSinger && songSource === "write" ? { filmSongLang: mvLang } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && mvStyle ? { filmSongStyle: mvStyle } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && mvSound.trim() ? { filmSongNote: mvSound.trim() } : {}), ').length - 1, 2, "sent with the script and with the scenes");
  // (the script may be asked for again around a song that is already sung: its own words go with it — mv-room-song.test.ts)
  assert.ok(ui.includes('(songWords || (ownOn && ownText.trim())) ? { filmOwnWords: songWords || ownText } : {})') && ui.includes('songSource === "write" && ownOn && ownText.trim() ? { filmOwnWords: ownText } : {})'));
  assert.equal(ui.split('songStyle: String(form.get("filmSongStyle") || "").trim().slice(0, 30), songNote: String(form.get("filmSongNote") || "").slice(0, 300)').length - 1, 2);
  const pipe = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(pipe.includes('songEffort: "low", songStyle: opts.songStyle, songNote: opts.songNote,'));
});

test("the tempo decides the count: a line takes about two bars, and the song ends with the video", async () => {
  const m = await import("../app/lib/mv-song.ts");
  const eng0 = read("app/lib/film-engine.server.ts");
  // measured 2026-12-31: 84 bpm country 4.8-5.8 s a line, 142 bpm drill 3.3 s, 140 half-time trap 4.8 s
  assert.ok(Math.abs(m.lineSecondsAt(84) - 5.3) < 0.3);
  assert.ok(Math.abs(m.lineSecondsAt(142) - 3.3) < 0.15);
  assert.ok(Math.abs(m.lineSecondsAt(65) - 3.6) < 0.15, "under 80 bpm a line is one bar: the 65 bpm slow jam sang 3.6 s a line");
  assert.equal(m.songLinesAt(60, 65), 15);
  assert.equal(m.tempoOf("Mid-tempo 84 bpm country ballad with a brushed snare"), 84);
  assert.equal(m.tempoOf("140 bpm half-time trap, rolling hi-hat triplets"), 98);
  assert.equal(m.tempoOf("warm and slow"), null);
  assert.equal(m.songLinesAt(60, 84), 10, "a slow minute holds ten lines, not fourteen");
  assert.equal(m.songLinesAt(60, 142), 17);
  assert.equal(m.songLinesAt(60, 98), 12);
  assert.ok(m.songLinesAt(180, 100) > 35, "three minutes is a full song");
  assert.match(m.tempoTable(60), /84 bpm → 10 lines/);
  assert.ok(eng0.includes("a long line is broken at its breath across two neighbouring scenes"), "a slower song than that breaks its lines across scenes");
  const L = "barn door groans on county road nine";
  const country = [`${L} / ${L}`, `${L} / ${L}`, `${L} / ${L} / ${L}`, `${L} / ${L}`, `${L} / ${L}`, `${L} / ${L} / ${L}`];
  const fit = m.lineFit(country, "Mid-tempo 84 bpm country ballad", 60);
  assert.deepEqual([fit.lines, fit.want, fit.off], [14, 10, 4]);
  assert.equal(m.lineFit(country, "no tempo said", 60).off, 0, "no tempo, nothing to hold it to");
  assert.equal(m.lineFit(["ninth stop, top bill", "hold the elevator", `${L}`], "100 bpm", 60).lines, 2, "a part of four words or fewer is half a line");
  // the net: the tempo moves to the lines (18% at most), then the sung song is nudged (10% at most)
  assert.equal(m.tempoForLines("Mid-tempo 84 bpm country ballad", 14, 60), "Mid-tempo 99 bpm country ballad");
  assert.equal(m.tempoForLines("Mid-tempo 84 bpm country ballad", 10, 60), "Mid-tempo 84 bpm country ballad");
  assert.equal(m.tempoForLines("Drill at 142 bpm: sliding 808 bass", 13, 60), "Drill at 116 bpm: sliding 808 bass");
  // the tempo is multiplied without crossing the one-bar/two-bar line
  assert.equal(m.tempoBy("Mid-tempo 84 bpm country", 1.35), "Mid-tempo 113 bpm country");
  assert.equal(m.tempoBy("100 bpm pop", 0.75), "82 bpm pop", "a slower 100 never becomes a one-bar 75");
  assert.equal(m.tempoBy("Slow jam at 70 bpm", 1.3), "Slow jam at 79 bpm");
  assert.equal(m.tempoBy("warm and slow", 1.2), "warm and slow. A noticeably faster tempo.");
  assert.equal(m.tempoBy("Mid-tempo 84 bpm country", 1), "Mid-tempo 84 bpm country");
  assert.equal(m.tempoForLines("Slow jam at 65 bpm", 14, 60), "Slow jam at 65 bpm", "fourteen lines fit a 65 bpm minute");
  // the sung song: a bad miss is sung again once, a near one is left or nudged
  assert.equal(m.resingAt(m.fitRatio(80, 60)), 1.35, "the country song that needed 80 s");
  assert.equal(m.resingAt(m.fitRatio(42.6, 60)), 0.75, "the drill song that was over by 46 s");
  assert.equal(m.resingAt(m.fitRatio(58, 60)), null);
  assert.equal(m.resingAt(null), null, "no words heard: nothing is sung again");
  assert.ok(m.takeScore(1.0) < m.takeScore(0.73) && m.takeScore(0.73) < m.takeScore(1.36), "running over is worse than ending early");
  assert.equal(m.tempoFit(57, 60), 1, "it already ends inside the video");
  assert.equal(m.tempoFit(61, 60), 1.037);
  assert.equal(m.tempoFit(80, 60), m.TEMPO_FIT_MAX, "never more than a tenth faster");
  assert.equal(m.tempoFit(null, 60), 1);
  const w = (a: number, b: number) => ({ start: a, end: b });
  assert.equal(m.sungEndOf([w(4, 5), w(50, 56.5), w(57, 58.2)]), 58.2);
  const song = Array.from({ length: 14 }, (_, i) => w(4 + i * 3.7, 6 + i * 3.7));
  assert.equal(m.sungEndOf([...song, w(71, 72)]), song[13].end, "a stray word over the outro is not the song");
  assert.equal(m.sungEndOf([...song, w(55.2, 56), w(56.2, 57)]), 57, "the last line is the song");
  assert.equal(m.sungEndOf([]), null);
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.includes("THE COUNT (measured on this singer): a sung line takes about two bars — or ONE bar when the tempo is under 80 bpm"));
  assert.ok(eng.includes("const lf = lineFit(caps, parsed.musicMood, videoSecs);"));
  const pipe = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(pipe.includes("songPath = await speedSongToFit(opened.path, opened.sungEnd, N * D);"), "a song that runs a little long is nudged, not cut");
  assert.ok(pipe.includes("const again = await trimSongIntro(await singToDisk(sheet, soundOf(tempoBy(treatment.musicMood, by)), { fullLength, fullModel, seconds: N * D, shortModel, oldStyle }), base, sheet);"), "a bad miss is sung once more at a corrected tempo");
  assert.ok(pipe.includes("if (keep) opened = again;"));
});

test("part four: a bad miss is refitted to the singer's measured pace — fewer lines, or the hook again", async () => {
  const m = await import("../app/lib/mv-song.ts");
  // 2026-12-31, the bench's R&B duet: twelve lines, last word at 112.4 s of a 60 s video
  const slow = m.linesThatFit({ sungEnd: 112.4, lines: 12, targetSecs: 60 })!;
  assert.ok(Math.abs(slow.per - 9.08) < 0.05 && slow.fit === 6, JSON.stringify(slow));
  const rnb = ["Marlowe Street empty, one-forty on the dash", "Your wristband still on, setlist folded in the cup", "We cracked that bridge in song two, you laughed it off", "I wasn't laughing, I just held your note too long",
    "Take the high part, I'll take the road", "Sing it soft like the crowd went home", "Radio's off, so hum it back to me, slow", "Gas station coffee going cold between our hands",
    "Your porch light's two exits gone, I missed them both", "Truth is, the wrong note was me not saying so", "Take the high part, I'll take the road", "Sing it once more, let's miss the turn home"];
  const singers = [-1, -1, -1, 0, -1, -1, 0, -1, -1, -1, -1, -1];
  const short = m.refitSheet({ captions: rnb, singers, fit: slow.fit })!;
  assert.equal(short.kept!.length, 6);
  assert.ok(short.kept!.includes(0) && short.kept!.includes(11), "the opening and the closing line stay");
  assert.ok(short.kept!.includes(3) && short.kept!.includes(6), "every line a featured singer has stays first");
  assert.ok(short.kept!.includes(4) || short.kept!.includes(10), "the hook is still in the song");
  assert.deepEqual(short.captions, short.kept!.map((i) => rnb[i]), "sung in the song's own order");
  assert.equal(short.added, 0);
  // a trap verse that ran twice as fast as its sheet: line 7 of 12 at 19.6 s → the whole sheet over by ~36 s
  const fast = m.linesThatFit({ sungEnd: 36, lines: 12, targetSecs: 60 })!;
  assert.ok(fast.fit >= 19, JSON.stringify(fast));
  const rap = ["Five-forty, Dellwood Ave, grate goin' up loud", "Keiko on the till, countin' quarters, no crowd", "Empty shelves, one fridge hummin', that was the start", "You said wait a year — I already cut the keys",
    "Flip the sign before the sun", "First bell rings, that's everyone", "Now the night nurse knows my name, two sugars, no lid", "Two years later, four aisles, Mama's writing on the board",
    "Line out to the curb 'fore the streetlights quit", "Never said it, sis — half this place is yours", "Flip the sign before the sun", "Both our names on it — here they come"];
  const long = m.refitSheet({ captions: rap, fit: fast.fit })!;
  assert.equal(long.kept, null, "nothing is dropped");
  assert.ok(long.added >= 2 && long.added <= 12, `the hook comes round again, never more than as much again: ${long.added}`);
  assert.equal(long.captions.length, 12 + long.added);
  assert.equal(long.captions.filter((c) => c === "Flip the sign before the sun").length, 2 + long.added, "what is repeated is the hook");
  assert.equal(long.captions[0], rap[0]);
  // a small miss is left to the tempo and the nudge
  assert.equal(m.refitSheet({ captions: rnb, singers, fit: 11 }), null);
  assert.equal(m.refitSheet({ captions: rnb, singers, fit: 14 }), null);
  assert.equal(m.linesThatFit({ sungEnd: null, lines: 12, targetSecs: 60 }), null, "no words heard: nothing is refitted");
  assert.deepEqual(m.chorusScenes(rnb), [4, 10]);
  // never fewer than four lines, and a two-line scene counts as two
  const tiny = m.refitSheet({ captions: rnb, singers, fit: 1 })!;
  assert.ok(tiny.kept!.length >= 4);
  assert.deepEqual(m.keepLines({ captions: ["a b / c d", "", "e f", "g h / i j"], keep: 4 }), [0, 3]);
  const pipe = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(pipe.includes("const pace = by != null ? linesThatFit({ sungEnd: opened.sungEnd, lines: sungLines, targetSecs: N * D }) : null;"));
  assert.ok(pipe.includes("} else if (by != null) {"), "a miss the sheet cannot explain is still sung again at a corrected tempo");
  assert.ok(pipe.includes("if (refit.kept) { sungOnly = new Set(refit.kept.map((i) => scenes[i])); await ckpt({ ckSongKept: refit.kept.join(\",\") }); }"), "what was dropped is remembered across a restart");
  assert.ok(pipe.includes("lyricLinesOf(sungOnly ? scenes.filter((s) => sungOnly!.has(s)) : scenes)"), "the lyrics on screen are the lines that were sung");
});

test("part five: a long break with nobody singing is taken in — whole bars, on the song's own beat", async () => {
  const m = await import("../app/lib/mv-song.ts");
  // 2026-12-31, the bench's rock song at 95 a minute: two lines, nineteen seconds of music, then the rest
  const beat = 0.63, beats = Array.from({ length: 96 }, (_, k) => Math.round(k * beat * 1000) / 1000);
  const line = (t0: number, t1: number, n = 6) => Array.from({ length: n }, (_, k) => ({ start: t0 + ((t1 - t0) * k) / n, end: t0 + ((t1 - t0) * (k + 0.8)) / n }));
  const words = [...line(0.25, 4.4), ...line(4.9, 8.95), ...line(27.75, 32), ...line(32.6, 36.4), ...line(37, 41), ...line(41.6, 45.5), ...line(46, 50.2), ...line(50.8, 55.4), ...line(57.9, 59.7, 5)];
  const cuts = m.breakCuts({ words, beats });
  assert.equal(cuts.length, 1);
  const [c] = cuts;
  const lastSung = Math.max(...line(4.9, 8.95).map((w) => w.end));
  assert.ok(c.from >= lastSung + 0.4, "the last note rings before the cut");
  const out = c.to - c.from;
  assert.ok(Math.abs(out / beat - Math.round(out / beat)) < 0.02 && Math.round(out / beat) % 8 === 0, `whole stretches of eight beats: ${out / beat}`);
  assert.equal(Math.round(out / beat), 24, "nineteen seconds lose twenty-four beats");
  assert.ok(27.75 - c.to >= 4 * beat - 0.05, "a bar of pick-up is left before the next line");
  assert.ok(beats.some((b) => Math.abs(b - 0.015 - c.from) < 0.002) && beats.some((b) => Math.abs(b - 0.015 - c.to) < 0.002), "both ends sit just before a beat");
  // every later time moves up by what was taken out; nothing before the cut moves
  assert.equal(m.afterCuts(5, cuts), 5);
  assert.ok(Math.abs(m.afterCuts(59.7, cuts) - (59.7 - out)) < 1e-6);
  assert.ok(Math.abs(m.afterCuts(c.from + 1, cuts) - c.from) < 1e-6, "a time inside the cut lands on the join");
  // the ordinary breath between lines is left alone; so are the opening and what comes after the last line
  assert.deepEqual(m.breakCuts({ words: [...line(12, 16), ...line(17, 21), ...line(23.5, 27), ...line(28, 32)], beats }), []);
  assert.deepEqual(m.breakCuts({ words: [...line(14, 18), ...line(18.6, 22), ...line(22.5, 26)], beats }), [], "a long opening is introCut's, not a break");
  const stray = [...line(1, 5), ...line(5.5, 9), ...line(9.5, 13), { start: 40, end: 40.6 }];
  assert.deepEqual(m.breakCuts({ words: stray, beats }), [], "a stray word over the outro does not make the music before it a break");
  assert.deepEqual(m.breakCuts({ words, beats: [] }), [], "no steady beat heard: nothing is cut");
  // a break too short to lose two whole bars and keep even HALF a bar of pick-up stays…
  assert.deepEqual(m.breakCuts({ words: [...line(1, 5), ...line(5.5, 9), ...line(15.6, 20), ...line(20.5, 24)], beats }), []);
  // …and one with room for the half bar loses its two bars (2026-12-31: at a slow tempo nothing under ~8.5 s was ever cut)
  assert.equal(m.breakCuts({ words: [...line(1, 5), ...line(5.5, 9), ...line(16, 20), ...line(20.5, 24)], beats }).length, 1);
  // never more than three, the longest first
  const many = [...line(0.5, 3, 4), ...line(14, 16, 4), ...line(27, 29, 4), ...line(40, 42, 4), ...line(53, 55, 4)];
  assert.equal(m.breakCuts({ words: many, beats }).length, 3);
  const f = m.breakCutFilter(cuts);
  assert.ok(f.startsWith(`[0:a]atrim=start=0.000:end=${c.from.toFixed(3)},asetpts=N/SR/TB[p0];[0:a]atrim=start=${c.to.toFixed(3)},asetpts=N/SR/TB[p1];[p0][p1]acrossfade=d=0.02`) && f.endsWith("[o]"), f);
  const pipe = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(pipe, /let opened = await trimSongIntro\(songPath, base, sheet\);\s+\/\/ [^\n]+\n\s+await tightenBreaks\(opened\);/);
  assert.equal(pipe.split("await tightenBreaks(again);").length - 1, 2, "a second take is tightened before the two are compared");
  assert.ok(pipe.includes("takeWords.set(out, heard.filter((w) => w.end - cut > 0.2).map((w) => ({ start: Math.max(0, w.start - cut), end: w.end - cut })));"), "the words are kept in the trimmed song's own time");
  assert.ok(pipe.indexOf("if (!songPath && opts.songUrl)") < pipe.indexOf("await tightenBreaks(opened);"), "a merchant's own track is never cut");
});

test("part six: a second take that over-corrects gets a third, at the pace between the two", async () => {
  const m = await import("../app/lib/mv-song.ts");
  // 2026-12-31, live: a rock song — 16 lines, last word at 83.5 s (5.0 s a line); refitted to 10 lines it ended at 32.2 s
  const p1 = m.paceOf(83.5, 16)!, p2 = m.paceOf(32.2, 10)!;
  assert.ok(Math.abs(p1 - 5.0) < 0.01 && Math.abs(p2 - 2.87) < 0.01);
  const fit = m.linesAtMidPace(p1, p2, 60);
  assert.ok(fit >= 13 && fit <= 15, `between ten lines (too few) and sixteen (too many): ${fit}`);
  assert.equal(m.paceOf(null, 12), null);
  assert.equal(m.paceOf(4, 12), null, "a take with next to nothing sung is not a measurement");
  assert.equal(m.sheetLineCount(["a b / c d", "", "e f"]), 3);
  const pipe = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(pipe.includes("if (per2 != null && resingAt(offNow) != null) {"), "only when the second take is still a bad miss");
  assert.ok(pipe.includes("if (lines3 !== lines2) {"), "never the same sheet a third time");
  assert.ok(pipe.includes("const keep3 = takeScore(off3) < takeScore(offNow);"), "the best of the three is kept");
  assert.ok(pipe.includes(`await ckpt({ ckSongKept: refit3?.kept ? refit3.kept.join(",") : "" });`), "what is sung is remembered — or forgotten, when the third take sings every line");
  assert.equal(pipe.split("await tightenBreaks(third);").length - 1, 1);
});

test("where the singing is: read off the vocal track's loudness, not guessed from the recognizer", async () => {
  const m = await import("../app/lib/mv-song.ts");
  // 2026-12-31, the R&B song's separated vocal, as measured: two stray sounds, then singing to the very end
  const map = (spans: Array<[number, number]>, len: number) => Array.from({ length: Math.round(len / 0.25) }, (_, i) => (spans.some(([a, b]) => i * 0.25 >= a && i * 0.25 < b) ? 0.2 + (i % 3) * 0.02 : 0.004));
  const rnb = m.sungPhrases(map([[0, 1.3], [4.3, 5.5], [8.8, 20], [21, 40.5], [41.5, 57.3], [58.3, 59.8]], 60));
  assert.equal(rnb.length, 6);
  const real = m.realSinging(rnb);
  assert.ok(Math.abs(real[0].start - 8.75) < 0.3, `the verse starts the song, not an "ooh" before it: ${real[0].start}`);
  assert.ok(real[real.length - 1].end > 59.4, "the singing runs to the end of the video — the recognizer had said 51 s");
  assert.ok(m.fitRatio(m.sungEndOf(real), 60)! > 1, "…which is a song that needs fitting, not one that is fine");
  // the rap: thirteen seconds of music before the first word — the recognizer heard words in it and nothing was trimmed
  const rap = m.realSinging(m.sungPhrases(map([[13.3, 57.5], [58.5, 59.8]], 60)));
  assert.ok(Math.abs(rap[0].start - 13.25) < 0.3);
  assert.ok(m.introCut(rap[0].start) > 9, "the opening is cut down");
  // the rock song: a hole of music between two stretches of singing is a break (and two phrases are enough to see it)
  const rock = m.realSinging(m.sungPhrases(map([[3.3, 9.0], [27.8, 55.4], [57.9, 59.7]], 60)));
  const beats = Array.from({ length: 96 }, (_, k) => k * 0.63);
  assert.equal(m.breakCuts({ words: rock, beats }).length, 1);
  // a breath between lines does not split a phrase; silence is no singing; a stray sound after the last line is dropped
  assert.equal(m.sungPhrases(map([[5, 9], [9.5, 14]], 20)).length, 1);
  assert.deepEqual(m.sungPhrases(new Array(240).fill(0.00001)), []);
  assert.deepEqual(m.sungPhrases([0.2, 0.2]), []);
  const tail = m.realSinging(m.sungPhrases(map([[4, 30], [44, 44.9]], 50)));
  assert.equal(tail.length, 1);
  const pipe = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(pipe.includes(`const vt = await (await import("./vocal-track.server")).vocalTrack(songUrl);`) && pipe.includes("heard = vt.phrases;"));
  assert.ok(pipe.includes(`if (!heard.length) heard = wordsFromWhisperx(await repPoll(await createWhisperx(songUrl, null), 4 * 60_000, "song-intro"));`), "the recognizer is the fallback, never the first word on it");
  const vt = fs.readFileSync(new URL("../app/lib/vocal-track.server.ts", import.meta.url), "utf8");
  assert.ok(vt.includes(`input: { audio: songUrl, isolate_stem: "vocals", format: "mp3", shifts: 0 }`) && vt.includes("return { phrases: realSinging(sungPhrases(rms)), file: stem, breaths: breathStarts(rms) };"));
});

test("the vocal track arrives INLINE (a data URI), not as an address — both are read", async () => {
  // 2026-12-31, live: every separation was thrown away ("no vocal track in the answer") because the first build
  // accepted only an https address; the model answers { vocals: "data:audio/mpeg;base64,…" }.
  const vt = fs.readFileSync(new URL("../app/lib/vocal-track.server.ts", import.meta.url), "utf8");
  const re = new RegExp(vt.match(/export const VOCAL_ANSWER = \/(.+)\/i;/)![1], "i");
  assert.ok(re.test("data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0U"));
  assert.ok(re.test("https://replicate.delivery/x/vocals.mp3"));
  assert.ok(!re.test("http://insecure.example/x.mp3") && !re.test("") && !re.test("data:text/html;base64,AAAA"));
  assert.ok(vt.includes(`if (/^data:/i.test(answer)) fs.writeFileSync(file, Buffer.from(answer.slice(answer.indexOf(",") + 1), "base64"));`));
  assert.ok(vt.includes("await saveVocal(await separate(songUrl), stem);") && !vt.includes("await download(await separate(songUrl), stem);"));
  assert.ok(vt.includes(`throw new Error("the vocal track came back empty")`));
});

test("a voice is not a line: ad-libs before the first line and riffs after the last are not the song's words", async () => {
  const m = await import("../app/lib/mv-song.ts");
  const f = await import("../app/lib/mv-feature.ts");
  // 2026-12-31, "Count the Float" as the bench made it — the words heard on its vocal track, with their times
  const W = (s: string) => s.split(" ").map((x) => { const [word, t] = x.split("@"); return { word, start: Number(t), end: Number(t) + 0.3 }; });
  const rap = W("Um,@0.7 um,@3.7 yeah,@5.9 um,@6.6 yeah,@9.0 um.@9.8 Far@12.0 up@12.3 40.@12.4 Wallows@13.2 treat@13.6 my@13.8 breath@14.0 on@14.3 the@14.4 glass.@14.6 It's@15.0 got@15.1 the@15.3 pencil.@15.5 I'm@16.1 stacking@16.3 crates@16.7 on@17.0 the@17.2 map.@17.5 Two@56.5 keys@56.8 on@57.1 one@57.3 ring@57.6 and@57.9 a@58.0 black@58.2 lined@58.5 up@58.8 outside@59.0");
  const sheet = "[Verse]\nFive-forty, Marlow Street, my breath on the glass\nSis got the pencil, I'm stacking crates on the mat\n[Chorus]\nCount the float at first light\nTwo keys on one ring, and the block lined up outside";
  const edge = m.edgeLines(sheet)!;
  assert.equal(edge.first, "Five-forty, Marlow Street, my breath on the glass Sis got the pencil, I'm stacking crates on the mat");
  assert.equal(edge.last, "Two keys on one ring, and the block lined up outside");
  assert.equal(m.denseStart(rap), 9.0, "four ad-libs in four seconds are not a line; the run that leads into the line is");
  const phrases = [{ start: 0, end: 59.75 }];
  const first = f.lineSpan(rap, edge.first, 0)!, last = f.lineSpan(rap, edge.last, 59.75)!;
  assert.ok(first.score >= m.LYRIC_OPEN_MATCH && last.score >= m.LYRIC_CLOSE_MATCH, `${first.score} ${last.score}`);
  const b = m.lyricBounds({ phrases, words: rap, firstLine: first, lastLine: last });
  assert.ok(b.first! >= 8.5 && b.first! <= 12.1, `the song starts where its lines do: ${b.first}`);
  assert.ok(m.introCut(b.first) > 4.5, "…so the opening is cut down — it had been left at twelve seconds of um and yeah");
  assert.equal(b.end, 59.75, "the last line runs to the end of the voice: nothing to take off");
  // BOTH signals or nothing: dense words from the start = no ad-libs, whatever the match says
  const tight = m.lyricBounds({ phrases, words: rap.slice(6).map((w) => ({ ...w, start: w.start - 11.5, end: w.end - 11.5 })), firstLine: { start: 0.5, end: 6, score: 0.9 }, lastLine: null });
  assert.equal(tight.first, 0);
  // …sparse words but the sheet's opening is NOT heard where they turn dense = not believed (a misheard real line stays)
  assert.equal(m.lyricBounds({ phrases, words: rap, firstLine: { start: 30, end: 36, score: 0.9 }, lastLine: null }).first, 0);
  assert.equal(m.lyricBounds({ phrases, words: rap, firstLine: { start: 9.8, end: 17, score: 0.3 }, lastLine: null }).first, 0);
  assert.equal(m.lyricBounds({ phrases, words: rap, firstLine: null, lastLine: null }).first, 0);
  // the far end: the last line ends at 44 s and a voice riffs on to 62 — the words end at the line
  const riff = [{ start: 3, end: 62 }];
  const words2 = [...Array.from({ length: 80 }, (_, i) => ({ start: 3 + i * 0.5, end: 3.3 + i * 0.5 })), { start: 50, end: 51 }, { start: 57, end: 58 }];
  assert.equal(m.lyricBounds({ phrases: riff, words: words2, firstLine: null, lastLine: { start: 40, end: 44, score: 0.8 } }).end, 45);
  // …but dense words after the "last line" = it was the hook the first time round, not the end
  const words3 = Array.from({ length: 118 }, (_, i) => ({ start: 3 + i * 0.5, end: 3.3 + i * 0.5 }));
  assert.equal(m.lyricBounds({ phrases: riff, words: words3, firstLine: null, lastLine: { start: 40, end: 44, score: 0.8 } }).end, 62);
  assert.equal(m.lyricBounds({ phrases: riff, words: words2, firstLine: null, lastLine: { start: 12, end: 16, score: 0.9 } }).end, 62, "a 'last line' in the first half is the wrong match");
  assert.deepEqual(m.lyricBounds({ phrases: [] }), { first: null, end: null, adlib: 0, tail: 0 });
  assert.equal(m.edgeLines("[Verse]\none line only"), null);
  assert.equal(m.edgeLines("a b c d\ne f g h\nSwore I'd quit by the dead van\nI lied")!.last, "Swore I'd quit by the dead van I lied");
  assert.equal(m.denseStart([]), null);
  const pipe = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(pipe.includes("bounds = lyricBounds({ phrases: heard, words, firstLine: lineSpan(words, edge.first, voiceStart), lastLine: lineSpan(words, edge.last, voiceEnd) });"));
  assert.ok(pipe.includes("const first = bounds?.first ?? (heard.length ? Math.min(...heard.map((w) => w.start)) : null);") && pipe.includes("sungEnd = bounds?.end ?? sungEndOf(heard);"));
  assert.equal(pipe.split("await trimSongIntro(").length - 1, 4);
  assert.ok(pipe.includes("trimSongIntro(songPath, base, sheet)") && pipe.includes("base, sheet2)") && pipe.includes("base, sheet3)"), "every take is measured against the sheet IT was sung from");
  assert.ok(pipe.includes("} finally { try { fs.unlinkSync(vt.file); } catch { /* nothing to clean */ } }"), "the vocal track does not pile up on the disk");
});

test("a short shout, then a long wait: the song's words start after it", async () => {
  // Daniel's rap on the bench, 2026-12-31: a voice at 0.0–1.8 s, then music until line one at 9.0 s — the opening was not cut
  const m = await import("../app/lib/mv-song.ts");
  assert.deepEqual(m.realSinging([{ start: 0, end: 1.8 }, { start: 9, end: 20 }, { start: 21, end: 58.8 }])[0], { start: 9, end: 20 });
  // a first LINE (2.5 s or more) is kept however long the wait after it; so is a short one the song carries straight on from
  assert.equal(m.realSinging([{ start: 3.5, end: 6.2 }, { start: 11, end: 20 }])[0].start, 3.5);
  assert.equal(m.realSinging([{ start: 3.5, end: 5.4 }, { start: 8.5, end: 20 }])[0].start, 3.5);
});

test("an eight-second break at a slow tempo is still taken in: half a bar of pick-up when a whole one leaves nothing to cut", async () => {
  // a rap on the bench, 2026-12-31: a first line to 3.8 s, then music until 11.8 s — at 95 beats a minute two bars out
  // plus a bar kept did not fit, so nothing was cut
  const m = await import("../app/lib/mv-song.ts");
  const beat = 60 / 95.7;
  const beats = Array.from({ length: 96 }, (_x, i) => 0.42 + i * beat);
  const words = [{ start: 0, end: 3.8 }, { start: 11.8, end: 26.3 }, { start: 27.5, end: 57.8 }];
  const cuts = m.breakCuts({ words, beats });
  assert.equal(cuts.length, 1);
  assert.ok(Math.abs((cuts[0].to - cuts[0].from) - 8 * beat) < 0.01, "two whole bars go");
  assert.ok(cuts[0].from >= 3.8 + m.BREAK_RING_SECONDS - 0.02 && cuts[0].to <= 11.8 - 2 * beat + 0.02, "the last note rings; half a bar leads into the line");
  const gap = m.afterCuts(11.8, cuts) - m.afterCuts(3.8, cuts);
  assert.ok(gap > 2.5 && gap < 3.5, `the wait is ${gap.toFixed(1)} s, not 8`);
  // a break with room for the whole bar keeps the whole bar (as before)
  const roomy = m.breakCuts({ words: [{ start: 0, end: 3.8 }, { start: 14.2, end: 30 }, { start: 31, end: 57 }], beats });
  assert.ok(roomy.length === 1 && roomy[0].to <= 14.2 - 4 * beat + 0.02);
  assert.equal(m.BREAK_PICKUP_MIN_BEATS, 2);
});

test("a country song is asked for in the words the owner passed, and the writer's own singer is left out", async () => {
  // his ears, 2026-12-31: the writer's words (A) and "one singer" added to them (B) not passed; these words were ("C fine - D and E pretty good")
  const m = await import("../app/lib/mv-songcraft.ts");
  const APPROVED = "full chest voice, sung out strong, natural vibrato at the ends of lines, a little gravel, close to the mic, no whispering, no autotune. One singer, no choir.";
  const A = "84 bpm warm modern country: brushed snare and kick on a steady two-step, fingerpicked acoustic, weeping slide guitar answering each line, light pedal steel swells. Lead vocal sung out in full, warm baritone, wry and nervous turning brave, building to a big singalong chorus.";
  const B = "78 bpm waltz; rustic guitar strum, weeping slide guitar and a distant fairground fiddle carry it; warm baritone lead sung out in full voice, tender but steady, singalong chorus lift.";
  const ask = (mood: string, sex: "m" | "f" | null = "m") => m.soundLine({ voiceSex: "male vocals, a man singing lead. ", genreLabel: "Country", fixed: "x", mood, singer: m.singerLine("country", sex), max: m.SOUND_MAX_FULL });
  for (const mood of [A, B]) {
    const line = ask(mood);
    assert.ok(line.startsWith("Country. ") && line.endsWith(APPROVED), line);
    assert.ok(line.includes("male country baritone") && !/singalong|half-whisper|warm baritone|nervous|tender/i.test(line), line);
  }
  // the song keeps its own band and tempo
  for (const own of ["84 bpm", "steady two-step", "weeping slide guitar answering each line", "pedal steel swells"]) assert.ok(ask(A).includes(own), own);
  for (const own of ["78 bpm waltz", "fairground fiddle"]) assert.ok(ask(B).includes(own), own);
  assert.ok(ask(A, "f").includes("female country singer") && !/baritone/.test(ask(A, "f")));
  assert.ok(ask("", "m").endsWith(APPROVED), "no brief at all still gets the singer");
  // the short engine: inside its own limit, the singer whole
  const NO_INTRO = " Vocals start right away — no instrumental intro.";
  for (const sex of ["m", "f", null] as const) {
    const short = m.soundLine({ genreLabel: "Country", fixed: "x", mood: A, singer: m.singerLine("country", sex, true), noIntro: NO_INTRO });
    assert.ok(short.length <= 300 && short.endsWith("One singer, no choir." + NO_INTRO), `${short.length}: ${short}`);
    assert.ok(/84 bpm warm modern country/.test(short), "and the band still has room: " + short);
  }
  // the other genres are asked as they were
  for (const g of ["rap", "pop", "rock", "rnb"]) assert.equal(m.singerLine(g, "m"), "", g);
  assert.ok(m.soundLine({ genreLabel: "R&B", fixed: "x", mood: "70 bpm, half-whispered verses", max: 900 }).includes("half-whispered verses"));
  assert.ok(m.songCraft({ genreLabel: "Country" }).includes("never whispered, half-whispered or hushed unless the style or the maker's words ask for it"));
});

test("a long country song is sung on the engine he picked, with the usual one behind it", async () => {
  const m = await import("../app/lib/mv-songcraft.ts");
  assert.equal(m.fullSongEngine("country"), "minimax/music-2.6");
  const gen = read("app/lib/music-generation.server.ts"), pipe = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(/if \(full\.model !== v25\.model\) refused = 1; full = v25; \}/.test(gen), "one failure and the usual engine sings it, with both its takes");
  assert.equal((pipe.match(/\{ fullLength, fullModel[,} ]/g) || []).length, 4, "every re-sing of the song stays on the same engine");
  assert.ok(!/singToDisk\([^\n]*\{ fullLength \}/.test(pipe));
});

test("the song keeps its sound: no step re-saves it below the quality it came in", () => {
  // 2026-12-31: takes he called good came straight from the engine at 256 kbps; the app's finished song was 167 after three saves
  const pipe = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(!/"libmp3lame", "-q:a"/.test(pipe), "no variable-rate save of the song");
  assert.ok((pipe.match(/"libmp3lame", "-b:a", "320k"/g) || []).length >= 10);
  assert.ok(!/"-b:a", "1[0-9]{2}k"/.test(pipe), "nor in the finished video");
});

test("rap and rock hit hard unless something softer was asked for", async () => {
  // his ears, 2027-01-01: "Rap isn't hard enough - sounds like RMB. Rock sounds like country" → six hard takes → "3 on all"
  const m = await import("../app/lib/mv-songcraft.ts");
  for (const [g, key, asked, want] of [
    ["rap", "", "my corner store opened", true], ["rap", "trap", "", true], ["rap", "drill", "something slow", true], ["rap", "melodic", "", false], ["rap", "boombap", "", false], ["rap", "oldschool", "", false],
    ["rap", "", "a slow sad rap for my grandma", false], ["rock", "", "the power went out at the show", true], ["rock", "metal", "", true], ["rock", "punk", "", true], ["rock", "indie", "", false], ["rock", "classic", "", false],
    ["rock", "", "an acoustic love song", false], ["pop", "", "", false], ["rnb", "", "", false], ["country", "", "", false],
  ] as const) assert.equal(m.hitsHard(g, key, asked), want, `${g}/${key}/${asked}`);

  // the two briefs that came back soft
  const RAP = "120 bpm hard-hitting hip-hop: punchy sliding 808s, crisp rolling trap hi-hats, snapping claps, a warm soul-chop piano loop and dark string stabs. Lead vocal rapped, confident and grinning, clear punchy delivery with swagger. Feeling: vindicated, proud, a victory lap at night.";
  const ROCK = "120 bpm driving alt-punk. Tight live drums with a stubborn four-on-the-floor kick, two fuzzed-out rhythm guitars and a gritty overdriven bass. Raw, hoarse sung lead with a grin in it, half-shouted hooks built for a crowd to roar back. Sweaty, joyful, defiant, communal.";
  for (const [g, label, mood, must] of [["rap", "Rap / Hip-Hop", RAP, /never sung.*no R&B/], ["rock", "Rock / Punk / Alt", ROCK, /No acoustic guitar.*no twang.*no country/]] as const) {
    const brief = m.hardBrief({ genre: g, mood });
    // (rap at 120 is neither a hard half-time nor a boom-bap: it is moved to the nearer one; rock takes any tempo)
    const bpm = Number(/(\d{2,3}) bpm/.exec(brief)?.[1]);
    assert.ok(g === "rock" ? bpm === 120 : bpm >= 130 && bpm <= 146, brief);
    assert.ok(brief.startsWith(m.HARD_MARK) && !/warm|soul-chop|grin|joyful|vocal/i.test(brief), brief);
    assert.equal(m.hardBrief({ genre: g, mood: brief }), brief, "marking it twice changes nothing");
    assert.equal(m.hardLine(g, "m", mood), "", "a brief that is not marked is sung as it was written");
    for (const sex of ["m", "f", null] as const) {
      const full = m.soundLine({ genreLabel: label, fixed: "x", mood: brief, singer: m.hardLine(g, sex, brief), max: m.SOUND_MAX_FULL });
      assert.ok(must.test(full) && full.includes(`${bpm} bpm`) && full.length <= m.SOUND_MAX_FULL, full);
      assert.equal(/female/.test(full), sex === "f", full);
      const short = m.soundLine({ genreLabel: label, fixed: "x", mood: brief, singer: m.hardLine(g, sex, brief, true), noIntro: " Vocals start right away — no instrumental intro." });
      assert.ok(short.length <= 300 && short.endsWith("no instrumental intro.") && short.includes(`${bpm} bpm`), `${short.length}: ${short}`);
    }
  }
  // the song keeps its own drums
  assert.ok(/rolling trap hi-hats/.test(m.soundLine({ genreLabel: "Rap", fixed: "x", mood: m.hardBrief({ genre: "rap", mood: RAP }), singer: m.hardLine("rap", "m", m.hardBrief({ genre: "rap", mood: RAP })), max: 900 })));
  // NO GIMMICKS ("the beat is odd lol") — unless the maker asked for one; no two songs share a set beat ("no beat bank")
  const ODD = "108 bpm, slamming 808s, rimshot cracks like jabs, a grinding detuned synth, one low cello figure.";
  const cleaned = m.hardBrief({ genre: "rap", mood: ODD });
  assert.ok(!/jabs|detuned/.test(cleaned) && /cello/.test(cleaned) && /808s/.test(cleaned) && !/108/.test(cleaned), cleaned);
  assert.ok(/detuned/.test(m.hardBrief({ genre: "rap", mood: ODD, asked: "a detuned synth please" })));
  assert.ok(/warm soulful organ/.test(m.hardBrief({ genre: "rap", mood: "90 bpm, a warm soulful organ loop.", asked: "warm organ" })));
  const two = ["144 bpm half-time, a low cello figure.", "92 bpm, a dusty trumpet stab."].map((mood) => m.hardBrief({ genre: "rap", mood })).map((mood) => m.soundLine({ genreLabel: "Rap / Hip-Hop", fixed: "x", mood, singer: m.hardLine("rap", "m", mood), max: m.SOUND_MAX_FULL }));
  assert.ok(/cello/.test(two[0]) && /trumpet/.test(two[1]) && !("HARD_BEATS" in m), "each song's own beat reaches the singer");
  assert.equal(two[0].split("cello").length, 2, "and is said to it once");
  assert.ok(/THEIR BEATS.*cello/s.test(m.songCraft({ genreLabel: "Rap / Hip-Hop", recent: [{ title: "A", hook: "b", beat: "144 bpm, a low cello figure" }] })), "the writer is shown the last songs' beats");
  // the writer is told, and only then
  assert.ok(m.songCraft({ genreLabel: "Rap / Hip-Hop", hard: true }).includes("THIS ONE HITS HARD") && !m.songCraft({ genreLabel: "Rap / Hip-Hop" }).includes("HITS HARD"));
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.indexOf("if (songHard) parsed.musicMood = hardBrief(") < eng.indexOf("const lf = lineFit(caps, parsed.musicMood") && eng.includes("if (songHard) parsed.musicMood"), "marked before its tempo is fitted");
});

test("the engine he picked for them is asked its own way and never left alone", async () => {
  const m = await import("../app/lib/mv-songcraft.ts");
  for (const g of ["rap", "rock"]) assert.equal(m.fullSongEngine(g), "google/lyria-3-pro");
  // "rnb google is the best"; pop "they are all good"; country stays where he passed it — and under a minute, the 30-second engine
  for (const g of ["rap", "rock", "pop", "rnb"]) { assert.equal(m.fullSongEngine(g), "google/lyria-3-pro"); assert.equal(m.shortSongEngine(g), "google/lyria-3"); }
  assert.equal(m.fullSongEngine("country"), "minimax/music-2.6"); assert.equal(m.shortSongEngine("country"), undefined);
  const gen = read("app/lib/music-generation.server.ts");
  assert.ok(gen.includes("lyriaPrompt(raw.slice(0, 3400), style, opts.seconds)") && gen.includes("A song about ${s} seconds long.") && gen.includes("are all done by ${s} seconds") && gen.includes("no stutter edits, no chopped or glitched vocals"));
  // the short one is never alone either: the old engine stands behind it, asked in the 300 characters it takes
  assert.ok(/for \(const a of \[\.\.\.quick, v15, v15,/.test(gen) && gen.includes("prompt: old }"));
  const other = new RegExp(/const otherAlphabet = (\/.+?\/u)\.test\(raw\)/.exec(gen)![1].slice(1, -2), "u");
  for (const s of ["Same key, new locks — still here!", "Mañana, señor ¿qué?", "Über die Straße"]) assert.ok(!other.test(s), s);
  // (the alphabets its songs were heard in, 2027-01-01, go to it too: mv-world.test.ts)
  for (const s of ["夜の街", "ایک رات"]) assert.ok(!other.test(s), s);
  for (const s of ["Ночь", "Νύχτα"]) assert.ok(other.test(s), s);
});

test("a sound in the idea is the beat's, never what the song is about", async () => {
  // "A hard ass Chinese restaurant vibe but with rap lyrics and bass" came back rapping about woks (2027-01-01)
  const m = await import("../app/lib/mv-songcraft.ts");
  for (const g of ["Rap / Hip-Hop", "Country"]) {
    const b = m.songCraft({ genreLabel: g, seconds: 20 });
    assert.ok(b.startsWith("WHAT IS THE SOUND AND WHAT IS THE STORY")); assert.match(b, /the LYRICS NEVER MENTION THEM/); assert.ok(b.includes(`that a ${g} listener would feel`)); assert.doesNotMatch(b, /\$\{/);
  }
  // one riff under an ordinary beat was "still dont get the china vibe": its instruments are the whole melody, and that reaches the engine whole
  const b = m.songCraft({ genreLabel: "Rap / Hip-Hop", seconds: 20, hard: true });
  assert.match(b, /its music IS the whole melody: TWO OR THREE of its own instruments/); assert.match(b, /35 to 50 when a country's/);
  const asked = "Chinese trap. The whole melody is traditional Chinese music: fast guzheng runs, a crying erhu with long slides, a deep gong; they lead every bar, louder than the drums. 140 bpm half-time, heavy 808s, hard clap.";
  const sent = m.soundLine({ genreLabel: "Rap / Hip-Hop", fixed: "x", mood: m.hardBrief({ genre: "rap", mood: asked }), singer: m.hardLine("rap", "m", m.hardBrief({ genre: "rap", mood: asked })), max: m.SOUND_MAX_FULL });
  for (const w of ["Chinese trap", "The whole melody is traditional Chinese music", "guzheng runs", "a crying erhu with long slides", "a deep gong", "they lead every bar", "louder than the drums", "140 bpm"]) assert.ok(sent.includes(w), `${w} — ${sent}`);
  // an instrument from anywhere survives the clean-up that takes the singer out of a brief
  assert.match(m.hardBrief({ genre: "rap", mood: "142 bpm half-time, heavy 808s, a dark guzheng plucks a pentatonic riff, rapped in a low voice." }), /guzheng plucks/);
  assert.match(m.bandOnly("erhu lead line over 808s, deep vocal, sitar drone"), /erhu.*sitar/);
});
