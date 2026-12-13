// 2026-12-13, phone "The Hallway Light (4)" (Lullaby, Android/Upright/Night): smile, black eyes and white face held the whole
// take — but her head was only a few degrees over in every frame and her hair clean and brushed where the portrait's is wet
// and stringy. The still was passed "signed" as one lump (its why: "…displays the wide smile and dark eyes but the head t…"),
// and the clip cannot hold what the still does not have. Now each feature is judged on its own, a missing one is named, and
// the one redraw OPENS with it in the body ("the head tipped hard over to one side, about 40 degrees…"). Crook the same.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { castSignature, heldSignature, missingFix, physicalOf, signatureFeatures } from "../app/lib/figure-pose.ts";
import { castLitQuestion, readCastLit, signatureQuestion } from "../app/lib/footage-cast.ts";
import { PREVIEW_STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

const cont = (name: string) => String((PREVIEW_STOCK_CHARACTERS as Array<{ name: string; continuity?: string }>).find((c) => c.name === name)?.continuity);
const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("a signature is its features, one by one — every stock one splits cleanly", () => {
  assert.deepEqual(signatureFeatures(castSignature(cont("Lullaby"))), ["her solid black eyes", "her smile, which is far too wide", "the long wet dark hair", "the tilted head", "the plain long dark-brown dress"]);
  assert.deepEqual(signatureFeatures(castSignature(cont("Crook"))), ["her limbs, which are far too long", "her neck, bent hard to one side", "the long tangled dark hair over her face", "the torn grey nightdress"]);
  assert.deepEqual(signatureFeatures(castSignature(cont("The Lodger"))), ["the old-fashioned dark three-piece suit", "the high stiff collar", "the dark shoes", "he is faintly see-through only at his edges"]);
  for (const c of PREVIEW_STOCK_CHARACTERS as Array<{ name: string; continuity?: string }>) for (const f of signatureFeatures(castSignature(c.continuity))) assert.ok(f.length > 6 && !/^(?:the|her|his)\s*$/i.test(f), `${c.name}: "${f}"`);
  assert.deepEqual(signatureFeatures(""), []);
});

test("each feature is asked on its own; a hinted one is missing; a named missing one unsigns the still", () => {
  const sig = castSignature(cont("Lullaby"));
  const q = signatureQuestion(sig);
  assert.ok(q.includes("(4) the tilted head") && q.includes("(3) the long wet dark hair") && /a head tipped a few degrees/.test(q) && /hair dark but not wet/.test(q));
  assert.ok(castLitQuestion({ signature: sig }).includes('"signed": true or false, "missing": [numbers],'));
  const r = readCastLit('{"pasted": false, "visible": true, "signed": true, "missing": [4, 3], "why": "the wide smile and dark eyes but the head tilt is slight"}')!;
  assert.equal(r.signed, false, "a feature named missing is unsigned, whatever signed says");
  assert.deepEqual(r.missing, [4, 3]);
  assert.deepEqual(readCastLit('{"pasted": false, "signed": true}')!.missing, []);
  assert.equal(readCastLit('{"pasted": false, "signed": true}')!.signed, true);
  assert.deepEqual(readCastLit('{"pasted": false, "missing": ["2", 9, 0, 2.5]}')!.missing, [2]);
});

test("the one redraw opens with what was lost, in the body — tilt, neck, arms, wet hair", () => {
  assert.equal(physicalOf("the tilted head"), "the head tipped hard over to one side, about 40 degrees, the ear nearly touching the shoulder");
  assert.match(physicalOf("her neck, bent hard to one side"), /about 60 degrees, the head lying almost on the shoulder/);
  assert.match(physicalOf("her limbs, which are far too long"), /hands past the knees/);
  assert.match(physicalOf("the long wet dark hair"), /soaking wet.*never dry, clean or brushed/);
  assert.equal(physicalOf("the plain long dark-brown dress"), "the plain long dark-brown dress");
  assert.equal(missingFix(["the tilted head"]), "THE LAST PICTURE LOST WHAT MAKES THEM THEM — FIRST, IN THE BODY, PLAINLY: the head tipped hard over to one side, about 40 degrees, the ear nearly touching the shoulder.");
  assert.equal(missingFix([]), "");
  const t = read("app/lib/take.server.ts");
  assert.ok(t.includes("const lacking = unsigned ? (lackingOf(lit).length ? lackingOf(lit) : features) : [];"));
  assert.ok(t.includes("const lost1 = unsigned ? missingFix(lacking) : \"\";") && t.includes("${lost1 ? `${lost1} ` : \"\"}${said ? `${said} ` : \"\"}"), "before the pose");
  assert.ok(t.includes("...(lacking.length ? { lacking } : {})") && t.includes("if (lk.length) check.lackingKept = lk;"), "on the record, first and kept");
});

test("the take holds the tilt and the wet hair in the body too", () => {
  const h = heldSignature(castSignature(cont("Lullaby")), 10);
  assert.ok(h.includes("the head tipped hard to one side, ear near the shoulder") && h.includes("the long dark hair soaking wet and stringy, never dry or brushed"));
  // (a one take's steps and roll tries are on ?timing too, not only a film moment's)
  assert.ok(read("app/routes/web.archive.tsx").includes("take, dress, castCheck, steps, rollLog, widened, figure, voice,"));
});
