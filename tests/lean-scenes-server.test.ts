// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
// (THE TAKES AS THEY WERE CUT BEFORE 2026-12-19 — these tests pin other things (framing, lengths, restarts, the board's picture)
//  on scripts with inserts in them. Since 12-19 a shot with nobody in it is a take of its own, sent no faces; that grouping,
//  and what a take starts on, are pinned in lean-whole-shot.test.ts. LEAN_EMPTY_TAKE=off is the kept way back.)
process.env.LEAN_EMPTY_TAKE = "off";
// (…and a person who walks in mid-scene starting a take of their own — lean-scenes.ts → LEAN_ARRIVAL_TAKE, 12-19: these tests
//  count the calls of scripts written before it; the rule itself is pinned in lean-whole-shot.test.ts.)
process.env.LEAN_ARRIVAL_TAKE = "off"; process.env.LEAN_QUICK_SHOTS = "on";
/* THE LEAN SCENE ENGINE — the server part (app/lib/lean-scenes.server.ts, 2026-12-06): when a film is made lean, what each
 * Kling 4 call is sent, that a restart never buys a call twice, and that ONE failed call hands the WHOLE film back to today's
 * engine (null) — written down, so a restart does not try again. Every fal, database and ffmpeg step is a stand-in here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { callKey, leanFilm, leanKeptOf, leanRefusal, type LeanDeps, type LeanFilmIn, type LeanFinishIn } from "../app/lib/lean-scenes.server.ts";
import { enginePlaceWheres, placeKeyOf, placePrint } from "../app/lib/film-seeds.ts";
import type { LeanScriptShot } from "../app/lib/lean-scenes.ts";
// (these tests read each call's shots as fal's multi_prompt — LEAN_PROMPT=shots; the guide's ONE prompt in Kling's own
//  structure, the default since 2026-12-09, has its own tests: tests/lean-guide-prompt.test.ts)
process.env.LEAN_PROMPT = "shots";
// (these tests make the lean film with each stock actor's Kling CLONE bound — LEAN_STOCK_VOICES=clone, the default; Kling's own
//  voice with none bound is the "kling" switch, pinned in tests/lean-stock-voices.test.ts)
process.env.LEAN_STOCK_VOICES = "clone";

const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as LeanScriptShot[];
const KEYS = [...new Set(enginePlaceWheres(TWELFTH).map(placeKeyOf))];
const BASE = "https://easymodeapp.com";

type Stand = { deps: LeanDeps; asked: Array<{ model: string; body: Record<string, unknown> }>; polled: string[]; drawn: string[]; finished: LeanFinishIn[]; logs: string[]; admin: string[] };
function stand(o: { env?: Record<string, string>; admin?: boolean; kept?: Record<string, string>; failPoll?: (rid: string) => boolean; draw?: string | null; onDisk?: (p: string) => boolean } = {}): Stand {
  const s: Stand = { asked: [], polled: [], drawn: [], finished: [], logs: [], admin: [], deps: null as unknown as LeanDeps };
  let n = 0;
  s.deps = {
    // (the board-picture path these tests pin is LEAN_EMPTY_PLACE=off; the empty place, the default, has its own test below)
    env: () => ({ LEAN_EMPTY_PLACE: "off", ...(o.env ?? {}) }),
    base: () => BASE,
    falEnabled: () => true,
    isAdminShop: async (id) => { s.admin.push(id); return !!o.admin; },
    kept: async (_job, key) => o.kept?.[key],
    voiceFor: async (id) => (id === "valentina" ? "958076419534371472" : id === "tunde" ? "958081200487287468" : ""),
    sizeOf: async () => [1080, 1920],
    drawPlace: async (p) => { s.drawn.push(p.visual); return o.draw === undefined ? `/renders/lean-place-${s.drawn.length}.jpg` : o.draw; },
    submit: async (model, body) => { s.asked.push({ model, body }); return `rid-${++n}`; },
    poll: async (_m, rid) => { s.polled.push(rid); if (o.failPoll?.(rid)) throw new Error(`fal video ${rid}: failed in queue`); return `https://v3b.fal.media/files/${rid}.mp4`; },
    fetchClip: async (url) => `/data/renders/${path.basename(url)}`,
    onDisk: o.onDisk ?? (() => true),
    finish: async (f) => { s.finished.push(f); return "asset-lean-1"; },
    log: (l) => s.logs.push(l),
  };
  return s;
}
const masters = JSON.stringify(Object.fromEntries(KEYS.map((k, i) => [k, { url: `/renders/tm-master-${i}.jpg`, a: "valentina", b: "jamal", aOnLeft: i % 2 === 0 }])));
function film(o: Partial<LeanFilmIn> = {}): LeanFilmIn & { written: Array<Record<string, unknown>> } {
  const written: Array<Record<string, unknown>> = [];
  return {
    shopId: "shop-1", jobId: "job-1", topic: "the old patient in bed nine",
    template: { key: "horror", name: "Horror Story", sceneHint: "a dark scene" },
    treatment: { title: "The Pillow's Secret", scenes: TWELFTH, cast: ["VALENTINA, a nurse", "JAMAL, a nurse"] },
    cast: [{ name: "Valentina", faceUrl: "/avatars/valentina_0.jpg" }, { name: "Jamal", faceUrl: "/avatars/tunde_0.jpg" }],
    photoreal: true, engine: "kling3", aspect: "9:16",
    resume: { ckMasters: masters },
    ckpt: async (p) => { written.push(p); },
    written,
    ...o,
  } as LeanFilmIn & { written: Array<Record<string, unknown>> };
}
const lastLean = (f: { written: Array<Record<string, unknown>> }) => leanKeptOf([...f.written].reverse().find((p) => typeof p.ckLean === "string")?.ckLean);

test("ACTED_LEAN=off: nothing is read, asked or written — today's engine, byte for byte", async () => {
  const s = stand({ env: { ACTED_LEAN: "off" }, admin: true });
  const throwing = new Proxy(s.deps, { get: (t, k) => (k === "env" ? t.env : () => { throw new Error(`asked ${String(k)}`); }) });
  const f = film();
  assert.equal(await leanFilm(f, throwing as LeanDeps), null);
  assert.equal(f.written.length, 0);
  // …even when the maker picked Kling 4: the switch off is the kill switch
  assert.equal(await leanFilm(film({ chosen: "kling4" }), throwing as LeanDeps), null);
});

test("ACTED_LEAN=admin: an admin's film is made lean; anybody else's is today's, with nothing bought — and UNSET is every film (2026-12-09)", async () => {
  const no = stand({ env: { ACTED_LEAN: "admin" }, admin: false });
  assert.equal(await leanFilm(film(), no.deps), null);
  assert.deepEqual(no.admin, ["shop-1"]);
  assert.equal(no.asked.length, 0);
  // unset: a customer's film is made lean too (the owner: "Customers need to get the new engines")
  const unset = stand({ admin: false });
  assert.equal(await leanFilm(film(), unset.deps), "asset-lean-1");
  const yes = stand({ env: { ACTED_LEAN: "admin" }, admin: true });
  const f = film();
  assert.equal(await leanFilm(f, yes.deps), "asset-lean-1");
  assert.equal(yes.asked.length, 3, "one call per scene");
  assert.ok(yes.asked.every((a) => a.model === "kling/v4/reference-to-video"));
  // ACTED_LEAN=on: every film, and nobody's account is looked up
  const on = stand({ env: { ACTED_LEAN: "on" }, admin: false });
  assert.equal(await leanFilm(film(), on.deps), "asset-lean-1");
  assert.deepEqual(on.admin, []);
});

test("each call: the board's place picture first, both nurses as elements with their bound voices, 1080p, the still's frame", async () => {
  const s = stand({ admin: true });
  await leanFilm(film(), s.deps);
  const [first] = s.asked;
  const body = first.body;
  // (the place picture is a REFERENCE — @Image1 — never the first frame: a drawn face there was held as the truth; PLACE_REF)
  assert.deepEqual(body.image_urls, [`${BASE}/renders/tm-master-0.jpg`]);
  assert.equal(body.start_image_url, undefined, "a scene's first call has no first frame");
  assert.equal(body.resolution, "1080p");
  assert.equal(body.aspect_ratio, "9:16");
  assert.equal(body.duration, 26);
  const els = body.elements as Array<{ frontal_image_url: string; reference_image_urls: string[]; voice_id?: string }>;
  assert.deepEqual(els.map((e) => e.frontal_image_url), [`${BASE}/cast-elements/valentina/front.jpg?v=1`, `${BASE}/cast-elements/tunde/front.jpg?v=1`]);
  assert.deepEqual(els.map((e) => e.voice_id), ["958076419534371472", "958081200487287468"]);
  assert.equal(els[0].reference_image_urls.length, 3);
  const shots = body.multi_prompt as Array<{ prompt: string; duration: number }>;
  assert.equal(shots.length, 5);
  assert.ok(shots.every((x) => x.prompt.length <= 512));
  // the board's sides reach the wide: picture 0 has VALENTINA (@Element1) on the left
  assert.ok(!("prompt" in body));
  // the second place's picture is its own
  assert.deepEqual(s.asked[1].body.image_urls, [`${BASE}/renders/tm-master-1.jpg`]);
  // the finish is handed every clip, in order, with each call's request id
  const [fin] = s.finished;
  assert.deepEqual(fin.rids, ["rid-1", "rid-2", "rid-3"]);
  assert.equal(fin.clips.length, 3);
  assert.equal(fin.engine.key, "kling4");
});

test("ONE call fails → the whole film goes to today's engine (null), written down — and a restart never tries lean again", async () => {
  // (a take that fails in the queue is asked again once — the next test; here the second try fails too)
  const s = stand({ admin: true, failPoll: (rid) => rid === "rid-2" || rid === "rid-4" });
  const f = film();
  assert.equal(await leanFilm(f, s.deps), null);
  assert.equal(s.finished.length, 0, "no film is finished from part of its calls");
  const kept = lastLean(f);
  assert.match(String(kept.failed), /a call failed \(Kling 4, with bound voices\) — scene 2: fal video rid-4: failed in queue/);
  assert.ok(s.logs.some((l) => /not made lean — made today's way/.test(l)));
  // the restart: its job's row says so
  const again = stand({ admin: true, kept: { ckLean: JSON.stringify(kept) } });
  assert.equal(await leanFilm(film(), again.deps), null);
  assert.equal(again.asked.length, 0);
  assert.ok(again.logs.some((l) => /failed before/.test(l)));
});

test("the first failure hands the film back at once — never waiting on a call still in flight", async () => {
  const s = stand({ admin: true, failPoll: (rid) => rid === "rid-2" || rid === "rid-4" });
  // the first scene's call never comes back
  const poll = s.deps.poll;
  s.deps.poll = (m, rid, ms) => (rid === "rid-1" ? new Promise<string>(() => {}) : poll(m, rid, ms));
  const f = film();
  const t0 = Date.now();
  assert.equal(await leanFilm(f, s.deps), null);
  assert.ok(Date.now() - t0 < 2000);
  assert.match(String(lastLean(f).failed), /^a call failed \(Kling 4, with bound voices\) — scene 2: /);
});

test("a place picture that cannot be had (no board picture, the draw fails) hands the film to today's engine", async () => {
  const s = stand({ admin: true, draw: null });
  const f = film({ resume: {} });
  assert.equal(await leanFilm(f, s.deps), null);
  assert.equal(s.asked.length, 0, "nothing bought");
  assert.match(String(lastLean(f).failed), /could not be drawn/);
});

test("no board picture: each place is drawn ONCE (from its first shot that is not an insert) and kept for a restart", async () => {
  const s = stand({ admin: true });
  const f = film({ resume: {} });
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  assert.equal(s.drawn.length, 2, "two places — the room comes back, drawn once");
  assert.ok(s.drawn[0].startsWith("Valentina and Jamal ease the door open"));
  assert.deepEqual(s.asked[0].body.image_urls, [`${BASE}/renders/lean-place-1.jpg`]);
  assert.deepEqual(s.asked[2].body.image_urls, [`${BASE}/renders/lean-place-1.jpg`], "the same room, the same picture");
  assert.deepEqual(Object.keys(lastLean(f).places).sort(), [...KEYS].sort());
});

test("a board picture whose place's words changed since it was drawn is not used — drawn again", async () => {
  const prints = Object.fromEntries(KEYS.map((k) => [k, { words: placePrint(TWELFTH, k, {}), drawn: "x" }]));
  prints[KEYS[1]].words = "stale";
  const s = stand({ admin: true });
  await leanFilm(film({ resume: { ckMasters: masters, ckSeedPrints: JSON.stringify(prints) } }), s.deps);
  assert.equal(s.drawn.length, 1);
  assert.deepEqual(s.asked[0].body.image_urls, [`${BASE}/renders/tm-master-0.jpg`]);
  assert.deepEqual(s.asked[1].body.image_urls, [`${BASE}/renders/lean-place-1.jpg`]);
});

test("a restart: a call whose clip is on disk is not asked again; one with only its request id is waited on, never bought twice", async () => {
  const calls = { "0.0": { rid: "old-1", clip: "/data/renders/old-1.mp4" }, "1.0": { rid: "old-2" } };
  const s = stand({ admin: true, kept: { ckLean: JSON.stringify({ engine: "kling4", places: {}, calls }) } });
  assert.equal(await leanFilm(film(), s.deps), "asset-lean-1");
  assert.equal(s.asked.length, 1, "only the third scene is bought");
  assert.deepEqual(s.polled.sort(), ["old-2", "rid-1"]);
  assert.deepEqual(s.finished[0].rids, ["old-1", "old-2", "rid-1"]);
  assert.equal(callKey({ scene: 2, part: 1 }), "2.1");
});

test("the maker's pick: Kling 4 Flash runs the lean path on Flash — one prompt, no voices, 720p, calls ≤ 20 s; Kling 3 / Veo / a trial engine are today's", async () => {
  const s = stand({ admin: false });
  assert.equal(await leanFilm(film({ chosen: "kling4flash" }), s.deps), "asset-lean-1");
  assert.deepEqual(s.admin, [], "a pick was offered by the page's own switch: no account lookup");
  assert.ok(s.asked.every((a) => a.model === "kling/v4/flash/reference-to-video"));
  for (const a of s.asked) {
    assert.equal(a.body.resolution, "720p");
    assert.ok(typeof a.body.prompt === "string" && !("multi_prompt" in a.body));
    assert.ok(Number(a.body.duration) <= 20);
    assert.ok((a.body.elements as Array<Record<string, unknown>>).every((e) => !("voice_id" in e)));
  }
  for (const chosen of ["kling3", "veo", "seedance15"]) {
    const t = stand({ admin: true });
    assert.equal(await leanFilm(film({ chosen }), t.deps), null, chosen);
    assert.equal(t.asked.length, 0);
  }
});

test("not a lean film: a board's seed job, a drawn/cartoon/sung film, Veo or a trial engine, a film today's engine began, a cast that is not ours", async () => {
  assert.equal(leanRefusal({ seedsOnly: true, photoreal: true, engine: "kling3", resume: {} }), "a board's seed job");
  assert.match(leanRefusal({ photoreal: false, engine: "kling3", resume: {} }), /not a photographed film/);
  assert.match(leanRefusal({ photoreal: true, engine: "veo", resume: {} }), /veo/);
  assert.match(leanRefusal({ photoreal: true, engine: "trial:wan26f", resume: {} }), /trial:wan26f/);
  assert.match(leanRefusal({ photoreal: true, engine: "kling3", resume: { ckClips: ["/data/renders/a.mp4"] } }), /already begun/);
  assert.match(leanRefusal({ photoreal: true, engine: "kling3", resume: {}, chosen: "kling3" }), /picked kling3/);
  assert.equal(leanRefusal({ photoreal: true, engine: "kling3", resume: {}, chosen: "kling4" }), "");
  for (const o of [{ seedsOnly: true }, { photoreal: false }, { engine: "veo" }, { resume: { ckMasters: masters, ckClips: ["x.mp4"] } }, { cast: [{ name: "Sam", faceUrl: "/renders/upload.jpg" }] }, { cast: [{ name: "Howl", faceUrl: "/avatars/howl_0.jpg", kind: "monster" }] }]) {
    // (LEAN_CUSTOM off: a creature goes to today's engine — with it, an operator's Howl is an element: tests/lean-custom-1214.test.ts)
    const s = stand({ admin: true, env: { LEAN_CUSTOM: "off" } });
    assert.equal(await leanFilm(film(o as Partial<LeanFilmIn>), s.deps), null, JSON.stringify(o));
    assert.equal(s.asked.length, 0);
  }
});

test("an invented person and a stock actor: only the stock actor is an element; the invented one is spoken for by name", async () => {
  const s = stand({ admin: true });
  const scenes: LeanScriptShot[] = [
    { visual: "Valentina hands the old patient a cup of water.", caption: "VALENTINA: Small sips, there you go.", where: "a dim hospital patient room", feel: "tender" },
    { visual: "The old patient grips her wrist.", caption: "AGNES: You should not have come back tonight.", where: "a dim hospital patient room", feel: "urgent, frightened" },
  ];
  const f = film({ treatment: { scenes }, cast: [{ name: "Valentina", faceUrl: "/avatars/valentina_0.jpg" }, { name: "Agnes" }], resume: {} });
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  const body = s.asked[0].body;
  assert.equal((body.elements as unknown[]).length, 1);
  const shots = body.multi_prompt as Array<{ prompt: string }>;
  // (said TO the other one in the call — Valentina's element; frightened: no smile)
  assert.match(shots[1].prompt, /AGNES, urgent, frightened, no smile, says to @Element1: "You should not have come back tonight\."/);
});

/* ---- a scene split into parts carries on from where it was left (2026-12-06 — the owner: "i seen a bad transition in
 * there": part 2 of "Fluent Till Monday" opened on the scene's FIRST picture and morphed into where part 1 had ended) ---- */
