import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";
import { CAST_BEHAVIOUR_MAX, castBrief, castWays, cleanFootageCast, castLitQuestion, readCastLit, DOUBLED_QUESTION } from "../app/lib/footage-cast.ts";
import { MOUTH_DEPTH, castSignature, heldSignature, mouthDepthOf } from "../app/lib/figure-pose.ts";
import { HOUSE_SCARES, houseScarePrompt } from "../app/lib/house-cam.ts";

/* 2026-12-14 (TEST — stock cast only). House "Back Door" with Grey: "i think that character is a zombie. it wouldnt give a
 * fuck about shutting the door, only eating" — and his mouth a flat black disc popping on and off on the wide IR camera.
 * Phone "The Wave": the Neighbour on the lawn AND inside by the couch. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
// (the creatures and the legends — Santa is a person — never a cartoon)
const ROSTER = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS];
const creatures = ROSTER.filter((a) => a.kind !== "cartoon");

test("every stock creature and legend has its own way of behaving, short enough for the writer", () => {
  assert.equal(creatures.length, 14);
  for (const a of creatures) {
    assert.ok(a.behaviour && a.behaviour.length > 40 && a.behaviour.length <= CAST_BEHAVIOUR_MAX, a.id);
  }
  const grey = ROSTER.find((a) => a.id === "grey")!;
  assert.match(grey.behaviour!, /never shuts a door behind him/);
  assert.match(ROSTER.find((a) => a.id === "neighbour")!.behaviour!, /polite human things/);
});

test("the writer is told it, carried through the job's cast; the idea's intent kept, played the creature's way; never for a child", () => {
  for (const a of creatures) {
    const c = cleanFootageCast({ id: a.id, name: a.name, look: a.desc, pic: `/avatars/${a.id}_0.jpg`, behaviour: a.behaviour })!;
    assert.equal(c.behaviour, a.behaviour!.slice(0, CAST_BEHAVIOUR_MAX).trim(), a.id);
    const w = castWays(c);
    assert.ok(w.startsWith(" HOW IT BEHAVES — play it this way the whole time: "), a.id);
    assert.ok(w.includes("keep what the idea MEANS but play it ITS way") && w.includes("never a habit these words do not give it"), a.id);
    assert.ok(castBrief(c).endsWith(w), `${a.id}: said with the cast, every writer (outline, one take, house)`);
  }
  assert.equal(castWays({ id: "x", name: "X", look: "a man", pic: "/avatars/omar_0.jpg" }), "", "nobody else gets one");
  const server = src("../app/lib/footage-cast.server.ts");
  assert.ok(server.includes("moves: f.moves, behaviour: f.behaviour })") && server.includes("moves: f.moves, behaviour: f.behaviour, surprise: true })"));
});

test("an open mouth has depth in every still and every take, on a line never dropped to fit", () => {
  const grey = ROSTER.find((a) => a.id === "grey")!;
  const g = castSignature(grey.continuity);
  assert.equal(mouthDepthOf(g), MOUTH_DEPTH);
  assert.equal(mouthDepthOf("ashen skin, a fixed smile"), "");
  assert.ok(heldSignature(g, 8).endsWith(MOUTH_DEPTH));
  for (const s of HOUSE_SCARES) for (const ir of [true, false]) {
    const p = houseScarePrompt(s, "<<<image_1>>>", { ir, seconds: 15, keeps: g });
    assert.ok(p.includes(MOUTH_DEPTH), `${s.key} ir=${ir}`);
  }
  assert.ok(src("../app/lib/house-cam.ts").includes("...(o.keeps && mouthDepthOf(o.keeps) ? [MOUTH_DEPTH] : []),"));
  assert.ok(src("../app/lib/take.server.ts").includes("const depth = look.castIn ? mouthDepthOf(look.signature) : \"\";"));
});

test("a figure drawn twice in one still is caught and drawn again, told so", () => {
  assert.ok(castLitQuestion({ signature: "ashen grey skin" }).includes(DOUBLED_QUESTION));
  assert.equal(readCastLit('{"pasted":false,"visible":true,"posed":true,"signed":true,"marked":false,"why":"","missing":[],"doubled":true}')?.doubled, true);
  assert.equal(readCastLit('{"pasted":false,"visible":true,"posed":true,"signed":true,"marked":false,"why":"","missing":[]}')?.doubled, undefined);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("const doubled = !!look.signature && !!lit?.doubled;") && t.includes("${doubled ? `${DOUBLED_FIX} ` : \"\"}"));
});
