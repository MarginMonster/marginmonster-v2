/* MUSIC VIDEO TEMPLATES (app/lib/mv-set.ts) — the owner, 2026-12-31, with a screenshot of a singer filmed on a phone in
 * a recording booth: "Studio template for Easymode music video". */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the studio session: one room, the mouth in view, a phone's plain look", async () => {
  const m = await import("../app/lib/mv-set.ts");
  assert.deepEqual(m.MV_SETS.map((s) => s.key), ["studio"]);
  assert.equal(m.mvSetOf("studio"), "studio");
  assert.equal(m.mvSetOf("stage"), "");
  assert.equal(m.mvSetOf(undefined), "");
  const v = m.studioVisualRule();
  assert.ok(v.startsWith("• VISUAL — ") && v.endsWith("\n"));
  assert.match(v, /EVERY scene is inside the SAME recording studio/);
  assert.match(v, /a different ANGLE or moment of the same session/);
  // the lip-sync moves the mouth: the pop filter never covers it, nobody is in full profile
  assert.match(v, /THE MOUTH IS ALWAYS IN VIEW/);
  assert.match(v, /never in full profile/);
  assert.match(v, /Begin every VISUAL with "In the recording studio"/);
  assert.match(v, /NO on-screen text, logos or real named people/);
  assert.match(m.studioMicRule(false), /ONE big microphone/);
  assert.ok(!m.studioMicRule(false).includes("featured singer"));
  assert.match(m.studioMicRule(true), /a featured singer steps up to that same microphone/);
  assert.match(m.STUDIO_COSTARS, /never dancing/);
  assert.match(m.STUDIO_LOOK, /filmed on a friend's phone/);
});

test("a video is a studio session when its own scenes say so — nothing is carried beside the script", async () => {
  const m = await import("../app/lib/mv-set.ts");
  const studio = ["In the recording studio, COLE at the big microphone, headphones on", "In the recording studio's control room, COLE at the desk hearing it back", "In the recording studio, close on COLE beside the pop filter"];
  assert.equal(m.isStudioSession(studio), true);
  assert.equal(m.isStudioSession([...studio, "A rooftop at night"]), true, "one scene the maker rewrote does not change the whole look");
  assert.equal(m.isStudioSession(["A rooftop at night", "A neon street", "In the vocal booth, at the mic"]), false, "one booth scene in an ordinary video is not a studio session");
  assert.equal(m.isStudioSession([]), false);
  assert.equal(m.isStudioSession([null, "", undefined]), false);
  const pipe = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(pipe.includes("const g = isStudioSession(p.scenes.map((s) => s.visual)) ? { ...g0, look: STUDIO_LOOK } : g0;"));
});

test("the template reaches the writer, and only changes what it is told about the pictures", () => {
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.includes(`(mvSetOf(opts.mvSet) === "studio" ? studioVisualRule() : \`• VISUAL — what we SEE in that scene, in at most 40 words: a vivid \${genreLabel} setting`));
  assert.ok(eng.includes(`(mvSetOf(opts.mvSet) === "studio" ? studioMicRule(featured.length > 0) + (hasCoStars ? STUDIO_COSTARS : "") : \`MICROPHONES — most music videos have none`));
  const page = read("app/routes/web.film.tsx");
  assert.ok(page.includes(`mvSet: String(form.get("filmMvSet") || "").slice(0, 20) } : {})`), "the action hands it to the writer for a sung video only");
  assert.equal(page.split("...(tmpl?.lipSyncSinger && mvSet ? { filmMvSet: mvSet } : {}),").length - 1, 2);
  assert.ok(page.includes(`if (g.kind === "set") { setMvSet(mvSetOf(g.set)); setTreatment(null); return; }`), "the card switches it on; a script in hand is for another video");
  assert.ok(page.includes(`<button type="button" className={\`hv-spot\${mvSet ? "" : " on"}\`} aria-pressed={!mvSet} onClick={() => { setMvSet(""); setTreatment(null); }}>{t("A new place every scene")}</button>`), "it can be switched off again, in the room");
});

test("the Music house's first template card is the studio session — a card with its picture on disk, never dealt as an idea", async () => {
  const h = await import("../app/lib/film-houses.ts");
  const items = h.GENRE_HOUSES.music.special!.items;
  assert.equal(items[0].key, "studio");
  assert.deepEqual(items[0].go, { kind: "set", set: "studio" });
  assert.ok(fs.statSync(new URL(`../public${items[0].still}`, import.meta.url)).size > 20_000);
  assert.equal(items.length, 4);
  const dk = read("app/lib/dont-know.ts");
  assert.ok(dk.includes(`sp.items.filter((i) => i.go.kind !== "teller" && i.go.kind !== "set")`));
  const house = read("app/components/film/HorrorHouse.tsx");
  assert.equal(house.split(`if (item.go.kind === "set")`).length - 1, 3, "every door that hands a card on walks back to the builder for a template");
});
