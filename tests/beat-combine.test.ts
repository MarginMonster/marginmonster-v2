/* VOCALS OVER THE BEAT THEY MADE (beat-combine.ts, beat-combine.server.ts) — the owner, 2027-01-02: "I'm seeing make my song when it
 * should really be combine vocals and beat!" · of the first one, a rap over his own beat: "That rap over the beat sounds great". */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aloneSinger, aloneVoice, beatLineSeconds, beatLineSyllables, beatLines, beatPlan, chromaOf, firstSound, fitPlan, leadTrim, phrasesOf, sungLineSeconds, tightenRests, keyOf, keyShift, lastBreak, layPlan, loopPlan, tempoOf, voiceAsk } from "../app/lib/beat-combine.ts";

const SR = 11025;
/** a kick every beat (and a bass note under it), `seconds` long, the first one at `phase` */
const clicks = (bpm: number, phase: number, seconds = 20, hz = 55) => { const x = new Float32Array(SR * seconds), period = 60 / bpm; for (let t = phase; t < seconds - 0.2; t += period) { const at = Math.round(t * SR); for (let i = 0; i < 1400; i++) x[at + i] += Math.sin(2 * Math.PI * hz * i / SR) * Math.exp(-i / 350) * 0.8; } return x; };
/** a voice alone: bursts of mid tone with silence between the lines */
const voice = (seconds = 20) => { const x = new Float32Array(SR * seconds); for (let s = 0; s < seconds; s += 2) for (let i = 0; i < SR * 1.3; i++) x[s * SR + i] = Math.sin(2 * Math.PI * 330 * i / SR) * 0.4 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 5 * i / SR)); return x; };

test("a recording's tempo and where its beats fall, to the hundredth", () => {
  for (const [bpm, phase] of [[75, 0.16], [100, 0.25], [142, 0.1], [93.3, 0.3]] as const) {
    const t = tempoOf(clicks(bpm, phase), SR);
    // (a tempo, its half and its double are one pulse: any of them puts a voice on the beat)
    assert.ok([0.5, 1, 2].some((k) => Math.abs(t.bpm - bpm * k) < 0.15 * k), `${bpm} read as ${t.bpm}`);
    const period = Math.min(60 / bpm, 60 / t.bpm), off = Math.abs(((t.phase - phase) % period + period) % period); assert.ok(Math.min(off, period - off) < 0.03, `beats of ${bpm} found ${t.phase} for ${phase}`);
  }
  // (a voice made to a beat's tempo is read around that tempo only)
  assert.ok(Math.abs(tempoOf(clicks(75.2, 0.4), SR, 75).bpm - 75.2) < 0.1);
});

test("IS IT A VOICE ALONE: silence between its lines and nothing low — a song has neither", () => {
  assert.equal(aloneVoice(voice(), SR).alone, true);
  const song = voice(); const bed = clicks(100, 0.1, 20); for (let i = 0; i < song.length; i++) song[i] += bed[i] + Math.sin(2 * Math.PI * 60 * i / SR) * 0.3;
  assert.equal(aloneVoice(song, SR).alone, false);
});

test("the key a beat is in, as a singer is told it — and no key when it cannot be told", () => {
  // A minor: its three notes, held
  const x = new Float32Array(SR * 8); for (const hz of [220, 261.63, 329.63, 440]) for (let i = 0; i < x.length; i++) x[i] += Math.sin(2 * Math.PI * hz * i / SR) * 0.2;
  assert.equal(keyOf(x, SR).key, "A minor");
  const noise = new Float32Array(SR * 8); let r = 7; for (let i = 0; i < noise.length; i++) { r = (r * 16807) % 2147483647; noise[i] = (r / 2147483647 - 0.5) * 0.5; }
  assert.ok(keyOf(noise, SR).sure < 0.5, "drums alone: the singer is told no key");
});

test("HOW THE VOICE IS LAID ON THE BEAT: on its tempo, its beats on the beat's — never warped far", () => {
  assert.deepEqual(layPlan({ bpm: 75, phase: 0.16 }, { bpm: 75.04, phase: 0.156 }), { ratio: 1, shift: 0.004 });
  const l = layPlan({ bpm: 100, phase: 0.1 }, { bpm: 98, phase: 0.3 });
  assert.ok(Math.abs(l.ratio - 100 / 98) < 0.001 && Math.abs(l.shift) <= 0.3);
  assert.equal(layPlan({ bpm: 150, phase: 0 }, { bpm: 75, phase: 0 }).ratio, 1, "a tempo and its double are one pulse");
  assert.equal(layPlan({ bpm: 100, phase: 0 }, { bpm: 88, phase: 0 }).ratio, 1, "more than 6% off: left as it was sung");
  // (a beat shorter than the song is played round in whole bars from its first beat)
  assert.deepEqual(loopPlan({ bpm: 75, phase: 0.16 }, 30, 20), { loop: false, from: 0, length: 30 });
  const lp = loopPlan({ bpm: 75, phase: 0.16 }, 30, 60); assert.ok(lp.loop && lp.from === 0.16 && Math.abs(lp.length / 3.2 - Math.round(lp.length / 3.2)) < 1e-6 && lp.length <= 29.84);
});

