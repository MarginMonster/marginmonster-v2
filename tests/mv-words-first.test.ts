/* THE WORDS, THEN THE BEAT, THEN THE SONG — the owner, 2027-01-02: "Most people will want to secure the lyrics before putting it to a beat
 * also right?" · of the style pills "fucking cheap and terrible" → "Do B" (the player) · "hitting Kpop but with English selected plays
 * Korean song" → a sample is a beat, with nobody singing on it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BEATS, beatOf } from "../app/lib/mv-beats.ts";

const read = (p: string) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const craft = read("app/lib/mv-songcraft.ts"), ui = read("app/routes/web.film.tsx"), deck = read("app/components/film/StyleDeck.tsx"), step = read("app/components/film/SongStep.tsx"), kit = read("app/components/film/MusicKit.tsx");

test("every style of every kind of song has its own beat to hear, its tempo, its line and its shape", () => {
  const block = craft.slice(craft.indexOf("export const SUBGENRES"), craft.indexOf("\n};", craft.indexOf("export const SUBGENRES")));
  const want: string[] = [];
  let g = "";
  for (const line of block.split("\n")) { g = line.match(/^ {2}([a-z]+): \[/)?.[1] || g; const k = line.match(/\{ key: "([a-z0-9]+)"/)?.[1]; if (k) want.push(`${g}-${k}`); }
  assert.ok(want.length > 55);
  assert.deepEqual(Object.keys(BEATS).sort(), [...want].sort());
  for (const id of want) {
    const b = BEATS[id], [genre, key] = id.split("-"), x = beatOf(genre, key);
    assert.ok(b.line && b.bpm >= 60 && b.bpm <= 190 && /^[1-9]{24}$/.test(b.wave), id);
    assert.ok(fs.statSync(`public/beats/b-${id}.mp3`).size > 60_000, `${id} can be heard`);
    assert.ok(fs.existsSync(`public/music-page/p-${x.scene}.jpg`) && (!x.moves || fs.existsSync(`public/music-page/p-${x.scene}.mp4`)), `${id} has its picture`);
  }
});
test("no sample is in a language: a kind of song picks, a style plays its beat", () => {
  assert.ok(!kit.includes("new Audio") && deck.includes("new Audio(`/beats/b-${genre}-${k}.mp3"));
});
test("what we write is read and changed before a note is sung; their own lyrics are sung at once", () => {
  const at = ui.indexOf("else if (songRoom && !ownOn) { setTreatment(tr2); keepRoomSong({ state: \"written\"");
  assert.ok(at > 0 && at < ui.indexOf("else if (songFirst) askSong(tr2);"), "the written words wait for a yes");
  assert.ok(step.includes("if (sheet && treatment && !job.song && !job.busy && !writing) return (") && deck.includes("disabled={!!wait} aria-disabled={none} onClick={() => { if (none) { document.getElementById(\"sgs-words\")?.focus(); return; } onSing(); }}"));
  // (the operator's beat creator — BeatMaker.tsx — sits in the same place, with its own line on what to do in it)
  assert.ok(ui.includes("sheet={{ deck: mvDeckNode, ...(d.leanAdmin ? { hint: t(\"Tap what you want to hear\") } : {}), onSing: singWords, onRewrite: wordsAgain"));
});
test("a beat picked after the words were written is the beat that is sung", () => {
  const sing = ui.slice(ui.indexOf("const singWords = "), ui.indexOf("const wordsAgain = "));
  assert.ok(sing.includes("wroteBeat.current === beatPicked") && sing.includes("subgenreOf(filmGenre, mvStyle)?.sound") && sing.includes("...(beat ? { beat } : {})"));
  assert.ok(read("app/routes/api.mv-song.tsx").includes('str(form.get("beat"), 600)'), "a style's whole description reaches the producer");
});
