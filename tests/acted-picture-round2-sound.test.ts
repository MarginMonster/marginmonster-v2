/* THE SEVENTH FILM'S SOUND, REVEAL, PROPS AND FACES (2026-12-02, "The Hollow Between Shifts" — acted-picture.ts E–H).
 *  C · "Let it out, the Keralipa." — heard between VALENTINA's line in shot 3 and JAMAL's in shot 4, written by nobody. The
 *      fixtures are MEASURED on the film: shot 3's vocal split by cjwbw/demucs (the cast-voice step's model), its words heard
 *      on that vocal by whisperx (the trims' model), and the whisperx words of the film's mix, whose "there." swallowed the
 *      stray (4.61 → 6.55 s); every 0.05 s level below is the stem's / the mix's own, rounded to the dB.
 *  B · the reveal drawn into the place's picture with its camera kept: the patient lit beside the man, close to the lens.
 *  D · the cup that came back blue; the grin on "tell me I'm not losing my mind". Stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { KLING_PROMPT_MAX } from "../app/lib/clip-prompt.ts";
import { REVEAL_PICTURE_MAX, REVEAL_REACT, REVEAL_STAY } from "../app/lib/acted-staging.ts";
import {
  GATE_FADE, NO_GRIN, TOWARD_REACT, TOWARD_STAY, gateVolume, heldProps, levelsOf, lineSpanFromWords, lineWords, namesVoicedSound, noGrinFor, noGrinOn,
  parsePropLook, propLookAsk, propLookOn, propNote, revealFacing, revealSpot, revealTowardOn, revealTowardPicture, revealTowardRefs, sameWord, strayTailCut,
  towardClipNotes, voiceGate, voiceGateOn, voicedRuns, wordKey, wordMaxSeconds,
} from "../app/lib/acted-picture.ts";
// (ROUND 13 — the tenth film's stray "What?": ACTED_STRAY_VOICE, at the end of this file)
import { STRAY_VOICE, strayVoiceOn, talksOn, voiceAfterLine, voiceAfterLineRun } from "../app/lib/acted-picture.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const nums = (s: string) => s.split(",").map(Number);
const words = (s: string) => s.split(" ").map((t) => { const m = /^(.*)@([\d.]+)-([\d.]+)$/.exec(t)!; return { word: m[1], start: +m[2], end: +m[3] }; });

const LINE3 = "She hasn't moved an inch since my last round, just watching that corner like something's there.";
const LINE4 = "She's done that every shift for weeks, nothing's changed, it's just the medication, you know that.";
// shot 3 (film 16.333–23.233 s): its vocal stem, every 0.05 s
const STEM3 = nums("-58,-50,-36,-28,-23,-15,-18,-13,-11,-21,-18,-24,-19,-16,-17,-24,-35,-20,-24,-30,-19,-18,-22,-27,-29,-33,-22,-27,-35,-28,-18,-18,-17,-16,-19,-23,-32,-34,-37,-21,-18,-20,-22,-27,-29,-29,-34,-41,-49,-55,-56,-62,-63,-60,-59,-62,-60,-36,-21,-22,-30,-36,-29,-16,-13,-19,-35,-28,-23,-20,-19,-21,-42,-33,-39,-23,-19,-21,-18,-18,-26,-20,-29,-33,-34,-19,-23,-32,-22,-23,-25,-34,-40,-19,-20,-22,-24,-28,-35,-44,-50,-45,-41,-41,-46,-49,-44,-38,-23,-34,-26,-23,-35,-19,-18,-21,-29,-34,-28,-22,-35,-33,-21,-20,-22,-21,-18,-20,-37,-20,-21,-31,-43,-43,-46,-50,-49,-49");
// …its sound as filmed (before any split)
const MIX3 = nums("-38,-36,-31,-24,-16,-17,-16,-11,-15,-19,-20,-22,-17,-17,-19,-30,-25,-20,-26,-24,-17,-20,-25,-25,-30,-25,-23,-30,-33,-21,-17,-17,-16,-18,-20,-29,-31,-31,-27,-18,-19,-20,-24,-29,-27,-30,-34,-34,-35,-37,-37,-37,-34,-35,-35,-34,-37,-26,-19,-28,-31,-32,-22,-14,-15,-26,-28,-25,-21,-20,-18,-27,-32,-32,-32,-19,-20,-20,-17,-21,-23,-21,-32,-32,-20,-20,-28,-23,-23,-22,-29,-34,-22,-19,-21,-22,-26,-29,-34,-36,-37,-35,-35,-34,-37,-34,-34,-25,-26,-37,-21,-31,-27,-17,-19,-28,-29,-35,-22,-27,-31,-27,-19,-20,-25,-19,-18,-28,-30,-18,-24,-35,-31,-29,-32,-28,-35,-31");
// shot 4 (film 23.1–28.467 s): its vocal stem — JAMAL's line and nothing else
const STEM4 = nums("-37,-36,-35,-37,-36,-38,-37,-34,-35,-26,-14,-12,-21,-19,-10,-11,-11,-11,-13,-13,-11,-16,-18,-13,-19,-20,-18,-16,-12,-15,-27,-33,-35,-32,-36,-35,-38,-41,-37,-34,-19,-12,-17,-13,-11,-14,-29,-22,-22,-15,-14,-30,-15,-16,-19,-23,-27,-23,-20,-15,-15,-17,-18,-21,-25,-32,-30,-23,-23,-32,-22,-20,-25,-35,-17,-14,-12,-11,-14,-16,-25,-21,-12,-14,-22,-20,-20,-17,-21,-18,-16,-16,-15,-14,-14,-13,-18,-25,-17,-25,-27,-29,-36,-34,-31,-35,-58,-60");
// whisperx on shot 3's VOCAL stem (what gateClipVoice hears)…
const HEARD3_STEM = words("She@0.19-0.29 hasn't@0.35-0.61 moved@0.65-0.88 an@0.92-0.98 inch@1.06-1.22 since@1.26-1.44 my@1.48-1.60 last@1.64-1.90 round.@1.98-2.30 Just@2.91-3.11 watching@3.17-3.51 that@3.53-3.67 corner@3.73-4.01 like@4.05-4.19 something's@4.23-4.59 there.@4.63-4.88");
// …and on the MIX (what trimClip hears): "there." runs on over the stray words
const HEARD3_MIX = words("She@0.16-0.28 hasn't@0.32-0.58 moved@0.62-0.84 an@0.88-0.94 inch@1.04-1.18 since@1.22-1.42 my@1.46-1.58 last@1.62-1.88 round.@1.94-2.28 Just@2.86-3.06 watching@3.12-3.46 that@3.50-3.63 corner@3.68-3.99 like@4.03-4.15 something's@4.19-4.57 there.@4.61-6.55");
const HEARD4_STEM = words("She's@0.47-0.66 done@0.68-0.82 that@0.86-1.00 every@1.06-1.26 shift.@1.32-1.64 For@1.99-2.13 weeks@2.17-2.43 nothing's@2.49-2.83 changed.@2.91-3.31 It's@3.40-3.48 just@3.52-3.68 the@3.72-3.82 medication.@3.84-4.46 You@4.48-4.63 know@4.68-4.87 that.@4.91-5.11");
/** where the stray words are in shot 3's time (film 21.7–22.9 s) */
const STRAY = [5.37, 6.57];

