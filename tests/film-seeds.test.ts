/* THE BOARD'S SEEDS — the pure half (app/lib/film-seeds.ts). The owner, 2026-12-02: "Remove the scribble bullshit" … "It
 * needs to use the actual scene seeds" … "You can also manually review the scene seeds and view what the editor is writing
 * live before it generates a video". No picture is drawn here: what a seed is keyed by, when it is stale, what a sheet
 * shows, what a member may draw, and what a film may take from a seed job — each held on scripts. The wiring is pinned in
 * tests/film-seeds-engine.test.ts. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FILM_PRINT_FIELDS, OWN_RENDER, SEED_JOB, SEED_JOBS_A_DAY, SEED_KEYS, SEED_NO_LIMIT, SEED_PLACES_A_DAY, SEED_REDRAWS_A_PLACE, drawnAsPrint, enginePlaceWheres, filmBoardSeedsOn, filmPrintOf,
  placeKeyOf, placeKeys, placeOrder, placePrint, redrawsUsed, seedBuild, seedHash, seedPlacesLeft, seedPlacesUsed, seedPrintsOf, seedRootOf,
  seedsAllowedFor, seedsStateOf, seedsToTake, sheetSeed, speakersIn, staleSeeds, type FilmSeedsState, type SeedScene,
} from "../app/lib/film-seeds.ts";
import { flowOf, movePlace, cycleSpeaker, setLine, addLine, addCloseUp } from "../app/lib/film-flow.ts";
import { applyRewrite } from "../app/lib/film-rewrite.ts";
import { BEATS } from "../app/lib/acted-grammar.ts";

/* ---- a script of the eighth film's shape: a station, a room, back -------------------------------------------------- */
const SCRIPT: SeedScene[] = [
  { where: "The nurses' station, night", visual: "Valentina and Jamal at the nurses' station, the monitors glowing.", caption: "VALENTINA: Did you hear that?" },
  { where: "The nurses' station, night", visual: "Jamal looks down the dark corridor.", caption: "JAMAL: It's the radiator again." },
  { where: "Room nine", visual: "The empty bed in room nine, the sheets thrown back.", caption: "", beat: "insert" },
  { where: "Room nine", visual: "Valentina and Jamal stand by the empty bed.", caption: "VALENTINA: She was right here an hour ago." },
  { where: "Room nine", visual: "Jamal pulls the curtain aside.", caption: "JAMAL: Nobody's here." },
];
const TOPIC = "A night nurse finds bed nine empty";
const keysOf = (s: SeedScene[]) => placeKeys(s, TOPIC);

/** THE ENGINE'S RULE AS IT STOOD (film-dialogue.server.ts before 2026-12-02 — copied here word for word, to hold the move) */
function oldEngineKeys(scenesArr: SeedScene[], topic?: string): string[] {
  const whereAt: string[] = [];
  for (let i = 0; i < scenesArr.length; i++) {
    whereAt[i] = (scenesArr[i].where || "").trim() || (i > 0 ? whereAt[i - 1] : ((scenesArr[0]?.visual || topic || "a cinematic interior")));
  }
  const locKeyAt = (i: number) => whereAt[i].toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60) || "loc";
  return scenesArr.map((_, i) => locKeyAt(i));
}

test("a place's key is the ENGINE's — the same answer as the rule it was moved from, on every kind of script", () => {
  const long = "A very long corridor on the fourth floor of the old county hospital, where the lights flicker all night";
  const cases: SeedScene[][] = [
    SCRIPT,
    // the first shot names no place: the engine takes its whole visual (the board's own grouping takes its first clause)
    [{ visual: "Two friends on a rooftop. The city below.", caption: "MEI: Look." }, { where: "", visual: "x", caption: "OMAR: I see it." }, { where: "The stairwell", visual: "y", caption: "MEI: Go." }],
    // no place, no visual: the idea; nothing at all: "a cinematic interior"
    [{ visual: "", caption: "MEI: Hi." }],
    [{ where: long, visual: "z", caption: "OMAR: Hello." }, { where: `${long} (later)`, visual: "z", caption: "MEI: Hi." }],
    [{ where: "  The   KITCHEN  ", visual: "a", caption: "OMAR: Tea?" }, { where: "the kitchen", visual: "b", caption: "MEI: Yes." }],
  ];
  for (const s of cases) {
    assert.deepEqual(placeKeys(s, TOPIC), oldEngineKeys(s, TOPIC));
    assert.deepEqual(placeKeys(s), oldEngineKeys(s));
  }
  assert.equal(placeKeys([{ visual: "", caption: "MEI: Hi." }], "")[0], "a cinematic interior");
  assert.equal(placeKeys([{ visual: "", caption: "MEI: Hi." }], TOPIC)[0], TOPIC.toLowerCase());
  // 60 characters, so two long places that start alike are one place — as in the film
  assert.equal(placeKeyOf(long).length, 60);
  assert.equal(placeKeys(cases[3])[0], placeKeys(cases[3])[1]);
  assert.equal(placeKeyOf("   "), "loc");
  assert.equal(placeKeyOf("  The   KITCHEN  "), "the kitchen");
  // the board's grouping differs when the first shot names no place — a sheet never keys by it
  const noWhere = cases[1];
  assert.equal(flowOf(noWhere)[0].where, "Two friends on a rooftop");
  assert.equal(placeKeys(noWhere)[0], "two friends on a rooftop. the city below.");
  assert.deepEqual(enginePlaceWheres(noWhere).slice(0, 2), ["Two friends on a rooftop. The city below.", "Two friends on a rooftop. The city below."]);
  assert.deepEqual(placeOrder(keysOf(SCRIPT)), ["the nurses' station, night", "room nine"]);
});

