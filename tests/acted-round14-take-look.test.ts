/* ROUND 14 · S3 · P4 — THE TAKE ITSELF IS LOOKED AT FOR A GRIN, AND TAKEN ONCE MORE (ACTED_TAKE_LOOK).
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — shot 11, a single of JAMAL: "There's nothing in that corner, there
 * never was, I'll prove it to you right now." (tone "forcing steadiness into his voice", feel "scared but refusing to show it").
 * From a serious still (scratchpad eleventh-film/seeds/seed11.jpg) the take grinned wide, teeth bared, at 2.75–3.05 s. Its clip was
 * told everything round 13 says (eleventh-film/real-prompts.md — pinned here word for word); nothing ever looked at a take but its
 * last frame, and the same held sentence gave no grin in shots 2 and 5: words only change the odds.
 *
 * Calibrated on that film's stored takes (scratchpad r14/calib/take-look.mjs, its sheets beside it): a frame every 0.4 s from
 * 0.15 s, six to a sheet. On full frames the reader missed shot 11; each frame cut to the top 62% and the middle 70%, it read YES
 * on both sheets (the grin is the top-middle tile of the second) and NO on shots 5, 8 and 12 — and missed the brief grins of shot 4
 * (an over-the-shoulder) and shot 6 (a wide walk). So: a net for the blatant grin in a close shot.
 *   · a SINGLE of a held horror line: its seed still read first (one tile, the same cut) — a still that already smiles is drawn
 *     once more through its own draw path and its clip is then not taken again; else its trimmed take is read, and on a YES it
 *     is taken ONCE more, its prompt FITTED again with the firm face and delivery, the second kept only on a clear NO;
 *   · an over-the-shoulder: read and recorded, never drawn or taken again;
 *   · one retake a shot, two a film; ACTED_TAKE_LOOK=look reads and records only; =off: no read, every step as before.
 * Pure pieces by their values, word for word; the engine by its source text. Nothing is read, drawn or filmed here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  TAKE_LOOK_ASK, TAKE_LOOK_FILM_MAX, TAKE_LOOK_FROM, TAKE_LOOK_MOST, TAKE_LOOK_PER_SHEET, TAKE_LOOK_STEP, TAKE_LOOK_TILE, TAKE_LOOK_TILE_OVER, parseTakeLook, stillLookAgain, stillLookKeep, stillLookSaid,
  takeLookFor, takeLookKeep, takeLookMode, takeLookNext, takeLookRead, takeLookRetakes, takeLookSaid, takeLookSheetFilter, takeLookSheets, takeLookTile, takeLookTimes,
} from "../app/lib/acted-picture.ts";
import { FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT, FIRM_TONE, deliverLine, faceBeside, faceEyes, feelingOf, firmDeliver, firmTone, fitSpoken, horrorFace, horrorFaceFirm, horrorLight, soundRule, voicePlain } from "../app/lib/acted-grammar.ts";
// (S4 — what the review of S3 asked for: firmAfraid, and the wristwatch's own switch)
import { firmAfraid, watchNounOn } from "../app/lib/acted-grammar.ts";
// (the repair pass — what a line that is NOT afraid is delivered as when nothing of its tone is left)
import { FIRM_TONE_SERIOUS } from "../app/lib/acted-grammar.ts";
// (…and the length a take's frames are asked within: its picture's, never its container's)
import { takeLookWithin } from "../app/lib/acted-picture.ts";
import { faceNote, soloTalk } from "../app/lib/acted-staging.ts";
import { KLING_PROMPT_MAX, clipRules } from "../app/lib/clip-prompt.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

/* the eleventh film's shot 11, word for word */
const LINE11 = "There's nothing in that corner, there never was, I'll prove it to you right now.";
const TONE11 = "forcing steadiness into his voice";
const FEEL11 = "scared but refusing to show it";
const JAM = " JAMAL's voice, the SAME in every shot: a man in his early thirties, warm and steady, warm, unhurried; a neutral American accent.";
/** what its take was REALLY told (eleventh-film/real-prompts.md, shot 11 — the piece's own record) */
const REAL11 = "ONLY ONE person is in this shot — JAMAL — and there is ONLY ONE voice in the entire clip: JAMAL's. JAMAL says exactly this one line and nothing else: \"There's nothing in that corner, there never was, I'll prove it to you right now.\". Say it through exactly ONCE, word for word — do NOT repeat, echo, loop or restate any word or phrase, and add no words that are not in the line. The MOMENT the line is finished, JAMAL stops speaking and holds the look of it for the rest of the shot — no extra, improvised or filler words. Deliver it forcing steadiness into his voice — that emotion in the VOICE, never flat or monotone. Nobody smiles at any moment. JAMAL's face is UNDERPLAYED (scared but refusing to show it). The brows stay drawn together, the eyes steady, the fear held in them, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level. Speak CLEARLY and crisply — every word fully articulated and intelligible — BEGIN speaking right away and keep a natural, connected pace, in accurate lip-sync. Do NOT generate any second voice, murmur or gibberish anywhere in the clip. JAMAL's voice, the SAME in every shot: a man in his early thirties, warm and steady, warm, unhurried; a neutral American accent. Keep the person's face, hair and clothes, and the place and its light, EXACTLY as in the starting image — never morphing, ageing or redrawn. ONE person only: nobody else ever comes into the frame. They act the way a film actor does in a close shot — small and true: the eyes, a breath, a slight turn of the head; never a mugging face, never frozen. The background stays gently alive. Add NO new object. Photorealistic live-action, clean natural spoken-dialogue audio. The camera stays LOCKED and level — no rotation, tilt, flip or zoom. Heard: only the one voice, faint room sound and what is done in the shot — no phone, alarm, beeping, music, announcement, other voices or crowd. NO on-screen text — no subtitles, captions, titles or readable writing; never show the spoken words as text; keep the bottom edge clean.";
/** a single's clip, built as the engine builds it (soloTalk in the fitter, the single's look-notes, a horror film's rules) */
const single = (deliver: string, voiceDesc: string, line = LINE11) => {
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  return fitSpoken({ lead: "", talk: soloTalk({ speaker: "JAMAL", line, deliver }), voiceDesc, spare: "", ...rules, look: FILM_SOLO_LOOK, lookTight: FILM_SOLO_LOOK_TIGHT, steady: soundRule(rules.steady, { silent: false, words: [line] }) });
};

/* ═════ THE READ ═════ */

test("the switch: 'look' unless 'on' or 'off' (overfit audit §2.1) — its 'look' mode reads and records and never redoes anything", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' / 'millions of films … all realms' —
  //  overfit audit §2.1; it was "on" when unset (and for any other word): a horror grin was redrawn and retaken by default. It
  //  WATCHES now — unset or any word but "on" is "look": read and recorded, never redone. "on" still acts; "off" reads nothing.)
  assert.equal(takeLookMode({}), "look");
  assert.equal(takeLookMode({ ACTED_TAKE_LOOK: "on" }), "on");
  assert.equal(takeLookMode({ ACTED_TAKE_LOOK: " ON " }), "on");
  assert.equal(takeLookMode({ ACTED_TAKE_LOOK: "look" }), "look");
  assert.equal(takeLookMode({ ACTED_TAKE_LOOK: " LOOK " }), "look");
  assert.equal(takeLookMode({ ACTED_TAKE_LOOK: "off" }), "off");
  assert.equal(takeLookMode({ ACTED_TAKE_LOOK: " Off " }), "off");
  assert.equal(takeLookMode({ ACTED_TAKE_LOOK: "anything else" }), "look");
});