import { continuedFrom } from "../app/lib/lean-scenes.ts";

test("continuedFrom: a part after the first carries on from the part before it; a first part or another scene from nothing", () => {
  const calls = [{ scene: 0, part: 0 }, { scene: 0, part: 1 }, { scene: 1, part: 0 }, { scene: 0, part: 2 }];
  assert.equal(continuedFrom(calls, 0), -1);
  assert.equal(continuedFrom(calls, 1), 0);
  assert.equal(continuedFrom(calls, 2), -1);
  assert.equal(continuedFrom(calls, 3), 1);
  assert.equal(continuedFrom(calls, 9), -1);
});

test("a split scene: part 2 is asked only once part 1 is done, and starts on part 1's LAST FRAME — not the place's first picture", async (t) => {
  // (the waiting and the order, as before 12-19; WHICH frame a take may start on is lean-whole-shot.test.ts → startsOn)
  process.env.LEAN_CARRY_SAME = "off";
  t.after(() => { delete process.env.LEAN_CARRY_SAME; });
  // one scene long enough to be split: the twelfth film's shots, all in its first place
  const one = TWELFTH.map((s) => ({ ...s, where: TWELFTH[0].where }));
  const longer = [...one, ...one.map((s) => ({ ...s }))];
  const s = stand({ admin: true });
  const order: string[] = [];
  const submit = s.deps.submit;
  s.deps.submit = async (m, b) => { order.push(`submit:${String(b.start_image_url).split("/").pop()}`); return submit(m, b); };
  const poll = s.deps.poll;
  s.deps.poll = async (m, rid, ms) => { order.push(`done:${rid}`); return poll(m, rid, ms); };
  s.deps.lastFrame = async (clip) => `/renders/${path.basename(clip).replace(/\.mp4$/, "")}-last.jpg`;
  const f = film({ treatment: { title: "Split", scenes: longer, cast: ["VALENTINA, a nurse", "JAMAL, a nurse"] } });
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  assert.ok(s.asked.length >= 2, `split into ${s.asked.length} calls`);
  assert.equal(s.asked[0].body.start_image_url, undefined, "the first part: no first frame — the place is @Image1");
  for (let k = 1; k < s.asked.length; k++) assert.equal(s.asked[k].body.start_image_url, `${BASE}/renders/rid-${k}-last.jpg`, `part ${k + 1} on part ${k}'s last frame`);
  assert.equal((s.asked[0].body.image_urls as string[])[0], `${BASE}/renders/tm-master-0.jpg`, "the first part has the place as @Image1");
  // (…and every later part has the frame it starts on as @Image1 too — Kling 4 opened on a start picture only when it was not
  //  contradicted by the empty room: the bench of 12-19, "Dryer Nine". LEAN_START_IS_PLACE=off: the place, as before.)
  for (let k = 1; k < s.asked.length; k++) assert.equal((s.asked[k].body.image_urls as string[])[0], `${BASE}/renders/rid-${k}-last.jpg`, `part ${k + 1}: its start frame is its @Image1`);
  assert.ok(order.indexOf("done:rid-1") < order.indexOf("submit:rid-1-last.jpg"), order.join(" "));
  assert.ok(s.logs.some((l) => /starts where 1\.1 ended/.test(l)));
});

