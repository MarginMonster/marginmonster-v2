/* ROUND 14 · S1 — WHAT A LATER PICTURE GROWS OUT OF (the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05).
 *
 * P1 · ACTED_HANDON_SEEN. Shot 10 — a spoken shot of the two in room nine — ended with JAMAL's back filling the frame and
 * VALENTINA's face hidden behind him (scratchpad eleventh-film/shots/shot10-last.jpg). Nobody looked at that frame: only a wordless
 * shot's or a sighting's last frame was read. It was handed on as "the last frame that had the two" and kept as the room's latest
 * still, so shot 11's single was cut from it (the back drawn as a belted grey robe) and the reveal was drawn from it (two men).
 * A spoken two-shot's last frame is now read with the engine's own memoised whoSeen when the shot after it takes something from
 * it; one that lost a face is not the frame the next cut-in is drawn from, nor the place's latest still. The real last frame is
 * left alone for a shot that carries straight on.
 *
 * P9a · THE SHOT'S `look`. What a read decided is logged AND kept on the shot — beside its prompt in the job's record and on the
 * piece — so a film can be diagnosed without the server's log. Left out when no read spoke of the shot.
 *
 * Pure pieces by their values; the engine by its source text. Nothing is read, drawn or filmed here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bothSeen, handOnRead, handOnSeenOn, shotLookOf, shotLookWith } from "../app/lib/acted-picture.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

/** the shot AFTER a spoken two-shot, as the engine tells it: a plain carry-on of the same two */
const PLAIN = { here: true, tr: "continue", spoken: true, plan: "two", last: false, alone: false, sighting: false, anchor: false };

test("the switch: ACTED_HANDON_SEEN on unless off", () => {
  assert.equal(handOnSeenOn({}), true);
  assert.equal(handOnSeenOn({ ACTED_HANDON_SEEN: "on" }), true);
  assert.equal(handOnSeenOn({ ACTED_HANDON_SEEN: "1" }), true);
  assert.equal(handOnSeenOn({ ACTED_HANDON_SEEN: "off" }), false);
  assert.equal(handOnSeenOn({ ACTED_HANDON_SEEN: " OFF " }), false);
});

test("is the frame read — only when the shot after it is here and is not a plain carry-on of the same two", () => {
  // a line the writer planned as the two, same place, same camera: not read (it grows out of the real last frame, and
  // ACTED_SPEAKER_SEEN looks at that)
  assert.equal(handOnRead(PLAIN), false);
  // the eleventh film: shot 10 (the two) → shot 11, a planned single of JAMAL in the same room
  assert.equal(handOnRead({ ...PLAIN, plan: "single" }), true);
  // …and everything else that takes something from the frame, or is a fresh picture
  assert.equal(handOnRead({ ...PLAIN, plan: "over" }), true, "over a shoulder");
  assert.equal(handOnRead({ ...PLAIN, plan: null }), true, "a script that plans nothing: its cut is dealt by the rules");
  assert.equal(handOnRead({ ...PLAIN, spoken: false, plan: null }), true, "a wordless beat — an insert, a close-up, a move, a hold");
  assert.equal(handOnRead({ ...PLAIN, tr: "angle" }), true, "a new camera");
  assert.equal(handOnRead({ ...PLAIN, last: true }), true, "the film's last shot — the reveal");
  assert.equal(handOnRead({ ...PLAIN, alone: true }), true, "one of them alone: the stretch's picture is drawn from the place");
  assert.equal(handOnRead({ ...PLAIN, sighting: true }), true, "a sighting is drawn into the place as the film left it");
  assert.equal(handOnRead({ ...PLAIN, anchor: true }), true, "a fresh angle is due");
  // another place next: nothing of this frame is handed on
  for (const next of [PLAIN, { ...PLAIN, plan: "single" }, { ...PLAIN, tr: "location", last: true }, { ...PLAIN, spoken: false }]) assert.equal(handOnRead({ ...next, here: false }), false);
  assert.equal(handOnRead({}), false);
  // what "lost a face" is: the engine's own bothSeen — a read that cannot be made never costs the frame
  assert.equal(bothSeen({ both: false, figure: null }), false);
  assert.equal(bothSeen({ both: true, figure: null }), true);
  assert.equal(bothSeen(null), true);
});