test("the ask, word for word — the words that told shot 11's grin from a mouth open to speak — and its one-word answer", () => {
  assert.equal(TAKE_LOOK_ASK, "These are frames, in order (left to right, top row first), from ONE shot of a horror film in which a frightened or serious line is spoken. A mouth open to speak is NOT a smile. In ANY frame is anyone SMILING, GRINNING or LAUGHING — the corners of the mouth pulled up and back, the cheeks lifted, the teeth bared in a smile? Answer with ONE word: YES or NO.");
  // nobody is named (a reader cannot know a name), no quotation mark, one word back
  assert.ok(!/JAMAL|VALENTINA|"/.test(TAKE_LOOK_ASK) && TAKE_LOOK_ASK.endsWith("Answer with ONE word: YES or NO."));
  assert.deepEqual(["YES", "Yes.", " yes — the second frame", "NO", "No.", "no, nobody"].map(parseTakeLook), [true, true, true, false, false, false]);
  assert.deepEqual(["", "maybe", "I cannot tell", null, undefined, "Possibly yes"].map(parseTakeLook), [null, null, null, null, null, null], "no verdict");
});

test("the frames: one every 0.4 s from 0.15 s of the trimmed take, at most 18 — six to a sheet, two sheets when over six, three when over twelve", () => {
  // (CHANGED ON PURPOSE — S4, the review of S3: TAKE_LOOK_MOST was 12, two sheets, the first 4.55 s of a take; a horror line's take
  //  with its look held (ACTED_BREATH) runs to about 5.8 s, and the held look was never read. 18: a third sheet, to 6.95 s.)
  assert.deepEqual([TAKE_LOOK_FROM, TAKE_LOOK_STEP, TAKE_LOOK_MOST, TAKE_LOOK_PER_SHEET], [0.15, 0.4, 18, 6]);
  // the eleventh film's shot 11 — 3.75 s: nine frames; the grin (2.75–3.05 s) is the 2.95 s frame, the second sheet's top-middle tile
  assert.deepEqual(takeLookTimes(3.75), [0.15, 0.55, 0.95, 1.35, 1.75, 2.15, 2.55, 2.95, 3.35]);
  assert.deepEqual(takeLookSheets(3.75), [[0.15, 0.55, 0.95, 1.35, 1.75, 2.15], [2.55, 2.95, 3.35, 3.35, 3.35, 3.35]]);
  assert.equal(takeLookSheets(3.75)[1][1], 2.95);
  // a short take: one sheet, its last frame shown again to fill the six
  assert.deepEqual(takeLookSheets(2.0), [[0.15, 0.55, 0.95, 1.35, 1.75, 1.75]]);
  assert.deepEqual(takeLookSheets(2.5), [[0.15, 0.55, 0.95, 1.35, 1.75, 2.15]], "exactly six: one sheet");
  assert.equal(takeLookSheets(2.95).length, 2, "a seventh frame: a second sheet");
  // a long take: never more than 18 frames, three sheets (changed on purpose with TAKE_LOOK_MOST, above: it was 12 and two)
  assert.deepEqual(takeLookTimes(7), [0.15, 0.55, 0.95, 1.35, 1.75, 2.15, 2.55, 2.95, 3.35, 3.75, 4.15, 4.55, 4.95, 5.35, 5.75, 6.15, 6.55]);
  assert.deepEqual(takeLookTimes(30), [...takeLookTimes(7), 6.95]);
  assert.equal(takeLookSheets(30).length, 3);
  // S4 — a HELD take, about 5.8 s: its last second — the look held after the line — is on a third sheet; the first two as they were
  assert.deepEqual(takeLookSheets(5.8), [[0.15, 0.55, 0.95, 1.35, 1.75, 2.15], [2.55, 2.95, 3.35, 3.75, 4.15, 4.55], [4.95, 5.35, 5.35, 5.35, 5.35, 5.35]]);
  assert.deepEqual(takeLookSheets(5.8).slice(0, 2), takeLookSheets(4.65), "a take no longer than 4.6 s is read exactly as before: two sheets at most");
  assert.equal(takeLookSheets(4.99).length, 2);
  assert.equal(takeLookSheets(5.01).length, 3, "a thirteenth frame: a third sheet");
  // …read like the others: YES when any sheet reads YES, NO only when all three read a clear NO
  assert.equal(takeLookRead([false, false, true]), true);
  assert.equal(takeLookRead([false, false, false]), false);
  assert.equal(takeLookRead([false, false, null]), null);
  // every frame is inside the take, none is its first (the still is read by itself) and none its very last
  for (const dur of [0.9, 2, 3.75, 5.2, 7, 10]) for (const t of takeLookTimes(dur)) assert.ok(t >= 0.15 && t < dur - 0.05, `${dur}: ${t}`);
  for (const sheet of [...takeLookSheets(3.75), ...takeLookSheets(2.0), ...takeLookSheets(10)]) assert.equal(sheet.length, 6);
  // nothing to look at
  for (const dur of [0, 0.1, 0.15, -1, NaN]) assert.deepEqual(takeLookSheets(dur), [], String(dur));
});

test("each frame is cut to its face — the two crops, as they were calibrated — and six are laid on one sheet", () => {
  assert.equal(TAKE_LOOK_TILE, "crop=iw*0.7:ih*0.62:iw*0.15:0,scale=640:-2");
  assert.equal(TAKE_LOOK_TILE_OVER, "crop=iw:ih*0.62:0:0,scale=640:-2");
  assert.deepEqual([takeLookTile(), takeLookTile(false), takeLookTile(true)], [TAKE_LOOK_TILE, TAKE_LOOK_TILE, TAKE_LOOK_TILE_OVER]);
  assert.equal(takeLookSheetFilter(), "[0:v]crop=iw*0.7:ih*0.62:iw*0.15:0,scale=640:-2[f0];[1:v]crop=iw*0.7:ih*0.62:iw*0.15:0,scale=640:-2[f1];[2:v]crop=iw*0.7:ih*0.62:iw*0.15:0,scale=640:-2[f2];[3:v]crop=iw*0.7:ih*0.62:iw*0.15:0,scale=640:-2[f3];[4:v]crop=iw*0.7:ih*0.62:iw*0.15:0,scale=640:-2[f4];[5:v]crop=iw*0.7:ih*0.62:iw*0.15:0,scale=640:-2[f5];[f0][f1][f2]hstack=3[a];[f3][f4][f5]hstack=3[b];[a][b]vstack[sheet]");
  assert.equal(takeLookSheetFilter(true), "[0:v]crop=iw:ih*0.62:0:0,scale=640:-2[f0];[1:v]crop=iw:ih*0.62:0:0,scale=640:-2[f1];[2:v]crop=iw:ih*0.62:0:0,scale=640:-2[f2];[3:v]crop=iw:ih*0.62:0:0,scale=640:-2[f3];[4:v]crop=iw:ih*0.62:0:0,scale=640:-2[f4];[5:v]crop=iw:ih*0.62:0:0,scale=640:-2[f5];[f0][f1][f2]hstack=3[a];[f3][f4][f5]hstack=3[b];[a][b]vstack[sheet]");
});

test("what the sheets said, together: YES when any sheet reads YES; NO only when every sheet read a clear NO", () => {
  assert.equal(takeLookRead([true]), true);
  assert.equal(takeLookRead([false, true]), true, "shot 11's kind: the grin is on the second sheet");
  assert.equal(takeLookRead([null, true]), true);
  assert.equal(takeLookRead([true, null]), true);
  assert.equal(takeLookRead([false]), false);
  assert.equal(takeLookRead([false, false]), false);
  assert.equal(takeLookRead([false, null]), null, "half read: no verdict — never a clear NO");
  assert.equal(takeLookRead([null]), null);
  assert.equal(takeLookRead([]), null, "a take too short to have a frame");
});

/* ═════ THE GATE ═════ */

test("the gate: a horror film's spoken, photographed, one-speaker SINGLE may be taken again; an over-the-shoulder is read only; nothing else is read", () => {
  const yes = { mode: "on" as const, horror: true, spoken: true, photographed: true, oneSpeaker: true, single: true };
  assert.equal(takeLookFor(yes), "retake");
  // v1 retakes SINGLES only: an over-the-shoulder is read and recorded
  assert.equal(takeLookFor({ ...yes, single: false, over: true }), "look");
  // the two of them, a one-person place carried on, a wide shot: not looked at at all (no name, no half to cut, a small face)
  assert.equal(takeLookFor({ ...yes, single: false }), "");
  // every condition, each by itself
  for (const not of [{ horror: false }, { spoken: false }, { photographed: false }, { oneSpeaker: false }, { creature: true }, { sighted: true }, { smiles: true }, { loud: true }, { light: true }]) {
    assert.equal(takeLookFor({ ...yes, ...not }), "", JSON.stringify(not));
    assert.equal(takeLookFor({ ...yes, single: false, over: true, ...not }), "", `over: ${JSON.stringify(not)}`);
  }
  // ACTED_TAKE_LOOK=look: every shot the gate lets in is read and recorded — none redone
  assert.equal(takeLookFor({ ...yes, mode: "look" }), "look");
  assert.equal(takeLookFor({ ...yes, mode: "look", single: false, over: true }), "look");
  // off, or no mode: no read is made
  assert.equal(takeLookFor({ ...yes, mode: "off" }), "");
  assert.equal(takeLookFor({ ...yes, mode: "off", single: false, over: true }), "");
  assert.equal(takeLookFor({ ...yes, mode: undefined }), "");
  assert.equal(takeLookFor({}), "");
});

test("this film's shots through the gate: 11 is a held line (taken again); 4 is a light line (never: retaken 'afraid' it would flatten the film's one light beat)", () => {
  const f11 = feelingOf({ tone: TONE11, feel: FEEL11 });
  assert.deepEqual([f11.smile, horrorLight(f11, TONE11)], [false, false]);
  const light11 = f11.smile || horrorLight(f11, TONE11);
  assert.equal(takeLookFor({ mode: "on", horror: true, spoken: true, photographed: true, oneSpeaker: true, single: true, light: light11 }), "retake");
  const f4 = feelingOf({ tone: "trying to joke, voice not quite steady", feel: "forcing calm over nerves" });
  assert.equal(f4.smile, true);
  assert.equal(takeLookFor({ mode: "on", horror: true, spoken: true, photographed: true, oneSpeaker: true, over: true, light: f4.smile || horrorLight(f4, "trying to joke, voice not quite steady") }), "");
});

/* ═════ WHAT IS DONE ABOUT IT ═════ */

test("the seed still: drawn once more only on a clear YES where a shot may be redone; the second kept only on a clear NO — never neither", () => {
  assert.equal(stillLookAgain(true, "retake"), true);
  assert.equal(stillLookAgain(true, "look"), false, "an over-the-shoulder, or =look: read only");
  assert.equal(stillLookAgain(true, ""), false);
  for (const first of [false, null, undefined]) assert.equal(stillLookAgain(first, "retake"), false, String(first));
  const kept: Record<string, string> = {};
  for (const first of [true, false, null]) for (const second of [true, false, null, undefined]) kept[`${first}/${second}`] = stillLookKeep(first, second);
  for (const [k, v] of Object.entries(kept)) assert.equal(v, k === "true/false" ? "second" : "first", k);
  // what the shot's record says, under `still`
  assert.equal(stillLookSaid(false), "NO");
  assert.equal(stillLookSaid(null), "no read");
  assert.equal(stillLookSaid(undefined), "no read");
  assert.equal(stillLookSaid(true, undefined, { gate: "look" }), "YES - read only: not drawn again");
  assert.equal(stillLookSaid(true, false, { gate: "retake" }), "YES - drawn again: NO");
  assert.equal(stillLookSaid(true, true, { gate: "retake" }), "YES - drawn again: YES - the first is kept");
  assert.equal(stillLookSaid(true, null, { gate: "retake" }), "YES - drawn again: no read - the first is kept");
  assert.equal(stillLookSaid(true, undefined, { gate: "retake" }), "YES - the second picture did not come (or was not this one, alone, in this top): the first is kept");
  assert.equal(stillLookSaid(false, false, { gate: "retake" }), "NO", "a second is never asked of a still that does not smile");
});

test("the take: taken once more only for a single that grins — never where its still already smiled, never a third in a film", () => {
  assert.equal(TAKE_LOOK_FILM_MAX, 2);
  assert.equal(takeLookNext(true, { gate: "retake", retakes: 0 }), "retake");
  assert.equal(takeLookNext(true, { gate: "retake", retakes: 1 }), "retake");
  assert.equal(takeLookNext(true, { gate: "retake", retakes: 2 }), "cap", "two a film");
  assert.equal(takeLookNext(true, { gate: "retake", retakes: 5 }), "cap");
  assert.equal(takeLookNext(true, { gate: "retake" }), "retake");
  // its still already smiled (and was drawn again for it): a shot is redone once for one reason
  assert.equal(takeLookNext(true, { gate: "retake", stillSmiled: true, retakes: 0 }), "still");
  // read only: an over-the-shoulder, or =look
  assert.equal(takeLookNext(true, { gate: "look", retakes: 0 }), "look");
  assert.equal(takeLookNext(true, { gate: "look", stillSmiled: true, retakes: 9 }), "look");
  // no grin read — a clear NO, or no verdict: nothing is done
  for (const first of [false, null, undefined]) for (const gate of ["retake", "look", ""] as const) assert.equal(takeLookNext(first, { gate, retakes: 0 }), "", `${first}/${gate}`);
  // which take is kept: the second only when it reads a clear NO
  const kept: Record<string, string> = {};
  for (const first of [true, false, null]) for (const second of [true, false, null, undefined]) kept[`${first}/${second}`] = takeLookKeep(first, second);
  for (const [k, v] of Object.entries(kept)) assert.equal(v, k === "true/false" ? "second" : "first", k);
});

test("what the shot's record says under `grin` — and the film's cap is counted off those records, so a restart counts the same", () => {
  assert.equal(takeLookSaid(false), "NO");
  assert.equal(takeLookSaid(null), "no read");
  assert.equal(takeLookSaid(undefined), "no read");
  assert.equal(takeLookSaid(true, false), "YES - taken again: NO");
  assert.equal(takeLookSaid(true, true), "YES - taken again: YES - the first is kept");
  assert.equal(takeLookSaid(true, null), "YES - taken again: no read - the first is kept");
  assert.equal(takeLookSaid(true), "YES - the second take did not come: the first is kept");
  assert.equal(takeLookSaid(true, undefined, { not: "look" }), "YES - read only: not taken again");
  assert.equal(takeLookSaid(true, undefined, { not: "still" }), "YES - not taken again: its still already smiled");
  assert.equal(takeLookSaid(true, undefined, { not: "cap" }), "YES - not taken again: 2 takes were already made again in this film");
  assert.equal(takeLookSaid(true, false, { not: "" }), "YES - taken again: NO");
  for (const said of [takeLookSaid(true, undefined, { not: "cap" }), stillLookSaid(true, undefined, { gate: "retake" })]) assert.ok(said.length <= 200, "a record keeps 200 characters");
  // counted: every record that says a second take was ASKED for — kept or not, come or not; never one that was only read
  const looks = [
    null,
    { handOn: "both seen" },
    { grin: "NO" },
    { grin: takeLookSaid(true, false) },
    { grin: takeLookSaid(true, true), still: "NO" },
    { grin: takeLookSaid(true) },
    { grin: takeLookSaid(true, undefined, { not: "look" }) },
    { grin: takeLookSaid(true, undefined, { not: "still" }), still: stillLookSaid(true, false, { gate: "retake" }) },
    { grin: takeLookSaid(true, undefined, { not: "cap" }) },
    undefined,
  ];
  assert.equal(takeLookRetakes(looks), 3);
  assert.equal(takeLookRetakes([]), 0);
  assert.equal(takeLookNext(true, { gate: "retake", retakes: takeLookRetakes(looks) }), "cap");
  assert.equal(takeLookNext(true, { gate: "retake", retakes: takeLookRetakes(looks.slice(0, 5)) }), "cap", "two asked: the third shot's grin is recorded, not retaken");
  assert.equal(takeLookNext(true, { gate: "retake", retakes: takeLookRetakes(looks.slice(0, 4)) }), "retake");
});

/* ═════ THE FIRM FACE — the second take's words ═════ */

test("the firm face, word for word: the fear said plainly, the mouth given its whole job — no mask, no feel in brackets, nothing bad named", () => {
  assert.equal(horrorFaceFirm({ name: "JAMAL" }), "JAMAL is frightened and the face shows only that: the brows drawn together, the eyes fixed; the mouth opens only as far as the words need and closes after the last word — its corners level throughout.");
  assert.equal(horrorFaceFirm({ name: "JAMAL", eyes: "the dark corner" }), "JAMAL is frightened and the face shows only that: the brows drawn together, the eyes fixed on the dark corner; the mouth opens only as far as the words need and closes after the last word — its corners level throughout.");
  assert.equal(horrorFaceFirm({ name: "", eyes: "the dark corner" }), "");
  // a clip says what IS wanted (Kling has no negative prompt): no smile word asked or forbidden, no "never", no mask, no bracket
  const firm = horrorFaceFirm({ name: "JAMAL", eyes: "the dark corner" });
  assert.ok(!/\b(?:no|not|never|nobody|without|don't)\b/i.test(firm), firm);
  assert.ok(!/smil|grin|laugh|smirk|refus|show it|hid|mask|UNDERPLAYED|\(|clench|wider|stay down/i.test(firm), firm);
  // a single names nobody off-frame: its eyes are its own look in the words, or nothing (faceEyes `single`)
  assert.equal(faceEyes("Jamal turns toward the dark corner, one hand out for the light switch.", "VALENTINA", "JAMAL", true), "the dark corner");
  assert.equal(faceEyes("Jamal sets the chart down on the bed.", "VALENTINA", "JAMAL", true), "");
});

test("how the second take is said: the writer's tone with its hiding parts out — 'low and tight, afraid' only when nothing is left", () => {
  assert.equal(FIRM_TONE, "low and tight, afraid");
  // shot 11: the whole tone is the mask
  assert.equal(firmTone(TONE11), "low and tight, afraid");
  // the hiding part goes, the rest is the writer's
  assert.equal(firmTone("hushed, trying to stay calm"), "hushed");
  assert.equal(firmTone("breathless, trying to stay calm"), "breathless");
  assert.equal(firmTone("frightened but refusing to show it"), "frightened");
  assert.equal(firmTone("scared, keeping a straight face"), "scared");
  assert.equal(firmTone("rattled, covering it with a shrug"), "rattled");
  assert.equal(firmTone("low, trying to sound casual, tired"), "low, tired");
  assert.equal(firmTone("gently teasing, masking his own unease"), "low and tight, afraid", "its smiling part goes too, as horrorTone leaves it out");
  // a tone that hides nothing is said as it was written
  for (const tone of ["low, disbelieving", "quiet, admitting something she'd rather not", "hushed, unsettled", "voice not quite steady", "low and tight"]) assert.equal(firmTone(tone), tone);
  // never a bare "masked", "hiding", "not letting", "putting on": these hide nothing
  for (const tone of ["afraid of the masked figure", "hiding behind the door, terrified", "terrified, not letting go of her hand", "grief-stricken, putting on her coat"]) assert.equal(firmTone(tone), tone);
  assert.equal(firmTone(""), "low and tight, afraid");
  // the delivery it rides in: how it is said, then the face
  assert.equal(firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "" }), "Deliver it low and tight, afraid — that emotion in the VOICE, never flat or monotone. JAMAL is frightened and the face shows only that: the brows drawn together, the eyes fixed; the mouth opens only as far as the words need and closes after the last word — its corners level throughout.");
  assert.equal(firmDeliver({ name: "JAMAL", tone: "hushed, trying to stay calm", eyes: "the note" }), `${deliverLine("hushed")} ${horrorFaceFirm({ name: "JAMAL", eyes: "the note" })}`);
});

test("shot 11's prompt: the first take as it was REALLY sent — and the second, fitted again: the firm words whole, inside Kling's 2,500, nothing given up", () => {
  // the first take, rebuilt from the pure pieces: byte for byte what the piece's own record says the take was told
  const feel = feelingOf({ tone: TONE11, feel: FEEL11 });
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' — overfit audit §4.1; it was
  //  faceNote({ …tone: TONE11… }) with no feel — a spoken horror line whose TONE is not afraid ("forcing steadiness into his voice")
  //  follows its tone. The audit's review gave faceNote the line's FEEL (the engine passes `feel: scene.feel`): JAMAL's feel,
  //  "scared but refusing to show it", is fear, so the take's "Nobody smiles at any moment." is what the engine says again.)
  const said = faceNote({ horror: true, tone: TONE11, visual: "Jamal turns back toward Valentina.", speaker: "JAMAL", other: "VALENTINA", feel: FEEL11 });
  assert.equal(faceBeside(said), "Nobody smiles at any moment.");
  assert.equal(faceBeside(faceNote({ horror: true, tone: TONE11, visual: "Jamal turns back toward Valentina.", speaker: "JAMAL", other: "VALENTINA" })), "Both faces fit this moment.", "with no feel: the tone alone");
  const face = `${faceBeside(said)} ${horrorFace({ name: "JAMAL", feel, eyes: "", tone: TONE11, line: LINE11, held: true, env: {} })}`;
  const first = single(`${deliverLine(TONE11)} ${face}`, JAM);
  assert.equal(first.prompt, REAL11);
  // …it said a man HIDING fear three ways, and a smile word
  for (const mask of ["forcing steadiness into his voice", "refusing to show it", "Nobody smiles at any moment."]) assert.ok(first.prompt.includes(mask), mask);
  // the second take: the same talking directions, voice and rules — only the delivery and the face are the firm ones
  const firm = single(firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "" }), JAM);
  assert.ok(firm.prompt.includes(firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "" })), "whole, in the talking directions the fitter never cuts");
  assert.equal(firm.gaveUp, "");
  assert.ok(firm.prompt.length <= KLING_PROMPT_MAX, `${firm.prompt.length}`);
  assert.equal(firm.prompt, REAL11.replace("Deliver it forcing steadiness into his voice — that emotion in the VOICE, never flat or monotone. Nobody smiles at any moment. JAMAL's face is UNDERPLAYED (scared but refusing to show it). The brows stay drawn together, the eyes steady, the fear held in them, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.", firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "" })));
  for (const gone of ["forcing steadiness", "refusing to show", "UNDERPLAYED", "smiles", "grin", "laugh", "smirk"]) assert.ok(!firm.prompt.includes(gone), gone);
  // …and with the plain voice sentence a horror film's clips are now told (ACTED_VOICE_PLAIN), as the engine fits it
  const both = single(firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "" }), voicePlain(JAM));
  assert.ok(both.prompt.includes("JAMAL's voice, the SAME in every shot: a man in his early thirties, steady, unhurried; a neutral American accent.") && !both.prompt.includes("warm"));
  assert.ok(both.prompt.length < first.prompt.length && both.gaveUp === "");
});

