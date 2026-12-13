/**
 * "STARRING" ON EVERY PIECE THAT HAD A CAST (the owner, 2026-12-13: "Archive things need to show cast also for research
 * purposes also. 3D avatars small and rotating saying 'starring'").
 *
 *   - app/lib/archive-stars.ts reads who was cast from what each family's piece ALREADY records — nothing a job writes
 *     is changed: a story's and an acted film's cast (+ its thing), a lean film's people, a found-footage piece's cast,
 *     an ad's presenter. A piece with nobody recorded has no row.
 *   - a star with a 3D figure is a small Turntable (the Horror hall's), still under less motion; one without is the
 *     portrait chip the row always had; one of the story's own keeps its "keep in your cast" tap.
 *   - the frames of a figure are fetched only inside an open viewer sheet.
 *   - the admin's "one take" line is said in plain words; the raw reason stays behind it, for an admin alone.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STARS_MAX, pieceStars, starIds, starView, stockOfPortrait, type CastFace, type WhoIs } from "../app/lib/archive-stars.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");

// a roster of the test's own: two stock actors with a figure, a stock figure, one with no figure, one of the shop's own
const spin = (id: string, look = 0) => ({ base: `/kits/${id}/${look ? `${look}-` : ""}`, q: "?v=1", n: 36, w: 240, h: 480, dir: 1 as const });
const ROSTER: Record<string, { name: string; kit: boolean; own?: boolean }> = {
  omar: { name: "OMAR", kit: true }, mei: { name: "MEI", kit: true }, howl: { name: "HOWL", kit: true },
  rosa: { name: "ROSA", kit: false }, cmine01: { name: "Aunt Test", kit: false, own: true },
};
const who: WhoIs = (id, look = 0): CastFace | null => {
  const r = ROSTER[id];
  if (!r) return null;
  return { name: r.name, img: r.own ? `/renders/custom-${id}.jpg` : `/avatars/${id}_${look}.jpg?v=3`, spin: r.kit ? spin(id, look) : null };
};

test("found footage: who was cast as the thing is its star — by the id the piece records", () => {
  const meta = { kind: "take", template: "foundfootage", take: { camera: "phone", cast: { id: "howl", name: "HOWL" } } };
  const stars = pieceStars(JSON.stringify(meta), who);
  assert.deepEqual(stars, [{ name: "HOWL", img: "/avatars/howl_0.jpg?v=3", spin: spin("howl") }]);
  assert.deepEqual(starIds(meta), ["howl"]);
  // one of the shop's own, cast in a take: shown by its own portrait; no figure → the chip
  const own = pieceStars({ kind: "take", take: { cast: { id: "cmine01", name: "Aunt Test" } } }, who);
  assert.deepEqual(own, [{ name: "Aunt Test", img: "/renders/custom-cmine01.jpg", spin: null }]);
  assert.equal(starView(own[0], false), "chip");
  // nobody cast (an uncast take), or somebody we no longer know: no row
  assert.deepEqual(pieceStars({ kind: "take", take: { camera: "house" } }, who), []);
  assert.deepEqual(pieceStars({ kind: "take", take: { cast: { id: "gone99", name: "Gone" } } }, who), []);
});

test("an acted film: its cast by their portraits (the stock ones turn), then its thing — the monster is cast too", () => {
  const meta = {
    kind: "testmovie",
    cast: [
      { name: "Omar", faceUrl: "/avatars/omar_1.jpg?v=3", voiceId: "v1" },
      { name: "Mei", faceUrl: "/avatars/mei_0.jpg?v=3", voiceId: "v2" },
      { name: "Neighbour", faceUrl: "/renders/face-abc.jpg", voiceId: null },
    ],
    threat: { name: "Howl", img: "/avatars/howl_0.jpg?v=3", from: "cast" },
  };
  const stars = pieceStars(JSON.stringify(meta), who);
  assert.deepEqual(stars.map((s) => s.name), ["Omar", "Mei", "Neighbour", "Howl"]);
  assert.deepEqual(stars[0].spin, spin("omar", 1), "the outfit the portrait shows");
  assert.deepEqual(stars[1].spin, spin("mei"));
  assert.equal(stars[2].spin, null, "a face the film drew has no figure");
  assert.deepEqual(stars[3].spin, spin("howl"));
  assert.deepEqual(stars.map((s) => starView(s, false)), ["turn", "turn", "chip", "turn"]);
  assert.deepEqual(stars.map((s) => starView(s, true)), ["still", "still", "chip", "still"], "less motion: the figure stands");
  // the thing is never shown twice (a film that wrote it into its cast list too)
  assert.equal(pieceStars({ cast: [{ name: "Howl", faceUrl: "/avatars/howl_0.jpg?v=3" }], threat: { name: "HOWL", img: "/avatars/howl_0.jpg?v=3" } }, who).length, 1);
});

test("a lean acted film: its people by the ids its calls record, whatever its cast list carried", () => {
  const meta = {
    kind: "testmovie",
    cast: [{ name: "Omar", faceUrl: "/renders/kept-omar.jpg" }],
    lean: { calls: [{ people: [{ name: "Omar", id: "omar" }, { name: "Mei", id: "mei" }] }, { people: [{ name: "Mei", id: "mei" }, { name: "x", id: "no such" }] }] },
  };
  assert.deepEqual(starIds(meta), ["omar", "mei"]);
  const stars = pieceStars(meta, who);
  assert.deepEqual(stars, [
    { name: "Omar", img: "/renders/kept-omar.jpg", spin: spin("omar") },
    { name: "MEI", img: "/avatars/mei_0.jpg?v=3", spin: spin("mei") },
  ]);
});

test("a told story: as storyStars has it — the invented ones keep their tap and never turn", () => {
  const meta = { kind: "narrated", cast: [{ name: "Mei", faceUrl: "/avatars/mei_0.jpg?v=3" }], castCards: [{ name: "The Fox", img: "/renders/card-fox.jpg", look: "a small red fox" }] };
  const stars = pieceStars(meta, who);
  assert.equal(stars[0].name, "Mei");
  assert.deepEqual(stars[0].spin, spin("mei"));
  for (const s of stars.filter((x) => x.own)) { assert.equal(s.spin, undefined); assert.equal(starView(s, false), "chip"); }
});

test("an ad with a presenter: the presenter, in the outfit it was made in; one without a figure is the chip", () => {
  assert.deepEqual(pieceStars({ style: "AI_AVATAR", avatarId: "omar", avatarVariant: 2 }, who), [{ name: "OMAR", img: "/avatars/omar_2.jpg?v=3", spin: spin("omar", 2) }]);
  const flat = pieceStars({ style: "COMMERCIAL", avatarId: "rosa" }, who);
  assert.deepEqual(flat, [{ name: "ROSA", img: "/avatars/rosa_0.jpg?v=3", spin: null }]);
  assert.equal(starView(flat[0], false), "chip", "no figure to turn: the portrait chip, as before");
  assert.equal(starView({ name: "x", img: "/a.jpg", spin: { base: "", q: "", n: 0, w: 0, h: 0, dir: 1 } }, false), "chip");
});

test("a piece with no cast shows nobody — and what a piece carries is never trusted further than it must be", () => {
  for (const meta of [null, "", "not json", "[]", {}, { kind: "faceless", topic: "tea" }, { kind: "musicvideo", featured: ["OMAR"] }, { kind: "film" }, { kind: "short" }, { kind: "create" }, { avatarId: null }, { avatarId: "../../etc" }, { take: { cast: "omar" } }, { lean: { calls: "x" } }]) {
    assert.deepEqual(pieceStars(meta as unknown, who), [], JSON.stringify(meta));
  }
  // a picture that is not ours to show is dropped
  assert.deepEqual(pieceStars({ threat: { name: "It", img: "javascript:alert(1)" } }, who), []);
  assert.deepEqual(pieceStars({ threat: { name: "It", img: "/renders/../secret.jpg" } }, who), []);
  // never more than the row holds
  const many = { lean: { calls: [{ people: Object.keys(ROSTER).map((id) => ({ name: ROSTER[id].name, id })) }] }, take: { cast: { id: "howl", name: "HOWL" } }, avatarId: "omar", threat: { name: "Other", img: "/renders/t.jpg" } };
  assert.ok(pieceStars(many, who).length <= STARS_MAX);
  assert.deepEqual(stockOfPortrait("/avatars/omar_1.jpg?v=3"), { id: "omar", look: 1 });
  assert.equal(stockOfPortrait("/renders/omar_1.jpg"), null);
  assert.equal(stockOfPortrait("https://x.test/avatars/omar_1.jpg"), null);
});

test("the Archive: every video's stars come from pieceStars; the figure is the hall's Turntable, only inside the open sheet", () => {
  const a = read("app", "routes", "web.archive.tsx");
  assert.ok(a.includes('stars: a.type === "VIDEO_AD" ? pieceStars(a.metaJson, whoIs) : [],'));
  // who an id is: the stock roster, and the shop's own read once and only when a piece needs it
  assert.ok(a.includes("for (const a of assets) if (a.type === \"VIDEO_AD\") for (const id of starIds(a.metaJson)) if (!AVATAR_BY_ID[id]) ownIds.add(id);"));
  assert.ok(a.includes("if (ownIds.size) {"));
  assert.ok(a.includes("spin: stockSpin(id, look) || stockSpin(id, 0) };"));
  // the row: one of the story's own (the tap, as before) · a figure · the chip
  assert.ok(a.includes("<b>{t(\"Starring\")}</b>"));
  assert.ok(a.includes(") : starView(c, starsCalm) !== \"chip\" && c.spin ? ("));
  assert.ok(a.includes("<Turntable spin={c.spin} name={c.name} start={0} wait={viewer.stars.indexOf(c) * 900} rest={2600} calm={starsCalm} look=\"file\" />"));
  assert.ok(a.includes("import { Turntable } from \"../components/film/HorrorHallV2\";"));
  // (the grid never draws a figure: the only Turntable in the file is the one in the viewer's row)
  assert.equal(a.split("<Turntable ").length - 1, 1);
  const row = a.indexOf("<Turntable ");
  assert.ok(row > a.indexOf("{viewer && mounted ? createPortal("), "inside the viewer sheet");
  // less motion: they stand still (and they stand still until the page has asked)
  assert.ok(a.includes("const [starsCalm, setStarsCalm] = useState(true);"));
  assert.ok(a.includes("window.matchMedia(\"(prefers-reduced-motion: reduce)\").matches"));
  // one compact row: 58 wide, 72 tall, sideways scroll
  assert.ok(a.includes(".wa-vstar-turn{position:relative;display:block;width:58px;height:72px;"));
  assert.ok(a.includes(".wa-vstars>div{display:flex;gap:8px;overflow-x:auto;"));
  // "Starring" is in all five languages
  const dict = read("app", "lib", "ui-i18n-dict.ts");
  assert.equal(dict.split('\n  "Starring": ').length - 1, 5);
});

test("the one-take line: an admin's alone, in plain words, the raw reason behind it", () => {
  const a = read("app", "routes", "web.archive.tsx");
  assert.ok(a.includes("opsOneTake: operator ? (() => {"), "the loader sends it to an admin only");
  assert.ok(a.includes("{viewer.opsOneTake && <details className=\"wa-ops\" title={viewer.opsOneTake}><summary>{t(\"Made as one short take — the longer version couldn't be planned.\")}</summary>{viewer.opsOneTake}</details>}"));
  assert.ok(!a.includes("{t(\"Made as one take:\")}"));
});
