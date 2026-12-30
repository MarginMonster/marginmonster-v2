/* A VIDEO OF THE MAKER'S OWN, INTO THE EDITOR (cut-upload.ts; the owner 2026-12-29). Run: node --test tests/cut-upload.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CUT_UPLOAD_ACCEPT, CUT_UPLOAD_MAX_BYTES, CUT_UPLOAD_MAX_S, cutUploadCopies, cutUploadExt, cutUploadMode, cutUploadName, cutUploadOpen, cutUploadTitle } from "../app/lib/cut-upload.ts";
import { altOk } from "../app/lib/cut-edit.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (f: string) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");

test("it is open to every member (the owner 12-30); his door only, or shut, by the switch", () => {
  assert.equal(cutUploadMode({}), "on");
  assert.equal(cutUploadMode({ CUT_UPLOAD: " ON " }), "on");
  assert.equal(cutUploadMode({ CUT_UPLOAD: "off" }), "off");
  assert.equal(cutUploadMode({ CUT_UPLOAD: "yes" }), "on");
  assert.equal(cutUploadMode({ CUT_UPLOAD: "Admin" }), "admin");
  assert.equal(cutUploadOpen(true, {}), true);
  assert.equal(cutUploadOpen(false, {}), true);
  assert.equal(cutUploadOpen(false, { CUT_UPLOAD: "admin" }), false);
  assert.equal(cutUploadOpen(true, { CUT_UPLOAD: "admin" }), true);
  assert.equal(cutUploadOpen(false, { CUT_UPLOAD: "on" }), true);
  assert.equal(cutUploadOpen(true, { CUT_UPLOAD: "off" }), false);
});

test("what is taken: a video, by its kind and then its name", () => {
  assert.equal(cutUploadExt("video/mp4", "a.mp4"), "mp4");
  assert.equal(cutUploadExt("video/quicktime", "IMG_0001.MOV"), "mov");
  assert.equal(cutUploadExt("video/webm", "clip"), "webm");
  assert.equal(cutUploadExt("", "clip.mov"), "mov");
  assert.equal(cutUploadExt("", "clip.m4v"), "mp4");
  assert.equal(cutUploadExt("video/x-matroska", "clip.mkv"), "mp4", "another video kind is still read (and remade)");
  assert.equal(cutUploadExt("image/png", "a.mp4"), "", "a picture named like a video is not one");
  assert.equal(cutUploadExt("", "notes.txt"), "");
  assert.equal(CUT_UPLOAD_MAX_BYTES, 150 * 1024 * 1024, "the Creator's own ceiling for an uploaded video");
  assert.ok(CUT_UPLOAD_MAX_S >= 60 && CUT_UPLOAD_MAX_S <= 600);
  assert.equal(CUT_UPLOAD_ACCEPT, "video/mp4,video/quicktime,video/webm");
});

test("its name beside the renders is one the editor reads, and never what the member typed", () => {
  const n = cutUploadName("3f9a0c77b1e2d4", "00ff11aa22bb33cc44dd");
  assert.equal(n, "up-3f9a0c77b1-00ff11aa22bb33cc44dd.mp4");
  assert.ok(altOk(`/renders/${n}`));
  assert.ok(altOk(`/renders/${cutUploadName("../../etc", "a b/c.mp4?x")}`));
  assert.equal(cutUploadName("", ""), "up-x-0.mp4");
});

test("its title is the file's own name, tidied", () => {
  assert.equal(cutUploadTitle("IMG_0042.MOV"), "IMG 0042");
  assert.equal(cutUploadTitle("  my   beach day.final.mp4 "), "my beach day.final");
  assert.equal(cutUploadTitle(""), "My video");
  assert.equal(cutUploadTitle(".mp4"), "My video");
  assert.equal(cutUploadTitle("<b>x</b>.mp4"), "b x /b");
  assert.ok(cutUploadTitle("x".repeat(200) + ".mp4").length <= 60);
});

test("only an upright H.264 picture with AAC sound is kept as it is; anything else is remade", () => {
  assert.equal(cutUploadCopies({ vcodec: "h264", acodec: "aac", rotation: 0, w: 1920, h: 1080 }), true);
  assert.equal(cutUploadCopies({ vcodec: "h264", rotation: 0, w: 1080, h: 1920 }), true, "no sound at all");
  assert.equal(cutUploadCopies({ vcodec: "h264", acodec: "aac", rotation: 90, w: 1920, h: 1080 }), false, "a phone's sideways flag");
  assert.equal(cutUploadCopies({ vcodec: "h264", acodec: "aac", rotation: -90, w: 1920, h: 1080 }), false);
  assert.equal(cutUploadCopies({ vcodec: "hevc", acodec: "aac", rotation: 0, w: 1920, h: 1080 }), false);
  assert.equal(cutUploadCopies({ vcodec: "h264", acodec: "pcm_s16le", rotation: 0, w: 1920, h: 1080 }), false);
  assert.equal(cutUploadCopies({ vcodec: "h264", acodec: "aac", rotation: 0, w: 3840, h: 2160 }), false, "larger than the editor plays");
  assert.equal(cutUploadCopies({ vcodec: "h264", acodec: "aac", rotation: 0, w: 1919, h: 1080 }), false, "an odd side");
  assert.equal(cutUploadCopies({}), false);
});

test("the door: signed in, gated, sized, disk-guarded, never a name from the member; the Creator sends their video to the editor", () => {
  const door = src("app/routes/web.cut.upload.tsx");
  assert.ok(door.includes("await requireWebIdentity(request)"));
  assert.ok(door.includes("if (!cutUploadOpen(isAdminEmail(account.email))) return json({ error: tr(lang, \"Unknown edit.\") }, { status: 403 });"));
  assert.ok(door.indexOf("cutUploadOpen(isAdminEmail") < door.indexOf("request.formData()"), "refused before the file is read");
  assert.ok(door.includes("if (vid.size > CUT_UPLOAD_MAX_BYTES)"));
  // a member needs a plan, and brings a day's worth at most: both said before the file is read
  assert.ok(door.includes("if (!plan?.activePlan?.active) return json(") && door.includes("if (today >= CUT_UPLOAD_PER_DAY) return json("));
  assert.ok(door.indexOf("today >= CUT_UPLOAD_PER_DAY") < door.indexOf("request.formData()"));
  assert.ok(door.includes("diskGuardWhy(freeGb, diskMinFreeGb(process.env))"));
  assert.ok(door.includes("if (dur > CUT_UPLOAD_MAX_S + 0.5)"));
  assert.ok(door.includes("const name = cutUploadName(crypto.createHash(\"sha1\").update(shop.id).digest(\"hex\"), crypto.randomBytes(10).toString(\"hex\"));"));
  assert.ok(door.includes("shopId: shop.id, type: \"VIDEO_AD\""));
  assert.ok(!/spendTokens/.test(door), "bringing a video costs nothing: saving a cut does");
  const page = src("app/routes/web.studio.tsx");
  assert.ok(page.includes("cutUpload: cutUploadOpen(isAdminEmail(account.email)),"));
  assert.ok(page.includes("if (f && d.cutUpload) { e.currentTarget.value = \"\"; setEditVideoFile(null); openInEditor(f); return; }"));
  assert.ok(page.includes("cutUpGo(`/web/cut/${encodeURIComponent(r.id)}?back=creator`)"));
  assert.ok(page.includes("setEditVideoFile(f || null);"), "where it is not open, the one-change panel is as it was");
  const editor = src("app/routes/web.cut.$id.tsx");
  assert.ok(editor.includes("back: q.get(\"back\") === \"creator\" ? \"creator\" : \"\" });"));
  assert.ok(editor.includes("{d.back === \"creator\" ? <a href=\"/web/studio?do=video\">‹ {t(\"Creator\")}</a> : <a href=\"/web/archive\">‹ {t(\"Archive\")}</a>}"));
});