test("FITTED again, never a sentence swapped: where the firm words are LONGER than the first take's, the prompt still fits what Kling reads", () => {
  // a short tone and feel: the firm delivery and face are longer than what they stand in for (the skeptic's count: +26, +31)
  const tone = "hushed", feelWords = "uneasy";
  const feel = feelingOf({ tone, feel: feelWords });
  const firstDeliver = `${deliverLine(tone)} Nobody smiles at any moment. ${horrorFace({ name: "JAMAL", feel, eyes: "", tone, line: LINE11, held: true, env: {} })}`;
  const firmWords = firmDeliver({ name: "JAMAL", tone, eyes: "the dark corner by the window" });
  assert.ok(firmWords.length > firstDeliver.length, `${firmWords.length} > ${firstDeliver.length}`);
  // a line at the brief's ceiling and a long voice sentence: the first take's prompt is fitted near the limit
  const long = "There's nothing in that corner, there never was, and I'll walk over there and prove it to you right now.";
  const voice = " JAMAL's voice, the SAME in every shot: a man in his early thirties, a low, even voice, calm and level, unhurried; American English with a light, natural West African accent, never stronger, never gone.";
  const first = single(firstDeliver, voice, long);
  const firm = single(firmWords, voice, long);
  for (const p of [first, firm]) assert.ok(p.prompt.length <= KLING_PROMPT_MAX, `${p.prompt.length}`);
  assert.ok(firm.prompt.includes(firmWords), "the firm words ride whole whatever else gives");
  assert.ok(firm.prompt.includes(`"${long}"`), "the line whole");
  // a swap inside the first prompt would have been longer than the fitter's answer whenever the fitter had to give something up
  assert.ok(firm.prompt.length <= first.prompt.replace(firstDeliver, firmWords).length);
});

