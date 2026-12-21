/* THE FILM ROLLING IS THE ONE THAT WAS SENT (2026-12-20). A new script written while a film rendered turned the rolling
 * panel's title and cast into the NEW story's: "Humming at the Door, Daniel + Mei + Lullaby" over a film that was really
 * "Curtain Pulled Shut" (Daniel + Valentina + Grey). The panel now shows only while the story on the page is the one
 * that was sent: storySent (the story form) or alreadySent (the music video form) — the same signatures that keep the
 * Generate button saying "Rendering…" for the film that was sent. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ui = fs.readFileSync(path.join(root, "app/routes/web.film.tsx"), "utf8");

test("the rolling panel shows only while the story on the page is the one that was sent", () => {
  assert.ok(ui.includes("{actionData?.ok && (storySent || alreadySent) && (<>"), "the panel waits for the sent story");
  assert.ok(!ui.includes("{actionData?.ok && (<>"), "never shown just because some form came back ok");
  const at = ui.indexOf("{actionData?.ok && (storySent || alreadySent) && (<>");
  assert.ok(at > 0 && ui.indexOf("<RenderRoom t={t}", at) > at, "the RenderRoom is inside that condition");
  // both flags are the page's own record of what was sent
  assert.ok(ui.includes("const storySent = sentSig === storySig;"));
  assert.ok(ui.includes("const alreadySent = !!renderSig && sentSig === renderSig;"));
});

/* THE ROLLING CLOCK IS THIS SEND'S (2026-12-20): RenderRoom kept its start time per TITLE in the tab, so "Humming at the
 * Door", sent an hour after a panel with that title had first shown, opened at 77:48 — "any minute now", "Last cut. Almost
 * ready for you!". The page stamps the moment each send came back and the panel keys its clock to it. */
const room = fs.readFileSync(path.join(root, "app/components/film/RenderRoom.tsx"), "utf8");
test("the rolling clock starts when this send came back, not when a panel with that title first showed", () => {
  assert.ok(ui.includes("if (actionData && sentAt.current.of !== actionData) sentAt.current = { of: actionData, at: Date.now() };"), "one stamp per answer");
  assert.match(ui, /<RenderRoom t=\{t\}[^>]*sentAt=\{sentAt\.current\.at \|\| undefined\}/, "the panel is given the stamp");
  assert.ok(room.includes("const key = `rr:${title}${sentAt ? `@${sentAt}` : \"\"}`;"), "the clock is kept per send");
  assert.ok(room.includes("useState<number>(() => sentAt || Date.now())"), "and starts at the send");
});
