/* ROUND 14 · S1 · P2 — THE REVEAL SEEN FROM BEHIND: A BASE THAT SHOWS THEM BOTH, AND A LOOK AT THE RESULT (ACTED_REVEAL_BACKS).
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — its last picture (scratchpad eleventh-film/shots/shot13-first.jpg):
 * the two seen from behind, the patient far off in her corner — and the two are TWO short-haired MEN; VALENTINA is gone. Image 1
 * of that draw was the last frame of shot 10's take (JAMAL's back filling it, her face hidden behind him), handed on unread; and
 * nothing looked at who was in the result. Test draws afterwards, the SAME words from a picture that shows them both, came back
 * right — so the words are not touched in this round. What is added:
 *   · the picture the reveal is drawn from is one that shows both of the two — the place as the film left it, then as it now is,
 *     each kept only when whoSeen sees both; else the place's own picture;
 *   · the still is read once, coarsely, one word back — a woman-and-man cast: ONE WOMAN and ONE MAN nearest the camera; any other
 *     cast: the count only;
 *   · a clear NO: ONE redraw through the same chain as the first draw; the second kept only when it reads YES, else the FIRST.
 *     The picture is NEVER dropped for this read. No read, or an unclear answer: kept.
 * NOT here: a rewritten who-they-are sentence, an "on their feet" sentence, a read of what their backs look like.
 * Pure pieces by their values; the engine by its source text. Nothing is read or drawn here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  REVEAL_BACKS_COUNT_ASK, REVEAL_BACKS_PAIR_ASK, parseRevealBacks, revealBacksAgain, revealBacksAsk, revealBacksKeep, revealBacksOn, revealBacksSaid,
  revealTowardPicture, revealTowardRefs, womanAndMan,
} from "../app/lib/acted-picture.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]): string => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const ENG = read("app", "lib", "film-dialogue.server.ts");
const PIC = read("app", "lib", "acted-picture.ts");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** the eleventh film's last shot, word for word */
const SHOT13 = "In the shadowed corner the old patient in bed nine stands motionless, facing Valentina and Jamal, her sunken eyes wet and fixed.";

test("the switch: ACTED_REVEAL_BACKS on unless off", () => {
  assert.equal(revealBacksOn({}), true);
  assert.equal(revealBacksOn({ ACTED_REVEAL_BACKS: "on" }), true);
  assert.equal(revealBacksOn({ ACTED_REVEAL_BACKS: "look" }), true);
  assert.equal(revealBacksOn({ ACTED_REVEAL_BACKS: "off" }), false);
  assert.equal(revealBacksOn({ ACTED_REVEAL_BACKS: " OFF " }), false);
  // (its own switch: the reveal seen from behind stays on with it off)
  assert.equal(revealBacksOn({ ACTED_REVEAL_TOWARD: "off" }), true);
});

test("the two asks, word for word — one image, one word back", () => {
  assert.equal(REVEAL_BACKS_PAIR_ASK, "Look at this film frame. The people NEAREST the camera are seen from behind: look only at them, never at anyone small and far off beyond them. Are the two people nearest the camera ONE WOMAN and ONE MAN? Judge by hair, build and clothes. Answer NO only when it is plain — both are men, both are women, or only one person is nearest the camera. Answer with ONE word: YES or NO.");
  assert.equal(REVEAL_BACKS_COUNT_ASK, "Look at this film frame. The people NEAREST the camera are seen from behind: look only at them, never at anyone small and far off beyond them. Are there TWO people nearest the camera? Answer NO only when it is plain — only one person is nearest the camera, or more than two are. Answer with ONE word: YES or NO.");
  // coarse: sex and number only — never hair, clothes or a name (a reader may say NO over wavy against straight)
  for (const ask of [REVEAL_BACKS_PAIR_ASK, REVEAL_BACKS_COUNT_ASK]) {
    assert.ok(ask.endsWith("Answer with ONE word: YES or NO.") && ask.includes("never at anyone small and far off beyond them"), "the far figure is never counted");
    assert.ok(!/VALENTINA|JAMAL|cardigan|fleece|wavy|long|short/i.test(ask));
  }
  assert.ok(!REVEAL_BACKS_COUNT_ASK.includes("WOMAN") && !/\bMAN\b/.test(REVEAL_BACKS_COUNT_ASK), "the count only");
});