/* ═════ THE ENGINE ═════ */

/** the shots' loop, from its first line to the shot's checkpoint */
const LOOP = ENG.slice(ENG.indexOf("for (let i = clips.length; i < treatment.scenes.length; i++) {"));
/** the retake's own block: from its gate to the shot's checkpoint */
const lookBlock = (): string => {
  const at = ENG.indexOf("    const lookAs = single ? lookGate(\"single\") : overShoulder ? lookGate(\"over\") : \"\";\n    if (lookAs) {\n");
  return at < 0 ? "" : ENG.slice(at, ENG.indexOf("    await ckpt({ ckClips: clips, ckLastStill: prevFrameUrl, ckShots: shotsKept() });", at));
};

test("the engine · the pieces it is built from: the imports, and a sheet helper beside the other ffmpeg picture helpers", () => {
  assert.ok(ENG.includes("import { TAKE_LOOK_ASK, parseTakeLook, stillLookAgain, stillLookKeep, stillLookSaid, takeLookFor, takeLookKeep, takeLookMode, takeLookNext, takeLookRead, takeLookRetakes, takeLookSaid, takeLookSheetFilter, takeLookSheets, takeLookTile } from \"./acted-picture\";\nimport { firmDeliver, voicePlain, voicePlainOn } from \"./acted-grammar\";\n"));
  const ff = ENG.indexOf("  const ffPicture = async (inputs: Array<string | null | undefined>, filter: string, complex: boolean, stem: string): Promise<string> => {");
  const sheet = ENG.indexOf("  const takeSheet = async (clipPath: string, times: number[], over: boolean): Promise<string> => {", ff);
  const read = ENG.indexOf("  const readWith = async (picAbs: string | undefined, ask: string, maxTokens: number): Promise<string> => {", sheet);
  assert.ok(ff > 0 && sheet > ff && read > sheet, "between ffPicture and readWith");
  const fn = ENG.slice(sheet, read);
  // the take is opened once per frame, sought to it; the six are cut and laid by the pure filter; kept with the renders
  assert.ok(fn.includes("const r = await runFfmpeg([\"-y\", ...times.flatMap((t) => [\"-ss\", t.toFixed(2), \"-i\", clipPath]), \"-filter_complex\", takeLookSheetFilter(over), \"-map\", \"[sheet]\", \"-frames:v\", \"1\", \"-q:v\", \"3\", out]);"));
  assert.ok(fn.includes("if (!times.length || !clipPath || !fs.existsSync(clipPath)) return \"\";") && fn.includes("try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }") && fn.includes("} catch { return \"\"; }"), "a sheet that cannot be made: no verdict, never an error");
});