test("who speaks is read with the engine's own labels", () => {
  assert.deepEqual(speakersIn("VALENTINA: Did you hear that?"), ["VALENTINA"]);
  assert.deepEqual(speakersIn("MARA: ...I know it.ELI: Careful..."), ["MARA", "ELI"], "turns run together are split on their labels");
  assert.deepEqual(speakersIn("VALENTINA:"), [], "a label with no words is nobody");
  assert.deepEqual(speakersIn(""), []);
  assert.deepEqual(speakersIn("nobody says anything here"), []);
  assert.deepEqual(speakersIn("José: ¿Qué?"), ["José"], "any script's capitals");
});

test("a place's print: its OWN words — a line rewritten, a face tapped, another place edited or the places reordered changes nothing", () => {
  const station = keysOf(SCRIPT)[0];
  const room = keysOf(SCRIPT)[2];
  const p = (s: SeedScene[], k: string, solo = false) => placePrint(s, k, { topic: TOPIC, solo });
  const base = p(SCRIPT, room);
  assert.match(base, /^[0-9a-f]{16}$/);
  assert.equal(p(SCRIPT, "a place this script does not have"), "");
  // the words of a line, the same speaker (a director's note rewrites lines)
  assert.equal(p(setLine(SCRIPT as never, 3, "Where did she go?", ["VALENTINA", "JAMAL"]), room), base);
  // taps that hand lines to the other of the two — both still speak there (critique 10)
  const tapped = cycleSpeaker(cycleSpeaker(SCRIPT as never, 3, ["VALENTINA", "JAMAL"]), 4, ["VALENTINA", "JAMAL"]) as SeedScene[];
  assert.ok(tapped[3].caption!.startsWith("JAMAL:") && tapped[4].caption!.startsWith("VALENTINA:"));
  assert.equal(p(tapped, room), base);
  // …but a tap that leaves ONE of them speaking there does: that place may now be hers alone
  assert.notEqual(p(cycleSpeaker(SCRIPT as never, 4, ["VALENTINA", "JAMAL"]) as SeedScene[], room), base);
  // the tone of a line in a place of the two (its picture is not drawn with it)
  assert.equal(p(SCRIPT.map((s, j) => (j === 3 ? { ...s, tone: "terrified" } : s)), room), base);
  // another place's words
  assert.equal(p(SCRIPT.map((s, j) => (j === 0 ? { ...s, visual: "Something else entirely." } : s)), room), base);
  // …but what IS this place's: a visual, a beat, a solo mark, a new speaker, its where — each changes it
  const changed = (f: (s: SeedScene, j: number) => SeedScene) => p(SCRIPT.map(f), room);
  assert.notEqual(changed((s, j) => (j === 3 ? { ...s, visual: "Valentina sits on the empty bed." } : s)), base);
  assert.notEqual(changed((s, j) => (j === 2 ? { ...s, beat: "" } : s)), base, "an insert that is no longer one");
  assert.notEqual(changed((s, j) => (j === 3 ? { ...s, solo: "VALENTINA" } : s)), base, "the writer's solo mark");
  assert.notEqual(changed((s, j) => (j === 4 ? { ...s, caption: "OMAR: Nobody's here." } : s)), base, "somebody new speaks there");
  const renamed = SCRIPT.map((s, j) => (j >= 2 ? { ...s, where: "Room Nine, dark" } : s));
  assert.equal(p(renamed, room), "", "a renamed place is another place: the old key has no print");
  // gaining the film's last shot — the reveal's place is drawn with the two alone
  const lastStation = [...SCRIPT, { where: "The nurses' station, night", visual: "The station, empty.", caption: "JAMAL: Hello?" }];
  assert.notEqual(p(lastStation, station), p(SCRIPT, station));
  assert.notEqual(p(lastStation, room), base, "…and losing it too: the place that held it was drawn as the reveal's place");
  // the film's first place
  const moved = movePlace(SCRIPT as never, 1, -1) as SeedScene[];
  assert.equal(keysOf(moved)[0], room);
  assert.notEqual(p(moved, room), base, "room nine is now the first place (drawn from words, never carried)");
  // a one-person place is drawn with its first shot's face: its feel and tone count — only there
  const solo = p(SCRIPT, room, true);
  assert.notEqual(solo, base);
  assert.notEqual(p(SCRIPT.map((s, j) => (j === 2 ? { ...s, feel: "dread" } : s)), room, true), solo);
  assert.equal(p(SCRIPT.map((s, j) => (j === 2 ? { ...s, feel: "dread" } : s)), room, false), base);
});

