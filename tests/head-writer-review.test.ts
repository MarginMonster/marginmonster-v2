// THE HEAD WRITER'S ANSWER, AGAINST THE REVIEW OF 12-19 (head-writer-1, 2, 3, 4, 8, 10): a line goes where the answer puts
// it and is never lost, the creature keeps only the lines it already had, an empty answer silences nothing, and an unnamed
// figure is named the creature only where it is not said of somebody named.
import test from "node:test";
import assert from "node:assert/strict";
import { takeHeadWriter, nameTheUnnamed } from "../app/lib/head-writer.ts";

const cast = ["DANIEL", "MEI", "THE KEEPER"];
const W = "Laundromat at night: a row of dryers, a folding table, a big front window";
type Shot = { visual: string; where: string; caption: string; tone?: string; secs?: number };
const take = (scenes: Shot[], shots: unknown[]) => takeHeadWriter(scenes, { problems: [], shots }, cast, { lean: true, creatures: ["THE KEEPER"] }).scenes as Shot[];
const ans = (s: Shot, o: Partial<{ speaker: string; line: string; visual: string }> = {}) => ({ visual: s.visual, where: s.where, speaker: (/^([^:]+):/.exec(s.caption) || [])[1] || "", line: s.caption.replace(/^[^:]+:\s*/, ""), ...o });

test("head-writer-1: a line the creature already has moves WITH its picture", () => {
  const s: Shot[] = [
    { visual: "Medium: DANIEL folds a towel.", where: W, caption: "DANIEL: Last load, finally." },
    { visual: "Wide: THE KEEPER stands still at the dark end of the row of dryers, half hidden.", where: W, caption: "THE KEEPER: Meiii...", tone: "a dry rasp" },
    { visual: "Close on MEI's face: she freezes, eyes wide.", where: W, caption: "MEI: Daniel. Did you hear that?" },
  ];
  const got = take(s, [ans(s[0]), { visual: "Wide: at the dark end of the row, one dryer door creaks open by itself.", where: W, speaker: "", line: "" }, ans(s[1])]);
  assert.equal(got[2].caption, "THE KEEPER: Meiii...");
  assert.equal(got[2].tone, "a dry rasp");
  assert.equal(got[1].caption, "");
});

test("head-writer-10: a creature's turn tucked into a person's line is no line for the person — and no new line for the creature", () => {
  const s: Shot[] = [
    { visual: "Medium: DANIEL folds a towel.", where: W, caption: "DANIEL: Last load, finally." },
    { visual: "Close on MEI: she folds a towel, humming.", where: W, caption: "MEI: Hey, did you shut that one?" },
  ];
  const got = take(s, [ans(s[0]), ans(s[1], { line: "Mei? THE KEEPER: Come outside." })]);
  assert.equal(got[1].caption, "MEI: Hey, did you shut that one?");
  // (…but the speaker's own name in front of a line is taken off it)
  const own = take(s, [ans(s[0]), ans(s[1], { line: "MEI: Did you shut that one?" })]);
  assert.equal(own[1].caption, "MEI: Did you shut that one?");
});

test("head-writer-4: a line moved to a silent shot is said there, and the shot it left is silent", () => {
  const s: Shot[] = [
    { visual: "Medium: DANIEL folds a towel.", where: W, caption: "DANIEL: Last load, finally." },
    { visual: "Close on MEI: she folds a towel, humming.", where: W, caption: "MEI: Hey, did you shut that one?" },
    { visual: "Wide: a dryer door in the row swings open by itself.", where: W, caption: "" },
    { visual: "Close on MEI: she stares at the open dryer, towel frozen in her hands.", where: W, caption: "" },
  ];
  const got = take(s, [ans(s[0]), ans(s[1], { speaker: "", line: "" }), ans(s[2]), ans(s[3], { speaker: "MEI", line: "Hey, did you shut that one?" })]);
  assert.deepEqual(got.map((x) => x.caption), ["DANIEL: Last load, finally.", "", "", "MEI: Hey, did you shut that one?"]);
});

test("head-writer-8: an empty entry is no answer — the shot keeps its line", () => {
  const s: Shot[] = [
    { visual: "Medium: DANIEL folds a towel.", where: W, caption: "DANIEL: Last load, finally." },
    { visual: "Close on MEI: she folds a towel, humming.", where: W, caption: "MEI: Hey, did you shut that one?" },
  ];
  assert.equal(take(s, [ans(s[0]), null])[1].caption, "MEI: Hey, did you shut that one?");
  assert.equal(take(s, [ans(s[0]), {}])[1].caption, "MEI: Hey, did you shut that one?");
});

test("head-writer-3: a picture swapped under a line that stays keeps how the line is said; a silent beat keeps no stale seconds", () => {
  const s: Shot[] = [
    { visual: "Medium: DANIEL folds a towel.", where: W, caption: "DANIEL: Last load, finally." },
    { visual: "Close on MEI: she folds a towel, humming.", where: W, caption: "MEI: Daniel. The window.", tone: "sharp, frightened whisper" },
    { visual: "Close on MEI: she stops folding and stares at the big front window, eyes wide.", where: W, caption: "", secs: 4 },
  ];
  const got = take(s, [ans(s[0]), ans(s[1], { visual: s[2].visual }), ans(s[2], { visual: s[1].visual })]);
  assert.equal(got[1].caption, "MEI: Daniel. The window.");
  assert.equal(got[1].tone, "sharp, frightened whisper");
  assert.equal(got[1].secs, undefined);
  assert.equal(got[2].caption, "");
  assert.equal(got[2].tone, undefined);
});

test("head-writer-2: an unnamed figure is named the creature — never one said of somebody named", () => {
  const out = nameTheUnnamed([
    { visual: "Wide: DANIEL freezes as a tall figure steps out from behind the last dryer." },
    { visual: "Wide through the front window: on the dark sidewalk outside is a pale figure, still, facing the glass." },
    { visual: "Close on MEI's face. Behind MEI, a dark shape rises in the doorway." },
    { visual: "Wide: MEI is a dark shape against the window." },
    { visual: "Wide: MEI, a dark shape against the window, turns." },
  ], ["THE KEEPER"], {}, { lean: true }).map((s) => String(s.visual));
  assert.match(out[0], /THE KEEPER \(a tall figure\)/);
  assert.match(out[1], /THE KEEPER \(a pale figure\)/);
  assert.match(out[2], /THE KEEPER \(a dark shape\)/);
  assert.equal(out[3], "Wide: MEI is a dark shape against the window.");
  assert.equal(out[4], "Wide: MEI, a dark shape against the window, turns.");
});