test("WHAT IS ASKED: the voice alone, at the beat's tempo, in its key, the words once through", () => {
  const rap = voiceAsk({ genreLabel: "Rap / Hip-Hop", rap: true, singer: "A male rapper with a deep gritty voice", bpm: 75, key: "", seconds: 20, lyrics: "one\ntwo" });
  assert.match(rap, /^A cappella rap, about 20 seconds\. Only one voice: absolutely no instruments, no drums, no beat/);
  assert.match(rap, /exactly 150 bpm, half-time feel \(75 bpm head-nod\), rapping/);
  assert.ok(rap.endsWith("once through:\n\none\ntwo"));
  const sung = voiceAsk({ genreLabel: "Country", rap: false, singer: "A woman with a warm voice.", bpm: 96, key: "G major", seconds: 30, lyrics: "la" });
  assert.match(sung, /A cappella Country vocal/); assert.match(sung, /exactly 96 bpm, singing in the key of G major/);
  assert.match(voiceAsk({ genreLabel: "R&B", rap: false, singer: "A man", bpm: 68, key: "", seconds: 30, lyrics: "la" }), /exactly 136 bpm, half-time feel \(68 bpm head-nod\), singing, every note/);
  assert.doesNotMatch(sung, /voice\.\./);
});

test("THE WORDS ARE WRITTEN TO THE BEAT: the first live one had eight lines on a 140 bpm beat that holds five in 20 s — it was sped 7% and cut", () => {
  // (measured: two bars a line at 140, one bar at 75 — whole bars of three to six seconds)
  assert.ok(Math.abs(beatLineSeconds(140) - 3.43) < 0.01 && Math.abs(beatLineSeconds(75) - 3.2) < 0.01 && Math.abs(beatLineSeconds(100) - 4.8) < 0.01 && Math.abs(beatLineSeconds(118) - 4.07) < 0.01);
  // …and never more syllables than the singer has breath for: 1.7 a second, measured over whole takes
  assert.deepEqual([beatLineSyllables(140), beatLineSyllables(118), beatLineSyllables(100), beatLineSyllables(75), beatLineSyllables(93)], [6, 7, 8, 6, 9]);
  assert.deepEqual([beatLines(10, 140), beatLines(20, 140), beatLines(30, 140), beatLines(20, 75), beatLines(20, 100), beatLines(20, 118), beatLines(60, 93)], [2, 5, 8, 5, 4, 4, 11]);
  for (const bpm of [60, 75, 88, 93, 100, 118, 128, 140, 150, 170, 178]) for (const s of [10, 20, 30, 60, 120, 180]) {
    const p = beatPlan(s, bpm);
    assert.ok(p.lines >= 2 && p.syllables >= 4 && p.syllables <= beatLineSyllables(bpm));
    assert.ok(p.lines * p.syllables <= 1.7 * s, `${s}s at ${bpm} bpm: ${p.lines} lines of ${p.syllables} syllables is more than a voice alone gets through`);
    if (p.lines > 2) assert.ok(p.lines * beatLineSeconds(bpm) <= s, `${s}s at ${bpm} bpm: ${p.lines} lines do not fit the beat`);
  }
  // (two lines is the least a song has: in a ten-second cut on a slow beat they are shorter ones)
  assert.deepEqual(beatPlan(10, 88), { lines: 2, syllables: 7, most: 2 });
  assert.deepEqual(beatPlan(20, 140), { lines: 5, syllables: 6, most: 5 });
  const eng = fs.readFileSync("app/lib/film-engine.server.ts", "utf8"), page = fs.readFileSync("app/routes/web.film.tsx", "utf8"), pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8"), srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(eng.includes("const beatFit = tmpl.lipSyncSinger && opts.songBeatBpm && opts.songBeatBpm > 40 ? beatPlan(videoSecs, opts.songBeatBpm, beatRap, scenes) : null;") && eng.includes("THE BEAT IS ALREADY MADE"), "the writer is told the beat's count");
  // A SUNG LINE TAKES ITS BARS WHATEVER ITS LENGTH (twelve pop takes over a 128 bpm beat: five-syllable lines and eight-syllable
  // lines both came every three bars, 5.6 s). Three lines sit in 20 s as sung; four with the rests tightened, written short.
  assert.ok(Math.abs(sungLineSeconds(128) - 5.625) < 0.001 && Math.abs(sungLineSeconds(100) - 4.8) < 0.001 && Math.abs(sungLineSeconds(75) - 6.4) < 0.001);
  assert.deepEqual([beatLines(10, 128, false), beatLines(20, 128, false), beatLines(30, 128, false), beatLines(60, 93, false)], [1, 3, 5, 10]);
  assert.deepEqual(beatPlan(20, 128, false), { lines: 3, syllables: 8, most: 4 });
  // FOUR SCENES IN 20 s ARE STILL THREE LINES (the rock walk: four came back 18.9 to 26.2 s long, thirteen takes, and the live song lost its
  // hook). A scene with no line of its own takes half a neighbour's; the singer is handed the halves joined (sheetFor).
  assert.deepEqual(beatPlan(20, 128, false, 4), { lines: 3, syllables: 8, most: 4 });
  assert.deepEqual(beatPlan(20, 160, false, 8), { lines: 3, syllables: 8, most: 4 }, "whatever the tempo, whatever the scenes");
  assert.deepEqual(beatPlan(20, 128, false, 2), { lines: 3, syllables: 8, most: 4 }, "fewer scenes than lines: two lines share a scene");
  assert.deepEqual(beatPlan(10, 128, false), { lines: 1, syllables: 8, most: 2 }, "ten seconds is one hook: two lines came back spread over 17.8 s");
  for (const bpm of [60, 75, 88, 100, 118, 128, 140, 150, 178]) for (const s of [10, 20, 30, 60, 120, 180]) for (const sc of [0, 2, 4, 6, 12, 40]) {
    const p = beatPlan(s, bpm, false, sc), bar = 240 / bpm;
    assert.ok(p.lines >= 1 && p.most === p.lines + 1 && p.lines * 6.1 <= s + 1.5 && (p.lines + 1) * 6.1 > s + 1.5 && bar > 0, `${s}s at ${bpm} bpm sung over ${sc} scenes: ${p.lines} lines`);
    assert.equal(p.syllables, 8);
  }
  // THE VOICE STOPS AFTER THE LAST LINE (eight takes: without it the engine filled its thirty seconds with repeats of the hook, and
  // where the lyrics end could not be told; with it three takes of four stopped)
  assert.ok(voiceAsk({ genreLabel: "Pop / Dance", rap: false, singer: "A woman", bpm: 128, key: "", seconds: 20, lyrics: "la" }).includes("after the last line the voice stops and there is only silence to the end. No repeats, no ad-libs, no humming, no extra words."));
  assert.ok(page.includes('beatTempo(form.get("filmBeatFile"))') && page.includes("{ filmBeatFile: beatToSing }"), "the page sends the beat with the words' request");
  // the song is the length that was picked and the beat is never re-timed: none of the usual fitting touches it
  assert.ok(pipe.includes("if (overBeat) { await ckpt({ ckSong: songPath }); break fit; }"));
  assert.ok(srv.includes("const total = o.seconds, loop = loopPlan(bt, beatSeconds, total);"));
});