test("no last frame (it cannot be taken, or no way to take it): the part starts on the place's picture, as before", async () => {
  const one = TWELFTH.map((s) => ({ ...s, where: TWELFTH[0].where }));
  const longer = [...one, ...one.map((s) => ({ ...s }))];
  const s = stand({ admin: true });
  s.deps.lastFrame = async () => { throw new Error("ffmpeg said no"); };
  assert.equal(await leanFilm(film({ treatment: { title: "Split", scenes: longer, cast: ["VALENTINA, a nurse", "JAMAL, a nurse"] } }), s.deps), "asset-lean-1");
  assert.ok(s.asked.length >= 2);
  assert.ok(s.asked.every((a) => a.body.start_image_url === undefined && (a.body.image_urls as string[])[0] === `${BASE}/renders/tm-master-0.jpg`));
  assert.ok(s.logs.some((l) => /no last frame/.test(l)));
});

/* ---- THE WRITER'S OTHER PEOPLE GET A FACE (2026-12-06 — the owner: "generate the reference face of them before shipping to
 * video"; "We need accuracy") ---- */
import { leanFiguresOf, figureId, FIGURES_MAX } from "../app/lib/lean-scenes.ts";

test("leanFiguresOf: the writer's extra PEOPLE after the cast — never the maker's own, an animal, a creature — in horror too, but never its thing", () => {
  const people = [{ name: "Mei", id: "mei" }, { name: "Omar", id: "omar" }];
  const cast = ["MEI, a gentle woman", "OMAR, a warm man", "THE CLIENT, a silver-haired man in his sixties in a charcoal suit", "BISCUIT, a scruffy terrier dog", "THE BOSS, a woman in her fifties, grey bob, navy blazer", "THE INTERN, a lanky man of twenty"];
  const f = leanFiguresOf(cast, people, "comedy");
  assert.deepEqual(f.map((x) => x.name), ["THE CLIENT", "BISCUIT", "THE BOSS", "THE INTERN"], "at most FIGURES_MAX, in order; the dog is drawn as a dog");
  assert.equal(FIGURES_MAX, 4);
  assert.equal(f[0].look, "a silver-haired man in his sixties in a charcoal suit");
  assert.equal(f[0].id, figureId("THE CLIENT"));
  assert.equal(figureId("THE CLIENT"), "fig-client");
  assert.deepEqual(leanFiguresOf(["ALI, a boy of nine in a school shirt", "SARA, a girl of seven", "THE FIGURE, a tall pale woman in black", "THE STRANGER, a hooded man"], [], "horror").map((x) => x.name), ["ALI", "SARA"], "a father, two kids: yes — horror's figure stays half-seen");
  assert.deepEqual(leanFiguresOf(["THE GHOST, a pale shape in a nightgown"], people, "comedy"), []);
  assert.deepEqual(leanFiguresOf(["THE CLIENT"], people, "comedy"), [], "no look, no face");
  assert.deepEqual(leanFiguresOf(undefined, people, "comedy"), []);
});

