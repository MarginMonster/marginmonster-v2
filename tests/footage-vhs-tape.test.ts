/* THE VHS TAPE, REBUILT (round 3, 2026-12-13): its two options in the open (the tape's year, how worn it is), carried
 * from the page through the job to the dress and the writer; the stage and the More-horror card in the same look. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { optionRows } from "../app/lib/footage-options.ts";
import { footageOptsOf, footageOptsPayload, vhsEraLine } from "../app/lib/footage-film.ts";
import { UI_DICT } from "../app/lib/ui-i18n-dict.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the tape's rows come first, in the open: its year, how worn it is, then the time and the length", () => {
  assert.deepEqual(optionRows("vhs"), ["tapeYear", "tapeWear", "where", "tod", "length", "fear"]);
});

test("the form's year and wear are read, checked, carried on the job and read back the same", () => {
  const o = footageOptsOf("vhs", { year: "1986", look: "chewed", seconds: 10 } as never);
  assert.deepEqual(o.tape, { year: 1986, wear: "chewed" });
  assert.deepEqual(footageOptsOf("vhs", { year: "2026", look: "digital" } as never).tape, { year: 1991, wear: "worn" }, "nothing out of the list");
  const pay = footageOptsPayload("vhs", o, {});
  assert.equal(pay.takeTapeYear, 1986); assert.equal(pay.takeCamLook, "chewed");
  assert.deepEqual(footageOptsOf("vhs", { year: pay.takeTapeYear, look: pay.takeCamLook } as never).tape, o.tape, "the job reads it back the same");
  assert.equal(footageOptsOf("camcorder", { year: "1986" } as never).tape, undefined, "only the tape has a year");
  const job = src("../app/lib/job-queue.server.ts");
  assert.ok(job.includes('tapeYear: typeof payload.takeTapeYear === "number" ? payload.takeTapeYear : undefined,'));
  const srv = src("../app/lib/footage-film.server.ts");
  assert.ok(srv.includes("look: opts.camLook, year: opts.tapeYear,") && srv.includes("...(fOpts.tape ? { tape: fOpts.tape } : {})"));
  assert.ok(src("../app/lib/take.server.ts").includes(': camera === "vhs" ? { stamp: camStamp(night), seconds } : {};'), "the tape prints the take's day and rolls at its beat");
});

test("the writer is told the tape's year: a home video of its time, nothing modern in it", () => {
  const l = vhsEraLine(1991);
  assert.ok(l.startsWith("THE TAPE WAS RECORDED IN 1991") && l.includes("NOTHING MODERN: no mobile phone, no flat screen"));
  assert.ok(src("../app/lib/footage-film.ts").includes('if (camera === "vhs" && o.tape) out.push(vhsEraLine(o.tape.year));'));
});

test("the page: the rows' chips, the hidden fields, the stage's letters in the tape's year; five languages for the new words", () => {
  const page = src("../app/routes/web.found-footage.tsx");
  assert.ok(page.includes('{pick.camera === "vhs" && <><input type="hidden" name="year" value={tapeYear} /><input type="hidden" name="look" value={tapeWear} /></>}'));
  assert.ok(page.includes('label={t("Tape year")}') && page.includes('label={t("Tape")}'));
  const st = src("../app/components/film/FootageStage.tsx");
  assert.ok(st.includes("OCT 14 {opts.tapeYear || 1991}") && st.includes('<b className="tr fs-vcr">SP</b>') && st.includes("fs-headsw"));
  for (const k of ["Tape year", "Tape", "Worn", "Chewed"]) for (const l of ["es", "fr", "de", "zh", "ur"] as const) assert.ok(UI_DICT[l]?.[k], `${k} in ${l}`);
  // the card's own clip, made again in the new look from the free bare clip, under a new address past the cache
  assert.ok(src("../app/lib/more-shelf.ts").includes("still: `${L}ff-cam-vhs.jpg?v=3`, clip: `${L}ff-cam-vhs.mp4?v=3`"));
});