test("the engine: read beside the older reads, after the pinned hand-on line, before the place's latest still is kept", () => {
  assert.ok(ENG.includes("import { handOnRead, handOnSeenOn, parseRevealBacks, revealBacksAgain, revealBacksAsk, revealBacksKeep, revealBacksOn, revealBacksSaid, shotLookOf, shotLookWith, womanAndMan, type CastSex } from \"./acted-picture\";"));
  // the lines it sits beside are as they were
  const handOn = ENG.indexOf("if (soloSpoken) single = false;\n    const twoBefore = twoFrame;\n    if (single || overShoulder) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;");
  const lost = ENG.indexOf("    let twoLost = false;\n", handOn);
  const older = ENG.indexOf("} else if (silent && !horror && !soloName && master?.url && prevFrameUrl && !(beat && beat !== \"hold\")) {", lost);
  const olderEnd = ENG.indexOf("if (!both) { twoLost = true; prevFrameUrl = (carryOn && i + 1 < scenesArr.length ? placeLeft(i + 1) || shownAt(i + 1) : \"\") || master.url; }\n    }\n", older);
  const read = ENG.indexOf("    if (handOnSeenOn() && (photoCuts || carryOn) && !silent && !sighted && !single && !overShoulder && !soloName && !runSolo && master?.url && prevFrameUrl && i + 1 < scenesArr.length\n", olderEnd);
  const stillKept = ENG.indexOf("if (carryOn && master?.url && prevFrameUrl && !soloName && !runSolo && !single && !overShoulder && !twoLost && !(sightHold && sighted)) {\n      placeLast[locKeyAt(i)] = { url: prevFrameUrl, at: i };", read);
  assert.ok(handOn > 0 && lost > handOn && older > lost && olderEnd > older && read > olderEnd && stillKept > read, "in order");
  // …a SPOKEN shot of the two only: never a wordless shot or a sighting (the older reads), a cut-in, a shot one is alone in
  assert.equal(count(ENG, "if (handOnSeenOn() && "), 1);
  const block = ENG.slice(read, ENG.indexOf("    // THE PLACE AS THE FILM LEFT IT (the sixth film, item 4 — placeLeft, above)", read));
  // what it is told of the shot after it
  assert.ok(block.includes("&& handOnRead({ here: locKeyAt(i + 1) === locKeyAt(i), tr: transitionAt(i + 1), spoken: !wordless(scenesArr[i + 1].caption), plan: !photoCuts ? \"two\" : beatsOn ? shotPlanOfIn(scenesArr[i + 1]) : null, last: i + 1 === scenesArr.length - 1, alone: inSoloRun(i + 1) || !!scenesArr[i + 1].solo, sighting: sightOn && !!sightingOf({ moment: eventAt(i + 1), startedFrom: startedFrom(i + 1, transitionAt(i + 1)), speakers: [spkA, spkB], cast: thingCast, names: peopleNames, cartoon, approved: !!approvedFrames[i + 1] }), anchor: sinceAnchor >= ANCHOR_EVERY })) {"));
  // the engine's own memoised reader, with no figure asked about
  assert.ok(block.includes("const handed = await whoSeen(prevFrameUrl);\n      if (!bothSeen(handed)) {\n        twoLost = true;"));
  assert.equal(count(ENG, "await whoSeen(prevFrameUrl);"), 1);
  // lost a face: the frame of the two before it — this visit's, itself looked at — else the place's own picture
  assert.ok(block.includes("const before = tr !== \"location\" && twoBefore && twoBefore !== master.url && bothSeen(await whoSeen(twoBefore)) ? twoBefore : \"\";\n        twoFrame = before || master.url;"));
  // the real last frame is left alone: a shot that carries straight on still grows out of it
  assert.equal(count(block, "prevFrameUrl ="), 0);
  // (changed on purpose by S2's review of S1, follow-up c — it was 0, "kept from the place's latest still by `twoLost` alone":
  //  the lost branch now also LOOKS at the still the place already has, and drops one that lost a face — its three mentions,
  //  pinned in their own test below. This shot's own frame is still kept from it by `twoLost` alone.)
  assert.equal(count(block, "placeLast"), 3, "only the lost branch's look at the still the place already has");
  assert.equal(count(block, "placeLast[locKeyAt(i)] = "), 0, "this shot's own frame is kept from the place's latest still by `twoLost` alone");
  // logged in one line, and kept on the shot
  assert.ok(block.includes("lookNote(i, \"handOn\", `lost a face - ${handedOn} is handed on`);"));
  assert.ok(block.includes("console.log(`[testmovie] shot ${i + 1}: spoken, the two — its last frame LOST a face: not what the next cut-in is drawn from, nor the place's latest still — ${handedOn} is handed on (a shot that carries straight on still grows out of the real last frame)`);"));
  assert.ok(block.includes("lookNote(i, \"handOn\", handed?.both === true ? \"both seen\" : \"not read - handed on\");"));
  assert.ok(block.includes("console.log(`[testmovie] shot ${i + 1}: spoken, the two — its last frame ${handed?.both === true ? \"still shows them both\" : \"could not be read\"}: handed on`);"));
});