test("a writer-cast person is drawn ONCE, handed to Kling as an element (their portrait), kept for a restart; no face = by name, as before", async () => {
  const scenes: LeanScriptShot[] = [
    { visual: "Valentina waits at the desk.", caption: "VALENTINA: He's late.", where: TWELFTH[0].where },
    { visual: "The client steps in and offers Valentina his hand.", caption: "JAMAL: That's him.", where: TWELFTH[0].where, beat: "two" },
  ];
  const s = stand({ admin: true });
  const drawn: string[] = [];
  s.deps.drawPortrait = async (look) => { drawn.push(look); return "/renders/face-client.jpg"; };
  const f = film({ template: { key: "comedy", name: "Comedy Film", sceneHint: "an office" }, treatment: { title: "T", scenes, cast: ["VALENTINA, a nurse", "JAMAL, a nurse", "THE CLIENT, a silver-haired man in his sixties in a charcoal suit"] } });
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  assert.deepEqual(drawn, ["a silver-haired man in his sixties in a charcoal suit"]);
  const els = s.asked[0].body.elements as Array<{ frontal_image_url: string; reference_image_urls: string[]; voice_id?: string }>;
  const client = els.find((e) => e.frontal_image_url === `${BASE}/renders/face-client.jpg`);
  assert.ok(client, "the client is an element");
  assert.deepEqual(client!.reference_image_urls, [`${BASE}/renders/face-client.jpg`]);
  assert.equal(client!.voice_id, undefined, "they never speak");
  const shots = s.asked[0].body.multi_prompt as Array<{ prompt: string }>;
  // (with the client's look at his first mention — "@Element3 (a silver-haired man…) steps in", never "the @Element3": lean-scenes.ts → tagger)
  assert.ok(shots.some((x) => /@Element\d \([^)]*\) steps in/.test(x.prompt)) && !shots.some((x) => /\bthe @Element/i.test(x.prompt)), shots.map((x) => x.prompt).join("\n"));
  const kept = lastLean(f);
  assert.deepEqual(kept.faces, { "fig-client": "/renders/face-client.jpg" });
  // a restart: the kept face, nothing drawn again
  const again = stand({ admin: true, kept: { ckLean: JSON.stringify({ ...kept, calls: {} }) } });
  const drawn2: string[] = [];
  again.deps.drawPortrait = async (look) => { drawn2.push(look); return "/renders/other.jpg"; };
  await leanFilm(film({ template: { key: "comedy", name: "Comedy Film", sceneHint: "an office" }, treatment: { title: "T", scenes, cast: ["VALENTINA, a nurse", "JAMAL, a nurse", "THE CLIENT, a silver-haired man in his sixties in a charcoal suit"] } }), again.deps);
  assert.deepEqual(drawn2, []);
  // no face could be drawn: spoken for by name, the film still made lean
  const none = stand({ admin: true });
  none.deps.drawPortrait = async () => null;
  assert.equal(await leanFilm(film({ template: { key: "comedy", name: "Comedy Film", sceneHint: "an office" }, treatment: { title: "T", scenes, cast: ["VALENTINA, a nurse", "JAMAL, a nurse", "THE CLIENT, a silver-haired man in his sixties in a charcoal suit"] } }), none.deps), "asset-lean-1");
  assert.ok((none.asked[0].body.elements as unknown[]).length === 2);
  assert.ok(none.logs.some((l) => /THE CLIENT: no face/.test(l)));
});

