/* THE BEAT CREATOR (beat-maker.ts, BeatMaker.tsx, api.mv-beat.tsx) — the owner, 2027-01-02: "This needs to feel like a BEAT CREATOR,
 * fully unique" · "can we make it to where a common civilian understands". What is pinned: plain words only, a picture for every
 * instrument, a beat asked for with no voice on it, and the page's picker left as it is for everyone but the operator. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BEAT_FEELS, BEAT_HAS_MAX, BEAT_OWN_MAX, BEAT_SPEEDS, BEAT_THINGS, beatNote, beatPrompt, beatStart, beatThings, cleanPick } from "../app/lib/beat-maker.ts";

const read = (f: string) => fs.readFileSync(f, "utf8");
const KINDS = ["rap", "pop", "rock", "rnb", "country", "latin", "afro", "kpop", "desi", "reggae", "arabic", "electronic"];

test("plain words: nothing on the buttons is a producer's word", () => {
  const shown = [...BEAT_FEELS, ...BEAT_SPEEDS, ...BEAT_THINGS].map((x) => x.label).join(" | ");
  assert.doesNotMatch(shown, /\b(bpm|808|tempo|sub|hi-?hats?|synth|reverb|key of|minor|major|half-?time|swing|stem|loop)\b/i);
  assert.equal(BEAT_FEELS.length, 6);
  assert.deepEqual(BEAT_SPEEDS.map((s) => s.key), ["slow", "medium", "fast"]);
});

test("every instrument has its photograph", () => {
  for (const x of BEAT_THINGS) assert.ok(fs.statSync(`public/music-page/inst/i-${x.key}.jpg`).size > 2000, x.key);
  assert.equal(new Set(BEAT_THINGS.map((x) => x.key)).size, BEAT_THINGS.length);
});

test("every kind of song starts from a beat of its own, its own instruments first", () => {
  for (const g of KINDS) {
    const s = beatStart(g), list = beatThings(g);
    assert.ok(s.has.length >= 1 && s.has.length <= BEAT_HAS_MAX, g);
    assert.equal(list.length, BEAT_THINGS.length, g);
    assert.equal(new Set(list.map((x) => x.key)).size, BEAT_THINGS.length, g);
    for (const k of s.has) assert.ok(list.findIndex((x) => x.key === k) < 8, `${g}: ${k} is on the first screen`);
  }
  assert.notDeepEqual(beatStart("rap"), beatStart("country"));
  assert.deepEqual(beatStart("no such kind"), beatStart("pop"));
});

test("what comes from a page is put right", () => {
  const p = cleanPick({ feel: "evil", has: ["guzheng", "guzheng", "kazoo", "erhu", "bass", "drums"], speed: "warp", own: 'rain\n"on a roof" {x} ' + "z".repeat(300) }, "rap");
  assert.equal(p.feel, beatStart("rap").feel);
  assert.deepEqual(p.has, ["guzheng", "erhu", "bass"]);
  assert.equal(p.speed, beatStart("rap").speed);
  assert.ok(p.own.length <= BEAT_OWN_MAX);
  assert.doesNotMatch(p.own, /["{}\n]/);
  assert.deepEqual(cleanPick("nonsense", "pop"), beatStart("pop"));
  assert.deepEqual(cleanPick({ has: [] }, "pop").has, []);
});

test("a hard rapper can have a Chinese beat: the note and the ask both carry what was tapped", () => {
  const pick = cleanPick({ feel: "hype", has: ["guzheng", "erhu", "bass"], speed: "fast", own: "rain on a tin roof" }, "rap");
  const note = beatNote(pick);
  assert.ok(note.length <= 200);
  assert.match(note, /guzheng/);
  assert.match(note, /erhu/);
  assert.match(note, /fast tempo/);
  assert.match(note, /rain on a tin roof/);
  const ask = beatPrompt({ genreLabel: "Rap / Hip-Hop", style: "trap: 140 bpm half-time, rapped vocals with attitude", pick });
  assert.match(ask, /guzheng/i);
  assert.match(ask, /erhu/i);
  assert.match(ask, /trap/, "the style's own name survives the singing being left out");
  assert.match(ask, /Instrumental only: no vocals/);
  assert.doesNotMatch(ask, /rapped vocals/);
});

test("the beat is the operator's to make until he says: the route refuses anyone else, and the page keeps the picker", () => {
  const route = read("app/routes/api.mv-beat.tsx");
  assert.ok(route.indexOf("isAdminEmail(who.account.email)") > 0 && route.indexOf("isAdminEmail(who.account.email)") < route.indexOf("startScriptJob("), "refused before anything is made");
  assert.ok(route.indexOf("mayMakeBeat(") < route.indexOf("startScriptJob("), "counted before it is queued");
  assert.match(route, /"beat", async \(\) => json\(\{ beat: \{ url: `\/renders\/\$\{paced\(await beatToDisk\(prompt\)\)\}` \} \}\), \{ error: FAILED \}, "song"\)/);
  const page = read("app/routes/web.film.tsx");
  assert.match(page, /const mvDeckNode = d\.leanAdmin \? \(\s*<BeatMaker /);
  assert.match(page, /\) : \(\s*<StyleDeck genre/);
  assert.match(page, /onChange=\{\(m, n\) => \{ setBeatMade\(m\); setMvSound\(n\); try \{/, "what is tapped is the song's sound");
  // (and a made beat outlives a refresh: it is kept on the device)
  assert.ok(page.includes('window.localStorage.setItem("mm-beat-v1", JSON.stringify({ at: Date.now(), made: m, note: n }))'));
});

test("the beat's file is one the site serves, and it is trimmed with a soft end", () => {
  const server = read("app/lib/beat-maker.server.ts");
  assert.match(server, /`beat-\$\{id\}\.mp3`/);
  assert.match(server, /afade=t=out/);
  assert.match(server, /google\/lyria-3/);
  assert.match(server, /is_instrumental: true/);
  assert.match(read("app/routes/renders.$file.tsx"), /\^\[a-zA-Z0-9_-\]\+\\\.\(mp4\|mp3\|/);
});

test("the creator says what is true: the song is sung over this very recording (beat-combine)", () => {
  const ui = read("app/components/film/BeatMaker.tsx");
  assert.match(ui, /Your song is sung over this exact beat\./);
  assert.match(ui, /<style dangerouslySetInnerHTML=\{\{ __html: BEAT_MAKER_CSS \}\} \/>/);
});

/* ── 2027-01-02, from his own use of it ─────────────────────────────────────────────────────────────────────────────────────── */
import { BEAT_OPS, OP_SAID, beatFileOk, cleanOps, cleanSay, editPrompt, opsFilter, voicesAsked } from "../app/lib/beat-maker.ts";
import { MV_LENGTH_USE, MV_SECONDS } from "../app/lib/mv-pace.ts";

