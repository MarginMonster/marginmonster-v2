import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { MV_BACKUP_RATE, MV_ENGINES, MV_EXTRA, mvEngineOf, mvEngineRate, mvRefundOwed, type MvEngineKey } from "../app/lib/mv-engine.ts";
import { FILM_ENGINE_COSTS } from "../app/lib/film-engine-costs.ts";
import { FILM_ENGINE_OPTIONS } from "../app/lib/film-engine-choice.ts";
import { falVideoBody } from "../app/lib/fal-video-body.ts";
import { castStillPrompt, realShot, soloEditPrompt, soloStillPrompt } from "../app/lib/mv-cast.ts";
import { filmQuote } from "../app/lib/film-length.ts";
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const keys = Object.keys(MV_ENGINES) as MvEngineKey[];
const route = read("app/routes/web.film.tsx"), pipe = read("app/lib/music-video-pipeline.server.ts"), queue = read("app/lib/job-queue.server.ts");

test("the Music room offers the very engines the other movies do, at a price that keeps our share", () => {
  assert.deepEqual([...keys].sort(), FILM_ENGINE_OPTIONS.map((o) => o.key).sort());
  for (const k of keys) {
    const cost = FILM_ENGINE_COSTS[k].list + MV_EXTRA;
    assert.ok(mvEngineRate(k) * TOKEN_VALUE_ANNUAL * (1 - PROFIT_SHARE) >= cost - 1e-9, `${k} keeps its share`);
  }
  assert.deepEqual(keys.map(mvEngineRate), [9.5, 13.5, 11.5, 14.5, 24, 51.5]);
  assert.equal(mvEngineOf("veo"), ""); assert.equal(mvEngineOf("constructor"), ""); assert.equal(mvEngineOf(null), "");
});

test("the page and the action charge by the engine picked; with none, as before", () => {
  assert.deepEqual(filmQuote({ way: "acted", scenes: 6, mvSeconds: 30, mvEngine: "wan30720" }), { tokens: 285, seconds: 30, rung: "acted", rate: 9.5, engine: "wan30720" });
  assert.equal(filmQuote({ way: "acted", scenes: 6, mvSeconds: 30 }).tokens, 300);
  assert.equal(filmQuote({ way: "acted", scenes: 6, mvSeconds: 30, mvEngine: "nope" }).tokens, 300);
  assert.ok(route.includes("...(tmpl.lipSyncSinger && engineJob ? { mvEngine: engineJob.filmEngine } : {}),"));
  assert.ok(route.includes("...(tmpl?.lipSyncSinger && d.engineChoice ? { mvEngine: filmEngine } : {}),"));
});

test("each engine is asked for the size that was paid for, silent, in the words as written", () => {
  for (const k of keys) {
    const e = MV_ENGINES[k], b = falVideoBody(e.model, { startImage: "https://x/s.jpg", prompt: "P", durationSec: 5, generateAudio: false, resolution: e.resolution }) as Record<string, unknown>;
    assert.equal(b.resolution, e.resolution, k); assert.equal(Number(b.duration), 5, k); assert.equal(b.prompt, "P");
    assert.equal(b.start_image_url ?? b.image_url, "https://x/s.jpg");
    assert.ok(b.audio !== true && b.generate_audio !== true);
  }
  assert.equal((falVideoBody("alibaba/wan-3.0/image-to-video", { startImage: "s", prompt: "p" }) as { enable_prompt_expansion: boolean }).enable_prompt_expansion, false);
  assert.equal((falVideoBody("bytedance/seedance-2.5/image-to-video", { startImage: "s", prompt: "p" }) as { resolution: string }).resolution, "720p", "every other caller: as it was");
});

