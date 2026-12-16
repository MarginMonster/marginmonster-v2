import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { abedIn, entryWorn, lookWithoutWear } from "../app/lib/story-wardrobe.ts";
import { takeToldMatch } from "../app/lib/told-truth.ts";
import { farSignatureNote } from "../app/lib/story-picture.ts";
import { castSignature } from "../app/lib/figure-pose.ts";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

/* 2026-12-14 — the coordinator's second live "Bed Fourteen" (TEST: the owner's test avatar Daniel + The Keeper, Hospital). */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("(1) the writer's own outfit is the LAST 'wearing'; a told writer is handed the look without its clothes", () => {
  assert.equal(entryWorn("Daniel, a bearded man in his thirties wearing a plaid flannel shirt and a trucker cap, wearing a navy porter coverall and black work boots"), "a navy porter coverall and black work boots");
  assert.equal(entryWorn("Mei, thirties, wearing a white button-down shirt and grey trousers."), "a white button-down shirt and grey trousers");
  assert.equal(entryWorn("Omar, a calm man with short dark hair"), "");
  assert.equal(lookWithoutWear("a bearded man in his thirties with a full dark beard, wearing a plaid flannel shirt and a trucker cap"), "a bearded man in his thirties with a full dark beard");
  assert.ok(src("../app/lib/film-engine.server.ts").includes(": narrated ? lookWithoutWear(desc) || desc : desc);"));
});

test("(2) the one kneeling by the bed is not the one asleep in it — a double is somebody else", () => {
  const s3 = "Daniel kneels at the fourth bed and lifts the blanket. Beneath it his own face stares back, sleeping in the warm sheets.";
  assert.equal(abedIn(s3, true, "Daniel", ["The Keeper"]), false);
  assert.equal(abedIn("Daniel finds himself lying in bed fourteen, under the sheets.", true, "Daniel"), false, "himself: the double");
  assert.equal(abedIn("Daniel stands over the bed and pulls back the sheets.", true, "Daniel"), false);
  assert.equal(abedIn("Daniel lies in bed fourteen under the thin blanket, awake.", true, "Daniel"), true, "still in bed when he is");
  assert.equal(abedIn("Exhausted, Daniel climbs into the empty bed and falls asleep under the sheets.", true, "Daniel"), true);
});

test("(3) a rewritten VISUAL keeps the place the scene was set at", () => {
  const scenes = [{ visual: "At the closed wing: WIDE: Daniel small at the far end of the ward.", caption: "Daniel presses his palm into the pillow; it is warm." }];
  const got = takeToldMatch(scenes, [{ fits: false, visual: "A DETAIL: Daniel's palm pressed into the warm pillow and the creased sheet." }], ["Daniel"]);
  assert.equal(got[0], "At the closed wing: A DETAIL: Daniel's palm pressed into the warm pillow and the creased sheet.");
  const kept = takeToldMatch(scenes, [{ fits: false, visual: "At the closed wing: A DETAIL: Daniel's palm on the warm pillow, the sheet creased." }], ["Daniel"]);
  assert.equal(kept[0], "At the closed wing: A DETAIL: Daniel's palm on the warm pillow, the sheet creased.");
});

test("(4) a cast creature keeps its signature however small and far", () => {
  const keeper = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === "keeper")!;
  const note = farSignatureNote("The Keeper", castSignature(keeper.continuity));
  assert.ok(note.startsWith("However small, far off or deep in shadow The Keeper is drawn"));
  assert.ok(note.includes("a dull cracked bone skull face with dark hollow eye sockets and no glow") && note.includes("never a plain hooded, cloaked or shadowy shape"));
  assert.equal(farSignatureNote("Santa", ""), "");
  assert.ok(src("../app/lib/narrated-story.server.ts").includes("farSignatureNote(c.name, castSignature(st.continuity))"));
});
