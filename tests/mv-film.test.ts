/* A FILM STOCK, NEVER JUST "CINEMATIC" (mv-film.ts) and EVERY CAMERA MOVE IS A FEELING (mv-camera.ts) — the owner's handoff,
 * 2027-01-02. Pinned: the stock is read off the scene's own words (so the storyboard, a redraw and the render agree), the word
 * "cinematic" is gone from what a picture is asked, a shot's move comes from what is sung in it, a singer is never craned over or
 * bent, one dolly zoom a video — and whatever goes wrong, a shot keeps the move it always had. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FILM_ASKED_RULE, STOCKS, filmMotion, filmOn, filmStill, stockOf } from "../app/lib/mv-film.ts";
import { MOVES, MOVE_KEYS, camSaid, movesAsk, movesOn, readMoves, type MoveShot } from "../app/lib/mv-camera.ts";

const pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8");

test("the stock is the scene's own: daylight film by day, tungsten at night, black and white only when asked", () => {
  assert.equal(stockOf("A barbershop on a bright afternoon, the crew on the chairs"), "portra");
  assert.equal(stockOf("A rooftop at night, the city behind them"), "cinestill");
  assert.equal(stockOf("Under the streetlights outside the corner store"), "cinestill");
  assert.equal(stockOf("A porch at dusk, the night coming on"), "portra", "dusk is still daylight film");
  assert.equal(stockOf("Tonight's the night they said, in a kitchen in the morning"), "portra");
  assert.equal(stockOf("A diner counter, in black and white"), "hp5");
  assert.equal(stockOf("A field of sunflowers, shot on Velvia"), "velvia");
  assert.equal(stockOf("A forest path, LomoChrome purple"), "lomo");
  assert.equal(stockOf("In the vocal booth of a recording studio at night"), "", "a studio session is a friend's phone");
  assert.equal(stockOf(""), "portra");
  assert.equal(stockOf(null), "portra");
});

test("a picture is told the stock by name, in few words; its clip is told to keep it", () => {
  for (const k of Object.keys(STOCKS) as Array<keyof typeof STOCKS>) {
    assert.ok(STOCKS[k].still.includes(STOCKS[k].name.split(" Plus")[0]), k);
    assert.ok(STOCKS[k].still.length <= 110, `${k}: it takes its room from the setting`);
    assert.doesNotMatch(`${STOCKS[k].still} ${STOCKS[k].motion}`, /cinematic|neon|smoke|haze|flare|steam/i, k);
  }
  assert.equal(filmStill("A rooftop at night"), `${STOCKS.cinestill.still}.`);
  assert.equal(filmMotion("A kitchen in the morning"), ` ${STOCKS.portra.motion}`);
  assert.equal(filmStill("In the vocal booth, at the mic"), "");
  assert.equal(filmStill("A rooftop at night", { MV_FILM: "off" }), "");
  assert.equal(filmMotion("A rooftop at night", { MV_FILM: " OFF " }), "");
  assert.equal(filmOn({}), true);
});

test("the engine: one place says the stock for the storyboard, a redraw and the render — and nothing is just 'cinematic'", () => {
  assert.ok(pipe.includes("sense: [senseStill(visual), filmStill(visual)].filter(Boolean).join(\" \"),"));
  const list = pipe.slice(pipe.indexOf("const SHOTLIST"), pipe.indexOf("type Shot ="));
  assert.doesNotMatch(list, /cinematic|filmic|premium/i);
  assert.doesNotMatch(pipe.slice(pipe.indexOf("export async function buildMusicVideoSeeds")), /renderCreativeSeed\(`A cinematic/);
  assert.ok(pipe.includes("const film = filmMotion(_s.visual);"));
  assert.equal(pipe.split("true colors.${clearAir(_s.visual)}${who}${film}`").length - 1, 3, "the singing shot with gestures, without, and the cut scene");
  const writer = fs.readFileSync("app/lib/film-engine.server.ts", "utf8");
  assert.ok(writer.includes("said in each VISUAL; ${FILM_ASKED_RULE};"));
  assert.match(FILM_ASKED_RULE, /black and white/);
});

const SHOTS: MoveShot[] = [
  { n: 0, singing: false, lyric: "Keys on the counter, coat on the chair", visual: "A kitchen at night" },
  { n: 1, singing: true, lyric: "I said I would be gone by four", visual: "A kitchen at night" },
  { n: 2, singing: false, lyric: "But I am still right here", visual: "A hallway" },
  { n: 3, singing: true, lyric: "Still right here, still right here", visual: "A kitchen at night" },
];

test("the seven moves, each with its feeling, and the ask reads the whole lyric", () => {
  assert.deepEqual(MOVE_KEYS, ["push", "pull", "crane", "track", "orbit", "handheld", "dolly"]);
  const ask = movesAsk({ genreLabel: "R&B / Soul", shots: SHOTS });
  for (const k of MOVE_KEYS) assert.ok(ask.includes(`• ${k} — ${MOVES[k].feel}`), k);
  assert.match(ask, /A chorus orbits/);
  assert.match(ask, /dolly: once in the whole video at most/);
  assert.match(ask, /SHOT 1 — SINGING — sung: "I said I would be gone by four"/);
  assert.match(ask, /SHOT 2 — CUT — /);
  assert.match(ask, /most shots are false/);
});

test("what is taken of the answer: a singer is never craned over or bent, one dolly zoom, strong only on a cut shot", () => {
  const got = readMoves({ shots: [
    { n: 0, move: "dolly", strong: true }, { n: 1, move: "crane", strong: true }, { n: 2, move: "dolly", strong: false },
    { n: 3, move: "orbit", strong: true }, { n: 9, move: "push", strong: false }, { n: 0, move: "pull", strong: false }, { n: 2, move: "spin", strong: false },
  ] }, SHOTS);
  assert.deepEqual(got[0], { move: "dolly", strong: true });
  assert.deepEqual(got[1], { move: "push", strong: false }, "a singing shot: the crane became a push, and is never strong");
  assert.deepEqual(got[2], { move: "push", strong: false }, "the second dolly zoom became a push");
  assert.deepEqual(got[3], { move: "orbit", strong: false });
  assert.equal(got[9], undefined);
  assert.deepEqual(readMoves("nonsense", SHOTS), {});
  assert.deepEqual(readMoves({ shots: JSON.stringify([{ n: 2, move: "pull", strong: true }]) }, SHOTS), { 2: { move: "pull", strong: true } });
});

test("how the engine is told: soft unless strong, and a close-up of a singing face is left as still as it was", () => {
  assert.equal(camSaid({ move: "orbit", strong: false }, false, "a wide shot"), MOVES.orbit.soft);
  assert.equal(camSaid({ move: "orbit", strong: true }, false, "a wide shot"), MOVES.orbit.strong);
  assert.equal(camSaid({ move: "orbit", strong: true }, true, "a MEDIUM shot of the artist"), MOVES.orbit.soft);
  assert.equal(camSaid({ move: "push", strong: false }, true, "a tight CLOSE-UP of the artist"), "");
  assert.equal(camSaid({ move: "push", strong: false }, true, "a MEDIUM CLOSE-UP of the artist"), MOVES.push.soft);
  assert.equal(camSaid(undefined, false, "a wide shot"), "");
  assert.equal(movesOn({ MV_MOVES: "off" }), false);
  assert.equal(movesOn({}), true);
});

test("the engine: the move is asked for beside the other first steps, kept over a restart, and a failure films the shot as before", () => {
  assert.ok(pipe.includes("if (resume.ckMoves) { try { return JSON.parse(resume.ckMoves) as Record<number, Move>; }"));
  assert.ok(pipe.includes("if (isStudioSession(scenes.map((s) => s.visual))) return {};"), "a studio session is a friend's phone");
  assert.ok(pipe.includes("if (Object.keys(made).length) await ckpt({ ckMoves: JSON.stringify(made) });"));
  assert.ok(pipe.includes("if (!fr.ride) fr.cam = camSaid((await movesReady)[i], shot.role === \"perform\", fr.frame) || fr.cam;"), "nothing chosen = the shot list's move; a ride stays in its seat");
  const server = fs.readFileSync("app/lib/mv-camera.server.ts", "utf8");
  assert.match(server, /if \(!movesOn\(\) \|\| o\.shots\.length < 2\) return \{\};/);
  assert.match(server, /\} catch \(e\) \{ console\.error\(`\[mv-camera\] filmed with the shot list's moves/);
});
