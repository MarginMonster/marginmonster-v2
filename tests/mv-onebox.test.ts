/* ONE BOX FOR THE WORDS — the owner, 2027-01-02: "either putting your lyrics, or typing a sentence and we add the rest. I made a song
 * with \"yo what up\" and it came out as just a bunch of broken ai English… With hints of course \"Type a hook or idea if you don't
 * have a song and tap write the rest\" with rerolls" · "intelligent writing system that will write unique songs based on what's put in". */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const page = fs.readFileSync("app/routes/web.film.tsx", "utf8"), eng = fs.readFileSync("app/lib/film-engine.server.ts", "utf8"), sheet = fs.readFileSync("app/components/film/StyleDeck.tsx", "utf8");

test("one box: a hook or an idea is written into a song, a whole song pasted in is sung as typed", () => {
  assert.ok(page.includes('placeholder={t("Type a hook or an idea. Or paste your whole song.")} onChange={(e) => takeBox(e.target.value)}'));
  // (his wording, kept to one line: the box and the button under it say the rest)
  assert.ok(page.includes(`t("No song yet? Type a hook or an idea, then tap Write the rest.")`), "the hint, as he worded it");
  // the two-way switch is gone from the top: it shows only once there is a song's worth of lines to choose about
  assert.ok(!page.includes('t("Write them for me")}</b><small>{t("Say what it\'s about.'));
  assert.ok(page.includes('{boxLines >= 4 ? (<>') && page.includes('onClick={() => boxOwn(true)}><b>{t("Sing my words")}</b>') && page.includes('onClick={() => boxOwn(false)}><b>{t("Write the rest")}</b>'));
});

test("one line is never \"the whole song\": a few words are written around, not sung as they are", () => {
  assert.ok(page.includes("const n = lyricLinesOf(v).length, own = n < 2 ? false : boxChose.current ?? n >= 4;"));
  assert.ok(page.includes(': t("Write the rest")}</b>'), "the button says Write the rest");
});

test("the writer keeps what they typed: a hook stays word for word, an idea is what the song is about", () => {
  assert.ok(eng.includes("${ownAsk || songShape}${ownAsk ? \"\" : THEIR_START} Return EXACTLY"));
  assert.match(eng, /those words ARE in the song, word for word and in their spelling and slang/);
  assert.match(eng, /\("yo what up"\) are a voice to write in and a line to open on, never the subject/);
  // (the first live try wrote a new hook instead of the one typed — an earlier song had used it, and "be different" won)
  assert.match(eng, /WHEN IN DOUBT THEY ARE LYRICS/);
  assert.match(eng, /a hook they typed is THE hook even when an earlier song used it/);
});

test("rerolls: the sheet they read can be written again, with a word on what should change", () => {
  assert.ok(sheet.includes('{t("Write them again")}</button>') && sheet.includes("onRewrite(say.trim())"));
});