test("the board's own edits keep a place's picture: + line, a close-up, a note's extra line, a camera plan — what is SEEN there did not change (the review of 2026-12-02)", () => {
  const room = keysOf(SCRIPT)[2];
  const station = keysOf(SCRIPT)[0];
  const p = (s: SeedScene[], k: string) => placePrint(s, k, { topic: TOPIC });
  const speakers = ["VALENTINA", "JAMAL"];
  // "+ line" (empty, then typed) and "close-up": a copy of the place's first shot, at another angle
  assert.equal(p(addLine(SCRIPT as never, 1, speakers) as SeedScene[], station), p(SCRIPT, station));
  assert.equal(p(setLine(addLine(SCRIPT as never, 1, speakers), 2, "Then who rang?", speakers) as SeedScene[], station), p(SCRIPT, station));
  assert.equal(p(addCloseUp(SCRIPT as never, 0, speakers) as SeedScene[], station), p(SCRIPT, station));
  // (a place whose FIRST shot is an insert: "+ line" copies the insert's words as a shot that is not one — that may now be
  //  what the place is drawn from, so it still fades: the print errs toward drawing again)
  assert.notEqual(p(addLine(SCRIPT as never, 3, speakers) as SeedScene[], room), p(SCRIPT, room));
  // the other place is untouched by any of it
  assert.equal(p(addLine(SCRIPT as never, 1, speakers) as SeedScene[], room), p(SCRIPT, room));
  // a director's note that comes back a line longer — the same two
  assert.equal(p(applyRewrite(SCRIPT as never, 0, ["VALENTINA: Did you hear that?", "JAMAL: It's the radiator again.", "VALENTINA: Then why is it cold?"]) as SeedScene[], station), p(SCRIPT, station));
  // a spoken shot's camera plan is how its line is filmed — never what the place is drawn from
  for (const plan of ["two", "single", "over"]) assert.equal(p(SCRIPT.map((s, j) => (j === 3 ? { ...s, beat: plan } : s)), room), p(SCRIPT, room), plan);
  // …but the wordless beats still count, and so does every NEW thing seen there
  for (const beat of ["react", "hold", "move"]) assert.notEqual(p(SCRIPT.map((s, j) => (j === 3 ? { ...s, beat } : s)), room), p(SCRIPT, room), beat);
  assert.notEqual(p([...SCRIPT.slice(0, 5), { where: "Room nine", visual: "Jamal finds a wet footprint by the bed.", caption: "JAMAL: Look." }], room), p(SCRIPT, room), "a shot with new words");
  assert.notEqual(p(SCRIPT.map((s, j) => (j === 0 ? { ...s, visual: "Valentina alone at the station." } : s)), station), p(SCRIPT, station));
  // the print's wordless beats are the writer's own (acted-grammar.ts → BEATS)
  assert.deepEqual([...BEATS].sort(), ["hold", "insert", "move", "react"]);
});

test("a place moved on the board keeps its seed; two sheets of one place show the same one", () => {
  const three: SeedScene[] = [
    { where: "The kitchen", visual: "a", caption: "OMAR: Tea?" },
    { where: "The garden", visual: "b", caption: "MEI: Out here." },
    { where: "The kitchen", visual: "c", caption: "OMAR: Back inside." },
  ];
  const kitchen = keysOf(three)[0];
  const state: FilmSeedsState = { jobId: "j1", status: "done", places: { [kitchen]: { url: "/renders/img-1-aa.jpg", print: placePrint(three, kitchen, { topic: TOPIC }), solo: false } }, drawing: "", wanted: [], none: "", filmPrint: "F", fresh: true, budgetLeft: 5 };
  const flow = flowOf(three);
  assert.equal(flow.length, 3, "the board shows the kitchen twice");
  const a = sheetSeed({ state, scenes: three, topic: TOPIC, firstIdx: flow[0].firstIdx, filmPrintNow: "F", on: true });
  const c = sheetSeed({ state, scenes: three, topic: TOPIC, firstIdx: flow[2].firstIdx, filmPrintNow: "F", on: true });
  assert.deepEqual(a, { kind: "seed", url: "/renders/img-1-aa.jpg", key: kitchen, stale: false });
  assert.deepEqual(c, a, "the same picture on both of its sheets — as in the film");
  // moved: the garden first now — the kitchen's sheets keep its picture (looked up by key, never by position)
  const moved = movePlace(three as never, 0, 1) as SeedScene[];
  const mflow = flowOf(moved);
  const kitchenSheet = mflow.find((l) => /kitchen/i.test(l.where))!;
  const after = sheetSeed({ state, scenes: moved, topic: TOPIC, firstIdx: kitchenSheet.firstIdx, filmPrintNow: "F", on: true });
  assert.equal(after.kind, "seed");
  assert.equal((after as { url: string }).url, "/renders/img-1-aa.jpg");
  assert.equal((after as { stale: boolean }).stale, true, "…faded: it is no longer the film's first place");
});

