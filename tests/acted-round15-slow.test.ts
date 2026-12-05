/* ROUND 15 · S6 — HORROR LINES WITH SILENCE IN THEM (ACTED_SLOW_LINES · ACTED_HUSHED_LINES · ACTED_SLOW_PAUSE) — the twelfth film,
 * "The Pillow's Secret" (2026-12-05; tests/fixtures/twelfth-script.json is its script as the writer gave it).
 *
 * Its lines ran at 4.2–4.7 words a second in a slow-burn horror film, and shot 12 — written "barely a whisper, dread rising" — was
 * spoken in full voice, as loud as the loudest line. Every spoken take was told "Speak CLEARLY and crisply … BEGIN speaking right
 * away and keep a natural, connected pace". Seven calibration takes (scratchpad r15/calib/PACE-TAKES.md) settled that the engine's
 * speed INSIDE a phrase is fixed (~4.5 w/s) and more seconds alone are dead air; words DO move the silent breath between the
 * sentences, the level, and the start ("begins right away"). So, in a horror film on Kling 3:
 *   - the WORDS: every builder's rush sentence becomes the calibrated one — "X begins right away and speaks it low and slow — every
 *     word still heard, a silent breath between the sentences — in accurate lip-sync." (hushed, where the writer's tone whispers:
 *     "X begins right away and WHISPERS it, slow and close — a real whisper, …", "in a low whisper" beside the line, and the tone
 *     sentence "in a whispered VOICE"); drawnTalk's words beside the line are left as they are in the low register;
 *   - the SECONDS: min(10, max(meter, ceil(2.6 + words/4.4 + 2.0 × breaks + 1.0))); a line whose need passes 9.0 is not slowed;
 *   - the TRIM: inside a slow line a pause up to 2.4 s stays whole, a longer one is cut to 1.2 s (not 0.34 s).
 * The engine's pinned calls (the take's seconds, both fits, the three trims) are left word for word: the shot wraps the pure ones
 * under their own names. Pure pieces by their values; the engine by its source text and its own lines RUN on stand-ins. Nothing is
 * filmed or read here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HUSHED, SLOW_ANCHORS, SLOW_PACE, hushedLinesOn, slowAsk, slowBreaths, slowClause, slowFitPick, slowFits, slowHeardSeconds, slowLinesOn, slowNeedSeconds, slowPaceSaid, slowRegister, slowSaid, slowTakeSeconds, slowTalk, slowWords } from "../app/lib/acted-slow.ts";
import { LEAD_PAD, PAUSE_KEEP, SLOW_PAUSE_KEEP, SLOW_PAUSE_MOST, TAIL_KEEP_HELD, interiorCutFromWords, paceOf, slowPauseCut, slowPauseOn } from "../app/lib/clip-trim.ts";
import { CLIP_MAX_SECONDS, clipSecondsFor } from "../app/lib/speech-meter.ts";
import { HEARD_THEN, drawnTalk, heardSeconds, heardTalk, soloTalk } from "../app/lib/acted-staging.ts";
import { FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT, deliverLine, firmDeliver, fitSpoken, soundRule } from "../app/lib/acted-grammar.ts";
import { KLING_PROMPT_MAX, clipRules } from "../app/lib/clip-prompt.ts";

type Scene = { caption?: string; tone?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as Scene[];
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as Scene[];
const ENG = fs.readFileSync(path.join(here, "..", "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const spoken = (s: Scene[]) => s.filter((x) => !!x.caption).map((x) => ({ speaker: String(x.caption).split(":")[0], line: String(x.caption).replace(/^[^:]{1,40}:\s*/, ""), tone: String(x.tone || "") }));
const words = (n: number, breaks = 0): string => {
  const per = Math.ceil(n / (breaks + 1));
  const w = Array.from({ length: n }, (_, k) => `w${k}${(k + 1) % per === 0 && k + 1 < n ? "." : ""}`);
  return `${w.join(" ")}.`;
};
const RUSH = ["connected pace", "crisply", "crisp —", "BEGIN speaking", "Clear and articulate", "back-to-back"];

/* the calibration take's prompt, word for word (scratchpad r15/calib/pace/shot12-early.txt — "early-1": the first word at 1.47 s,
 * a 2.15 s breath between the sentences, 3 dB under today's) */
const CAL_LINE = "The note says she never left this room, Jamal. So why won't the light stay on?";
const CAL_DELIVER = "Deliver it barely a whisper, dread rising — that emotion in the VOICE, never flat or monotone. Nobody smiles at any moment. VALENTINA's face is UNDERPLAYED (cold terror creeping in). The brows stay drawn together, the eyes steady, the fear held in them, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.";
const VAL = " VALENTINA's voice, the SAME in every shot: a woman in her late twenties, soft, unhurried; American English with a light, natural Latin American accent, never stronger, never gone.";
const CAL_PROMPT = "ONLY ONE person is in this shot — VALENTINA — and there is ONLY ONE voice in the entire clip: VALENTINA's. VALENTINA says exactly this one line, in a low whisper, and nothing else: \"The note says she never left this room, Jamal. So why won't the light stay on?\". Say it through exactly ONCE, word for word — do NOT repeat, echo, loop or restate any word or phrase, and add no words that are not in the line. The MOMENT the line is finished, VALENTINA stops speaking and holds the look of it for the rest of the shot — no extra, improvised or filler words. Deliver it barely a whisper, dread rising — that emotion in a whispered VOICE, every word still heard. Nobody smiles at any moment. VALENTINA's face is UNDERPLAYED (cold terror creeping in). The brows stay drawn together, the eyes steady, the fear held in them, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level. VALENTINA begins right away and WHISPERS it, slow and close — a real whisper, every word still heard, a silent breath between the sentences — in accurate lip-sync. Do NOT generate any second voice, murmur or gibberish anywhere in the clip. VALENTINA's voice, the SAME in every shot: a woman in her late twenties, soft, unhurried; American English with a light, natural Latin American accent, never stronger, never gone. Keep the person's face, hair and clothes, and the place and its light, EXACTLY as in the starting image — never morphing, ageing or redrawn. ONE person only: nobody else ever comes into the frame. They act the way a film actor does in a close shot — small and true: the eyes, a breath, a slight turn of the head; never a mugging face, never frozen. The background stays gently alive. Add NO new object. Photorealistic live-action, clean natural spoken-dialogue audio. The camera stays LOCKED and level — no rotation, tilt, flip or zoom. Heard: only the one voice, faint room sound and what is done in the shot — no phone, alarm, beeping, music, announcement, other voices or crowd. NO on-screen text — no subtitles, captions, titles or readable writing; never show the spoken words as text; keep the bottom edge clean.";
/* the twelfth film's shot 12 as it was SENT (scratchpad twelfth-film/real-prompts.md — the piece's own record): a two-shot (drawnTalk),
 * "barely a whisper, dread rising", 2,414 characters */
