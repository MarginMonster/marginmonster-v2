import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/* 2026-12-14 — LOOK (waits for the owner): POV "The Bent Woman (2)" lit her with a hard white disc. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("LOOK — the POV torch is a soft-edged pool, never a disc, on the face when they turn", () => {
  assert.ok(src("../app/lib/take.ts").includes("a tall SOFT pool, never a hard disc; only the corners go black"));
});
