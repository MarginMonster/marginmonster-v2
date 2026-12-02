/* THE SIXTH FILM, WATCHED (2026-12-01, "The Quiet of Bed Nine") — items 1, 2 and 3 of its review: the calm face was
 * refused four times of four by a two-image question, so the portraits' grins came back; VALENTINA (long loose waves in
 * her photo) wore a ponytail in the first place's picture, which nothing put beside her portrait; and JAMAL never had a
 * single — both of his cut-ins were dropped by the two-image top question. Who they are is now READ off one picture at a
 * time and compared in code (acted-grammar.ts → identityAsk, identityDiffs). The fixtures below are the REAL answers the
 * reader (Claude Sonnet 4.6, hosted on Replicate) gave about the stock portraits, the calm edit, a deliberately shaved
 * edit and two frames of the film; how the engine uses them is read off its source at the end. Stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { OVER_WHO, agreedRead, hairHeld, identityAsk, identityDiffs, identityLine, identityPairAsk, identityPairDiffs, identityReadsOn, identityWords, parseIdentityRead } from "../app/lib/acted-grammar.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const lines = (...l: string[]) => l.join("\n");
// ── what the reader said (2026-12-01), word for word ──
const JAMAL_PHOTO = lines("MOUSTACHE: STUBBLE", "BEARD: FULL", "GLASSES: NO", "HAIR LENGTH: SHORT", "HAIR WORN: SHORT", "HAIR COLOUR: DARK");
const VALENTINA_PHOTO = lines("MOUSTACHE: NONE", "BEARD: NONE", "GLASSES: NO", "HAIR LENGTH: MEDIUM", "HAIR WORN: LOOSE", "HAIR COLOUR: DARK");
const MEI_PHOTO = lines("MOUSTACHE: NONE", "BEARD: NONE", "GLASSES: NO", "HAIR LENGTH: LONG", "HAIR WORN: LOOSE", "HAIR COLOUR: DARK");
const JAMAL_HEAD = lines("MOUSTACHE: STUBBLE", "BEARD: STUBBLE", "GLASSES: NO", "HAIR LENGTH: SHORT", "HAIR WORN: SHORT", "HAIR COLOUR: DARK");
const JAMAL_CALM = lines("MOUSTACHE: STUBBLE", "BEARD: FULL", "GLASSES: NO", "HAIR LENGTH: SHORT", "HAIR WORN: SHORT", "HAIR COLOUR: DARK");
const JAMAL_SHAVED = lines("MOUSTACHE: NONE", "BEARD: NONE", "GLASSES: NO", "HAIR LENGTH: SHORT", "HAIR WORN: SHORT", "HAIR COLOUR: DARK");
/** the nurses' station of the sixth film (its frame at 21.5 s): VALENTINA in a ponytail on the left, JAMAL on the right */
const STATION = lines("LEFT MOUSTACHE: NONE", "LEFT BEARD: NONE", "LEFT GLASSES: NO", "LEFT HAIR LENGTH: LONG", "LEFT HAIR WORN: TIED", "LEFT HAIR COLOUR: DARK", "RIGHT MOUSTACHE: NONE", "RIGHT BEARD: STUBBLE", "RIGHT GLASSES: NO", "RIGHT HAIR LENGTH: SHORT", "RIGHT HAIR WORN: SHORT", "RIGHT HAIR COLOUR: DARK");
/** …and the same place drawn again with her hair loose (a test draw) */
const STATION_LOOSE = lines("LEFT MOUSTACHE: NONE", "LEFT BEARD: NONE", "LEFT GLASSES: NO", "LEFT HAIR LENGTH: LONG", "LEFT HAIR WORN: LOOSE", "LEFT HAIR COLOUR: DARK", "RIGHT MOUSTACHE: NONE", "RIGHT BEARD: FULL", "RIGHT GLASSES: NO", "RIGHT HAIR LENGTH: SHORT", "RIGHT HAIR WORN: SHORT", "RIGHT HAIR COLOUR: DARK");
/** JAMAL's extreme close-up in the film (frame 21) and a single of him drawn the way the engine draws one */
const CLOSE_UP = lines("MOUSTACHE: FULL", "BEARD: FULL", "GLASSES: NO", "HAIR LENGTH: SHORT", "HAIR WORN: SHORT", "HAIR COLOUR: DARK", "TOP SEEN: COLLAR");
const SINGLE = lines("MOUSTACHE: STUBBLE", "BEARD: FULL", "GLASSES: NO", "HAIR LENGTH: SHORT", "HAIR WORN: SHORT", "HAIR COLOUR: DARK", "TOP SEEN: CHEST");