test("the length asked reaches the calls: treatment.targetSeconds stretches the shots (never an insert, never past 8 s), each call still within 30 s", async () => {
  const durations = async (targetSeconds?: number) => {
    const s = stand({ admin: true });
    await leanFilm(film({ treatment: { title: "The Pillow's Secret", scenes: TWELFTH, cast: ["VALENTINA, a nurse", "JAMAL, a nurse"], ...(targetSeconds ? { targetSeconds } : {}) } }), s.deps);
    return s.asked.map((a) => ({ total: Number(a.body.duration), shots: (a.body.multi_prompt as Array<{ duration: number }>).map((x) => x.duration) }));
  };
  // no length given: the script's 13 shots at the lean pace (59 s) — the twelfth already runs 69 s, so as written
  const plain = await durations();
  assert.equal(plain.reduce((n, c) => n + c.total, 0), 69);
  // 120 s asked: every shot but the two inserts gets at most a second more (69 + 11 = 80) — never padded with dead air
  //  ("Hit It Again", 2026-12-07); the writer fills a length with lines. Split into calls of ≤ 30 s.
  const long = await durations(120);
  assert.equal(long.reduce((n, c) => n + c.total, 0), 80);
  for (const c of long) {
    assert.ok(c.total <= 30, String(c.total));
    assert.equal(c.shots.reduce((a, b) => a + b, 0), c.total);
    assert.ok(c.shots.every((d) => d <= 8), c.shots.join(","));
  }
  assert.equal(long.flatMap((c) => c.shots).filter((d) => d === 3).length, 2, "the two inserts keep their 3 s");
});