test("a voice that would run past the end stops after its last finished line, never inside one", () => {
  // three one-second lines with a quarter-second breath between them, then a fourth that runs to 5.2 s
  const x = new Float32Array(SR * 6); const say = (a: number, b: number) => { for (let i = Math.round(a * SR); i < Math.round(b * SR); i++) x[i] = Math.sin(2 * Math.PI * 300 * i / SR) * 0.5; };
  say(0, 1); say(1.25, 2.25); say(2.5, 3.5); say(3.75, 5.2);
  const cut = lastBreak(x, SR, 4.6)!; assert.ok(cut > 3.5 && cut < 3.75, `cut at ${cut}`);
  assert.equal(lastBreak(x, SR, 5.5), null, "already over: nothing is cut");
});

test("WHO IS HEARD, AND NOTHING ELSE: the voice alone is never described with its band (four live takes of four came with a backing)", () => {
  for (const g of ["rap", "pop", "rock", "rnb", "country", "latin", "afro", "kpop", "desi", "reggae", "arabic", "electronic", "something-new"]) {
    const s = aloneSinger(g, "m"); assert.match(s, /^A male /); assert.doesNotMatch(s, /808|drum|kick|snare|guitar|bass|beat|piano|band|synth/i, g);
  }
  assert.match(aloneSinger("rap", "f"), /^A female rapper/); assert.match(aloneSinger("pop", null), /^A pop singer/);
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8"), pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8");
  assert.ok(srv.includes("singer: aloneSinger(o.genre, o.sex)") && srv.includes("for (let n = 0; n < 3; n++) {"));
  assert.ok(pipe.includes("genreLabel: g.label, sex: opts.artistGender, seconds: N * D });"), "the song's own brief, with its 808s, is not what the lone voice is asked with");
});

