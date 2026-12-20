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