test("what a sheet shows: the seed (fresh or faded), drawing, next, missing, drawn at Generate — or the plain sheet, promising nothing", () => {
  const station = keysOf(SCRIPT)[0];
  const room = keysOf(SCRIPT)[2];
  const print = placePrint(SCRIPT, station, { topic: TOPIC });
  const st = (o: Partial<FilmSeedsState>): FilmSeedsState => ({ jobId: "j", status: "drawing", places: {}, drawing: "", wanted: [], none: "", filmPrint: "F", fresh: true, budgetLeft: 10, ...o });
  const at = (s: FilmSeedsState | null, firstIdx: number, extra: { on?: boolean; filmPrintNow?: string; scenes?: SeedScene[] } = {}) => sheetSeed({ state: s, scenes: extra.scenes || SCRIPT, topic: TOPIC, firstIdx, filmPrintNow: extra.filmPrintNow ?? "F", on: extra.on ?? true });
  const seeded = st({ status: "drawing", drawing: room, places: { [station]: { url: "/renders/a.jpg", print, solo: false } } });
  assert.deepEqual(at(seeded, 0), { kind: "seed", url: "/renders/a.jpg", key: station, stale: false });
  assert.deepEqual(at(seeded, 2), { kind: "drawing", key: room });
  assert.deepEqual(at(st({ status: "waiting" }), 2), { kind: "next", key: room });
  assert.deepEqual(at(st({ status: "drawing", drawing: station }), 2), { kind: "next", key: room });
  // finished: never "Next" again (critique 16) — a place with no seed can be drawn, or waits for Generate when the day's are used
  assert.deepEqual(at(st({ status: "done" }), 2), { kind: "missing", key: room });
  assert.deepEqual(at(st({ status: "done", budgetLeft: 0 }), 2), { kind: "atGenerate", key: room });
  assert.deepEqual(at(st({ status: "failed" }), 2), { kind: "missing", key: room });
  // a redraw that is not about this place
  assert.deepEqual(at(st({ status: "drawing", wanted: [station] }), 2), { kind: "missing", key: room });
  // stale: its own words, the film's inputs, the deploy
  const edited = SCRIPT.map((s, j) => (j === 0 ? { ...s, visual: "Valentina alone at the station." } : s));
  assert.equal((at(seeded, 0, { scenes: edited }) as { stale: boolean }).stale, true);
  assert.equal((at(seeded, 0, { filmPrintNow: "G" }) as { stale: boolean }).stale, true, "the idea, the cast, the shape or the outfit changed");
  assert.equal((at({ ...seeded, fresh: false }, 0) as { stale: boolean }).stale, true, "drawn before this deploy");
  // the plain sheet: switch off, no board, a film that is not two to a place (no promise of a picture at Generate — critique 16)
  assert.deepEqual(at(seeded, 0, { on: false }), { kind: "plain" });
  assert.deepEqual(at(null, 0), { kind: "plain" });
  assert.deepEqual(at(st({ none: "not-two", status: "done" }), 0), { kind: "plain" });
  // (the review of 2026-12-02) GETTING READY — running, no place named yet (the wardrobe, the faces, a figure's portrait):
  // the first place it will draw says "Drawing", the rest "Next" — never every sheet "Next" with nothing moving
  assert.deepEqual(at(st({ status: "drawing", drawing: "" }), 0), { kind: "drawing", key: station });
  assert.deepEqual(at(st({ status: "drawing", drawing: "" }), 2), { kind: "next", key: room });
  assert.deepEqual(at(st({ status: "drawing", drawing: "", places: { [station]: { url: "/renders/a.jpg", print, solo: false } } }), 2), { kind: "drawing", key: room }, "…the first it has no picture of");
  assert.deepEqual(at(st({ status: "drawing", drawing: "", wanted: [room] }), 2), { kind: "drawing", key: room }, "a redraw: the first of its own places");
  assert.deepEqual(at(st({ status: "waiting", drawing: "" }), 0), { kind: "next", key: station }, "still in line: nothing is being drawn");
  // …and a place renamed (or added) since the board was asked for is not one it will draw: "Draw", never "Next"
  const renamedRoom = SCRIPT.map((s, j) => (j >= 2 ? { ...s, where: "Room nine, the far bed" } : s));
  const own = st({ status: "drawing", drawing: station, wanted: [station, room] });
  assert.deepEqual(at(own, 2, { scenes: renamedRoom }), { kind: "missing", key: placeKeys(renamedRoom, TOPIC)[2] });
  assert.deepEqual(at(own, 2), { kind: "next", key: room });
  // Redraw: the stale ones — every one when the film's inputs or the deploy changed
  assert.deepEqual(staleSeeds(seeded, edited, TOPIC, "F"), [station]);
  assert.deepEqual(staleSeeds(seeded, SCRIPT, TOPIC, "F"), []);
  assert.deepEqual(staleSeeds(seeded, SCRIPT, TOPIC, "G"), [station]);
});

/* ---- the whole film's inputs ---------------------------------------------------------------------------------------- */
const FORM: Record<string, string> = {
  intent: "film",
  template: "horror",
  dialogueEngine: "kling3",
  filmAspect: "9:16",
  filmCaptions: "bold",
  filmOutfitMode: "story",
  filmTopic: TOPIC,
  filmScenes: "5",
  seriesFrom: "",
  filmCastGenders: JSON.stringify([{ name: "VALENTINA", gender: "f" }, { name: "JAMAL", gender: "m" }]),
  cast: JSON.stringify([{ name: "VALENTINA", faceUrl: "/avatars/valentina.jpg", voiceId: "v1" }, { name: "JAMAL", faceUrl: "/avatars/jamal.jpg", voiceId: "v2" }]),
  approvedTreatment: JSON.stringify({ title: "Bed Nine", cast: ["VALENTINA, a night nurse", "JAMAL, an orderly", "THE PATIENT IN BED NINE, an old woman"], figure: "THE PATIENT IN BED NINE", events: true, scenes: SCRIPT }),
};
const printOf = (f: Record<string, string>) => filmPrintOf((n) => f[n]);