test("INTO THE BEAT'S KEY: a tune sung in another key is moved the few semitones that sit it on the beat, never far, never a rap", () => {
  const tones = (hz: number[]) => { const x = new Float32Array(SR * 8); for (const f of hz) for (let i = 0; i < x.length; i++) x[i] += Math.sin(2 * Math.PI * f * i / SR) * 0.15; return chromaOf(x, SR); };
  const scale = (root: number) => [0, 2, 4, 5, 7, 9, 11].map((s) => 261.63 * Math.pow(2, (root + s) / 12));
  // a tune in E flat major over a beat in C major: down three
  assert.equal(keyShift(tones(scale(3)), "C major").by, -3);
  assert.ok(keyShift(tones(scale(3)), "C major").gain > 0.3);
  // the same seven notes are the same key: a tune in E flat major is home over a C minor beat, and is never moved to C major there
  assert.equal(keyShift(tones(scale(3)), "C minor").by, 0);
  // …and a tune is never "fixed" into the major of a minor beat's own note (A major over A minor: the clash everybody hears)
  assert.notEqual(keyShift(tones(scale(7)), "A minor").by, 2);
  // already in key: left alone
  assert.equal(keyShift(tones(scale(0)), "C major").by, 0);
  assert.equal(keyShift(tones(scale(0)), "A minor").by, 0, "a major tune sits in its relative minor as it is");
  // never further than three
  for (let r = 0; r < 12; r++) assert.ok(Math.abs(keyShift(tones(scale(r)), "C major").by) <= 3);
  assert.deepEqual(keyShift(tones(scale(3)), ""), { by: 0, gain: 0 }, "no key told of the beat: nothing is moved");
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(srv.includes("const tune = !rap && key.key && key.sure >= 0.5 ? keyShift(chromaOf(vx, SR), key.key) : { by: 0, gain: 0 };"));
  assert.ok(srv.includes("const semis = tune.by !== 0 && tune.gain >= KEY_GAIN ? tune.by : 0"));
});

test("THE BASS TELLS A LONE VOICE FROM A BACKED ONE: two clean live takes read -37.3 dB quiet and were thrown away for a take with a backing", () => {
  const SRL = 11025, voice = new Float32Array(SRL * 6), backed = new Float32Array(SRL * 6);
  // a voice: a 220 Hz tone with words' worth of gaps, and a little room noise in the gaps (about -37 dB)
  for (let i = 0; i < voice.length; i++) { const on = (i / SRL) % 1 < 0.7; voice[i] = (on ? Math.sin(2 * Math.PI * 440 * i / SRL) * 0.4 : 0) + Math.sin(i * 12.9898) * 0.02; backed[i] = voice[i] + Math.sin(2 * Math.PI * 55 * i / SRL) * 0.5; }
  const a = aloneVoice(voice, SRL), b = aloneVoice(backed, SRL);
  assert.ok(a.alone, `a voice with a little room in it is a voice alone (quiet ${a.quiet}, low ${a.low})`);
  assert.ok(a.quiet > -40 && a.quiet < -30, "…at the loudness the live ones read");
  assert.ok(!b.alone && b.low > 0.3, "a bass under it is a backing");
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(srv.includes("(a.alone === alone && (a.alone ? fit.over < over - 0.05 || (fit.over <= 0.05 && over <= 0.05 && fit.saved < taken - 0.05) : a.low < least))"), "of the takes that came with a backing, the cleanest is the one kept");
});