test("the pick reaches the filming; a scene it did not make is made on the old engine, and the difference goes back", () => {
  assert.ok(queue.includes(`engine: typeof payload.filmEngine === "string" ? payload.filmEngine : undefined,`));
  assert.ok(pipe.includes("for (const i2vModel of [...(picked ? [picked.model, picked.model] : []), I2V_MODEL, I2V_FALLBACK, I2V_MODEL, I2V_FALLBACK])"));
  assert.ok(pipe.includes("{ mvEngine: mvEng, backupSeconds: backup.size * D }"));
  assert.equal(mvRefundOwed({ engine: "seedance25720", backupSeconds: 10, charged: 720 }), (24 - MV_BACKUP_RATE) * 10);
  assert.equal(mvRefundOwed({ engine: "seedance25", backupSeconds: 999, charged: 100 }), 100, "never more than was charged");
  for (const n of [0, undefined, -5, "x"]) assert.equal(mvRefundOwed({ engine: "wan30", backupSeconds: n, charged: 400 }), 0);
  assert.equal(mvRefundOwed({ engine: undefined, backupSeconds: 30, charged: 300 }), 0, "a video from before the choice");
});

test("the type first, then its room: one song step, and the other movies' own pieces", () => {
  assert.ok(route.includes(`{!entered && hubs && (room ? (house && mvTypes && mvAsk ? (`));
  for (const n of ["Cinematic Director", `name: "Studio"`, "Lyric Video"]) assert.ok(route.includes(n), n);
  for (const m of route.matchAll(/(?:clip|poster): "(\/(?:landing|music-page)\/[^"?]+)/g)) assert.ok(existsSync(new URL(`../public${m[1]}`, import.meta.url)), m[1]);
  const song = route.slice(route.indexOf("  const roomSong = "), route.indexOf("  const mvTypes"));
  for (const n of ["{mvSourceNode}", "<SoundStrip", "{mvDeckNode}", "deck: mvDeckNode", "{mvLangsNode}", "{mvVerseNode}"]) assert.ok(song.includes(n), n);
  const room = route.slice(route.indexOf("  const roomMusic = "), route.indexOf("hv-mv-props"));
  assert.ok(!room.includes("mvSourceNode") && room.includes("<AutoPic />") && room.includes(`t("Describe a setting")`), "the song is not asked twice; Where is the films' own strip");
  assert.ok(route.includes("langs={SONG_LANG_NAMES}"));
});

test("EVERY PICTURE LOOKS REAL: plain light, nothing branded, and a neon arcade still is one when it is asked for", () => {
  const eng = read("app/lib/film-engine.server.ts");
  for (const p of [soloEditPrompt, soloStillPrompt]) assert.match(p({ genre: "Pop", role: "perform", frame: "a medium shot", visual: "A corner store at midnight", micOk: false }), /no colored neon glow.*no words, patches, brand names or logos on anything/);
  assert.match(castStillPrompt({ genre: "Pop", role: "perform", frame: "a medium shot", visual: "A corner store", costars: 1, micOk: false }), /no colored neon glow/);
  assert.doesNotMatch(realShot("a neon arcade at night"), /no colored neon/);
  assert.ok(eng.includes("${MV_PLACE_RULE}") && !/look: "a PREMIUM/.test(eng));
});

test("THE PICK IS SENT: a music video's own form carries its engine, the kept video keeps it, and the bill names it (found before the first paid test: it set the price and never left the page)", () => {
  // (the music builder posts its OWN form — the one with its song and its pace; the line first went into the stories' form, and did nothing)
  const pace = route.indexOf(`name="filmPace" value={mvPace}`), form = route.slice(route.lastIndexOf("<Form method", pace), route.indexOf("</Form>", pace));
  assert.ok(form.includes(`name="filmSongId"`) && form.includes(`{tmpl?.lipSyncSinger && d.engineChoice && <input type="hidden" name="filmEngine" value={filmEngine} />}`));
  assert.ok(route.includes("packDraft({ engine: filmEngine,") && route.includes("if (filmEngineOf(k.engine)) pickEngine("));
  assert.ok(route.includes(`{ label: t("Engine"), value: t(filmEngineOption(filmEngine)!.name) }`));
});