test("which cast gets which ask: a woman and a man — one of each; any other cast — the count only", () => {
  // VALENTINA and JAMAL, either way round
  assert.equal(womanAndMan("f", "m"), true);
  assert.equal(womanAndMan("m", "f"), true);
  assert.equal(revealBacksAsk("f", "m"), REVEAL_BACKS_PAIR_ASK);
  assert.equal(revealBacksAsk("m", "f"), REVEAL_BACKS_PAIR_ASK);
  // two women, two men, a sex the film does not know: from behind a coarse read cannot tell two of a kind apart
  for (const [a, b] of [["f", "f"], ["m", "m"], ["f", null], [null, "m"], [null, null], [undefined, undefined], ["m", undefined]] as const) {
    assert.equal(womanAndMan(a, b), false, `${a}/${b}`);
    assert.equal(revealBacksAsk(a, b), REVEAL_BACKS_COUNT_ASK, `${a}/${b}`);
  }
});

test("the answer: YES, a clear NO, or no read — an unclear answer is no read", () => {
  assert.deepEqual(["YES", "No.", "maybe", ""].map(parseRevealBacks), [true, false, null, null]);
  assert.equal(parseRevealBacks("yes"), true);
  assert.equal(parseRevealBacks("**YES**"), true);
  assert.equal(parseRevealBacks("Yes — one woman and one man."), true);
  assert.equal(parseRevealBacks(" NO\n"), false);
  assert.equal(parseRevealBacks("**No** — both are men."), false);
  for (const unclear of ["I cannot tell from behind.", "NOT SURE", "Nobody is nearest the camera", "Two people. YES", null, undefined, 3]) assert.equal(parseRevealBacks(unclear), null, String(unclear));
});

test("drawn once more only on a clear NO; the second kept only when it reads YES, else the FIRST — on every combination, never neither", () => {
  assert.equal(revealBacksAgain(false), true);
  for (const first of [true, null, undefined]) assert.equal(revealBacksAgain(first), false, String(first));
  const kept: Record<string, "first" | "second"> = {};
  for (const first of [true, false, null, undefined]) for (const second of [true, false, null, undefined]) kept[`${first}/${second}`] = revealBacksKeep(first, second);
  assert.deepEqual(kept, {
    // (a first that read YES, or was not read, is never drawn again — whatever a second might say, it stays)
    "true/true": "first", "true/false": "first", "true/null": "first", "true/undefined": "first",
    // a clear NO: the second only on YES; NO again, no read of it, or it did not come (undefined): the first
    "false/true": "second", "false/false": "first", "false/null": "first", "false/undefined": "first",
    "null/true": "first", "null/false": "first", "null/null": "first", "null/undefined": "first",
    "undefined/true": "first", "undefined/false": "first", "undefined/null": "first", "undefined/undefined": "first",
  });
  // what the shot's record says of it
  assert.equal(revealBacksSaid(true), "YES");
  assert.equal(revealBacksSaid(null), "no read - kept");
  assert.equal(revealBacksSaid(undefined), "no read - kept");
  assert.equal(revealBacksSaid(false, true), "NO - drawn once more: YES");
  assert.equal(revealBacksSaid(false, false), "NO - drawn once more: NO - the first is kept");
  assert.equal(revealBacksSaid(false, null), "NO - drawn once more: no read - the first is kept");
  assert.equal(revealBacksSaid(false), "NO - the second picture did not come: the first is kept");
  assert.equal(revealBacksSaid(false, undefined), "NO - the second picture did not come: the first is kept");
});