test("the switch off: the hand-on line and the still's guard as they were — no read is made, nothing takes another value", () => {
  // the read, the `twoLost` it sets and the frame it hands on are all inside the one `if` the switch opens
  const read = ENG.indexOf("    if (handOnSeenOn() && (photoCuts || carryOn)");
  const end = ENG.indexOf("    // THE PLACE AS THE FILM LEFT IT (the sixth film, item 4 — placeLeft, above)", read);
  const block = ENG.slice(read, end);
  assert.ok(read > 0 && end > read);
  assert.ok(block.trimEnd().endsWith("\n    }"), "one block, closed before the place's still is kept");
  assert.equal(count(block, "\n    }\n"), 1, "nothing of it stands outside the switch's block");
  assert.ok(ENG.includes("if (single || overShoulder) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;"));
  assert.ok(ENG.includes("let seen = await whoSeen(prevFrameUrl, heldWho);"), "the wordless shot's and the sighting's read, as it was");
  assert.equal(count(ENG, "twoFrame = before || master.url;"), 1);
});

test("the shot's `look`: only short strings, null when there is none; a key said again replaces what it said", () => {
  assert.equal(shotLookOf(undefined), null);
  assert.equal(shotLookOf(null), null);
  assert.equal(shotLookOf({}), null);
  assert.equal(shotLookOf("lost a face"), null);
  assert.equal(shotLookOf(["lost a face"]), null);
  assert.equal(shotLookOf({ handOn: "", backs: null, n: 3 }), null);
  assert.deepEqual(shotLookOf({ handOn: "lost a face - the place's own picture is handed on", backs: "NO - drawn once more: YES", n: 3, x: "" }), { handOn: "lost a face - the place's own picture is handed on", backs: "NO - drawn once more: YES" });
  assert.deepEqual(shotLookOf({ handOn: "  both\n seen  " }), { handOn: "both seen" });
  assert.equal(shotLookOf({ handOn: "x".repeat(500) })?.handOn.length, 200);
  assert.deepEqual(shotLookWith(null, "handOn", "both seen"), { handOn: "both seen" });
  assert.deepEqual(shotLookWith({ handOn: "both seen" }, "backs", "YES"), { handOn: "both seen", backs: "YES" });
  assert.deepEqual(shotLookWith({ handOn: "both seen" }, "handOn", "lost a face - the place's own picture is handed on"), { handOn: "lost a face - the place's own picture is handed on" });
  assert.equal(shotLookWith(null, "handOn", ""), null);
  // (never the record it was given: a new object each time)
  const first = { handOn: "both seen" };
  assert.notEqual(shotLookWith(first, "backs", "YES"), first);
  assert.deepEqual(first, { handOn: "both seen" });
});

