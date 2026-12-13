/* THE DOORBELL BY DAY, AT ITS LENGTH, AS REVIEWED (2026-12-13 — live, f8d137e7: "The Neighbour at the Door · FRONT
 * DOOR", rolled from the doorbell lander with Day and 10 s picked, the stage clock at 14:10). It came back 15.07 s long,
 * full night (a black lawn, the street lamp lit), its clock at 01:36, and a title the member never saw — the page had
 * shown "Smiling at the Doorbell".
 *
 * Why: the film fell back to ONE TAKE, and that fallback called the house maker with none of what the member chose —
 * no time of day, no length (the house maker's own fifteen), not the reviewed outline (its writer wrote a new scare
 * and a new title from the idea's first words) — and the house maker printed its own night on the clock. On top, the
 * porch's own words were night-only ("every moment is at night", "a dark front lawn", "out of the dark"), and nothing
 * measured the finished file.
 *
 * Held here, at the job's level: a doorbell (and a house) asked for by day prints a day clock and is told the day
 * everywhere; a fallen-back take keeps the reviewed title, the time of day and the length; a one take is never kept
 * longer than 12 s — the finished file is measured and cut (a real ffmpeg run). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { cleanFootageOutline, fallbackKeeps, footageDirectionBrief, footageFilmJob, footageOptsOf, footageOutlineBrief, oneTakeClock, type FootageOutline } from "../app/lib/footage-film.ts";
import { HOUSE_TAKE_SECONDS, PORCH, byLight, houseScarePrompt, houseScenePrompt, houseSetPrompt, houseWriterBrief, parseHouseScare, placeByLight } from "../app/lib/house-cam.ts";
import { ONE_TAKE_MOST, TAKE_LENGTHS, houseTakeSeconds } from "../app/lib/footage-options.ts";
import { capFile, fileSeconds } from "../app/lib/take-length.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const IDEA = "TEST: Middle of the afternoon, OMAR's neighbour walks up the path and stands on the mat smiling.";
const reviewed = (tod: string, seconds = 15) => JSON.stringify({ v: 1, title: "Smiling at the Doorbell", camera: "house", aspect: "16:9", kind: "scare", place: "A TEST porch on a quiet street.", thing: "a neat woman in a grey cardigan", filmer: "", noticed: "", tod,
  moments: [{ when: "2:14 PM", line: "TEST: she walks up the path from the street and stands on the mat smiling.", seconds, room: "porch" }] });
// (the words that put a place at night — none may reach a Day doorbell's writers, pictures or take)
const NIGHT_WORDS = /\bat night\b|\bordinary night\b|\bdark front lawn\b|\bout of the dark|\bis black\.|\binfrared\b/i;
const scare = parseHouseScare({ title: "TEST", who: "she", thing: "a neat woman in a grey cardigan with a small fixed smile", set: "", door: "the end of the path, out of the dark", stands: "she walks up the path from the street and stops on the mat", waits: "", acts: "she stands on the mat smiling, her head tilting a little", sound: "" }, "porch")!;

test("a doorbell asked for BY DAY: the job carries Day and its length, at every length chip, reviewed or pressed at once", () => {
  for (const s of [...TAKE_LENGTHS, 15, 60]) {
    for (const out of [reviewed("day", 15), undefined]) {
      const j = footageFilmJob({ scare: "own", own: IDEA, camera: "house", aspect: "16:9", tod: "day", date: "2026-12-13", room: "porch", seconds: String(s), ir: "0", ...(out ? { outline: out } : {}) });
      assert.ok(j.ok, `${s}`);
      if (!j.ok) continue;
      assert.equal(j.payload.takeTod, "day");
      assert.ok((j.payload.takeSeconds as number) <= ONE_TAKE_MOST, `${s}: ${j.payload.takeSeconds}`);
      if (out) {
        const o = cleanFootageOutline(j.payload.takeOutline)!;
        assert.equal(o.title, "Smiling at the Doorbell", "what the member reviewed is what is queued");
        assert.ok(o.moments.every((m) => m.seconds <= ONE_TAKE_MOST && m.room === "porch"));
      }
    }
  }
});

test("…and if the film falls back to ONE take, that take keeps the reviewed title, Day and the length — never the house's fifteen", () => {
  const opts = footageOptsOf("house", { tod: "day", seconds: "10", room: "porch" }, true, "porch");
  const k = fallbackKeeps(opts, cleanFootageOutline(reviewed("day")), true);
  assert.deepEqual(k, { tod: "day", title: "Smiling at the Doorbell", seconds: 10, most: ONE_TAKE_MOST });
  assert.equal(fallbackKeeps({ ...opts, todAsked: false }, null, true).tod, undefined, "an old form that asked no time of day keeps its own night");
  const srv = src("../app/lib/footage-film.server.ts");
  assert.ok(srv.includes("const idea = (outline ? footageIdea(outline) : \"\") || String(opts.idea || \"\").trim();"), "the reviewed outline's words, before the idea's");
  assert.ok(srv.includes("const kept1 = fallbackKeeps(fOpts, outline, FOOTAGE_ONE_TAKE && !night);") && srv.includes("jobId: opts.jobId, ...kept1,"));
  assert.ok(srv.includes("(camera !== \"house\" || porchFilm(cast1)) && cast1.moments.length === 1"), "a porch film of one moment is held to 8–12 like any one take");
  // a doorbell queued straight to the house maker carries them too
  const q = src("../app/lib/job-queue.server.ts");
  assert.ok(q.includes('tod: ck("takeTod"), seconds: typeof payload.takeSeconds === "number" ? payload.takeSeconds : undefined, most: (await import("./footage-options")).ONE_TAKE_MOST,'));
  // and the piece is called what the member reviewed
  const ht = src("../app/lib/house-take.server.ts");
  assert.ok(ht.includes('title: `Found Footage — ${String(opts.title || m.scare.title || "House camera").slice(0, 44)} · ${m.cam}`,'));
});

test("THE CLOCK: by day it prints the day's hour (14:10), at dusk 19:40 — a typed time or a film's card wins; else the house's night as it was", () => {
  const night = { date: "2026-12-13 SUN", start: 1 * 3600 + 36 * 60 + 59 };
  const day = oneTakeClock(night, { date: "2026-12-13", tod: "day" });
  assert.equal(Math.floor(day.start / 60), 14 * 60 + 10, `${day.start}`);
  assert.match(day.date, /^2026-12-13/);
  assert.equal(Math.floor(oneTakeClock(night, { date: "2026-12-13", tod: "evening" }).start / 60), 19 * 60 + 40);
  assert.equal(Math.floor(oneTakeClock(night, { date: "2026-12-13", tod: "day", time: "09:05" }).start / 60), 9 * 60 + 5);
  const card = { date: "2026-12-14 MON", start: 3 * 3600 };
  assert.deepEqual(oneTakeClock(night, { tod: "day", clock: card }), card);
  assert.deepEqual(oneTakeClock(night, {}), night);
  assert.ok(src("../app/lib/house-take.server.ts").includes("cut = { ...cut, clock: oneTakeClock(cut.clock, o) };"));
});

test("THE WORDS: a Day (and a dusk) doorbell is told its light everywhere — the writers, the pictures, the take — never the night", () => {
  for (const tod of ["day", "evening"]) {
    const opts = footageOptsOf("house", { tod, seconds: "10", room: "porch" }, true, "porch");
    const o = cleanFootageOutline(reviewed(tod)) as FootageOutline;
    const told: Array<[string, string]> = [
      ["the porch", placeByLight(PORCH, tod).empty],
      // (the porch's own words in the outline's brief: its place and its camera — the rules every one take shares are not the porch's)
      ["the outline's porch", ((x: string) => (x.split("THE PLACE, said ONCE")[1] || "").split("THE THING, said ONCE")[0] + (x.match(/NOBODY IS FILMING[^\n]*/) || [""])[0])(footageOutlineBrief(IDEA, "house", 1, undefined, null, true, undefined, null, opts))],
      ["the direction's porch", footageDirectionBrief(o).split("THE FILM:")[0]],
      ["the house writer", houseWriterBrief(IDEA, PORCH, undefined, null, tod).split("THE IDEA:")[0] + houseWriterBrief(IDEA, PORCH, undefined, null, tod).split("THE PLACE:")[1]?.split("\n")[0]],
      ["the set", houseSetPrompt(scare, { ir: false, tod }) || ""],
      ["the scene", houseScenePrompt(scare, { ir: false, tod })],
      ["the take", houseScarePrompt(scare, "@Image1", { ir: false, tod })],
    ];
    for (const [n, p] of told) assert.doesNotMatch(p, NIGHT_WORDS, `${tod}: ${n}: ${(p.match(NIGHT_WORDS) || [""])[0]}`);
  }
  const take = houseScarePrompt(scare, "@Image1", { ir: false, tod: "day" });
  assert.ok(take.includes("by day, in the afternoon, in colour: bright daylight over the porch") && take.includes("an ordinary afternoon") && !take.includes("through the windows"));
  assert.ok(take.includes("Sound: a quiet street by day"));
  assert.ok(placeByLight(PORCH, "day").empty.includes("a street lamp far off, unlit"));
  // the night is as it always was, and a room is never rewritten
  assert.equal(placeByLight(PORCH, "night"), PORCH);
  assert.match(houseScarePrompt(scare, "@Image1", { ir: true }), /an ordinary night/);
  assert.equal(byLight("a quiet house at night", undefined), "a quiet house at night");
});

