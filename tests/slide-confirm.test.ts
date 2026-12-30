/* SLIDE TO CONFIRM (components/SlideConfirm.tsx — the owner, 2026-12-30: "a confirmation popup with a slider that customer has to slide
 * over to confirm, then it makes everything. The slider can send the total bill and charge the tokens"). Run: node --test tests/slide-confirm.test.ts */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (f: string) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");

test("the sheet: the total, a slider that only sends at the end, usable by keyboard, closable until it is sent", () => {
  const s = src("app/components/SlideConfirm.tsx");
  assert.ok(s.includes("export const SLIDE_DONE_AT = 0.9;"));
  assert.ok(s.includes("if (at >= SLIDE_DONE_AT) finish(); else setAt(0);"), "let go early and it springs back, nothing sent");
  assert.ok(s.includes('role="slider"') && s.includes('e.key === "End" || e.key === "Enter"'));
  assert.ok(s.includes("const finish = () => { if (done) return; setDone(true);"), "sent once");
  assert.ok(s.includes('if (e.key === "Escape" && !done) p.onClose();'));
  assert.ok(s.includes("slideTotal(p.tokens, t)") && s.includes('t("Total")'));
});
test("every paid maker ends on the slide: nothing is submitted by the button itself", () => {
  for (const f of ["app/routes/web.soaps.tsx", "app/routes/web.stick.tsx", "app/routes/web.meme.tsx", "app/routes/web.texts.tsx"]) {
    const s = src(f);
    assert.ok(s.includes("onClick={() => setAsking(true)}"), `${f}: the button opens the bill`);
    assert.equal(s.split('maker.submit({ intent: "make"').length - 1, 1, `${f}: sent from one place`);
    assert.ok(/<SlideConfirm open=\{asking\}[\s\S]{0,700}onConfirm=\{\(\) => \{ setAsking\(false\); maker\.submit\(\{ intent: "make"/.test(s), `${f}: the slide sends it`);
  }
  const film = src("app/routes/web.film.tsx");
  assert.ok(film.includes("const askSlide = (e: React.FormEvent<HTMLFormElement>): boolean => { if (slid.current) { slid.current = false; return false; } e.preventDefault(); setSlideFor(e.currentTarget); return true; };"));
  assert.equal(film.split("if (askSlide(e)) return;").length - 1, 2, "both of the film page's Generate forms");
  assert.ok(film.includes("slid.current = true; f.requestSubmit();") && film.includes("<SlideConfirm open={!!slideFor}") && film.includes("tokens={cost} have={d.tokens}"));
});
