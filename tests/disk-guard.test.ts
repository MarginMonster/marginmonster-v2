/* THE DISK GUARD (app/lib/disk-guard.ts, 2026-12-20): the renders disk filled to 100% and a paid film could not be written.
 * A job that writes media never starts on a disk too full to hold it; the admin disk report groups files by the shape of
 * their names. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DISK_FULL_MESSAGE, DISK_MIN_FREE_GB, MEDIA_JOB_TYPES, diskGuardWhy, diskKindOf, diskMinFreeGb } from "../app/lib/disk-guard.ts";

const here = path.dirname(fileURLToPath(import.meta.url));

test("the floor: 3 GB unless RENDER_MIN_FREE_GB says otherwise; 0 or off turns the guard off", () => {
  assert.equal(DISK_MIN_FREE_GB, 3);
  assert.equal(diskMinFreeGb({}), 3);
  assert.equal(diskMinFreeGb({ RENDER_MIN_FREE_GB: "5" }), 5);
  assert.equal(diskMinFreeGb({ RENDER_MIN_FREE_GB: "0" }), 0);
  assert.equal(diskMinFreeGb({ RENDER_MIN_FREE_GB: "off" }), 0);
  assert.equal(diskMinFreeGb({ RENDER_MIN_FREE_GB: "nonsense" }), 3);
});

test("a full disk stops the job with a plain message; room, an unknown size or no floor never stops it", () => {
  assert.equal(diskGuardWhy(0.2, 3), DISK_FULL_MESSAGE);
  assert.equal(diskGuardWhy(2.99, 3), DISK_FULL_MESSAGE);
  assert.equal(diskGuardWhy(3, 3), "");
  assert.equal(diskGuardWhy(40, 3), "");
  assert.equal(diskGuardWhy(null, 3), "");
  assert.equal(diskGuardWhy(Number.NaN, 3), "");
  assert.equal(diskGuardWhy(0, 0), "");
  assert.doesNotMatch(DISK_FULL_MESSAGE, /GB|server|disk|\d/, "no numbers or servers in what a member reads");
  assert.match(DISK_FULL_MESSAGE, /tokens are back/);
});

test("every job that writes pictures, video or sound is guarded — and the guard runs before the job's own code", () => {
  for (const t of ["GENERATE_VIDEO_AD", "EDIT_VIDEO", "REGEN_SHOT", "DRAW_FILM_SEEDS", "GENERATE_IMAGE_AD", "GENERATE_SONG", "FORGE_CUSTOM_AVATAR", "FORGE_COMPANION"]) assert.ok(MEDIA_JOB_TYPES.has(t), t);
  for (const t of ["GENERATE_BLOG_POST", "SEND_WELCOME", "IMPORT_CATALOG"]) assert.ok(!MEDIA_JOB_TYPES.has(t), t);
  const src = fs.readFileSync(path.join(here, "..", "app", "lib", "job-queue.server.ts"), "utf8").replace(/\r\n/g, "\n");
  const start = src.indexOf("async function runJob(");
  const guard = src.indexOf("MEDIA_JOB_TYPES.has(type)", start);
  const sw = src.indexOf("switch (type) {", start);
  assert.ok(start > 0 && guard > start && sw > guard, "the guard sits in runJob, before its switch");
  assert.ok(src.slice(guard, sw).includes("throw new Error(stop)"));
});

test("the disk report's kinds: ids and numbers fold away, the shape of the name stays", () => {
  assert.equal(diskKindOf("tm-1797729192130-b80599594a18.mp4"), "tm-#-*.mp4");
  assert.equal(diskKindOf("img-1797744720186-07ccbfba88bdc043e1.jpg"), "img-#-*.jpg");
  assert.equal(diskKindOf("amb-room-9cf580e4e4.wav"), "amb-room-*.wav");
  assert.equal(diskKindOf("lean-cmxvrqgjx0001oobgzfcksbaf-c1-amb.mp4"), "lean-{job}-c#-amb.mp4");
  assert.equal(diskKindOf("old-1.mp4"), "old-#.mp4");
});

test("WORKING COPIES: only a take's room-sound and end-fade copies and the sound model's raw files — never a take, a film or a picture", async () => {
  const { isWorkingCopy } = await import("../app/lib/disk-guard.ts");
  for (const n of ["lean-1797729192130-2-0-b80599594a18-amb.mp4", "lean-1797729192130-2-0-b80599594a18-amb-end.mp4", "lean-1797729192130-2-0-b80599594a18-end.mp4", "amb-cmxvrqgjx0001oobgzfcksbaf-b80599594a18-raw.wav", "amb-room-9cf580e4e4-raw.wav"]) assert.ok(isWorkingCopy(n), n);
  for (const n of ["lean-1797729192130-2-0-b80599594a18.mp4", "lean-1797729192130-2-0-b80599594a18-dark.mp4", "tm-1797729192130-b80599594a18.mp4", "amb-room-9cf580e4e4.wav", "img-1797744720186-07ccbfba88bdc043e1.jpg", "uploads/lean-x-amb.mp4"]) assert.ok(!isWorkingCopy(n), n);
});

test("names a record keeps: every media file a film's record or a job's checkpoint names, however it is pathed", async () => {
  const { namesIn } = await import("../app/lib/disk-guard.ts");
  const got = namesIn(JSON.stringify({ videoUrl: "/renders/tm-1-a.mp4", shots: [{ url: "/renders/lean-1-amb.mp4" }], ckLean: JSON.stringify({ calls: { "0.0": { clip: "/app/data/renders/lean-1.mp4" } } }) }), new Set());
  assert.deepEqual([...got].sort(), ["lean-1-amb.mp4", "lean-1.mp4", "tm-1-a.mp4"]);
});

test("the finish clears its own copies once the film's record is written, keeping every one the record names; the raw sound goes once its bed is made", () => {
  const lean = fs.readFileSync(path.join(here, "..", "app", "lib", "lean-scenes.server.ts"), "utf8").replace(/\r\n/g, "\n");
  const create = lean.indexOf("const asset = await db.asset.create(");
  const clear = lean.indexOf('if (process.env.LEAN_KEEP_COPIES !== "on")', create);
  const ret = lean.indexOf("return asset.id;", create);
  assert.ok(create > 0 && clear > create && ret > clear, "cleared after the record is written, before the finish returns");
  assert.ok(lean.slice(clear, ret).includes("if (!named.has(path.basename(c)))"), "a copy the record names stays");
  const amb = fs.readFileSync(path.join(here, "..", "app", "lib", "lean-ambience.server.ts"), "utf8").replace(/\r\n/g, "\n");
  const made = amb.indexOf("if (r.status !== 0 || !fs.existsSync(file)) fs.copyFileSync(raw, file);");
  assert.ok(made > 0 && amb.indexOf("fs.rmSync(raw, { force: true })", made) > made, "the raw file goes only after the bed exists");
});