const REAL12 = "BOTH are in the shot and ONLY VALENTINA, on the RIGHT of the frame, speaks. There is ONE voice in the whole clip — VALENTINA's — saying exactly this line, once, word for word, and nothing else: \"It says she stopped staring when you came in, that's the only thing written here.\". When it is said, VALENTINA stops and holds the look of it — no extra or repeated words. Deliver it barely a whisper, dread rising — that emotion in the VOICE, never flat or monotone. Nobody smiles at any moment. VALENTINA's face is UNDERPLAYED (cold fear, breath caught). The brows stay drawn together, the eyes steady on JAMAL, the fear held in them, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level. Clear and articulate, beginning right away, in accurate lip-sync: only VALENTINA's mouth moves. JAMAL, on the LEFT, stays SILENT the whole time — mouth closed, listening and reacting. No second voice, murmur or gibberish anywhere. VALENTINA's voice, the SAME in every shot: a woman in her late twenties, soft, unhurried; American English with a light, natural Latin American accent, never stronger, never gone. As in the starting image — same faces, hair, facial hair, skin tone, clothing, lighting and place, never morphing, aging or changing. Anyone in the shot — the living and the dead alike — is clothed, and lit only by the lights already there: nothing glows from within. Both stay in frame on their own sides, faces in view: the lower one low, the other on their feet. As the line is spoken, this happens once: Jamal hurries in behind Valentina as she unfolds the note, both their heads bowing low over the small page together. Nothing else new enters; held things keep their size and shape. JAMAL listens ALIVE — breathing, a shift of weight, eyes on VALENTINA — never frozen. Photorealistic live-action, clean natural spoken-dialogue audio. The camera stays LOCKED and level — no rotation, tilt, flip or zoom. Heard: only the one voice, faint room sound and what is done in the shot — no phone, alarm, beeping, music, announcement, other voices or crowd. By the end of the shot this is DONE, plainly seen: Jamal hurries in behind Valentina as she unfolds the note, both their heads bowing low over the small page together. NO on-screen text — no subtitles, captions, titles or readable writing; never show the spoken words as text; keep the bottom edge clean.";
/* the eleventh film's shot 11 (tests/acted-round14-take-look.test.ts builds it as REAL11, the piece's own record) */
const LINE11 = "There's nothing in that corner, there never was, I'll prove it to you right now.";
const TONE11 = "forcing steadiness into his voice";
const JAM = " JAMAL's voice, the SAME in every shot: a man in his early thirties, warm and steady, warm, unhurried; a neutral American accent.";
const DELIVER11 = "Deliver it forcing steadiness into his voice — that emotion in the VOICE, never flat or monotone. Nobody smiles at any moment. JAMAL's face is UNDERPLAYED (scared but refusing to show it). The brows stay drawn together, the eyes steady, the fear held in them, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.";
/** a single's clip, built as the engine builds it (soloTalk in the fitter, the single's look-notes, a horror film's rules) */
const single = (talk: string, line: string, voiceDesc: string) => {
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  return fitSpoken({ lead: "", talk, voiceDesc, spare: "", ...rules, look: FILM_SOLO_LOOK, lookTight: FILM_SOLO_LOOK_TIGHT, steady: soundRule(rules.steady, { silent: false, words: [line] }) });
};

/* ═════ THE SWITCHES ═════ */

test("the switches: ACTED_SLOW_LINES, ACTED_HUSHED_LINES and ACTED_SLOW_PAUSE — each on unless off", () => {
  for (const [on, name] of [[slowLinesOn, "ACTED_SLOW_LINES"], [hushedLinesOn, "ACTED_HUSHED_LINES"], [slowPauseOn, "ACTED_SLOW_PAUSE"]] as const) {
    assert.equal(on({}), true, name);
    assert.equal(on({ [name]: "on" }), true, name);
    assert.equal(on({ [name]: "1" }), true, name);
    assert.equal(on({ [name]: "" }), true, name);
    assert.equal(on({ [name]: "off" }), false, name);
    assert.equal(on({ [name]: " OFF " }), false, name);
    assert.equal(on({ [name]: "Off" }), false, name);
  }
});

/* ═════ THE REGISTER ═════ */

test("the register — a whisper only where the WRITER's tone says so: the twelfth film's shot 12; 'quiet', 'soft', 'low' stay low", () => {
  const tones = spoken(TWELFTH).map((s) => s.tone);
  assert.deepEqual(tones.map((t) => slowRegister(t, {})), ["low", "low", "low", "low", "low", "low", "low", "hushed"]);
  assert.equal(tones[7], "barely a whisper, dread rising");
  for (const t of ["quiet, forced calm", "soft, puzzled", "low, uneasy", "voice dropping low", "quietly", "hoarse", "", "SHOUTING"]) assert.equal(slowRegister(t, {}), "low", t);
  for (const t of ["whispering", "Whispered, urgent", "hushed", "murmured to herself", "under her breath", "barely audible"]) assert.equal(slowRegister(t, {}), "hushed", t);
  // ACTED_HUSHED_LINES=off: a whispered line is said low and slow like the others
  assert.equal(slowRegister("barely a whisper, dread rising", { ACTED_HUSHED_LINES: "off" }), "low");
  assert.ok(HUSHED.test("a whisper") && !HUSHED.test("whistle"));
});

/* ═════ THE SECONDS ═════ */

