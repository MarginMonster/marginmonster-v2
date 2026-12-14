import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanPov, povLines, POV_EMPTY, POV_NOBODY_THING, POV_REAL } from "../app/lib/horror-pov.ts";
import { footageNobody, FOOTAGE_SURPRISE } from "../app/lib/footage-cast.ts";
import { footageOutlineBrief } from "../app/lib/footage-film.ts";

/* 2026-12-14 — TEST. The owner: "the cast selection needs optional (could potentially just be ominous walking through eerie setting)". */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("POV with nobody picked is NOBODY; Surprise me, the jumpscare and every other camera cast as before", () => {
  assert.equal(footageNobody("pov", "", false), true);
  assert.equal(footageNobody("pov", null, false), true);
  assert.equal(footageNobody("pov", FOOTAGE_SURPRISE, false), false, "Surprise me, asked for");
  assert.equal(footageNobody("pov", "keeper", false), false);
  assert.equal(footageNobody("pov", "", true), false, "the jump's rush needs somebody: cast at random");
  for (const cam of ["phone", "house", "doorbell", "vhs", "camcorder"]) assert.equal(footageNobody(cam, "", false), false, cam);
});

test("an empty walk's writer is told nobody is there and the place is the scare — never the person rules", () => {
  const p = cleanPov({ place: "hospital", scary: 3, nobody: true })!;
  assert.deepEqual(p, { place: "hospital", scary: 3, nobody: true });
  assert.deepEqual(cleanPov({ place: "hospital", scary: 3 }), { place: "hospital", scary: 3 }, "a cast POV unchanged");
  const lines = povLines(p);
  assert.ok(lines.includes(POV_EMPTY) && !lines.includes(POV_REAL) && !lines.some((l) => l.startsWith("HOW SCARY")));
  const brief = footageOutlineBrief("A walk down the closed wing after midnight.", "pov", 1, undefined, null, false, p, null);
  assert.ok(brief.includes(POV_NOBODY_THING) && brief.includes("NOBODY IS THERE: this is a walk through an EMPTY place"));
  assert.ok(!brief.includes("THE THING, said ONCE"), "nothing is invented");
  const cast = footageOutlineBrief("A walk down the closed wing after midnight.", "pov", 1, undefined, null, false, { place: "hospital", scary: 3 }, null);
  assert.ok(cast.includes("THE THING, said ONCE") && !cast.includes("NOBODY IS THERE"), "a POV with someone is asked as before");
});

test("the server casts nobody, writes no thing, and the film keeps it", () => {
  const route = src("../app/routes/web.found-footage.tsx");
  assert.ok(route.includes("const surprise = (): string | undefined => (form.get(\"next\") || nobodyPov ? undefined : crypto.randomUUID());"), "no seed, so nobody is cast — the outline, the film and the single take alike");
  assert.ok(route.indexOf("const nobodyPov = footageNobody(") < route.indexOf("const surprise = ()"));
  assert.ok(route.includes("writer.writeFootageOutline({ ...ask, cast, nobody: nobodyPov })"));
  const w = src("../app/lib/footage-film.server.ts");
  assert.ok(w.includes("const cast = pov?.nobody ? null : cleanFootageCast(o.cast);"));
  assert.ok(w.includes('if (outline && pov?.nobody) return { ...shaped(outline), thing: "", pov };'));
  assert.ok(src("../app/lib/footage-film.ts").includes("cleanPov({ place: f.place, scary: f.scary, nobody: outline.pov?.nobody })"), "the film job keeps the empty walk");
});
