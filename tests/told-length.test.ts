/* A TOLD STORY IS AS LONG AS ITS WORDS (app/lib/told-length.ts, 2026-12-12).
 *
 * 57 seconds chosen (six scenes at 9.5 s), 43.9 made: the narration was 116 words — 19 a scene — where the pace the
 * Length is quoted at is 26. The writer's captions are now counted, and sent back once when the story is a tenth off.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOLD_CAPTION_WORDS, TOLD_SCENE_WORDS, TOLD_WORDS_HIGH, TOLD_WORDS_LOW, takeToldFit, toldFitAsk, toldOff, toldWords } from "../app/lib/told-length.ts";
import { NARRATOR_PACE, SHOT_SECONDS, secondsFor } from "../app/lib/film-length.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const words = (n: number, w = "word") => `${Array.from({ length: n }, () => w).join(" ")}.`;

test("the number: 26 words a scene is the pace the Length is quoted at", () => {
  // the film that ran short: 116 words in 43.092 s with its 0.8 s tail → 2.74 words a second
  const rate = 116 / (43.092 - 0.8);
  assert.ok(Math.abs(rate - 2.74) < 0.01);
  // …and a scene is quoted at 9.5 s: 26 words
  assert.equal(Math.round(SHOT_SECONDS.narrated * rate), TOLD_SCENE_WORDS);
  assert.equal(secondsFor("narrated", 6), 57);
  // the range the writer is asked for is a tenth either side, and says why
  assert.ok(TOLD_WORDS_LOW >= TOLD_SCENE_WORDS * 0.9 && TOLD_WORDS_HIGH <= Math.ceil(TOLD_SCENE_WORDS * 1.1));
  assert.ok(TOLD_CAPTION_WORDS.includes("24 to 29 words") && TOLD_CAPTION_WORDS.includes("COUNT them"));
  // a slow narrator is quoted at its own pace for the SAME words: nothing here depends on the voice
  assert.ok(Object.values(NARRATOR_PACE).every((s) => s > SHOT_SECONDS.narrated));
});

test("words are counted as a voice says them", () => {
  assert.equal(toldWords("He counted five open doors — and didn't breathe."), 8);
  assert.equal(toldWords("  "), 0);
  assert.equal(toldWords(null), 0);
});

test("a story a tenth off its words has its short captions sent back; one within a tenth is left alone", () => {
  // the film that was wrong: six captions, 116 words
  const film = [19, 20, 19, 20, 19, 19].map((n) => words(n));
  const off = toldOff(film);
  assert.deepEqual({ short: off.short, at: off.at, words: off.words, want: off.want }, { short: true, at: [0, 1, 2, 3, 4, 5], words: 116, want: 156 });
  // within a tenth: nothing, whatever one caption is
  assert.deepEqual(toldOff([26, 22, 28, 26, 27, 25].map((n) => words(n))).at, []);
  assert.deepEqual(toldOff([24, 24, 24, 24, 24, 24].map((n) => words(n))).at, []);
  // short overall: only the captions under the range go back
  assert.deepEqual(toldOff([26, 12, 27, 14, 25, 15].map((n) => words(n))).at, [1, 3, 5]);
  // long overall: only those over it
  const long = toldOff([36, 27, 35, 28, 34, 26].map((n) => words(n)));
  assert.ok(!long.short);
  assert.deepEqual(long.at, [0, 2, 4]);
  // what cannot be counted in words is left alone; so is nothing at all
  assert.deepEqual(toldOff(["他数了五扇开着的门。", "门后面有东西。", "他没有呼吸。"]).at, []);
  assert.deepEqual(toldOff([]).at, []);
  assert.deepEqual(toldOff([words(26), ""]).at, []);
});

test("the one request shows every caption, marks the ones to rewrite, and keeps a sign-off", () => {
  const ask = toldFitAsk([words(19), words(26)], [0], { short: true, keepEnd: "Sleep tight." });
  assert.ok(ask.includes("1. [TOO SHORT — 19 words] word word") && ask.includes("\n2. word word"));
  assert.ok(ask.includes("never a new event, a new character, a new fact") && ask.includes("in the language it is written in, in the same person and tense"));
  assert.ok(ask.includes('The last caption still ends with exactly these words: "Sleep tight."'));
  assert.ok(ask.includes("exactly 2 entries"));
  assert.ok(toldFitAsk([words(40)], [0], { short: false }).includes("[TOO LONG — 40 words]"));
});

test("a rewrite is taken only when it is nearer, still a caption, and only where one was asked", () => {
  const was = [words(19), words(26), words(18)];
  // taken
  assert.deepEqual(takeToldFit(was, [0, 2], [words(26, "now"), "", words(25, "now")]), [words(26, "now"), was[1], words(25, "now")]);
  // not asked for, empty, far outside the range, no nearer, not a list: as written
  assert.deepEqual(takeToldFit(was, [0], [words(26, "now"), words(26, "now"), words(26, "now")]), [words(26, "now"), was[1], was[2]]);
  assert.deepEqual(takeToldFit(was, [0, 2], ["", "", words(60, "now")]), was);
  assert.deepEqual(takeToldFit([words(24)], [0], [words(29, "now")]), [words(24)]);
  assert.deepEqual(takeToldFit(was, [0, 2], null), was);
  // a number or a mark the answer kept is taken off
  assert.equal(takeToldFit(was, [0], [`1. [TOO SHORT — 19 words] ${words(26, "now")}`])[0], words(26, "now"));
  // the sign-off stays
  const end = `${words(15)} Sleep tight.`;
  assert.deepEqual(takeToldFit([end], [0], [words(26, "now")], { keepEnd: "Sleep tight." }), [end]);
  // (one caption is a one-scene story: its band is 16-22 words)
  assert.equal(takeToldFit([end], [0], [`${words(18, "now")} Sleep tight.`], { keepEnd: "Sleep tight." })[0], `${words(18, "now")} Sleep tight.`);
});

test("wired: the writer is asked for the range, and a told story's words are counted once", () => {
  const eng = read("app", "lib", "film-engine.server.ts");
  assert.ok(eng.includes("written to be READ ALOUD: ${toldCaptionWords(scenes, opts.toldSecs)}. Plain, vivid, concrete storytelling"));
  assert.ok(!eng.includes("about 25-35 words"));
  assert.ok(eng.includes("if (narrated && storyFormat && process.env.TOLD_LENGTH_FIT !== \"off\") {"));
  assert.ok(eng.includes("const next = takeToldFit(written, off.at, (JSON.parse(raw) as { lines?: unknown }).lines, { keepEnd: signoff, secs: opts.toldSecs });"));
  // counted BEFORE the creature's name is taken out, so a rewrite is unnamed too
  assert.ok(eng.indexOf("const off = toldOff(written, opts.toldSecs);") < eng.indexOf("caption: unnameThreat(s.caption, n, as)"));
});
