/* DID IT REALLY GO OUT (the Auto-post check, 2027-01-01): a slow upload is neither posted nor failed until the service says so, and is
 * never sent a second time; a login that has run out is not "linked"; each network gets its own room for the words. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { expiredOf, linkedOf, readStatus, readUpload } from "../app/lib/post-outcome.ts";
import { captionFor, networkFields, planPublish } from "../app/lib/social-networks.ts";
import { pieceSubjectOf } from "../app/lib/caption-subject.ts";

const read = (p: string) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

test("a quick answer is read for the network it was sent to", () => {
  const body = { success: true, results: { instagram: { success: true, url: "https://instagram.com/p/1" }, linkedin: { success: false, error: "Expired access token" } } };
  assert.deepEqual(readUpload(200, body, "instagram"), { state: "posted", url: "https://instagram.com/p/1" });
  assert.deepEqual(readUpload(200, body, "linkedin"), { state: "failed", error: "Expired access token" }, "the network's own reason, though the request as a whole says success");
  assert.deepEqual(readUpload(400, { success: false, message: "Video is too long" }, "tiktok"), { state: "failed", error: "Video is too long" });
  assert.deepEqual(readUpload(429, null, "tiktok"), { state: "failed", error: "post-429" });
});
test("moved to the background, or the line went dead: not known yet, in either direction", () => {
  assert.deepEqual(readUpload(200, { success: true, message: "Upload initiated successfully in background.", request_id: "1a", total_platforms: 1 }, "tiktok"), { state: "waiting" });
  for (const s of [0, 408, 500, 502, 504]) assert.deepEqual(readUpload(s, null, "tiktok"), { state: "waiting" }, String(s));
});
test("the status page: final or still waiting", () => {
  for (const status of ["pending", "queued", "processing", "in_progress"])
    assert.deepEqual(readStatus({ status, results: [{ platform: "x", success: true, message: "Queued" }] }, "x"), { state: "waiting" }, `${status}: "success, Queued" is not a post`);
  assert.deepEqual(readStatus({ status: "completed", results: [{ platform: "tiktok", success: true, post_url: "https://tiktok.com/@a/video/1" }] }, "tiktok"), { state: "posted", url: "https://tiktok.com/@a/video/1" });
  assert.deepEqual(readStatus({ status: "completed", results: [{ platform: "tiktok", success: true, post_url: "Video sent to Inbox (No Public URL)" }] }, "tiktok"), { state: "posted", url: undefined });
  assert.deepEqual(readStatus({ status: "completed", results: [{ platform: "facebook", success: false, message: "Page not found" }] }, "facebook"), { state: "failed", error: "Page not found" });
  assert.equal(readStatus({ status: "completed", results: [{ platform: "x", success: true, skipped: true, message: "no account" }] }, "x").state, "failed", "never attempted");
  assert.equal(readStatus({ status: "failed", message: "Upload appears to have stalled" }, "x").state, "failed");
});
test("a login that has run out is not linked", () => {
  const a = { tiktok: { handle: "me", reauth_required: false }, Instagram: { handle: "me", reauth_required: true }, facebook: "", youtube: {}, x: "me" };
  assert.deepEqual(linkedOf(a), ["tiktok", "x"]); assert.deepEqual(expiredOf(a), ["instagram"]);
  assert.deepEqual(linkedOf(null), []);
});
test("the words get each network's own room, and the film's link is kept whole", () => {
  const words = "She found the key under the third stair. ".repeat(12).trim();
  const raw = `${words}\n\n🔗 https://easymodeapp.com/go/a/abc123\n\n#film #EasyModeAi`;
  for (const k of ["tiktok", "instagram", "facebook"]) assert.equal(captionFor(k, raw), raw, `${k}: nothing is cut`);
  const f = Object.fromEntries(planPublish("u", { title: raw, isVideo: true, platforms: ["tiktok", "instagram", "facebook"] }).fields.filter(([k]) => k !== "platform[]"));
  assert.equal(f.tiktok_title, raw); assert.equal(f.instagram_title, raw); assert.equal(f.facebook_title, raw);
  assert.ok(f.title.length <= 150 && f.title.includes("🔗 https://easymodeapp.com/go/a/abc123") && f.title.includes("#EasyModeAi"), f.title);
  assert.ok(!captionFor("x", raw).includes("easymodeapp.com"), "X takes links out: no room is spent on one");
  const photo = Object.fromEntries(networkFields("tiktok", raw, false));
  assert.ok(photo.tiktok_title.length <= 90); assert.equal(photo.tiktok_description, raw);
});
test("a film, a soap, a meme is written about as what it is, never as a product", () => {
  for (const kind of ["take", "soap", "short", "stick", "meme", "text", "lyricvideo"]) {
    const s = pieceSubjectOf({ title: "The Third Stair", metaJson: JSON.stringify({ kind }), bodyJson: JSON.stringify({ prompt: "a key under a stair" }) });
    assert.ok(s && s.form && s.about.includes("a key under a stair"), kind);
  }
});
test("nothing waiting in the queue is swept away, and a slow post never holds up a film", () => {
  const sweep = read("app/lib/storage-cleanup.server.ts");
  assert.ok(sweep.indexOf("db.scheduledPost.findMany") > 0 && sweep.indexOf("db.scheduledPost.findMany") < sweep.indexOf("const doomed = "));
  const w = read("app/worker.server.ts");
  assert.ok(w.includes("void postDueSlots()") && w.includes("void tickPostQueue()") && !/await (postDueSlots|tickPostQueue)\(/.test(w));
});
test("one post, one id: asked about, never sent again; the link is our own address", () => {
  const p = read("app/lib/social-provider.server.ts");
  assert.ok(p.includes('form.append("request_id", requestId);') && p.includes('"Idempotency-Key": requestId') && p.includes("/uploadposts/status?request_id="));
  assert.equal(p.split('"upload" : "upload_photos"').length - 1, 1, "sent in one place, once");
  for (const f of ["app/lib/post-asset.server.ts", "app/lib/social-post.server.ts", "app/routes/web.archive.tsx"]) assert.ok(read(f).includes("const base = publicWebUrl();"), f);
});