test("NOT in this round: the reveal's own words are as they were — who they are, where they stand", () => {
  // the builder's signature and its who-they-are sentence, as written before this round
  assert.ok(PIC.includes("export function revealTowardPicture(o: { nameA: string; nameB: string; lookA?: string | null; lookB?: string | null; facts?: string | null; moment: string; twoRef?: number; thingRef?: number; thingKind?: \"creature\" | \"figure\" | \"scene\" | null; thingName?: string | null; thingLook?: string | null; outdoors?: boolean; max?: number; /** the switches (round 6 — revealFacingOn); unset: the process's */ env?: Record<string, string | undefined> }): string {"));
  assert.ok(PIC.includes("    `They are the SAME two people as in reference image ${o.twoRef || 1}: ${withLooks ? `${look(a, o.lookA)}; ${look(b, o.lookB)}` : `${a} and ${b}`} — the same hair worn the same way, the same skin tone and build, the same clothes in the same colours.${o.facts && withLooks ? ` ${one(o.facts)}` : \"\"}`,"));
  assert.ok(PIC.includes("  for (const [m, l] of [[true, true], [false, true], [false, false]] as Array<[boolean, boolean]>) { const p = parts(m, l); if (p.length <= max) return p; }"));
  // the new pieces stand beside it: after revealTowardRefs, before the builder
  const refsAt = PIC.indexOf("export function revealTowardRefs(");
  const onAt = PIC.indexOf("export const revealBacksOn = ");
  const builderAt = PIC.indexOf("export function revealTowardPicture(");
  assert.ok(refsAt > 0 && onAt > refsAt && builderAt > onAt);
  for (const name of ["export const womanAndMan = ", "export const REVEAL_BACKS_PAIR_ASK = ", "export const REVEAL_BACKS_COUNT_ASK = ", "export function revealBacksAsk(", "export function parseRevealBacks(", "export const revealBacksAgain = ", "export function revealBacksKeep(", "export function revealBacksSaid("]) {
    assert.ok(PIC.indexOf(name) > onAt && PIC.indexOf(name) < builderAt, name);
  }
  // the eleventh film's ask: today's sentences, and none of the ones this round leaves out
  const refs = revealTowardRefs({ thing: "/renders/patient.jpg", two: "/renders/corridor.jpg" });
  const ask = revealTowardPicture({ nameA: "VALENTINA", nameB: "JAMAL", lookA: "a woman with long dark wavy hair worn loose, lilac scrubs under an open dark cardigan", lookB: "a man with short black coiled hair and a short beard, a grey fleece pullover over a navy scrub top", moment: SHOT13, thingKind: "figure", thingRef: refs.thing, twoRef: refs.two });
  assert.ok(ask.includes("They are the SAME two people as in reference image 3: VALENTINA — a woman with long dark wavy hair worn loose, lilac scrubs under an open dark cardigan; JAMAL — a man with short black coiled hair and a short beard, a grey fleece pullover over a navy scrub top — the same hair worn the same way, the same skin tone and build, the same clothes in the same colours."));
  assert.ok(ask.includes("frozen where they stand, both turned toward the far dark part of this room, staring into it."));
  assert.ok(ask.includes("FAR BEYOND THEM, deep in the picture, in the shadowed corner, stands ONE figure — the figure in reference image 2"));
  assert.ok(!/ONE WOMAN AND ONE MAN|on their feet|has stood up|on (?:her|his) shoulders/i.test(ask));
});