test("the engine · the gate, told of the shot — and the switch off: no read is made, nothing takes another value", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' — overfit audit §2.1, its "frightened
  //  lines only" refinement; it was `mode: takeLookMode(),` — with ACTED_TAKE_LOOK=on any held line could be retaken for a grin;
  //  now only a frightened one (firmAfraid), any other is read and recorded only)
  const gate = LOOP.indexOf("    const lookGate = (kind: \"single\" | \"over\" | \"\"): \"retake\" | \"look\" | \"\" => (kind ? takeLookFor({\n      mode: ((m) => (m === \"on\" && !firmAfraid(shotFeeling, scene.tone) ? \"look\" : m))(takeLookMode()), horror: horror && grammar.beats, spoken: !silent, photographed: !drawn && !cartoon, oneSpeaker: !turnB && !!speaker,\n      single: kind === \"single\", over: kind === \"over\", creature: !!speaker && creatureNamed(speaker), sighted: !!sighted,\n      smiles: !!speaker && smilesIn(scene.visual, speaker), loud: saidLoud(scene.tone, line), light: shotFeeling.smile || horrorLightHere,\n    }) : \"\");\n");
  assert.ok(gate > 0);
  assert.ok(LOOP.indexOf("    let stillSmiled = false;\n", gate) > gate);
  // one switch read, in one place; every read and every redo stands behind what the gate answers
  assert.equal(count(ENG, "takeLookMode()"), 1);
  assert.equal(count(ENG, "lookGate(\""), 4, "the single's still, the over-the-shoulder's still, and the take of either");
  for (const use of ["      const singleLook = pic && !drawn ? lookGate(\"single\") : \"\";\n      if (pic && singleLook) pic = await stillLooked(pic, singleLook, false, async () => {", "      const overLook = pic ? lookGate(\"over\") : \"\";\n      if (pic && overLook) pic = await stillLooked(pic, overLook, true, async () => null);", "    const lookAs = single ? lookGate(\"single\") : overShoulder ? lookGate(\"over\") : \"\";\n    if (lookAs) {\n"]) assert.equal(count(ENG, use), 1, use);
  // off: takeLookFor answers "" for every shot — stillLooked is not called (no tile, no read, `stillSmiled` stays false, the
  // picture is the one the draw path kept), and the block before the checkpoint is not entered
  assert.equal(count(ENG, "await stillLooked("), 2);
  assert.equal(count(ENG, "stillSmiled = true"), 1);
  assert.equal(count(ENG, "TAKE_LOOK_ASK, 8"), 2, "the still's read and the sheet's — nowhere else");
  assert.equal(count(ENG, "takeSheet("), 1);
});

test("the engine · the seed still is read FIRST: one tile, the take's own cut; a smiling single is drawn once more through its own draw path", () => {
  const fn = LOOP.slice(LOOP.indexOf("    const stillLooked = async (pic: string, gate: \"retake\" | \"look\", over: boolean, again: () => Promise<string | null>): Promise<string> => {"), LOOP.indexOf("    if (!seedAbs && (drawn || photoCuts) && isTwoHander && master?.url && !silent && !turnB && !!speaker && !revealed && !sighted"));
  assert.ok(fn.length > 200);
  // one tile, cut as the take's frames are, the same question
  assert.ok(fn.includes("const smiles = async (p: string): Promise<boolean | null> => { const tile = await ffPicture([p], takeLookTile(over), false, \"look\"); return tile ? parseTakeLook(await readWith(abs(tile), TAKE_LOOK_ASK, 8)) : null; };"));
  // drawn once more only where the pure piece says so; the second kept only on a clear NO
  assert.ok(fn.includes("      if (stillLookAgain(first, gate)) {") && fn.includes("        const next = await again();\n        second = next ? await smiles(next) : undefined;\n        if (next && stillLookKeep(first, second) === \"second\") kept = next;\n"));
  assert.equal(count(fn, "await again()"), 1, "once");
  // a still that smiled: its take is never taken again for it (S4 — unless the second still, read NO, is the one KEPT: the
  // review's own test, below)
  assert.ok(fn.includes("      if (first === true) stillSmiled = true;\n"));
  // logged in one line and noted on the shot
  assert.ok(fn.includes("      const said = stillLookSaid(first, second, { gate });\n      lookNote(i, \"still\", said);\n      console.log(`[testmovie] shot ${i + 1}: the ${what}'s still, looked at for a smile — ${said}"));
  assert.equal(count(ENG, "lookNote(i, \"still\","), 1);
  // THE SINGLE: after its own looks (alone, the top, the actor), before it becomes the shot's seed — its redraw goes through the
  // same draw path and the same looks, each read once and never drawn again for
  const single = LOOP.indexOf("      if (pic && !drawn) pic = await faceLooked(pic, speaker, \"single\", async () => { const p = await removeLetterbox(await soloAsk()); return p && (await onlyOneSeen(abs(p))) ? p : p ? await edgeCut(p) : null; });\n");
  const look = LOOP.indexOf("      const singleLook = pic && !drawn ? lookGate(\"single\") : \"\";\n      if (pic && singleLook) pic = await stillLooked(pic, singleLook, false, async () => {\n        const p = await removeLetterbox(await soloAsk());\n        const alone = p && (await onlyOneSeen(abs(p))) ? p : p ? await edgeCut(p) : null;\n        return alone && (await topSame(alone, speaker, \"single\")) && (!holdOn || !faceFor(speaker) || (await characterIsIn(abs(alone), faceFor(speaker)))) ? alone : null;\n      });\n", single);
  const seed = LOOP.indexOf("      if (pic) {\n        seedAbs = abs(pic); single = true; soloRun++; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i);", look);
  assert.ok(single > 0 && look > single && seed > look, "in order");
  // the pinned single's source line is as it was (tests/anime-singles.test.ts)
  assert.ok(ENG.includes("        sceneUrl: abs(twoFrame || prevFrameUrl || shownAt(i) || master.url)!, designUrls: [soloFace], aspect,"));
  // THE OVER-THE-SHOULDER: read and recorded, never drawn again
  const over = LOOP.indexOf("      if (pic) pic = await faceLooked(pic, speaker, \"over-the-shoulder shot\", overAsk);\n");
  const overLook = LOOP.indexOf("      const overLook = pic ? lookGate(\"over\") : \"\";\n      if (pic && overLook) pic = await stillLooked(pic, overLook, true, async () => null);\n      if (pic) {\n        seedAbs = abs(pic); overShoulder = true;", over);
  assert.ok(over > 0 && overLook > over);
});

test("the engine · the take is read after the frame it hands on is settled and before the shot is written down — a restart never pays for it twice", () => {
  const handed = LOOP.indexOf("    if (single || overShoulder) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;\n");
  const place = LOOP.indexOf("      placeLast[locKeyAt(i)] = { url: prevFrameUrl, at: i };\n", handed);
  const gate = LOOP.indexOf("    const lookAs = single ? lookGate(\"single\") : overShoulder ? lookGate(\"over\") : \"\";\n    if (lookAs) {\n", place);
  const ckpt = LOOP.indexOf("    await ckpt({ ckClips: clips, ckLastStill: prevFrameUrl, ckShots: shotsKept() });", gate);
  const voiced = LOOP.indexOf("    revoiceJobs.push(revoiceAt(clips.length - 1));", ckpt);
  assert.ok(handed > 0 && place > handed && gate > place && ckpt > gate && voiced > ckpt, "in order — the kept take is the one written down, gated and voiced");
  // (a line said in a ONE-PERSON place is no cut-in — `single` is false again by then: it is never looked at)
  assert.ok(LOOP.indexOf("    if (soloSpoken) single = false;\n") < handed);
  const block = lookBlock();
  // the TRIMMED take, sheet by sheet: YES when any sheet reads YES — the sheet after it is not asked
  assert.ok(block.includes("        for (const times of takeLookSheets(dur)) {\n          const sheet = await takeSheet(clip, times, overHere);\n          const read = sheet ? parseTakeLook(await readWith(abs(sheet), TAKE_LOOK_ASK, 8)) : null;\n          reads.push(read);"));
  assert.ok(block.includes("          if (read === true) break;\n        }\n        return takeLookRead(reads);"));
  assert.ok(block.includes("      const firstGrin = await grinIn(clips[clips.length - 1]);\n      const grinNext = takeLookNext(firstGrin, { gate: lookAs, stillSmiled, retakes: takeLookRetakes(shotLooks) });\n"));
  assert.equal(count(block, "await readWith("), 1, "one read a sheet");
  // only a retake the pure piece asks for: an over-the-shoulder, =look, a still that smiled and a film at its cap are recorded only
  assert.equal(count(block, "if (grinNext === \"retake\") {"), 1);
  assert.ok(block.indexOf("if (grinNext === \"retake\") {") < block.indexOf("await dialogueClip("));
  // logged in one line and noted on the shot, whatever was read
  assert.ok(block.includes("      const grinSaid = takeLookSaid(firstGrin, secondGrin, { not: grinNext === \"retake\" ? \"\" : grinNext });\n      lookNote(i, \"grin\", grinSaid);\n      console.log(`[testmovie] shot ${i + 1}: the ${overHere ? \"over-the-shoulder shot's\" : \"single's\"} take, looked at for a grin — ${grinSaid}"));
  assert.equal(count(ENG, "lookNote(i, \"grin\","), 1);
});