test("THE LENGTH: a one take is never longer than 12 s — asked, rolled or finished (a real 15 s file is cut)", () => {
  for (const s of [undefined, 5, 8, 10, 12, 15, 60]) {
    assert.ok(houseTakeSeconds({ seconds: s, most: ONE_TAKE_MOST }, HOUSE_TAKE_SECONDS) <= ONE_TAKE_MOST, `${s}`);
  }
  assert.equal(houseTakeSeconds({ most: ONE_TAKE_MOST }, HOUSE_TAKE_SECONDS), 12);
  assert.equal(houseTakeSeconds({ seconds: 10, most: ONE_TAKE_MOST }, HOUSE_TAKE_SECONDS), 10);
  assert.equal(houseTakeSeconds({}, HOUSE_TAKE_SECONDS), 15, "a house film's part keeps the walk-in's own length");
  assert.equal(houseTakeSeconds({ seconds: 3 }, HOUSE_TAKE_SECONDS), 5);
  // the finished file: measured and cut (ffmpeg, as the server runs it)
  const dir = mkdtempSync(path.join(tmpdir(), "take-length-"));
  try {
    const made = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=320x240:rate=15", "-f", "lavfi", "-i", "sine=frequency=440", "-t", "15.07", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", path.join(dir, "long.mp4")]);
    if (made.status !== 0) { console.log("# ffmpeg not here — the cut is not run"); return; }
    assert.ok(fileSeconds(path.join(dir, "long.mp4")) > 15);
    const c = capFile(dir, "long.mp4", ONE_TAKE_MOST, "capped.mp4");
    assert.equal(c.name, "capped.mp4");
    assert.ok(c.now <= ONE_TAKE_MOST + 0.15 && c.now >= ONE_TAKE_MOST - 0.2, `${c.now}`);
    assert.equal(capFile(dir, "capped.mp4", ONE_TAKE_MOST, "again.mp4").name, "capped.mp4", "one that fits is kept as it is");
  } finally { rmSync(dir, { recursive: true, force: true }); }
  // every one-take maker measures its finished file
  const ht = src("../app/lib/house-take.server.ts"), srv = src("../app/lib/footage-film.server.ts");
  assert.ok(ht.includes("const outName = o.most ? await turn(() => capLength(finished, o.most as number)) : finished;") && ht.includes("const seconds = houseTakeSeconds(o, HOUSE_TAKE_SECONDS);"));
  assert.ok(srv.includes("if (oneShot) outName = await capLength(outName, ONE_TAKE_MOST);"));
});