test("THE FIRST WORD COMES IN WITHIN THE FIRST BAR: the fourth live song opened with 3.7 s of beat before a word", () => {
  const SRL = 11025, x = new Float32Array(SRL * 8);
  for (let i = Math.round(SRL * 3.61); i < x.length; i++) x[i] = Math.sin(2 * Math.PI * 300 * i / SRL) * 0.3;
  for (let i = 0; i < x.length; i++) x[i] += Math.sin(i * 7.77) * 0.0008;
  assert.ok(Math.abs(firstSound(x, SRL) - 3.61) < 0.05, "the room's hiss before it is not a sound");
  assert.equal(firstSound(new Float32Array(SRL), SRL), 0);
  // at 140 bpm a bar is 1.714 s: two whole bars come off, and the word lands a quarter of a second in
  assert.equal(leadTrim(3.67, 140), 3.429);
  assert.equal(leadTrim(1.6, 140), 0, "a word already inside the first bar is left where it is");
  assert.equal(leadTrim(0.05, 140), 0);
  // a slow beat's bar is too long a wait: half bars
  assert.equal(leadTrim(2.0, 70), 1.714);
  for (const bpm of [60, 75, 93, 118, 140, 170]) for (const land of [0, 0.4, 1.3, 2.9, 5.5, 9]) {
    const t = leadTrim(land, bpm), left = land - t;
    assert.ok(left >= Math.min(land, 0.09) && left <= 2.55, `${land}s at ${bpm} bpm leaves the first word at ${left.toFixed(2)}s`);
    const beat = 60 / bpm; assert.ok(Math.abs(t / beat - Math.round(t / beat)) < 0.01, "whole beats: every word stays on the beat");
  }
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  const lib = fs.readFileSync("app/lib/beat-combine.ts", "utf8");
  assert.ok(lib.includes("const lead = leadTrim(firstSound(vx, sr) / lay.ratio + slid, beat.bpm), shift = Math.round((slid - lead) * 1000) / 1000;"));
  assert.ok(srv.includes("const vx = await pcmOf(voice), fit = fitPlan(vx, SR, bt, total, loop.loop),"), "the song is laid by the same plan the takes were compared by");
});

test("THE RESTS ARE TIGHTENED WHEN THE LAST LINE WOULD NOT FIT: on the pop walk four lines took 19.4 s and the last three words were never heard", () => {
  // the take as it was: a line every three bars at 128 bpm (a bar is 1.875 s), each line about 3.4 s, then a rest
  const bar = 1.875, lines: Array<[number, number]> = [[0.57, 4.0], [6.16, 9.68], [11.82, 15.09], [17.43, 20.6]];
  const t = tightenRests(lines, bar, 19.55, 30);
  assert.ok(t.saved > 0 && Math.abs(t.saved / bar - Math.round(t.saved / bar)) < 1e-6, "whole bars: every line still starts on the beat of its bar");
  assert.ok(lines[3][1] - t.saved <= 19.55, "the last word is inside the song");
  assert.equal(t.saved, bar, "…and no more is taken than it needs");
  // the stretches kept are the take minus what was cut, and no cut touches a line
  const kept = t.keep.reduce((p, [a, b]) => p + (b - a), 0); assert.ok(Math.abs(kept - (30 - t.saved)) < 0.01);
  for (let i = 0; i + 1 < t.keep.length; i++) { const [cs, ce] = [t.keep[i][1], t.keep[i + 1][0]]; for (const [a, b] of lines) assert.ok(ce <= a - 0.1 || cs >= b + 0.1, "a breath is left on both sides of every cut"); }
  // a take that fits is not touched; nor one whose rests are only breaths
  assert.deepEqual(tightenRests(lines, bar, 21, 30).keep, []);
  assert.deepEqual(tightenRests([[0, 3], [3.4, 6.5], [6.9, 10]], bar, 8, 12).keep, []);
  // much too long: every rest gives what it can, and never its last breath
  const far = tightenRests(lines, bar, 14, 30);
  assert.equal(far.saved, 3 * bar);
  // …and the stretches are found in a real signal: three tones with rests
  const SRL = 11025, x = new Float32Array(SRL * 9);
  for (const [a, b] of [[0.5, 2.5], [4.5, 6.0], [7.0, 8.5]]) for (let i = Math.round(a * SRL); i < Math.round(b * SRL); i++) x[i] = Math.sin(2 * Math.PI * 330 * i / SRL) * 0.3;
  const ph = phrasesOf(x, SRL);
  assert.equal(ph.length, 3); assert.ok(Math.abs(ph[0][0] - 0.5) < 0.05 && Math.abs(ph[2][1] - 8.5) < 0.05);
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(fs.readFileSync("app/lib/beat-combine.ts", "utf8").includes("const unit = (120 / beat.bpm) * lay.ratio, endBy = (total - 0.45 - shift) * lay.ratio, ph = phrasesOf(vx, sr);"), "two beats at a time: the real rests were shorter than a bar");
  // the real take (lifted from the live song): rests of 1.58, 1.52 and 1.56 s at 128 bpm — two half-bars bring the last line in
  const real: Array<[number, number]> = [[0.12, 4.169], [5.753, 9.802], [11.326, 15.435], [16.998, 20.72]], two = 120 / 128.02, r = tightenRests(real, two, 19.55, 30);
  assert.ok(Math.abs(r.saved - 2 * two) < 0.002 && real[3][1] - r.saved <= 19.55, "the last three words are heard");
  assert.ok(srv.includes("const stop = lastBreak(heard, SR,"), "what is cut at the end is measured on the take as it will be heard");
});