test("the engine · the ONE retake: its prompt FITTED again with the firm face, its own take tag, its own `talked` — wired as the sighting's retake is", () => {
  const block = lookBlock();
  // the prompt: the fitter run again with the single's talking directions and the firm delivery — every other input the first take's
  const fit = block.indexOf("          const firmFit = fitSpoken({ lead: opensOn, talk: soloTalk({ speaker, line, deliver: firmDeliver({ name: speaker, tone, eyes: faceEyes(absentOut(scene.visual), otherName, speaker, true) }) }), voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules });\n          const firmPrompt = firmFit.prompt;\n");
  assert.ok(fit > 0);
  assert.ok(ENG.includes("      : fitSpoken({ lead: opensOn, talk: voiceLine, voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules });"), "the first take's own call, as it was");
  assert.ok(!/\.replace\(/.test(block), "never a substring swap");
  // the same picture, length and end frame — under its OWN take tag (tests/acted-writer-round6c.test.ts counts `-again`)
  const take = block.indexOf("          const firmUrl = await dialogueClip(beatEngine, seedAbs, firmPrompt, `testmovie-${i}-firm`, clipSecs, aspect, undefined, alive, endImage);\n", fit);
  assert.ok(take > fit);
  assert.equal(count(ENG, "`testmovie-${i}-firm`"), 1, "once: no loop — one retake a shot");
  assert.equal(count(ENG, "`testmovie-${i}-again`"), 1);
  assert.equal(count(LOOP, "await dialogueClip("), 3, "the take, the sighting's retake, the grin's");
  // trimmed and guarded as the first was — by ITS OWN prompt and with its own `talked`
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was
  //  `skip: cartoon || sing });` with NO onHeadCut: a kept retake whose head was cut lost the seam fix. Its own onHeadCut now only
  //  NOTES the cut (`firmHeadCut`), and the seam is fixed only where this take is the one kept — it may not be.)
  const trim = block.indexOf("          const talkedFirm = { on: false };\n          if (breathHere) holdBreath(talkedFirm);\n          const trimmedFirm = await trimClip(firmRaw, { chained, last: i === treatment.scenes.length - 1, moves: clipMoves(firmPrompt), silent, keepHead: clipHearsFirst(firmPrompt), keepTail: clipEndsOnChange(firmPrompt), sounds: namesSound(scene.visual), talked: talkedFirm, ...(silent || sing || turnB ? {} : { line }) });\n", take);
  assert.ok(trim > take);
  const guardFirm = block.indexOf("          const dryFirm = await guardTakeCut(trimmedFirm, { shot: i + 1, keepHead: clipHearsFirst(firmPrompt), keepTail: clipEndsOnChange(firmPrompt), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { firmHeadCut = true; } });\n          const outFirm = soloVoice?.acting.chain ? await chainClipVoice(dryFirm, soloVoice.acting.chain) : dryFirm;\n", trim);
  assert.ok(guardFirm > trim);
  const keptFirm = block.indexOf("if (takeLookKeep(firstGrin, secondGrin) === \"second\") {", guardFirm);
  assert.ok(keptFirm > guardFirm && block.indexOf("if (firmHeadCut && chained) { softSeams.add(i); hardSeams.add(i); }", keptFirm) > keptFirm, "the seam is fixed only where the retake is the one kept");
  // (the count pins it raises on purpose: guardTakeCut 2 → 3, `skip: cartoon || sing` 2 → 3 — and the two it leaves alone)
  assert.equal(count(ENG, "guardTakeCut("), 3);
  // (RAISED ON PURPOSE — the shot gate, 2026-12-05: G3's retake is guarded as the take is, its options said once more in the shot,
  //  its guardTakeCut call inside shot-gate.server.ts — tests/shot-gate-wiring.test.ts. It was 3.)
  assert.equal(count(ENG, "skip: cartoon || sing"), 4);
  assert.equal(count(ENG, "keepHead: clipHearsFirst(prompt)"), 5);
  assert.equal(count(ENG, "keepTail: clipEndsOnChange(prompt)"), 5);
  assert.equal(count(ENG, "keepHead: clipHearsFirst(firmPrompt)"), 2);
  assert.equal(count(ENG, "keepTail: clipEndsOnChange(firmPrompt)"), 2);
  // read the same way; kept only when it reads a clear NO — and then everything of the shot that was the first take's is the second's
  const second = block.indexOf("          secondGrin = await grinIn(outFirm);\n          if (takeLookKeep(firstGrin, secondGrin) === \"second\") {\n", trim);
  const swap = block.indexOf("            clips[at] = outFirm;\n            shotPrompts[at] = firmPrompt;\n            if (talkedFirm.on) talkedAt.add(at); else talkedAt.delete(at);\n            if (\"voice\" in talkedFirm && talkedFirm.voice === true) strayVoiceAt.add(at); else strayVoiceAt.delete(at);\n", second);
  const frame = block.indexOf("            if (prevFrameUrl === firstFrame) prevFrameUrl = frameFirm;\n            lastClipFrame = frameFirm;\n            secondKept = true;\n", swap);
  assert.ok(second > trim && swap > second && frame > swap, "in order");
  assert.ok(block.includes("            const firstFrame = lastClipFrame;\n"), "a single hands on the frame of the two before it: only where it handed on its own is that the kept take's");
  // a second take with no last frame to hand on is not looked at: the first stays
  assert.ok(block.indexOf("          if (!frameFirm) throw new Error(\"the second take's last frame could not be cut\");\n") < second);
  // any trouble: the first take, and the record says the second did not come
  assert.ok(block.includes("        } catch (e) {\n          secondGrin = undefined;\n          console.error(`[testmovie] shot ${i + 1}: the take could not be made again — the first take stays:"));
  // the lines it stands beside are as they were (their own files pin them too)
  assert.ok(ENG.includes("    const talked = { on: false };\n") && ENG.includes("    if (talked.on) talkedAt.add(clips.length);\n    clips.push(outPath);\n"));
  assert.ok(ENG.includes("    prevFrameUrl = (await extractLastFrame(outPath)) || undefined;\n"));
});

/* ═════ S4 — THE REVIEW OF S3: five findings, each behind ACTED_TAKE_LOOK (none is reached without a look) — but the wristwatch,
 *       which is round 13's reading and has its own switch, ACTED_WATCH_NOUN ═════ */

test("the review · 1 — `stillSmiled` only where the still that smiled is the one FILMED: a second still read NO and kept leaves its take free to be taken again", () => {
  // The first still read YES, the one drawn again read a clear NO and was KEPT: the take starts from a serious still — the
  // eleventh film's shot 11 again — and a grin in it is the clip's own. "Its still already smiled" was said of a still that is
  // not in the film, and the take was never retaken.
  const fn = LOOP.slice(LOOP.indexOf("    const stillLooked = async (pic: string, gate: \"retake\" | \"look\", over: boolean, again: () => Promise<string | null>): Promise<string> => {"), LOOP.indexOf("    if (!seedAbs && (drawn || photoCuts) && isTwoHander && master?.url && !silent && !turnB && !!speaker && !revealed && !sighted"));
  const kept = fn.indexOf("        if (next && stillLookKeep(first, second) === \"second\") kept = next;\n");
  const set = fn.indexOf("      if (first === true) stillSmiled = true;\n", kept);
  const back = fn.indexOf("      if (kept !== pic) stillSmiled = false;\n      const said = stillLookSaid(first, second, { gate });\n", set);
  assert.ok(kept > 0 && set > kept && back > set, "after the keep decision, beside the pinned line, before the record");
  // nothing but comment between the pinned line and the one that takes it back
  const gap = fn.slice(set + "      if (first === true) stillSmiled = true;\n".length, back);
  assert.ok(gap.split("\n").filter(Boolean).every((l) => l.startsWith("      //")), gap);
  assert.equal(count(ENG, "if (kept !== pic) stillSmiled = false;"), 1);
  // …and the shot's log says so in a line of its own (the pinned line's last words are the first still's)
  assert.ok(fn.includes("      if (kept !== pic) console.log(`[testmovie] shot ${i + 1}: the ${what}'s SECOND still is the one filmed, and it does not smile — its take is looked at like any other's and MAY be taken again for a grin"));
  // what the take is then told: every way a still can come out, by the pure pieces the engine calls
  const after = (first: boolean | null, second: boolean | null | undefined): boolean => first === true && stillLookKeep(first, second) !== "second";
  assert.equal(after(true, false), false, "YES, drawn again: NO, the second kept — a serious still is filmed");
  for (const second of [true, null, undefined] as const) assert.equal(after(true, second), true, `YES, the first kept (${second}): the still that smiles is filmed`);
  for (const first of [false, null] as const) assert.equal(after(first, undefined), false);
  assert.equal(takeLookNext(true, { gate: "retake", stillSmiled: after(true, false), retakes: 0 }), "retake");
  assert.equal(takeLookNext(true, { gate: "retake", stillSmiled: after(true, true), retakes: 0 }), "still");
  // a read-only shot's still is never drawn again: `kept` is the first, and it stays as it was
  assert.equal(stillLookAgain(true, "look"), false);
});

test("the review · 2 — the firm face opens with 'is frightened' only where the line's feeling IS fear; any other held line: 'is serious'", () => {
  const FEAR = "JAMAL is frightened and the face shows only that: the brows drawn together, the eyes fixed on the dark corner; the mouth opens only as far as the words need and closes after the last word — its corners level throughout.";
  assert.equal(horrorFaceFirm({ name: "JAMAL", eyes: "the dark corner", afraid: true }), FEAR);
  assert.equal(horrorFaceFirm({ name: "JAMAL", eyes: "the dark corner" }), FEAR, "not said: as before");
  assert.equal(horrorFaceFirm({ name: "JAMAL", eyes: "the dark corner", afraid: false }), "JAMAL is serious and the face shows only that: the brows drawn together, the eyes fixed on the dark corner; the mouth opens only as far as the words need and closes after the last word — its corners level throughout.");
  assert.equal(horrorFaceFirm({ name: "JAMAL", afraid: false }), FEAR.replace("is frightened", "is serious").replace(" on the dark corner", ""), "the rest of the sentence unchanged");
  assert.equal(horrorFaceFirm({ name: "", afraid: false }), "");
  // still a clip's words: what IS wanted, nothing bad named
  assert.ok(!/\b(?:no|not|never|nobody|without|don't)\b/i.test(horrorFaceFirm({ name: "JAMAL", afraid: false })));
  // is it fear: the feel, or a fear word in the tone
  assert.equal(firmAfraid(feelingOf({ tone: TONE11, feel: FEEL11 }), TONE11), true, "shot 11: scared but refusing to show it");
  assert.equal(firmAfraid(feelingOf({ tone: "barely a whisper, dread rising", feel: "" }), "barely a whisper, dread rising"), true, "the tone alone");
  assert.equal(firmAfraid({ feel: "stern" }, "voice shaking"), true);
  assert.equal(firmAfraid(feelingOf({ tone: "flat, trying to sound unbothered", feel: "uneasy, masking it with routine" }), "flat, trying to sound unbothered"), false, "this film's shot 2: uneasy, never afraid");
  assert.equal(firmAfraid({ feel: "angry, done with this" }, "clipped"), false);
  assert.equal(firmAfraid(null, ""), false);
  assert.equal(firmAfraid(undefined), false);
  // the delivery carries it; without it, as before (the pinned lines above)
  assert.equal(firmDeliver({ name: "JAMAL", tone: "clipped", eyes: "the note", afraid: false }), `${deliverLine("clipped")} ${horrorFaceFirm({ name: "JAMAL", eyes: "the note", afraid: false })}`);
  assert.equal(firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "", afraid: true }), firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "" }));
  // THE ENGINE: the second take's own call is left word for word (pinned above) — it reaches a wrapper of the same name, as the
  // shot wraps filmSoloPicture; the pure one is `firmDeliverOf`
  assert.ok(ENG.includes("import { firmAfraid } from \"./acted-grammar\";\n") && ENG.includes("const firmDeliverOf = firmDeliver;\n"));
  const block = lookBlock();
  const wrap = block.indexOf("          const firmDeliver: typeof firmDeliverOf = (o) => firmDeliverOf({ ...o, afraid: firmAfraid(shotFeeling, tone) });\n");
  const fit = block.indexOf("          const firmFit = fitSpoken({ lead: opensOn, talk: soloTalk({ speaker, line, deliver: firmDeliver({ name: speaker, tone, eyes: faceEyes(absentOut(scene.visual), otherName, speaker, true) }) }), voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules });\n");
  assert.ok(wrap > block.indexOf("        try {\n") && fit > wrap, "inside the retake's own block, before the call");
  assert.equal(count(ENG, "firmDeliverOf("), 1);
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' — overfit audit §2.1; it was 1: the
  //  gate now asks it too — only a frightened line may be taken again for a grin)
  assert.equal(count(ENG, "firmAfraid("), 2);
  // the shot's feeling and tone are what its first take was told with
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §4.2; it was
  //  "    const shotFeeling = feelingOf({ feel: scene.feel, tone: scene.tone });\n" — the same feeling, now with a real smile
  //  outside horror and `loud` beside it)
  assert.ok(ENG.includes("    const shotFeeling = ((f) => ({ ...(tmpl.key === \"horror\" || !f.smile ? f : { ...f, joke: true }), loud: saidLoud(scene.tone, line) }))(feelingOf({ feel: scene.feel, tone: scene.tone }));\n") && ENG.includes("    const tone = (scene.tone || \"\").trim();\n"));
});

