// 2026-12-13 round: the stop point an idea names, the porch upload's screening, the hand cameras' Where plates,
// and who was cast in a music video / an avatar dialogue (the Archive's "Starring" row).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { stopPointOf, withStopPoint } from "../app/lib/stop-point.ts";
import { readPorchScreen, PORCH_SCREEN_SAYS, PORCH_SCREEN_QUESTION } from "../app/lib/porches.ts";
import { HAND_WHERE_BACKDROP, handWherePlate } from "../app/lib/footage-stage.ts";
import { POV_PLACES } from "../app/lib/horror-pov.ts";
import { castRecordOf, pieceStars, starIds } from "../app/lib/archive-stars.ts";
import { UI_DICT } from "../app/lib/ui-i18n-dict.ts";

const src = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("stopPointOf: the place an idea says someone stops or stands", () => {
  assert.equal(stopPointOf("A woman in white stops at the bottom of the porch steps and stares"), "at the bottom of the porch steps");
  assert.equal(stopPointOf("Someone stands in the hallway doorway and watches"), "in the hallway doorway");
  assert.equal(stopPointOf("A man waits by the mailbox until dawn"), "by the mailbox");
  assert.equal(stopPointOf("Something knocks twice"), null);
  assert.equal(stopPointOf(""), null);
});

test("withStopPoint: the named place becomes the LAST beat's final position, once", () => {
  const beats = ["She appears at the gate.", "She walks up onto the porch to the lens."];
  const out = withStopPoint(beats, "she stops at the bottom of the porch steps", "she");
  assert.equal(out.length, 2);
  assert.equal(out[0], beats[0]);
  assert.match(out[1], /she stops at the bottom of the porch steps and does not come closer/);
  assert.deepEqual(withStopPoint(out, "she stops at the bottom of the porch steps", "she"), out);
  assert.deepEqual(withStopPoint(beats, "Something knocks twice"), beats);
});

test("stop point is wired into the take and the house camera", () => {
  assert.match(src("app/lib/take.server.ts"), /withStopPoint\(take\.beats, opts\.stopIdea \?\? opts\.idea\)/);
  assert.match(src("app/lib/house-take.server.ts"), /withStopPoint\(scare\.beats, o\.stopIdea \?\? o\.idea\)/);
  assert.equal((src("app/lib/footage-film.server.ts").match(/stopIdea: opts\.idea/g) || []).length, 2);
});

test("porch screen: strict — only a home's outside with nobody in it passes", () => {
  assert.deepEqual(readPorchScreen('{"porch":true,"people":false,"nudity":false,"graphic":false}'), { ok: true });
  assert.deepEqual(readPorchScreen('Sure: {"porch":true,"people":true,"nudity":false,"graphic":false}'), { ok: false, why: "people" });
  assert.deepEqual(readPorchScreen('{"porch":false,"people":false,"nudity":false,"graphic":false}'), { ok: false, why: "not-porch" });
  assert.deepEqual(readPorchScreen('{"porch":true,"people":false,"nudity":true,"graphic":false}'), { ok: false, why: "unsafe" });
  assert.deepEqual(readPorchScreen('{"porch":true,"people":false,"nudity":false,"graphic":true}'), { ok: false, why: "unsafe" });
  assert.deepEqual(readPorchScreen('{"porch":true,"people":false}'), { ok: false, why: "unread" });
  assert.deepEqual(readPorchScreen("yes"), { ok: false, why: "unread" });
  assert.deepEqual(readPorchScreen(null), { ok: false, why: "unread" });
  assert.match(PORCH_SCREEN_QUESTION, /ANY person/);
});

test("porch screen: the upload route looks before it keeps, and every refusal is in five languages", () => {
  const r = src("app/routes/api.porch.tsx");
  assert.ok(r.indexOf("readPorchScreen(") > 0 && r.indexOf("readPorchScreen(") < r.indexOf("ps.keepPorchUpload("));
  assert.match(r, /isAdminEmail\(id\.account\.email\)\) return json\(\{ error: "Not found" \}, \{ status: 404 \}\)/);
  for (const s of Object.values(PORCH_SCREEN_SAYS)) for (const l of ["es", "fr", "de", "zh", "ur"] as const) assert.ok(UI_DICT[l]?.[s], `${l}: ${s}`);
});

test("hand cameras' Where: every place has a plate on disk, and only phone/camcorder/VHS use them", () => {
  for (const p of POV_PLACES) {
    const u = HAND_WHERE_BACKDROP[p.key];
    assert.ok(u, p.key);
    assert.ok(fs.existsSync(new URL(`../public${u}`, import.meta.url)), u);
  }
  for (const look of ["phone", "camcorder", "vhs"] as const) assert.equal(handWherePlate(look, "woods"), HAND_WHERE_BACKDROP.woods);
  assert.equal(handWherePlate("phone", "anywhere"), null);
  assert.equal(handWherePlate("doorbell", "woods"), null);
  assert.equal(handWherePlate("pov", "woods"), null);
  assert.match(src("app/routes/web.found-footage.tsx"), /place=\{porchPic \|\| handWherePlate\(stageLook, where\) \|\| undefined\}/);
});

const ROSTER = { omar: { name: "Omar" }, mei: { name: "Mei" } };
test("castRecordOf: ids from a given id, a stock portrait or a stock name; an own face keeps its picture", () => {
  assert.deepEqual(castRecordOf([{ img: "/avatars/omar_1.jpg", name: "Omar" }, { name: "Mei, a nurse" }], ROSTER), [{ id: "omar", name: "Omar" }, { id: "mei", name: "Mei, a nurse" }]);
  assert.deepEqual(castRecordOf([{ img: "/uploads/me.jpg", name: "Me" }], ROSTER), [{ name: "Me", img: "/uploads/me.jpg" }]);
  assert.deepEqual(castRecordOf([{ name: "Nobody" }, null], ROSTER), []);
  assert.deepEqual(castRecordOf([{ id: "omar", name: "Omar" }, { img: "/avatars/omar_2.jpg", name: "Omar" }], ROSTER), [{ id: "omar", name: "Omar" }]);
});

test("meta.starring is read by the row (ids and own faces), written by music videos and avatar dialogues", () => {
  const meta = JSON.stringify({ kind: "musicvideo", starring: [{ id: "omar", name: "Omar" }, { name: "Me", img: "/uploads/me.jpg" }] });
  assert.ok(starIds(meta).includes("omar"));
  const who = (id: string) => (id === "omar" ? { name: "Omar", img: "/avatars/omar_1.jpg", spin: null } : null);
  const stars = pieceStars(meta, who as never);
  assert.deepEqual(stars.map((s) => s.name), ["Omar", "Me"]);
  assert.match(src("app/lib/music-video-pipeline.server.ts"), /starring: s/);
  assert.match(src("app/lib/film-dialogue-avatar.server.ts"), /starring: s/);
});