test("the engine: `look` is kept beside the prompt — on the job's record, read back after a restart, and on the piece", () => {
  // a parallel record beside shotPrompts, read back off what was kept, and one line to note a key for a shot
  const prompts = ENG.indexOf("const shotPrompts: (string | null)[] = clips.map((_, i) => kept[i]?.prompt || null);");
  const looks = ENG.indexOf("const shotLooks: (Record<string, string> | null)[] = clips.map((_, i) => shotLookOf((kept[i] as ShotLookKept | undefined)?.look));", prompts);
  const note = ENG.indexOf("const lookNote = (i: number, key: string, said: string): void => { shotLooks[i] = shotLookWith(shotLooks[i], key, said); };", looks);
  const keptFn = ENG.indexOf("const shotsKept = (): string => JSON.stringify(clips.map((_, i): ShotKept => ({", note);
  assert.ok(prompts > 0 && looks > prompts && note > looks && keptFn > note, "declared before anything notes or writes it");
  // (the kept shot's own type is a pinned line — tests/place-state-film.test.ts: it is as it was, and `look` has a type beside it)
  const typeAt = ENG.indexOf("/** the frame it ENDS on — the picture of what it did to its place (S12) */ end?: string };\n");
  const lookType = ENG.indexOf("  type ShotLookKept = { look?: Record<string, string> };\n  let kept: ShotKept[] = [];\n", typeAt);
  assert.ok(typeAt > 0 && lookType > typeAt && lookType < prompts);
  // what shotsKept() writes: the older keys as they were, `look` after them — and only when there is one
  const fn = ENG.slice(keptFn, ENG.indexOf("  })));", keptFn));
  assert.ok(fn.includes("...(shotSeeds[i] ? { seed: shotSeeds[i] as string } : {}), ...(shotPrompts[i] ? { prompt: shotPrompts[i] as string } : {}), ...(shotDurs[i] ? { dur: shotDurs[i] } : {}),"));
  assert.ok(fn.includes("...(shotEnds[i] ? { end: shotEnds[i] as string } : {}), ...(shotOnKling[i] ? { engine: \"kling3\" as const } : {}),"));
  assert.ok(fn.indexOf("...(shotLooks[i] ? { look: shotLooks[i] as Record<string, string> } : {}),") > fn.indexOf("...(shotOnKling[i] ? { engine: \"kling3\" as const } : {}),"));
  // …and the piece's own shots (the job's record is dropped when the film is made): beside the prompt, left out when empty
  const piece = ENG.slice(ENG.indexOf("        shots: clips.map((c, i) => ({"), ENG.indexOf("await ckpt({ ckShots: undefined });"));
  assert.ok(piece.includes("          prompt: shotPrompts[i] || undefined,\n"));
  assert.ok(piece.indexOf("          ...(shotLooks[i] ? { look: shotLooks[i] as Record<string, string> } : {}),\n          dur: shotDurs[i] || undefined,") > piece.indexOf("          prompt: shotPrompts[i] || undefined,\n"));
  assert.ok(piece.includes("          ...(hardSeams.has(i) ? { cut: \"hard\" } : {}),\n          ...(finishing?.shots[i] || {}),"), "the piece's last two lines as they were");
  // every note is a key on the shot it speaks of
  // (RAISED ON PURPOSE by the repair pass — it was 2: an AHEAD sighting whose "frame of the two before it" had lost a face says so
  //  under the same key, on the sighting's own shot: tests/acted-round14-ahead.test.ts)
  assert.equal(count(ENG, "lookNote(i, \"handOn\","), 3);
  assert.equal(count(ENG, "lookNote(i, \"base\","), 1);
  // (changed on purpose by S2's review of S1, follow-up d — it was 1: a reveal with a creature in the two is not read, and its
  //  record says so under the same key: tests/acted-round14-reveal-backs.test.ts)
  assert.equal(count(ENG, "lookNote(i, \"backs\","), 2);
});

/* ═════ S2 — THE REVIEW OF S1: three follow-ups to the hand-on, each behind ACTED_HANDON_SEEN ═════ */

/** the hand-on's own block — from its `if` to the place's still */
const handOnBlock = (): string => {
  const read = ENG.indexOf("    if (handOnSeenOn() && (photoCuts || carryOn)");
  return ENG.slice(read, ENG.indexOf("    // THE PLACE AS THE FILM LEFT IT (the sixth film, item 4 — placeLeft, above)", read));
};

test("a · after a restart: the frame handed on lives only in memory — the first shot made then reads the record of the shot before it", () => {
  // the flag stands beside the frame it stands in for
  assert.ok(ENG.includes("  let twoFrame: string | undefined;\n"));
  assert.equal(count(ENG, "  let firstShotSeen = false;\n"), 1);
  // just after the place of the shot is known, before the stretch alone sets a frame of its own
  const place = ENG.indexOf("    const { tr, lastReveal, master } = await placeFor(i);\n");
  const at = ENG.indexOf("    if (!firstShotSeen && handOnSeenOn()) {\n      firstShotSeen = true;\n      if (i > 0 && !twoFrame && tr !== \"location\" && master?.url && /^lost a face/.test(shotLooks[i - 1]?.handOn || \"\")) {\n        twoFrame = master.url;\n", place);
  const solo = ENG.indexOf("    let runSolo = \"\";\n", place);
  assert.ok(place > 0 && at > place && solo > at, "in order");
  // once a run, and nothing of it with the switch off: the flag itself is set inside the switch's `if`
  assert.equal(count(ENG, "firstShotSeen = true;"), 1);
  assert.equal(count(ENG, "firstShotSeen"), 3);
  // logged
  assert.ok(ENG.includes("console.log(`[testmovie] shot ${i + 1}: picked up after a restart — shot ${i}'s last frame had LOST a face (its record: ${shotLooks[i - 1]?.handOn}): the frame a cut-in here is drawn from is the place's own picture, never that frame`);"));
  // what it reads is what the lost branch writes — every form of that note, as a restart reads it back off the record
  const lost = /^lost a face/;
  for (const handedOn of ["the place's own picture", "the frame of the two before it", "the place's own picture (the frame of the two before it could not be read)", "the place's own picture (the place's latest still had lost a face too - dropped)"]) {
    assert.match(shotLookOf({ handOn: `lost a face - ${handedOn} is handed on` })!.handOn, lost);
  }
  for (const kept of ["both seen", "not read - handed on"]) assert.doesNotMatch(kept, lost);
  assert.equal(lost.test(shotLookOf({ backs: "YES" })?.handOn || ""), false, "a shot no hand-on read spoke of");
});