test("the engine · the base: each candidate kept only when both are seen in it, else the place's own picture — off: revealBase, no read", () => {
  // the lines it sits beside are as they were
  assert.ok(ENG.includes("const revealNow = placeLeft(i);") && ENG.includes("const revealBase = abs(revealNow || shownAt(i) || master.url);"));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was `!plain && !cloth`:
  //  a reveal its words put close, or a picked monster, is never the far one seen from behind — `!revealNear`)
  const towardOn = ENG.indexOf("const towardOn = !!askOne && revealTowardOn() && grammar.restraint && !plain && !revealNear && !cloth && !tent && !!spkA && !!spkB && revealPart(eventAt(i), { creature: creatureRef || revealSeen, outdoors, cloth: false }) === \"figure\";");
  const firstTwo = ENG.indexOf("const firstTwo = towardOn ? locOrder.map((k) => masters[k]).find((m) => !!m?.url && !m.strangers && [m.a, m.b].sort().join(\"|\") === twoKeys && !m.small) : undefined;", towardOn);
  const backsOn = ENG.indexOf("      const backsOn = towardOn && revealBacksOn();\n      let towardBase = revealBase;\n      if (backsOn && (revealNow || shownAt(i))) {\n", firstTwo);
  const input = ENG.indexOf("      const towardInput = [towardBase, ...(thingFace ? [thingFace] : []), ...(twoUrl ? [twoUrl] : [])];\n", backsOn);
  assert.ok(ENG.indexOf("const revealBase = abs(revealNow || shownAt(i) || master.url);") < towardOn && towardOn > 0 && firstTwo > towardOn && backsOn > firstTwo && input > backsOn, "in order");
  // switch off (or a reveal not seen from behind): `towardBase` IS `revealBase`, and the reads are inside the one `if` it opens
  const guard = ENG.slice(backsOn, input);
  // (raised on purpose by round 15 · S4 — ACTED_RETURN_STATE, the twelfth film "The Pillow's Secret": it was 3 and 3. The fourth is
  //  the return state's own line after the guard — a base that fell to the place's FIRST picture is, in a visit drawn as the story
  //  left it, that picture instead; "" with its switch off, so with both switches off `towardBase` is still `revealBase`. Pinned
  //  in tests/acted-round15-return-state.test.ts.)
  assert.equal(count(ENG, "towardBase = "), 4, "set to revealBase, then only inside the guard — and the return state's line after it");
  assert.equal(count(guard, "towardBase = "), 4);
  assert.equal(count(guard, "      if (towardOn && towardBase === abs(master.url) && returnPicAt(i)) {\n        towardBase = abs(returnPicAt(i))!;"), 1);
  assert.equal(count(ENG, "revealBacksOn()"), 1);
  // the candidates, in order: the place as the film left it, then as it now is — each through the engine's memoised whoSeen
  assert.ok(guard.includes("for (const [what, u] of [[\"the place as the film left it\", revealNow], [\"the place as it now is\", shownAt(i)]] as Array<[string, string]>) {\n          if (!u) continue;\n          if (bothSeen(await whoSeen(u))) { towardBase = abs(u); from = what; break; }\n          lost.push(what);\n        }\n        if (!from) towardBase = abs(master.url);"));
  assert.equal(count(guard, "await whoSeen("), 1);
  // logged in one line and kept for the shot
  // (changed on purpose by S2's review of S1, follow-up e — the middle line was `lookNote(i, "base", baseSaid);`: noted there, the
  //  record said "drawn from …" of a picture that might never come. It is held in `baseNote` and noted only AFTER the draw —
  //  pinned in its own test below.)
  assert.ok(guard.includes("const baseSaid = `${lost.length ? `${lost.join(\" and \")} lost a face - ` : \"both seen - \"}drawn from ${from || \"the place's own picture\"}`;\n        baseNote = baseSaid;\n        console.log(`[testmovie] shot ${i + 1}: the reveal from behind, the picture it is drawn from — ${baseSaid}`);"));
  // the from-behind ladder draws from it — all three editors; the reveal drawn INTO the place keeps revealBase, as pinned
  assert.equal(count(ENG, "[\"google/nano-banana-pro\", { prompt: towardAsk, image_input: towardInput, aspect_ratio: aspect, output_format: \"jpg\", resolution: \"2K\" }],"), 2);
  assert.equal(count(ENG, "[\"black-forest-labs/flux-kontext-pro\", { prompt: towardOne, input_image: towardBase, aspect_ratio: aspect, output_format: \"jpg\", output_quality: 92 }],"), 2);
  assert.equal(count(ENG, "[\"bytedance/seedream-4.5\", { prompt: fitStoryPrompt(towardAsk), image_input: towardInput, aspect_ratio: aspect, size: \"2K\", max_images: 1 }],"), 2);
  assert.ok(!ENG.includes("prompt: towardOne, input_image: revealBase"));
  assert.ok(ENG.includes("[\"google/nano-banana-pro\", { prompt: ask, image_input: [revealBase, ...(thingFace ? [thingFace] : [])], aspect_ratio: aspect, output_format: \"jpg\", resolution: \"2K\" }],"));
  assert.ok(ENG.includes("[\"black-forest-labs/flux-kontext-pro\", { prompt: askOne, input_image: revealBase, aspect_ratio: aspect, output_format: \"jpg\", output_quality: 92 }],"));
});

