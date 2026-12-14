import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { castSignature, irSignature, signatureFeatures } from "../app/lib/figure-pose.ts";
import { HEARD_MIN_SOUND_S, SPEECH_BAND_FILTER, heardPollMs, soundedSeconds } from "../app/lib/clip-trim.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const GREY = "He is a dead man walking who still looks like a real person: ashen grey human skin, clouded milky eyes, and his lips always drawn into a small, perfectly round open mouth, a dark O no bigger than a coin. Keep the torn dirt-stained checked shirt, the worn trousers and the one boot. No wounds, no blood, no bone showing.";

// 2026-12-13, house "The Back Door (2)": the still step grew to 84–93 s — skin and eye COLOUR judged missing in IR
test("in infrared the still is looked at only for what black-and-white can show — never skin or eye colour", () => {
  const g = castSignature(GREY);
  const ir = irSignature(g);
  assert.deepEqual(signatureFeatures(ir), ["his lips always drawn into a small, perfectly round open mouth, a dark O no bigger than a coin", "the torn dirt-stained checked shirt", "the worn trousers", "the one boot"]);
  assert.ok(ir.startsWith("ALWAYS, EVERY FRAME, whatever they do: ") && ir.endsWith("— never straightened, dropped or closed."));
  const n = castSignature("She looks like a real human woman, wrong ONLY in the faint waxy sheen of her skin and her fixed, unmoving smile: an ordinary human body. Keep the short dark set hair, the grey cardigan.");
  assert.deepEqual(signatureFeatures(irSignature(n)), ["her fixed, unmoving smile", "the short dark set hair", "the grey cardigan"]);
  // (nothing colour-only: the same signature back)
  const plain = "ALWAYS, EVERY FRAME, whatever they do: her head tilted hard to one side; the long white nightdress — never straightened.";
  assert.equal(irSignature(plain), plain);
  const ht = src("../app/lib/house-take.server.ts");
  assert.ok(ht.includes("houseLightOf({ ir, tod: o.tod }) === \"ir\" ? irSignature(sig) : sig);"));
  // (the prompt still says the whole signature)
  assert.ok(ht.includes("+ held + (sig ? ` ${sig}` : \"\") + solid;"));
});

// 2026-12-13, phone "The Hallway Light (2)": listen:90.1 on a 10 s silent take
test("a take with nothing in the voice band is never sent to be heard; a short take is waited on 30 s at most", () => {
  const silent = "[Parsed_silencedetect_2 @ 0] silence_start: 0\n[Parsed_silencedetect_2 @ 0] silence_end: 10.005 | silence_duration: 10.005\n";
  const tone = "[Parsed_silencedetect_2 @ 0] silence_start: 0\n[Parsed_silencedetect_2 @ 0] silence_end: 4.000188 | silence_duration: 4.000188\n[Parsed_silencedetect_2 @ 0] silence_start: 5.500437\n[Parsed_silencedetect_2 @ 0] silence_end: 10.005333 | silence_duration: 4.504896\n";
  assert.equal(soundedSeconds(silent, 10), 0);
  assert.equal(soundedSeconds("[x] silence_start: 0\n", 10), 0);
  assert.equal(soundedSeconds(tone, 10), 1.5);
  assert.equal(soundedSeconds("", 10), 10);
  assert.equal(soundedSeconds(tone, 0), 0);
  assert.ok(HEARD_MIN_SOUND_S <= 0.5 && SPEECH_BAND_FILTER.startsWith("highpass=f=300,lowpass=f=3400,silencedetect="));
  assert.deepEqual([heardPollMs(10), heardPollMs(12), heardPollMs(15), heardPollMs(0)], [30_000, 30_000, 90_000, 90_000]);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("if (sounded < HEARD_MIN_SOUND_S) {") && t.includes("heardPollMs(seconds), \"take-words\")"));
  assert.ok(!t.includes("\"en\"), 90_000, \"take-words\")"));
});