test("THE TAKE THAT FITS IS THE ONE USED: two takes of one pop lyric ran 20.7 s and 26 s", () => {
  const SRL = 11025, take = (lines: Array<[number, number]>) => { const x = new Float32Array(SRL * 30); for (const [a, b] of lines) for (let i = Math.round(a * SRL); i < Math.round(b * SRL); i++) { const beat = (i / SRL) % (60 / 128) < 0.06 ? 1 : 0.55; x[i] = Math.sin(2 * Math.PI * 330 * i / SRL) * 0.3 * beat; } return x; };
  const beat = { bpm: 128, phase: 0.1 };
  const fits = fitPlan(take([[0.5, 3.6], [5.0, 8.2], [9.6, 12.8], [14.2, 17.4]]), SRL, beat, 20, false);
  assert.equal(fits.over, 0, "every line ends inside the song");
  assert.deepEqual(fits.keep, [], "…so nothing is tightened");
  const slow = fitPlan(take([[0.5, 5.6], [6.3, 11.9], [12.6, 18.4], [19.1, 25.0]]), SRL, beat, 20, false);
  assert.ok(slow.over > 3, `a take whose last line ends five seconds late says so (${slow.over})`);
  const rests = fitPlan(take([[0.5, 4.0], [6.1, 9.6], [11.8, 15.1], [17.4, 20.7]]), SRL, beat, 20, false);
  assert.ok(rests.saved > 0 && rests.over === 0, "long rests are tightened until the last line is in");
  // a take that opens with silence is brought in, and that is part of the same plan
  const late = fitPlan(take([[3.9, 6.9], [8.3, 11.4], [12.8, 15.9], [17.3, 20.4]]), SRL, beat, 20, false);
  assert.ok(late.lead > 1.8 && late.over === 0, `its first word comes in on the first bar (${late.lead}s sooner), and then it fits`);
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(srv.includes("if (!voice || (a.alone && !alone) || (a.alone === alone && (a.alone ? fit.over < over - 0.05 || (fit.over <= 0.05 && over <= 0.05 && fit.saved < taken - 0.05) : a.low < least))) { voice = file; voiceUrl = url; alone = a.alone; least = a.low; over = fit.over; taken = fit.saved; }"));
  // (2027-01-02, the pop walk: a take that was all in only after 6.6 s of rests were taken out left the voice done five seconds
  //  early — of two takes that are all in, the one tightened less is kept, and a take that needs more than two bars out asks for another)
  assert.ok(srv.includes("const twoBars = 2 * 4 * 60 / bt.bpm;") && srv.includes("if (alone && over <= 0 && taken <= twoBars) break;"), "the first take that is alone, all in and barely tightened is kept, and no more are asked for");
  assert.ok(srv.includes("for (let n = 0; n < 3; n++) {"));
});

test("a breath far from the end is not where the voice stops: its last line goes out with the fade instead", () => {
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(srv.includes("const stopAt = cut != null && !rides && cut >= total - BREAK_REACH ? cut : null, fade = rides ? 1.6 : stopAt != null ? outroFade(total, stopAt) : cut != null ? 2.4 : 1.2;"));
});

