/* THE SONG IS MADE IN THE ROOM (the owner, 2027-01-01, walking the Music room): heard before the rest is set up, never lost by leaving, the
 * star in the middle, the other movies' cat while anything is made. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { packRoomSong, readRoomSong, ROOM_SONG_MS } from "../app/lib/mv-room-kept.ts";

const read = (p: string) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const page = read("app/routes/web.film.tsx"), house = read("app/components/film/HorrorHouse.tsx");
const setup = { topic: "I counted on me", genre: "rap", pace: "", seconds: 30, aspect: "9:16", lyrics: "off", artist: "/avatars/omar_0.jpg", artistGender: "m", singVoice: false, customArtists: [], cast: [], feat: [], style: "trap", lang: "en", sound: "", set: "studio", own: "", ask: "[1]" } as const;
const tr = { title: "Keys", scenes: [{ visual: "a", caption: "b" }, { visual: "c", caption: "d" }] };
const where = "/web/film?room=music&way=studio", now = 1_800_000_000_000;
const back = (o: Record<string, unknown>, at = now) => readRoomSong(packRoomSong({ where, setup, ...o } as never, at), now);

test("a song left at any point is found again where it was", () => {
  assert.equal(back({ state: "writing" })?.state, "writing");
  assert.equal(back({ state: "written", treatment: tr })?.state, "written");
  const s = back({ state: "singing", treatment: tr, job: "a".repeat(24), ask: "[1]" });
  assert.equal(s?.state, "singing"); assert.equal(s?.job, "a".repeat(24)); assert.equal(s?.setup.style, "trap"); assert.equal(s?.ask, "[1]");
  const r = back({ state: "ready", treatment: tr, song: { id: "b".repeat(16), url: "/renders/x.mp3", seconds: 30 }, captions: ["b", "d"], yes: true });
  assert.equal(r?.state, "ready"); assert.equal(r?.yes, true); assert.deepEqual(r?.captions, ["b", "d"]);
});
test("what is broken, old or not ours is not put back", () => {
  assert.equal(back({ state: "writing" }, now - ROOM_SONG_MS - 1), null);
  assert.equal(readRoomSong("nonsense", now), null); assert.equal(readRoomSong(null, now), null);
  assert.equal(readRoomSong(packRoomSong({ state: "writing", where: "https://elsewhere.test/", setup } as never, now), now), null);
  assert.equal(back({ state: "singing", job: "a".repeat(24) }), null, "no words: nothing to sing");
  assert.equal(back({ state: "singing", treatment: tr, job: "../x" })?.state, "written", "a bad ticket: sung again from its words");
  assert.equal(back({ state: "ready", treatment: tr, song: { url: "https://x.test/a.mp3" }, captions: [] })?.state, "written");
});
test("the room: the song first, the steps after it only once one is picked", () => {
  assert.ok(page.includes("partsBar={mvTabs} held={mvHeld || undefined}") && house.includes("if (held) return <>{held}{shelfFilms}</>;"));
  assert.ok(page.includes("onClick={makeRoomSong}") && page.includes("yes={songOpen} onUse={useRoomSong} onNew={newRoomSong}"));
  assert.ok(page.includes("length={mvParts ? null : mvLength || roomLength}"), "the length is the song's, in its step — once");
});
test("another place keeps the very song: only the pictures are written again", () => {
  assert.ok(page.includes("scenes: was.scenes.map((x, i) => ({ ...x, visual: tr2.scenes[i]?.visual || x.visual }))"));
  assert.ok(page.includes("setMvSet(v); if (!songJob.song) setTreatment(null);"));
});
test("a ticket that has just landed is not 'done' (the page took the old words for the new)", () => {
  assert.ok(read("app/components/film/useScriptJob.ts").includes("(!!main.data?.scriptJob && taken.current !== main.data)"));
});
test("the star stands in the middle, and the cat is there while things are made", () => {
  assert.ok(read("app/components/film/GenreHall.tsx").includes("3: [50, 20, 80]"));
  assert.ok(page.includes('mode="scenes"') && read("app/components/film/SongStep.tsx").includes('mode={writing ? "words" : newVoice ? "voice" : "song"}'));
});
test("the Archive shows a song being made, to its own account only", async () => {
  const j = await import("../app/lib/script-jobs.server.ts");
  let go: (r: Response) => void = () => {};
  const id = j.startScriptJob("shop-a", "song", () => new Promise<Response>((r) => { go = r; }), {}, "song", { part: "song", title: "Keys" });
  assert.deepEqual(j.songsBeingMade("shop-a").map((x) => [x.id, x.part, x.title]), [[id, "song", "Keys"]]);
  assert.deepEqual(j.songsBeingMade("shop-b"), []);
  go(new Response("{}")); await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(j.songsBeingMade("shop-a"), []);
  assert.ok(read("app/routes/web.archive.tsx").includes("for (const s of songsBeingMade(shop.id)) cookingCards.push("));
});

test("back with a song whose scenes were drawn: its button opens them, and draws again only when something they are drawn from changed", () => {
  const ui = read("app/routes/web.film.tsx");
  assert.ok(ui.includes("draft.song.made.id === songJob.song.id;"), "only the scenes of this very song");
  assert.ok(ui.includes("const drawnReady = drawnMine && !!drawnAs && drawnAs === drawnFrom;"));
  const from = ui.slice(ui.indexOf("const drawnFrom = "), ui.indexOf("const drawnStep"));
  for (const k of ["topic", "filmGenre", "artistPick", "castExtra", "featPick", "mvSet", "mvAspect", "pacePick", "scenes", "filmProps", "outfits", "mvDress"]) assert.ok(from.includes(k), k);
  assert.ok(ui.includes("    if (drawnReady) { openDrawn(); return; }\n    const go = room ? roomStart(room, roomPick) : null;"));
  assert.ok(ui.includes("drawnReady || seeds && !roomMoved"), "the button says what it does");
  assert.ok(ui.includes("{draft && !seeds && !mvTidy && !drawnReady && !lyricOn"), "an older video is not offered over the one being made");
});
test("a song left while it is being changed comes back with the song it was", async () => {
  const { packRoomSong, readRoomSong } = await import("../app/lib/mv-room-kept.ts");
  const setup = { topic: "x", genre: "rap", pace: "", seconds: 30, aspect: "9:16", lyrics: "off", artist: "", artistGender: "m", singVoice: false, customArtists: [], cast: [], feat: [], style: "", lang: "", sound: "", set: "", own: "", ask: "" } as never;
  const song = { id: "a".repeat(16), url: "/renders/a.mp3", seconds: 30 }, job = "b".repeat(24), base = { where: "/web/film?room=music&way=musicvideo", setup, treatment: { scenes: [{}] }, job };
  const back = readRoomSong(packRoomSong({ ...base, state: "singing", song, captions: ["one"] }, 1000), 2000);
  assert.ok(back && back.state === "singing" && back.job === job && (back.song as { id: string }).id === song.id && back.captions?.[0] === "one");
  const first = readRoomSong(packRoomSong({ ...base, state: "singing" }, 1000), 2000);
  assert.ok(first && first.state === "singing" && !first.song);
});
test("song, then video: one switch, and the video's part is every control it had", () => {
  const ui = read("app/routes/web.film.tsx"), at = ui.indexOf("const mvTabs = ");
  assert.ok(at > 0 && ui.slice(at, at + 1200).includes("disabled={!songIn}"), "the video opens once there is a song");
  assert.ok(ui.includes('const songIn = songSource === "upload" ? !!filmSongUrl : songOpen;'), "theirs or ours");
  assert.ok(ui.includes('partNow !== "song" ? null'), "nothing of the video is held back in its own part");
  const video = ui.slice(ui.indexOf("  const roomMusic = "), ui.indexOf("  const songLinesNote"));
  for (const k of ["hv-mv-dress", "hv-mv-lyrics", "hv-mv-where", "hv-mv-cut", "hv-mv-props", "<LengthFoot shape={mvShape} engines={roomEngines} engineNote={t(\"The engine is the AI that films your video. 1080p is sharper and costs more.\")} pickTag={t(\"Recommended\")} t={t} />"]) assert.ok(video.includes(k), `${k}: asked for four times, never without it again`);
});
test("what is still needed is said before the button, and the button is locked until it is there", () => {
  const ui = read("app/routes/web.film.tsx"), at = ui.indexOf("hv-picked mk-need"), cta = ui.indexOf("onClick={makeRoomSong} disabled={!!beatBusy} aria-disabled={!topic.trim()}"); // (2027-01-02: it looks locked, and the tap leads to the box that is missing)
  assert.ok(at > 0 && cta > at, "the line stands above the button");
  assert.ok(ui.slice(at, cta).includes("t(\"Still needed:\")"));
});

test("ONE SCENE IS A SONG: a ten-second video in a genre that cuts slow (country) is one scene, and its hook is sung (the country walk)", () => {
  const api = fs.readFileSync("app/routes/api.mv-song.tsx", "utf8");
  assert.ok(api.includes('if (scenes.length < 1) return json({ error: "Write the words first." }, { status: 400 });'), "one scene is let through");
  assert.ok(!api.includes("scenes.length < 2"), "the two-scene floor is gone");
  const step = fs.readFileSync("app/components/film/SongStep.tsx", "utf8");
  assert.ok(step.includes('n === 1 ? t("1 line") : t("{n} lines", { n })'), "one line is said as one line");
});
