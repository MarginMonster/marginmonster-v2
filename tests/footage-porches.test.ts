/* THE DOORBELL'S PORCHES AND THE HAND CAMERAS' "WHERE" (round 4, 2026-12-13 — the owner: "all ten approved as drawn…
 * Name #9 "Mobile home". Go ahead with the wiring as you listed, Create a porch priced break-even (free preview),
 * admin-only like the rest"). Ten stock porches (night, day, dusk); a member's own porch made from words or uploaded,
 * kept private to their shop; a Where row on the phone, camcorder and VHS; the house room from the cameras' names. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { PORCH, PORCH_SPOTS, houseRoom, houseSetPrompt, isPorch, ownPorchId, porchPlace, porchRoomKey, porchSpotOf, porchTakePlate } from "../app/lib/house-cam.ts";
import { PORCH_CREATE_TOKENS, PORCH_PREVIEWS_PER_DAY, PORCH_UPLOAD_MAX_BYTES, WHERE_ANY, WHERE_CAMS, porchNameOf, porchStagePlate, porchThumb, whereLine, whereOf } from "../app/lib/porches.ts";
import { TOKEN_COST } from "../app/lib/plan-config.ts";
import { footageOptsOf, footageOptsPayload } from "../app/lib/footage-film.ts";
import { reencodeStill } from "../app/lib/upright-photo.server.ts";

const root = new URL("../", import.meta.url);
const read = (p: string) => fs.readFileSync(new URL(p, root), "utf8").replace(/\r\n/g, "\n");
const KEYS = ["classic", "stoop", "flat", "farmhouse", "suburb", "picket", "cabin", "terrace", "trailer", "victorian"];

test("ten stock porches, as approved: #9 is \"Mobile home\"; the first is the doorbell's porch as it always was", () => {
  assert.deepEqual(PORCH_SPOTS.map((s) => s.key), KEYS);
  assert.equal(PORCH_SPOTS[8].name, "Mobile home");
  assert.equal(new Set(PORCH_SPOTS.map((s) => s.name)).size, 10);
  assert.equal(porchPlace("porch"), PORCH);
  assert.equal(porchRoomKey("classic"), "porch");
  for (const s of PORCH_SPOTS.slice(1)) {
    const k = porchRoomKey(s.key);
    assert.equal(k, `porch-${s.key}`);
    assert.ok(isPorch(k) && porchSpotOf(k) === s && houseRoom(k)?.name === s.name, k);
    const cam = porchPlace(k)?.camera;
    assert.ok(cam && cam.look === "doorbell" && cam.shot.includes(s.place) && cam.writer.includes(s.place), k);
  }
});

test("a member's own porch is a porch by its id alone; nothing else is", () => {
  assert.equal(ownPorchId("porch-own-a1b2c3d4"), "a1b2c3d4");
  for (const bad of ["porch-own-abc", "porch-own-../x", "porch-own-abc123def!", "porch-nowhere", "kitchen", "", null]) assert.ok(!isPorch(bad), String(bad));
  assert.equal(houseRoom("porch-own-a1b2c3d4")?.name, "Your porch");
  assert.equal(porchRoomKey("porch-own-a1b2c3d4"), "porch-own-a1b2c3d4");
  assert.equal(porchPlace("kitchen"), undefined);
  assert.equal(porchTakePlate("porch-own-a1b2c3d4"), undefined, "a member's own porch has no stock plate");
});

test("every porch's pictures are on disk: the take's plate (night/day/dusk), the stage's and the strip's", () => {
  const jpeg = (rel: string) => { const b = fs.readFileSync(new URL(`public${rel}`, root)); assert.ok(b[0] === 0xff && b[1] === 0xd8, rel); return b.length; };
  for (const k of KEYS) {
    for (const tod of [undefined, "day", "evening"]) {
      const room = porchRoomKey(k);
      const plate = porchTakePlate(room, tod) as string;
      assert.equal(plate, `/porches/${k}-${tod || "night"}.jpg`);
      assert.ok(jpeg(plate) < 400_000, plate);
      assert.ok(jpeg(porchStagePlate(room, tod) as string) < 250_000);
      assert.ok(jpeg(porchThumb(room, tod) as string) < 40_000);
    }
  }
});

test("the porch's picture is the take's first picture; a stock one is already lit, a member's photo is turned to the doorbell's light", () => {
  const h = read("app/lib/house-take.server.ts");
  assert.ok(h.includes("porchTakePlate(scare.room, o.tod) || ownPic") && h.includes("const plan = porchPic ? null : roomToDraw(house, scare.room);"));
  assert.ok(h.includes('...(porchPic ? { plate: ownPic ? "photo" as const : "lit" as const } : {})'));
  assert.equal(houseSetPrompt({ set: "", room: "porch-stoop" }, { ir: true, plate: "lit" }), null, "an empty set on a stock porch: the plate as it is");
  assert.ok(houseSetPrompt({ set: "", room: "porch-own-a1b2c3d4" }, { ir: true, plate: "photo" }), "a photo is always relit");
});

test("the hand cameras' Where: Anywhere unless a place is picked; the writer is told it; the job carries it", () => {
  assert.deepEqual([...WHERE_CAMS], ["phone", "camcorder", "vhs"]);
  assert.equal(whereOf("nowhere"), WHERE_ANY);
  assert.equal(whereOf("basement"), "basement");
  assert.equal(whereLine(WHERE_ANY), null);
  const l = whereLine("woods") as string;
  assert.ok(l.startsWith("WHERE IT IS — the member picked this place:") && !/at night/.test(l) && l.includes("outranks it"));
  for (const c of ["phone", "camcorder", "vhs"] as const) {
    const o = footageOptsOf(c, { where: "school" } as never);
    assert.equal((o as { where?: string }).where, "school", c);
    assert.equal(footageOptsPayload(c, o, {}).takeWhere, "school");
    assert.equal((footageOptsOf(c, {} as never) as { where?: string }).where, undefined);
  }
  assert.equal((footageOptsOf("pov", { where: "school" } as never) as { where?: string }).where, undefined, "the POV keeps its own places");
  assert.ok(read("app/lib/job-queue.server.ts").includes('where: ck("takeWhere")'));
});

test("the page never decides the porch: the action reads it back through the shop's own porches", () => {
  const ui = read("app/routes/web.found-footage.tsx");
  assert.ok(ui.includes("ownPorchRoom"));
  // a member's own: theirs only — another shop's, a deleted one, a made-up key: the first porch
  const r = read("app/lib/porch.server.ts");
  assert.ok(r.includes('return ownPorch(shopId, k) ? k : "porch";'));
});

test("their own porches: kept per shop, private, capped, deletable only by them; free previews counted a day", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "porch-"));
  const was = process.cwd();
  process.chdir(dir);
  try {
    const ps = await import("../app/lib/porch.server.ts");
    const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(400, 1)]);
    const p = ps.keepPorchUpload("shop-a", jpg, "Gran's <b>door</b>");
    assert.ok(p && p.kind === "upload" && p.name === porchNameOf("Gran's <b>door</b>") && !/[<>]/.test(p.name));
    const key = `porch-own-${p!.id}`;
    assert.equal(ps.ownPorchRoom("shop-a", key), key);
    assert.equal(ps.ownPorchRoom("shop-b", key), "porch", "another shop's porch is never theirs");
    assert.equal(ps.ownPorchRoom("shop-a", "porch-own-zzzzzz99"), "porch");
    assert.equal(ps.ownPorchRoom("shop-a", "porch-trailer"), "porch-trailer");
    assert.equal(ps.ownPorchRoom("shop-a", "kitchen"), undefined);
    assert.ok(ps.ownPorchPic("shop-a", key)?.startsWith("/uploads/") && !ps.ownPorchPic("shop-b", key));
    assert.equal(ps.ownPorches("shop-b").length, 0);
    assert.equal(ps.deleteOwnPorch("shop-b", key), false);
    // free previews: PORCH_PREVIEWS_PER_DAY, then none — the owner unlimited; a failed one is given back
    const gives = Array.from({ length: PORCH_PREVIEWS_PER_DAY }, () => ps.reservePorchPreview("shop-a"));
    assert.ok(gives.every(Boolean) && ps.reservePorchPreview("shop-a") === null && ps.porchPreviewsLeft("shop-a") === 0);
    gives[0]!();
    assert.equal(ps.porchPreviewsLeft("shop-a"), 1);
    assert.ok(ps.reservePorchPreview("shop-b", true));
    // a preview file the ledger never made cannot be kept
    assert.equal(ps.keepPorchPreview("shop-a", "shop-a-porch-0000.jpg", "x"), null);
    assert.equal(ps.deleteOwnPorch("shop-a", key), true);
    assert.equal(ps.ownPorches("shop-a").length, 0);
  } finally { process.chdir(was); fs.rmSync(dir, { recursive: true, force: true }); }
});

test("Create a porch is admin-only and break-even; Upload is capped, sniffed and drawn again with no tags", () => {
  assert.equal(PORCH_CREATE_TOKENS, TOKEN_COST.porchCreate);
  assert.equal(PORCH_CREATE_TOKENS, Math.ceil((PORCH_PREVIEWS_PER_DAY * 0.039 + 0.005) / 0.036));
  const api = read("app/routes/api.porch.tsx");
  assert.equal((api.match(/if \(!id \|\| !isAdminEmail\(id\.account\.email\)\) return json\(\{ error: "Not found" \}, \{ status: 404 \}\);/g) || []).length, 2);
  assert.ok(api.indexOf("photo.size > PORCH_UPLOAD_MAX_BYTES") < api.indexOf("await photo.arrayBuffer()"), "the size is checked before it is read");
  assert.ok(api.includes('!["jpg", "png", "webp"].includes(ext)') && api.includes("await reencodeStill(buf, 1344, 768)"));
  assert.ok(api.includes("const verdict = await screenCreatePrompt(words);") && api.includes("const cost = admin ? 0 : TOKEN_COST.porchCreate;"));
  assert.equal(PORCH_UPLOAD_MAX_BYTES, 8 * 1024 * 1024);
  assert.ok(read("app/lib/upright-photo.server.ts").includes('"-map_metadata", "-1", "-map_chapters", "-1"'));
});

const ff = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" }).status === 0;
test("an uploaded photo keeps only its picture: no EXIF, no GPS, no comment (real ffmpeg)", { skip: !ff && "no ffmpeg" }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "porch-exif-"));
  try {
    const f = path.join(dir, "door.jpg");
    assert.equal(spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=640x480", "-frames:v", "1", f]).status, 0);
    const raw = fs.readFileSync(f);
    // an APP1 Exif segment carrying a GPS-looking secret, and a comment, right after the SOI
    const body = Buffer.concat([Buffer.from("Exif\0\0"), Buffer.from("GPSLatitude 51.5007 SECRET-HOME")]);
    const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 255]), body]);
    const com = Buffer.concat([Buffer.from([0xff, 0xfe, 0, 18]), Buffer.from("COMMENT-SECRET!!")]);
    const tagged = Buffer.concat([raw.subarray(0, 2), app1, com, raw.subarray(2)]);
    assert.ok(tagged.includes("SECRET-HOME"));
    const out = await reencodeStill(tagged, 1344, 768);
    assert.ok(out && out[0] === 0xff && out[1] === 0xd8);
    assert.ok(!out!.includes("SECRET") && !out!.includes("Exif") && !out!.includes("GPS"));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("five languages for every new word", () => {
  const dict = read("app/lib/ui-i18n-dict.ts");
  for (const k of ["Create a porch", "Upload your porch", "Mobile home", "Old Victorian", "Preview — free", "Use it · {n} tokens", "That porch is already gone."]) {
    const n = dict.split(`${JSON.stringify(k)}:`).length - 1;
    assert.ok(n >= 5, `${k}: ${n} languages`);
  }
});