test("faces drawn at Start (treatment.faces — shown on the storyboard) are the film's: nothing drawn again at render", async () => {
  const scenes: LeanScriptShot[] = [
    { visual: "Valentina waits at the desk.", caption: "VALENTINA: He's late.", where: TWELFTH[0].where },
    { visual: "The client steps in and offers Valentina his hand.", caption: "JAMAL: That's him.", where: TWELFTH[0].where, beat: "two" },
  ];
  const s = stand({ admin: true });
  const drawn: string[] = [];
  s.deps.drawPortrait = async (look) => { drawn.push(look); return "/renders/other.jpg"; };
  const f = film({ template: { key: "comedy", name: "Comedy Film", sceneHint: "an office" }, treatment: { title: "T", scenes, cast: ["VALENTINA, a nurse", "JAMAL, a nurse", "THE CLIENT, a silver-haired man in his sixties in a charcoal suit"], faces: { "fig-client": "/renders/start-face.jpg" } } });
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  assert.deepEqual(drawn, [], "the Start face is used");
  const els = s.asked[0].body.elements as Array<{ frontal_image_url: string }>;
  assert.ok(els.some((e) => e.frontal_image_url === `${BASE}/renders/start-face.jpg`));
});

/* ---- WHERE A LEAN FILM IS, for the Archive card (2026-12-07 — "UI improvements… simplification and accuracy") ---- */
import { leanStage, LEAN_CALL_SECONDS, LEAN_FINISH_SECONDS } from "../app/lib/lean-scenes.server.ts";

test("leanStage: 'Filming part n of N', then 'Finishing'; its own estimate; nothing for a film that is not lean or failed", () => {
  assert.equal(leanStage(undefined), null);
  assert.equal(leanStage(JSON.stringify({ places: {}, calls: {} })), null, "no total kept: not said");
  const two = (calls: Record<string, { rid?: string; clip?: string }>) => JSON.stringify({ places: {}, calls, total: 2 });
  assert.deepEqual(leanStage(two({})), { stage: "Filming part 1 of 2", typicalSec: LEAN_FINISH_SECONDS + 2 * LEAN_CALL_SECONDS });
  assert.equal(leanStage(two({ "0.0": { rid: "a", clip: "/x.mp4" }, "0.1": { rid: "b" } }))!.stage, "Filming part 2 of 2");
  assert.equal(leanStage(two({ "0.0": { rid: "a", clip: "/x.mp4" }, "0.1": { rid: "b", clip: "/y.mp4" } }))!.stage, "Finishing: sound and joins");
  assert.equal(leanStage(JSON.stringify({ places: {}, calls: {}, total: 2, failed: "boom" })), null);
});

test("the engine keeps how many parts the film is; the Archive card says the stage and uses its estimate", async () => {
  const s = stand({ admin: true });
  const f = film();
  await leanFilm(f, s.deps);
  assert.equal(lastLean(f).total, 3);
  const page = fs.readFileSync(new URL("../app/routes/web.archive.tsx", import.meta.url), "utf8");
  assert.ok(page.includes('const lean = j.type === "GENERATE_VIDEO_AD" ? leanStage((p as { ckLean?: unknown }).ckLean) : null;'));
  assert.ok(page.includes("const etaSec = generating ? Math.round((lean ? lean.typicalSec : typical) - elapsedSec) : 0;"));
  assert.ok(page.includes('j.stage ? stageSaid(j.stage, t) : t("Rendering")'));
});

