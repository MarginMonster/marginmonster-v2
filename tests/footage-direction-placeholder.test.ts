/* THE DIRECTION CAME BACK A PLACEHOLDER (2026-12-13 — live roll on 6367f547): a house camera's two cameras, "Back door"
 * and "Kitchen", 20 s, Night, The Lodger. The reviewed outline was right, but the direction's writer answered
 * {"moments": "{\"value\": \"placeholder\"}"} — and the film fell back to ONE stock take: a bedroom, "CAM 4", 12.07 s,
 * a bald figure who was not The Lodger — for the price of the 20 s film.
 *
 * Now: a moment the writer will not direct (asked twice) is directed IN CODE from the reviewed outline — its line, its
 * room and camera name, its seconds, the cast's own words, the time of day — through the same rules a written one meets.
 * The direction's tool says what it is for and is held to its schema (strict). A film that still falls back to one take
 * gives back what it did not deliver. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOOTAGE_DIRECTION_TOOL, castOutline, cleanFootageOutline, codeDirection, directionFaults, footageDirectionSchema, footageFilmJob, parseFootageDirection, placeholderAnswer, shortChange, thingPronoun, type DirectedMoment, type FootageOutline } from "../app/lib/footage-film.ts";
import { cleanFootageCast } from "../app/lib/footage-cast.ts";
import { PREVIEW_STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";
import { footageTakeTokens } from "../app/lib/plan-config.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const IDEA = "TEST: A man lets himself in through the back door in the middle of the night, walks slowly through the dark kitchen, and stops beside the table, standing completely still.";
const FORM = { scare: "own", own: IDEA, camera: "house", tod: "night", seconds: "20", cams: JSON.stringify([{ room: "hallway", name: "Back door" }, { room: "living", name: "Kitchen" }]) };
// exactly what the writer answered, live
const PLACEHOLDER = JSON.stringify({ moments: JSON.stringify({ value: "placeholder" }) });

const grey = PREVIEW_STOCK_CHARACTERS.find((c) => c.id === "grey")!;
const CAST = cleanFootageCast({ id: "grey", name: grey.name, pic: "/avatars/grey.jpg", look: grey.desc })!;

const reviewed = (): FootageOutline => {
  const outline = JSON.stringify({ v: 1, title: "TEST The Man at the Table", camera: "house", aspect: "16:9", kind: "scare", place: "A TEST terraced house.", thing: "a TEST man in a dark coat", filmer: "", noticed: "",
    moments: [{ when: "2:14 AM", line: "TEST: the back door opens and he steps in from the dark.", seconds: 10, room: "hallway" }, { when: "2:14 AM", line: "TEST: he walks slowly through the kitchen and stops beside the table, completely still.", seconds: 10, room: "living" }] });
  const j = footageFilmJob({ ...FORM, outline });
  assert.ok(j.ok);
  return cleanFootageOutline((j as { payload: { takeOutline: string } }).payload.takeOutline) as FootageOutline;
};

test("the live answer: a placeholder is no direction — and the reason says it was a placeholder", () => {
  const o = reviewed();
  assert.deepEqual(parseFootageDirection(PLACEHOLDER, o), [null, null]);
  assert.ok(placeholderAnswer(PLACEHOLDER));
  assert.match(directionFaults(PLACEHOLDER, o)[0], /^the writer answered with a placeholder, not moments/);
  assert.ok(!placeholderAnswer(JSON.stringify({ moments: [{ n: 1, seen: true, set: "A dark kitchen." }] })));
});

test("THE PLACEHOLDER, THEN THE CODE: both rooms, both camera names, 20 s and the cast figure — never a stock scene", () => {
  const o = reviewed();
  const cast1 = castOutline(o, CAST);
  assert.ok(cast1.thing.includes("perfectly round open mouth"), "the outline's figure is the cast's own words");
  const written = parseFootageDirection(PLACEHOLDER, o);
  const d = written.map((m, i) => m || codeDirection(cast1)[i]);
  assert.ok(d.every(Boolean), "every moment directed");
  const house = d as Array<Extract<DirectedMoment, { cam: "house" }>>;
  // the parts: in their cameras' places, under their names, at their lengths
  assert.deepEqual(house.map((m) => m.scare.room), ["own-back-door", "kitchen"]);
  assert.deepEqual(cast1.moments.map((m) => m.cam), ["Back door", "Kitchen"]);
  assert.equal(cast1.moments.reduce((a, m) => a + m.seconds, 0), 20);
  // the figure is The Lodger, word for word — and he is seen (the lines have him in them)
  for (const m of house) {
    assert.equal(m.seen, true);
    assert.ok(m.scare.scene.includes("perfectly round open mouth"), m.scare.scene);
    assert.ok(!/bald|mask/i.test(`${m.scare.scene} ${m.scare.beats.join(" ")}`));
  }
  assert.equal(thingPronoun(cast1.thing), "he");
  // what each part does is its own reviewed line, and nothing speaks
  assert.ok(house[0].scare.beats.join(" ").includes("the back door opens and he steps in from the dark"));
  assert.ok(house[1].scare.beats.join(" ").includes("stops beside the table"));
  for (const m of house) assert.ok(!/\b(says?|whispers?|screams?|speaks?)\b/i.test(m.scare.beats.join(" ")));
  // never a stock card's room or a numbered camera
  assert.ok(!house.some((m) => m.scare.room === "bedroom"));
});

test("only the moments the writer would not direct are built in code; a line with speech in it loses only the speech", () => {
  const o = reviewed();
  const said = { ...o, moments: o.moments.map((m, i) => (i === 1 ? { ...m, line: "TEST: he stands by the table. He whispers her name. He does not move." } : m)) };
  const d = codeDirection(castOutline(said, CAST), [1]);
  assert.equal(d[0], null, "moment 1 was not asked for");
  const m = d[1] as Extract<DirectedMoment, { cam: "house" }>;
  assert.ok(m && !/whisper/i.test(m.scare.beats.join(" ")));
  // no figure in the film: a moment of the place itself (something moves with nobody there)
  const empty = { ...o, thing: "", moments: [{ ...o.moments[0], line: "TEST: the back door swings slowly open on its own." }] };
  const e = codeDirection(empty)[0] as Extract<DirectedMoment, { cam: "house" }>;
  assert.equal(e.seen, false);
  assert.equal(e.scare.room, "own-back-door");
});

test("every camera: a held camera's moment is built the same way, from its own line", () => {
  const o: FootageOutline = { v: 1, title: "TEST Hall", camera: "phone", aspect: "9:16", kind: "scare", place: "A TEST narrow upstairs hallway with a runner carpet and family photos.", thing: lodger.desc, moments: [{ when: "11:02 PM", line: "TEST: a pale man stands at the far end of the hallway, perfectly still.", seconds: 10 }] };
  const d = codeDirection(castOutline(o, CAST));
  const m = d[0] as Extract<DirectedMoment, { cam: "hand" }>;
  assert.ok(m && m.cam === "hand");
  assert.equal(m.take.beats.length, 3);
  assert.ok(m.take.still.includes("upstairs hallway") && m.take.beats[0].includes("stands at the far end of the hallway"));
  assert.equal(m.take.seconds, 10);
});

test("the direction's tool says what it is for, and the house one is held to its schema", () => {
  const h = footageDirectionSchema("house");
  assert.equal(h.description, FOOTAGE_DIRECTION_TOOL);
  assert.equal(h.strict, true);
  assert.equal((h.schema as any).properties.moments.type, "array");
  assert.equal(footageDirectionSchema("phone").description, FOOTAGE_DIRECTION_TOOL);
  const a = src("../app/lib/anthropic.server.ts");
  assert.ok(a.includes("...(opts.jsonSchema.strict ? { strict: true } : {})"));
  assert.ok(/res\.status === 400 && opts\.jsonSchema\?\.strict\)[\s\S]{0,300}strict: false/.test(a), "a refused strict schema is asked again without it");
});

test("the film's maker: code fills in after the second ask, before ever falling back; the fallback keeps the room, the camera name and the cast", () => {
  const s = src("../app/lib/footage-film.server.ts");
  const fill = s.indexOf("const built = codeDirection(castOutline(outline, cast), missing);");
  const give = s.indexOf("if (direction.filter(Boolean).length < enough) return oneTake(");
  assert.ok(fill > 0 && give > fill, "the code direction comes first");
  assert.ok(s.includes("...(ownScare ? { scare: ownScare, ...(pictured?.pic ? { thingPic: pictured.pic } : {}) } : {}), ...(camName ? { camName } : {}),"));
  assert.ok(s.includes("directedInCode"));
});

test("THE PRICE: a film paid as 20 s of two cameras that came back as one 12 s take gives back the difference, once", () => {
  const paid = footageTakeTokens(20, 2, false);
  const one = footageTakeTokens(12, 1, false);
  assert.ok(paid > one);
  assert.equal(shortChange(paid, 12, "house"), paid - one);
  assert.equal(shortChange(one, 12, "house"), 0);
  assert.equal(shortChange(0, 12, "house"), 0);
  assert.equal(shortChange(10, 40, "house"), 0, "never below nothing");
  const s = src("../app/lib/footage-film.server.ts");
  // claimed in the job BEFORE the credit; the queue's terminal refund subtracts it
  assert.ok(/await ckpt\(\{ ckShortRefunded: true \}\);[\s\S]{0,80}await refundTokens\(/.test(s));
  const q = src("../app/lib/job-queue.server.ts");
  assert.ok(q.includes("p.ckShortRefundedAmount"));
  assert.ok(q.includes("refunded: payload.ckShortRefunded === true"));
});