test("the engine · the still: read once after the first draw; ONE redraw through the same chain; the picture never dropped", () => {
  const reveal = ENG.indexOf("if (!seedAbs && lastReveal && master?.url && stagingOf(master)) {");
  const firstDraw = ENG.indexOf("try { const drawn = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), \"jpg\")); seedAbs = drawn ? abs(await clothedOrDropped(drawn, aspect)) : undefined; }", reveal);
  const look = ENG.indexOf("      if (backsOn && seedAbs && towardAsk) {\n", firstDraw);
  const toward = ENG.indexOf("      if (seedAbs && towardAsk) revealedToward = true;\n", look);
  const revealed = ENG.indexOf("if (seedAbs) { revealed = true;", toward);
  assert.ok(reveal > 0 && firstDraw > reveal && look > firstDraw && toward > look && revealed > toward, "after the first draw, before the reveal is taken as drawn");
  assert.equal(count(ENG, "if (backsOn && seedAbs && towardAsk) {"), 1);
  const block = ENG.slice(look, toward);
  // whose sex: the page's own word for them first, else read off their look
  assert.ok(block.includes("const g = (opts.castGenders || []).find((x) => nameTok(x.name) === nameTok(n))?.gender;\n          return g === \"f\" || g === \"m\" ? { sex: g, by: \"the cast\" } : { sex: genderOfDescription(castLooks[firstName(n)] || \"\"), by: \"their look\" };"));
  assert.ok(block.includes("const sexA = sexOf(spkA), sexB = sexOf(spkB);\n        const backsAsk = revealBacksAsk(sexA.sex, sexB.sex);"));
  // one read of the first picture, on the reads' model, one word back
  assert.ok(block.includes("const backsFirst = parseRevealBacks(await readWith(seedAbs, backsAsk, 8));\n        let backsSecond: boolean | null | undefined;\n        if (revealBacksAgain(backsFirst)) {"));
  // ONE redraw: the from-behind ladder again — the same asks, the same pictures, the same looks (letterbox off, clothed or dropped)
  assert.equal(count(block, "for (const [model, input] of ["), 1);
  assert.equal(count(ENG, "const redrawn = await removeLetterbox("), 1);
  assert.ok(block.includes("if (again) break;\n            try { const redrawn = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), \"jpg\")); again = redrawn ? abs(await clothedOrDropped(redrawn, aspect)) : undefined; }"));
  assert.ok(block.indexOf("{ prompt: towardAsk, image_input: towardInput,") < block.indexOf("{ prompt: towardOne, input_image: towardBase,") && block.indexOf("{ prompt: towardOne, input_image: towardBase,") < block.indexOf("{ prompt: fitStoryPrompt(towardAsk), image_input: towardInput,"), "the three editors in the first draw's order");
  // the second is read the same way and kept only on YES; the picture is never dropped for this read
  assert.ok(block.includes("backsSecond = again ? parseRevealBacks(await readWith(again, backsAsk, 8)) : undefined;\n          if (again && revealBacksKeep(backsFirst, backsSecond) === \"second\") { seedAbs = again;"));
  assert.equal(count(block, "seedAbs = "), 1, "the only thing it does to the picture: take the second");
  assert.ok(!block.includes("seedAbs = undefined") && !block.includes("seedAbs = \"\""));
  assert.equal(count(block, "await readWith("), 2);
  // every decision in one line, and on the shot
  assert.ok(block.includes("console.log(`[testmovie] shot ${i + 1}: the reveal from behind, read (${backsAsked}): NO — drawn ONCE more`);"));
  assert.ok(block.includes("console.log(`[testmovie] shot ${i + 1}: the reveal from behind, drawn once more — read: YES — the SECOND picture is kept`);"));
  assert.ok(block.includes("else console.error(`[testmovie] shot ${i + 1}: the reveal from behind, drawn once more — ${!again ? \"the second picture did not come\" : backsSecond === false ? \"read: NO again\" : \"no read of it came\"}: the FIRST picture is kept (never dropped for this read — LOOK at who the two in front are)`);"));
  assert.ok(block.includes("} else console.log(`[testmovie] shot ${i + 1}: the reveal from behind, read (${backsAsked}): ${backsFirst ? \"YES\" : \"no read came, or no clear answer: kept\"}`);"));
  assert.ok(block.trimEnd().endsWith("lookNote(i, \"backs\", revealBacksSaid(backsFirst, backsSecond));\n      }"));
  // the first draw's own lines, as pinned elsewhere
  assert.ok(ENG.includes("if (!ask || seedAbs) break;"));
  assert.equal(count(ENG, "seedAbs = drawn ? abs(await clothedOrDropped(drawn, aspect)) : undefined;"), 1);
});

