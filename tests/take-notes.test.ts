import { test } from "node:test";
import assert from "node:assert/strict";
import { driverOf, glassNotes, stagingNotesOnPrompt, wheelNotes } from "../app/lib/take-notes.ts";

// The third take of "Closer Each Time" (2026-12-20), as it was sent: the man who turned the key rode in the passenger
// seat, and the Keeper's mask came inside the car.
const TAKE3 = [
  "WHO: @Element1 is RAJ (look read from the board at Generate). @Element2 is Daniel (look read from the board at Generate). @Element3 is Keeper, a creature. Nobody else is seen.",
  "WHERE: @Image1 is Country road at night. Keep the room exactly as in the picture.",
  "SHOTS:",
  "0–3 s: Medium: @Element2 grabs @Element1's sleeve and yanks him toward the car door. @Element1 fumbles at the handle, his hand shaking. @Element1 says to @Element2 (panicked, urgent): \"Car. Car, car, car!\" Only @Element2 and @Element1 are in this shot.",
  "3–6 s: Inside shot, close on the dashboard: @Element2 turns the key in the ignition. The dashboard stays black. His hand shakes. @Element2 says (desperate, whispered): \"Come on. Come on!\" Only @Element2 is in this shot.",
  "6–9 s: Through the windshield: nothing on the road. @Element1 and @Element2 sit rigid in the front seats, staring ahead, breathing hard. @Element1 says to @Element2 (barely audible): \"Where'd it go?\" Only @Element1 and @Element2 are in this shot.",
  "9–12 s: Suddenly, inches from the lens, @Element3's cracked pale mask slams against the driver window glass beside @Element2's face. @Element2 jerks back screaming, @Element1 clutches the seat. Nobody speaks. There is only ONE @Element3 in the picture.",
  "12–16 s: Wide: @Element2 and @Element1 burst out of the passenger side and run into the dark field. Nobody speaks.",
  "Photorealistic, like real phone or film footage. Nobody looks at the camera.",
].join("\n");

test("the one who turns the key is said to be at the wheel when both sit in the front seats", () => {
  const out = stagingNotesOnPrompt(TAKE3, {});
  const seats = out.split("\n").find((l) => l.startsWith("6–9 s: "))!;
  assert.match(seats, /breathing hard\. @Element2 is at the wheel\. @Element1 says to @Element2/);
  assert.equal(driverOf(["Close on the dashboard: @Element2 turns the key in the ignition."]), "@Element2");
});

test("a creature at the window stays outside the glass", () => {
  const out = stagingNotesOnPrompt(TAKE3, {});
  const scare = out.split("\n").find((l) => l.startsWith("9–12 s: "))!;
  assert.match(scare, /beside @Element2's face\. @Element3 stays outside, on the other side of the glass\. @Element2 jerks back/);
});

test("only the shot lines change, and a second pass changes nothing", () => {
  const once = stagingNotesOnPrompt(TAKE3, {});
  const a = TAKE3.split("\n"), b = once.split("\n");
  assert.equal(b.length, a.length);
  for (const k of [0, 1, 2, 3, 4, 7, 8]) assert.equal(b[k], a[k], `line ${k + 1} is left as it was`);
  assert.equal(stagingNotesOnPrompt(once, {}), once);
});

test("nothing is added where nothing is unsaid", () => {
  // no shot shows who drives
  assert.deepEqual(wheelNotes(["@Element1 and @Element2 sit in the front seats."], {}), ["@Element1 and @Element2 sit in the front seats."]);
  // the line already says it
  const said = "@Element1 and @Element2 sit in the front seats, @Element1 behind the wheel.";
  assert.deepEqual(wheelNotes(["@Element1 turns the key.", said], {}), ["@Element1 turns the key.", said]);
  // a person at the window may be inside: only a creature (or an unnamed face) is put outside
  assert.deepEqual(glassNotes(["@Element1 presses her palm against the window."], ["@Element3"], {}), ["@Element1 presses her palm against the window."]);
  assert.deepEqual(glassNotes(["@Element3 knocks on the window, trapped inside the car."], ["@Element3"], {}), ["@Element3 knocks on the window, trapped inside the car."]);
  assert.deepEqual(glassNotes(["A pale face presses against the window."], [], {}), ["A pale face presses against the window. It stays outside, on the other side of the glass."]);
});

test("LEAN_STAGING_NOTES=off sends the words as they were", () => {
  assert.equal(stagingNotesOnPrompt(TAKE3, { LEAN_STAGING_NOTES: "off" }), TAKE3);
});
