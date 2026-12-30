import fs from "node:fs";
/* THE CUT EDITOR's rules (app/lib/cut-edit.ts): a cut made safe, its length, its joins, the clean places to cut, the worker's steps. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fixWantsText, fixWantsSound, editPlanOf, editPlanFallback, editHeard } from "../app/lib/cut-edit.ts";
import { fixWindow, fixTokens, fixWords, fixAsk, fixEngineOf, FIX_ENGINES, altOk, altPath } from "../app/lib/cut-edit.ts";
import { cleanEdl, cutSeconds, isUntouched, piecesFromCuts, cleanSpots, joinOf, cutPlan, canBlend, BLEND_S, CUT_MAX_PIECES, partAudioFilter, partVideoFilter } from "../app/lib/cut-edit.ts";

test("a cut is made safe: clamped to the video, slivers dropped, only known speeds", () => {
  const got = cleanEdl(JSON.stringify([{ a: -1, b: 4 }, { a: 4, b: 4.1 }, { a: 5, b: 99, speed: 2, mute: true }, { a: 6, b: 8, speed: 7 }]), 10);
  assert.deepEqual(got, [{ a: 0, b: 4 }, { a: 5, b: 10, speed: 2, mute: true }, { a: 6, b: 8 }]);
  assert.ok("error" in (cleanEdl("nope", 10) as object));
  assert.ok("error" in (cleanEdl([], 10) as object));
  assert.ok("error" in (cleanEdl([{ a: 1, b: 1.1 }], 10) as object));
  assert.ok("error" in (cleanEdl(Array.from({ length: CUT_MAX_PIECES + 1 }, (_, i) => ({ a: i, b: i + 1 })), 500) as object));
});
test("a blend needs room on both sides, and shortens the cut by its overlap", () => {
  assert.equal(canBlend({ a: 0, b: 3 }, { a: 3, b: 6 }), true);
  assert.equal(canBlend({ a: 0, b: 0.5 }, { a: 3, b: 6 }), false);
  assert.equal(canBlend({ a: 0, b: 3 }, undefined), false);
  assert.equal(cutSeconds([{ a: 0, b: 3, blend: true }, { a: 3, b: 6 }]), 6 - BLEND_S);
  assert.equal(cutSeconds([{ a: 0, b: 4, speed: 2 }, { a: 4, b: 6 }]), 4);
  const kept = cleanEdl([{ a: 0, b: 0.5, blend: true }, { a: 3, b: 6, blend: true }], 10) as Array<{ blend?: boolean }>;
  assert.ok(kept.every((p) => !p.blend), "a blend with no room, or on the last piece, is dropped");
});
test("the video as it was is not a cut worth saving", () => {
  assert.equal(isUntouched([{ a: 0, b: 4 }, { a: 4, b: 10 }], 10), true);
  assert.equal(isUntouched([{ a: 0, b: 4 }, { a: 5, b: 10 }], 10), false);
  assert.equal(isUntouched([{ a: 0, b: 4, mute: true }, { a: 4, b: 10 }], 10), false);
  assert.equal(isUntouched([{ a: 0, b: 9 }], 10), false);
});
test("a video opens as its own cuts, slivers folded in", () => {
  assert.deepEqual(piecesFromCuts([3.5, 3.7, 7, 9.8], 10), [{ a: 0, b: 3.5 }, { a: 3.5, b: 7 }, { a: 7, b: 10 }]);
  assert.deepEqual(piecesFromCuts([], 10), [{ a: 0, b: 10 }]);
});
test("clean places to cut are the middles of the quiet stretches, never the very start or end", () => {
  const lv = [0, 0, 0, 0, 0, .8, .8, .8, 0, 0, 0, 0, 0, 0, .8, .8, 0, .8, 0, 0, 0, 0, 0];
  assert.deepEqual(cleanSpots(lv), [1.1]);
});
test("a join is bumpy when a piece is missing between, or the cut lands in talk; blended when the maker blended it", () => {
  const loud = Array.from({ length: 100 }, () => 0.8), quiet = Array.from({ length: 100 }, () => 0);
  assert.deepEqual(joinOf({ a: 0, b: 3 }, { a: 3, b: 6 }, quiet), { kind: "smooth", why: "" });
  assert.deepEqual(joinOf({ a: 0, b: 3 }, { a: 3, b: 6 }, loud), { kind: "bumpy", why: "talk" });
  assert.deepEqual(joinOf({ a: 0, b: 3 }, { a: 4, b: 7 }, quiet), { kind: "bumpy", why: "jump" });
  assert.deepEqual(joinOf({ a: 0, b: 3, blend: true }, { a: 4, b: 7 }, loud), { kind: "blend", why: "" });
  assert.deepEqual(joinOf({ a: 0, b: 3 }, { a: 3, b: 6 }, []), { kind: "smooth", why: "" });
});
test("the worker's steps: a blend takes its overlap off the pieces on either side, so nothing shows twice", () => {
  const steps = cutPlan([{ a: 0, b: 3, blend: true }, { a: 5, b: 9, speed: 2, mute: true }, { a: 9, b: 10 }]);
  assert.deepEqual(steps, [
    { kind: "part", part: { a: 0, b: 2.7, speed: 1, mute: false } },
    { kind: "blend", tail: { a: 2.7, b: 3, speed: 1, mute: false }, head: { a: 5, b: 5.6, speed: 2, mute: true } },
    { kind: "part", part: { a: 5.6, b: 9, speed: 2, mute: true } },
    { kind: "part", part: { a: 9, b: 10, speed: 1, mute: false } },
  ]);
  assert.equal(partAudioFilter({ a: 0, b: 1, speed: 2, mute: true }), "atempo=2,volume=0,aresample=44100,aformat=channel_layouts=stereo");
  assert.equal(partVideoFilter({ a: 0, b: 1, speed: 0.5, mute: false }, 24), "setpts=PTS/0.5,fps=24,format=yuv420p,setsar=1");
});
test("a remade stretch rides in the cut as one of OUR clips only, read on its own clock", () => {
  assert.equal(altOk("/renders/vid-1-ab.mp4"), true);
  assert.equal(altOk("https://evil.example/renders/x.mp4"), false);
  assert.equal(altPath("https://easymodeapp.com/renders/vid-1-ab.mp4"), "/renders/vid-1-ab.mp4");
  const got = cleanEdl([{ a: 0, b: 4 }, { a: 4, b: 8, alt: "https://easymodeapp.com/renders/vid-9-zz.mp4" }, { a: 8, b: 10, alt: "http://x/y.mp4" }], 10) as Array<{ alt?: string }>;
  assert.deepEqual(got.map((p) => p.alt), [undefined, "/renders/vid-9-zz.mp4", undefined]);
  assert.equal(isUntouched([{ a: 0, b: 10, alt: "/renders/vid-9-zz.mp4" }], 10), false);
  const steps = cutPlan([{ a: 0, b: 4, blend: true }, { a: 4, b: 8, alt: "/renders/vid-9-zz.mp4" }]);
  assert.deepEqual(steps[1], { kind: "blend", tail: { a: 3.7, b: 4, speed: 1, mute: false }, head: { a: 0, b: 0.3, speed: 1, mute: false, src: "/renders/vid-9-zz.mp4" } });
  assert.deepEqual(steps[2], { kind: "part", part: { a: 0.3, b: 4, speed: 1, mute: false, src: "/renders/vid-9-zz.mp4" } });
});
test("an edit that asks for writing is known, one that does not is left alone", () => {
  assert.ok(fixWantsText("Change the book to read hand written saying Lovely, Quiet Weekend"));
  assert.ok(fixWantsText('the sign says "OPEN"'));
  assert.ok(!fixWantsText("he looks at the door before he speaks"));
  assert.ok(!fixWantsText("she doesn't smile, he's holding nothing"));
  // what is HEARD is its own kind of edit: the engine is let off keeping the old sound, and no picture is drawn for it
  assert.ok(fixWantsSound('he says "Get out of my house" instead') && !fixWantsText('he says "Get out of my house" instead'));
  assert.ok(fixWantsSound("He needs to look slightly confused and ask \"What would that mean?\" he is holding nothing"), "his own words, 12-26");
  assert.ok(fixWantsSound("change her line to I never loved you") && fixWantsSound("no music in this scene"));
  assert.ok(!fixWantsSound('the sign says "OPEN"') && !fixWantsSound("he looks at the door before he speaks") && !fixWantsSound("she smiles"));
  const srv = fs.readFileSync("app/lib/video-edit.server.ts", "utf8");
  assert.ok(srv.includes('audio_setting: plan.sound ? "auto" : "origin"') && srv.includes("keep_audio: !plan.sound"), "both engines, from the read plan");
  // THE EDIT READER decides, not a toggle (the owner 12-26); its answer is held to the maker's own quoted lines
  const fb = editPlanFallback('he asks "Does it really say that?" he is holding nothing');
  assert.ok(fb.sound && !fb.big && !fb.read);
  // the maker's words go to the engine untouched: the reader only answers size / sound / writing…
  const ok = editPlanOf('{"size":"small","sound":true,"writing":false,"speaker":"the bearded man","line":"Something else entirely"}', fb);
  assert.ok(ok.read && !ok.big && ok.sound && ok.change === fb.change, "a line they quoted is never touched or added to");
  const lost = editPlanOf('{"size":"big","sound":false,"writing":false,"speaker":"","line":""}', fb);
  assert.ok(lost.big && lost.sound && lost.change === fb.change, "a big change may always re-voice");
  // …and, when speech is asked for with no quote marks, adds the ONE line to speak after their words
  const fb2 = editPlanFallback("he looks amused and asks her about it.");
  const said = editPlanOf('{"size":"small","sound":true,"writing":false,"speaker":"the bearded man","line":"\\"Wait, why the chairs?\\""}', fb2);
  assert.equal(said.change, 'he looks amused and asks her about it. The bearded man says: "Wait, why the chairs?"');
  assert.equal(editPlanOf('{"size":"small","sound":false,"writing":false,"speaker":"","line":""}', editPlanFallback("the door behind him is shut, no book")).change, "the door behind him is shut, no book");
  const ask = fs.readFileSync("app/lib/edit-reader.server.ts", "utf8");
  assert.ok(ask.includes("You do NOT rewrite them") && ask.includes("SEVERAL small things at once are still") && ask.includes("Never include the line that is spoken now") && !ask.includes("instruction —"));
  assert.deepEqual(editPlanOf("no json here", fb), fb);
  // what is said around the scene is handed to the reader, split on the scene's own edges
  const hw = [{ word: "Read", start: 0.2, end: 0.5 }, { word: "it.", start: 0.6, end: 0.9 }, { word: "This", start: 1.1, end: 1.3 }, { word: "one", start: 1.3, end: 1.6 }, { word: "Really?", start: 2.2, end: 2.6 }];
  assert.deepEqual(editHeard(hw, 1, 2), { before: "Read it.", during: "This one", after: "Really?" });
  assert.deepEqual(editPlanOf('{"size":"huge","instruction":"x"}', fb), fb);
  assert.ok(!fs.readFileSync("app/routes/web.cut.$id.tsx", "utf8").includes("ce-size"), "no toggle");
});

test("an added clip keeps its own clock, even trimmed and longer than the film", () => {
  const got = cleanEdl([{ a: 0, b: 5 }, { a: 2, b: 40, alt: "/renders/clip-1.mp4", add: true, name: "Clip", len: 44 }], 20);
  assert.ok(Array.isArray(got));
  const ps = got as Array<{ a: number; b: number; add?: boolean; len?: number }>;
  assert.equal(ps[1].b, 40); assert.equal(ps[1].add, true); assert.equal(ps[1].len, 44);
  const part = cutPlan(got as never)[1] as { kind: string; part: { a: number; b: number; src?: string } };
  assert.deepEqual([part.part.a, part.part.b, part.part.src], [2, 40, "/renders/clip-1.mp4"]);
});

test("describe an edit: a short stretch is sent with what follows it (each engine's own shortest), priced at the film's rate, the words made safe", () => {
  assert.deepEqual(fixWindow(10, 11, 60), { a: 10, b: 12.05, lead: 0 });
  assert.deepEqual(fixWindow(10, 12, 60, "kling"), { a: 10, b: 13.05, lead: 0 });
  assert.deepEqual(fixWindow(10, 18, 60), { a: 10, b: 18, lead: 0 });
  assert.deepEqual(fixWindow(58.5, 60, 60, "kling"), { a: 56.95, b: 60, lead: 1.55 });
  assert.equal(fixTokens(10, 12), 25);
  assert.equal(fixTokens(10, 14), 40);
  assert.equal(fixTokens(10, 20), 100);
  assert.equal(fixEngineOf("kling"), "kling"); assert.equal(fixEngineOf("anything"), "wan");
  assert.ok(FIX_ENGINES.wan.max === 10 && FIX_ENGINES.kling.max === 15);
  assert.equal(fixWords("  make  him @Video2 smile\n"), "make him Video2 smile");
  assert.match(fixAsk("he smiles", "kling"), /^Edit @Video1: he smiles\. Change only that\./);
  assert.match(fixAsk("he smiles"), /^he smiles\. Change only that\./);
  assert.doesNotMatch(fixAsk("he smiles"), /@Video/);
  // a BIG change is its own order: nothing in it says "change only that"
  assert.match(fixAsk("he storms out", "wan", true), /^Remake this scene like this: he storms out\./);
  assert.match(fixAsk("he storms out", "kling", true), /^Remake @Video1 like this: he storms out\./);
  assert.doesNotMatch(fixAsk("he storms out", "wan", true), /Change only that/);

});

// ── CAPTIONS (the owner 12-30: the Creator's Captions, inside the editor) ──
import { cleanEdl as capClean, isUntouched as capUntouched, capsFromHeard, cutSpans, edlParts, capOf, CAP_MAX, BLEND_S as CAP_BLEND } from "../app/lib/cut-edit.ts";
test("a piece keeps its caption: trimmed, one line, never longer than the limit; a caption alone is a change worth saving", () => {
  const out = capClean([{ a: 0, b: 4, cap: "  Hello\n  there  " }, { a: 4, b: 10, cap: "x".repeat(900) }, { a: 10, b: 12, cap: 7 }], 12);
  assert.ok(Array.isArray(out));
  const p = out as Array<{ cap?: string }>;
  assert.equal(p[0].cap, "Hello there"); assert.equal(p[1].cap!.length, CAP_MAX); assert.ok(!("cap" in p[2]));
  assert.equal(capUntouched([{ a: 0, b: 12 }], 12), true);
  assert.equal(capUntouched([{ a: 0, b: 12, cap: "Hi" }], 12), false);
  assert.equal(capOf(null), "");
});
test("a saved cut is its pieces, or its pieces with how the captions are drawn and their language", () => {
  const pieces = [{ a: 0, b: 5, cap: "Hi" }];
  assert.deepEqual(capClean(JSON.stringify(pieces), 5), pieces);
  assert.deepEqual(capClean(JSON.stringify({ pieces, caps: "bold", lang: "es" }), 5), pieces);
  assert.deepEqual({ ...edlParts(JSON.stringify({ pieces, caps: "bold", lang: "es" })), list: 0 }, { list: 0, caps: "bold", lang: "es" });
  // (a style nobody offers, a language that is not a code: the plain ones)
  assert.deepEqual({ ...edlParts({ pieces, caps: "comic sans", lang: "<script>" }), list: 0 }, { list: 0, caps: "subtitles", lang: "en" });
  assert.equal(edlParts(JSON.stringify(pieces)).caps, "subtitles");
  assert.ok(!Array.isArray(capClean("{not json", 5)));
  assert.ok(!Array.isArray(capClean(JSON.stringify({ caps: "bold" }), 5)));
});
test("what is heard is laid over the scenes it is said in; a muted, remade or added piece keeps the maker's own words", () => {
  const heard = [{ word: "Hello", start: 0.2, end: 0.6 }, { word: "there.", start: 0.7, end: 1.1 }, { word: "Why", start: 4.1, end: 4.3 }, { word: "now?", start: 4.4, end: 4.9 }, { word: "Late", start: 9.0, end: 9.4 }];
  const caps = capsFromHeard([{ a: 0, b: 4 }, { a: 4, b: 8, mute: true, cap: "mine" }, { a: 4, b: 8 }, { a: 8, b: 10, alt: "/renders/x.mp4" }, { a: 0, b: 3, add: true, alt: "/renders/y.mp4" }], heard);
  assert.deepEqual(caps, ["Hello there.", "mine", "Why now?", "", ""]);
});
test("each piece's stretch of the finished cut: its length at its speed, less the overlap of a blend", () => {
  const spans = cutSpans([{ a: 0, b: 4, blend: true }, { a: 4, b: 8, speed: 2 }, { a: 8, b: 9 }]);
  assert.deepEqual(spans, [4 - CAP_BLEND, 2, 1]);
});
test("the editor offers captions, speed and sound on every scene, and the save carries the caption style", () => {
  const page = fs.readFileSync(new URL("../app/routes/web.cut.$id.tsx", import.meta.url), "utf8"), eng = fs.readFileSync(new URL("../app/lib/video-edit.server.ts", import.meta.url), "utf8");
  assert.ok(page.includes('id="ce-cap"') && page.includes("CUT_SPEEDS.map") && page.includes("ce-mute"));
  assert.ok(page.includes("anyCap ? { pieces, caps: cutCapStyleOf(capStyle) } : pieces"));
  assert.ok(page.includes('q.get("heard") === "1"'));
  // the burn can never cost the cut
  assert.ok(/if \(pieces\.some\(\(p\) => p\.cap\)\) \{\s*try \{[\s\S]{0,700}captionFilm\(\{ filmPath: outPath, lines: pieces\.map\(\(p\) => p\.cap \|\| ""\), clipDurs: cutSpans\(pieces\)/.test(eng));
});
