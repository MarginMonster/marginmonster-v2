// THE DEED (2026-11-29 — "Dryer Number Seven": the script had her press the dryer door shut and him lay the sweater on the
// folding table; on screen the two stood and talked). A shot whose scene has one of the two DO something with their hands
// ends on the picture of it done.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as st from "../app/lib/acted-staging.ts";
import { CHANGE_END_LEAD, clipEndsOnChange } from "../app/lib/place-state.ts";

const read = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p), "utf8").replace(/\r\n/g, "\n");
const TWO = ["TUNDE", "VALENTINA"];

test("what is a deed: one of the two, named, doing something a hand finishes", () => {
  assert.equal(st.deedOf("Tunde lays the grey sweater on the folding table between them.", TWO)?.by, "TUNDE");
  assert.equal(st.deedOf("Valentina presses the dryer door shut with her palm.", TWO)?.by, "VALENTINA");
  assert.ok(st.deedOf("Mei lifts the wooden sword from the crate and holds it out.", ["OMAR", "MEI"]));
  // nobody named, nothing done, or only a sound, a look or a walk: none
  assert.equal(st.deedOf("The dryer door is pressed shut.", TWO), null);
  assert.equal(st.deedOf("Tunde and Valentina stand by the dryers.", TWO), null);
  assert.equal(st.deedOf("Valentina looks at the dryer.", TWO), null);
  assert.equal(st.deedOf("Tunde looks at his hands.", TWO), null);
  assert.equal(st.deedOf("Three knocks come from the hall; Tunde listens.", TWO), null);
  assert.equal(st.deedOf("", TWO), null);
  // (a look beside a deed is still a deed)
  assert.ok(st.deedOf("Valentina glances at the clock and pulls the dryer door open.", TWO));
  // (what would be spoken is never in it)
  assert.ok(!/"/.test(st.deedOf('Tunde sets the mug down and says "enough".', TWO)?.words || ""));
});

test("its picture: the same picture a few seconds later, the deed finished, nobody else moved", () => {
  const p = st.deedPicture({ deed: "Tunde lays the grey sweater on the folding table", sides: [{ name: "TUNDE", side: "left" }, { name: "VALENTINA", side: "right" }], kept: "The dryer door is shut." });
  assert.ok(p.startsWith(st.CHANGE_KEEP));
  assert.ok(/TUNDE is the one on the left; VALENTINA is the one on the right/.test(p));
  assert.ok(/SAME picture a few seconds LATER/.test(p) && /Show it FINISHED/.test(p));
  assert.ok(/Only the one who does it has moved/.test(p) && /nobody else appears/.test(p));
  assert.ok(/Already so, and kept exactly so: The dryer door is shut\./.test(p));
  assert.ok(/never panels or a before-and-after/.test(p));
  assert.equal(st.deedPicture({ deed: "" }), "");
});

test("its clip is told where it ends — and the take's tail is kept", () => {
  const line = st.deedEndLine("Tunde lays the grey sweater on the folding table.");
  assert.ok(line.startsWith(`${CHANGE_END_LEAD} `) && clipEndsOnChange(`x ${line}`));
  assert.ok(!/"/.test(line));
  assert.equal(st.deedEndLine(""), "");
});

test("the engine: drawn from the shot's own start picture, looked at, and never where a shot already has its end", () => {
  const eng = read("app", "lib", "film-dialogue.server.ts");
  // (…found, then drawn only onto a picture that has its doer — round 6, ACTED_SPEAKER_SEEN: tests/acted-round6-picture.test.ts)
  const at = eng.indexOf("const deedFound = deedOf(eventAt(i), [spkA, spkB]);");
  assert.ok(eng.includes("const deed = doerSeen ? deedFound : null;"));
  assert.ok(at > eng.indexOf("const changing = !!placeChange && changesState(placeBefore, placeChange);") && at < eng.indexOf("const chained = i > 0 && !!prevFrameUrl && seedAbs === abs(prevFrameUrl);"));
  assert.ok(eng.includes('if (!endImage && !changing && staged && !cartoon && isTwoHander && process.env.ACTED_DEEDS !== "off" && master?.url && stagingOf(master)'));
  assert.ok(eng.includes("&& !single && !runSolo && !revealed && !lastReveal && !sighted && !approvedFrames[i] && !opened) {"));
  const block = eng.slice(at, eng.indexOf("// Does this shot CONTINUE the last one", at));
  // (…and, since the sixth film, the thing an insert showed as its SECOND image when its words name it — none: the start
  //  picture alone, as before: tests/acted-continuity.test.ts)
  assert.ok(block.includes("image_input: [seedAbs, ...deedThing]") && block.includes("clothedOrDropped(done, aspect)"));
  assert.ok(eng.includes("if (deedLine) playRules = { ...playRules, steady: `${playRules.steady} ${deedLine}` };"));
});
