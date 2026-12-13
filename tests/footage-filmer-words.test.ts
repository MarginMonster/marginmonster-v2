/* THE ONE FILMING — SILENT BY DEFAULT, AND ONLY WORDS A REAL PERSON WOULD SAY (2026-12-13).
 * The owner: the speaking cameramen are "wildly fucked… not realistic"; of "is someone supposed to be there" with a
 * woman plainly in the corridor: "Why in the fuck would that be perceived as real"; of "oh", "nope", "no no no": "No one
 * is going to say nonono or oh or nope. swears are appropriate or just running." */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filmerLineCheck, filmerLines, filmerManner, ideaGivesWords, FILMER_MOST_WORDS } from "../app/lib/filmer-words.ts";
import { TAKE_MOODS, takeActing, takeLines, FILM_VOICE_MAN, FILM_VOICE_WOMAN, TAKE_ACTED } from "../app/lib/take.ts";
import { codeMoment } from "../app/lib/footage-film.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("DROPPED: the exact line the owner heard, the stock noises, questions about what is seen, stage words, long lines", () => {
  for (const bad of ["is someone supposed to be there", "Is someone supposed to be there?", "oh —", "oh", "nope.", "no no no", "No, no, no.", "Oh. No, no, no.", "What was that?", "what is that", "Is that her?", "Who's there?", "Wait. What is that?", "Look at this.", "There's someone in the corner", "[gasps]", "*shaky breath*", "Okay so I'm going to go down there and see what that noise was"]) {
    assert.equal(filmerLineCheck(bad, { seen: true }).keep, false, bad);
  }
  assert.match((filmerLineCheck("is someone supposed to be there") as { reason: string }).reason, /should be there/);
});

test("KEPT: a real swear, or words to somebody really there; a shouted question only BEFORE anything is seen", () => {
  for (const good of ["What the fuck.", "Holy shit.", "Jesus Christ.", "Oh my god.", "fuck — go go go", "Mike. Mike, get in the car.", "Get out!", "Happy birthday, buddy!"]) {
    const v = filmerLineCheck(good, { seen: true });
    assert.equal(v.keep, true, good);
    assert.equal(v.text, good.replace(/["“”]/g, "'"), "exactly those words");
  }
  assert.equal(filmerLineCheck("Who's in my house?", { seen: false }).keep, true);
  assert.equal(filmerLineCheck("Who's in my house?", { seen: true }).keep, false);
  assert.ok(FILMER_MOST_WORDS <= 6);
});

test("SILENT BY DEFAULT: no words in the idea → nothing voiced; words in it → ONE line, exactly as written", () => {
  assert.equal(ideaGivesWords("my roommate is standing in the hallway at 3am staring at me"), false);
  assert.equal(ideaGivesWords("a figure stands over the bed"), false);
  assert.equal(ideaGivesWords("dad yells \"get out!\" from the doorway"), true);
  assert.equal(ideaGivesWords("she swears and runs"), true);
  const lines = [{ at: 3.2, text: "Holy shit." }, { at: 8.6, text: "Get out!" }];
  assert.deepEqual(filmerLines(lines, { allowed: false }).kept, []);
  assert.equal(filmerLines(lines, { allowed: false }).dropped.length, 2);
  const one = filmerLines(lines, { allowed: true, foundAt: 2 });
  assert.deepEqual(one.kept, [{ at: 3.2, text: "Holy shit." }], "one utterance at most");
  assert.match(one.dropped[0].reason, /one utterance/);
  // the bad line among good ones is dropped, the next good one kept
  assert.deepEqual(filmerLines([{ at: 3, text: "is someone supposed to be there" }, { at: 6, text: "What the fuck." }], { allowed: true, foundAt: 2 }).kept.map((l) => l.text), ["What the fuck."]);
  // a radio passes as it is
  assert.equal(filmerLines([{ at: 0.2, text: "Unit four, TEST call.", radio: true as const }], { allowed: false }).kept.length, 1);
  // the voiced take is gated: the card's lines are not said under no words
  const srv = src("../app/lib/take.server.ts");
  assert.ok(srv.includes('filmerLines(all, { allowed: ideaGivesWords(words.idea), foundAt: TAKE_OPENS_SECONDS - trimmed })'));
  assert.ok(takeLines({ says: ["", ""], asks: "found" }).length === 0);
});

test("HOW IT IS SAID: one plain tag or none — never a shaky breath, never breathing heavily; plain, steady voices", () => {
  for (const m of TAKE_MOODS) for (const idea of ["", "she whispers"]) {
    const t = takeActing(0, 2, m, idea);
    assert.ok(!/shaky breath|breathing heavily/.test(t) && (t.match(/\[/g) || []).length <= 1, `${m}: ${t}`);
  }
  assert.equal(filmerManner("scared", "a man in the hall"), "[quietly]");
  assert.equal(filmerManner("scared", "she whispers his name"), "[whispering]");
  for (const v of [FILM_VOICE_MAN, FILM_VOICE_WOMAN, TAKE_ACTED]) assert.ok(v.stability >= 0.5 && v.style <= 0.2, v.voice);
  assert.deepEqual([FILM_VOICE_MAN.voice, FILM_VOICE_WOMAN.voice], ["Roger", "Rachel"]);
  assert.ok(!src("../app/lib/take.ts").includes("[shaky breath]") && !src("../app/lib/take.ts").includes("[breathing heavily]"));
});

test("THE RECORD: every line's words, start, voice and manner, every drop with why — in meta.voice and ?timing", () => {
  const srv = src("../app/lib/take.server.ts");
  assert.ok(srv.includes("rec.lines.push({ at: l.at, text: l.text, voice:") && srv.includes("rec.dropped.push(...gate.dropped);"));
  assert.ok(srv.includes("        voice: said,\n") && srv.includes("        figure,\n"));
  assert.ok(src("../app/lib/footage-film.server.ts").includes("voice: m.said, figure: m.figure"));
  assert.ok(src("../app/lib/house-take.server.ts").includes("voice: { lines: [], dropped: [], fixed: true },"), "a fixed camera: nobody filming");
  const page = src("../app/routes/web.archive.tsx");
  assert.ok(page.includes("timing, motion, take, dress, castCheck, steps, rollLog, widened, figure, voice, moments, threat, sightings, script }") && !page.includes("direction: undefined"));
});

test("a moment directed in code says nothing", () => {
  const m = codeMoment({ camera: "phone", kind: "scare", place: "A TEST hallway.", thing: "a TEST pale woman", moments: [{ n: 1, line: "She stands at the end of the hall.", seconds: 8 }] } as never, 0) as { says?: unknown[] };
  assert.deepEqual(m.says, []);
});