test("the switches: each new behaviour can be turned off on its own", () => {
  for (const [on, name] of [[voiceGateOn, "ACTED_VOICE_GATE"], [revealTowardOn, "ACTED_REVEAL_TOWARD"], [propLookOn, "ACTED_PROP_LOOK"], [noGrinOn, "ACTED_NO_GRIN"]] as const) {
    assert.equal(on({}), true, name);
    assert.equal(on({ [name]: "off" }), false, name);
    assert.equal(on({ [name]: " OFF " }), false, name);
  }
});

test("C · a word as compared, and a heard word that is the written one", () => {
  assert.equal(wordKey("Something's"), "somethings");
  assert.equal(wordKey("café,"), "cafe");
  assert.deepEqual(lineWords("Val, that corner — tell me"), ["val", "that", "corner", "tell", "me"]);
  assert.ok(sameWord("medications", "medication"));
  assert.ok(sameWord("there", "there"));
  assert.ok(!sameWord("the", "there"));
  assert.ok(!sameWord("an", "in"));
  assert.ok(wordMaxSeconds("there.") < 0.8);
});

test("C · the line's span in shot 3: every written word heard; the stretched last word cut to a word's length", () => {
  const stem = lineSpanFromWords(HEARD3_STEM, LINE3)!;
  assert.equal(stem.matched, 16);
  assert.equal(stem.of, 16);
  assert.equal(stem.end, 4.88);
  const mix = lineSpanFromWords(HEARD3_MIX, LINE3)!;
  assert.equal(mix.lastStart, 4.61);
  assert.ok(mix.end < 5.37, `the mix's "there." is cut before the stray starts: ${mix.end}`);
  // (somebody else's words are not this line)
  assert.equal(lineSpanFromWords(HEARD4_STEM, LINE3), null);
});

