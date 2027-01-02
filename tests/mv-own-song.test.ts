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
  assert.ok(page.includes("else if (songFirst) askSong(tr2);") && page.includes("if (songFirst && !songJob.song) askSong(treatment); else if (songFirst && mvTidy && wroteSet.current !== mvSet) rewriteScenes(); else previewScenes();"));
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
  for (const f of ["app/routes/web.film.tsx", "app/components/film/SongStep.tsx", "app/routes/api.mv-song.tsx"]) assert.ok(!read(f).includes("song-repair"), f);
});
