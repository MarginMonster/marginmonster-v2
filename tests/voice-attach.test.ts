import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (f: string) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8").replace(/\r\n/g, "\n");

// The owner, 2026-12-31: "I know for a fact that I recorded a Daniel voice, so if its not there then the shits broke and we
// need to fix." The recording was there, finished, and on nobody: it only joined a list until "Save voice" was pressed.
test("a voice recorded for someone is saved to them on the server when it is ready", () => {
  const lib = read("app/lib/voice-clone.server.ts");
  const run = lib.slice(lib.indexOf("async function runClone("), lib.indexOf("/** A VOICE RECORDED FOR SOMEONE"));
  assert.ok(run.indexOf(`status: "ready", voiceId`) < run.indexOf("if (attach) await attachVoice(attach.shopId, attach.avatarId, voiceId);"), "after the voice is marked ready");
  const att = lib.slice(lib.indexOf("async function attachVoice("), lib.indexOf("/** Start a clone from"));
  assert.ok(att.includes("where: { id: avatarId.slice(cav.CUSTOM_PREFIX.length), shopId }"), "only ever this shop's own card");
  assert.ok(att.includes("await cav.setStockVoice(shopId, avatarId, voiceId)"), "a built-in presenter too, by the same checked route as Save voice");
  assert.ok(att.includes("} catch (e) {"), "a failure here never fails the voice");
  assert.ok(lib.includes("avatarId ? { shopId: opts.shopId, avatarId } : null"));
  assert.ok(read("app/routes/api.avatar-voice.tsx").includes(`forAvatar: String(form.get("avatarId") || ""),`));
});

test("both pages that change a saved presenter's voice say who the recording is for; the create dialog has nobody yet", () => {
  const p = read("app/components/VoicePicker.tsx");
  assert.ok(p.includes(`if (forAvatar) fd.set("avatarId", forAvatar.id);`) && p.includes("<VoiceMaker gender={gender} forAvatar={forAvatar}"));
  assert.ok(read("app/routes/web.presenters.tsx").includes("forAvatar={{ id: c.id, name: c.name }}"));
  assert.ok(read("app/routes/web.studio.tsx").includes("forAvatar={{ id: p.id, name: p.name }}"));
  assert.ok(!read("app/components/CharacterForge.tsx").includes("forAvatar"));
});