test("the film's print: read off the Generate form by name — what the pictures are drawn from, and nothing else", () => {
  const base = printOf(FORM);
  assert.equal(printOf({ ...FORM }), base, "the same form, the same print — the page's and the action's");
  const differs = (patch: Record<string, string>, why: string) => assert.notEqual(printOf({ ...FORM, ...patch }), base, why);
  differs({ template: "thriller" }, "the format");
  differs({ filmAspect: "16:9" }, "the shape");
  differs({ filmOutfitMode: "keep" }, "the outfit switch");
  differs({ filmTopic: `${TOPIC}, and she is still there` }, "the idea (critique 11)");
  differs({ seriesFrom: "asset-1" }, "the series (critique 4)");
  differs({ cast: JSON.stringify([{ name: "VALENTINA", faceUrl: "/avatars/mei.jpg", voiceId: "v1" }, { name: "JAMAL", faceUrl: "/avatars/jamal.jpg", voiceId: "v2" }]) }, "a face");
  differs({ cast: JSON.stringify([{ name: "VALENTINA", faceUrl: "/avatars/valentina.jpg", voiceId: "v1" }, { name: "JAMAL", faceUrl: "/avatars/jamal.jpg", voiceId: "v2" }, { name: "THE PATIENT", faceUrl: "/renders/p.jpg", role: "threat" }]) }, "the film's thing");
  differs({ filmCastGenders: JSON.stringify([{ name: "VALENTINA", gender: "m" }]) }, "the genders");
  differs({ approvedTreatment: JSON.stringify({ ...JSON.parse(FORM.approvedTreatment), figure: "none" }) }, "the script's figure");
  differs({ approvedTreatment: JSON.stringify({ ...JSON.parse(FORM.approvedTreatment), cast: ["VALENTINA, a night nurse", "JAMAL, a doctor"] }) }, "a cast line");
  const same = (patch: Record<string, string>, why: string) => assert.equal(printOf({ ...FORM, ...patch }), base, why);
  same({ cast: JSON.stringify([{ name: "VALENTINA", faceUrl: "/avatars/valentina.jpg", voiceId: "v9" }, { name: "JAMAL", faceUrl: "/avatars/jamal.jpg", voiceId: "v2" }]) }, "a voice is not in a picture");
  same({ filmCaptions: "subtitles", dialogueEngine: "veo", filmScenes: "6", intent: "drawFilmSeeds" }, "captions, the engine, the length and the intent");
  same({ approvedTreatment: JSON.stringify({ ...JSON.parse(FORM.approvedTreatment), scenes: SCRIPT.slice(0, 2) }) }, "the scenes: each place is printed by itself");
  same({ filmTopic: `  ${TOPIC}  ` }, "spaces");
  for (const f of ["template", "filmAspect", "filmOutfitMode", "filmTopic", "seriesFrom", "cast", "approvedTreatment"]) assert.ok((FILM_PRINT_FIELDS as readonly string[]).includes(f), f);
  // a form that cannot be read is still a print (and never the print of a good one)
  assert.notEqual(printOf({ ...FORM, cast: "{not json" }), base);
});