test("a writer-cast person a stock actor fits is PLAYED by them: their four element pictures, nothing drawn, their look in the words", async () => {
  const scenes: LeanScriptShot[] = [
    { visual: "Valentina waits at the desk.", caption: "VALENTINA: He's late.", where: TWELFTH[0].where },
    { visual: "The client steps in and offers Valentina his hand.", caption: "JAMAL: That's him.", where: TWELFTH[0].where, beat: "two" },
  ];
  const s = stand({ admin: true });
  const drawn: string[] = [];
  s.deps.drawPortrait = async (look) => { drawn.push(look); return "/renders/x.jpg"; };
  s.deps.stockRoster = async () => [
    { id: "andres", desc: "a warm Latino man in his mid fifties with laugh lines and silvering temples" },
    { id: "keiko", desc: "a poised East Asian woman in her early fifties with a chic silver bob" },
  ];
  const f = film({ template: { key: "comedy", name: "Comedy Film", sceneHint: "an office" }, treatment: { title: "T", scenes, cast: ["VALENTINA, a nurse", "JAMAL, a nurse", "THE CLIENT, a silver-haired man in his fifties in a charcoal suit"] } });
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  assert.deepEqual(drawn, [], "nothing drawn");
  const els = s.asked[0].body.elements as Array<{ frontal_image_url: string; reference_image_urls: string[] }>;
  const andres = els.find((e) => e.frontal_image_url.includes("/cast-elements/andres/front.jpg"));
  assert.ok(andres && andres.reference_image_urls.length === 3, "his four element pictures");
  const shots = s.asked[0].body.multi_prompt as Array<{ prompt: string }>;
  assert.ok(shots.some((x) => /\(a warm Latino man in his mid fifties/.test(x.prompt)), "his own look in the words");
  assert.ok(s.logs.some((l) => /THE CLIENT: played by our andres/.test(l)));
  // picked at Start (treatment.figureStock): that pick is the film's
  const t = stand({ admin: true });
  t.deps.stockRoster = s.deps.stockRoster;
  await leanFilm(film({ template: { key: "comedy", name: "Comedy Film", sceneHint: "an office" }, treatment: { title: "T", scenes, cast: ["VALENTINA, a nurse", "JAMAL, a nurse", "THE CLIENT, a silver-haired man in his fifties in a charcoal suit"], figureStock: { "fig-client": "keiko" } } }), t.deps);
  assert.ok((t.asked[0].body.elements as Array<{ frontal_image_url: string }>).some((e) => e.frontal_image_url.includes("/cast-elements/keiko/")));
});

test("a speaking third person with no face of their own is the writer's person, played by our actor (\"Fluent Through Omar\")", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../app/lib/lean-scenes.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("const castPeople = cast.people.filter((p) => !!p.id);"));
  assert.ok(src.includes("const figures = leanFiguresOf(o.treatment.cast, castPeople, o.template.key, "));
  const L = await import("../app/lib/lean-scenes.ts");
  const calls = L.leanCalls({ scenes: [{ caption: "THE CLIENT: Buongiorno.", visual: "THE CLIENT sits down across from Omar.", where: "an office" }], people: [{ name: "OMAR", id: "omar" }, { name: "THE CLIENT", id: "keiko", look: "wearing a burgundy jacket" }], targetSeconds: 5, genre: "comedy", topic: "x" });
  const words = calls.flatMap((c) => c.multiPrompt.map((p) => p.prompt)).join("\n");
  assert.ok(!/\bthe @Element/i.test(words), words);
});

test("no clock in the room's picture (the owner: \"The digital clock is counting down instead of holding time\")", async () => {
  const { noClock } = await import("../app/lib/lean-scenes.server.ts");
  assert.equal(noClock("Omar paces past the glass wall, muttering stiff Italian phrases while glancing at the digital wall clock reading 8:47."), "Omar paces past the glass wall, muttering stiff Italian phrases.");
  assert.equal(noClock("A digital wall clock reads 9:58."), "");
  assert.equal(noClock("an open-plan office with glass walls"), "an open-plan office with glass walls");
  const { CLOCKS_DIGITAL } = await import("../app/lib/natural-lines.ts");
  assert.match(CLOCKS_DIGITAL, /A CLOCK IS SEEN IN ONE SHOT ONLY: a close-up insert of it/);
});