test("THE PULSE THEY ASKED FOR: a fast beat read at its kicks is told to the singer at its real pulse (the rock walk: 80 for a 160 beat)", async () => {
  const { pulseFor, PACE_KEEPS } = await import("../app/lib/beat-combine.ts");
  assert.equal(pulseFor(80, "fast", "rock"), 160);
  assert.equal(pulseFor(92, "fast", "country"), 184);
  assert.equal(pulseFor(96, "fast", "rock"), 96, "a reading that is already quick is left");
  assert.equal(pulseFor(128, "fast", "pop"), 128);
  assert.equal(pulseFor(150, "slow", "pop"), 75);
  assert.equal(pulseFor(120, "slow", "pop"), 120);
  assert.equal(pulseFor(80, "medium", "rock"), 80, "a middle pick says nothing about which of the two it is");
  assert.equal(pulseFor(80, "", ""), 80, "an older beat, with no note beside it, is read as it always was");
  for (const g of ["rap", "reggae", "rnb"]) { assert.ok(PACE_KEEPS.has(g)); assert.equal(pulseFor(80, "fast", g), 80, `${g} keeps its own pulse`); }
  // …and the recording is then read AROUND that pulse: its beats to the hundredth, and where they fall
  const t = tempoOf(clicks(160, 0.1), SR, 160);
  assert.ok(Math.abs(t.bpm - 160) < 0.3, `read ${t.bpm}`);
  // the wiring: noted when the beat is made or changed, read wherever its tempo is
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8"), route = fs.readFileSync("app/routes/api.mv-beat.tsx", "utf8");
  assert.ok(srv.includes("const want = pulseFor(t.bpm, speed, genre);") && srv.includes("return want === t.bpm ? t : tempoOf(x, SR, want);"));
  assert.ok(srv.includes("return beatPulse(await pcmOf(path.join(RENDERS(), name)), name).bpm;"), "the writer's count");
  assert.ok(srv.includes("bt: Tempo = beatPulse(bx, path.basename(beat))"), "the singer's tempo, the rests and the loop");
  assert.equal(srv.split("tempoOf(bx, SR)").length, 1, "nowhere is the beat read without its note");
  assert.ok(route.includes("const paced = (name: string): string => { notePace(name, pick.speed, genre); return name; };"));
  assert.ok(route.includes("${paced(await beatToDisk(prompt))}") && route.includes("${paced(await beatEditToDisk({ from, ops, say,"), "a new beat and a changed one");
});

test("A LAST LINE THAT IS NEARLY ALL IN IS HEARD OUT, not thrown away at the breath before it (the rock walk lost its hook)", async () => {
  const { ridesOut, RIDE_OUT_TAIL, RIDE_OUT_SHARE } = await import("../app/lib/beat-combine.ts");
  assert.equal(ridesOut(16.4, 20.6, 19.65), true, "a four-second line whose held note runs a second over");
  assert.equal(ridesOut(19.0, 20.6, 19.65), false, "a line that only starts as the song ends is not heard out: it is cut at the breath");
  assert.equal(ridesOut(14.0, 22.5, 19.65), false, "seconds over is not a tail");
  assert.equal(ridesOut(14.0, 19.0, 19.65), false, "a line that is all in needs nothing");
  assert.ok(RIDE_OUT_TAIL <= 2 && RIDE_OUT_SHARE >= 0.5);
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(srv.includes(".find(([p, q]) => p < total - 0.35 && q > total - 0.35);"), "the line being sung as the song ends");
  assert.ok(srv.includes("const rides = !!across && ridesOut(across[0], across[1], total - 0.35);"));
});

test("THE WIRING: the page sends the beat it is playing, the song is sung over that file, and a song is always made", () => {
  const page = fs.readFileSync("app/routes/web.film.tsx", "utf8"), route = fs.readFileSync("app/routes/api.mv-song.tsx", "utf8"), pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8"), srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(page.includes("...(beatToSing && !change?.beat && !change?.patch ? { beatFile: beatToSing } : {}),"));
  assert.ok(page.includes('{ownOn ? (beatToSing ? t("Combine vocals and beat") : t("Make my song")) : t("Write the rest")}'), "the button says what it does only when it does it");
  assert.ok(route.includes("...(beatFile && !beat ? { beatFile } : {}),"));
  assert.ok(pipe.includes("if (!overBeat) songPath = await singToDisk("), "sung the usual way when it cannot be laid on their beat");
  assert.ok(srv.includes("return beatFileOk(name) && fs.existsSync(path.join(RENDERS(), name)) ? name : \"\";"), "only a beat file of ours");
  assert.ok(srv.includes("for (let n = 0; n < 3; n++) {") && srv.includes("vocalTrack(voiceUrl)"), "asked up to three times for a voice alone, then lifted off its backing");
  assert.ok(srv.includes('"-i", beat, "-i", voice,'), "laid on the recording itself");
});