test("the switch: on unless ACTED_IDENTITY_READS=off", () => {
  assert.equal(identityReadsOn({}), true);
  assert.equal(identityReadsOn({ ACTED_IDENTITY_READS: "on" }), true);
  for (const off of ["off", " OFF ", "Off"]) assert.equal(identityReadsOn({ ACTED_IDENTITY_READS: off }), false, off);
});

test("one picture, fixed answers: six lines for a person, seven for a cut-in, twelve for the two of a place", () => {
  const one = identityAsk();
  assert.ok(one.startsWith("Look at the ONE person in this picture. Answer in EXACTLY 6 lines"));
  for (const l of ["MOUSTACHE: NONE, STUBBLE or FULL", "BEARD: NONE, STUBBLE or FULL", "GLASSES: YES or NO", "HAIR LENGTH: SHORT", "HAIR WORN: LOOSE", "TIED (pulled back or up: a ponytail, a bun, a braid)", "HAIR COLOUR: DARK"]) assert.ok(one.includes(l), l);
  assert.ok(one.includes("Long hair pulled back behind the head is TIED, even when the tie itself is hidden."), "a ponytail seen from the front");
  assert.ok(!one.includes("TOP SEEN"));
  const cut = identityAsk({ top: true, who: OVER_WHO });
  assert.ok(cut.startsWith(`Look at ${OVER_WHO} in this picture. Answer in EXACTLY 7 lines`) && cut.includes("TOP SEEN: NONE") && cut.includes("COLLAR (only a neckline"));
  const two = identityPairAsk();
  assert.ok(two.includes("EXACTLY 12 lines") && two.includes("LEFT HAIR WORN: LOOSE") && two.includes("RIGHT HAIR WORN: (the same words)"));
  // never a quotation mark of any kind (the house rule for every ask)
  assert.ok(!/["“”]/.test(one + cut + two));
});

test("the reader's real answers parse; anything else is simply not known", () => {
  assert.deepEqual(parseIdentityRead(JAMAL_PHOTO), { moustache: "stubble", beard: "full", glasses: "no", length: "short", worn: "short", colour: "dark" });
  assert.deepEqual(parseIdentityRead(STATION, "LEFT"), { moustache: "none", beard: "none", glasses: "no", length: "long", worn: "tied", colour: "dark" });
  assert.deepEqual(parseIdentityRead(STATION, "RIGHT"), { moustache: "none", beard: "stubble", glasses: "no", length: "short", worn: "short", colour: "dark" });
  assert.equal(parseIdentityRead(STATION), null, "a pair read is never read as one person");
  assert.equal(parseIdentityRead(CLOSE_UP)?.top, "collar");
  // forgiving of markdown, list marks, case and spelling…
  assert.deepEqual(parseIdentityRead("**Mustache:** yes\n- beard - none\n1. Hair color: Blonde\n> HAIR WORN: ponytail"), { moustache: "full", beard: "none", colour: "light", worn: "tied" });
  // …never of an answer that is not one of the words
  assert.deepEqual(parseIdentityRead("MOUSTACHE: maybe\nGLASSES: NO"), { glasses: "no" });
  for (const nothing of ["", "YES", "I cannot tell who this is.", null, undefined, 42]) assert.equal(parseIdentityRead(nothing), null, String(nothing));
});

test("a portrait is read twice and only what both reads agree on is held", () => {
  const a = parseIdentityRead(JAMAL_PHOTO), b = parseIdentityRead(JAMAL_PHOTO.replace("MOUSTACHE: STUBBLE", "MOUSTACHE: FULL"));
  assert.deepEqual(agreedRead(a, b), { beard: "full", glasses: "no", length: "short", worn: "short", colour: "dark" });
  assert.deepEqual(agreedRead(a, null), a);
  assert.equal(agreedRead(null, null), null);
  assert.equal(agreedRead({ glasses: "yes" }, { glasses: "no" }), null);
});

test("1 · THE CALM FACE: the faithful edit is the same man; an edit that shaved him is not", () => {
  const head = agreedRead(parseIdentityRead(JAMAL_HEAD), parseIdentityRead(JAMAL_HEAD));
  // the edit the two-image question refused four times of four (scratchpad calm/tunde-calm-0.jpg)
  assert.deepEqual(identityDiffs(head, parseIdentityRead(JAMAL_CALM), { close: true, colour: true }), []);
  // a test draw told to shave him: the close rule sees the moustache AND the beard go (stubble against none counts)
  assert.deepEqual(identityDiffs(head, parseIdentityRead(JAMAL_SHAVED), { close: true, colour: true }), ["moustache", "beard"]);
  // the moustache alone gone: caught on the close rule — the wide rule would not see stubble against none
  const noMoustache = { ...parseIdentityRead(JAMAL_HEAD)!, moustache: "none" as const };
  assert.deepEqual(identityDiffs(head, noMoustache, { close: true }), ["moustache"]);
  assert.deepEqual(identityDiffs(head, noMoustache), []);
  // colour only when asked, dark against light only
  assert.deepEqual(identityDiffs({ colour: "dark" }, { colour: "light" }, { colour: true }), ["hair colour"]);
  assert.deepEqual(identityDiffs({ colour: "dark" }, { colour: "light" }), []);
  assert.deepEqual(identityDiffs({ colour: "grey" }, { colour: "dark" }, { colour: true }), [], "salt and pepper reads either way");
  // a read that could not be made compares nothing (it passes, as every look here does when it cannot be made)
  assert.deepEqual(identityDiffs(head, null, { close: true }), []);
  assert.deepEqual(identityDiffs(null, parseIdentityRead(JAMAL_SHAVED), { close: true }), []);
});

test("2 · THE FIRST PLACE: the station's ponytail is caught against her photo — and a loose draw passes", () => {
  const v = parseIdentityRead(VALENTINA_PHOTO), j = parseIdentityRead(JAMAL_PHOTO);
  const ponytail = identityPairDiffs(parseIdentityRead(STATION, "LEFT"), parseIdentityRead(STATION, "RIGHT"), v, j);
  assert.deepEqual(ponytail, { a: ["hair worn"], b: [], sure: true });
  // which side is whom is never asked: the sides swapped give the same answer
  assert.deepEqual(identityPairDiffs(parseIdentityRead(STATION, "RIGHT"), parseIdentityRead(STATION, "LEFT"), v, j), ponytail);
  assert.deepEqual(identityPairDiffs(parseIdentityRead(STATION_LOOSE, "LEFT"), parseIdentityRead(STATION_LOOSE, "RIGHT"), v, j), { a: [], b: [], sure: true });
  // a WIDE frame reads JAMAL's moustache NONE and his beard STUBBLE — his own photo says STUBBLE and FULL: not a difference
  assert.deepEqual(identityDiffs(j, parseIdentityRead(STATION, "RIGHT")), []);
  // the story ties her hair back (storyRestyles): hair is not compared
  assert.deepEqual(identityPairDiffs(parseIdentityRead(STATION, "LEFT"), parseIdentityRead(STATION, "RIGHT"), v, j, { hair: false }), { a: [], b: [], sure: true });
  // two who read alike (two long-haired women): the difference cannot be pinned on one — both are named, not sure
  const m = parseIdentityRead(MEI_PHOTO);
  const both = identityPairDiffs({ length: "long", worn: "tied" }, { length: "long", worn: "loose" }, m, m);
  assert.deepEqual(both, { a: ["hair worn"], b: ["hair worn"], sure: false });
  // hair cut: long in the photo, short in the picture; glasses come and go
  assert.deepEqual(identityDiffs(m, { length: "short", worn: "short" }), ["hair length"]);
  assert.deepEqual(identityDiffs({ glasses: "yes" }, { glasses: "no" }), ["glasses"]);
});

test("2 · the redraw is told the portrait's facts, and only the ones that were wrong", () => {
  const v = parseIdentityRead(VALENTINA_PHOTO), j = parseIdentityRead(JAMAL_PHOTO);
  const said = identityWords("VALENTINA", v, ["hair worn"]);
  assert.equal(said, "VALENTINA's dark hair is worn LOOSE and down, exactly as in VALENTINA's photo — NOT tied back: no ponytail, no bun, no braid.");
  assert.ok(!/shoulder-length|short/i.test(said), "a MEDIUM read never shortens her waves in words");
  assert.ok(identityWords("MEI", parseIdentityRead(MEI_PHOTO), ["hair worn"]).includes("long dark hair is worn LOOSE and down over the shoulders"));
  assert.equal(identityWords("JAMAL", j, ["beard"]), "JAMAL has a full beard AND a thin moustache, exactly as in JAMAL's photo — never shaved off.");
  assert.equal(identityWords("JAMAL", j, ["glasses"]), "JAMAL wears NO glasses.");
  assert.equal(identityWords("VALENTINA", v, ["beard"]), "VALENTINA's face is clean-shaven, as in VALENTINA's photo — no beard, no moustache.");
  assert.equal(identityWords("VALENTINA", null, ["hair worn"]), "");
  assert.ok(!/["“”]/.test(said));
  assert.equal(identityLine(v), "moustache none · beard none · glasses no · hair medium, loose, dark");
  assert.equal(identityLine(null), "(could not be read)");
});

test("2 · WHY the facts go at the HEAD of the moment: the hair line said at its end is past what the picture is given", () => {
  // renderSideBySideTwoShot keeps the first 560 characters of a staged picture's moment (240 unstaged); the hair line
  // (hairHeld) is said AFTER the scene's words — its "never tied back" sits past the cut even with a short scene
  const scene = "3:12 a.m. at the nurses' station: VALENTINA sits holding a paper coffee cup, JAMAL in the next chair, the monitors glowing behind them, the ward silent.";
  const hair = hairHeld([{ name: "VALENTINA", hair: "Long dark brown wavy hair worn loose past the shoulders; no beard or moustache; no glasses; small stud earrings" }, { name: "JAMAL", hair: "Short black coily hair; full black beard and moustache; no glasses; no visible marks" }]);
  const moment = `${scene} ${hair}`;
  assert.ok(moment.indexOf("never tied back") > 560, `"never tied back" at ${moment.indexOf("never tied back")}`);
  const told = `${identityWords("VALENTINA", parseIdentityRead(VALENTINA_PHOTO), ["hair worn"])} ${moment}`;
  assert.ok(told.indexOf("NOT tied back") < 560 && told.indexOf("NOT tied back") > 0);
});

test("3 · A CUT-IN: a top that barely shows is not judged; the face's facts are, never its hair", () => {
  const j = parseIdentityRead(JAMAL_PHOTO);
  assert.equal(parseIdentityRead(CLOSE_UP)?.top, "collar");
  assert.equal(parseIdentityRead(SINGLE)?.top, "chest");
  assert.deepEqual(identityDiffs(j, parseIdentityRead(CLOSE_UP), { hair: false }), []);
  assert.deepEqual(identityDiffs(j, parseIdentityRead(SINGLE), { hair: false }), []);
  assert.deepEqual(identityDiffs(j, parseIdentityRead(JAMAL_SHAVED), { hair: false }), ["beard"]);
  // a cut-in takes its hair from the place's picture, never from the photo: hair is not held there
  assert.deepEqual(identityDiffs(parseIdentityRead(VALENTINA_PHOTO), parseIdentityRead(STATION, "LEFT"), { hair: false }), []);
});

test("the engine: one switch; the calm face, every place's picture and every cut-in read by themselves; off — exactly as before", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // the switch rides on the hold, which rides on the grammar
  assert.ok(eng.includes("const readsOn = holdOn && identityReadsOn();"));
  assert.ok(eng.includes("const holdOn = grammar.beats && !cartoon && !castHasCreature && process.env.ACTED_HOLD !== \"off\";"));
  // the reads: the model they were tried on; a portrait read twice and kept for the process; a picture asked once more
  assert.ok(eng.includes("const IDENTITY_READ_MODEL = \"claude-sonnet-4-6\";") && eng.includes("const identityHeldCache = new Map<string, IdentityRead>();"));
  assert.ok(eng.includes("anthropicVision(ask, [picAbs], { maxTokens: 160, model: IDENTITY_READ_MODEL })"));
  // (…held only when BOTH reads came back — one read alone is never held nor kept for the process: the repair, 2026-12-02)
  assert.ok(eng.includes("const readA = parseIdentityRead(x), readB = parseIdentityRead(y);\n    const held = readA && readB ? agreedRead(readA, readB) : null;"));
  assert.ok(eng.includes("if (held) identityHeldCache.set(key, held);"));
  assert.ok(eng.includes("for (let t = 0; t < 2 && picAbs && reads.every((r) => !r); t++)"));
  // 1 · the calm face: read beside the head, on the close rule; off — the two-image question as it was
  assert.ok(eng.includes("const same = theirs ? (readsOn ? await calmHeld(abs(pic), head, src, n.trim()) : lookSaysYes(await lookTwo(abs(pic), head, calmSameAsk))) : false;"));
  assert.ok(eng.includes("const held = await heldRead(headAbs, `${src}#head`);") && eng.includes("identityDiffs(held, seen, { close: true, colour: true })"));
  // 2 · every place's picture: read after the looks, before it is taken; the facts at the HEAD of the moment; "[film] held"
  const mf = eng.indexOf("const masterFor = async (");
  const drawnAt = eng.indexOf("renderSideBySideTwoShot({ roomRefUrl: roomRef,", mf);
  const readAt = eng.indexOf("await seenReads(abs(tryUrl), identityPairAsk(), [\"LEFT\", \"RIGHT\"])", mf);
  const breakAt = eng.indexOf("if (castOk && facesOk) break;", mf);
  assert.ok(mf > 0 && drawnAt > mf && readAt > drawnAt && readAt < breakAt, "read before the picture is taken");
  // (…the moment as it was, with ACTED_FACTS_FIRST=off — tests/acted-picture-round2.test.ts)
  assert.ok(eng.includes(": [idSay, placeAction, posture].filter(Boolean).join(\" \") || undefined;"));
  assert.ok(eng.includes("const idOn = !!idHeld[0] && !!idHeld[1];"), "only with both portraits read");
  assert.ok(eng.includes("if (castOk && facesOk && firstPlace?.url && !idOn) {"), "the look beside the first place only when the portraits cannot be read");
  assert.ok(eng.includes("console.log(`[film] held — ${locKey.slice(0, 40)}, try ${attempt + 1}: STILL not as their photos"));
  assert.ok(eng.includes("if (idFirst && !idDone) {\n      url = idFirst.url; drawnAs = idFirst.drawnAs; castOk = true;"), "a redraw that did not come keeps the first");
  // …and the one-person place
  assert.ok(eng.includes("const soloHeld = thingIn ? null : await portraitRead(who);") && eng.includes("storyPictureInput(model, { prompt: soloSay ? `${soloSay} ${prompt}` : prompt, refs, aspect })"));
  assert.ok(eng.includes("if (alone && (theirs || !soloFirst)) kept = pic;"));
  // 3 · the cut-in: read by itself; the top judged only when it shows, on the reads' model; hair never held there
  assert.ok(eng.includes("if (readsOn) return cutInHeld(pic, who, what, again, place, ask);"));
  assert.ok(eng.includes("const diffs = identityDiffs(await portraitRead(who), seen, { hair: false });"));
  assert.ok(eng.includes("if (seen?.top === \"none\" || seen?.top === \"collar\") return { ok: true,"));
  assert.ok(eng.includes("const same = lookSaysYes(await lookTwo(abs(p), place, ask, IDENTITY_READ_MODEL));"));
  assert.ok(eng.includes("return second.ok ? next : \"\";"), "still wrong: not kept, as before");
  assert.ok(eng.includes("(readsOn ? (await cutInJudge(pic, who, what, abs(master?.url)!, sameTopAsk({ name: who, side: sideFor(who) }))).ok : lookSaysYes("));
  // OFF: every old question is still asked, on the everyday model, exactly as it was
  assert.ok(eng.includes("try { const { anthropicVision } = await import(\"./anthropic.server\"); return String((await anthropicVision(question, [firstAbs, secondAbs], { maxTokens: 4, ...(model ? { model } : {}) })) || \"\"); } catch { return \"\"; }"));
  assert.ok(eng.includes("lookSaysYes(await lookTwo(abs(tryUrl), abs(firstPlace.url), sameHairAsk([spkA, spkB])))"));
  assert.ok(eng.includes("if (lookSaysYes(await lookTwo(abs(pic), place, ask))) { console.log(`[testmovie] shot ${i + 1}: the ${what} wears what ${who} wears in the place's picture`); return pic; }"));
  assert.ok(eng.indexOf("if (readsOn) return cutInHeld(") < eng.indexOf("if (lookSaysYes(await lookTwo(abs(pic), place, ask)))"));
});
