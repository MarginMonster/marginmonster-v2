/* TEXT STORIES (app/lib/text-story.ts) — the chat made safe, the phone it is drawn on, its clock, its sound, its price, its page. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TEXT_COGS, TEXT_LOOKS, TEXT_TOKENS, textAsk, textClock, textFilm, textSound, textStoryIn, wrapText } from "../app/lib/text-story.ts";
import { TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const RAW = { title: "TEST", name: "Landlord", clock: "11:52", msgs: [{ me: false, say: "Did the plumber come by today?" }, { me: true, say: "yeah he just finished" }, { me: false, say: "He just called me. {\\p1}He is stuck in traffic" }, { me: true, say: "then who was in my kitchen" }] };
test("a chat is made safe: at least two messages, a clock that is a clock, a name", () => {
  const s = textStoryIn(RAW)!;
  assert.equal(s.msgs.length, 4);
  assert.deepEqual(textStoryIn(JSON.stringify(s)), s);
  assert.equal(textStoryIn({ ...RAW, clock: "25:99" })!.clock, "11:52");
  assert.equal(textStoryIn({ ...RAW, name: "" })!.name, "Unknown");
  assert.equal(textStoryIn({ msgs: [{ me: true, say: "x" }] }), null);
  assert.equal(textStoryIn("nope"), null);
});
test("the clock only goes forward: dots before theirs, every key of mine, then the message", () => {
  const s = textStoryIn(RAW)!, c = textClock(s);
  assert.ok(c.at.every((t, i) => !i || t > c.at[i - 1]) && c.end > c.at[3]);
  assert.equal(c.typed.length, 2);
  assert.equal(c.typed[0].step.length, "yeah he just finished".length);
  assert.equal(c.dots[0], null, "the first is already there");
  assert.ok(c.dots[2] && c.dots[2][1] === c.at[2]);
  assert.ok(c.end < 40);
});
test("the phone is drawn: a member's words are never the drawing's commands, and no maker's mark is on it", () => {
  const { ass } = textFilm(textStoryIn(RAW)!);
  assert.ok(ass.includes("Style: T,Inter,") && ass.includes("Delivered") && ass.includes("}Read") && ass.includes("Landlord ›"));
  assert.ok(ass.includes("p1He is"), "the braces and slash of the words are gone");
  assert.ok(!/iphone|apple|imessage|android|whatsapp/i.test(ass));
  assert.ok(ass.split("\n").filter((l) => l.startsWith("Dialogue:")).every((l) => /^Dialogue: \d+,0:\d\d:\d\d\.\d\d,0:\d\d:\d\d\.\d\d,T,,0,0,0,,\{/.test(l)));
  assert.ok(fs.statSync(new URL("../public/fonts/Inter-Regular.otf", import.meta.url)).size > 100000, "its lettering is in the repository");
});
test("four phones, each its own: tails and a name in the middle, or round bubbles and a purple face — and a picture of each to pick by", () => {
  const all = TEXT_LOOKS.map(([look]) => textFilm(textStoryIn({ ...RAW, look })!).ass);
  assert.equal(new Set(all).size, 4);
  assert.ok(all[0].includes("Today 11:52 PM") && all[1].includes("return") && all[2].includes("?123") && !all[2].includes("Today") && !all[3].includes("return"));
  assert.equal(textStoryIn(RAW)!.look, "ios-dark"); assert.equal(textStoryIn({ ...RAW, look: "x" })!.look, "ios-dark");
  for (const [look] of TEXT_LOOKS) assert.ok(fs.statSync(new URL(`../public/texts/${look}.jpg`, import.meta.url)).size > 4000, look);
});
test("long messages wrap, short ones do not", () => { assert.equal(wrapText("ok").length, 1); assert.ok(wrapText("just the kitchen sink. took him like an hour though").length >= 2); });
test("its sound is a playable file as long as the film, and a scary one ends colder than a funny one", () => {
  const s = textStoryIn(RAW)!, c = textClock(s), a = textSound(s, c, "scary"), b = textSound(s, c, "funny");
  assert.equal(Buffer.from(a.slice(0, 4)).toString(), "RIFF");
  assert.ok(Math.abs((a.length - 44) / 2 / 44100 - c.end) < 0.01);
  const loud = (w: Uint8Array) => { const d = new DataView(w.buffer); let n = 0; for (let i = w.length - 44100; i < w.length - 1; i += 2) n += Math.abs(d.getInt16(i, true)); return n; };
  assert.ok(loud(a) > loud(b) * 2);
});
test("sold at our share; the writer keeps both adults, nothing sexual, no real people", () => {
  assert.ok(TEXT_TOKENS % 5 === 0 && 1 - TEXT_COGS / (TEXT_TOKENS * TOKEN_VALUE_ANNUAL) >= 0.3);
  const p = textAsk({ idea: 'a "late" bus', mood: "funny", lang: "French" });
  for (const w of ["Both are adults", "Nothing sexual", "no real people", "a 'late' bus", "in French", "FUNNY"]) assert.ok(p.includes(w), w);
  assert.ok(textAsk({ idea: "", mood: "scary", lang: "English" }).includes("Invent the idea"));
});