test("the review · 3 — a leftover that says only that the voice is FLAT is nothing left: FIRM_TONE, never 'Deliver it flat … never flat or monotone'", () => {
  // this film's shot 2: "flat, trying to sound unbothered" — the hiding part goes, and "flat" alone was what deliverLine was handed
  assert.equal(firmTone("flat, trying to sound unbothered"), FIRM_TONE);
  for (const tone of ["flat", "even", "level", "monotone", "Flat.", "flat and even", "flat, even", "even, trying to stay calm", "level but refusing to show it"]) assert.equal(firmTone(tone), FIRM_TONE, tone);
  // (THE REPAIR, below: this line is NOT afraid — its voice is no longer told "afraid" beside a face told "is serious")
  const said = firmDeliver({ name: "JAMAL", tone: "flat, trying to sound unbothered", eyes: "", afraid: false });
  assert.ok(said.startsWith("Deliver it low and tight — that emotion in the VOICE, never flat or monotone.") && !said.includes("Deliver it flat"), said);
  // …afraid, or not said: the words as S4 left them
  for (const afraid of [true, undefined]) assert.ok(firmDeliver({ name: "JAMAL", tone: "flat, trying to sound unbothered", eyes: "", ...(afraid === undefined ? {} : { afraid }) }).startsWith("Deliver it low and tight, afraid — that emotion in the VOICE, never flat or monotone."));
  // a tone that says more than that is the writer's, as before — and so is a word that only starts like one of them
  for (const tone of ["low, flat", "flat, tired", "evenly paced", "level-headed, wary", "hushed, even"]) assert.equal(firmTone(tone), tone, tone);
  // (every tone pinned above is as it was: none of them is only flat)
});

test("the repair · the frames are asked within the take's PICTURE, never its container: no frame is asked after the last one the take has", () => {
  // measured on the eleventh film's shot 12 (ffprobe): container 4.266 s, picture 4.25 s at 24 frames a second — last frame at 4.208 s
  assert.equal(takeLookWithin(4.266, 4.25), 4.25);
  // not measured — no picture length, one that cannot be read (NaN), or none at all: the container's, as before
  for (const picture of [null, undefined, NaN, 0, -1]) assert.equal(takeLookWithin(4.266, picture), 4.266, String(picture));
  // a picture LONGER than its container (shot 5: both 3.583 s, its sound shorter) never lengthens it; no length at all: no frame
  assert.equal(takeLookWithin(3.5833, 3.5833), 3.5833);
  assert.equal(takeLookWithin(3.5, 3.9), 3.5);
  assert.equal(takeLookWithin(0, 4.25), 0);
  assert.equal(takeLookWithin(NaN, 4.25), 0);
  assert.deepEqual(takeLookTimes(takeLookWithin(0, 4.25)), []);
  // THE FAULT, on a take of 62 frames at 24 a second (2.583 s of picture, its sound 0.021 s longer): by the container's length a
  // frame was asked at 2.55 s — after the last frame's own time, 2.542 s — and ffmpeg gives none there: that frame stood on a
  // sheet of its own, the sheet was not made, and the take had no read
  const picture = 62 / 24, container = picture + 0.021, lastFrame = 61 / 24;
  assert.ok(takeLookTimes(container).some((t) => t > lastFrame), "by the container: a time after the last frame");
  assert.equal(takeLookSheets(container).length, 2);
  assert.ok(takeLookTimes(takeLookWithin(container, picture)).every((t) => t <= lastFrame), "by the picture: every time has a frame");
  assert.equal(takeLookSheets(takeLookWithin(container, picture)).length, 1);
  // …and so for every length of take, at 24 and at 30 frames a second, whatever the sound's overhang: a frame lasts under the
  // 0.05 s the times stop short of the end
  for (const fps of [24, 30]) for (let n = 30; n <= 240; n++) for (const over of [0, 0.016, 0.021, 0.032, 0.043]) {
    const pic = n / fps, last = (n - 1) / fps;
    assert.ok(takeLookTimes(takeLookWithin(pic + over, pic)).every((t) => t <= last + 1e-9), `${fps} fps, ${n} frames, +${over}`);
  }
  // a take whose lengths agree is asked exactly the frames it was (shot 12 itself: 4.15 s is its last, either way)
  assert.deepEqual(takeLookTimes(takeLookWithin(4.266, 4.25)), takeLookTimes(4.266));
  // THE ENGINE: the take's length, then the cap by its picture stream — one line beside the first, before any sheet is made
  const block = lookBlock();
  const len = block.indexOf("        try { dur = ffprobeDuration(clip); } catch { dur = 0; }\n");
  const cap = block.indexOf("        try { dur = takeLookWithin(dur, streamSeconds(clip).video); } catch { /* the container's length, as before */ }\n", len);
  const sheets = block.indexOf("        for (const times of takeLookSheets(dur)) {\n", cap);
  assert.ok(len > 0 && cap > len && sheets > cap, "in order");
  assert.equal(count(ENG, "takeLookWithin("), 1);
  assert.ok(ENG.includes("import { takeLookWithin } from \"./acted-picture\";\n"));
  assert.match(ENG, /import \{[^}]*\bstreamSeconds\b[^}]*\} from "\.\/film-join\.server";/, "the picture's length is read by the join's own measure");
  // (the block is entered only where the gate answers — ACTED_TAKE_LOOK off: no take is measured at all)
});