test("the seconds — the calibrated rule: the 16-word two-sentence whisper 10 s (today 7); a 12-word line 7 s; never under the meter, never over 10", () => {
  assert.deepEqual({ ...SLOW_PACE }, { lead: 2.6, wordsPerSecond: 4.4, breath: 2.0, held: TAIL_KEEP_HELD, most: CLIP_MAX_SECONDS });
  assert.equal(TAIL_KEEP_HELD, 1.0);
  // the calibration line: 16 words, one break between its sentences
  assert.equal(slowWords(CAL_LINE), 16);
  assert.equal(slowBreaths(CAL_LINE), 1);
  assert.equal(slowNeedSeconds(CAL_LINE), 8.24);
  assert.equal(slowTakeSeconds(CAL_LINE), 10);
  assert.equal(clipSecondsFor(CAL_LINE), 7);
  // a 12-word line in one sentence
  const twelve = "She was here a minute ago, I watched her lie right there.";
  assert.equal(slowWords(twelve), 12);
  assert.equal(slowBreaths(twelve), 0);
  assert.equal(slowTakeSeconds(twelve), 7);
  // the eleventh and twelfth films' lines, take by take
  const eleventh = spoken(ELEVENTH).map((s) => s.line);
  assert.deepEqual(eleventh.map(clipSecondsFor), [7, 7, 6, 6, 6, 5, 7, 7, 7]);
  assert.deepEqual(eleventh.map(slowTakeSeconds), [8, 8, 7, 7, 7, 6, 7, 8, 8]);
  const twelfth = spoken(TWELFTH).map((s) => s.line);
  assert.deepEqual(twelfth.map(clipSecondsFor), [7, 7, 6, 7, 7, 7, 7, 7]);
  assert.deepEqual(twelfth.map(slowTakeSeconds), [8, 8, 7, 8, 7, 8, 8, 8]);
  assert.equal(twelfth.map(slowTakeSeconds).reduce((a, b) => a + b, 0), 62, "55 s of take today");
  for (const l of [...eleventh, ...twelfth, CAL_LINE, twelve]) {
    assert.ok(slowTakeSeconds(l) >= clipSecondsFor(l) && slowTakeSeconds(l) <= 10, l);
    assert.ok(slowHeardSeconds(l) >= heardSeconds(l) && slowHeardSeconds(l) <= 10, l);
    // the held second is inside the take: the last word by the calibrated pace lands a second or more before its end
    if (slowFits(l)) assert.ok(slowNeedSeconds(l) + 1.0 <= slowTakeSeconds(l), l);
  }
});

test("the seconds — a line too long to say slowly in the longest take is NOT slowed: said and sized as today, exactly", () => {
  // the limit: 2.6 + words/4.4 + 2.0 × breaks ≤ 9.0 (the longest take, less the held second)
  assert.equal(slowFits(words(28)), true);
  assert.equal(slowFits(words(29)), false);
  assert.equal(slowFits(words(19, 1)), true);
  assert.equal(slowFits(words(20, 1)), false);
  assert.equal(slowFits(words(10, 2)), true);
  assert.equal(slowFits(words(11, 2)), false);
  // a shot that opens on a sound has the sound first (acted-staging.ts → HEARD_FIRST_SECONDS, 2.5)
  assert.equal(slowFits(words(17), { heard: true }), true);
  assert.equal(slowFits(words(18), { heard: true }), false);
  assert.equal(slowFits(words(8, 1), { heard: true }), true);
  assert.equal(slowFits(words(9, 1), { heard: true }), false);
  // nothing to count
  assert.equal(slowFits(""), false);
  assert.equal(slowFits("   "), false);
  assert.equal(slowFits("我不知道她去了哪里"), false);
  assert.equal(slowFits("彼女はどこへ行ったの"), false);
  assert.equal(slowFits("그녀는 어디 갔어"), false);
  // wherever it does not fit: the meter's seconds, and the sound shot's, exactly — on 200 lines
  let notFit = 0;
  for (let k = 0; k < 200; k++) {
    const n = 1 + ((k * 7) % 40), b = k % 4;
    const l = words(n, Math.min(b, n - 1));
    if (!slowFits(l)) { notFit++; assert.equal(slowTakeSeconds(l), clipSecondsFor(l), l); }
    if (!slowFits(l, { heard: true })) assert.equal(slowHeardSeconds(l), heardSeconds(l), l);
    assert.ok(slowTakeSeconds(l) <= 10 && slowHeardSeconds(l) <= 10);
  }
  assert.ok(notFit > 50, `${notFit}`);
  assert.equal(slowTakeSeconds("我不知道她去了哪里"), clipSecondsFor("我不知道她去了哪里"));
});

/* ═════ THE GATE ═════ */

test("the gate — Kling 3, not drawn, cartoon or sung, a line and a speaker, never a creature's, a loud one, or a call alone unless whispered", () => {
  const base = { engine: "kling3", drawn: false, cartoon: false, sing: false, silent: false, speaker: "VALENTINA", line: "The bed's empty.", tone: "shaky", loud: false, creature: false, callAlone: false, env: {} };
  assert.equal(slowAsk(base), true);
  for (const [k, v] of [["engine", "veo"], ["engine", "trial:seedance"], ["drawn", true], ["cartoon", true], ["sing", true], ["silent", true], ["speaker", ""], ["line", ""], ["loud", true], ["creature", true]] as const) assert.equal(slowAsk({ ...base, [k]: v }), false, `${k}=${v}`);
  // a call said alone keeps its own "raised just enough to carry" — unless its tone whispers it
  assert.equal(slowAsk({ ...base, callAlone: true }), false);
  assert.equal(slowAsk({ ...base, callAlone: true, tone: "a hushed call" }), true);
  assert.equal(slowAsk({ ...base, callAlone: true, tone: "a hushed call", env: { ACTED_HUSHED_LINES: "off" } }), false);
});

/* ═════ THE WORDS ═════ */

test("the words — the calibration take's own prompt is what the builders and slowTalk now make, byte for byte", () => {
  const talk = slowTalk(soloTalk({ speaker: "VALENTINA", line: CAL_LINE, deliver: CAL_DELIVER }), { name: "VALENTINA", tone: "barely a whisper, dread rising", env: {} });
  const fit = single(talk, CAL_LINE, VAL);
  assert.equal(fit.prompt, CAL_PROMPT);
  assert.equal(fit.gaveUp, "");
  assert.equal(fit.prompt.length, 2170);
});

test("the words — soloTalk: the rush sentence becomes the calibrated one; low keeps its words beside the line and 'never flat or monotone'", () => {
  const was = soloTalk({ speaker: "JAMAL", line: LINE11, deliver: DELIVER11 });
  for (const a of [SLOW_ANCHORS.soloRush, SLOW_ANCHORS.soloBeside, SLOW_ANCHORS.deliverTail]) assert.ok(was.includes(a), a);
  const low = slowTalk(was, { name: "JAMAL", tone: TONE11, env: {} });
  assert.equal(low, was.replace(SLOW_ANCHORS.soloRush, "JAMAL begins right away and speaks it low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync."));
  assert.equal(slowClause("JAMAL", "low"), "JAMAL begins right away and speaks it low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync.");
  for (const r of RUSH) assert.ok(!low.includes(r), r);
  assert.ok(low.includes("never flat or monotone") && low.includes(SLOW_ANCHORS.soloBeside));
  // hushed: the whisper beside the line, in the rush sentence's place, and in the tone sentence
  const hush = slowTalk(was, { name: "JAMAL", tone: "whispering", env: {} });
  assert.ok(hush.includes(" says exactly this one line, in a low whisper, and nothing else: \""));
  assert.ok(hush.includes("JAMAL begins right away and WHISPERS it, slow and close — a real whisper, every word still heard, a silent breath between the sentences — in accurate lip-sync."));
  assert.ok(hush.includes("— that emotion in a whispered VOICE, every word still heard.") && !hush.includes("never flat or monotone"));
  // …the switch off: the low words
  assert.equal(slowTalk(was, { name: "JAMAL", tone: "whispering", env: { ACTED_HUSHED_LINES: "off" } }), low);
  // idempotent: said again, nothing changes
  assert.equal(slowTalk(low, { name: "JAMAL", tone: TONE11, env: {} }), low);
  assert.equal(slowTalk(hush, { name: "JAMAL", tone: "whispering", env: {} }), hush);
  // the firm retake's own talk (firmDeliver's "low and tight, afraid"): the same swap
  const firm = soloTalk({ speaker: "JAMAL", line: LINE11, deliver: firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "" }) });
  assert.ok(firm.includes(SLOW_ANCHORS.soloRush) && slowTalk(firm, { name: "JAMAL", tone: TONE11, env: {} }).includes(slowClause("JAMAL", "low")));
});

