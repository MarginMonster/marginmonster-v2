/* THE SONG BEFORE THE VIDEO — lib/mv-own-song(.server).ts, routes/api.mv-song.tsx, components/film/SongStep.tsx (the owner, 2027-01-01). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beatShown, captionsOfScript, cleanSongId, linesHeld, lyricLinesOf, songStillFits, spreadLines, topicOfWords, wordsFit } from "../app/lib/mv-own-song.ts";
const HOME = process.cwd(); // (a test below moves to a folder of its own)
const read = (p: string) => fs.readFileSync(path.join(HOME, p), "utf8").replace(/\r\n/g, "\n");

test("their words are sung word for word: nothing added, nothing lost, in order", () => {
  const text = "[Verse 1]\nYellow sign buzzing on the corner, late\n1. Mama's keys still swinging on the front gate\n\nChorus:\nSame corner now, same corner now\n(Hook)\nNobody handed me this, I figured out how";
  const lines = lyricLinesOf(text);
  assert.equal(lines.length, 4);
  const flat = (a: string[]) => a.join(" ").replace(/ \/ /g, " ");
  for (const n of [1, 2, 3, 4, 5, 6, 8]) { const c = spreadLines(lines, n); assert.equal(c.length, n); assert.ok(c.every(Boolean)); assert.equal(flat(c), flat(lines), `${n} scenes`); }
  // fewer words than scenes can hold: they come round again, never an empty scene
  const few = spreadLines(["Go now"], 4); assert.deepEqual(few, ["Go now", "Go now", "Go now", "Go now"]);
  assert.deepEqual(spreadLines([], 3), ["", "", ""]);
  assert.deepEqual(lyricLinesOf("夜の街\n\nاپنی گلی"), ["夜の街", "اپنی گلی"]);
  assert.equal(topicOfWords(text), "Yellow sign buzzing on the corner, late");
});

test("the box says how their words sit in the length", () => {
  assert.equal(wordsFit("rap", 60, 0), "none"); assert.equal(wordsFit("rap", 60, 6), "short"); assert.equal(wordsFit("rap", 60, 13), "fits"); assert.equal(wordsFit("rap", 60, 24), "long");
  for (const g of ["rap", "rock", "pop", "rnb", "country"]) for (const s of [10, 20, 30, 60, 90, 120, 180]) assert.ok(linesHeld(g, s) >= 2 && linesHeld(g, s) <= s / 2, `${g} ${s}`);
  // OVER A BEAT OF THEIR OWN the voice is sung alone, and alone it takes its time (the pop walk: four lines ran 20.7 s and 26 s over
  // a 128 bpm beat). The count follows the beat, and one line more than it holds is already "the end gets cut".
  assert.equal(linesHeld("pop", 20), 4); assert.equal(linesHeld("pop", 20, 128), 3);
  assert.equal(wordsFit("pop", 20, 4), "fits"); assert.equal(wordsFit("pop", 20, 3, 128), "fits");
  // (four still fit with the rests tightened — beat-combine.ts beatPlan's `most`; a fifth is the end being cut)
  assert.equal(wordsFit("pop", 20, 4, 128), "fits"); assert.equal(wordsFit("pop", 20, 5, 128), "long");
  assert.equal(linesHeld("rap", 20, 140), 5); assert.equal(linesHeld("rap", 20, 88), 3);
  const page = fs.readFileSync("app/routes/web.film.tsx", "utf8");
  assert.ok(page.includes("const over = beatToSing ? beatBpm || 120 : 0;") && page.includes("held = linesHeld(filmGenre, mvSeconds, over), fit = wordsFit(filmGenre, mvSeconds, n, over);"));
  assert.ok(page.includes("fetch(`/api/mv-beat?tempo=${encodeURIComponent(beatToSing)}`)"), "the tempo is the server's measure of the recording");
  assert.ok(!page.includes("so pick a longer one below"), "the length is picked above the words now");
});

test("the song they heard is the video's only while it is still that song", async () => {
  const song = { captions: ["Same corner now", "I figured out how"], sceneSeconds: 5, genre: "rap" };
  assert.ok(songStillFits(song, { captions: ["same corner now!", "I figured out how"], sceneSeconds: 5, genre: "rap" }));
  assert.ok(!songStillFits(song, { ...song, captions: ["Same street now", "I figured out how"] }));
  assert.ok(!songStillFits(song, { ...song, sceneSeconds: 10 }) && !songStillFits(song, { ...song, genre: "pop" }) && !songStillFits(song, { ...song, captions: ["Same corner now"] }));
  // (the script reaches the job as the JSON the page sent: read as an object it had no words, and every heard song was thrown away)
  assert.ok(songStillFits(song, { ...song, captions: captionsOfScript(JSON.stringify({ title: "x", scenes: song.captions.map((caption) => ({ visual: "v", caption })) })) }));
  assert.deepEqual(captionsOfScript(""), []); assert.deepEqual(captionsOfScript("{bad"), []);
  assert.ok(read("app/routes/web.film.tsx").includes("captions: captionsOfScript(approvedTreatment)"));
  assert.equal(beatShown("Hard-hitting: 92 bpm, a low cello."), "92 bpm, a low cello.");
  assert.equal(cleanSongId("../../x"), ""); assert.equal(cleanSongId("0123456789abcdef"), "0123456789abcdef");
});

test("a kept song goes to the job of the account that made it, sung as it was heard", () => {
  const srv = read("app/lib/mv-own-song.server.ts");
  assert.ok(srv.includes("rec.shopId === shopId && !!rec.file && fs.existsSync(file)"), "another account's song is no song");
  assert.ok(srv.includes("ckSong: s.path, ckSongFit: s.path,") && srv.includes("{ filmSingVoice: false }") && srv.includes("{ filmFeatureVoices: [] }"));
  const page = read("app/routes/web.film.tsx");
  assert.ok(page.includes('tmpl.lipSyncSinger && !filmSongUrl && form.get("filmSongId") ? (await import("../lib/mv-own-song.server")).songForJob(shop.id,'));
  // (after the voices are put on the job, so that what was heard wins)
  assert.ok(page.indexOf(".songForJob(shop.id,") > page.indexOf("...(filmFeatureVoices.length ? { filmFeatureVoices } : {}),"));
  const q = read("app/lib/job-queue.server.ts");
  for (const k of ["ckSong", "ckSongFit", "ckSongKept", "ckSongVoice", "ckSongFeat", "ckFeatNames"]) assert.ok(q.includes(`${k}: payload.${k} as string | undefined`), k);
});

test("no picture is drawn before the song is said yes to, and a brought song skips the step", () => {
  const page = read("app/routes/web.film.tsx");
  assert.ok(page.includes('const songFirst = !!tmpl?.lipSyncSinger && songSource === "write";'));
  assert.ok(page.includes("else if (songFirst) askSong(tr2);") && page.includes("if (songFirst && !songJob.song) askSong(treatment); else if (songFirst && mvTidy && (wroteSet.current !== mvSet || wroteStar.current !== (artistPick || \"\"))) rewriteScenes(); else previewScenes();"));
  assert.ok(page.includes("onUse={() => previewScenes()}") && page.includes(".mm.is-song > :not(.sgs){display:none!important;}"));
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.includes("x.caption = ownCaps[i];") && eng.includes("!fullSong && !ownCaps"), "the writer cannot change a word of theirs");
  const route = read("app/routes/api.mv-song.tsx");
  assert.ok(route.includes("songOnly: true") && route.includes("mayMakeSong(shop.id)") && route.includes('}, { error: FAILED }, "song", { part: "song", title: str(sent.title, 120) });'));
  assert.ok(!/artistVoiceId:\s*str\(|voiceId.*form\.get/.test(route), "whose voice is never the page's word");
});

test("songs wait in a line of their own", async () => {
  process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "mv-song-")));
  const j = await import("../app/lib/script-jobs.server.ts");
  let free = () => {}; const held = new Promise<void>((r) => { free = r; });
  const song = async () => { await held; return new Response(JSON.stringify({ ok: 1 })); };
  for (let i = 0; i < 6; i++) j.startScriptJob(`s${i}`, "song", song, {}, "song");
  const script = j.startScriptJob("s0", "scenes", async () => new Response(JSON.stringify({ treatment: 1 })), {});
  for (let i = 0; i < 50 && j.scriptJobState("s0", script).state !== "done"; i++) await new Promise((r) => setTimeout(r, 10));
  assert.equal(j.scriptJobState("s0", script).state, "done", "six songs being sung hold up nobody's script");
  assert.equal(j.startScriptJob("s0", "song", song, {}, "song"), j.startScriptJob("s0", "song", song, {}, "song"), "one song at a time for an account");
  free(); await new Promise((r) => setTimeout(r, 30));
});

test("a room that was changed makes a new song, never the old video", () => {
  const ui = read("app/routes/web.film.tsx").replace(/\r\n/g, "\n");
  assert.match(ui, /if \(!roomMoved \|\| songSource !== "write"\) return;\s+setSeeds\(null\); setTreatment\(null\); songJob\.clear\(\)/);
  assert.ok(ui.includes('seeds && !roomMoved ? t("Open my video") : t("Make my song")'));
  const sig = ui.slice(ui.indexOf("const roomIs = "), ui.indexOf("const madeFrom"));
  for (const k of ["topic", "filmGenre", "mvSeconds", "mvStyle", "mvSound", "ownText", "artistPick", "castExtra", "featPick"]) assert.ok(sig.includes(k), k);
});

test("the small player brings its own look: over the storyboard nothing else does", () => {
  const s = read("app/components/film/SongStep.tsx"), p = s.slice(s.indexOf("export function SongPlayer"), s.indexOf("export function SongStep"));
  assert.ok(p.includes("{slim ? <style dangerouslySetInnerHTML={{ __html: SONG_CSS }} />"));
});

test("repairing a song is on the operator's bench only, until it has been heard", () => {
  const lab = read("app/routes/api.lab-song-repair.tsx"), lib = read("app/lib/song-repair.server.ts");
  assert.equal(lab.split("if (no) return no;").length - 1, 2, "both ways in are the admin's");
  assert.ok(lib.includes("export const MIN_REPAIR_MS = 3000;") && lib.includes('"mureka/api/song/edit"'));
  for (const f of ["app/routes/web.film.tsx", "app/components/film/SongStep.tsx", "app/routes/api.mv-song.tsx"]) assert.ok(!read(f).includes("remixBeat"), f); // (a part is a customer's since 2027-01-02; the new beat is not)
});

test("one line changed is one line sung again: which, where, and the words put back in their places", async () => {
  const { lineRuns, repairSpan, songLines, putLines } = await import("../app/lib/mv-own-song.ts");
  const was = ["Flour on the knuckles, key mine now", "My oven, my door, my dough", "Left at sunrise, dead on my feet", "Now sunrise lines up outside", "First tray cooling, no boss clock now", "Flip the sign, open, watch me", "Flour on the knuckles, key mine now", "My oven, my door, my dough"];
  const edit = (at: Record<number, string>) => was.map((l, i) => at[i] ?? l);
  assert.deepEqual(lineRuns(was, edit({ 4: "Name on the window, paint still wet", 5: "Whole block waiting, come and get it" })), [{ from: 4, to: 5 }]);
  assert.deepEqual(lineRuns(was, edit({ 1: "My keys, my door, my dough", 4: "Name on the window" })), [{ from: 1, to: 1 }, { from: 4, to: 4 }]);
  assert.deepEqual(lineRuns(was, edit({ 0: "FLOUR on the knuckles — key mine now!" })), [], "a comma is not sung");
  assert.equal(lineRuns(was, was.slice(1)), null, "a line more or less is another song");
  assert.equal(lineRuns(was, edit({ 0: "a b", 2: "c d", 4: "e f" })), null, "three places");
  assert.equal(lineRuns(was, edit({ 0: "a", 1: "b", 2: "c", 3: "d", 4: "e" })), null, "most of it");
  assert.equal(lineRuns(was, edit({ 3: "one two three four five six seven eight nine ten eleven twelve" })), null, "more than there is time for");
  // the real song, as it was heard (the repair he could not tell was 19.45–24.05)
  const t = [[9.78, 12], [12.38, 14.26], [14.58, 16.9], [17.2, 19.4], [19.54, 21.96], [22.16, 23.84], [24.18, 26.43], [26.79, 28.67]].map(([start, end]) => ({ start, end }));
  const s = repairSpan(t, { from: 4, to: 5 }, 30)!;
  assert.ok(s.from === 4 && s.to === 5 && Math.abs(s.start - 19.45) < 0.08 && Math.abs(s.end - 24.05) < 0.1, JSON.stringify(s));
  const one = repairSpan(t, { from: 1, to: 1 }, 30)!;
  assert.ok(one.to === 2 && one.end - one.start >= 3, "a short line takes the one after it along");
  const end = repairSpan(t, { from: 7, to: 7 }, 29)!;
  assert.ok(end.from <= 7 && end.to === 7 && end.end <= 29 && end.end - end.start >= 3);
  assert.equal(repairSpan(t.map((x, i) => (i === 3 ? null : x)), { from: 4, to: 5 }, 30), null, "a neighbour that was not heard: nobody knows where to cut");
  const caps = ["One line / Two line", "(instrumental)", "Three line", "Four line / Five line"];
  assert.deepEqual(songLines(caps), ["One line", "Two line", "Three line", "Four line", "Five line"]);
  assert.deepEqual(putLines(caps, null, ["One line", "TWO", "Three line", "Four line", "FIVE"]), ["One line / TWO", "(instrumental)", "Three line", "Four line / FIVE"]);
  assert.deepEqual(songLines(caps, [0, 3]), ["One line", "Two line", "Four line", "Five line"], "only what is sung");
  assert.deepEqual(putLines(caps, [0, 3], ["A", "B", "C", "D"]), ["A / B", "(instrumental)", "Three line", "C / D"]);
});
test("a repair never costs them the song they have", () => {
  const api = read("app/routes/api.mv-song.tsx"), lib = read("app/lib/song-repair.server.ts"), ui = read("app/components/film/SongStep.tsx"), film = read("app/routes/web.film.tsx");
  assert.ok(api.includes("songOf(shop.id, patchOf)"), "only a song of this account");
  assert.ok(api.includes("{ error: NOT_PATCHED }, \"song\""));
  assert.ok(lib.includes("Math.abs(came - seconds) > 0.6") && lib.includes("if (part >= 0.4) good = out;"), "its length and its new words are checked");
  assert.ok(ui.includes("t(\"Change just this part\")") && ui.includes("t(\"Sing the whole song again\")"));
  assert.ok(ui.includes("</> : !ready && !writing && !job.busy && treatment ? <button"), "no 'Make my song' under a song that is only being edited");
  assert.ok(film.includes("if (!(change && keptSong.current?.song)"), "the kept song stays while it is being changed");
});
