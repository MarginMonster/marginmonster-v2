// EVERY SONG HAS ITS SPOT IN THE ARCHIVE (the owner, 2027-01-01: "every song needs a spot in archive for customers homie").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readSongSetup, sungCaptions } from "../app/lib/mv-own-song.ts";

const read = (f: string) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const setup = { topic: "a barber who made it", genre: "rap", pace: "fast", seconds: 30, aspect: "16:9", lyrics: "bold", artist: "/a.jpg", artistGender: "f", singVoice: true, customArtists: [{ img: "/c.jpg", name: "C" }], cast: [{ img: "/b.jpg", name: "B" }], feat: ["/b.jpg"], style: "trap", lang: "en", sound: "tuba riff", set: "studio", own: "line one\nline two", ask: "[]" };

test("what the room was set to comes back exactly, as an object or as text", () => {
  assert.deepEqual(readSongSetup(setup), setup);
  assert.deepEqual(readSongSetup(JSON.stringify(setup)), setup);
});

test("anything that is not a room is no room, and a damaged one is only ever the shapes the builder expects", () => {
  for (const bad of [null, "", "{bad", "[]", 7, {}, { ...setup, genre: "" }, { ...setup, seconds: 0 }, { ...setup, seconds: 9999 }]) assert.equal(readSongSetup(bad), null);
  const odd = readSongSetup({ ...setup, aspect: "3:7", cast: [{ name: "no picture" }, null, { img: "/ok.jpg" }], feat: [1, "/x"], singVoice: "yes", artist: 5 });
  assert.equal(odd?.aspect, "9:16"); assert.deepEqual(odd?.cast, [{ img: "/ok.jpg", name: "" }]);
  assert.deepEqual(odd?.feat, ["/x"]); assert.equal(odd?.singVoice, false); assert.equal(odd?.artist, "");
});

test("the words kept with a song are the ones that are sung", () => {
  assert.deepEqual(sungCaptions(["a", "b", "c"], [0, 2]), ["a", "c"]);
  assert.deepEqual(sungCaptions(["a", "b"], null), ["a", "b"]); assert.deepEqual(sungCaptions(["a", ""], [1]), ["a", ""]);
  assert.ok(read("app/components/film/SongStep.tsx").includes("kept.includes(i)"));
  assert.match(read("app/routes/api.mv-song.tsx"), /beatShown, readSongSetup, sungCaptions \} = await/);
});

test("a song is put on the shelf the moment it is made, and a video's own song once only", () => {
  const api = read("app/routes/api.mv-song.tsx"), srv = read("app/lib/mv-own-song.server.ts"), pipe = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(api.lastIndexOf("await archiveSong(") > api.indexOf("keepSong({ shopId"), "kept first, then shelved");
  assert.ok(api.indexOf("await archiveSong(") > api.indexOf("keepSong({ ...same"), "…and a repaired one too");
  assert.match(srv, /type: "AUDIO", status: "PENDING"/);
  assert.match(srv, /bodyJson: \{ contains: path\.basename\(o\.file\) \}[\s\S]{0,120}if \(!there\) await archiveSong\(o\)/);
  assert.ok(pipe.includes("if (!opts.songOnly && !opts.songUrl"), "not a track they brought themselves");
});

test("only the shop's own song opens, and the Archive shows its words and the way to its video", () => {
  const srv = read("app/lib/mv-own-song.server.ts"), arch = read("app/routes/web.archive.tsx"), film = read("app/routes/web.film.tsx");
  assert.ok(srv.includes("where: { id: assetId, shopId, type: \"AUDIO\" }"));
  assert.ok(arch.includes("/web/film?room=music&song=${viewer.id}") && arch.includes("viewer.lyrics"));
  assert.ok(film.includes("songToOpen(shop.id, askedSong)") && film.includes("songJob.adopt(o.song)"));
});

test("what a song was made from is kept on the disk that survives a release", () => {
  // (the live site, 2027-01-01: "Make the video" on a saved song opened an empty room — its record had gone with the last release)
  const src = fs.readFileSync(new URL("../app/lib/mv-own-song.server.ts", import.meta.url), "utf8");
  const mount = /mountPath: \/app\/(\S+)/.exec(fs.readFileSync(new URL("../render.yaml", import.meta.url), "utf8"))![1];
  const dir = [.../const DIR = \(\) => path\.join\(process\.cwd\(\), ([^)]+)\)/.exec(src)![1].matchAll(/"([^"]+)"/g)].map((m) => m[1]).join("/");
  assert.ok(dir.startsWith(mount + "/"), `${dir} is not on ${mount}`);
  assert.ok(fs.readFileSync(new URL("../app/routes/web.archive.tsx", import.meta.url), "utf8").includes("!!songOf(shop.id, body.songId)"), "the button is there only while it works");
});