test("the words — drawnTalk (with and without the listener's eyes): its words beside the line left as they are, low; the whisper beside it, hushed", () => {
  for (const listen of [null, "eyes on her in the bed"]) {
    const was = drawnTalk({ speaker: "VALENTINA", side: "right", other: "JAMAL", otherSide: "left", line: "It says she stopped staring when you came in.", deliver: deliverLine("soft, puzzled"), listen });
    for (const a of [SLOW_ANCHORS.drawnRush, SLOW_ANCHORS.drawnBeside, SLOW_ANCHORS.deliverTail]) assert.ok(was.includes(a), a);
    const low = slowTalk(was, { name: "VALENTINA", tone: "soft, puzzled", env: {} });
    assert.equal(low, was.replace(SLOW_ANCHORS.drawnRush, "VALENTINA begins right away and speaks it low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync:"));
    assert.ok(low.includes("in accurate lip-sync: only VALENTINA's mouth moves.") && low.includes(SLOW_ANCHORS.drawnBeside));
    for (const r of RUSH) assert.ok(!low.includes(r), r);
    const hush = slowTalk(was, { name: "VALENTINA", tone: "barely a whisper, dread rising", env: {} });
    assert.ok(hush.includes(", once, word for word, in a low whisper, and nothing else: \"") && hush.includes("VALENTINA begins right away and WHISPERS it, slow and close") && hush.includes("whispered VOICE"));
    assert.ok(!hush.includes("never flat or monotone"));
  }
});

test("the words — heardTalk (one speaker, two, nameless): begun right after the sound, never over it; the sound-first rule stands", () => {
  const one = heardTalk({ event: "Three slow knocks sound on the door.", speaker: "JAMAL", side: "left", line: "Tell me you heard that too.", other: "VALENTINA", otherSide: "right", deliver: deliverLine("low, uneasy") });
  for (const a of [SLOW_ANCHORS.heardRush, SLOW_ANCHORS.heardBeside, SLOW_ANCHORS.deliverTail]) assert.ok(one.includes(a), a);
  const oneLow = slowTalk(one, { name: "JAMAL", tone: "low, uneasy", env: {} });
  assert.equal(oneLow, one.replace(SLOW_ANCHORS.heardRush, "JAMAL begins right after the sound and speaks it low and slow — every word still heard, a silent breath between the sentences — no word repeated, echoed or added;"));
  assert.ok(oneLow.includes(HEARD_THEN) && !oneLow.includes("right away") && !oneLow.includes("clear and crisp"));
  const oneHush = slowTalk(one, { name: "JAMAL", tone: "whispered", env: {} });
  assert.ok(oneHush.includes(", ONCE, word for word, in a low whisper, in accurate lip-sync, and nothing else: \"") && oneHush.includes("JAMAL begins right after the sound and WHISPERS it, slow and close — a real whisper"));
  const two = heardTalk({ event: "Three slow knocks sound on the door.", speaker: "JAMAL", side: "left", line: "Did you hear that?", other: "VALENTINA", otherSide: "right", deliver: deliverLine("low, uneasy"), reply: { speaker: "VALENTINA", side: "right", line: "Every word of it." } });
  assert.ok(two.includes(SLOW_ANCHORS.heardTwo));
  const twoLow = slowTalk(two, { name: "JAMAL", tone: "low, uneasy", env: {} });
  assert.ok(twoLow.includes("Then a short back-and-forth, ONE person at a time — JAMAL begins right after the sound, and each speaks it low and slow — every word still heard, a silent breath between the sentences and between the two lines — in accurate lip-sync: FIRST JAMAL"));
  const nameless = heardTalk({ event: "Three slow knocks sound on the door.", line: "Who's there?", deliver: deliverLine("low") });
  assert.ok(nameless.includes(SLOW_ANCHORS.heardNameless));
  assert.ok(slowTalk(nameless, { name: "", tone: "low", env: {} }).includes("Then ONE voice says this line, ONCE, word for word, right after the sound, low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync: \"Who's there?\""));
  for (const t of [oneLow, twoLow]) assert.equal(slowTalk(t, { name: "JAMAL", tone: "low, uneasy", env: {} }), t, "idempotent");
});

test("the words — the engine's own inline builders (the exchange, the plain two-shot, the nameless fallback): every anchor found in its source, and swapped", () => {
  // the exchange of two lines
  const ex = ENG.split("\n").find((l) => l.includes("This two-shot is a short back-and-forth between TWO people, one speaking at a time.")) || "";
  assert.ok(ex.includes(`Each person says their line exactly ONCE, word for word${SLOW_ANCHORS.exchangeRush} \${deliver}\``));
  assert.ok(slowTalk(ex, { name: "VALENTINA", tone: "uneasy", env: {} }).includes("Each person says their line exactly ONCE, word for word. VALENTINA begins right away, and each speaks it low and slow — every word still heard, a silent breath between the sentences and between the two lines — in accurate lip-sync. ${deliver}`"));
  // the plain two-shot: its longer rush sentence and its words beside the line
  const two = ENG.split("\n").find((l) => l.includes("In this two-shot BOTH people are visible, but the ONLY one who speaks is the person on the")) || "";
  assert.ok(two.includes(SLOW_ANCHORS.twoRush) && two.includes(SLOW_ANCHORS.soloBeside) && two.includes("absolutely no talking, murmuring, mumbling, whispering"));
  const twoLow = slowTalk(two, { name: "VALENTINA", tone: "flat, trying to stay calm", env: {} });
  assert.ok(twoLow.includes("${deliver} VALENTINA begins right away and speaks it low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync. ONLY ${speaker}'s mouth moves."));
  for (const r of RUSH) assert.ok(!twoLow.includes(r), r);
  // the nameless fallback
  const fb = ENG.split("\n").find((l) => l.includes("Exactly ONE voice in the whole clip saying this line")) || "";
  assert.ok(fb.includes(SLOW_ANCHORS.fallbackRush));
  assert.ok(slowTalk(fb, { name: "", tone: "low", env: {} }).includes("Exactly ONE voice in the whole clip saying this line beginning right away, low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync: \"${line}\"."));
  // the tone sentence the engine says where the beats are off: a whisper never told "NEVER flat or monotone"
  assert.ok(ENG.includes(`Deliver it \${tone}${SLOW_ANCHORS.deliverTailOld}`));
  assert.equal(slowTalk(`Deliver it whispering${SLOW_ANCHORS.deliverTailOld}`, { name: "X", tone: "whispering", env: {} }), "Deliver it whispering — that emotion in a whispered VOICE, every word still heard.");
});