test("VOICES IN A BEAT: asked for, they are in it — and the ask no longer forbids them ('I tried to add demonic voices')", () => {
  for (const own of ["demonic voices", "a church choir", "whispers", "monks chanting", "a crowd"]) assert.ok(voicesAsked(own), own);
  for (const own of ["rain", "vinyl crackle", "sirens", ""]) assert.ok(!voicesAsked(own), own);
  const pick = cleanPick({ feel: "scary", has: ["bass"], speed: "slow", own: "demonic voices whispering" }, "rap");
  const ask = beatPrompt({ genreLabel: "Rap", pick });
  assert.match(ask, /heard clearly all the way through it: demonic voices whispering/);
  assert.doesNotMatch(ask, /no voices|no choir|no humming|Instrumental only/);
  assert.match(ask, /No lead singer, no rapping, no sung or spoken lyrics/);
  assert.ok(ask.indexOf("demonic voices") < ask.indexOf("The feeling:"), "what they typed comes first");
  // (nothing typed about voices: the beat is asked for with none, as before)
  assert.match(beatPrompt({ genreLabel: "Rap", pick: cleanPick({ own: "rain" }, "rap") }), /Instrumental only: no vocals/);
});

test("THE SAME BEAT, CHANGED: a change is made to the recording being heard ('it made a totally different beat')", () => {
  assert.deepEqual([...BEAT_OPS], ["harder", "softer", "bass", "faster", "slower"]);
  assert.deepEqual(cleanOps(["harder", "harder", "nope", "bass"]), ["harder", "bass"]);
  assert.deepEqual(cleanOps(["harder", "softer"]), ["softer"], "one that undoes another takes its place");
  assert.deepEqual(cleanOps(["faster", "bass", "slower"]), ["bass", "slower"]);
  for (const o of BEAT_OPS) { assert.ok(OP_SAID[o]); assert.ok(opsFilter([o]).endsWith("alimiter=limit=0.95"), "a ceiling, so nothing clips"); }
  assert.equal(opsFilter([]), "alimiter=limit=0.95");
  assert.match(opsFilter(["faster"]), /atempo=1\.08/);
  assert.equal(cleanSay('  heavier\n drums "now" {x}  '), "heavier drums now x");
  const ask = editPrompt({ genreLabel: "Rap", pick: cleanPick({}, "rap"), say: "heavier drums" });
  assert.ok(ask.startsWith("The same beat as this recording, the same groove, tempo and melody"));
  assert.match(ask, /heavier drums/);
  const server = read("app/lib/beat-maker.server.ts"), route = read("app/routes/api.mv-beat.tsx");
  assert.ok(server.includes("audio_url: `${base}/renders/${name}`"), "the engine is handed the recording itself");
  assert.ok(server.includes("if (!beatFileOk(name) || !fs.existsSync(src))"), "only a beat of ours");
  assert.ok(route.includes('if (intent === "edit")') && route.includes("beatEditToDisk({ from, ops, say,"));
  assert.ok(route.indexOf("isAdminEmail(who.account.email)") < route.indexOf('if (intent === "save")'), "the operator's, every intent");
  const ui = read("app/components/film/BeatMaker.tsx");
  assert.ok(ui.includes('f.append("intent", "edit"); f.append("from", take.url);'), "the page sends the beat it is playing");
  assert.ok(ui.includes('t("Changes are made to the beat you are hearing, one on top of the last.")'));
  assert.ok(ui.includes('t("Undo")'));
});

