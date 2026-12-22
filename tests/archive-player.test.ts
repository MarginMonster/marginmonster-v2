import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const arch = readFileSync(new URL("../app/routes/web.archive.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("THE PLAYER (the owner, 2026-12-21): no 'Tap for sound', and a video that will not load is asked for again", () => {
  assert.ok(!/t\("Tap for sound"\)|NeedsUnmute|v\.muted = true/.test(arch), "the button is gone, and nothing is ever played silent");
  assert.ok(arch.includes("onError={videoFailed}") && arch.includes("if (vidTries.current >= 10)"), "about a minute of trying: the length of a server restart");
  assert.ok(arch.includes("poster={`/vthumb/"), "its picture, never a black box");
  assert.ok(arch.includes('t("Couldn\'t load it. Try again")'));
});
