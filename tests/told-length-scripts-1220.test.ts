/* A CAPTION IS NEVER CUT INSIDE A SENTENCE, IN ANY SCRIPT (app/lib/told-length.ts, 2026-12-20).
 *
 * A beta tester writing in Urdu: every caption of his window story stopped mid-sentence, and the narrator read it that
 * way. "ماں نے بس۔" ("Mother just."), "…اس کا سانس رک۔" ("his breath st-."), and the twist "وہ کبھی اُس کی تھی۔"
 * ("it was ever his") had lost its "never" (نہیں). Three faults in the cutter, none of them Urdu's alone:
 *  · a word with a vowel mark (اُس) counted as two, so his captions counted long (Hindi's vowel signs, worse);
 *  · a sentence ended only at . ! ? and a clause only at "," — never at ۔ ؟ । 。 or ، — so it found nowhere to cut;
 *  · so it cut at a word and added ".".
 * Now a word keeps its marks, sentences end at their own script's marks, and a caption too long loses whole sentences
 * (or whole clauses) from its end, never part of one. English is counted and cut as before.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cutToWords, sentenceEnds, toldBand, toldOff, toldWords, trimToldLong } from "../app/lib/told-length.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// His window story (7 scenes, about 28 seconds), as he saw it: each line held to 13 counted words.
const SEEN = [
  "اُس نے بعد میں بتایا کہ کھٹکھٹانے کی آواز نے اُسے۔",
  "پہلے اُس نے سوچا یہ صرف ہوا ہے، شیشے سے بارش ٹکرا۔",
  "پھر اُسے یاد آیا کہ اُس کا کمرہ چوتھی منزل پر۔",
  "تین منٹ وہ ساکت بیٹھا رہا۔ پھر اُس نے خود کو مجبور۔",
  "اُس نے بھاری پردہ ایک جھٹکے سے پیچھے کھینچ دیا۔ شیشہ بالکل۔",
  "اُس نے سکون کی سانس لی اور مسکرا دیا۔ پھر مسکراہٹ ختم۔",
  "جو مسکراہٹ شیشے میں رہ گئی تھی، وہ کبھی اُس کی تھی۔",
];
// …and the same lines as a writer writes them, the words the cut lost put back.
const WINDOW = [
  "اُس نے بعد میں بتایا کہ کھٹکھٹانے کی آواز نے اُسے آدھی رات کو جگا دیا۔",
  "پہلے اُس نے سوچا یہ صرف ہوا ہے، شیشے سے بارش ٹکرا رہی ہے۔",
  "پھر اُسے یاد آیا کہ اُس کا کمرہ چوتھی منزل پر ہے۔ کھڑکی کے باہر کوئی چھجا نہیں۔",
  "تین منٹ وہ ساکت بیٹھا رہا۔ پھر اُس نے خود کو مجبور کیا اور کھڑکی کی طرف بڑھا۔",
  "اُس نے بھاری پردہ ایک جھٹکے سے پیچھے کھینچ دیا۔ شیشہ بالکل خالی تھا۔",
  "اُس نے سکون کی سانس لی اور مسکرا دیا۔ پھر مسکراہٹ ختم ہو گئی، مگر شیشے میں نہیں۔",
  "جو مسکراہٹ شیشے میں رہ گئی تھی، وہ کبھی اُس کی تھی ہی نہیں۔",
];

test("a word keeps its vowel marks: Urdu and Hindi are counted as they are said", () => {
  assert.equal(toldWords("اُس"), 1);
  assert.equal(toldWords("اُسے"), 1);
  // the lines he saw were each counted 13, the cap; they are 11 and 12 words — one a space
  assert.deepEqual(SEEN.map((l) => toldWords(l)), [11, 12, 11, 12, 12, 12, 12]);
  for (const l of [...SEEN, ...WINDOW]) assert.equal(toldWords(l), l.split(" ").length, l);
  // Hindi's vowel signs are marks too: "खिड़की" (window) is one word, not three
  assert.equal(toldWords("खिड़की"), 1);
  assert.equal(toldWords("रात के तीन बजे खिड़की पर किसी ने दस्तक दी।"), 10);
  // English is counted as before
  assert.equal(toldWords("He counted five open doors — and didn't breathe."), 8);
  assert.equal(toldWords("\"Don't open it,\" her brother whispered. Nobody moved."), 8);
});

test("his window story: every caption ends on a whole sentence, and the twist keeps its never", () => {
  // the cap film-engine.server.ts puts on each caption of a 7-scene, 28-second story
  const most = Math.round(toldBand(7, 28).high * 1.1);
  assert.equal(most, 13);
  const cut = WINDOW.map((c) => cutToWords(c, most));
  assert.deepEqual(cut, [
    WINDOW[0], // one sentence, no clause to end at: kept whole, a little long
    "پہلے اُس نے سوچا یہ صرف ہوا ہے۔", // at the Urdu comma, ended with the Urdu full stop
    "پھر اُسے یاد آیا کہ اُس کا کمرہ چوتھی منزل پر ہے۔",
    "تین منٹ وہ ساکت بیٹھا رہا۔",
    "اُس نے بھاری پردہ ایک جھٹکے سے پیچھے کھینچ دیا۔",
    "اُس نے سکون کی سانس لی اور مسکرا دیا۔",
    WINDOW[6], // the twist: whole
  ]);
  assert.ok(cut[6].endsWith("کی تھی ہی نہیں۔"), "'…was never his' — never 'was ever his'");
  for (const c of cut) assert.ok(!SEEN.includes(c), c);
  assert.ok(cut.every((c) => c.endsWith("۔")), "an Urdu full stop, never a '.' added after a cut word");
});

test("Urdu: his other two films' cuts ('Mother just.', 'his breath st-', 'a pale hand … th-') end on whole sentences", () => {
  const mother = "رات کو مایا نے بتایا کہ دیوار بہت ٹھنڈی ہے اور کوئی اس کے پیچھے سانس لیتا ہے۔ ماں نے بس مسکرا کر بات ٹال دی۔";
  assert.equal(cutToWords(mother, 21), "رات کو مایا نے بتایا کہ دیوار بہت ٹھنڈی ہے اور کوئی اس کے پیچھے سانس لیتا ہے۔");
  const breath = "بابا نے دروازہ کھولا تو کمرہ برف کی طرح ٹھنڈا تھا۔ اور دروازہ کھولتے ہی اُن کا سانس رک گیا۔";
  assert.equal(cutToWords(breath, 16), "بابا نے دروازہ کھولا تو کمرہ برف کی طرح ٹھنڈا تھا۔");
  assert.equal(cutToWords(breath, 20), breath);
  const hand = "بچی نے سرگوشی کی، اور دیوار پر پالا اترنے لگا۔ اور اندھیرے سے ایک زرد ہاتھ نے کمبل اُس کے اوپر سے کھینچ لیا۔";
  assert.equal(cutToWords(hand, 21), "بچی نے سرگوشی کی، اور دیوار پر پالا اترنے لگا۔");
  // the Urdu question mark ends a sentence; so does "!"
  const knock = "کیا تم نے وہ آواز سنی؟ وہ پھر سے دستک دے رہا ہے!";
  assert.equal(cutToWords(knock, 8), "کیا تم نے وہ آواز سنی؟");
  assert.equal(cutToWords(knock, 13), knock);
});

test("an Urdu story still long at the end loses whole sentences, and keeps its ending", () => {
  const story = [WINDOW[2], WINDOW[4], WINDOW[5]];
  // three scenes picked at 12 seconds: 11 words a scene, 33 in all — these are 50
  assert.deepEqual(toldOff(story, 12), { short: false, at: [0, 1, 2], words: 50, want: 33 });
  const t = trimToldLong(story, 12);
  assert.deepEqual(t, [
    "پھر اُسے یاد آیا کہ اُس کا کمرہ چوتھی منزل پر ہے۔",
    WINDOW[4],
    "پھر مسکراہٹ ختم ہو گئی، مگر شیشے میں نہیں۔", // the last caption keeps its last sentence
  ]);
  assert.ok(t.reduce((a, c) => a + toldWords(c), 0) <= 33 * 1.1);
});

test("Hindi: a sentence ends at the danda, and a cut ends with one", () => {
  const knock = "रात के तीन बजे खिड़की पर किसी ने दस्तक दी। वह चौथी मंज़िल पर रहता था। बाहर कोई छज्जा नहीं था।";
  assert.equal(toldWords(knock), 21);
  assert.equal(cutToWords(knock, 16), "रात के तीन बजे खिड़की पर किसी ने दस्तक दी। वह चौथी मंज़िल पर रहता था।");
  assert.equal(cutToWords(knock, 8), "रात के तीन बजे खिड़की पर किसी ने दस्तक दी।", "a first sentence too long stays whole");
  const curtain = "उसने भारी पर्दा एक झटके में पीछे खींचा, और शीशे के उस पार कोई नहीं था, सिर्फ़ बारिश थी।";
  assert.equal(cutToWords(curtain, 12), "उसने भारी पर्दा एक झटके में पीछे खींचा।");
  assert.equal(cutToWords(curtain, 16), "उसने भारी पर्दा एक झटके में पीछे खींचा, और शीशे के उस पार कोई नहीं था।");
  // never a full stop after the danda ("…हैं।.")
  assert.equal(cutToWords("माँ ने कहा कि यह सिर्फ़ पुराने घर की आवाज़ें हैं। लेकिन उस रात दीवार और भी ठंडी हो गई।", 16), "माँ ने कहा कि यह सिर्फ़ पुराने घर की आवाज़ें हैं।");
  // the double danda ends one too
  const verse = "बस एक रात और॥ फिर दरवाज़ा अपने आप बंद हो गया।";
  assert.deepEqual(sentenceEnds(verse).map((e) => verse.slice(0, e).trim()), ["बस एक रात और॥", verse]);
});

test("Chinese: a sentence ends at 。！？ with no space after it, and a caption is never wiped out", () => {
  // (Chinese is never counted against a length — toldOff leaves it alone — but a cut keeps whole sentences)
  const doors = "他数了五扇开着的门。门后面有东西。他没有呼吸。";
  assert.equal(cutToWords(doors, 2), "他数了五扇开着的门。门后面有东西。", "before: '.' — the whole caption gone");
  assert.equal(cutToWords(doors, 1), "他数了五扇开着的门。");
  assert.equal(cutToWords("他慢慢地推开门，走进黑暗的房间，听见有人在哭，却什么也看不见。", 3), "他慢慢地推开门，走进黑暗的房间，听见有人在哭。");
  const who = "“谁在那里？”她小声问。没有人回答！";
  assert.equal(cutToWords(who, 1), "“谁在那里？”", "the closing quote stays with its question");
  assert.equal(cutToWords(who, 2), "“谁在那里？”她小声问。");
  assert.deepEqual(toldOff([doors, who]).at, []);
});

test("English: counted and cut as before — whole sentences, a clause that keeps 60%, the ending kept", () => {
  const E = [
    "At three in the morning the phone at the front desk rang once. Omar picked it up and heard only breathing. The light for room nine glowed red on the old switchboard, steady and patient.",
    "Room nine had been empty since the summer. Omar took the flashlight and walked the length of the walkway. Behind the thin curtain a warm orange light was burning, and somebody was moving.",
    "She counted the doors on the fourth floor twice, and both times there was one more than the plans showed — a narrow grey door with no number on it.",
    "Mei waited by the window until the knocking stopped. Then she pulled back the heavy curtain, slowly, and the glass was completely empty.",
    "\"Don't open it,\" her brother whispered. Nobody moved. Somewhere below them, a door that had been locked for years swung quietly open.",
    "Was that a knock? Daniel held his breath and listened! The house answered with nothing but the rain on the gutters and the hum of the old fridge.",
  ];
  assert.deepEqual(E.map((c) => toldWords(c)), [35, 33, 29, 23, 22, 28]);
  // what today's cutter gives, unchanged
  assert.equal(cutToWords(E[0], 13), "At three in the morning the phone at the front desk rang once.");
  assert.equal(cutToWords(E[0], 26), "At three in the morning the phone at the front desk rang once. Omar picked it up and heard only breathing.");
  assert.equal(cutToWords(E[1], 20), "Room nine had been empty since the summer. Omar took the flashlight and walked the length of the walkway.");
  assert.equal(cutToWords(E[2], 10), "She counted the doors on the fourth floor twice.");
  assert.equal(cutToWords(E[2], 20), "She counted the doors on the fourth floor twice, and both times there was one more than the plans showed.");
  assert.equal(cutToWords(E[3], 26), E[3]);
  assert.equal(cutToWords(E[3], 13), "Mei waited by the window until the knocking stopped.");
  assert.equal(cutToWords(E[4], 6), "\"Don't open it,\" her brother whispered.");
  assert.equal(cutToWords(E[4], 8), "\"Don't open it,\" her brother whispered. Nobody moved.");
  assert.equal(cutToWords(E[5], 6), "Was that a knock?");
  assert.equal(cutToWords(E[5], 10), "Was that a knock? Daniel held his breath and listened!");
  // …and where it used to cut at a word, the sentence now stays whole
  assert.equal(cutToWords(E[3], 8), "Mei waited by the window until the knocking stopped.", "was: 'Mei waited by the window until the knocking.'");
  // …but only while it is a little long (at most half again the cap): 29 words at 16 ends at its clause that fits
  assert.equal(cutToWords(E[2], 16), "She counted the doors on the fourth floor twice.", "no clause keeps 60% of 16, and 29 is too long to keep whole");
  assert.equal(cutToWords(E[2], 20), "She counted the doors on the fourth floor twice, and both times there was one more than the plans showed.");
  // a number ends no sentence, and no clause
  assert.equal(cutToWords("The house was 3.5 miles from the road. Nobody lived there. The lights were on.", 12), "The house was 3.5 miles from the road. Nobody lived there.", "was: 'The house was 3. 5 miles…'");
  assert.equal(cutToWords("The plane climbed past 2,500 feet and the lights in the cabin went out. Nobody screamed.", 10), "The plane climbed past 2,500 feet and the lights in the cabin went out.", "was: 'The plane climbed past 2.'");
  // (at 9 its 15 counted words are over half again the cap: a word cut, which still never splits "2,500")
  assert.equal(cutToWords("The plane climbed past 2,500 feet and the lights in the cabin went out. Nobody screamed.", 9), "The plane climbed past 2,500 feet and the.");
  // a comma inside the quotes still ends a clause, as before
  assert.equal(cutToWords(E[4], 4), "\"Don't open it.");
  // the story's last cut is as before: whole sentences, its ending kept
  assert.deepEqual(trimToldLong(E.slice(0, 3), 12), [
    "At three in the morning the phone at the front desk rang once.",
    "Room nine had been empty since the summer.",
    E[2],
  ]);
});

test("wired: the cap and the last cut are the ones the told writer runs", () => {
  const eng = fs.readFileSync(path.join(root, "app", "lib", "film-engine.server.ts"), "utf8");
  assert.ok(eng.includes("const most = Math.round(toldBand(list.length, opts.toldSecs).high * 1.1);"));
  assert.ok(eng.includes("const cut = cutToWords(c, most);"));
  assert.ok(eng.includes("const cut = trimToldLong(said, opts.toldSecs);"));
});

test("a run-on first sentence is held to half again its cap — the paid length — in any script", () => {
  const most = Math.round(toldBand(7, 28).high * 1.1); // 13
  const words = (s: string) => toldWords(s);
  // English, no punctuation until the end: was kept whole (43 words for a 13-word cap)
  const road = "The old man walked down the long road past the dark trees and the empty houses and the broken fence and the silent church and then he saw the light in the window of the house where he was born so many years ago when the town was still alive.";
  const a = cutToWords(road, most);
  assert.ok(words(a) <= Math.ceil(most * 1.5), a);
  assert.equal(a, "The old man walked down the long road past the dark trees and.");
  // its comma comes too early to keep 60%, and too early to keep a third: the word cut, ending with "."
  const night = "At night, the old man walked down the long road past the dark trees and the empty houses until he saw a light in the window.";
  assert.equal(words(night), 26);
  const b = cutToWords(night, most);
  assert.ok(words(b) <= most && b.endsWith("."), b);
  assert.ok(b.startsWith("At night, the old man walked"), b);
  // Urdu: one sentence chained with اور, no comma, ending ۔ — held to the cap, ending with ۔
  const chain = "وہ رات کو اٹھا اور کھڑکی کی طرف گیا اور پردہ ہٹایا اور باہر دیکھا اور وہاں کوئی کھڑا تھا اور اُس کی طرف دیکھ رہا تھا۔";
  assert.ok(words(chain) > Math.ceil(9 * 1.5));
  const c = cutToWords(chain, 9);
  assert.ok(words(c) <= Math.ceil(9 * 1.5), c);
  assert.ok(c.endsWith("۔") && !c.endsWith(".۔"), c);
  // Hindi और chain: ends with the danda
  const hi = "वह रात को उठा और खिड़की की तरफ़ गया और पर्दा हटाया और बाहर देखा और वहाँ कोई खड़ा था और उसकी तरफ़ देख रहा था।";
  const d = cutToWords(hi, 9);
  assert.ok(words(d) <= Math.ceil(9 * 1.5) && d.endsWith("।"), d);
  // a little long is still kept whole (his WINDOW[0]: 15 words at 13)
  assert.equal(cutToWords(WINDOW[0], most), WINDOW[0]);
});

test("an ellipsis ends a sentence, and spaced dots end none", () => {
  const waited = "He waited… Then the door opened slowly and a hand reached through the gap toward the light switch on the wall. Nobody was there.";
  assert.equal(cutToWords(waited, 13), "He waited…");
  assert.deepEqual(sentenceEnds(waited).map((e) => waited.slice(0, e).trim()), ["He waited…", "He waited… Then the door opened slowly and a hand reached through the gap toward the light switch on the wall.", waited]);
  const dots = "... and then . . . nothing at all happened in the house ... and the door opened.";
  assert.deepEqual(sentenceEnds(dots), [dots.length], "one sentence: no end at a lone spaced dot");
  assert.ok(!cutToWords(dots, 8).endsWith(" ."), cutToWords(dots, 8));
});

test("a clause cut ends with its sentence's own script's full stop, not the first one in the caption", () => {
  // an English line quoting Hindi keeps "."
  const greet = "He bowed low to the old woman at the gate, and said the only word he knew in her language, and she smiled at him.";
  assert.equal(cutToWords(greet, 10), "He bowed low to the old woman at the gate.");
  const quoted = "She whispered नमस्ते। to the empty room and the cold air, and the long dark hall, and nothing in it answered her.";
  const q = cutToWords(quoted, 4);
  assert.ok(!q.endsWith("।।"), q);
  // an Urdu line whose only stop is ؟ ends a clause cut with ۔, never "."
  const ask = "کیا تم نے وہ آواز سنی جو رات کو کھڑکی سے آئی، اور پھر دروازے سے، اور پھر سیڑھیوں سے، اور پھر ہمارے کمرے کے اندر سے؟";
  const r = cutToWords(ask, 12);
  assert.ok(r.endsWith("۔"), r);
  assert.ok(!r.endsWith("."), r);
});