test("the deploy: a board drawn before it is stale after it (critique 12)", () => {
  assert.equal(seedBuild({ RENDER_GIT_COMMIT: "6a782d5721ea772573f1" }), "1@6a782d5721ea");
  assert.notEqual(seedBuild({ RENDER_GIT_COMMIT: "6a782d5721ea" }), seedBuild({ RENDER_GIT_COMMIT: "9043aa1a177e" }));
  assert.equal(seedBuild({}), "1@local");
  // (the review of 2026-12-02) …and a picture SWITCH changed on the same commit (Render restarts on an env change): stale too
  const commit = { RENDER_GIT_COMMIT: "6a782d5721ea772573f1" };
  const off = seedBuild({ ...commit, ACTED_PLACE_CARRY: "off" });
  assert.match(off, /^1@6a782d5721ea#[0-9a-f]{16}$/, "a print of the switches — never their values");
  assert.notEqual(off, seedBuild(commit));
  assert.notEqual(off, seedBuild({ ...commit, ACTED_PLACE_CARRY: "on" }));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.7; "STORY_MOTION" was in this
  //  list: a switch no place picture reads staled every saved board. It and its kind are out of the print now.)
  for (const k of ["ANIME_ENGINE", "CAST_LOCK", "ACTED_STAGING"]) assert.notEqual(seedBuild({ ...commit, [k]: "off" }), seedBuild(commit), k);
  for (const k of ["STORY_MOTION", "STORY_POSTER", "CAST_VOICES", "ACTED_TAKE_LOOK", "ACTED_BREATH", "ACTED_VOICE_GATE", "ACTED_ELEMENT_VOICES", "ACTED_SLOW_LINES", "ACTED_EDGE_TRIM", "ACTED_LENGTH_FIT", "ACTED_POSTER_CALM", "ACTED_CAST_PLAIN", "ACTED_HORROR_LIGHT", "ACTED_PLAN_ENDS_HELD"]) assert.equal(seedBuild({ ...commit, [k]: "off" }), seedBuild(commit), `${k}: never read by a place's picture — no board goes stale`);
  // (the overfit audit's review, 2026-12-06 — the owner: "millions of films … all realms": the audit's own two switches are flipped
  //  to "on" — the way back to round 13 — and that stales no board either)
  for (const k of ["ACTED_HORROR_LIGHT", "ACTED_PLAN_ENDS_HELD", "ACTED_TAKE_LOOK"]) assert.equal(seedBuild({ ...commit, [k]: "on" }), seedBuild(commit), `${k}=on`);
  assert.equal(seedBuild({ ...commit, ACTED_HOLD: "off", ACTED_CUTS: "on" }), seedBuild({ ACTED_CUTS: "on", ...commit, ACTED_HOLD: "off" }), "in any order");
  assert.equal(seedBuild({ ...commit, FILM_CAPTIONS: "x", SHOPIFY_API_KEY: "secret", NODE_ENV: "production" }), seedBuild(commit), "nothing else of the environment");
});

test("what a place was drawn AS: who (in any order), the thing, the reveal, a room, the scene", () => {
  const two = drawnAsPrint({ pair: ["VALENTINA", "JAMAL"], scene: "Valentina and Jamal stand by the empty bed." });
  assert.equal(drawnAsPrint({ pair: ["Jamal", "valentina"], scene: "Valentina and Jamal stand by the empty bed." }), two);
  assert.notEqual(drawnAsPrint({ solo: "VALENTINA", pair: ["VALENTINA", "JAMAL"], scene: "Valentina and Jamal stand by the empty bed." }), two, "a one-person place now");
  assert.notEqual(drawnAsPrint({ pair: ["VALENTINA", "OMAR"], scene: "Valentina and Jamal stand by the empty bed." }), two, "another two (a film of four)");
  assert.notEqual(drawnAsPrint({ pair: ["VALENTINA", "JAMAL"], thing: "story:THE PATIENT", scene: "Valentina and Jamal stand by the empty bed." }), two);
  assert.notEqual(drawnAsPrint({ pair: ["VALENTINA", "JAMAL"], reveal: true, scene: "Valentina and Jamal stand by the empty bed." }), two);
  assert.notEqual(drawnAsPrint({ pair: ["VALENTINA", "JAMAL"], room: true, scene: "Valentina and Jamal stand by the empty bed." }), two);
  assert.notEqual(drawnAsPrint({ pair: ["VALENTINA", "JAMAL"], first: true, scene: "Valentina and Jamal stand by the empty bed." }), two);
  assert.notEqual(drawnAsPrint({ pair: ["VALENTINA", "JAMAL"], scene: "Jamal pulls the curtain aside." }), two);
  assert.deepEqual(seedPrintsOf(JSON.stringify({ a: { words: "w", drawn: "d", solo: true }, b: { words: "w" }, c: "x" })), { a: { words: "w", drawn: "d", solo: true } });
  assert.deepEqual(seedPrintsOf("{oops"), {});
  assert.equal(seedHash("a"), seedHash("a"));
  assert.notEqual(seedHash("a"), seedHash("b"));
});

/* ---- a seed job's row ------------------------------------------------------------------------------------------------ */
const STATION = keysOf(SCRIPT)[0];
const ROOM = keysOf(SCRIPT)[2];
const P = (k: string, solo = false) => ({ words: placePrint(SCRIPT, k, { topic: TOPIC, solo }), drawn: "d-" + k.length, ...(solo ? { solo: true } : {}) });
const SEED_ROW = {
  filmPrint: printOf(FORM),
  seedBuild: "1@abc",
  seedPlaces: 2,
  seedsAt: ROOM,
  ckMasters: JSON.stringify({ [STATION]: { url: "/renders/img-1-aa.jpg", aOnLeft: true, a: "valentina", b: "jamal", staging: "depth" }, "a place with no print": { url: "/renders/img-2-bb.jpg", aOnLeft: true, a: "x", b: "y" } }),
  ckSoloMasters: JSON.stringify({ [ROOM]: { url: "/renders/img-3-cc.jpg", who: "VALENTINA" } }),
  ckSeedPrints: JSON.stringify({ [STATION]: P(STATION), [ROOM]: P(ROOM, true) }),
  ckCastLooks: JSON.stringify({ valentina: "a woman in her thirties", "@worn:valentina": "pale green scrubs", "@drawn:mei": "/renders/gone.jpg" }),
  ckThreat: JSON.stringify({ name: "THE PATIENT", img: "/renders/img-4-dd.jpg", from: "story", look: "", entry: "THE PATIENT IN BED NINE", creature: false }),
  ckCalmFaces: JSON.stringify({ valentina: "/renders/calm-1.jpg", jamal: "" }),
  ckFirstFaces: JSON.stringify({ ana: "/renders/face-1-l.jpg", bo: "https://elsewhere.example/face.jpg" }),
  ckSeedDrawn: JSON.stringify([STATION, ROOM]),
};
const ON_DISK = new Set(["/renders/img-1-aa.jpg", "/renders/img-2-bb.jpg", "/renders/img-3-cc.jpg", "/renders/img-4-dd.jpg", "/renders/calm-1.jpg", "/renders/face-1-l.jpg"]);
const onDisk = (r: string) => ON_DISK.has(r);

test("what the board is told: only places with a print AND a picture of ours; where it is; whether it is still this deploy's", () => {
  const s = seedsStateOf(JSON.stringify(SEED_ROW), "IN_PROGRESS", { buildNow: "1@abc", jobId: "j1", budgetLeft: 7 });
  assert.deepEqual(Object.keys(s.places).sort(), [ROOM, STATION].sort(), "a picture with no print is never shown");
  assert.deepEqual(s.places[STATION], { url: "/renders/img-1-aa.jpg", print: P(STATION).words, solo: false });
  assert.deepEqual(s.places[ROOM], { url: "/renders/img-3-cc.jpg", print: P(ROOM, true).words, solo: true }, "a one-person place: its one-person picture");
  assert.equal(s.status, "drawing");
  assert.equal(s.drawing, ROOM);
  assert.equal(s.fresh, true);
  assert.equal(s.budgetLeft, 7);
  assert.equal(s.jobId, "j1");
  assert.equal(seedsStateOf(SEED_ROW, "COMPLETED", { buildNow: "1@zzz" }).fresh, false, "another deploy: every seed stale");
  assert.equal(seedsStateOf(SEED_ROW, "COMPLETED", { buildNow: "1@abc" }).drawing, "", "finished: nothing being drawn");
  assert.equal(seedsStateOf({ ...SEED_ROW, seedsStop: true }, "IN_PROGRESS", { buildNow: "1@abc" }).status, "done", "told to stop");
  assert.equal(seedsStateOf(SEED_ROW, "PENDING", { buildNow: "1@abc" }).status, "waiting");
  assert.equal(seedsStateOf(SEED_ROW, "FAILED", { buildNow: "1@abc" }).status, "failed");
  assert.equal(seedsStateOf({ seedsNone: "not-two" }, "COMPLETED", { buildNow: "x" }).none, "not-two");
  assert.equal(seedsStateOf({ seedsNone: "nonsense" }, "COMPLETED", { buildNow: "x" }).none, "");
  // an address that is not a /renders file of ours is never shown — whatever a row came to hold
  const forged = seedsStateOf({ ...SEED_ROW, ckMasters: JSON.stringify({ [STATION]: { url: "https://elsewhere.example/x.jpg" } }), ckSoloMasters: JSON.stringify({ [ROOM]: { url: "/renders/../../etc/passwd" } }) }, "COMPLETED", { buildNow: "1@abc" });
  assert.deepEqual(forged.places, {});
  assert.deepEqual(seedsStateOf({ ...SEED_ROW, ckMasters: JSON.stringify({ [STATION]: { url: "/renders/.." } }), ckSoloMasters: JSON.stringify({ [ROOM]: { url: "/renders/.hidden" } }) }, "COMPLETED", { buildNow: "1@abc" }).places, {}, "no name that starts with a dot");
  assert.ok(OWN_RENDER.test("/renders/img-1764000000000-0123456789abcdef01.jpg") && OWN_RENDER.test("/renders/face-1-aa-l.jpg") && !OWN_RENDER.test("/renders/a/b.jpg"));
  assert.deepEqual(seedsStateOf(SEED_ROW, "COMPLETED", { buildNow: "1@abc" }).wanted, [], "a row with no script: every place");
  assert.deepEqual(seedsStateOf({ ...SEED_ROW, redraw: [ROOM] }, "COMPLETED", { buildNow: "1@abc" }).wanted, [ROOM]);
  // (the review of 2026-12-02) a whole board: the places of the script IT was asked with — the engine's own copy once written
  const asked = { ...SEED_ROW, filmTopic: TOPIC, approvedTreatment: JSON.stringify({ scenes: SCRIPT }) };
  assert.deepEqual(seedsStateOf(asked, "IN_PROGRESS", { buildNow: "1@abc" }).wanted, [STATION, ROOM]);
  assert.deepEqual(seedsStateOf({ ...asked, ckTreatment: JSON.stringify({ scenes: SCRIPT.slice(0, 2) }) }, "IN_PROGRESS", { buildNow: "1@abc" }).wanted, [STATION], "what the engine kept of it");
  assert.deepEqual(seedsStateOf({ ...asked, redraw: [ROOM] }, "IN_PROGRESS", { buildNow: "1@abc" }).wanted, [ROOM], "a redraw: its own places");
});

test("what a film takes from its board: this film's inputs, this deploy, only printed places of ours on disk (critique 3)", () => {
  const got = seedsToTake(SEED_ROW, { filmPrint: printOf(FORM), build: "1@abc", onDisk })!;
  assert.ok(got);
  assert.deepEqual(Object.keys(JSON.parse(got.ckMasters!)), [STATION], "the place with no print is left behind");
  assert.equal(JSON.parse(got.ckMasters!)[STATION].staging, "depth", "a seed keeps the staging it was drawn in");
  assert.deepEqual(JSON.parse(got.ckSoloMasters!), { [ROOM]: { url: "/renders/img-3-cc.jpg", who: "VALENTINA" } });
  assert.deepEqual(Object.keys(JSON.parse(got.ckSeedPrints!)).sort(), [ROOM, STATION].sort());
  assert.deepEqual(JSON.parse(got.ckCastLooks!), { valentina: "a woman in her thirties", "@worn:valentina": "pale green scrubs" }, "the wardrobe travels; a drawing no longer on disk does not");
  assert.equal(JSON.parse(got.ckThreat!).img, "/renders/img-4-dd.jpg");
  assert.deepEqual(JSON.parse(got.ckCalmFaces!), { valentina: "/renders/calm-1.jpg", jamal: "" });
  assert.deepEqual(JSON.parse(got.ckFirstFaces!), { ana: "/renders/face-1-l.jpg" }, "the invented faces as /renders addresses of ours (critique 20)");
  for (const k of Object.keys(got)) assert.ok((SEED_KEYS as readonly string[]).includes(k), k);
  // not this film's: another form, another deploy, no print given
  assert.equal(seedsToTake(SEED_ROW, { filmPrint: printOf({ ...FORM, filmAspect: "16:9" }), build: "1@abc", onDisk }), null);
  assert.equal(seedsToTake(SEED_ROW, { filmPrint: printOf(FORM), build: "1@new", onDisk }), null);
  assert.equal(seedsToTake(SEED_ROW, { filmPrint: "", build: "1@abc", onDisk }), null, "a film queued without the board's print takes nothing");
  // files gone: nothing to take
  assert.equal(seedsToTake(SEED_ROW, { filmPrint: printOf(FORM), build: "1@abc", onDisk: () => false }), null);
  // a redraw keeps the others — its own place is drawn again
  const redraw = seedsToTake(SEED_ROW, { filmPrint: printOf(FORM), build: "1@abc", onDisk, except: [ROOM] })!;
  assert.deepEqual(Object.keys(JSON.parse(redraw.ckSeedPrints!)), [STATION]);
  assert.equal(redraw.ckSoloMasters, undefined);
  // a forged address never travels
  const forged = seedsToTake({ ...SEED_ROW, ckMasters: JSON.stringify({ [STATION]: { url: "https://elsewhere.example/x.jpg" } }), ckSoloMasters: "{}" }, { filmPrint: printOf(FORM), build: "1@abc", onDisk: () => true });
  assert.equal(forged, null);
});

test("the allowance: places DRAWN (copied ones are free), held for a board still waiting; admins none; two redraws a place a script", () => {
  const rows = [
    { status: "COMPLETED", payload: { seedPlaces: 4, ckSeedDrawn: JSON.stringify(["a", "b", "c"]) } },
    { status: "IN_PROGRESS", payload: JSON.stringify({ seedPlaces: 5, ckSeedDrawn: JSON.stringify(["a"]) }) },
    { status: "PENDING", payload: { seedPlaces: 2 } },
    { status: "IN_PROGRESS", payload: { seedPlaces: 6, seedsStop: true, ckSeedDrawn: JSON.stringify(["x"]) } },
    { status: "COMPLETED", payload: { seedPlaces: 6, seedsCopied: true, ckSeedDrawn: "[]" } },
  ];
  assert.equal(seedPlacesUsed(rows), 3 + 5 + 2 + 1 + 0);
  assert.equal(seedPlacesLeft(rows), SEED_PLACES_A_DAY - 11);
  assert.equal(seedPlacesLeft(rows, true), SEED_NO_LIMIT, "an admin: no limit — a plain number, which survives the trip to the page as JSON");
  assert.equal(JSON.parse(JSON.stringify(seedsStateOf({}, "COMPLETED", { buildNow: "x", budgetLeft: seedPlacesLeft(rows, true) }))).budgetLeft, SEED_NO_LIMIT);
  assert.equal(seedsStateOf({}, "COMPLETED", { buildNow: "x" }).budgetLeft, SEED_NO_LIMIT);
  assert.equal(seedPlacesLeft([{ status: "COMPLETED", payload: { ckSeedDrawn: JSON.stringify(Array.from({ length: 30 }, (_, i) => `p${i}`)) } }]), 0);
  assert.equal(seedRootOf({ seedsRoot: "root-1" }, "j9"), "root-1");
  assert.equal(seedRootOf({}, "j9"), "j9");
  const chain = [
    { status: "COMPLETED", payload: { seedsRoot: "r", redraw: [ROOM] } },
    { status: "COMPLETED", payload: { seedsRoot: "r", redraw: [ROOM, STATION] } },
    { status: "COMPLETED", payload: { seedsRoot: "other", redraw: [ROOM] } },
  ];
  // (boards ASKED for in a day — the review of 2026-12-02: a plain number, more than a member's day of Starts and redraws)
  assert.ok(Number.isInteger(SEED_JOBS_A_DAY) && SEED_JOBS_A_DAY >= SEED_PLACES_A_DAY / 2 && SEED_JOBS_A_DAY < SEED_NO_LIMIT);
  assert.equal(redrawsUsed(chain, "r", ROOM), 2);
  assert.equal(redrawsUsed(chain, "r", STATION), 1);
  assert.ok(redrawsUsed(chain, "r", ROOM) >= SEED_REDRAWS_A_PLACE);
});

test("which films get a board: an acted film only; and the switch", () => {
  assert.equal(seedsAllowedFor({ dialogue: true }), true, "Short Film, Horror, Drama…");
  assert.equal(seedsAllowedFor({ dialogue: true, cartoon: true } as never), true, "Kids Cartoon is acted — at the house's cost (told to the owner)");
  assert.equal(seedsAllowedFor({ dialogue: true }, "narrated"), false, "told by a narrator");
  assert.equal(seedsAllowedFor({ dialogue: true, sing: true }), false, "a sung film");
  assert.equal(seedsAllowedFor({ dialogue: true, sung: true }), false);
  assert.equal(seedsAllowedFor({ lipSyncSinger: true, dialogue: true }), false, "the lip-synced music video");
  assert.equal(seedsAllowedFor({}), false);
  assert.equal(seedsAllowedFor(null), false);
  assert.equal(filmBoardSeedsOn({}), true, "on unless it says off");
  assert.equal(filmBoardSeedsOn({ FILM_BOARD_SEEDS: "off" }), false);
  assert.equal(filmBoardSeedsOn({ FILM_BOARD_SEEDS: " OFF " }), false);
  assert.equal(filmBoardSeedsOn({ FILM_BOARD_SEEDS: "on" }), true);
  assert.equal(SEED_JOB, "DRAW_FILM_SEEDS");
});