test("the words, fitted — the eleventh film's shot 11 and its firm retake: within Kling's 2,500, nothing given up, no rush word left", () => {
  const talk = soloTalk({ speaker: "JAMAL", line: LINE11, deliver: DELIVER11 });
  const was = single(talk, LINE11, JAM);
  assert.equal(was.prompt.length, 2080);
  const low = single(slowTalk(talk, { name: "JAMAL", tone: TONE11, env: {} }), LINE11, JAM);
  assert.equal(low.gaveUp, "");
  assert.equal(low.prompt.length, 2059);
  for (const r of RUSH) assert.ok(!low.prompt.includes(r), r);
  assert.ok(low.prompt.includes("JAMAL begins right away and speaks it low and slow") && low.prompt.includes(JAM.trim()), "the voice sentence still said once");
  const hush = single(slowTalk(talk, { name: "JAMAL", tone: "barely a whisper", env: {} }), LINE11, JAM);
  assert.equal(hush.gaveUp, "");
  assert.equal(hush.prompt.length, 2107);
  const firm = single(slowTalk(soloTalk({ speaker: "JAMAL", line: LINE11, deliver: firmDeliver({ name: "JAMAL", tone: TONE11, eyes: "" }) }), { name: "JAMAL", tone: TONE11, env: {} }), LINE11, JAM);
  assert.equal(firm.gaveUp, "");
  assert.ok(firm.prompt.length <= KLING_PROMPT_MAX);
});

test("the words, tight — where there is no room: the calibrated sentence whole, a whisper's two extras give way (the twelfth film's shot 12: 2,538 → 2,496)", () => {
  assert.equal(REAL12.length, 2414);
  const full = slowTalk(REAL12, { name: "VALENTINA", tone: "barely a whisper, dread rising", env: {} });
  const tight = slowTalk(REAL12, { name: "VALENTINA", tone: "barely a whisper, dread rising", env: {}, tight: true });
  assert.equal(full.length, 2538);
  assert.ok(full.length > KLING_PROMPT_MAX, "both extras: the fitter would give up the look-note");
  assert.equal(tight.length, 2496);
  assert.ok(tight.length <= KLING_PROMPT_MAX);
  assert.ok(tight.includes(slowClause("VALENTINA", "hushed").slice(0, -1)) && tight.includes("— that emotion in a whispered VOICE. Nobody smiles") && tight.includes(SLOW_ANCHORS.drawnBeside));
  assert.ok(!tight.includes("never flat or monotone") && !tight.includes("in a low whisper"));
  // a low line: tight is the same words
  assert.equal(slowTalk(REAL12, { name: "VALENTINA", tone: "soft", env: {}, tight: true }), slowTalk(REAL12, { name: "VALENTINA", tone: "soft", env: {} }));
  // which fit is sent: the full words unless they gave something up and the tight ones give up less
  const g = (gaveUp: string) => ({ gaveUp, prompt: gaveUp || "none" });
  assert.equal(slowFitPick(g(""), g("")).prompt, "none");
  assert.equal(slowFitPick(g("most of the look-note"), g("")).gaveUp, "");
  assert.equal(slowFitPick(g("most of the look-note, the style tag"), g("the look-note's extra wording")).gaveUp, "the look-note's extra wording");
  assert.equal(slowFitPick(g("most of the look-note"), g("most of the look-note")).prompt, "most of the look-note", "a tie: the full words");
  assert.equal(slowFitPick(g("the look-note's extra wording"), g("most of the look-note")).gaveUp, "the look-note's extra wording", "never worse");
  assert.equal(slowFitPick(g("most of the look-note"), null).gaveUp, "most of the look-note");
});

/* ═════ THE TRIM ═════ */

test("the trim — inside a slow line a pause up to 2.4 s stays whole, a longer one is cut to 1.2 s heard (not 0.34 s)", () => {
  assert.equal(SLOW_PAUSE_MOST, 2.4);
  assert.equal(SLOW_PAUSE_KEEP, 1.2);
  const line = (gap: number) => [{ start: 0.5, end: 0.8 }, { start: 0.9, end: 1.3 }, { start: 1.4, end: 2.0 }, { start: 2.0 + gap, end: 2.4 + gap }, { start: 2.5 + gap, end: 3.0 + gap }];
  const quiet = (gap: number) => [{ start: 2.0, end: 2.0 + gap }];
  // today's cut on a 1.4 s breath: 0.34 s heard — the slow line keeps it whole
  const c14 = interiorCutFromWords(line(1.4), quiet(1.4), 6);
  assert.ok(c14);
  assert.equal(+(c14.start2 - c14.keep1 + PAUSE_KEEP + LEAD_PAD).toFixed(2), 1.4, "the pause read back off the cut");
  assert.equal(+(c14.keep1 - 2.0 + 3.4 - c14.start2).toFixed(2), 0.34, "today: 0.34 s heard");
  assert.equal(slowPauseCut(c14), null);
  // 2.4 s — the longest breath measured with the slow words was 2.2 — whole
  assert.equal(slowPauseCut(interiorCutFromWords(line(2.4), quiet(2.4), 7)), null);
  // 3.0 s: cut to 1.2 s heard, resuming where it did
  const c30 = interiorCutFromWords(line(3.0), quiet(3.0), 8)!;
  const s30 = slowPauseCut(c30)!;
  assert.deepEqual(s30, { keep1: 3.08, start2: c30.start2 });
  assert.equal(+((s30.keep1 - 2.0) + (5.0 - s30.start2)).toFixed(2), 1.2);
  // the silence fallback's cut (keep1 = start + 0.22, start2 = end): a 2.0 s run stays whole, a 3.5 s one keeps about 1.2 s
  assert.equal(slowPauseCut({ keep1: 2.22, start2: 4.0 }), null);
  assert.deepEqual(slowPauseCut({ keep1: 2.22, start2: 5.5 }), { keep1: 3.08, start2: 5.5 });
  assert.equal(slowPauseCut(null), null);
});