/* ═════ S2 — THE REVIEW OF S1: two follow-ups to the reveal from behind, each behind ACTED_REVEAL_BACKS ═════ */

test("d · a creature as one of the two, or in the cast: the still is NOT read (the base guard stays) — logged, and noted on the shot", () => {
  const firstDraw = ENG.indexOf("seedAbs = drawn ? abs(await clothedOrDropped(drawn, aspect)) : undefined; }");
  // its own `if`, in front of the read's — whose line is as it was (pinned above), now its `else`
  const skip = ENG.indexOf("      if (backsOn && seedAbs && towardAsk && (castHasCreature || creatureNamed(spkA) || creatureNamed(spkB))) {\n        lookNote(i, \"backs\", \"not read - a creature in the two\");\n", firstDraw);
  const read = ENG.indexOf("      } else\n      if (backsOn && seedAbs && towardAsk) {\n", skip);
  assert.ok(firstDraw > 0 && skip > firstDraw && read > skip, "in order");
  const block = ENG.slice(skip, read);
  // nothing is read, drawn or taken from the picture for it
  assert.equal(count(block, "await readWith("), 0);
  assert.equal(count(block, "repRun("), 0);
  assert.equal(count(block, "seedAbs = "), 0);
  assert.ok(block.includes("console.log(`[testmovie] shot ${i + 1}: the reveal from behind — NOT read for who the two in front are: a creature is one of the two, or in the cast (the picture as it came)`);"));
  // behind the same switch (backsOn), and the reveal is still taken as drawn from behind
  assert.equal(count(ENG, "revealBacksOn()"), 1);
  assert.ok(ENG.indexOf("      if (seedAbs && towardAsk) revealedToward = true;\n", read) > read);
  // the base guard asks nothing about a creature: the picture it is drawn from still shows them both
  const guard = ENG.slice(ENG.indexOf("      const backsOn = towardOn && revealBacksOn();\n"), ENG.indexOf("      const towardInput = [towardBase,"));
  assert.ok(guard.includes("if (bothSeen(await whoSeen(u))) { towardBase = abs(u); from = what; break; }") && !/creature/i.test(guard));
  // two notes under the key now: this one, and what the read decided
  assert.equal(count(ENG, "lookNote(i, \"backs\","), 2);
});

test("e · the base note: only AFTER the draw, saying so when the picture did not come — and the place's own picture where this visit has no later still", () => {
  const backsOn = ENG.indexOf("      const backsOn = towardOn && revealBacksOn();\n");
  const input = ENG.indexOf("      const towardInput = [towardBase,", backsOn);
  const firstDraw = ENG.indexOf("seedAbs = drawn ? abs(await clothedOrDropped(drawn, aspect)) : undefined; }", input);
  // held, empty, from before the guard
  assert.ok(ENG.slice(0, backsOn).trimEnd().endsWith("      let baseNote = \"\";"));
  // no later still to consider: the record says that too (no read is made for it)
  const none = ENG.slice(backsOn, input).indexOf("      if (backsOn && !(revealNow || shownAt(i))) baseNote = \"the place's own picture (no later still this visit)\";\n");
  assert.ok(none > 0);
  assert.equal(count(ENG, "baseNote = "), 3, "empty, what the guard found, or no later still");
  // noted ONCE, after the first draw's ladder and before the still is read — with what became of the draw
  const note = ENG.indexOf("      if (backsOn && baseNote) {\n        lookNote(i, \"base\", seedAbs ? baseNote : `${baseNote} - the picture did not come`);\n", firstDraw);
  const look = ENG.indexOf("      if (backsOn && seedAbs && towardAsk) {\n", firstDraw);
  assert.ok(backsOn > 0 && input > backsOn && firstDraw > input && note > firstDraw && look > note, "in order");
  assert.equal(count(ENG, "lookNote(i, \"base\","), 1);
  assert.equal(count(ENG.slice(backsOn, firstDraw), "lookNote("), 0, "nothing is noted before the draw");
  assert.ok(ENG.slice(note, look).includes("if (!seedAbs) console.error(`[testmovie] shot ${i + 1}: the reveal from behind — its picture did not come (it was to be: ${baseNote})`);"));
});
