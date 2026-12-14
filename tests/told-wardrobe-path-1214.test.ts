import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { entryWorn, storyWardrobe } from "../app/lib/story-wardrobe.ts";
import { TOLD_WARDROBE } from "../app/lib/natural-lines.ts";

/* 2026-12-14 — TEST: the owner's test avatar Daniel as the night porter. Live on 0a3d035b he was still in his own flannel. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the role-costume rule reaches a STORY written in narrated mode — not only a storyteller template", () => {
  const fe = src("../app/lib/film-engine.server.ts");
  const branch = fe.slice(fe.indexOf("    : narrated\n    ? `\\nWrite it as a NARRATED STORY:"), fe.indexOf("    : tmpl.dialogue\n"));
  assert.ok(branch.length > 2000, "the narrated branch is found");
  assert.ok(branch.includes("`${TOLD_WARDROBE}\\n` +"), "told in the branch a Horror / Drama / Comedy story is written in");
  assert.ok(TOLD_WARDROBE.includes("When the idea gives a person a JOB or ROLE that has its own working clothes"));
});

test("the outfit the writer returns is the one drawn in every scene", () => {
  const entry = entryWorn("Daniel, a man in his forties with a short dark beard, wearing a navy long-sleeved porter coverall, an ID badge on a lanyard and black work boots");
  assert.equal(entry, "a navy long-sleeved porter coverall, an ID badge on a lanyard and black work boots");
  const w = storyWardrobe({ name: "Daniel", entry, scenes: [{ words: "WIDE: Daniel pushes the trolley down the ward.", in: true }, { words: "CLOSE: Daniel in his uniform at the desk.", in: true }] });
  assert.deepEqual(w.map((x) => x && x.worn), [entry, entry]);
  assert.equal(storyWardrobe({ name: "Daniel", entry: "", scenes: [{ words: "WIDE: Daniel at the desk.", in: true }] })[0]!.from, "portrait", "no outfit returned → the portrait's own clothes (what live showed)");
});

test("the piece's record says what each person was dressed as (?timing=<id>)", () => {
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("const wornIn = storyWardrobes({ treatment: o.treatment, picked, tmpl, idea });"), "the pictures and the record share one function");
  assert.ok(n.includes("const w = wardrobeTrace({ treatment, cast: opts.cast, template: tmpl.key, idea: opts.topic }); if (w.length) timing.wardrobe = w;"));
  assert.ok(src("../app/lib/narrated-core.ts").includes("wardrobe?: Array<{ name: string; wrote: string; scenes: Array<{ worn: string; from: string } | null> }>;"));
});
