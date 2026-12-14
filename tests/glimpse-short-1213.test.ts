import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TAKE_REF, carriedPrompt, glimpsePrompt, glimpseShortOn, fearTakeLines } from "../app/lib/take.ts";
import { SEEN_STEP, readSeenFrames, seenQuestion, seenSpan, castWords } from "../app/lib/footage-cast.ts";
import { castSignature } from "../app/lib/figure-pose.ts";
import { jumpClock } from "../app/lib/scare-dial.ts";

/* THE SHORT GLIMPSE (2026-12-13, camcorder "Behind the Hallway Door (3)": the full direction was ignored and The Neighbour stood
 * whole in the doorway from 1 s to the end). Tested on Replicate from that clip's own first frame: a short direction that leads
 * with the action, ending on the SAME empty frame, gave a head and one shoulder from behind the doorway's left edge for ~2.8 s,
 * the doorway empty before and after. No picture can ride with an end frame (Kling: "Cannot use reference images together with
 * end_image"), so who they are goes in words — with the face they must NOT make. TEST — stock cast only. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const NEIGHBOUR = "a neat woman of about forty who looks almost real: a faint waxy sheen on her skin, a wide fixed smile that never moves and unblinking eyes, short dark set hair, wearing a grey cardigan over a polka-dot blouse, a long dark skirt and flat shoes";
const take = { title: "TEST", who: "the woman", still: "The family round the lit cake, the dark hallway doorway open on the left.", beats: ["The family sing round the cake.", "", ""], seconds: 8, genre: "creepy" } as never;
const carried = { asIs: "Mum stands behind the lit birthday cake singing, three children in paper party hats sit round the table singing with her", line: "at about 4 seconds a woman leans her head out past the hallway door frame and pulls back out of sight", entrance: "the hallway doorway", entranceAt: "left", short: true, looks: castWords({ id: "neighbour", name: "The Neighbour", look: NEIGHBOUR, pic: "" }) };

test("the short glimpse: action first, the way in empty before and after, head and one shoulder, the cast in its own words", () => {
  const p = carriedPrompt(take, "camcorder", TAKE_REF.replicate, carried);
  assert.equal(p, glimpsePrompt(take, "camcorder", carried));
  assert.ok(p.length < 1500, String(p.length));
  assert.ok(p.includes("For most of the shot the hallway doorway on the left is empty."));
  assert.ok(p.includes("the woman's head and one shoulder lean out from behind the left edge of the hallway doorway — the wall hides the rest"));
  // (live, "Behind the Hallway Door (4)": in sight ~5 s — the hold is one beat, and it comes after half the shot)
  // (Door (5), told "more than half the shot", came at 2.5 s — said as seconds now)
  assert.ok(p.includes("The hallway doorway stays empty for the first 4 seconds."));
  assert.ok(p.includes("she is in sight for about one second, staring, then gone behind it. The hallway doorway is empty again until the end."));
  assert.ok(!p.includes("holds still for one second"));
  assert.ok(p.includes(NEIGHBOUR), "the cast's words, word for word (castCarried)");
  assert.ok(p.includes("not cheerful, not laughing, not talking — mouth closed"));
  // (the second roll put her look on the MOTHER at the table: she is somebody else, everyone keeps their own face)
  assert.ok(p.includes("She is somebody else, never one of the people already in the picture: they keep their own faces and clothes throughout."));
  assert.ok(p.includes("enough of it on her face at the edge that it reads at a glance"));
  // the hard rules, shortest form: no cuts, nothing written, nobody speaks, children safe, nobody looks round
  for (const w of ["One continuous shot, no cuts, nothing written on screen; nobody speaks.", "Every child in it is ordinary, unharmed and fully clothed", "Nobody looks round."]) assert.ok(p.includes(w), w);
  // none of the long direction's machinery
  assert.ok(!p.includes(TAKE_REF.replicate) && !/THE LAST FRAME|AS IT STANDS/.test(p));
});

test("a figure whose words open its mouth is not told 'mouth closed'; no side known says no side", () => {
  const p = glimpsePrompt(take, "phone", { ...carried, entranceAt: "centre", looks: "a man with bared teeth and a jaw hung too far" });
  assert.ok(p.includes("His face never changes.") || p.includes("Her face never changes."));
  assert.ok(!p.includes("mouth closed"));
  assert.ok(p.includes("from behind the edge of the hallway doorway"));
  assert.ok(!glimpseShortOn("off") && glimpseShortOn(undefined) && glimpseShortOn(""));
});

test("the take rolls a short glimpse on its own first frame as the END frame, the cast carried in words", () => {
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("const glimpseShort = !!carried && !carried.there && carried.seen !== false && !opts.fear?.jump && glimpseShortOn() && isGlimpse(lit, carried.line);"));
  assert.ok(t.includes("if (carried && glimpseShort) { carried.short = true; if (signed) carried.looks = castWords(signed); }"));
  assert.ok(t.includes("const ends = glimpseShort ? imageRef(base, firstFrame) :"));
  // the film does not draw a last frame for it
  assert.ok(src("../app/lib/footage-film.server.ts").includes("glimpse: isGlimpse(d.take, film.moments[i]?.line) && !glimpseShortOn()"));
  // a figure that is there keeps the long path
  assert.ok(src("../app/lib/take.ts").includes("if (c.short && c.seen !== false && !c.there) return glimpsePrompt(t, camera, c);"));
});

test("how long they are seen: one grid, every half second, read to first/last/seconds", () => {
  assert.equal(SEEN_STEP, 0.5);
  assert.ok(seenQuestion(16, "x").includes("a grid of 16 small frames"));
  assert.deepEqual(readSeenFrames('{"frames": [6, 5, 7, 7, 40, 0, 8]}', 16), [5, 6, 7, 8]);
  assert.equal(readSeenFrames("nothing", 16), null);
  // C's roll: seen in samples 5–10 (2.0–4.5 s) → from 2, to 5, 3 s
  assert.deepEqual(seenSpan([5, 6, 7, 8, 9, 10]), { seenFrom: 2, seenTo: 5, seenS: 3 });
  assert.equal(seenSpan([]), null);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("const s = await castSeenSpan("));
});

test("a jumpscare holds the figure's wrongness up close, and its clip is looked at where the face fills the frame", () => {
  const sig = castSignature("She looks like a real human woman, wrong ONLY in her solid black eyes and her smile, which is far too wide: ordinary human skin. Keep the long wet dark hair.", false);
  const line = fearTakeLines({ level: "scary", jump: true }, 10, "phone", "The woman", false, sig).join(" ");
  assert.ok(line.includes("up close still her solid black eyes and her smile, which is far too wide, mouth closed"));
  assert.ok(!jumpClock(10, { camera: "phone" }).line.includes("up close"));
  assert.ok(src("../app/lib/take.server.ts").includes("{ at: seconds - trimmed - 0.3, lit: true }"));
});

test("a still never draws a date stamp or a camera display (2026-12-13: a PHONE still drew 'DEC 14 1998 – 11:42 PM')", () => {
  assert.equal((src("../app/lib/take.ts").match(/No date or time stamp, no camera display — the camera's screen is put on afterwards\./g) || []).length, 4);
});

test("the seen grid is cropped to the side the way in is on, enlarged; never-seen while one frame was them is logged", async () => {
  const { seenCrop, SEEN_COLS } = await import("../app/lib/footage-cast.ts");
  assert.deepEqual(seenCrop("right"), { x: 0.45, w: 0.55 });
  assert.deepEqual(seenCrop("left"), { x: 0, w: 0.55 });
  assert.deepEqual(seenCrop("centre"), { x: 0.2, w: 0.6 });
  assert.deepEqual(seenCrop(undefined), { x: 0, w: 1 });
  assert.equal(SEEN_COLS, 4);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("crop=iw*${seenCrop(at).w}:ih:iw*${seenCrop(at).x}:0,scale=360:-2,tile=${SEEN_COLS}x${rows}:padding=4"));
  assert.ok(t.includes("castSeenSpan(path.join(dir, rawName), stockPortrait(signed) as string, keeps || signed.look, base, carried?.entranceAt)"));
  assert.ok(t.includes("if (s && !s.seenS && c?.same) { s.seenContradicts = true;"));
});

test("the house camera has the same short glimpse: bolted camera, the way in its first seconds name, ends on the empty room", async () => {
  const { houseGlimpsePrompt } = await import("../app/lib/take.ts");
  const { HOUSE_SCARES, HOUSE_IR_SOLID } = await import("../app/lib/house-cam.ts");
  const bed = HOUSE_SCARES.find((s) => s.key === "overbed")!;
  const p = houseGlimpsePrompt(bed, { ir: true, looks: NEIGHBOUR, solid: true });
  assert.ok(p.startsWith("Recorded at night by a fixed security camera") && p.includes("in infrared"));
  assert.ok(p.includes("For most of the shot the half-open bedroom door on the right is empty."));
  assert.match(p, /stays empty for the first \d+ seconds\./);
  assert.ok(houseGlimpsePrompt(bed, { ir: true, looks: NEIGHBOUR, seconds: 10 }).includes("stays empty for the first 5 seconds."));
  assert.ok(p.includes(NEIGHBOUR) && p.endsWith(HOUSE_IR_SOLID));
  assert.ok(p.length < 1600, String(p.length));
  const day = houseGlimpsePrompt(bed, { ir: false, looks: NEIGHBOUR });
  assert.ok(day.startsWith("Recorded by a fixed security camera") && !day.includes("infrared"));
  const h = src("../app/lib/house-take.server.ts");
  assert.ok(h.includes("const houseGlimpse = !pictures.carried && !o.fear?.jump && glimpseShortOn() && glimpseLine(o.stopIdea ?? o.idea, ...scare.beats);"));
  assert.ok(h.includes("...(houseGlimpse ? { last: imageRef(base, set) } : {})"));
  assert.ok(h.includes("if (houseGlimpse) { const s = await castSeenSpan("));
  // a jumpscare is never rolled as a glimpse (hand-held either)
  assert.ok(src("../app/lib/take.server.ts").includes("carried.seen !== false && !opts.fear?.jump && glimpseShortOn()"));
});