test("THE SINGER IS HANDED AS MANY LINES AS THE SONG HOLDS: the captions' halves are one line again, every word in its order", async () => {
  const { sheetFor, SUNG_JOIN_MAX } = await import("../app/lib/beat-combine.ts");
  // the rock walk's own four captions, a 20-second song (three lines)
  assert.equal(sheetFor("My van died\noutside Tulsa, hey!\nAnd the show starts at nine!\nThumbs out, we still play!", 3), "My van died outside Tulsa, hey!\nAnd the show starts at nine!\nThumbs out, we still play!");
  // ten seconds, one hook over two scenes
  assert.equal(sheetFor("Thumbs out,\nwe still play!", 1), "Thumbs out, we still play!");
  assert.equal(sheetFor("One;\ntwo", 1), "One, two", "a half never ends on a stop the singer would breathe at");
  // a sheet that already fits is not touched, and their own whole lyric (far more than it holds) is left as it is
  assert.equal(sheetFor("a\nb\nc", 3), "a\nb\nc");
  const whole = Array.from({ length: 8 }, (_, i) => `line number ${i}`).join("\n");
  assert.equal(sheetFor(whole, 3), whole);
  // never a line nobody has the breath for
  const long = "Seventeen syllables are far too many for a single breath\nand this second line is every bit as long as that one was\nshort one\nshort two";
  assert.deepEqual(sheetFor(long, 3).split("\n"), [long.split("\n")[0], long.split("\n")[1], "short one short two"], "the two short ones are joined, the long ones are left whole");
  assert.ok(SUNG_JOIN_MAX >= 12 && SUNG_JOIN_MAX <= 14);
  const srv = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(srv.includes("const lyrics = rap ? o.lyrics : sheetFor(o.lyrics, beatPlan(o.seconds, bt.bpm, false).lines);"), "a rap is a line a bar and is left");
});

test("THE SONG GOES OUT FROM WHERE THE VOICE STOPS (every walk: 'abrupt end' — the beat played on alone and was cut in 1.2 s)", async () => {
  const { outroFade, BREAK_REACH } = await import("../app/lib/beat-combine.ts");
  assert.equal(outroFade(20, 18.3), 1.95, "the fade starts a quarter of a second before the voice stops");
  assert.equal(outroFade(20, 19.4), 1.2, "never shorter than it was");
  assert.equal(outroFade(20, 17.5), BREAK_REACH, "never longer than the reach a stopping breath is looked for in");
  const server = fs.readFileSync("app/lib/beat-combine.server.ts", "utf8");
  assert.ok(server.includes("fade = rides ? 1.6 : stopAt != null ? outroFade(total, stopAt) : cut != null ? 2.4 : 1.2;"));
});

test("A BEAT THEY MADE IS NEVER SWAPPED FOR ANOTHER (the country walk: after a reload the song came back over a different beat)", () => {
  const page = fs.readFileSync("app/routes/web.film.tsx", "utf8");
  assert.ok(page.includes('const beat = beatToSing || wroteBeat.current === beatPicked ? "" : [mvStyle ?'), "with a recording in hand nothing is told to the producer");
  assert.ok(page.includes('wroteBeat.current = JSON.stringify([k.style, (k.sound || "").trim()]);'), "a reload remembers the beat the words were written for");
  assert.ok(page.includes('{beatToSing && !(songFirst && songHeld && songJob.song) ? <input type="hidden" name="filmBeatFile" value={beatToSing} /> : null}'), "the make carries the recording when the job sings");
  assert.ok(page.includes('{ filmBeatFile: (await import("../lib/beat-combine.server")).beatToSingOver(form.get("filmBeatFile")) }'), "only a beat of ours is taken");
  const jobs = fs.readFileSync("app/lib/job-queue.server.ts", "utf8");
  assert.ok(jobs.includes('beatFile: typeof payload.filmBeatFile === "string" && payload.filmBeatFile ? payload.filmBeatFile : undefined,'), "the job hands it to the song");
});

test("A SUNG SHEET OVER THEIR BEAT IS COUNTED, and one that is over is asked for once more (the Latin walk: four lines for twenty seconds, the last never heard)", async () => {
  const { sheetFor, beatPlan } = await import("../app/lib/beat-combine.ts");
  const holds = beatPlan(20, 105, false, 4).lines;
  assert.equal(holds, 3, "twenty seconds of singing is three lines");
  const four = "Las doce y suena el caldero\nAbuela, sube esa radio\nque se despierte la casa\n¡la casa entera, wepa, wepa!";
  assert.equal(sheetFor(four, holds).split("\n").length, 4, "four full lines stay four: there are no halves to join");
  assert.equal(sheetFor("Las doce suena el caldero\nAbuela, sube la radio\nque despierte\nla casa entera", holds).split("\n").length, 3, "two short halves are one line again");
  const eng = fs.readFileSync("app/lib/film-engine.server.ts", "utf8");
  assert.ok(eng.includes("if (beatFit && !beatRap && !ownCaps && sungLines(parsed) > onBeat) {"), "counted, for a sung song of ours over their beat");
  assert.ok(eng.includes("if (usable(again) >= usable(parsed) && sungLines(again) < had) parsed = again;"), "the answer with fewer lines is kept");
});
