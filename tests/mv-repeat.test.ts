/* A SONG THAT IS OVER EARLY SINGS ITS LAST BLOCK AGAIN (app/lib/mv-song.ts, part seven) — measured 2026-12-31 on a
 * country song whose best take stopped singing at 37 s of a 60 s video in a 44 s file: the exact-length fit LOOPED it
 * (ten seconds of music, then verse one again from the top, cut mid-word). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const beatsAt = (bpm: number, secs: number, from = 0.55) => { const out: number[] = []; for (let t = from; t < secs; t += 60 / bpm) out.push(+t.toFixed(3)); return out; };

test("the country song as it was measured: 32 beats of its chorus are sung again, and the singing ends inside the minute", async () => {
  const m = await import("../app/lib/mv-song.ts");
  const phrases = [{ start: 3.5, end: 7.5 }, { start: 8.5, end: 16.5 }, { start: 18.3, end: 21.3 }, { start: 22.3, end: 33.3 }, { start: 34.3, end: 37.3 }];
  const beats = beatsAt(97.5, 44.3);
  const b = m.repeatBlock({ phrases, beats, sungEnd: 37.3, total: 44.3, target: 60 })!;
  assert.ok(b, "a block is found");
  assert.equal(b.beats % 4, 0, "whole bars");
  const len = b.to - b.from;
  assert.ok(len >= 15.7 && len <= 22.2, `long enough to fill the file, short enough to end inside the video (${len.toFixed(1)}s)`);
  assert.ok(phrases.some((p) => Math.abs(p.start - b.from) < 0.7), "it starts where a phrase starts — never inside a word");
  assert.ok(b.to >= 37.3 && b.to - 37.3 < 2.6, "it ends where the singing ends (rounded up to the bar)");
  assert.ok(37.3 + len <= 59.5, "the copy is over before the video is");
  assert.ok(44.3 + len >= 60, "and the file now covers the video — nothing is looped from the top");
  assert.equal(m.repeatFilter({ from: 17.79, to: 37.46 }), "[0:a]atrim=start=0:end=37.460,asetpts=N/SR/TB[x];[0:a]atrim=start=17.790,asetpts=N/SR/TB[y];[x][y]acrossfade=d=0.02:c1=tri:c2=tri[o]");
  assert.equal(m.afterRepeat(40, { from: 17.79, to: 37.46 }), 40 + 19.67);
  assert.equal(m.afterRepeat(20, { from: 17.79, to: 37.46 }), 20);
});

test("a song that fills its video is left alone — and so is one with no safe block", async () => {
  const m = await import("../app/lib/mv-song.ts");
  const beats = beatsAt(120, 60);
  const full = [{ start: 3.3, end: 28.3 }, { start: 31.3, end: 39 }, { start: 40.3, end: 59 }];
  assert.equal(m.repeatBlock({ phrases: full, beats, sungEnd: 59, total: 60, target: 60 }), null);
  // a natural outro of a few seconds is not a fault
  assert.equal(m.repeatBlock({ phrases: [{ start: 3, end: 30 }, { start: 31, end: 53 }], beats, sungEnd: 53, total: 60, target: 60 }), null, `under ${m.REPEAT_MIN_ROOM}s of room in a full-length file`);
  // the rock song as measured: its last phrase runs 15 s and only 12.7 s are left — nothing is cut into, nothing from the middle is said twice
  assert.equal(m.repeatBlock({ phrases: [{ start: 3.5, end: 8.3 }, { start: 10.3, end: 30.5 }, { start: 31.5, end: 46.8 }], beats, sungEnd: 46.8, total: 60, target: 60 }), null);
  // a full-length file whose singing stops very early does get its last block again
  const early = m.repeatBlock({ phrases: [{ start: 3, end: 20 }, { start: 22, end: 30 }, { start: 32, end: 40 }], beats, sungEnd: 40, total: 60, target: 60 })!;
  assert.ok(early && early.beats % 4 === 0 && early.to >= 40 && early.to - early.from <= 19.5);
  // nothing to measure with → nothing is done
  assert.equal(m.repeatBlock({ phrases: full, beats: beats.slice(0, 10), sungEnd: 30, total: 40, target: 60 }), null);
  assert.equal(m.repeatBlock({ phrases: full, beats, sungEnd: null, total: 40, target: 60 }), null);
  assert.equal(m.repeatBlock({ phrases: [{ start: 3, end: 30 }], beats, sungEnd: 30, total: 40, target: 60 }), null);
});

test("heard words are run together into phrases; and a join is measured, never trusted", async () => {
  const m = await import("../app/lib/mv-song.ts");
  assert.deepEqual(m.phraseRuns([{ start: 1, end: 1.4 }, { start: 1.5, end: 2 }, { start: 2.2, end: 3 }, { start: 5, end: 5.5 }, { start: 5.6, end: 6 }]), [{ start: 1, end: 3 }, { start: 5, end: 6 }]);
  assert.deepEqual(m.phraseRuns([{ start: 5, end: 6 }, { start: 1, end: 2 }, { start: NaN, end: 3 }]), [{ start: 1, end: 2 }, { start: 5, end: 6 }]);
  const steady = beatsAt(120, 40);
  assert.ok(m.joinDrift(steady, 20) < 0.002);
  const slipped = steady.map((t) => (t > 20 ? t + 0.2 : t));
  assert.ok(m.joinDrift(slipped, 20) > m.REPEAT_MAX_DRIFT, "a join that drops part of a beat is caught");
  assert.ok(m.joinDrift(slipped, 30) < 0.002, "…and only near the join");
  assert.equal(m.joinDrift([1, 2, 3], 2), Infinity);
});

test("the pipeline sings the block again BEFORE the exact-length fit, checks the join, and keeps the timings true", () => {
  const p = read("app/lib/music-video-pipeline.server.ts");
  const again = p.indexOf("    await repeatToFill(opened, N * D);"), speed = p.indexOf("    songPath = await speedSongToFit(opened.path, opened.sungEnd, N * D);"), fit = p.indexOf("songPath = await fitSongToLength(songPath, targetLen)");
  assert.ok(again > 0 && again < speed && speed < fit);
  assert.ok(p.includes("const drift = joinDrift(await songBeats(out), block.to);"));
  assert.ok(p.includes("if (!(drift <= REPEAT_MAX_DRIFT)) {"), "a join off the beat leaves the song as it came");
  assert.ok(p.includes("take.sungEnd = take.sungEnd! + len;"));
  assert.ok(p.includes("takeWords.set(out, [...phrases.filter((p) => p.start < block.to), ...phrases.filter((p) => p.end > block.from).map((p) => ({ start: Math.max(block.from, p.start) + len, end: p.end + len }))]);"));
  assert.ok(p.includes("for (let pass = 0; pass < 2; pass++) {"), "at most twice");
});

test("a last phrase longer than the room left is entered at one of its own breaths", async () => {
  // the rock song as measured (2026-12-31): phrases 3.5–8.3, 10.3–30.5, 31.5–46.8; the singing over at 46.8 s of 60
  const m = await import("../app/lib/mv-song.ts");
  const phrases = [{ start: 3.5, end: 8.3 }, { start: 10.3, end: 30.5 }, { start: 31.5, end: 46.8 }];
  const beats = beatsAt(133, 60, 0.4);
  assert.equal(m.repeatBlock({ phrases, beats, sungEnd: 46.8, total: 60, target: 60 }), null, "no whole phrase fits");
  const b = m.repeatBlock({ phrases, beats, sungEnd: 46.8, total: 60, target: 60, breaths: [3.5, 6.3, 10.3, 17.5, 19, 22.8, 25, 31.5, 36.5, 44] })!;
  assert.ok(b, "a breath inside the last phrase is where the block starts");
  assert.ok(Math.abs(b.from - 36.5) < 0.6, `from the breath at 36.5 s (${b.from.toFixed(2)})`);
  assert.equal(b.beats % 4, 0);
  assert.ok(b.to >= 46.8 && 46.8 + (b.to - b.from) <= 59.5, "it still ends where the singing ends, and the copy is over before the video is");
  // a whole phrase that fits is still preferred to a breath
  const country = [{ start: 3.5, end: 7.5 }, { start: 8.5, end: 16.5 }, { start: 18.3, end: 21.3 }, { start: 22.3, end: 33.3 }, { start: 34.3, end: 37.3 }];
  const cb = beatsAt(97.5, 44.3);
  assert.deepEqual(m.repeatBlock({ phrases: country, beats: cb, sungEnd: 37.3, total: 44.3, target: 60, breaths: [3.5, 8.5, 12, 18.3, 22.3, 26, 30, 34.3] }), m.repeatBlock({ phrases: country, beats: cb, sungEnd: 37.3, total: 44.3, target: 60 }));
});

test("where the singing picks up after a breath", async () => {
  const m = await import("../app/lib/mv-song.ts");
  const rms = [0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1];   // one value every 0.25 s
  assert.deepEqual(m.breathStarts(rms), [0.5, 1.5, 3.25], "a lone blip (2.75 s) is not a line starting");
  assert.deepEqual(m.breathStarts([0, 0, 0]), []);
  const p = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(p.includes("takeBreaths.set(out, breaths.filter((t) => t - cut > 0.2).map((t) => t - cut));"), "they move with the take when its opening is cut");
  assert.ok(p.includes("takeBreaths.set(out, (takeBreaths.get(take.path) || []).map((t) => afterCuts(t, cuts)));"), "…and when a break is taken in");
});

test("a rap in one unbroken run is entered at a breath too", async () => {
  // the three-singer rap on the bench, 2026-12-31: one phrase 3.5–49.5 s of a 60 s song, and nothing was repeated
  const m = await import("../app/lib/mv-song.ts");
  const phrases = [{ start: 3.5, end: 49.5 }];
  const beats = beatsAt(96, 60, 0.3);
  assert.equal(m.repeatBlock({ phrases, beats, sungEnd: 49.5, total: 60, target: 60 }), null, "no breath known: nothing safe to cut at");
  const b = m.repeatBlock({ phrases, beats, sungEnd: 49.5, total: 60, target: 60, breaths: [4, 8.3, 18.3, 26, 35.5, 39.8, 41.8, 45, 46.3] })!;
  assert.ok(b && b.beats % 4 === 0);
  assert.ok(b.from > 39 && b.to >= 49.5 && 49.5 + (b.to - b.from) <= 59.5, `${b.from.toFixed(1)}–${b.to.toFixed(1)}`);
  const p = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(p.includes("if (!sung || !sung.length || (sung.length < 2 && !breaths.length)) return;"));
});

test("a song that has sung everything and starts over ends on its own last line", async () => {
  // the real take, 2027-01-01 (a 30-second rap): every line by 27.6 s, then "Plate in my hands…" again, cut off at 30
  const { startedOver, slowToEnd, LAST_LINE_ROOM } = await import("../app/lib/mv-song.ts");
  const sheet = "[Verse]\nTwo-forty on Vela, foil flapping, I'm counting\nTicket forty-seven, thirty deep, stomach pounding\nLupe said two minutes, that was twenty back\nTrompo spinning slow, feet planted on the blacktop\n[Chorus]\nForty-seven on the ticket, I ain't moving\nHold my spot, hold my spot, call it, Lupe\n[Verse]\nPlate in my hands, verde bleeding through the foil\nAdmit it, the line was the meal tonight\nTomorrow two-forty, same curb, same number\nTell Lupe keep the comal hot, I'm back in line\n[Chorus]\nForty-seven on the ticket, I ain't moving\nHold my spot, hold my spot, call it, Lupe";
  const words = ([["Do",0.03,0.22],["40",0.26,0.56],["on",0.7,0.85],["Vela.",0.89,1.99],["Foil",2.15,2.51],["flapping.",2.55,3.67],["I'm",4.11,4.23],["counting.",4.3,5.35],["Ticket",5.56,6],["47.",6.02,6.86],["30",6.88,7.05],["deep.",7.26,7.97],["Stomach",8.12,8.41],["pounding.",8.56,8.88],["Luba",8.98,9.21],["said",9.23,9.38],["two",9.42,9.61],["minutes.",9.65,9.82],["That",9.84,9.93],["was",9.95,10.05],["20",10.11,10.28],["back.",10.3,10.66],["Trumbo",10.68,10.87],["spinning",10.89,11.1],["slow.",11.12,11.33],["Feet",11.35,11.52],["planted",11.56,11.77],["on",11.8,11.86],["the",11.88,11.96],["blacktop.",12.01,12.36],["47",12.38,12.43],["on",12.45,12.49],["the",12.51,12.61],["ticket.",12.64,12.8],["I",12.82,12.85],["ain't",12.87,13.03],["moving.",13.06,13.69],["Hold",13.71,13.81],["my",13.83,13.94],["spot.",13.96,14.36],["Hold",14.53,14.65],["my",14.67,14.8],["spot.",14.82,15.18],["Call",15.39,15.58],["it.",15.6,15.66],["Lupe.",15.85,16.5],["Play",16.67,16.79],["to",16.82,16.9],["my",16.92,17.11],["hands.",17.13,17.42],["Birdie",17.51,17.74],["bleeding",17.76,17.95],["through",17.97,18.16],["the",18.18,18.26],["floor.",18.29,18.43],["Admit",18.5,18.71],["it.",18.73,18.79],["That",18.81,18.92],["line",18.94,19.02],["was",19.04,19.1],["the",19.13,19.21],["meal",19.23,19.4],["tonight.",19.42,19.67],["Tomorrow",19.69,19.99],["240.",20.01,20.51],["Same",20.53,20.7],["curve.",20.74,20.95],["Same",20.97,21.12],["number.",21.16,21.37],["Tell",21.39,21.48],["Lupe.",21.52,21.67],["Keep",21.69,21.79],["the",21.81,21.88],["come",21.9,22.02],["on",22.09,22.21],["hot.",22.23,22.38],["I'm",22.49,22.63],["back",22.68,22.86],["in",22.93,23.03],["line.",23.12,23.7],["47",23.81,23.91],["on",23.98,24.04],["the",24.06,24.15],["ticket.",24.17,24.38],["I",24.42,24.44],["ain't",24.46,24.59],["moving.",24.61,24.82],["Hold",24.84,24.92],["my",24.94,25.05],["spot.",25.07,25.47],["Hold",25.64,25.76],["my",25.78,25.91],["spot.",25.93,26.29],["Call",26.48,26.65],["it.",26.69,26.75],["Lupe.",26.92,27.61],["Play",28.16,28.28],["to",28.3,28.39],["my",28.41,28.6],["hands.",28.62,28.91],["Birdie",29.02,29.19],["bleeding",29.21,29.38],["through",29.4,29.54],["the",29.57,29.63],["floor.",29.65,29.88],["Admit",29.96,30.2],["it.",30.22,30.3]] as Array<[string, number, number]>).map(([word, start, end]) => ({ word, start, end }));
  const over = startedOver(words, sheet)!;
  assert.ok(over && Math.abs(over.end - 27.6) < 0.1 && Math.abs(over.next - 28.16) < 0.1, JSON.stringify(over));
  const by = slowToEnd(over.end, 30)!;
  assert.ok(by >= 0.9 && by < 1 && Math.abs(over.end / by - (30 - LAST_LINE_ROOM)) < 0.05, String(by));
  // a song that simply ends, one that sings its hook once more, and one that never got through its sheet are left alone
  const ends = words.filter((x) => x.start < over.next - 0.1);
  assert.equal(startedOver(ends, sheet), null);
  const hook = ends.filter((x) => x.start >= 23.7).map((x) => ({ ...x, start: x.start + 4.2, end: x.end + 4.2 }));
  assert.ok(hook.length >= 8); assert.equal(startedOver([...ends, ...hook], sheet), null);
  assert.equal(startedOver(words.slice(0, 50), sheet), null);
  // and nothing is dragged: over early by more than a tenth is not this fix's
  assert.equal(slowToEnd(20, 30), null);
  const pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8");
  assert.ok(pipe.indexOf("await endOnLastLine(opened, N * D);") > 0 && pipe.indexOf("await endOnLastLine(opened, N * D);") < pipe.indexOf("await repeatToFill(opened, N * D);"));
});

test("shouts before the first line are not the song's opening", async () => {
  // the real take, 2027-01-01: "Yeah!" 4.5 · "Let's go!" 8.1 · "Call the street!" 10.3 · and the verse from 12.6
  const { lyricBounds } = await import("../app/lib/mv-song.ts");
  const words = [[4.48, 4.7], [8.13, 8.4], [8.45, 8.95], [10.35, 10.5], [10.55, 10.7], [10.75, 11.07], [12.59, 12.89], [13.45, 13.7], [13.75, 13.9], [13.95, 14.3], [14.4, 14.9], [15, 15.4], [15.6, 16], [16.1, 16.5], [17, 17.5]].map(([start, end]) => ({ start, end }));
  const phrases = [{ start: 4.4, end: 5 }, { start: 8.1, end: 9 }, { start: 10.3, end: 58.8 }];
  const b = lyricBounds({ phrases, words, firstLine: { start: 12.6, end: 17.6, score: 0.8 }, lastLine: null });
  assert.ok(Math.abs(b.first! - 8.13) < 0.05 && b.adlib > 3, JSON.stringify(b));
  // a first line that is nowhere near the first run of words proves nothing: the voice is the answer
  assert.ok(Math.abs(lyricBounds({ phrases, words, firstLine: { start: 20, end: 24, score: 0.8 }, lastLine: null }).first! - 4.4) < 0.05);
});

test("a song that runs long ends on a finished line, and is not sung again from half its words", async () => {
  const { finishedAt, slowToEnd } = await import("../app/lib/mv-song.ts");
  // "Bass on the Lazy Susan", 2027-01-01: eight lines at about three seconds each, for a 20-second video
  const captions = ["Bass on the lazy Susan, spin it / whole red booth eat, no waiting", "Wok hit the flame like a snare drum / Auntie Mei yell order forty-seven", "Cleaver on the board, that's my hi-hat / Mott Street don't cook soft", "Fortune cookie paper say: stay loud / bass on the lazy Susan, spin"];
  const heardAt = (from: number, per: number, caps = captions) => caps.flatMap((c) => c.split(" / ")).flatMap((l, k) => { const w = l.replace("Susan", "seuss").split(" "); return w.map((word, i) => ({ word, start: from + k * per + (i * (per - 0.4)) / w.length, end: from + k * per + ((i + 1) * (per - 0.4)) / w.length })); });
  const six = finishedAt({ words: heardAt(3.5, 3), captions, target: 20 })!;
  assert.deepEqual([six.lines, six.scenes], [6, [0, 1, 2]], "six of the eight lines are over at 21.1 s, where the third scene's words end"); assert.ok(slowToEnd(six.end, 20));
  // no scene ends near enough (22.6 s is too late to be pulled in): the line before it does
  const line = finishedAt({ words: heardAt(5, 3), captions, target: 20 })!;
  assert.equal(line.lines, 5); assert.ok(Math.abs(line.end - 19.6) < 0.1 && line.next > line.end);
  // where a scene's words end near the video's end, the song ends there
  const scene = finishedAt({ words: heardAt(1.5, 3), captions, target: 20 })!;
  assert.deepEqual([scene.lines, scene.scenes], [6, [0, 1, 2]]); assert.ok(Math.abs(scene.end - 19.1) < 0.1 && scene.next > scene.end);
  // nothing near the end, or words that are not this song's: left alone
  assert.equal(finishedAt({ words: heardAt(1, 1), captions, target: 20 }), null);
  assert.equal(finishedAt({ words: heardAt(3.5, 3).map((w) => ({ ...w, word: "la" })), captions, target: 20 }), null);
  const pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8");
  const a = pipe.indexOf("const ended = !fullLength && (await endAt(sheetCaps));"), b = pipe.indexOf("if (refit && pace) {"), c = pipe.indexOf("if (!ended) await endAt(caps);"), d = pipe.indexOf("await repeatToFill(opened, N * D);");
  assert.ok(a > 0 && a < b && b < c && c < d, "before anything is sung again, and again as the last net");
});

test("a song that had only just started over is caught too — an ad-lib or the hook again is an ending", async () => {
  const { startedOver } = await import("../app/lib/mv-song.ts");
  const sheet = ["Three a.m., Halsted, proof box humming", "Twelve years baking for another man's sign", "Flour on the knuckles, key mine now", "My oven, my door, my dough", "Left at sunrise, dead on my feet", "Flour on the knuckles, key mine now", "My oven, my door, my dough"].join("\n");
  let t = 1;
  const say = (x: string) => x.split(/\s+/).map((word) => { const w = { word, start: t, end: t + 0.25 }; t += 0.3; return w; });
  const sung = sheet.split("\n").flatMap(say), end = sung.at(-1)!.end, here = t;
  const after = (x: string) => { t = here; return startedOver([...sung, ...say(x)], sheet); };
  assert.deepEqual(after("3 a.m. Housted."), { end, next: here });
  for (const ok of ["yeah yeah", "Uh, yeah.", "my dough", "key mine now", "hey"]) assert.equal(after(ok), null, ok);
  assert.equal(startedOver(sung, sheet), null);
});

test("a take that lost its last line and began again in its last second is caught (2027-01-02, our own \"Proof at Four\")", async () => {
  const sheet = ["Eleven years on the graveyard shift","kneading dough under another man's name","Burnt wrists, Halsey Street, bus at three","saved every crumb they tossed me","Proof at four, my door","rye racked high, no boss no more","Signed the lease with flour on it","landlord blinked, I didn't flinch","Line round the block before sunrise","same night shift, now I'm signing checks","Proof at four, my door","rye racked high, no boss no more"].join("\n");
  const heard = ([["11",0.21,0.53],["years",0.59,0.95],["on",1.07,1.15],["the",1.17,1.27],["graveyard",1.35,2.07],["shift.",2.17,2.55],["Kneading",3.33,3.69],["dough",3.77,4.05],["under",4.21,4.41],["another",4.47,4.83],["man's",4.93,5.27],["name.",5.33,5.65],["Burnt",6.53,6.82],["wrist,",6.93,7.24],["Halsey",7.29,7.63],["Street,",7.7,8],["busted",8.1,8.44],["three.",8.5,8.78],["Saved",9.72,10.12],["every",10.2,10.42],["crumb",10.5,10.84],["they",10.9,11.16],["tossed",11.28,11.66],["me.",11.72,11.9],["Proof",12.86,13.08],["at",13.14,13.24],["four,",13.28,13.48],["my",13.5,13.62],["door.",13.66,13.94],["Ryrak",14.48,14.86],["high,",14.88,15.04],["no",15.06,15.2],["boss",15.24,15.46],["no",15.5,15.62],["more.",15.66,15.86],["Signed",16.04,16.28],["a",16.36,16.4],["lease",16.44,16.64],["with",16.66,16.78],["flower",16.82,17.2],["on",17.38,17.46],["it.",17.52,17.6],["Landlord",19.2,19.58],["blinked,",19.62,19.84],["I",19.9,19.98],["didn't",20.04,20.3],["flinch.",20.38,20.7],["Lying",20.82,21.14],["round",21.2,21.38],["the",21.42,21.52],["block",21.58,21.8],["before",21.84,22.24],["sunrise.",22.38,23.22],["Same",23.98,24.3],["night",24.42,24.66],["shift,",24.76,25.06],["now",25.16,25.32],["I'm",25.39,25.48],["signing",25.57,25.91],["checks.",25.96,26.34],["Proof",27.17,27.37],["at",27.43,27.53],["four,",27.57,27.75],["my",27.79,27.91],["door.",27.95,28.25],["11",28.77,28.81],["years...",28.83,29.05]] as Array<[string, number, number]>).map(([word, start, end]) => ({ word, start, end }));
  const { startedOver } = await import("../app/lib/mv-song.ts");
  const over = startedOver(heard, sheet);
  assert.ok(over && Math.abs(over.end - 28.25) < 0.05 && Math.abs(over.next - 28.77) < 0.05, JSON.stringify(over));
  assert.equal(startedOver(heard.slice(0, -2), sheet), null, "the same song without the false start is left alone");
  const bookend = [...sheet.split("\n").slice(0, -1), "and it took eleven years"].join("\n");
  assert.equal(startedOver([...heard.slice(0, -2), { word: "eleven", start: 28.8, end: 29.1 }, { word: "years", start: 29.1, end: 29.5 }], bookend), null, "a song may end on the words it opened with");
});