test("b · the substitute needs a POSITIVE read: a frame put in the lost one's place is one READ as showing both — else the place's own picture", () => {
  const block = handOnBlock();
  // the pinned pair as it was, and the stricter look straight after it — the same memoised read, nothing more is asked
  const pair = block.indexOf("bothSeen(await whoSeen(twoBefore)) ? twoBefore : \"\";\n        twoFrame = before || master.url;\n");
  const sure = block.indexOf("        const sure = !!before && (await whoSeen(before))?.both === true;\n        if (before && !sure) twoFrame = master.url;\n", pair);
  assert.ok(pair > 0 && sure > pair);
  assert.equal(count(block, "twoFrame = master.url;"), 1);
  // the difference, by its values: the frame a take hands on is never lost to a read that could not be made…
  assert.equal(bothSeen(null), true);
  assert.equal(bothSeen({ both: null, figure: null }), true);
  // …the frame put in its place needs the read to say YES
  const positive = (r: { both: boolean | null; figure: boolean | null } | null): boolean => r?.both === true;
  assert.deepEqual([{ both: true, figure: null }, { both: false, figure: null }, { both: null, figure: null }, null].map(positive), [true, false, false, false]);
  // what the log line and the note then say was handed on
  assert.ok(block.includes("const also = [before && !sure ? \"the frame of the two before it could not be read\" : \"\", dropped ? \"the place's latest still had lost a face too - dropped\" : \"\"].filter(Boolean).join(\"; \");\n        const handedOn = `${sure ? \"the frame of the two before it\" : \"the place's own picture\"}${also ? ` (${also})` : \"\"}`;\n"));
});

test("c · a lost frame left as the place's latest still: looked at in the lost branch, dropped when it plainly lost a face, checkpointed, said", () => {
  const block = handOnBlock();
  // the still the place already has — a shot that carried straight on was never read — through the same memoised reader
  const look = block.indexOf("        const stale = carryOn ? placeLast[locKeyAt(i)] : undefined;\n        const dropped = !!stale?.url && (await whoSeen(stale.url))?.both === false;\n        if (dropped) { delete placeLast[locKeyAt(i)]; await ckpt({ ckPlaceLast: JSON.stringify(placeLast) }); }\n");
  // in the lost branch only
  const lostAt = block.indexOf("      if (!bothSeen(handed)) {\n");
  const keptAt = block.indexOf("      } else {\n        lookNote(i, \"handOn\", handed?.both === true ? \"both seen\" : \"not read - handed on\");");
  assert.ok(lostAt > 0 && look > lostAt && keptAt > look);
  // only a clear NO drops it: a read that cannot be made keeps it
  const drops = (r: { both: boolean | null } | null): boolean => r?.both === false;
  assert.deepEqual([{ both: false }, { both: true }, { both: null }, null].map(drops), [true, false, false, false]);
  // checkpointed as the place's still is everywhere else
  assert.equal(count(ENG, "await ckpt({ ckPlaceLast: JSON.stringify(placeLast) });"), 2);
  // said in the one log line and on the shot, through what was handed on — and the longest note still fits a record's 200
  assert.ok(block.indexOf("const handedOn = ") > look && block.indexOf("lookNote(i, \"handOn\", `lost a face - ${handedOn} is handed on`);") > block.indexOf("const handedOn = "));
  const longest = "lost a face - the place's own picture (the frame of the two before it could not be read; the place's latest still had lost a face too - dropped) is handed on";
  assert.equal(shotLookOf({ handOn: longest })!.handOn, longest);
  assert.ok(longest.length <= 200, `${longest.length}`);
});