test("the trim — a slow line's pace, as heard: words, span, rate, longest pause (paceOf); said in one line (slowPaceSaid)", () => {
  const w = [{ start: 0.2, end: 0.5 }, { start: 0.55, end: 0.9 }, { start: 0.95, end: 1.3 }, { start: 3.2, end: 3.5 }, { start: 3.6, end: 4.2 }];
  assert.deepEqual(paceOf(w), { words: 5, span: 4.0, rate: 1.25, gap: 1.9 });
  assert.deepEqual(paceOf([...w].reverse()), paceOf(w), "in any order");
  assert.equal(paceOf([{ start: 1, end: 2 }]), null);
  assert.equal(paceOf(null), null);
  assert.equal(paceOf([{ start: 1, end: 1 }, { start: NaN, end: 2 }]), null);
  assert.equal(slowPaceSaid(paceOf(w), { pauseOn: true }), "5 words in 4.00 s (1.25 w/s), its longest pause 1.90 s (kept whole)");
  assert.equal(slowPaceSaid({ words: 16, span: 6.3, rate: 2.54, gap: 3.1 }, { pauseOn: true }), "16 words in 6.30 s (2.54 w/s), its longest pause 3.10 s (cut to 1.2 s where the cut is clean)");
  assert.equal(slowPaceSaid({ words: 16, span: 3.6, rate: 4.44, gap: 0.4 }, { pauseOn: true }), "16 words in 3.60 s (4.44 w/s), its longest pause 0.40 s (no pause to cut)");
  assert.equal(slowPaceSaid(paceOf(w), { pauseOn: false }), "5 words in 4.00 s (1.25 w/s), its longest pause 1.90 s (the trim cuts it as before)");
  for (const x of [null, undefined, "", 3, {}, { words: 1, span: 1, rate: 1, gap: 0 }]) assert.equal(slowPaceSaid(x, { pauseOn: true }), "");
});

test("what the gate decided, in one line — said low and slow / in a low whisper with its seconds; too long, at the usual pace", () => {
  assert.equal(slowSaid({ here: true, register: "low", asked: 8, meter: 7, line: "x" }), "said low and slow - 8 s asked (the meter's 7 s), begun right away, a silent breath between its sentences");
  assert.equal(slowSaid({ here: true, register: "hushed", asked: 10, meter: 7, line: CAL_LINE }), "said in a low whisper - 10 s asked (the meter's 7 s), begun right away, a silent breath between its sentences");
  assert.equal(slowSaid({ here: false, register: "low", asked: 10, meter: 10, line: words(30) }), "too long to say slowly in the longest take (30 words, 9.42 s needed of 9) - said and sized at the usual pace");
  assert.ok(slowSaid({ here: true, register: "hushed", asked: 10, meter: 7, line: CAL_LINE }).length <= 200, "the look record keeps 200 characters");
});

/* ═════ THE ENGINE ═════ */

/** the shot loop's new lines: from the gate to the LIGHT PROMPT comment */
const slowBlock = (): string => {
  const at = ENG.indexOf("    const slowAsked = grammar.restraint && slowLinesOn() && slowAsk({");
  return ENG.slice(at, ENG.indexOf("    // LIGHT PROMPT — the SEED frame already carries the faces, room and staging, so the", at));
};

test("the engine · the pieces: two import lines, and the pure ones under the names the shot wraps — at module level, once each", () => {
  assert.ok(ENG.includes("import { slowAsk, slowFitPick, slowFits, slowHeardSeconds, slowLinesOn, slowPaceSaid, slowRegister, slowSaid, slowTakeSeconds, slowTalk } from \"./acted-slow\";\nimport { paceOf, slowPauseCut, slowPauseOn } from \"./clip-trim\";\nconst firmDeliverOf = firmDeliver;\n"));
  const alias = ENG.indexOf("const meterSecondsOf = clipSecondsFor;\nconst heardSecondsOf = heardSeconds;\nconst fitSpokenOf = fitSpoken;\nconst trimClipOf = trimClip;\n");
  assert.ok(alias > ENG.indexOf("const firmDeliverOf = firmDeliver;\n") && alias < ENG.indexOf("const RENDERS = () =>"));
  for (const a of ["const meterSecondsOf = ", "const heardSecondsOf = ", "const fitSpokenOf = ", "const trimClipOf = "]) assert.equal(count(ENG, a), 1, a);
  // the module imports they name, as they were
  assert.ok(ENG.includes("import { clipSecondsFor } from \"./speech-meter\";\n"));
  assert.equal(count(ENG, "async function trimClip(rawPath: string,"), 1);
});

test("the engine · the gate and the wrappers: after the talk is built and the sound is known, before every pinned line that reads them", () => {
  const block = slowBlock();
  assert.ok(block.length > 0);
  assert.ok(block.startsWith("    const slowAsked = grammar.restraint && slowLinesOn() && slowAsk({ engine: dialogueEngine, drawn, cartoon, sing, silent, speaker, line, tone, loud: saidLoud(tone, line), creature: creatureNamed(speaker) || (!!turnB && creatureNamed(turnB.speaker)), callAlone: !!soloName && fnm(speaker) === fnm(soloName) && callsOut(line, [absentHere, threat?.name || \"\", ...peopleNames]) });\n    const slowHere = slowAsked && slowFits(line, { heard: !!heard });\n"));
  for (const s of ["    const clipSecondsFor = (l: string): number => (slowHere ? slowTakeSeconds(l) : meterSecondsOf(l));\n", "    const heardSeconds = (l: string): number => (slowHere ? slowHeardSeconds(l) : heardSecondsOf(l));\n", "    const fitSpoken: typeof fitSpokenOf = (p) => {\n      if (!slowHere) return fitSpokenOf(p);\n", "    const trimClip: typeof trimClipOf = (p, o) => trimClipOf(p, slowHere && o.talked ? { ...o, talked: Object.assign(o.talked, { slow: true }) } : o);\n"]) {
    assert.ok(block.includes(s), s);
    assert.equal(count(ENG, s), 1, s);
  }
  // in order: the sound and the talk first; then these; then everything that reads them
  const at = ENG.indexOf(block);
  for (const before of ["    const heard = !silent && chainStaging && !implied && !revealed && !sighted ? heardIn(", "    const tone = (scene.tone || \"\").trim();", "    const voiceLine = single\n"]) assert.ok(ENG.indexOf(before) > 0 && ENG.indexOf(before) < at, before);
  for (const after of ["      : fitSpoken({ lead: opensOn, talk: voiceLine, voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules });", "    if (heard) console.log(`[testmovie] shot ${i + 1}: opens on a sound", "    const clipSecs = beatTake || (silent ? SILENT_SHOT_SECONDS : heard ? heardSeconds(line) : clipSecondsFor(line));", "    const breathHere = grammar.restraint && breathOn() && !silent && !sing && i !== treatment.scenes.length - 1;", "          const firmFit = fitSpoken({ lead: opensOn, talk: soloTalk({ speaker, line, deliver: firmDeliver(", "          const trimmedAgain = await trimClip(againRaw, {", "          const trimmedFirm = await trimClip(firmRaw, {"]) {
    assert.ok(ENG.indexOf(after) > at, after);
  }
  // the decision, logged in one line and noted on the shot's record — only where the gate was asked
  assert.ok(block.includes("    if (slowAsked) {\n      const slowNote = slowSaid({ here: slowHere, register: slowRegister(tone), asked: heard ? heardSeconds(line) : clipSecondsFor(line), meter: heard ? heardSecondsOf(line) : meterSecondsOf(line), line, heard: !!heard });\n      lookNote(i, \"slow\", slowNote);\n      console.log(`[testmovie] shot ${i + 1}: a horror line ${slowNote}`);\n    }\n"));
  assert.equal(count(ENG, "lookNote(i, \"slow\","), 1);
  assert.equal(count(ENG, "lookNote(i, \"pace\","), 1);
  assert.equal(count(ENG, "slowLinesOn()"), 1, "the switch read once, at the gate");
});