test("everyone in a call is drawn into the place, dressed as the script says — the writer's people too (\"Fluent In Front Of Her\")", () => {
  const src = fs.readFileSync(new URL("../app/lib/lean-scenes.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("const faceUrl = (m?.faceUrl ? String(m.faceUrl) : \"\") || p2.face || (ELEMENT_CAST_IDS.includes(p2.id) ? elementFileUrl(\"\", p2.id, ELEMENT_PICTURES.front) : \"\");"));
  assert.ok(src.includes("const w = wearOf(people.find((p) => nameToken(p.name) === nameToken(String(m.name)))?.look || \"\");"));
});

test("THE PLACE IS DRAWN EMPTY by default — never the board's picture with the cast in it (\"why does the second Omar keep popping up\")", async () => {
  const s = stand({ admin: true, env: { LEAN_EMPTY_PLACE: "" } });
  const f = film({ resume: { ckMasters: masters } });
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  assert.equal(s.drawn.length, 2, "each place drawn once, though the board has pictures");
  for (const v of s.drawn) assert.match(v, /Nobody in the picture: the place is empty of people\./);
  // (…and the photograph words come right after — inside what the picture model is handed; 12-19)
  for (const v of s.drawn) assert.match(v, /It is a photograph of a real, ordinary/);
  assert.ok(!s.drawn.some((v) => /Valentina|Jamal/.test(v)), "no person's name in the place's words");
  assert.deepEqual(s.asked[0].body.image_urls, [`${BASE}/renders/lean-place-1.jpg`], "the empty room is @Image1, not the board's still");
  assert.ok(Object.keys(lastLean(f).places).every((k) => k.startsWith("empty:")), "kept apart from a board picture of the same place");
});

test("the film wears the board's outfit — the portrait's, never a sweater the writer named (rounds 25–28)", async () => {
  const s = stand({ admin: true, kept: { ckCastLooks: JSON.stringify({ jamal: "A man in his twenties with a full beard, wearing a dark blue t-shirt", valentina: "A woman with long black hair, wearing a dark green velvet blazer over layered pearl necklaces" }) } });
  await leanFilm(film({ chosen: "kling4", treatment: { title: "T", scenes: TWELFTH, cast: ["VALENTINA, a nurse wearing a red wool sweater", "JAMAL, a nurse wearing a cream knit sweater"] } } as never), s.deps);
  const all = JSON.stringify(s.asked.map((a) => a.body));
  assert.match(all, /dark blue t-shirt/);
  assert.match(all, /green velvet blazer/);
  assert.doesNotMatch(all, /cream knit sweater|red wool sweater/);
});

test("a take that fails in the queue is asked again ONCE, the same request — and the film is finished lean; never after 'stopped watching'", async () => {
  const s = stand({ admin: true, failPoll: (rid) => rid === "rid-2" });
  assert.equal(await leanFilm(film(), s.deps), "asset-lean-1");
  assert.equal(s.asked.length, 4, "three takes and the one asked again");
  assert.deepEqual(s.asked[3].body, s.asked[1].body, "the very same request");
  assert.ok(s.logs.some((l) => /scene 2 failed in the queue .* the same take asked again, once: rid-4/.test(l)));
  // (a render fal is still making is alive and paid for: never asked twice — the film goes back as before)
  const t = stand({ admin: true });
  const poll = t.deps.poll;
  t.deps.poll = (m, rid, ms) => (rid === "rid-2" ? Promise.reject(new Error("fal video rid-2: stopped watching — the render is still running")) : poll(m, rid, ms));
  assert.equal(await leanFilm(film(), t.deps), null);
  assert.equal(t.asked.length, 3, "nothing asked again");
  // (the way back)
  const off = stand({ admin: true, env: { LEAN_TAKE_RETRY: "off" }, failPoll: (rid) => rid === "rid-2" });
  process.env.LEAN_TAKE_RETRY = "off";
  try { assert.equal(await leanFilm(film(), off.deps), null); assert.equal(off.asked.length, 3); }
  finally { delete process.env.LEAN_TAKE_RETRY; }
});

test("A FAILED FINISH IS TRIED AGAIN WITH ITS OWN TAKES (12-20, the disk was full): every take back and on disk → the same takes are joined again and nothing is asked of Kling; a take gone, or LEAN_RETRY_FINISH=off → today's engine, as before", async () => {
  const calls = { "0.0": { rid: "old-1", clip: "/data/renders/old-1.mp4" }, "1.0": { rid: "old-2", clip: "/data/renders/old-2.mp4" }, "2.0": { rid: "old-3", clip: "/data/renders/old-3.mp4" } };
  const kept = JSON.stringify({ engine: "kling4", places: {}, calls, total: 3, failed: "the film could not be joined whole" });
  const s = stand({ admin: true, kept: { ckLean: kept } });
  const f = film();
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  assert.equal(s.asked.length, 0, "no take is bought again");
  assert.deepEqual(s.finished[0].rids, ["old-1", "old-2", "old-3"]);
  assert.ok(s.logs.some((l) => /all came back before it failed/.test(l)));
  assert.equal(lastLean(f).failed, undefined, "the run's record no longer says it failed");
  const gone = stand({ admin: true, kept: { ckLean: kept }, onDisk: (p) => !/old-2/.test(p) });
  assert.equal(await leanFilm(film(), gone.deps), null);
  assert.equal(gone.asked.length, 0);
  assert.ok(gone.logs.some((l) => /failed before/.test(l)));
  const off = stand({ admin: true, kept: { ckLean: kept }, env: { LEAN_RETRY_FINISH: "off" } });
  assert.equal(await leanFilm(film(), off.deps), null);
  assert.equal(off.asked.length, 0);
});

test("Wan that will not make a film hands it to Kling 4, once, with its places — and a restart goes on with Kling", async () => {
  const s = stand({ admin: true }), f = film({ chosen: "wan30720" });
  s.deps.kept = async (_j, key) => { const w = [...f.written].reverse().find((x) => key in x); return w ? String(w[key]) : undefined; };
  const poll = s.deps.poll;
  s.deps.poll = async (m, rid, ms) => { if (/wan/.test(m)) throw new Error("fal video " + rid + ": the input may contain a real person"); return poll(m, rid, ms); };
  assert.equal(await leanFilm(f, s.deps), "asset-lean-1");
  assert.ok(s.asked.some((a) => /wan/.test(a.model)) && s.asked.some((a) => /kling/.test(a.model)));
  assert.equal(s.asked.filter((a) => /kling/.test(a.model)).every((a) => a.body.resolution === "720p"), true, "the same size it was picked at");
  assert.equal(s.finished.length, 1);
  assert.equal(s.finished[0].engine.key, "kling4720");
  assert.ok(s.logs.some((l) => /the same film on Kling 4/.test(l)));
  assert.equal(lastLean(f).engine, "kling4720");
  const wanAsked = s.asked.filter((a) => /wan/.test(a.model)).length;
  await leanFilm(f, s.deps);
  assert.equal(s.asked.filter((a) => /wan/.test(a.model)).length, wanAsked, "never Wan again");
});