test("C · the stem's own runs: the line, then 0.45 s of the split's bleed, then the stray words — apart", () => {
  const runs = voicedRuns(STEM3);
  assert.deepEqual(runs.map((r) => [r.start, r.end]), [[0.1, 2.35], [2.85, 4.95], [5.4, 6.6]]);
  assert.deepEqual(voicedRuns([-80, -75, -70, -90]), []);
});

test("C · THE GATE of shot 3 keeps the whole line and takes the stray words out — from the stem's words and from the mix's", () => {
  for (const heard of [HEARD3_STEM, HEARD3_MIX]) {
    const g = voiceGate({ words: heard, line: LINE3, levels: STEM3, dur: 6.9 })!;
    assert.equal(g.spans.length, 1);
    const [a, b] = g.spans[0];
    assert.ok(a <= 0.19 - 0.05, "the first word is kept whole");
    assert.ok(b >= 4.95, "the last word's voice is kept whole");
    assert.ok(b + GATE_FADE < STRAY[0], `the stray words start after the fade: ${b}`);
    assert.ok(g.stray >= 1, `over a second of voice nobody wrote is taken out: ${g.stray}`);
  }
});

test("C · shot 4 has nothing stray: the gate leaves it as it is", () => {
  const g = voiceGate({ words: HEARD4_STEM, line: LINE4, levels: STEM4, dur: 5.35 })!;
  assert.ok(g.stray < 0.2, `nothing to take out: ${g.stray}`);
});

test("C · a shot nobody speaks in loses its vocal; words that are not the line leave it whole", () => {
  const none = voiceGate({ words: [], line: "", levels: STEM3, dur: 6.9 })!;
  assert.deepEqual(none.spans, []);
  assert.ok(none.stray > 5);
  assert.equal(gateVolume(none.spans), "volume=0");
  assert.equal(voiceGate({ words: HEARD4_STEM, line: LINE3, levels: STEM4, dur: 5.35 }), null);
  assert.equal(voiceGate({ words: null, line: LINE3, levels: STEM3, dur: 6.9 }), null);
});

