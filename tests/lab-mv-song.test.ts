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
  const stop = pipe.indexOf("if (opts.songOnly) return JSON.stringify({ songPath, overBeat, voiceMatched, featuredNames, featuredWhole,");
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

test("only the re-voice, on one song, with the model's own dials — so two settings are heard on the SAME take", () => {
  // the owner, 2026-12-31, of the bench songs: "The voices sound a bit \"too ai\" vibe"
  const route = fs.readFileSync(new URL("../app/routes/api.lab-mv-song.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const at = route.indexOf(`const revoice = path.basename(String(form.get("revoice") || "").split("?")[0]);`);
  assert.ok(at > route.indexOf("const who = await operator(request);"), "behind the operator check, like the rest of the bench");
  assert.ok(route.includes(`if (!takeUrl && (!/^[\\w.-]+\\.mp3$/.test(revoice) || !fs.existsSync(path.join(DIR(), revoice)))) return json({ error: "No such song" }, { status: 400 });`), "a file name in /renders and nothing else — never a path, never an address");
  assert.ok(route.includes("const voice = own?.voiceId ? { voiceId: own.voiceId } : await singVoiceForImg(shopId, star.img);") && route.includes(`where: { id: cloneId, shopId, status: "ready" }`), "the voice is found here from the cast member's name, never sent by the page");
  assert.ok(route.includes(`pitchChange: octave === "down" ? "female-to-male" : octave === "up" ? "male-to-female" : "no-change", tune }`));
  const voice = fs.readFileSync(new URL("../app/lib/singing-voice.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(voice.includes("    ...coverTuneInput(opts.tune),\n    ...(opts.speech ? { reverb_wetness: 0, reverb_dryness: 1 } : {}),"), "a spoken line's dry setting still wins");
  // (coverTuneInput is pure: nothing given = nothing sent, so every other caller runs as it always did)
  const fn = voice.slice(voice.indexOf("export function coverTuneInput"), voice.indexOf("export async function coverSongInVoice"));
  assert.ok(fn.includes("if (!t) return {};"));
  for (const k of ["index_rate: index", "protect", "rms_mix_rate: rms", "reverb_wetness: wet", `output_format: "wav"`]) assert.ok(fn.includes(k), k);
  assert.ok(fn.includes("num(t.indexRate, 0, 1), protect = num(t.protect, 0, 0.5), rms = num(t.rmsMix, 0, 1), wet = num(t.reverbWet, 0, 1)"), "held to the model's ranges");
});