test("a beat's file name is ours or it is refused", () => {
  assert.ok(beatFileOk("beat-1798883012908-a1b2c3d4e5f6.mp3"));
  for (const bad of ["../x.mp3", "beat-1-a.mp3", "song-1798883012908-a1b2c3d4e5f6.mp3", "beat-1798883012908-a1b2c3d4e5f6.mp3/../../x", "beat-1798883012908-ZZZZZZZZ.mp3"]) assert.ok(!beatFileOk(bad), bad);
});

test("NAMED AND SAVED: a beat gets its spot in the Archive under its name", () => {
  const server = read("app/lib/beat-maker.server.ts"), route = read("app/routes/api.mv-beat.tsx"), ui = read("app/components/film/BeatMaker.tsx");
  assert.ok(server.includes('type: "AUDIO", status: "PENDING", title,') && server.includes('kind: "beat", section: "creator"'));
  assert.ok(server.includes("if (there) { await db.asset.update("), "saved twice, it is one entry");
  assert.ok(route.includes('if (!name) return json({ error: "Give your beat a name first." }, { status: 400 });'));
  assert.ok(ui.includes('t("Name your beat")') && ui.includes('t("Save to Archive")'));
});

test("THE PICKER: three places and a pop-up to fill them, each instrument with a sample to hear, the cat while it is made", () => {
  const ui = read("app/components/film/BeatMaker.tsx");
  assert.ok(ui.includes('t("Pick up to 3 instruments")') && ui.includes("createPortal("));
  assert.ok(ui.includes("<HelpurrBar pct={pct} small />"));
  for (const x of BEAT_THINGS) assert.ok(fs.existsSync(`public/music-page/inst/s-${x.key}.mp3`), `${x.key} can be heard`);
  assert.ok(ui.includes("grid-auto-rows:max-content"), "the pop-up's rows keep their height");
});

test("THE SET-UP, IN ORDER: two choices, how long near the top with what it is for, the beat before the words", () => {
  const ui = read("app/routes/web.film.tsx");
  for (const s of MV_SECONDS) assert.ok((MV_LENGTH_USE[s] || "").length > 12, `${s} s says what it is for`);
  assert.ok(ui.includes('t("Make me a song")') && ui.includes('t("I have a song")'));
  assert.ok(!ui.includes('t("I have the lyrics")') && !ui.includes('data-src="lyrics"'), "the third card is gone");
  const at = (x: string) => { const i = ui.indexOf(x); assert.ok(i > 0, x); return i; };
  const kind = at('<span className="mk-sub">{t("What kind of song?")}</span>'), len = at('<p className="mk-len-use" aria-live="polite">{t(MV_LENGTH_USE[mvSeconds] || "")}</p>');
  const beat = at('{d.leanAdmin ? t("Your beat") : t("Pick a style")}'), words = at('<div className="mk-words" role="group"'), make = at('className="mk-make" onClick={makeRoomSong}');
  assert.ok(kind < len && len < beat && beat < words && words < make, "kind, length, beat, lyrics, then the button");
  assert.ok(ui.includes('className={`mk-drop${filmSongUrl ? " is-in" : ""}${songBusy ? " is-busy" : ""}${songDrag ? " is-over" : ""}`}') && ui.includes('t("Upload your song")'), "a real box to drop a song in");
  assert.ok(ui.includes('t("{star} is the one singing on camera. Choose the voice you hear:"'), "who sings, said plainly");
  const house = read("app/components/film/HorrorHouse.tsx");
  assert.ok(house.includes('{room.kind === "music" && wing === "studio" ? <div className="fh-undertip">'), "the tips stand under the stage");
});
