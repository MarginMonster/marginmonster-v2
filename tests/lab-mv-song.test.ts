/* JUST THE SONG — the operator's bench for the Music Video's song (api.lab-mv-song.tsx), and the own-song storyboard.
 * The owner, 2026-12-31: "create a 1 minute song for each genre … one of each with features 1 person two person then
 * three person" — heard without paying for a video. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the song bench is the video's own writer and song stage, operators only, and stops before any picture", () => {
  const route = read("app/routes/api.lab-mv-song.tsx");
  assert.ok(!/export default/.test(route), "a resource route");
  assert.ok(route.includes('if (!isAdminEmail(id.account.email)) return { no: json({ error: "Not found" }, { status: 404 }), id: null } as const;'));
  assert.equal(route.split("const who = await operator(request);").length - 1, 2, "the loader and the action both ask");
  assert.ok(route.includes('previewFilmTreatment({ shopId, template: "musicvideo"') && route.includes("featureNames: castNames"), "the writer is told who sings");
  assert.ok(route.includes("songOnly: true"));
  // whose voice is decided on the server from the cast member's own picture — never an id the page sends
  assert.ok(route.includes("await singVoiceForImg(shopId, m.img)") && route.includes("await singVoiceForImg(shopId, star.img)"));
  assert.ok(!/form\.get\("(?:voiceId|artistVoiceId)"\)/.test(route));
  const pipe = read("app/lib/music-video-pipeline.server.ts");
  const stop = pipe.indexOf("if (opts.songOnly) return JSON.stringify({ songPath, voiceMatched, featuredNames, featuredWhole,");
  assert.ok(stop > 0 && stop < pipe.indexOf("// 3+4) SCENE SEEDS"), "it stops before the scene pictures");
  assert.ok(stop > pipe.indexOf("const mixed = await mixFeaturedVoices("), "…and after the featured verses are on the song");
});

test("a brought song's storyboard plays each scene's own stretch and shows no made-up lyric", () => {
  const ui = read("app/routes/web.film.tsx");
  assert.ok(ui.includes('? <button type="button" className="mm-sc-type mm-sc-hear" onClick={() => hearScene(i)}'));
  assert.ok(ui.includes("const from = i * mvSceneSec;"));
  assert.equal(ui.split('(songSource === "upload" && filmSongUrl ? t("Start over — new scenes") : t("Start over — new song + scenes"))').length - 1, 2);
});

test("a stage note in the lyric field is never sung: the hook is", async () => {
  const { isStageNote, withoutStageNotes } = await import("../app/lib/mv-song.ts");
  // read on the first bench song (2026-12-31, a 1:00 rap)
  assert.equal(isStageNote("No chorus here — dance scene."), true);
  for (const n of ["(instrumental)", "[Dance break]", "Instrumental break", "no lyrics here", "cut scene", "B-roll — no vocals here"]) assert.equal(isStageNote(n), true, n);
  for (const l of ["Came up from nothing, now the city screams my name.", "We dance all night under city lights", "No chorus could hold what I feel for you tonight, so here I am singing anyway", "", "My name in lights, it's finally my turn."]) assert.equal(isStageNote(l), false, l);
  const sheet = ["Started from the bottom, now I own the night.", "Came up from nothing, now the city screams my name.", "No chorus here — dance scene.", "First night headlining, this my own hometown.", "Came up from nothing, now the city screams my name."];
  const out = withoutStageNotes(sheet);
  assert.deepEqual(out.fixed, [2]);
  assert.equal(out.captions[2], "Came up from nothing, now the city screams my name.");
  assert.deepEqual(out.captions.filter((_, i) => i !== 2), sheet.filter((_, i) => i !== 2));
  // nothing repeats: the note is dropped, not sung
  assert.deepEqual(withoutStageNotes(["one line", "(instrumental)", "another line"]).captions, ["one line", "", "another line"]);
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.includes("const swept = withoutStageNotes(parsed.scenes.map("));
  assert.ok(eng.includes('a caption is ONLY words to be sung: never a note about the scene'));
});