test("the engine · the pinned lines it wraps stand word for word — the take's seconds, both fits, the three trims, the re-roll's trim", () => {
  assert.ok(ENG.includes("const clipSecs = beatTake || (silent ? SILENT_SHOT_SECONDS : heard ? heardSeconds(line) : clipSecondsFor(line));"));
  assert.ok(ENG.includes("? { ...fitClipPrompt({ voice: NOBODY_SPEAKS, voiceDesc: \"\", ...playRules }), refit: false, spared: false }\n      : fitSpoken({ lead: opensOn, talk: voiceLine, voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules });"));
  assert.ok(ENG.includes("          const firmFit = fitSpoken({ lead: opensOn, talk: soloTalk({ speaker, line, deliver: firmDeliver({ name: speaker, tone, eyes: faceEyes(absentOut(scene.visual), otherName, speaker, true) }) }), voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules });\n          const firmPrompt = firmFit.prompt;\n"));
  assert.ok(ENG.includes("    const breathHere = grammar.restraint && breathOn() && !silent && !sing && i !== treatment.scenes.length - 1;\n    const talked = { on: false };\n    if (breathHere) holdBreath(talked);\n    const trimmed = await trimClip(rawPath, { chained, last: i === treatment.scenes.length - 1, moves: clipMoves(prompt), silent, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), sounds: namesSound(scene.visual), talked, ...(silent || sing || turnB ? {} : { line }) });\n    const dry = await guardTakeCut(trimmed, {"));
  assert.ok(ENG.includes("          const talkedAgain = { on: false };\n          // (ROUND 14 · S3 — ACTED_BREATH: trimmed as its first take was — the look held, where the film asks it)\n          if (breathHere) holdBreath(talkedAgain);\n          const trimmedAgain = await trimClip(againRaw, {"));
  assert.ok(ENG.includes("          const talkedFirm = { on: false };\n          if (breathHere) holdBreath(talkedFirm);\n          const trimmedFirm = await trimClip(firmRaw, {"));
  assert.ok(ENG.includes("return trimClip(rawPath, { chained, last: !!opts.last, moves: clipMoves(prompt), silent: clipSilent(prompt), keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt) });"), "a re-roll: the module's own trim, no `talked`");
  assert.equal(count(ENG, "holdBreath("), 3);
  assert.equal(count(ENG, "breathOn()"), 1);
});

test("the engine · the trim: the pace taken after `held`, the slow cut beside the pinned one, the cut shaped inside collapseInteriorPause", () => {
  const fn = ENG.slice(ENG.indexOf("async function trimClip(rawPath: string,"), ENG.indexOf("async function gateClipVoice("));
  const held = fn.indexOf("  const held = opts.talked?.breath === true && !opts.talked.on && !opts.last && voiceGateOn() && !!opts.line && !!words && endCap == null;\n  if (held && opts.talked) opts.talked.held = true;\n");
  const pace = fn.indexOf("  if (opts.talked && \"slow\" in opts.talked && opts.talked.slow === true && words) Object.assign(opts.talked, { pace: paceOf(words) });\n", held);
  const trim = fn.indexOf("  const t = await trimTrailingSilence(rawPath, {", pace);
  assert.ok(held > 0 && pace > held && trim > pace, "in order");
  assert.equal(count(fn, "trimTrailingSilence("), 1);
  const moves = fn.indexOf("  if (opts.moves) return t.path;\n");
  const slowCut = fn.indexOf("  if (opts.talked && \"slow\" in opts.talked && opts.talked.slow === true && slowPauseOn()) return collapseInteriorPause(t.path, moved, slowPauseCut);\n  return collapseInteriorPause(t.path, moved);\n}", moves);
  assert.ok(moves > 0 && slowCut > moves);
  assert.equal(count(ENG, "return collapseInteriorPause(t.path, moved);"), 1);
  assert.equal(count(ENG, ", slowPauseCut)"), 1, "handed to the one cut");
  assert.equal(count(ENG, "collapseInteriorPause(t.path, moved"), 2, "the slow one and the pinned one — no other");
  // the cut: shaped after both ways of finding it and before it is used; the pinned halves check and the jump guard as they were
  const fnc = ENG.slice(ENG.indexOf("async function collapseInteriorPause(inPath: string, words?: TimedWord[] | null,"), ENG.indexOf("export async function generateTestMovie("));
  const fallback = fnc.indexOf("      if (runs.length) cut = { keep1: +(runs[0].start + 0.22).toFixed(2), start2: +runs[0].end.toFixed(2) }; // a short natural beat of the pause stays\n    }\n");
  const shaped = fnc.indexOf("    if (cut && shape) cut = shape(cut);\n    if (!cut) return inPath;\n", fallback);
  const halves = fnc.indexOf("    if (keep1 < 0.6 || dur - start2 < 0.6 || start2 - keep1 < 0.5) return inPath;\n    if (await pauseCutJumps(inPath, keep1, start2)) return inPath;", shaped);
  assert.ok(fallback > 0 && shaped > fallback && halves > shaped);
  assert.equal(count(ENG, "shape(cut)"), 1);
  // the pace, said once after the trim's own lines
  const said = ENG.indexOf("    const paceSaid = slowHere && \"pace\" in talked ? slowPaceSaid(talked.pace, { pauseOn: slowPauseOn() }) : \"\";\n    if (paceSaid) { lookNote(i, \"pace\", paceSaid); console.log(`[testmovie] shot ${i + 1}: a slow line, as heard — ${paceSaid}`); }\n");
  assert.ok(said > ENG.indexOf("    if (breathReal) console.log(") && said < ENG.indexOf("    // A CREATURE'S LINES get its creature chain", said));
});