test("the repair · K2 — a line that is NOT afraid is never delivered 'afraid': nothing left of its tone is 'low and tight', beside 'is serious'", () => {
  assert.equal(FIRM_TONE_SERIOUS, "low and tight");
  assert.equal(FIRM_TONE, "low and tight, afraid", "the afraid line's own, as it was");
  // nothing left — all mask, only flat, or no tone at all — and the feeling not fear
  for (const tone of [TONE11, "flat, trying to sound unbothered", "flat", "even, trying to stay calm", ""]) {
    assert.equal(firmTone(tone, false), "low and tight", tone);
    assert.equal(firmTone(tone, true), FIRM_TONE, tone);
    assert.equal(firmTone(tone), FIRM_TONE, `${tone} — not said: as before`);
  }
  // what IS left of the writer's tone is never touched by it — a fear word of the writer's own stays
  for (const tone of ["hushed, trying to stay calm", "low, disbelieving", "low, flat", "frightened but refusing to show it", "low and tight, afraid"]) assert.equal(firmTone(tone, false), firmTone(tone), tone);
  // THE THREE CASES OF THE REVIEW, each as the engine hands them over (firmAfraid of the shot's feeling and tone): the voice and the
  // face now say one thing — before, each was "Deliver it low and tight, afraid … JAMAL is serious and the face shows only that"
  const SERIOUS = "Deliver it low and tight — that emotion in the VOICE, never flat or monotone. JAMAL is serious and the face shows only that: the brows drawn together, the eyes fixed; the mouth opens only as far as the words need and closes after the last word — its corners level throughout.";
  for (const [tone, feel] of [[TONE11, "stern, keeping control"], ["flat, trying to sound unbothered", "uneasy, masking it with routine"], ["flat", "numb"]] as Array<[string, string]>) {
    const afraid = firmAfraid(feelingOf({ tone, feel }), tone);
    assert.equal(afraid, false, `${tone} / ${feel}`);
    const said = firmDeliver({ name: "JAMAL", tone, eyes: "", afraid });
    assert.equal(said, SERIOUS, `${tone} / ${feel}`);
    assert.ok(!/afraid|frighten/i.test(said), said);
  }
  // …and shot 11 itself — afraid — is told exactly what it was (the pinned sentence of the test further up)
  assert.equal(firmAfraid(feelingOf({ tone: TONE11, feel: FEEL11 }), TONE11), true);
  assert.equal(firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "", afraid: true }), "Deliver it low and tight, afraid — that emotion in the VOICE, never flat or monotone. JAMAL is frightened and the face shows only that: the brows drawn together, the eyes fixed; the mouth opens only as far as the words need and closes after the last word — its corners level throughout.");
  // a writer's own tone beside a serious face: the tone, as before
  assert.equal(firmDeliver({ name: "JAMAL", tone: "hushed, trying to stay calm", eyes: "the note", afraid: false }), `${deliverLine("hushed")} ${horrorFaceFirm({ name: "JAMAL", eyes: "the note", afraid: false })}`);
  // still a clip's words: what IS wanted — the delivery's own "never flat or monotone" is deliverLine's, as in every spoken shot
  assert.ok(!/\b(?:no|not|nobody|without|don't)\b/i.test(SERIOUS), SERIOUS);
});

test("the review · 4 — a watch on a wrist is no look (ACTED_WATCH_NOUN): this film's shot 5 — the one spoken to in a two-shot, nothing in a single", () => {
  assert.deepEqual([watchNounOn({}), watchNounOn({ ACTED_WATCH_NOUN: "on" }), watchNounOn({ ACTED_WATCH_NOUN: "off" }), watchNounOn({ ACTED_WATCH_NOUN: " OFF " })], [true, true, false, false]);
  const SHOT5 = "Jamal lifts his wrist to check his watch as the hum of the fluorescent lights above him catches and stutters.";
  const OFF = { ACTED_WATCH_NOUN: "off" };
  // what his real take was told its eyes were on (eleventh-film/real-prompts.md is not needed: these are the words)
  assert.equal(faceEyes(SHOT5, "VALENTINA", "JAMAL", true, OFF), "as the hum of the fluorescent lights above");
  assert.equal(faceEyes(SHOT5, "VALENTINA", "JAMAL", false, OFF), "as the hum of the fluorescent lights above");
  // now: no look is read in it, nothing is "read" off the watch, and no word of it says a look
  assert.equal(faceEyes(SHOT5, "VALENTINA", "JAMAL", false, {}), "VALENTINA");
  assert.equal(faceEyes(SHOT5, "VALENTINA", "JAMAL", true, {}), "");
  // (a caller that hands over no switches gets the process's: on, unless the process says off)
  if ((process.env.ACTED_WATCH_NOUN || "").trim().toLowerCase() !== "off") assert.equal(faceEyes(SHOT5, "VALENTINA", "JAMAL"), "VALENTINA");
  // the eighth film's own sentence (tests/acted-round6-picture.test.ts): "watch against" was read the same way
  const W6 = "Valentina lifts her wrist to check her watch against the clock above the station, both reading the same time.";
  assert.equal(faceEyes(W6, "JAMAL", "VALENTINA", false, OFF), "against the clock above the station");
  assert.equal(faceEyes(W6, "JAMAL", "VALENTINA", false, {}), "JAMAL");
  // every article and possessive the rule names; and the bare word only — never "watches", "watching", "watched"
  for (const det of ["his", "her", "their", "the", "a", "my"]) {
    assert.equal(faceEyes(`Jamal taps ${det} watch twice.`, "VALENTINA", "JAMAL", false, {}), "VALENTINA", det);
    assert.equal(faceEyes(`Jamal taps ${det} watch twice.`, "VALENTINA", "JAMAL", false, OFF), "", `${det} — off: the noun is a word that says a look, and the eyes are left unsaid`);
  }
  assert.equal(faceEyes("Jamal taps his watch and waits.", "VALENTINA", "JAMAL", false, {}), "VALENTINA");
  assert.equal(faceEyes("Jamal taps his watch and waits.", "VALENTINA", "JAMAL", false, OFF), "and waits", "off: the 'a' of 'and' passed for what is watched");
  assert.equal(faceEyes("Jamal checks his watch.", "VALENTINA", "JAMAL", false, {}), "VALENTINA");
  assert.equal(faceEyes("Jamal checks his watch.", "VALENTINA", "JAMAL", false, OFF), "the watch", "off: read off the watch, as before");
  // what somebody WATCHES starts with a whole word: never the "a" of "at"
  assert.equal(faceEyes("Jamal keeps watch at the door.", "VALENTINA", "JAMAL", false, OFF), "at the door");
  assert.equal(faceEyes("Jamal keeps watch at the door.", "VALENTINA", "JAMAL", false, {}), "", "a look is said and cannot be read: left to him");
  // the VERB is read as it always was, on and off
  for (const env of [{}, OFF]) {
    assert.equal(faceEyes("Jamal watching her, Valentina folds the note.", "VALENTINA", "JAMAL", false, env), "VALENTINA");
    assert.equal(faceEyes("Jamal sets a watch on the desk and watches the corner.", "VALENTINA", "JAMAL", false, env), "the corner");
    assert.equal(faceEyes("Jamal watches another door down the hall.", "VALENTINA", "JAMAL", false, env), "another door down the hall");
    assert.equal(faceEyes("Jamal glances at his watch.", "VALENTINA", "JAMAL", false, env), "his watch", "a LOOK at the watch is a look");
    assert.equal(faceEyes("Jamal checks the chart.", "VALENTINA", "JAMAL", false, env), "the chart", "a thing read is still read");
    // the lines pinned above, as they were
    assert.equal(faceEyes("Jamal turns toward the dark corner, one hand out for the light switch.", "VALENTINA", "JAMAL", true, env), "the dark corner");
    assert.equal(faceEyes("Jamal sets the chart down on the bed.", "VALENTINA", "JAMAL", true, env), "");
  }
});

test("the review · 8 — the held look is read too: a third sheet, the frame step as it was — and the engine reads sheet by sheet whatever their number", () => {
  assert.equal(TAKE_LOOK_MOST, 18);
  assert.equal(TAKE_LOOK_MOST / TAKE_LOOK_PER_SHEET, 3);
  assert.equal(TAKE_LOOK_STEP, 0.4);
  // the last frame looked at: 6.95 s — a held take of 5.8 s is looked at to its end (its last frame at 5.35 s, the next would be 5.75)
  assert.equal(takeLookTimes(60).at(-1), 6.95);
  assert.equal(takeLookTimes(5.8).at(-1), 5.35);
  assert.equal(takeLookTimes(5.8).length, 14);
  // the engine's loop has no number in it: one read a sheet, the sheet after a YES not asked (pinned above)
  const block = lookBlock();
  assert.ok(block.includes("        for (const times of takeLookSheets(dur)) {\n") && block.includes("          if (read === true) break;\n"));
  assert.ok(!/TAKE_LOOK_MOST|slice\(0, 2\)/.test(block));
});
