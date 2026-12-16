import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { signatureLine, storyCastPrompt } from "../app/lib/story-picture.ts";
import { castSignature } from "../app/lib/figure-pose.ts";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

/* 2026-12-14 — TEST: The Keeper (roster creature) and the owner's test avatar Daniel. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const code = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
const sig = (id: string) => castSignature([...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === id)!.continuity);

test("(a) the told cast check judges a creature's signature, however small it is drawn", () => {
  const q = storyCastPrompt(2, ["", sig("keeper")]);
  assert.ok(q.includes("A CREATURE IS ONLY ITSELF WITH WHAT MAKES IT IT — character 2 — a dull cracked bone skull face with dark hollow eye sockets and no glow"));
  assert.ok(q.includes("Small, far off or in shadow is NO excuse") && q.includes("means that character is NOT in the picture (false)"));
  assert.ok(!q.includes("character 1 —"), "a person has no signature line");
  assert.equal(signatureLine(["", ""]), "");
  assert.equal(storyCastPrompt(1), storyCastPrompt(1, []), "a story of people is asked as before");
  const srv = src("../app/lib/narrated-story.server.ts");
  assert.ok(srv.includes("anthropicVision(storyCastPrompt(castPics.length, castSigs, castHats), [pic, ...castPics],"));
  assert.ok(srv.includes("const castSigs = cam === \"detail\" ? [] : here.filter((c) => !!abs(c.faceUrl)).map("), "in the order of the portraits");
});

test("(b) Narrated Pictures takes the told path whole: nothing in the writer or the pictures reads the rung", () => {
  assert.ok(/key: "still", name: "Narrated Pictures"[^\n]*rung: "still"/.test(src("../app/lib/film-heroes.ts")), "Narrated Pictures is the told story on its still rung");
  const fe = src("../app/lib/film-engine.server.ts");
  for (const gate of ["if (narrated && storyFormat && process.env.TOLD_LENGTH_FIT !== \"off\") {", "if (narrated && storyFormat && (toldMatchOn(process.env) || nameSaid) && list.length) {", ": narrated ? lookWithoutWear(desc) || desc : desc);", "${TOLD_FOLLOWS}\\n${TOLD_WARDROBE}\\n"]) assert.ok(fe.includes(gate), gate);
  assert.ok(!/\b(?:rung|storyPictures)\b/.test(code(fe)), "the writer never asks which rung");
  const nar = src("../app/lib/narrated-story.server.ts");
  const seeds = nar.slice(nar.indexOf("export async function narratedSceneSeeds("), nar.indexOf("export async function", nar.indexOf("export async function narratedSceneSeeds(") + 10));
  assert.ok(seeds.length > 1000 && !/\b(?:rung|storyPictures|motionOn)\b/.test(code(seeds)), "the pictures never ask which rung");
  for (const fix of ["saidShown(scene.caption)", "farSignatureNote(c.name, castSignature(st.continuity))", "storyCastPrompt(castPics.length, castSigs, castHats)", "wornLine("]) assert.ok(seeds.includes(fix), fix);
});
