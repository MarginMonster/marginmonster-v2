import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STORY_TOGGLE_PICKS, storyEngineFor, storyToggleEngines } from "../app/lib/film-engine-costs.ts";
import { filmQuote } from "../app/lib/film-length.ts";

/* 2026-12-14 — the toggle on a told story's Length step: "Kling 4" (default) | "Seedance 2.5 · premium" (720p only). */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("two chips, Kling 4 then Seedance 2.5 at 720p — only where STORY_ENGINE_TOGGLE offers them, and never under STORY_ENGINE=today", () => {
  // (2026-12-15, the owner: "Seedance needs to be the 1080 option… Needs the Kling 4 720 and Seedance 2.5 720 also": four)
  assert.deepEqual(STORY_TOGGLE_PICKS, ["kling4@1080p", "kling4@720p", "seedance25@1080p", "seedance25@720p"]);
  assert.deepEqual(storyToggleEngines({}, true).map((e) => e.id), ["story:kling4@1080p", "story:kling4@720p", "story:seedance25@1080p", "story:seedance25@720p"]);
  assert.equal(storyToggleEngines({}, false).length, 4, "unset: every member (2026-12-21)");
  assert.deepEqual(storyToggleEngines({ STORY_ENGINE_TOGGLE: "admin" }, false), [], "admin: operators only");
  assert.equal(storyToggleEngines({ STORY_ENGINE_TOGGLE: "on" }, false).length, 4, "on: every member");
  assert.deepEqual(storyToggleEngines({ STORY_ENGINE_TOGGLE: "off" }, true), [], "off: nobody");
  assert.deepEqual(storyToggleEngines({ STORY_ENGINE: "today" }, true), [], "the way back: no toggle");
  // the action takes a chip's pick exactly where the chips are shown
  assert.equal(storyEngineFor({ picked: "story:seedance25@720p", admin: false, env: { STORY_ENGINE_TOGGLE: "on" } })?.id, "story:seedance25@720p");
  assert.equal(storyEngineFor({ picked: "story:seedance25@720p", admin: false, env: { STORY_ENGINE_TOGGLE: "admin" } })?.id, "story:kling4@1080p", "not offered: the default");
});

test("each chip shows this story's own price on its engine — the same quote the charge uses", () => {
  const k = filmQuote({ way: "narrated", scenes: 3, engine: "story:kling4@1080p" });
  const s = filmQuote({ way: "narrated", scenes: 3, engine: "story:seedance25@720p" });
  assert.deepEqual([k.seconds, k.tokens, s.tokens], [29, 335, 615]);
  assert.equal(filmQuote({ way: "narrated", scenes: 6, engine: "story:kling4@1080p" }).tokens, 660);
  assert.equal(filmQuote({ way: "narrated", scenes: 6, engine: "story:seedance25@720p" }).tokens, 1205);
  const f = src("../app/routes/web.film.tsx");
  assert.ok(f.includes('const engTokens = (id: string) => filmQuoteAsIs({ way: "narrated", still: false, scenes: lenPending ?? scenes, per: lenPer, engine: id }).tokens;'));
  assert.ok(f.includes("<StoryEnginePick value={storyEngine} onPick={setStoryEngine} chips={d.storyEngineChips} tokens={engTokens} t={t} />"));
  assert.ok(f.includes('{!(d.storyEngineChips.length > 1) && narrated && d.storyMotion && d.storyEngines.length > 0 && pictures !== "still" && ('), "the operators' list steps aside where the chips show");
  assert.ok(f.includes("storyEngineChips: storyToggleEngines(process.env, isAdminEmail(account.email)).map("));
  // 44 px to the finger; five languages for the new words
  assert.match(f, /\.mm-eng-chip\{[^}]*min-height:44px/);
  const dict = src("../app/lib/ui-i18n-dict.ts");
  for (const k of ["The motion", "Recommended · 1080p", "Seedance 2.5 · premium"]) assert.equal(dict.split(`"${k}":`).length - 1, 5, k);
});

test("the chips wear each engine's maker's mark (2026-12-15, the owner: \"add the Kling and Seedance logos… Make it premium\")", () => {
  const f = src("../app/routes/web.film.tsx");
  assert.ok(f.includes('<img src={kling ? "/ai-logos/kuaishou.svg" : "/ai-logos/bytedance.svg"} alt="" width={18} height={18} />'));
  // (the owner, 2026-12-15: "remove the premium tabs… This is a simple option — not an upgrade"): Budget | Full HD columns, no tag
  assert.ok(!f.includes('className="mm-eng-tag">{t("Premium")}'));
  assert.ok(f.includes('<span className="mm-eng-colh">{t("Budget engines")}</span>'));
  // the marks are shapes only — nothing that runs or loads
  for (const m of ["kuaishou", "bytedance"]) {
    const svg = src(`../public/ai-logos/${m}.svg`);
    assert.ok(svg.startsWith("<svg") && !/<script|href=|<image|@import|<style|<foreignObject|on[a-z]+=/i.test(svg), m);
  }
  const dict = src("../app/lib/ui-i18n-dict.ts");
  assert.equal(dict.split('"Premium":').length - 1, 5, "Premium, five languages");
});