test("the engine · its own wrappers RUN on stand-ins: off — each is the pure one, the same object back; on — the slow words, seconds and trim", () => {
  const block = slowBlock();
  const wrappers = block.slice(block.indexOf("    const clipSecondsFor = "), block.indexOf("    if (slowAsked) {"))
    .replace(/\(l: string\): number/g, "(l)").replace(/: typeof \w+ =/g, " =");
  const make = new Function("slowHere", "speaker", "tone", "meterSecondsOf", "heardSecondsOf", "fitSpokenOf", "trimClipOf", "slowTakeSeconds", "slowHeardSeconds", "slowTalk", "slowFitPick",
    `${wrappers}\nreturn { clipSecondsFor, heardSeconds, fitSpoken, trimClip };`);
  const calls: string[] = [];
  const fitOf = (p: { talk: string }) => { calls.push(p.talk); return { prompt: p.talk, gaveUp: p.talk.length > 400 ? "most of the look-note" : "", refit: false, spared: false }; };
  const trimOf = (p: string, o: unknown) => ({ p, o });
  const build = (on: boolean) => make(on, "JAMAL", "whispering", (l: string) => 7, (l: string) => 9, fitOf, trimOf, slowTakeSeconds, slowHeardSeconds, slowTalk, slowFitPick);
  // OFF: the pure ones, the very same input handed on
  const off = build(false);
  assert.equal(off.clipSecondsFor(CAL_LINE), 7);
  assert.equal(off.heardSeconds(CAL_LINE), 9);
  const p = { talk: soloTalk({ speaker: "JAMAL", line: LINE11, deliver: DELIVER11 }) };
  calls.length = 0;
  assert.equal(off.fitSpoken(p).prompt, p.talk);
  assert.deepEqual(calls, [p.talk], "fitted once, as it came");
  const o = { chained: false, last: false, talked: { on: false } };
  const t = off.trimClip("raw.mp4", o);
  assert.equal(t.o, o, "the same options object");
  assert.deepEqual(o.talked, { on: false }, "nothing set on `talked`");
  // ON: the slow seconds; the talk through slowTalk; the same `talked`, told it is slow
  const on = build(true);
  assert.equal(on.clipSecondsFor(CAL_LINE), 10);
  assert.equal(on.heardSeconds(words(12)), slowHeardSeconds(words(12)));
  calls.length = 0;
  const fitted = on.fitSpoken(p);
  assert.equal(calls[0], slowTalk(p.talk, { name: "JAMAL", tone: "whispering" }));
  assert.ok(fitted.gaveUp === "" || calls.length === 2);
  // (where the full words give something up, the tight ones are fitted too and the better sent)
  calls.length = 0;
  const long = { talk: `${p.talk}` };
  const sent = on.fitSpoken(long);
  assert.equal(calls.length, 2);
  assert.equal(calls[1], slowTalk(long.talk, { name: "JAMAL", tone: "whispering", tight: true }));
  assert.ok(sent.prompt === calls[0] || sent.prompt === calls[1]);
  const o2 = { chained: false, last: false, talked: { on: false } };
  const t2 = on.trimClip("raw.mp4", o2);
  assert.notEqual(t2.o, o2);
  assert.equal(t2.o.talked, o2.talked, "the same `talked`: held, on, voice, unheard still reach the caller");
  assert.deepEqual(o2.talked, { on: false, slow: true });
  // ON with no `talked` (a re-roll's own module trim never comes here; a call without one): handed on as it came
  const o3 = { chained: true, last: false };
  assert.equal(on.trimClip("raw.mp4", o3).o, o3);
});

test("the engine · the gate RUN on stand-ins: the switch off (or not horror) reads nothing; on — the plan's gate, and only lines that fit are slowed", () => {
  const block = slowBlock();
  const gate = block.slice(0, block.indexOf("    const clipSecondsFor = "));
  const make = new Function("grammar", "slowLinesOn", "slowAsk", "slowFits", "dialogueEngine", "drawn", "cartoon", "sing", "silent", "speaker", "line", "tone", "saidLoud", "creatureNamed", "turnB", "soloName", "fnm", "callsOut", "absentHere", "threat", "peopleNames", "heard",
    `${gate}\nreturn { slowAsked, slowHere };`);
  let asked = 0;
  const run = (o: { restraint?: boolean; on?: boolean; line?: string; heard?: unknown; turnB?: unknown; creature?: string; soloName?: string; calls?: boolean; tone?: string }) =>
    make({ restraint: o.restraint ?? true }, () => o.on ?? true, (x: Parameters<typeof slowAsk>[0]) => { asked++; return slowAsk({ ...x, env: {} }); }, slowFits, "kling3", false, false, false, false, "VALENTINA", o.line ?? "The bed's empty.", o.tone ?? "shaky", (t: string, l: string) => /!/.test(l), (n: string) => n === o.creature, o.turnB ?? null, o.soloName ?? "", (n: string) => n.toLowerCase(), () => !!o.calls, "JAMAL", null, ["VALENTINA", "JAMAL"], o.heard ?? null);
  asked = 0;
  assert.deepEqual(run({ on: false }), { slowAsked: false, slowHere: false });
  assert.deepEqual(run({ restraint: false }), { slowAsked: false, slowHere: false });
  assert.equal(asked, 0, "nothing asked");
  assert.deepEqual(run({}), { slowAsked: true, slowHere: true });
  assert.deepEqual(run({ line: "Get out! Now!" }), { slowAsked: false, slowHere: false }, "loud");
  assert.deepEqual(run({ creature: "VALENTINA" }), { slowAsked: false, slowHere: false });
  assert.deepEqual(run({ turnB: { speaker: "THE THING" }, creature: "THE THING" }), { slowAsked: false, slowHere: false }, "a creature answers in the exchange");
  assert.deepEqual(run({ soloName: "VALENTINA", calls: true }), { slowAsked: false, slowHere: false }, "a call alone");
  assert.deepEqual(run({ soloName: "VALENTINA", calls: true, tone: "whispered" }), { slowAsked: true, slowHere: true }, "a whispered call alone");
  assert.deepEqual(run({ soloName: "JAMAL", calls: true }), { slowAsked: true, slowHere: true }, "the one alone is not the speaker");
  assert.deepEqual(run({ line: words(30) }), { slowAsked: true, slowHere: false }, "too long: said as today");
  assert.deepEqual(run({ line: words(18), heard: { sound: "knock" } }), { slowAsked: true, slowHere: false }, "too long after its sound");
  assert.deepEqual(run({ line: words(17), heard: { sound: "knock" } }), { slowAsked: true, slowHere: true });
});