test("C · the gate's filter: 1 inside, 0 outside, short fades, no double minus", () => {
  const f = gateVolume([[0, 5.1]]);
  assert.equal(f, "volume=eval=frame:volume=clip(min((t+0.060)/0.060\\,(5.160-t)/0.060)\\,0\\,1)");
  assert.ok(!/--/.test(f));
  assert.match(gateVolume([[1, 2], [3, 4]]), /^volume=eval=frame:volume=max\(clip\(/);
});

test("C · levels are read off 16-bit samples", () => {
  const pcm = new Uint8Array(1600 * 2 * 2);
  const v = new DataView(pcm.buffer);
  for (let k = 0; k < 1600; k++) v.setInt16(k * 2, 16384, true);
  const l = levelsOf(pcm, 16000, 0.1);
  assert.equal(l.length, 2);
  assert.ok(Math.abs(l[0] + 6.02) < 0.05);
  assert.ok(l[1] < -100);
});

test("C · THE TAKE ENDS WITH ITS LINE: shot 3 ends a breath after \"there.\", before the stray words; shot 4 is not cut", () => {
  const cut = strayTailCut({ words: HEARD3_MIX, line: LINE3, levels: MIX3, dur: 6.9 })!;
  assert.ok(cut >= 4.7 && cut <= 5.0, `the drop after the line: ${cut}`);
  assert.ok(cut + 0.45 <= STRAY[0], "with the usual breath after it, the take ends before the stray words");
  // (a take whose last word is not stretched and that has no words after it is not touched)
  assert.equal(strayTailCut({ words: HEARD3_STEM, line: LINE3, levels: MIX3, dur: 6.9 }), null);
  assert.equal(strayTailCut({ words: HEARD4_STEM, line: LINE4, levels: STEM4, dur: 5.35 }), null);
  // (two heard words after the line and no drop to find: the take ends where the last word can end)
  const after = [...HEARD3_STEM, { word: "let", start: 5.4, end: 5.5 }, { word: "it", start: 5.55, end: 5.6 }];
  const flat = MIX3.map(() => -20);
  assert.equal(strayTailCut({ words: after, line: LINE3, levels: flat, dur: 6.9 }), 4.88);
});

test("C · a wordless shot whose own words name a voiced sound keeps its vocal", () => {
  assert.ok(namesVoicedSound("a low moan drifts from the dark corner"));
  assert.ok(namesVoicedSound("she breathes hard against the door"));
  assert.ok(!namesVoicedSound("In the dark corner untouched by the night-light, Patient In Bed Nine stands rigid, facing the wall"));
  assert.ok(!namesVoicedSound("A soft wet scrape, low and slow, drags once across the floor from the dark corner"));
});

test("C · wired: the vocal is gated before a shot is voiced, and the take is told its line", () => {
  const src = read("app/lib/film-dialogue.server.ts");
  assert.match(src, /const revoiceAt = async \(idx: number\): Promise<void> => \{\n {4}await gateAt\(idx\);/);
  assert.match(src, /if \(!voiceGateOn\(\) \|\| sing \|\| gateTried\.has\(idx\)/);
  // (repair, 2026-12-02: never a shot two speak in — its joined line spoken in the other order cut the second line off)
  assert.match(src, /\.\.\.\(silent \|\| sing \|\| turnB \? \{\} : \{ line \}\) \}\);/);
  assert.match(src, /if \(voiceGateOn\(\) && opts\.line && words && !opts\.keepTail && !opts\.last\)/);
});

const MOMENT13 = "In the dark corner untouched by the night-light, Patient In Bed Nine stands rigid, facing the wall, thin white hair unmoving, one wet eye catching the faint glow as Valentina and Jamal freeze near the empty bed.";

test("B · where the thing is, and which way it faces, in its own words", () => {
  assert.equal(revealSpot(MOMENT13), "in the dark corner untouched by the night-light");
  assert.equal(revealSpot("At the far end of the corridor a woman stands under the exit sign"), "at the far end of the corridor a woman stands under the exit sign");
  assert.equal(revealSpot("She stands there"), "");
  assert.match(revealFacing(MOMENT13), /turned AWAY from the camera, its face to the wall/);
  assert.equal(revealFacing("she stares at them"), "");
});

test("B · THE REVEAL SEEN FROM BEHIND THE TWO: their backs in the foreground, it small and far where the words put it", () => {
  const refs = revealTowardRefs({ thing: "/renders/thing.jpg", two: "/renders/first.jpg" });
  assert.deepEqual(refs, { thing: 2, two: 3 });
  assert.deepEqual(revealTowardRefs({ thing: "", two: "/renders/first.jpg" }), { thing: 0, two: 2 });
  const p = revealTowardPicture({ nameA: "VALENTINA", nameB: "JAMAL", lookA: "long dark wavy hair worn loose, a navy cardigan over light-blue scrubs", lookB: "short dark curly hair and a full beard, charcoal-grey scrubs", moment: MOMENT13, thingKind: "figure", thingRef: refs.thing, twoRef: refs.two });
  assert.ok(p.length <= REVEAL_PICTURE_MAX, `${p.length}`);
  assert.match(p, /THE CAMERA IS BEHIND VALENTINA AND JAMAL/);
  assert.match(p, /seen from BEHIND/);
  assert.match(p, /the SAME two people as in reference image 3/);
  assert.match(p, /in the dark corner untouched by the night-light, stands ONE figure — the figure in reference image 2/);
  assert.match(p, /its look, never its pose/);
  assert.match(p, /turned AWAY from the camera/);
  assert.match(p, /SMALL and FAR/);
  assert.match(p, /never beside or between the two, never in the light, never near the camera/);
  assert.ok(!/\.\./.test(p), "no double stop");
  assert.ok(!/["“”]/.test(p));
  // (the editor that takes one picture is never told of a second)
  const one = revealTowardPicture({ nameA: "VALENTINA", nameB: "JAMAL", moment: MOMENT13, thingName: "THE PATIENT IN BED NINE", thingLook: "a frail old woman in a hospital gown, thin white hair" });
  assert.ok(!/reference image [23]/.test(one));
  assert.match(one, /THE PATIENT IN BED NINE: a frail old woman/);
  // (never longer than it is allowed)
  assert.ok(revealTowardPicture({ nameA: "A", nameB: "B", moment: MOMENT13.repeat(4), lookA: "x".repeat(400), lookB: "y".repeat(400), max: 1200 }).length <= 1200);
});

test("B · the reveal's clip is told the two face it, their backs to us", () => {
  const notes = { look: `Keep it. ${REVEAL_STAY} In the dark behind them stands the one this film already showed. ${REVEAL_REACT}`, lookTight: `${REVEAL_STAY} x`, lookShort: `${REVEAL_REACT}`, style: "s" };
  const t = towardClipNotes(notes, { stay: REVEAL_STAY, react: REVEAL_REACT });
  assert.ok(t.look.includes(TOWARD_STAY) && t.look.includes(TOWARD_REACT));
  assert.ok(!t.look.includes("faces in view") && !t.look.includes("turns to look at it"));
  assert.match(t.look, /Far beyond them, in the darkest part of the place, stands the one/);
  assert.equal(t.lookTight, `${TOWARD_STAY} x`);
  assert.equal(t.style, "s");
});

test("B · wired: only a horror film's standing figure, never at the cloth; three editors, the ladder as before", () => {
  const src = read("app/lib/film-dialogue.server.ts");
  // (repair, 2026-12-02: its wall test as the reveal's own picture and clip make it — never a face in a wall seen from behind)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was `!plain && !cloth` —
  //  a reveal whose words put it close ("right behind her") or a monster the maker picked is never the camera-from-behind FAR one)
  assert.match(src, /const towardOn = !!askOne && revealTowardOn\(\) && grammar\.restraint && !plain && !revealNear && !cloth && !tent && !!spkA && !!spkB && revealPart\(eventAt\(i\), \{ creature: creatureRef \|\| revealSeen, outdoors, cloth: false \}\) === "figure";/);
  assert.ok(src.includes("const revealNear = revealSaidNear(eventAt(i)) || threat?.from === \"cast\";"));
  // (round 6's repair: …and turned away in its clip when its picture is — `away`, behind ACTED_REVEAL_FACING)
  assert.ok(src.includes("if (revealedToward) playRules = towardClipNotes(playRules, { stay: REVEAL_STAY, react: REVEAL_REACT, ...(revealFacingOn() && revealFacing(eventAt(i)) ? { away: true } : {}) });"));
});

test("D · a thing in hand, named; read once; said to a later clip in the same place", () => {
  assert.deepEqual(heldProps("Valentina and Jamal sit at the nurses' station, a distant monitor beeping once as Jamal slowly stirs a cup."), ["cup"]);
  assert.deepEqual(heldProps("Jamal sets his cup down firmly while Valentina rubs at her bare arm, chasing off a sudden chill."), ["cup"]);
  assert.deepEqual(heldProps("Jamal taps a pen twice on the desk while Valentina slides a clipboard across toward him."), ["pen", "clipboard"]);
  assert.deepEqual(heldProps("the camera pushes in as she can see the open door"), []);
  assert.match(propLookAsk("cup"), /at most 8 words/);
  // (the reader's real answers on the seventh film's first frame, full size: Claude Sonnet 4.6, 2026-12-02)
  assert.equal(parsePropLook("A small beige paper coffee cup.", "cup"), "A small beige paper coffee cup");
  assert.equal(parsePropLook("A small white ceramic coffee mug.", "cup"), "A small white ceramic coffee mug");
  assert.equal(parsePropLook("NONE", "cup"), "");
  assert.equal(parsePropLook("There is no cup visible.", "cup"), "");
  assert.equal(propNote("cup", "A small beige paper coffee cup"), "The cup is the same small beige paper coffee cup seen earlier in this place — the same colour, size and material; never a different cup.");
  assert.equal(propNote("cup", ""), "");
  const src = read("app/lib/film-dialogue.server.ts");
  assert.match(src, /if \(!scenesArr\.slice\(0, i\)\.some\(\(s, j\) => locKeyAt\(j\) === key && heldProps\(s\.visual\)\.includes\(prop\)\)\) continue;/);
});

test("D · a frightened face never grins: said where the feeling may not smile, never to a creature", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.6; it was `horror || afraid`:
  //  any horror line that may not smile, and a frightened feel in ANY genre — a romance "stunned" at a proposal — were told the
  //  corners of the mouth stay down. Now a horror film's frightened line only.)
  assert.equal(noGrinFor({ speaker: "JAMAL", smile: false, horror: true, afraid: true }), NO_GRIN);
  assert.equal(noGrinFor({ speaker: "JAMAL", smile: false, horror: true }), "", "a horror line that is not frightened: no NO_GRIN");
  assert.equal(noGrinFor({ speaker: "JAMAL", smile: false, afraid: true }), "", "a frightened feel outside horror: no NO_GRIN");
  assert.equal(noGrinFor({ speaker: "JAMAL", smile: true, horror: true, afraid: true }), "");
  assert.equal(noGrinFor({ speaker: "JAMAL", smile: false }), "");
  assert.equal(noGrinFor({ speaker: "THE THING", creature: true, horror: true }), "");
  assert.equal(noGrinFor({ on: false, speaker: "JAMAL", horror: true }), "");
  assert.ok(NO_GRIN.length < 120 && NO_GRIN.length < KLING_PROMPT_MAX);
  assert.ok(!/["“”]/.test(NO_GRIN));
});

/* ═════ ROUND 13 · 4 — A VOICE AFTER THE LINE, IN THE SPEAKER'S OWN PITCH (ACTED_STRAY_VOICE) ═════
 * The tenth film's shot 8 (film 34.40–40.48 s; scratchpad tenth-film/diag/stray.md): "What?" in her own voice at 39.00–39.25 s,
 * −10 dB peak, 1.1 s after "…the sheets haven't even moved." — the take's own reaction to the pillow lifting by itself. WhisperX
 * wrote no word for it, talksOn said no, and the gate never ran. tests/fixtures/tenth-shot8.pcm is that shot's sound off the film
 * (16 kHz mono, 16-bit); the line's word times are where it was heard (35.08–37.98 s, "moved." from 37.22 s). */
const R = 16000;
/** 16-bit mono at R: parts that are a harmonic voice (`harm`) or a pure tone, over a faint noise floor; `hz2`: the pitch glides
 *  from hz to hz2 over the part (a voice moves — the repair) */
function sound(parts: Array<{ from: number; to: number; hz: number; hz2?: number; harm: boolean; amp: number }>, dur: number): Buffer {
  const n = Math.round(dur * R), b = Buffer.alloc(n * 2);
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff - 0.5; };
  for (let i = 0; i < n; i++) {
    const t = i / R;
    let v = 0.0005 * rnd();
    for (const p of parts) if (t >= p.from && t < p.to) {
      // (the phase of a linear glide: 2π(hz·τ + (hz2 − hz)·τ²/2D), τ from the part's start)
      const tau = t - p.from, D = p.to - p.from;
      const ph = 2 * Math.PI * (p.hz2 ? p.hz * tau + ((p.hz2 - p.hz) * tau * tau) / (2 * D) : p.hz * t);
      if (p.harm) for (let h = 1; h <= 5; h++) v += (p.amp / h) * Math.sin(ph * h);
      else v += p.amp * Math.sin(ph);
    }
    b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), i * 2);
  }
  return b;
}
const SYN_LINE = "one two three four five";
const SYN_WORDS = SYN_LINE.split(" ").map((w, k) => ({ word: w, start: 0.5 + k * 0.4, end: 0.8 + k * 0.4 }));
const SPOKEN = { from: 0.5, to: 2.4, hz: 200, harm: true, amp: 0.1 };

test("13 · the switch: ACTED_STRAY_VOICE on unless off", () => {
  assert.equal(strayVoiceOn({}), true);
  assert.equal(strayVoiceOn({ ACTED_STRAY_VOICE: "off" }), false);
  assert.equal(STRAY_VOICE.floor, 0.12);
});

test("13 · a voice in the line's own pitch after it is found; a 100 Hz drone, a click, or nothing is not", () => {
  // a 200 Hz voice says the line; 0.22 s rising 212 → 234 Hz a second after it — the "What?" (the tenth film's ran 213–232 Hz)
  const WHAT = { from: 3.4, to: 3.62, hz: 212, hz2: 234, harm: true, amp: 0.1 };
  const after = voiceAfterLineRun({ words: SYN_WORDS, line: SYN_LINE, pcm: sound([SPOKEN, WHAT], 5) });
  assert.ok(after && after.start >= 3.3 && after.end <= 3.7 && Math.abs(after.lineHz - 200) < 5 && after.lo > 205 && after.hi >= STRAY_VOICE.move * after.lo, JSON.stringify(after));
  // (THE REPAIR — both reviews: a steady tone in the speaker's own band is no voice — a held note, a drone beside a man's line, a
  //  monitor's beep: each would have bought a split and a gate)
  assert.equal(STRAY_VOICE.move, 1.03);
  assert.equal(voiceAfterLine({ words: SYN_WORDS, line: SYN_LINE, pcm: sound([SPOKEN, { from: 3.4, to: 3.62, hz: 220, harm: true, amp: 0.1 }], 5) }), false, "a held note in her pitch does not move");
  assert.equal(voiceAfterLine({ words: SYN_WORDS, line: SYN_LINE, pcm: sound([SPOKEN, { from: 3.0, to: 4.5, hz: 247, harm: true, amp: 0.1 }], 5) }), false, "a held score note");
  const MAN = { from: 0.5, to: 2.4, hz: 116, harm: true, amp: 0.1 };
  assert.equal(voiceAfterLine({ words: SYN_WORDS, line: SYN_LINE, pcm: sound([MAN, { from: 3.0, to: 4.5, hz: 100, harm: false, amp: 0.05 }], 5) }), false, "a 100 Hz drone after a man's line");
  assert.equal(voiceAfterLine({ words: SYN_WORDS, line: SYN_LINE, pcm: sound([SPOKEN, { from: 3.2, to: 3.6, hz: 500, harm: false, amp: 0.1 }], 5) }), false, "a monitor's beep");
  assert.equal(voiceAfterLine({ words: SYN_WORDS, line: SYN_LINE, pcm: sound([SPOKEN, { from: 3.0, to: 4.5, hz: 100, harm: false, amp: 0.1 }], 5) }), false, "a drone");
  const click = sound([SPOKEN], 5);
  for (let i = 0; i < 80; i++) click.writeInt16LE(Math.round((i % 2 ? 1 : -1) * 20000 * Math.exp(-i / 20)), (Math.round(3.5 * R) + i) * 2);
  assert.equal(voiceAfterLine({ words: SYN_WORDS, line: SYN_LINE, pcm: click }), false, "a click");
  assert.equal(voiceAfterLine({ words: SYN_WORDS, line: SYN_LINE, pcm: sound([SPOKEN], 5) }), false, "nothing after the line");
  // the line's last written word not heard: no span to look after
  assert.equal(voiceAfterLine({ words: SYN_WORDS.slice(0, 1), line: SYN_LINE, pcm: sound([SPOKEN, WHAT], 5) }), false);
  // …and the voice right after the line (inside STRAY_VOICE.after) is the line's own tail, not a stray
  assert.equal(voiceAfterLine({ words: SYN_WORDS, line: SYN_LINE, pcm: sound([{ ...SPOKEN, to: 2.6 }], 5) }), false);
});

test("13 · the tenth film's shot 8, its real sound: the stray is found at 39.11–39.23 s in her pitch — and the words alone never found it", () => {
  const pcm = fs.readFileSync(new URL("./fixtures/tenth-shot8.pcm", import.meta.url));
  const line = "There's something under her pillow, and the sheets haven't even moved.";
  const ws = line.split(" ");
  // heard 35.08–37.98 s (film) → 0.68–3.58 s in the shot; "moved." 37.22–37.98 → 2.82–3.58
  const words = ws.map((w, k) => (k < ws.length - 1 ? { word: w, start: 0.68 + (k * 2.14) / (ws.length - 1), end: 0.68 + ((k + 0.8) * 2.14) / (ws.length - 1) } : { word: w, start: 2.82, end: 3.58 }));
  assert.equal(talksOn(words, line), false, "what happened: the timer wrote no word after the line");
  const run = voiceAfterLineRun({ words, line, pcm })!;
  assert.ok(run, "found");
  assert.deepEqual([+(34.4 + run.start).toFixed(2), +(34.4 + run.end).toFixed(2)], [39.11, 39.23]);
  assert.ok(run.lo > 205 && run.hi < 240 && Math.abs(run.lineHz - 203) < 6, JSON.stringify(run));
});

test("13 · wired: only where talksOn said no, its sound read once, flagged shots gated at the lower floor; =off: talksOn alone, as before", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // (the round-2 pin's own prefix holds: tests/acted-picture-round2-repair.test.ts)
  assert.ok(eng.includes("opts.talked.on = talksOn((words as Array<TimedWord & { word?: string }>).map((w) => ({ word: String(w.word || \"\"), start: w.start, end: w.end })), opts.line) || voiceRanOn(pcmOf, words, opts.line, opts.talked);"));
  // (the repair — the render review: the take is decoded ONCE — trimClip's `pcmOf` — for this read and for strayTailCut both)
  assert.ok(eng.includes("function voiceRanOn(pcmOf: () => Buffer | null, words: TimedWord[], line: string, talked: { on: boolean; voice?: boolean }): boolean {\n  if (!strayVoiceOn()) return false;"));
  assert.ok(eng.includes("const run = voiceAfterLineRun({ words: heard, line, pcm });") && eng.includes("talked.voice = true;"));
  assert.ok(eng.includes("  const pcmOf = (): Buffer | null => {"));
  // never an end cut for it (only gated): voiceRanOn never touches endCap
  const fn = eng.slice(eng.indexOf("function voiceRanOn("), eng.indexOf("async function trimClip("));
  assert.ok(!fn.includes("endCap"));
  assert.ok(eng.includes("if (\"voice\" in talked && talked.voice === true) { strayVoiceAt.add(clips.length);"));
  assert.ok(eng.includes("if (\"voice\" in talkedAgain && talkedAgain.voice === true) strayVoiceAt.add(at); else strayVoiceAt.delete(at);"));
  assert.ok(eng.includes("const gated = await gateClipVoice(clips[idx], line, base, `shot ${idx + 1}`, strayVoiceAt.has(idx) ? STRAY_VOICE.floor : 0.2);"));
  assert.ok(eng.includes("if (gate.stray < floor) return clipPath;") && eng.includes("/** the least stray worth a gate (ROUND 13: a take flagged by its sound alone — voiceRanOn — STRAY_VOICE.floor: the tenth film's syllable was 0.25 s) */ floor = 0.2): Promise<string> {"));
});
