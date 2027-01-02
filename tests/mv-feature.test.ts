/* A FEATURED VERSE — another cast member sings part of the song, in their own voice.
 *
 * The owner, 2026-11-21: "need a feature thing also (another cast member sings that part of the song in
 * their voice like real music)".
 *
 * The song is one track. A second take of it is re-voiced as the co-star, and the two are cross-faded so
 * the co-star's take is heard for their verse; in their performance scenes it is the co-star on camera.
 * These pin the rules that make that watchable:
 *   - a singer is HEARD only while they are SEEN singing: a co-star's voice is their own performance
 *     shot, nudged to a breath when one is close to the cut — and every cut scene is the artist's;
 *   - the music under the voices never dips, doubles or flutters at a hand-over;
 *   - a co-star's verse is one they are seen singing, and the artist still sings their own song;
 *   - the finished track is exactly the length that was picked. */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FEATURE_BARS_SECONDS, featureShare,
  ARTIST, FEATURE_MIN_SECONDS, HANDOVER_REACH, OCTAVE_MARGIN, SING_CENTRE, TYPICAL_LEAD_HZ,
  bestLag, defaultFeaturePlan, envelopeExpr, featureMixFilter, featureRoles, featuredIn, octaveShiftFor, pitchChangeOf, planIsSound, vocalGaps, voiceWindows, wordJoins,
  type Gap, HEARD_SPLIT_SEMITONES, heardPlan, voicedOnly,
} from "../app/lib/mv-feature.ts";
import { sceneCast, singerOf } from "../app/lib/mv-cast.ts";
import { sceneLineTimes } from "../app/lib/lyric-sync.ts";
import { SHOT_ROLES, defaultRole, editPlan, sceneCountFor, shotSlot, shotTimes, type ShotRole } from "../app/lib/mv-pace.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8");
const P: ShotRole = "perform", B: ShotRole = "broll";
const cadence = (n: number, sec: number): ShotRole[] => Array.from({ length: n }, (_, i) => defaultRole(i, n, sec));
/** a breath every `every` seconds from `from` */
const breaths = (from: number, to: number, every: number): Gap[] => { const out: Gap[] = []; for (let t = from; t < to; t += every) out.push({ t, gap: 0.4 }); return out; };

test("who sings a scene is a name — and a name nobody in the cast has is the artist", () => {
  const names = ["VALENTINA", "KEIKO"];
  assert.equal(singerOf({ singer: "KEIKO" }, names), 1);
  assert.equal(singerOf({ singer: "  keiko " }, names), 1, "however it is written");
  assert.equal(singerOf({ singer: "Valentina" }, names), 0);
  assert.equal(singerOf({}, names), -1);
  assert.equal(singerOf(undefined, names), -1);
  assert.equal(singerOf({ singer: "OMAR" }, names), -1, "the artist's own name, or anyone else's");
  assert.equal(singerOf({ singer: "KEIKO" }, []), -1);
  // only the co-stars a shot can hold can sing
  assert.equal(singerOf({ singer: "C3" }, ["A1", "B2", "C3"]), -1);
});

test("a co-star leads their own performance — alone unless the maker puts someone beside them", () => {
  const names = ["VALENTINA", "KEIKO"];
  // the artist's performance, as ever: the artist leads, every co-star beside them
  assert.deepEqual(sceneCast({ scene: { visual: "A rooftop" }, role: P, slot: 1, names }), { lead: -1, others: [0, 1] });
  // KEIKO's verse, her performance: she leads, and has the shot to herself
  assert.deepEqual(sceneCast({ scene: { visual: "A rooftop", singer: "KEIKO" }, role: P, slot: 3, names }), { lead: 1, others: [] });
  // …unless the maker put the artist (-1) and the other co-star beside her
  assert.deepEqual(sceneCast({ scene: { visual: "A rooftop", singer: "KEIKO" }, role: P, slot: 3, names, listed: [-1, 0] }), { lead: 1, others: [-1, 0] });
  // she is never beside herself
  assert.deepEqual(sceneCast({ scene: { singer: "KEIKO" }, role: P, slot: 3, names, listed: [1, 0, 1] }), { lead: 1, others: [0] });
  // a CUT SCENE has no singer on camera, whatever mark it carries: the artist's shot as always (and the
  // artist's voice — a co-star is heard only in a performance of their own)
  assert.deepEqual(sceneCast({ scene: { visual: "The skyline", singer: "KEIKO" }, role: B, slot: 0, names }), { lead: -1, others: [] });
  assert.deepEqual(sceneCast({ scene: { visual: "KEIKO walks the pier", singer: "KEIKO" }, role: B, slot: 5, names }), { lead: -1, others: [1] });
  // the maker's pick for an artist-led scene never lists the artist beside the artist, never more than two
  assert.deepEqual(sceneCast({ scene: {}, role: P, slot: 1, names, listed: [-1, 1] }), { lead: -1, others: [1] });
  assert.deepEqual(sceneCast({ scene: {}, role: P, slot: 1, names, listed: [] }), { lead: -1, others: [] }, "an empty pick is a pick: the artist alone");
  // the page and the pipeline ask the same question
  const ui = read("app", "routes", "web.film.tsx");
  const pipe = read("app", "lib", "music-video-pipeline.server.ts");
  assert.match(ui, /sceneCast\(\{ scene: sc, role, slot: shotSlot\(role, i\), names: castNamesAll \}\)/);
  assert.match(pipe, /const cast = sceneCast\(\{ scene: s, role: shot\.role, slot: shot\.slot, names: castNameList, listed: /);
  assert.match(pipe, /return sceneCast\(\{ scene: scenes\[i\], role: shot\.role, slot: shot\.slot, names: extraNames, listed: /);
});

test("the breaths in a song are the silences between its words", () => {
  const words = [{ start: 0.2, end: 0.6 }, { start: 0.65, end: 1.1 }, { start: 1.8, end: 2.2 }, { start: 2.25, end: 2.9 }, { start: 4.0, end: 4.4 }];
  const gaps = vocalGaps(words);
  assert.deepEqual(gaps.map((g) => Math.round(g.t * 100) / 100), [1.45, 3.45]);
  assert.ok(Math.abs(gaps[0].gap - 0.7) < 1e-9 && Math.abs(gaps[1].gap - 1.1) < 1e-9);
  // out of order, or with junk in it, it still reads
  assert.equal(vocalGaps([...words].reverse()).length, 2);
  assert.deepEqual(vocalGaps([]), []);
  assert.deepEqual(vocalGaps([{ start: NaN, end: 1 }, { start: 2, end: 1 }] as never), []);
  assert.equal(vocalGaps(words, 1.0).length, 1, "a longer breath can be asked for");
});

test("a co-star is heard while they are seen singing — and at no other time", () => {
  // 30 seconds fast: cut, PERFORM (artist), cut, PERFORM (co-star), cut, cut
  const roles: ShotRole[] = [B, P, B, P, B, B];
  const singers = [ARTIST, ARTIST, ARTIST, 0, ARTIST, ARTIST];
  // no breaths known: exactly their shot
  assert.deepEqual(voiceWindows({ singers, roles, D: 5 }), [{ who: 0, start: 15, end: 20 }]);
  // a breath close to the cut, on the cut-scene side, is taken — so nobody hands over mid-word…
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, gaps: [{ t: 14.7, gap: 0.4 }, { t: 20.3, gap: 0.4 }] }), [{ who: 0, start: 14.7, end: 20.3 }]);
  // …a breath further off than HANDOVER_REACH is not: the voice changes on the cut
  assert.equal(HANDOVER_REACH, 0.45);
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, gaps: [{ t: 11.7, gap: 0.5 }, { t: 13.9, gap: 0.5 }, { t: 21.0, gap: 0.5 }, { t: 27.8, gap: 0.5 }] }), [{ who: 0, start: 15, end: 20 }]);
  // …and one INSIDE their shot may only be a hair in: it is their mouth on screen
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, gaps: [{ t: 15.1, gap: 0.4 }, { t: 15.4, gap: 0.4 }, { t: 19.6, gap: 0.4 }, { t: 19.95, gap: 0.4 }] }), [{ who: 0, start: 15.1, end: 19.95 }]);

  // THE VIDEO ("Midnight Mile", 2026-11-22): the plan gave her the cut scene after her performance as
  // well, the change was aimed at where her written lines were sung, and the song — a little behind its
  // scenes — had breaths at 11.7 s and 27.8 s and few between. Her voice ran from 11.7 s to 27.8 s:
  // sixteen seconds, under five of them with her on screen. For the rest the picture was the ARTIST, on
  // a car and walking, his mouth moving — the owner: "the male singing some of the female lines".
  const thatPlan = [ARTIST, ARTIST, ARTIST, 0, 0, ARTIST];
  const thatSong = [{ t: 2.4, gap: 0.5 }, { t: 6.2, gap: 0.5 }, { t: 10.2, gap: 0.5 }, { t: 11.7, gap: 0.5 }, { t: 27.8, gap: 0.5 }];
  assert.deepEqual(voiceWindows({ singers: thatPlan, roles, D: 5, gaps: thatSong }), [{ who: 0, start: 15, end: 20 }], "her shot and only her shot — a cut scene marked as hers is still the artist's voice");

  // every length and pace, the verse dealt by rule: at every moment of every scene the voice heard is
  // the voice of whoever is SEEN singing — and in a cut scene it is always the artist's
  for (const s of [20, 30, 60, 90, 120]) for (const sec of [5, 10]) {
    const n = sceneCountFor(s, sec);
    const r = featureRoles(cadence(n, sec));
    for (const feat of [[0], [0, 1]]) {
      const plan = defaultFeaturePlan(r, sec, feat);
      for (const every of [0, 0.9, 1.7, 2.3, 4.1]) {
        const g = every ? breaths(0.4, s, every) : [];
        const wins = voiceWindows({ singers: plan, roles: r, D: sec, gaps: g });
        const voiceAt = (t: number): number => { const hit = wins.find((x) => t >= x.start && t < x.end); return hit ? hit.who : ARTIST; };
        r.forEach((role, i) => {
          const want = role === P ? plan[i] : ARTIST;
          // (a hand-over may sit up to HANDOVER_REACH into a cut scene, and only a hair into a performance)
          const pad = role === P ? 0.13 : HANDOVER_REACH + 0.01;
          for (let k = 0; k <= 10; k++) { const t = i * sec + pad + (k / 10) * (sec - 2 * pad); assert.equal(voiceAt(t), want, `${s}s/${sec}s feat=${feat} every=${every}: scene ${i} (${role}) at ${t.toFixed(2)}s`); }
        });
        // the stretches are in order, never overlap, and stay inside the song
        wins.forEach((x, k) => { assert.ok(x.start >= 0 && x.end <= s + 1e-9 && x.end - x.start > 0.25); if (k) assert.ok(x.start >= wins[k - 1].end - 1e-9); });
        // every featured co-star who has a performance is heard — for as long as they are seen, no longer
        for (const who of featuredIn(plan)) {
          const mine = wins.filter((x) => x.who === who);
          assert.ok(mine.length > 0, `${s}s/${sec}s: co-star ${who} has a verse and no voice`);
          const seen = plan.filter((w, i) => w === who && r[i] === P).length * sec;
          const heard = mine.reduce((a, x) => a + (x.end - x.start), 0);
          assert.ok(heard <= seen + 2 * HANDOVER_REACH * mine.length + 1e-9, `${s}s/${sec}s: co-star ${who} is heard for ${heard.toFixed(2)}s and seen for ${seen}s`);
        }
      }
    }
  }
});

test("where a scene's own lines are sung is read off the song", () => {
  const scenes = [
    { caption: "City lights are calling tonight" },
    { caption: "We keep driving / can't let go" },
    { caption: "" },
    { caption: "I keep circling back to your name" },
  ];
  // the song as heard: line 1 at 1 s, scene 2's two lines at 4 s and 6.5 s, scene 4's at 11 s
  const w = (word: string, start: number) => ({ word, start, end: start + 0.3 });
  const heard = [
    w("City", 1.0), w("lights", 1.4), w("are", 1.8), w("calling", 2.1), w("tonight", 2.6),
    w("We", 4.0), w("keep", 4.3), w("driving", 4.7),
    w("can't", 6.5), w("let", 6.9), w("go", 7.2),
    w("I", 11.0), w("keep", 11.3), w("circling", 11.6), w("back", 12.0), w("to", 12.3), w("your", 12.6), w("name", 12.9),
  ];
  const t = sceneLineTimes(scenes, heard);
  assert.deepEqual(t.map((x) => x.scene), [0, 1, 1, 3]);
  assert.ok(Math.abs(t[0].start - 1.0) < 1e-9 && Math.abs(t[0].end - 2.9) < 1e-9);
  assert.ok(Math.abs(t[3].start - 11.0) < 1e-9 && Math.abs(t[3].end - 13.2) < 1e-9);
  // a line the song never reached is absent, and the ones after it are still placed on their own scenes
  const cut = sceneLineTimes(scenes, heard.slice(0, 11));
  assert.deepEqual(cut.map((x) => x.scene), [0, 1, 1]);
  assert.deepEqual(sceneLineTimes(scenes, []), []);
  assert.deepEqual(sceneLineTimes([], heard), []);
  // …but where a co-star's WRITTEN lines fell no longer steers whose voice is heard: the voice follows
  // the picture (a song that ran behind its scenes had pulled her voice over eleven seconds of the artist)
  const pipe = read("app", "lib", "music-video-pipeline.server.ts");
  assert.doesNotMatch(pipe, /sceneLineTimes/);
  assert.match(pipe, /const windows = voiceWindows\(\{ singers: o\.singers, roles: o\.roles, D: o\.D, gaps, joins, shots: o\.shots \}\);/);
});

test("with no breath to be found the voice changes exactly on the cut", () => {
  const roles: ShotRole[] = [P, B, P, B];
  // (the cut scene after their performance is marked theirs here, as plans once were: it is not heard)
  assert.deepEqual(voiceWindows({ singers: [ARTIST, ARTIST, 0, 0], roles, D: 5 }), [{ who: 0, start: 10, end: 15 }]);
  // two performances back to back (a 20-second video of ten-second scenes): each mouth is on screen
  // right up to the cut, so the voice changes ON it — a breath 0.4 s off is too far, one a hair off is not
  assert.deepEqual(voiceWindows({ singers: [ARTIST, 0], roles: [P, P], D: 10, gaps: [{ t: 9.6, gap: 0.5 }, { t: 13, gap: 0.5 }] }), [{ who: 0, start: 10, end: 20 }]);
  assert.deepEqual(voiceWindows({ singers: [ARTIST, 0], roles: [P, P], D: 10, gaps: [{ t: 9.92, gap: 0.3 }] }), [{ who: 0, start: 9.92, end: 20 }]);
  // nobody featured → nothing to mix
  assert.deepEqual(voiceWindows({ singers: [ARTIST, ARTIST], roles: [P, B], D: 10 }), []);
  // a co-star marked on everything is still heard only in the performance
  assert.deepEqual(voiceWindows({ singers: [1, 1], roles: [P, B], D: 10 }), [{ who: 1, start: 0, end: 10 }]);
  assert.deepEqual(voiceWindows({ singers: [1, 1], roles: [B, B], D: 10 }), [], "heard, never seen: not heard");
  assert.deepEqual(voiceWindows({ singers: [], roles: [], D: 10 }), []);
  // two co-stars, one performance after the other
  const two = voiceWindows({ singers: [ARTIST, ARTIST, 0, 0, 1, 1, ARTIST, ARTIST], roles: [B, P, B, P, P, B, P, B], D: 5 });
  assert.deepEqual(two, [{ who: 0, start: 15, end: 20 }, { who: 1, start: 20, end: 25 }]);
  // a co-star with two performances in a row has them both
  assert.deepEqual(voiceWindows({ singers: [ARTIST, ARTIST, 0, 0, ARTIST], roles: [B, P, P, P, B], D: 5 }), [{ who: 0, start: 10, end: 20 }]);
});

test("a video with a featured verse has two performances, and the verse is one the co-star is seen singing", () => {
  assert.equal(FEATURE_MIN_SECONDS, 20);
  // five scenes and up already have them: the director's cadence stands
  for (const n of [5, 6, 8, 12, 24]) assert.deepEqual(featureRoles(cadence(n, 5)), cadence(n, 5));
  // a shorter video is dealt its own
  assert.deepEqual(featureRoles(cadence(2, 10)), [P, P]);
  assert.deepEqual(featureRoles(cadence(3, 10)), [P, B, P], "the slow 30-second cadence has ONE performance");
  assert.deepEqual(featureRoles(cadence(4, 5)), [P, B, P, B]);
  assert.deepEqual(featureRoles([P]), [P]);

  // the verse, dealt by rule
  assert.deepEqual(defaultFeaturePlan([P, P], 10, [0]), [ARTIST, 0]);
  assert.deepEqual(defaultFeaturePlan([P, B, P], 10, [0]), [ARTIST, ARTIST, 0]);
  assert.deepEqual(defaultFeaturePlan([P, B, P, B], 5, [0]), [ARTIST, ARTIST, 0, ARTIST]);
  // 30 seconds fast: the co-star takes the second performance — and ONLY the performance. (The cut
  // scene after it used to be theirs too: their voice then played over whoever that cut scene showed.)
  assert.deepEqual(defaultFeaturePlan(cadence(6, 5), 5, [0]), [ARTIST, ARTIST, ARTIST, 0, ARTIST, ARTIST]);
  // two co-stars each get a performance of their own when there are enough
  const p8 = defaultFeaturePlan(cadence(8, 5), 5, [0, 1]);
  assert.deepEqual(p8, [ARTIST, ARTIST, ARTIST, 0, ARTIST, ARTIST, 1, ARTIST]);
  // nothing the rule deals is ever a cut scene
  for (const n of [4, 5, 6, 8, 12, 24]) { const r = featureRoles(cadence(n, 5)); defaultFeaturePlan(r, 5, [0, 1]).forEach((w, i) => { if (w >= 0) assert.equal(r[i], P, `${n} scenes: scene ${i}`); }); }
  // too short to share, or nobody asked: the artist sings it all
  assert.deepEqual(defaultFeaturePlan([P, B], 5, [0]), [ARTIST, ARTIST]);
  assert.deepEqual(defaultFeaturePlan([P], 10, [0]), [ARTIST]);
  assert.deepEqual(defaultFeaturePlan(cadence(6, 5), 5, []), Array(6).fill(ARTIST));
  // every length and pace on offer from 20 seconds: the artist opens, every co-star is seen singing
  for (const s of [20, 30, 60, 90, 120]) for (const sec of [5, 10]) {
    const r = featureRoles(cadence(sceneCountFor(s, sec), sec));
    const plan = defaultFeaturePlan(r, sec, [0]);
    assert.ok(planIsSound(plan, r), `${s}s/${sec}s`);
    assert.equal(plan[r.indexOf(P)], ARTIST, `${s}s/${sec}s: the artist sings the first performance`);
    assert.ok(plan.filter((w) => w === 0).length <= Math.max(2, Math.ceil(plan.length / 2)), "the verse does not swallow the song");
  }
  // a plan is only sound when the co-star has a performance in it, and the artist still has one
  assert.equal(planIsSound([ARTIST, 0, ARTIST], [P, B, P]), false, "heard, never seen");
  assert.equal(planIsSound([0, 0, 0], [P, B, P]), false, "the artist has no song left");
  assert.equal(planIsSound([ARTIST, ARTIST, ARTIST], [P, B, P]), false, "nobody featured");
  assert.equal(planIsSound([ARTIST, 0, 0], [P, B, P]), true);
  assert.deepEqual(featuredIn([ARTIST, 1, 0, 1, ARTIST]), [0, 1]);
});

test("the two takes are faded so they always add up to one song", () => {
  // a ramp centred on each edge; none at the very start or end
  assert.equal(envelopeExpr([{ start: 10, end: 20 }], 30), "clip((t-9.94)/0.12,0,1)*clip((20.06-t)/0.12,0,1)");
  assert.equal(envelopeExpr([{ start: 0, end: 20 }], 30), "clip((20.06-t)/0.12,0,1)");
  assert.equal(envelopeExpr([{ start: 10, end: 30 }], 30), "clip((t-9.94)/0.12,0,1)");
  assert.equal(envelopeExpr([{ start: 0, end: 30 }], 30), "1");
  assert.equal(envelopeExpr([], 30), "0");
  assert.match(envelopeExpr([{ start: 5, end: 8 }, { start: 15, end: 18 }], 30), /^min\(1,.*\+.*\)$/);
  // worked out by hand: at any moment the co-star's level and the lead's (1 − it) add up to 1
  const env = (t: number, a: number, b: number, f = 0.12) => Math.max(0, Math.min(1, (t - (a - f / 2)) / f)) * Math.max(0, Math.min(1, ((b + f / 2) - t) / f));
  for (const t of [0, 9.9, 9.94, 9.97, 10, 10.03, 10.06, 15, 19.94, 20, 20.06, 25]) {
    const e = env(t, 10, 20);
    assert.ok(e >= 0 && e <= 1);
    assert.ok(Math.abs(e + Math.max(0, 1 - e) - 1) < 1e-12);
  }
  assert.ok(Math.abs(env(10, 10, 20) - 0.5) < 1e-9, "half and half exactly on the hand-over");
  // the graph: every take to one format, small frames so the ramp is a ramp, summed without re-levelling
  const g = featureMixFilter([[{ start: 10, end: 20 }]], 30);
  assert.match(g, /^\[0:a\]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,asetnsamples=n=256:p=0,volume='max\(0,1-\(clip\(/);
  assert.match(g, /\[1:a\]aresample=44100,.*volume='clip\(\(t-9\.94\)\/0\.12,0,1\)\*clip\(\(20\.06-t\)\/0\.12,0,1\)':eval=frame\[m1\]/);
  assert.match(g, /\[m0\]\[m1\]amix=inputs=2:normalize=0:dropout_transition=0\[a\]$/);
  assert.match(featureMixFilter([[{ start: 5, end: 10 }], [{ start: 20, end: 25 }]], 30), /\[m0\]\[m1\]\[m2\]amix=inputs=3:normalize=0/);
});

test("ffmpeg makes that mix: the co-star's take for their verse, the lead's everywhere else, to the length", { skip: spawnSync("ffmpeg", ["-version"]).status !== 0 && "ffmpeg is not on this machine" }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mvfeat-"));
  try {
    const total = 12;
    const lead = path.join(dir, "lead.mp3"), take = path.join(dir, "take.mp3"), out = path.join(dir, "out.mp3"), raw = path.join(dir, "out.f32");
    // two "takes" that can be told apart by ear and by arithmetic: a 440 Hz tone and an 880 Hz one
    // (ffmpeg's sine source is an eighth of full scale: ×4 makes each a tone of amplitude 0.5)
    for (const [f, hz] of [[lead, 440], [take, 880]] as const) {
      assert.equal(spawnSync("ffmpeg", ["-y", "-f", "lavfi", "-i", `sine=frequency=${hz}:sample_rate=44100:duration=${total}`, "-af", "volume=4", "-ac", "2", "-c:a", "libmp3lame", "-q:a", "2", f], { encoding: "utf8" }).status, 0);
    }
    const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", lead, "-i", take, "-filter_complex", featureMixFilter([[{ start: 4, end: 8 }]], total), "-map", "[a]", "-t", String(total), "-c:a", "libmp3lame", "-q:a", "2", out], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr.slice(-300));
    const dur = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], { encoding: "utf8" }).stdout.trim());
    assert.ok(Math.abs(dur - total) < 0.1, `the mix is ${dur}s, not ${total}s`);
    assert.equal(spawnSync("ffmpeg", ["-y", "-i", out, "-ac", "1", "-ar", "8000", "-f", "f32le", raw], { encoding: "utf8" }).status, 0);
    const buf = fs.readFileSync(raw);
    const pcm = new Float32Array(buf.byteLength >> 2);
    for (let i = 0; i < pcm.length; i++) pcm[i] = buf.readFloatLE(i * 4);
    /** how much of a tone is in [from, to) seconds (Goertzel) */
    const tone = (hz: number, from: number, to: number): number => {
      const a = Math.round(from * 8000), b = Math.min(pcm.length, Math.round(to * 8000));
      const w = (2 * Math.PI * hz) / 8000, c = 2 * Math.cos(w);
      let s1 = 0, s2 = 0;
      for (let i = a; i < b; i++) { const s0 = pcm[i] + c * s1 - s2; s2 = s1; s1 = s0; }
      return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)) / Math.max(1, b - a);
    };
    // before and after the verse: the lead's take, none of the co-star's
    for (const [a, b] of [[1, 3], [9, 11]]) { assert.ok(tone(440, a, b) > 0.1, `lead at ${a}s`); assert.ok(tone(880, a, b) < 0.01, `co-star's take leaks at ${a}s`); }
    // inside it: the co-star's, none of the lead's
    assert.ok(tone(880, 5, 7) > 0.1, "the co-star's take is heard in their verse");
    assert.ok(tone(440, 5, 7) < 0.01, "the lead's take leaks into the verse");
    // and the level never dips or doubles: as loud inside as outside
    assert.ok(Math.abs(tone(880, 5, 7) - tone(440, 1, 3)) < 0.03);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("the co-star's verse is sung where the song is — moved an octave only when that is clearly their range", () => {
  // MEASURED 2026-11-22 on six finished videos: the engine's lead vocal sat at 247–281 Hz in five of
  // them (418 in one), men and women alike. The first cut moved a woman's verse on a man's song UP an
  // octave — to over 500 Hz.
  for (const hz of [247, 261, 276, 281]) {
    assert.equal(octaveShiftFor(hz, "f"), 0, `a woman's verse at ${hz} Hz stays where it is`);
    assert.equal(octaveShiftFor(hz, "m"), -12, `a man's verse at ${hz} Hz comes down an octave to his own range`);
  }
  // a genuinely low lead (a deep rap voice) → a woman's verse goes up
  assert.equal(octaveShiftFor(125, "f"), 12);
  assert.equal(octaveShiftFor(125, "m"), 0);
  // a high lead → a man's verse comes down; a woman's stays (a near-tie never moves it)
  assert.equal(octaveShiftFor(418, "m"), -12);
  assert.equal(octaveShiftFor(418, "f"), 0);
  assert.equal(octaveShiftFor(560, "f"), -12, "…until it is clearly out of her range");
  // the pitch could not be read → what the engine usually sings at
  assert.equal(TYPICAL_LEAD_HZ, 265);
  assert.equal(octaveShiftFor(null, "f"), octaveShiftFor(TYPICAL_LEAD_HZ, "f"));
  assert.equal(octaveShiftFor(undefined, "m"), octaveShiftFor(TYPICAL_LEAD_HZ, "m"));
  assert.equal(octaveShiftFor(0, "f"), 0);
  // not knowing who is singing is no reason to move anything
  assert.equal(octaveShiftFor(265, undefined), 0);
  // every move lands nearer the singer's own range than staying would have
  for (const who of ["m", "f"] as const) for (let hz = 90; hz <= 700; hz += 7) {
    const s = octaveShiftFor(hz, who);
    const off = (x: number) => Math.abs(Math.log2((hz * Math.pow(2, x / 12)) / SING_CENTRE[who]));
    if (s !== 0) assert.ok(off(s) < off(0) - OCTAVE_MARGIN + 1e-9, `${who} at ${hz} Hz moved ${s}`);
    else assert.ok(Math.min(off(-12), off(12)) >= off(0) - OCTAVE_MARGIN - 1e-9, `${who} at ${hz} Hz should have moved`);
  }
  // the re-voice model's two settings are simply an octave up and an octave down
  assert.equal(pitchChangeOf(12), "male-to-female");
  assert.equal(pitchChangeOf(-12), "female-to-male");
  assert.equal(pitchChangeOf(0), "no-change");
  const voice = read("app", "lib", "singing-voice.server.ts");
  assert.match(voice, /pitchChange\?: "no-change" \| "male-to-female" \| "female-to-male"/);
  assert.match(voice, /pitch_change: pitchChange, output_format: "mp3",/);
  // the lead's own-voice cover and a spoken line are untouched: they never pass it
  assert.match(voice, /const pitchChange = opts\.pitchChange === "male-to-female" \|\| opts\.pitchChange === "female-to-male" \? opts\.pitchChange : "no-change";/);
});

test("a take that came back a few hundredths of a second off is found, and a take that did not is left alone", () => {
  const sr = 2000, n = sr * 8;
  // a "song": a few tones and a beat — something with a shape to line up
  const song = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    song[i] = 0.4 * Math.sin(2 * Math.PI * 110 * t) + 0.3 * Math.sin(2 * Math.PI * 173 * t * (1 + 0.1 * Math.sin(t))) + ((i % 900) < 40 ? 0.8 : 0) * Math.sin(2 * Math.PI * 60 * t);
  }
  const shifted = (lagSamples: number): Float32Array => { const out = new Float32Array(n); for (let i = 0; i < n; i++) { const j = i - lagSamples; out[i] = j >= 0 && j < n ? song[j] : 0; } return out; };
  // 35 ms late, 20 ms early
  assert.ok(Math.abs(bestLag(song, shifted(70), sr) - 0.035) <= 0.001);
  assert.ok(Math.abs(bestLag(song, shifted(-40), sr) - -0.02) <= 0.001);
  // in step already
  assert.equal(bestLag(song, shifted(0), sr), 0);
  // too little to compare, or silence: nothing moves
  assert.equal(bestLag(new Float32Array(100), new Float32Array(100), sr), 0);
  assert.equal(bestLag(new Float32Array(n), new Float32Array(n), sr), 0);
});

test("the co-star's verse is dealt before the song is written, said scene by scene, and filmed to the same plan", () => {
  const engine = read("app", "lib", "film-engine.server.ts");
  const fn = engine.slice(engine.indexOf("export async function previewFilmTreatment"), engine.indexOf("// ---- Assembly"));
  // a scene can carry who sings it
  assert.match(engine, /singer\?: string;/);
  // (…and, since 2026-11-26, a told story's scene the character's MOVE it shows, after it — SPEC-S16, tests/character-mark.test.ts)
  assert.match(engine, /tone: \{ type: "string" \}, singer: \{ type: "string" \}, move: \{ type: "string" \} \},/);
  // only a picked co-star, only in a video long enough to share
  assert.match(fn, /const askedFeat = tmpl\.lipSyncSinger && videoSecs >= FEATURE_MIN_SECONDS/);
  // (…and, 2026-12-31, a song the maker BROUGHT is dealt the voices heard on it instead: heardPlan — tested below)
  assert.match(fn, /const featured = heard\?\.split \? askedFeat\.slice\(0, 1\) : askedFeat;/);
  assert.match(fn, /castList\.filter\(\(n\) => \(opts\.featureNames \|\| \[\]\)\.some\(/);
  // the roles are dealt so the co-star has a performance of their own
  assert.match(fn, /return featured\.length \? featureRoles\(cadence\) : cadence;/);
  // what the writer is told
  assert.match(fn, /A FEATURED VERSE — \$\{featNames\} \$\{featured\.length === 1 \? "sings" : "each sing"\} part of this song, like a featured artist on a real record\./);
  // WHICH scenes are the verse is not left to the writer (2026-11-22: asked to "give them two or three
  // scenes in a row", a sheet came back with the co-star's performance written into the last cut scene
  // and the artist singing in the scene the rule then dealt to her — the pictures were written to one
  // plan and filmed to another). The plan is dealt first and said in the shot list, line by line…
  assert.match(fn, /const featPlan: number\[\] = heard\?\.split \? heard\.singers : featured\.length \? defaultFeaturePlan\(roles, sceneSec, featured\.map\(\(n\) => castList\.indexOf\(n\)\)\) : \[\];/);
  assert.match(fn, /PERFORMANCE — \$\{who\}'S VERSE: \$\{who\} sings straight to camera, ALONE in the shot \(the artist is not in it\); "singer": "\$\{who\}"/);
  // …and it is a PERFORMANCE of theirs, never a cut scene: they are heard only while they are seen singing
  assert.match(fn, /const who = roles\[i\] === "perform" && featPlan\[i\] >= 0 \? castList\[featPlan\[i\]\] : "";/);
  assert.doesNotMatch(fn, /VERSE goes on over it/);
  assert.match(fn, /The scene marked "…'S VERSE" in the shot list IS that verse: set "singer" to their exact name in it and in no other scene\./);
  assert.match(fn, /Its lyric lines are THEIR words, in their own voice: their side of the story, answering the artist — a complete thought that starts and ends inside that one scene, because they are heard only while they are on screen\./);
  assert.match(fn, /End the title with "\(feat\. \$\{featNames\}\)"/);
  assert.doesNotMatch(fn, /two or three scenes in a row/);
  // …and "only the artist ever sings" is still what every other video is told
  assert.match(fn, /WHO DOES WHAT — only the ARTIST ever sings\./);
  // …and the SAME rule decides who sings each scene afterwards, whatever marks came back
  assert.match(fn, /const singers: number\[\] = heardOut\?\.split \? heardOut\.singers : featured\.length \? defaultFeaturePlan\(outRoles, sceneSec, featIdx\) : list\.map\(\(\) => -1\);/);
  assert.doesNotMatch(fn, /planIsSound\(singers, outRoles\)/);
  assert.match(fn, /\.\.\.\(featured\.length && singers\[i\] >= 0 \? \{ singer: castList\[singers\[i\]\] \} : \{\}\),/);
  // the plan the writer is given for the usual six scenes: the artist opens and has the first
  // performance; the co-star has the second performance — and nothing else
  const roles = featureRoles(Array.from({ length: 6 }, (_, i) => defaultRole(i, 6, 5)));
  assert.deepEqual(defaultFeaturePlan(roles, 5, [1]), [-1, -1, -1, 1, -1, -1]);
  // one world: a night video never cuts to daylight (the same sheet set its last scene "sunlit")
  assert.match(fn, /but ONE WORLD: the same time of day and the same kind of light in every scene \(a night video never cuts to daylight\), said in each VISUAL/);
});

test("the render: the verse is re-voiced and mixed, the co-star leads their shot, and a failure costs nothing", () => {
  const pipe = read("app", "lib", "music-video-pipeline.server.ts");
  const gen = pipe.slice(pipe.indexOf("export async function generateMusicVideo"));
  const mix = pipe.slice(pipe.indexOf("async function mixFeaturedVoices"), pipe.indexOf("export async function generateMusicVideo"));
  // who sings each scene comes off the scenes; the mix runs on the FINISHED lead track
  assert.match(gen, /let singers = scenes\.map\(\(s\) => singerOf\(s, extraNames\)\);/);
  assert.ok(gen.indexOf("fitSongToLength(songPath, targetLen)") < gen.indexOf("mixFeaturedVoices({"), "the song is fit to length before the verse is mixed");
  assert.ok(gen.indexOf("ckSongVoice") < gen.indexOf("mixFeaturedVoices({"), "the artist's own voice goes on first");
  assert.ok(gen.indexOf("mixFeaturedVoices({") < gen.indexOf("sliceAudio(songPath, i * D, D)"), "the lip-sync hears the finished track");
  // a co-star with no voice is not made up: the artist sings their scenes
  assert.match(gen, /\.filter\(\(f\) => f\.voiceId\);/);
  // it can fail without costing the render, and is not done twice on a resume
  assert.match(gen, /if \(resume\.ckSongFeat && fs\.existsSync\(resume\.ckSongFeat\)\) \{ songPath = resume\.ckSongFeat;/);
  assert.match(gen, /await ckpt\(\{ ckSongFeat: songPath, ckFeatNames: mixed\.names\.join\("\|"\) \}\);/);
  assert.match(gen, /featured verse could not be made/);
  const queue = read("app", "lib", "job-queue.server.ts");
  assert.match(queue, /ckSongFeat: payload\.ckSongFeat as string \| undefined,/);
  assert.match(queue, /featureVoices: Array\.isArray\(payload\.filmFeatureVoices\)/);
  // the mix: breaths → stretches → each co-star's take (their model, an octave if need be, levelled,
  // lined up) → one track of exactly the song's length
  assert.match(mix, /const heard = wordsFromWhisperx\(await repPoll\(await createWhisperx\(songUrl, null\)/);
  assert.match(mix, /gaps = vocalGaps\(heard\);/);
  assert.match(mix, /const windows = voiceWindows\(\{ singers: o\.singers, roles: o\.roles, D: o\.D, gaps, joins, shots: o\.shots \}\);/);
  // …and it says where it put each voice (there are no logs to read on the host without the owner's sign-in)
  assert.match(mix, /console\.log\(`\[musicvideo\] featured voice: /);
  assert.match(mix, /const model = await ensureVoiceModel\(f\.voiceId, o\.base, \{ pitch: f\.speechPitch \}\);/);
  // …asked for with the vocal a little lower, so the take keeps the balance of the song it is cut into
  assert.match(mix, /coverSongInVoice\(songUrl, model\.url, \{ pitchChange: pitchChangeOf\(shift\), vocalsDb: FEATURE_VOCAL_TRIM_DB \}\)/);
  // …the octave coming from where the song's vocal sits in THEIR stretches, read off the mix
  assert.match(mix, /const leadHz = \(await songVocalPitch\(o\.songPath, mine\)\) \?\? \(await songVocalPitch\(o\.songPath, \[\{ start: 0, end: total \}\]\)\);/);
  assert.match(mix, /const shift = octaveShiftFor\(leadHz, f\.gender\);/);
  assert.match(pipe, /"-af", "highpass=f=180,lowpass=f=1200", "-ac", "1", "-ar", "16000", "-f", "s16le", raw\]/);
  assert.match(mix, /matchLoudness\(covered, o\.songPath\)/);
  assert.match(mix, /alignTake\(o\.songPath, level\)/);
  assert.match(mix, /featureMixFilter\(takes\.map\(\(t\) => windows\.filter\(\(w\) => w\.who === t\.who\)\), total\)/);
  assert.match(mix, /Math\.abs\(ffprobeDuration\(out\) - total\) > 0\.6/);
  // not hearing the words is no failure — the voice then changes on the scene
  assert.match(mix, /catch \(e\) \{ console\.error\(`\[musicvideo\] could not hear the words for the featured verse/);
  // a prop is the artist's: a co-star's own shot has none, in the storyboard and the render alike
  assert.match(pipe, /return !!shot\.propOk && !\(shot\.role === "perform" && singerOf\(scenes\[i\], castNames\) >= 0\);/);
  // (…and the render deals them again when a featured scene has moved to its line — featureMoves, 2026-12-31)
  assert.equal(pipe.split("placeProps(scenes, propList, D,").length - 1, 3, "one rule for the storyboard and the render");
  // what was made is recorded
  assert.ok(gen.includes("...(featuredNames.length ? { featured: featuredNames, "), "who sang a verse is kept with the finished video");
});

test("the page: a co-star is given a verse with one tap, and their voice must be theirs to use", () => {
  const ui = read("app", "routes", "web.film.tsx");
  // one tap on the co-star; only a co-star with a voice of their own; not in a video too short to share
  assert.match(ui, /const \[featPick, setFeatPick\] = useState<string\[\]>\(\[\]\);/);
  assert.match(ui, /const singable = castExtra\.filter\(\(m\) => canSingImg\(m\.img\) && !!\(m\.name \|\| ""\)\.trim\(\)\);/);
  // the page knows only WHETHER someone can sing, and says only WHO — never a voice id
  assert.match(ui, /sing: builtInCanSing\(a\),/);
  assert.match(ui, /const featureJson = JSON\.stringify\(featured\.map\(\(m\) => \(\{ name: m\.name\.trim\(\) \}\)\)\);/);
  assert.doesNotMatch(ui, /voiceOfImg/);
  assert.match(ui, /const tooShortToFeature = mvSceneCount \* mvSceneSec < FEATURE_MIN_SECONDS;/);
  assert.match(ui, /className=\{`mm-castmem-feat\$\{featPick\.includes\(m\.img\) \? " on" : ""\}`\}/);
  // a different singer is a different song: the words and the pictures start over
  assert.match(ui, /\[artistPick, castExtra\.map\(\(m\) => m\.img\)\.join\(","\), featKey\]/);
  // (…and so is a different LOOK for anyone, now the wardrobe is locked — tests/mv-cast.test.ts)
  assert.ok(ui.includes("songSource, filmSongUrl, artistPick, mvAspect, featKey, JSON.stringify(outfits), "));
  // it rides with the song request, the storyboard request and the render
  for (const intent of ["previewFilmTreatment", "previewFilmScenes"]) {
    const at = ui.indexOf(`{ intent: "${intent}"`);
    assert.match(ui.slice(at, at + 900), /filmFeature: featureJson/, intent);
  }
  assert.match(ui, /<input type="hidden" name="filmFeature" value=\{featureAllJson\} \/>/);
  // the storyboard says who sings each scene, and lets the maker change it
  assert.match(ui, /className="mm-sc-chip mm-chip-av mm-chip-lead mm-chip-sings"/);
  // (…STAGED in the scene's Cast editor like everything else in it — tests/mv-cast.test.ts)
  assert.match(ui, /const stageSceneSinger = \(i: number, name: string\) => \{/);
  assert.ok(!ui.includes("setSceneSinger("), "nothing draws the scene again the moment a singer is tapped");
  assert.match(ui, /\.\.\.\(leadRef \? \{ sceneLeadRef: leadRef \} : \{\}\)/);
  // THE ACTION: whose voice it is, is decided on the server from the co-star's own picture — never from
  // an id the page sends — and the singer must be one of this video's co-stars
  const act = ui.slice(ui.indexOf("let filmFeatureVoices"), ui.indexOf("let filmFeatureVoices") + 900);
  assert.match(act, /for \(const m of filmCastExtra\) \{/);
  assert.match(act, /if \(!asked\.some\(\(f\) => nameTok\(f\.name\) === nameTok\(m\.name\)\)\) continue;/);
  assert.match(act, /const v = await singVoiceForImg\(shop\.id, m\.img\);/);
  assert.match(ui, /\.\.\.\(filmFeatureVoices\.length \? \{ filmFeatureVoices \} : \{\}\),/);
  const parse = ui.slice(ui.indexOf("function parseFeature"), ui.indexOf("function parseFeature") + 600);
  assert.doesNotMatch(parse, /voiceId/, "a voice id sent by the page is not even read");
  // WHOSE voice: a built-in presenter's is the one they were cast with (or the one this shop gave them),
  // one of the shop's own presenters' is the one picked for them, and a character voice is not a singing voice
  const voices = read("app", "lib", "mv-voices.server.ts");
  assert.match(voices, /const own = \(await stockVoicesFor\(shopId\)\)\[a\.id\];/);
  assert.match(voices, /const cast = castFor\(a\);/);
  assert.match(voices, /\{ voiceId: cast\.voice, pitch: cast\.pitch \|\| 0, gender: a\.gender \}/);
  assert.match(voices, /\(await customCastFor\(shopId\)\)\.find\(\(c\) => !!c\.img && bare\(c\.img\) === bare\(img\)\)/);
  assert.equal(voices.split("isCharacterVoice(").length - 1, 4, "every way to a voice refuses a character voice");
  // a built-in presenter's picture is recognised whatever origin or cache-buster it carries
  const builtIn = /^\/avatars\/([a-z0-9-]+)_\d+\.(?:jpe?g|png|webp)$/i;
  const bare = (u: string) => u.split("?")[0].split("#")[0].replace(/^https?:\/\/[^/]+/i, "");
  assert.equal(builtIn.exec(bare("/avatars/keiko_0.jpg?v=3"))?.[1], "keiko");
  assert.equal(builtIn.exec(bare("https://easymodeapp.com/avatars/omar_2.jpg"))?.[1], "omar");
  assert.equal(builtIn.exec(bare("/renders/custom-abc_0.jpg")), null);
  assert.ok(voices.includes(String(builtIn).slice(1, String(builtIn).lastIndexOf("/"))), "the test's pattern is the module's");
  // THE VOICE MODEL: a built-in presenter's designed voice lives on another account and is read there,
  // at the pitch they are cast at — and that pitch is part of which model it is
  const sv = read("app", "lib", "singing-voice.server.ts");
  assert.match(sv, /if \(voiceId\.startsWith\("ttv-"\)\) \{\s+const \{ falTts \} = await import\("\.\/fal-video\.server"\);/);
  assert.match(sv, /const key = voiceKey\(pitch \? `\$\{vid\}@p\$\{pitch\}` : vid\);/);
  assert.match(sv, /export async function ensureVoiceModel\(voiceId: string, base: string, opts: \{ pitch\?: number \} = \{\}\)/);
  // a scene that is still off after the check is flagged on the still itself
  // (a told story's pictures are flagged the same way since 2026-11-23: tests/story-cast.test.ts)
  assert.match(ui, /const flagged = \(isMv \|\| narrated\) && !!seeds && \(\(seeds\.faults \|\| \[\]\)\[i\] \|\| 0\) > 0 && rerollingScene !== i;/);
  // a writer error no longer leaves the button stuck on "Building the scenes"
  assert.match(ui, /else if \(treatmentFetcher\.data\?\.error\) \{ setChainToScenes\(false\);/);
  // the slots the page frames a scene with are the pipeline's
  for (let i = 0; i < 12; i++) assert.equal(SHOT_ROLES[shotSlot(P, i)], P);
});

test("two voices is a switch the maker turns on — co-stars in the video never sing by themselves", () => {
  // The owner, 2026-11-22: "multiple presenter clips should not mean automatic feature (two voices song)
  // needs to be toggle". It never was automatic — every test video he was sent had it turned on — but the
  // control was a small pill on each co-star that read as part of having one. It is a labelled switch now.
  const ui = read("app", "routes", "web.film.tsx");
  // OFF to begin with, and nothing but the maker's tap turns it on
  assert.match(ui, /const \[featPick, setFeatPick\] = useState<string\[\]>\(\[\]\);/);
  assert.equal(ui.split("setFeatPick(").length - 1, 4, "the switch, and the who-sings pill — nothing else sets it (but a kept video, or a song from the Archive, being put back as it was: tests/mv-draft.test.ts, tests/mv-song-archive.test.ts)");
  assert.ok(ui.includes("setCastExtra(k.cast); setFeatPick(k.feat);"));
  assert.match(ui, /<button type="button" role="switch" aria-checked=\{featured\.length > 0\} className=\{`mm-twovoice\$\{featured\.length > 0 \? " on" : ""\}`\}/);
  assert.match(ui, /onClick=\{\(\) => setFeatPick\(featured\.length > 0 \? \[\] : \[singable\[0\]\.img\]\)\}/);
  // it says what each position means, with the names in it
  assert.match(ui, /t\("Off — \{star\} sings the whole song\. Turn on to give a co-star a verse\.", \{ star: artistName \|\| t\("The star"\) \}\)/);
  assert.match(ui, /t\("On — \{name\} sings one verse in their own voice, while they are on screen\. \{star\} sings the rest\."/);
  // only a co-star with a voice of their own can be given one; the pill that picks WHO shows once it is on
  assert.match(ui, /\{singable\.length > 0 && \(\s+<button type="button" role="switch"/);
  assert.match(ui, /\{featured\.length > 0 && singable\.length > 1 && canSingImg\(m\.img\)/);
  // every word of it is in every language the app speaks
  const dict = read("app", "lib", "ui-i18n-dict.ts");
  for (const k of ["Two voices", "Off — {star} sings the whole song. Turn on to give a co-star a verse.", "On — {name} sings one verse in their own voice, while they are on screen. {star} sings the rest."]) {
    assert.equal(dict.split(`\n  ${JSON.stringify(k)}:`).length - 1, 5, `"${k}" in es, fr, de, zh and ur`);
  }
  // with no co-star singing, the song has one voice: the writer keeps no "singer" mark and the render mixes nothing
  const engine = read("app", "lib", "film-engine.server.ts");
  assert.match(engine, /\.\.\.\(featured\.length && singers\[i\] >= 0 \? \{ singer: castList\[singers\[i\]\] \} : \{\}\),/);
  // a scene turned into a cut scene is nobody's to sing
  assert.match(ui, /const \{ singer: _drop, \.\.\.rest \} = s; return \{ \.\.\.rest, kind \};/);
  assert.doesNotMatch(ui, /mm-chip-voice/, "no cut scene is shown as a co-star's verse");
});

test("a cut scene's faces do not talk", () => {
  // "Midnight Mile", looked at five frames a second: on the parked car and walking the terrace the
  // artist's mouth opened and closed as if speaking — while the co-star's voice was the one singing.
  // The prompt already said every mouth stays closed. The model's negative prompt is where it listens.
  const pipe = read("app", "lib", "music-video-pipeline.server.ts");
  const gen = pipe.slice(pipe.indexOf("export async function generateMusicVideo"));
  assert.match(gen, /const quietFaces = shot\.role === "perform" \? "" : "talking, speaking, singing, lip sync, lips moving, mouth opening, open mouth, /);
  assert.match(gen, /generateAudio: false, \.\.\.\(picked && i2vModel === picked\.model \? \{ resolution: picked\.resolution \} : \{\}\), \.\.\.\(quietFaces \? \{ negativePrompt: quietFaces \} : \{\}\) \}\);/);
  // a performance is left alone: its mouth is re-driven to the song afterwards
  const fal = read("app", "lib", "fal-video-body.ts"); // where the request is built (tests/fal-video-body.test.ts)
  assert.match(fal, /negative_prompt: opts\.negativePrompt/);
});

test("the voice follows the cut the edit really makes, not the grid it was dealt on", () => {
  // "Midnight Mile": her shot was dealt 15–20 s; the paced edit, cutting on the beat, ran it 15.0–19.75
  const roles: ShotRole[] = [B, P, B, P, B, B];
  const singers = [ARTIST, ARTIST, ARTIST, 0, ARTIST, ARTIST];
  const shots = [null, { start: 5, end: 10 }, null, { start: 15.0, end: 19.75 }, null, null];
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, shots }), [{ who: 0, start: 15, end: 19.75 }]);
  // a breath just after the real cut is still taken; one that is only near the GRID line is not
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, shots, gaps: [{ t: 19.9, gap: 0.4 }] }), [{ who: 0, start: 15, end: 19.9 }]);
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, shots, gaps: [{ t: 20.4, gap: 0.4 }] }), [{ who: 0, start: 15, end: 19.75 }]);
  // a shot that starts late (the cut before it moved onto a beat) is not sung over before it starts
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, shots: [null, null, null, { start: 15.4, end: 20 }, null, null] }), [{ who: 0, start: 15.4, end: 20 }]);
  // junk, or no times for that scene: the grid
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, shots: [null, null, null, { start: NaN, end: 3 }, null, null] as never }), [{ who: 0, start: 15, end: 20 }]);
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, shots: [] }), [{ who: 0, start: 15, end: 20 }]);

  // WHEN a clip is on screen, read off a cut list
  assert.deepEqual(shotTimes([{ src: 0, start: 0, dur: 5 }, { src: 1, start: 0, dur: 5 }], 2), [{ start: 0, end: 5 }, { start: 5, end: 10 }]);
  // a performance that a cutaway interrupts is one stretch: the singer is heard through the cutaway
  assert.deepEqual(shotTimes([{ src: 0, start: 0, dur: 7.5 }, { src: 1, start: 3.75, dur: 2.5 }, { src: 0, start: 7.5, dur: 2.5 }, { src: 1, start: 0, dur: 10 }], 2)[0], { start: 0, end: 12.5 });
  assert.deepEqual(shotTimes([{ src: 1, start: 0, dur: 5 }], 3), [null, { start: 0, end: 5 }, null]);
  assert.deepEqual(shotTimes([], 2), [null, null]);
  // every length, pace and beat: a co-star's voice sits inside the stretch their own clip is on screen
  // (give or take the reach to a breath), and the edit that is timed is the edit that is made
  for (const s of [20, 30, 60, 120]) for (const sec of [5, 10]) for (const pace of ["slow", "medium", "fast"] as const) {
    const r = featureRoles(cadence(sceneCountFor(s, sec), sec));
    const plan = defaultFeaturePlan(r, sec, [0]);
    for (const bpm of [0, 88, 120]) {
      const beats: number[] = []; if (bpm) for (let t = 0.31; t < s; t += 60 / bpm) beats.push(t);
      const cuts = editPlan(r, sec, pace, beats);
      const shown = shotTimes(cuts, r.length);
      const wins = voiceWindows({ singers: plan, roles: r, D: sec, shots: shown });
      for (const w of wins) {
        const i = plan.findIndex((who, k) => who === w.who && r[k] === P && shown[k] && shown[k]!.start <= w.start + 1e-9 && shown[k]!.end >= w.end - 1e-9);
        assert.ok(i >= 0, `${s}s/${sec}s ${pace} ${bpm}bpm: the voice ${w.start.toFixed(2)}–${w.end.toFixed(2)} is not inside her shot ${JSON.stringify(shown)}`);
      }
      // (one stretch in a short video; in a minute or more, a stretch for each of her performances — featureShare, 2026-12-31)
      assert.ok(wins.length >= 1 && wins.length <= featureShare(r, sec, 1), `${s}s/${sec}s ${pace} ${bpm}bpm: ${wins.length} stretches`);
      if (s < 60) assert.equal(wins.length, 1, `${s}s/${sec}s ${pace} ${bpm}bpm`);
    }
  }
  // the pipeline works the edit out BEFORE the mix, from the same roles, pace and beats it cuts with after
  const pipe = read("app", "lib", "music-video-pipeline.server.ts");
  const gen = pipe.slice(pipe.indexOf("export async function generateMusicVideo"));
  assert.match(gen, /const beats: number\[\] = pace !== "slow" \? await songBeats\(songPath\) : \[\];/);
  assert.match(gen, /shots: shotTimes\(editPlan\(roles, D, pace, beats\), roles\.length\) \}\);/);
  assert.match(gen, /const onBeat = good\.length === scenes\.length && pace !== "slow" \? beats : \[\];/);
  assert.equal(gen.split("await songBeats(songPath)").length - 1, 1, "the beats are found once");
  assert.ok(gen.indexOf("await songBeats(songPath)") < gen.indexOf("mixFeaturedVoices({"), "before the verse is mixed");
});

test("with no breath in reach the voice changes between two words — a word is never split", () => {
  const roles: ShotRole[] = [B, P, B, P, B, B];
  const singers = [ARTIST, ARTIST, ARTIST, 0, ARTIST, ARTIST];
  // words run on without a breath across both cuts of her shot (15–20 s)
  const words = [{ start: 14.2, end: 14.75 }, { start: 14.78, end: 15.3 }, { start: 15.32, end: 15.8 }, { start: 19.1, end: 19.62 }, { start: 19.64, end: 20.4 }, { start: 20.42, end: 21 }];
  assert.deepEqual(vocalGaps(words).filter((g) => g.t > 14 && g.t < 16), [], "no breath near the cut in");
  const joins = wordJoins(words);
  assert.ok(joins.some((j) => Math.abs(j.t - 14.765) < 1e-6) && joins.some((j) => Math.abs(j.t - 19.63) < 1e-6));
  const [w] = voiceWindows({ singers, roles, D: 5, gaps: vocalGaps(words), joins });
  // in: the join 0.235 s before the cut (the cut-scene side reaches 0.45 s) — not 15.31, further into
  // her shot than a hair
  assert.ok(Math.abs(w.start - 14.765) < 1e-6, String(w.start));
  // out: nothing between words within a hair before the cut; 20.41 is 0.41 s after it, in reach
  assert.ok(Math.abs(w.end - 20.41) < 1e-6, String(w.end));
  // a real breath in reach still wins over a nearer join
  const [b] = voiceWindows({ singers, roles, D: 5, gaps: [{ t: 14.6, gap: 0.4 }], joins: [{ t: 14.9, gap: 0.02 }] });
  assert.equal(b.start, 14.6);
  // nothing between words in reach → exactly on the cut, as before
  assert.deepEqual(voiceWindows({ singers, roles, D: 5, gaps: [], joins: [{ t: 13.9, gap: 0 }, { t: 15.6, gap: 0 }, { t: 21, gap: 0 }] }), [{ who: 0, start: 15, end: 20 }]);
  // beside another singer's performance the reach is a hair on both sides
  assert.deepEqual(voiceWindows({ singers: [ARTIST, 0], roles: [P, P], D: 10, joins: [{ t: 9.7, gap: 0 }, { t: 10.3, gap: 0 }] }), [{ who: 0, start: 10, end: 20 }]);
  assert.deepEqual(voiceWindows({ singers: [ARTIST, 0], roles: [P, P], D: 10, joins: [{ t: 9.93, gap: 0 }] }), [{ who: 0, start: 9.93, end: 20 }]);
  const pipe = read("app", "lib", "music-video-pipeline.server.ts");
  assert.match(pipe, /gaps = vocalGaps\(heard\);\s+joins = wordJoins\(heard\);/);
});

test("a co-star's take is the WHOLE vocal in their voice — the cover is only the way back", () => {
  // (the real takes of two featured videos, 2026-11-22: the cover model converts what it takes for the
  //  lead and leaves "backing" vocals in the song's own voice — a second of that sat inside the
  //  co-star's own shot, and she mouthed the artist's line in his voice)
  const voice = read("app", "lib", "singing-voice.server.ts");
  const fn = voice.slice(voice.indexOf("export async function revoiceSongVocals"), voice.indexOf("/** Re-voice the SPEECH in a finished video clip"));
  assert.ok(fn.length > 400, "revoiceSongVocals is there");
  // our own split, two stems only: the vocal, and everything else
  assert.ok(voice.includes('const SPLIT_MODEL = "cjwbw/demucs";') && voice.includes('const VOICE_MODEL = "pseudoram/rvc-v2";'));
  assert.ok(voice.includes('createCommunity(SPLIT_MODEL, { audio: songUrl, stem: "vocals", output_format: "mp3" })'));
  assert.ok(voice.includes("export async function separateSong(songUrl: string): Promise<{ vocals: string; music: string }> {"));
  assert.ok(fn.includes("const { vocals: vocalsUrl, music: musicUrl } = await separateSong(songUrl);"));
  // the whole vocal goes to the voice model, plain voice-to-voice; an octave moves the vocal alone
  assert.ok(fn.includes('input_audio: vocalsUrl, rvc_model: "CUSTOM", custom_rvc_model_download_url: modelUrl, pitch_change: semitones, output_format: "mp3"'));
  assert.ok(fn.includes("const semitones = Math.max(-12, Math.min(12, Math.round(opts.semitones || 0)));"));
  // laid back over the untouched music as loud to the ear as the vocal it replaces (never more than 3 dB moved)
  assert.ok(fn.includes("const [was, is] = [await loudnessLufs(vocals), await loudnessLufs(voice)];"));
  assert.ok(fn.includes("const gain = was != null && is != null ? Math.max(-3, Math.min(3, Math.round((was - is) * 10) / 10)) : 0;"));
  assert.ok(fn.includes("amix=inputs=2:normalize=0:dropout_transition=0,apad[a]"));
  // any failure throws, so the caller can fall back
  assert.ok(voice.includes('throw new Error("[voice] the song could not be separated into vocal and music")'));
  assert.ok(fn.includes('throw new Error("[voice] the converted vocal came back without audio")'));

  const pipe = read("app", "lib", "music-video-pipeline.server.ts");
  const mix = pipe.slice(pipe.indexOf("async function mixFeaturedVoices"), pipe.indexOf("export async function generateMusicVideo"));
  const whole = mix.indexOf("covered = await revoiceSongVocals(songUrl, model.url, { semitones: shift, seconds: total });");
  const cover = mix.indexOf("covered = await coverSongInVoice(songUrl, model.url, { pitchChange: pitchChangeOf(shift), vocalsDb: FEATURE_VOCAL_TRIM_DB });");
  assert.ok(whole > 0 && cover > whole, "the whole vocal first, the cover in the catch after it");
  assert.match(mix.slice(whole, cover), /\} catch \(e\) \{\s+whole = false;/);
  // both routes are levelled to the song and lined up with it before they are cross-faded
  assert.ok(mix.includes("const level = await matchLoudness(covered, o.songPath);") && mix.includes("file: await alignTake(o.songPath, level), trained: model.trained, whole };"));
  // which way it was made is kept with the finished video
  assert.ok(mix.includes("whole: takes.every((t) => t.whole) };"));
  assert.ok(pipe.includes("featuredWhole = mixed.whole;"));
  assert.ok(pipe.includes('{ featured: featuredNames, ...(featuredWhole != null ? { featuredTake: featuredWhole ? "whole-vocal" : "cover" } : {}) }'));
});

/* ---------------------------------------------------------------- a song the maker brought: where the feature sings */
// The owner, 2026-12-31: "if customer brings song, it would need to judge voices for the parts to make sure they are sang
// properly" — and: "remember a certain song could have the same singer trying different octaves and tones also". So what is
// heard never decides there is a second singer; the maker does (a feature picked), and the listening only places them.
test("a brought song: a picked feature is seen singing the stretches a clear step from the artist's voice — and with no feature, an octave jump is still the artist", () => {
  const P = "perform" as const, B = "broll" as const;
  const cad = [P, B, P, B, P, B];
  // a man raps low (≈120 Hz), a woman sings the hook in scenes 3 and 4 (≈240 Hz: an octave up)
  const duet = [118, 122, 240, 236, 120, null];
  const withFeat = heardPlan(cad, duet, { artist: "m", feature: 0, featureGender: "f" });
  assert.equal(withFeat.split, true);
  assert.deepEqual(withFeat.other, [2, 3]);
  assert.deepEqual(withFeat.singers, [-1, -1, 0, -1, -1, -1], "she is seen singing her own stretch — its performance, not its cut scene");
  assert.deepEqual(withFeat.roles, cad, "the cadence already had a performance in her stretch");
  // NO FEATURE PICKED: the same sound is one singer changing octave — nothing moves, nothing becomes a cut scene
  const alone = heardPlan(cad, duet, { artist: "m" });
  assert.equal(alone.split, false);
  assert.deepEqual(alone.roles, cad);
  assert.ok(alone.singers.every((w) => w === -1) && alone.other.length === 0);
  // the artist is a WOMAN and the feature a man: hers is the high voice
  const hers = heardPlan(cad, duet, { artist: "f", feature: 0, featureGender: "m" });
  assert.deepEqual(hers.other, [0, 1, 4]);
  assert.deepEqual(hers.singers, [0, -1, -1, -1, 0, -1]);
  assert.equal(hers.roles[2], P, "the artist keeps a performance in a stretch of her own voice");
  // two of one gender (or a gender not known): the voice heard first is the artist's — the artist opens
  const same = heardPlan(cad, [240, 238, 120, 118, 242, 236], { artist: "m", feature: 0, featureGender: "m" });
  assert.deepEqual(same.other, [2, 3]);
  assert.deepEqual(heardPlan(cad, [240, 238, 120, 118, 242, 236], { artist: "m", feature: 0 }).other, [2, 3]);
  // her stretch has no performance in the cadence: the scene of hers nearest the middle becomes one
  const moved = heardPlan([P, B, B, B, P, B], [120, 118, 122, 240, 121, 119], { artist: "m", feature: 1, featureGender: "f" });
  assert.deepEqual(moved.roles, [P, B, B, P, P, B]);
  assert.deepEqual(moved.singers, [-1, -1, -1, 1, -1, -1]);
  // NO CLEAR STEP — a verse and a higher chorus are a few semitones; two voices alike read the same (measured 2026-12-31:
  // a test duet's two singers sat 281–287 Hz and 348–413 Hz, no gap of 7) — and too little to tell is not a split
  for (const one of [[200, 220, 250, 210, 245, 205], [286, 283, 351, 413, 281, null, 410, 410], [120, null, null, null, null, null], [null, null, null, null, null, null], []]) {
    const c = Array.from({ length: Math.max(one.length, 6) }, (_, i) => (i % 2 ? B : P));
    const r = heardPlan(c, one, { artist: "f", feature: 0, featureGender: "m" });
    assert.equal(r.split, false, JSON.stringify(one));
    assert.deepEqual(r.roles, c);
    assert.ok(r.singers.every((w) => w === -1) && r.other.length === 0);
  }
  assert.equal(HEARD_SPLIT_SEMITONES, 7);
  // a plan it makes is one the pipeline can film: both are seen singing (planIsSound)
  assert.ok(planIsSound(withFeat.singers, withFeat.roles) && planIsSound(hers.singers, hers.roles) && planIsSound(moved.singers, moved.roles));
  // AN INSTRUMENTAL BREAK still reads as a pitch (the bass) off a handful of frames: not sung (measured: 24 frames against 52–138)
  assert.deepEqual(voicedOnly([286, 283, 351, 413, 281, 104, 410, 410], [78, 52, 74, 84, 82, 24, 138, 101]), [286, 283, 351, 413, 281, null, 410, 410]);
  assert.deepEqual(voicedOnly([200, null], [0, 0]), [null, null]);
});

test("a brought song reaches the writer as a place for the picked feature, and is never re-voiced", () => {
  const eng = fs.readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(eng.includes("const brought = !!tmpl.lipSyncSinger && Array.isArray(opts.songHz) && askedFeat.length > 0;"), "only with a feature the maker picked");
  assert.ok(eng.includes("const featured = heard?.split ? askedFeat.slice(0, 1) : askedFeat;"), "no clear step: the feature keeps the plan a song of ours gets");
  assert.ok(eng.includes("const singers: number[] = heardOut?.split ? heardOut.singers : featured.length ? defaultFeaturePlan(outRoles, sceneSec, featIdx) : list.map(() => -1);"));
  const pipe = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(pipe.includes("if (featuredWho.length && !opts.songUrl) {"), "the featured verse is MADE only for a song we wrote");
  assert.ok(pipe.includes("return voicedOnly(out, counts);"));
  assert.ok(pipe.includes("...(opts.songUrl ? { songHz: await sceneVoiceHz(path.join(RENDERS(), path.basename(opts.songUrl.split(\"?\")[0])), N, D) } : {})"));
  const ui = fs.readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(ui.includes("...(tmpl?.lipSyncSinger && songSource === \"upload\" && filmSongUrl ? { filmSongUrl } : {}), filmGenre,"), "the scenes request carries the song");
  assert.ok(ui.includes("...(songFileOf(String(form.get(\"filmSongUrl\") || \"\")) ? { songUrl: `/renders/${songFileOf(String(form.get(\"filmSongUrl\") || \"\"))}` } : {})"), "only a song we stored is listened to");
  assert.ok(ui.includes("You can switch who sings any scene on the storyboard."));
});

test("a feature has bars: in a video of a minute or more a featured singer takes more than one performance", () => {
  // the owner, 2026-12-31: "give the features bars or lyrics to sing" — one five-second line is not a verse
  const P = "perform";
  for (const [secs, sec] of [[60, 5], [120, 5], [180, 5], [60, 10], [180, 10]] as const) {
    const r = featureRoles(cadence(sceneCountFor(secs, sec), sec));
    const performs = r.filter((x) => x === P).length;
    for (const feats of [[0], [0, 1]]) {
      const each = featureShare(r, sec, feats.length);
      const plan = defaultFeaturePlan(r, sec, feats);
      for (const who of feats) {
        const hers = plan.map((w, i) => (w === who ? i : -1)).filter((i) => i >= 0);
        // (a second featured singer finds no performance left in a video of six ten-second scenes — as before)
        assert.ok(hers.length >= (feats.length === 1 ? 1 : 0) && hers.length <= 4 && hers.length <= each, `${secs}s/${sec}s ${feats.length} featured: ${hers.length}`);
        assert.ok(hers.every((i) => r[i] === P), "a featured singer is heard only where she is seen singing");
      }
      const theirs = plan.filter((w) => w >= 0).length;
      assert.ok(theirs * 2 <= performs, `${secs}s/${sec}s: the artist keeps at least half of the performances (${theirs} of ${performs})`);
      assert.equal(plan[r.findIndex((x) => x === P)], -1, "the artist opens");
    }
  }
  const r60 = featureRoles(cadence(sceneCountFor(60, 5), 5));
  assert.equal(defaultFeaturePlan(r60, 5, [0]).filter((w) => w === 0).length, 2, "a minute, one feature: two performances");
  assert.equal(featureShare(featureRoles(cadence(sceneCountFor(30, 5), 5)), 5, 1), 1, "a short video: one, as before");
  assert.equal(featureShare(r60, 5, 0), 1);
  assert.equal(FEATURE_BARS_SECONDS, 60);
});

test("where a featured line is really sung: her scene changes places with the scene on screen while it is sung", async () => {
  // 2026-12-31, the bench's three-person rock song: the engine put a break in the middle — ADITI's line, dealt to
  // scene 7 (30–35 s), was sung at 42–46 s in the artist's voice, and her voice went on over the guitar break
  const { FEATURE_LINE_MATCH, featureMoves, lineSpan } = await import("../app/lib/mv-feature.ts");
  const say = (t0: number, line: string, per = 0.42) => line.split(" ").map((w, i) => ({ word: w, start: t0 + i * per, end: t0 + i * per + 0.3 }));
  const heard = [
    ...say(3.5, "mile marker 212 the engine coughs and quits"), ...say(8, "set list on the dash says we open with the loud one"),
    ...say(12.6, "hazard's blinking in time we're still on at nine"), ...say(15.6, "I'll carry my snare on foot just count me in"),
    ...say(39, "Didi's phone at 9% calling every cab"), ...say(42.4, "9% is plenty I already got us a ride"),
    ...say(46.5, "tail lights of a tow truck swinging round the bend"), ...say(52.6, "hazard's blinking in time we're still on at 9"),
  ];
  const hers = "Nine percent is plenty, I already got us a ride";
  const span = lineSpan(heard, hers, 32.5)!;
  assert.ok(span.score >= FEATURE_LINE_MATCH && Math.abs(span.start - 42.4) < 0.9, `found where it is sung: ${JSON.stringify(span)}`);
  const P = "perform" as const, B = "broll" as const;
  const roles = [B, P, B, P, B, B, P, B, B, P, B, P];
  const singers = [-1, -1, -1, 1, -1, -1, 0, -1, -1, -1, -1, -1];
  const captions = ["Mile marker two-twelve, the engine coughs and quits", "Setlist on the dash says we open with the loud one", "Hazards blinking in time / we're still on at nine",
    "I'll carry my snare on foot, just count me in", "Two hours of asphalt, one bar of signal left", "Aditi's phone at nine percent, calling every cab", hers,
    "Tail lights of a tow truck swinging round the bend", "Leave the van, take the gear, leave the pride", "Hazards blinking in time / we're still on at nine", "Hazards blinking in time", "We'll walk on late, but we walk on at nine"];
  const moves = featureMoves({ captions, singers, roles, D: 5, heard });
  assert.deepEqual(moves.map((m) => [m.who, m.from, m.to]), [[0, 6, 8]], "ADITI's scene 7 goes to scene 9, where her line is sung; DESMOND's is sung in its own scene and stays");
  // a hook sung twice: the stretch nearest her own scene
  const twice = [...say(10, "we're still on at nine tonight yeah"), ...say(40, "we're still on at nine tonight yeah")];
  assert.ok(Math.abs(lineSpan(twice, "we're still on at nine tonight", 42)!.start - 40) < 0.5);
  assert.ok(Math.abs(lineSpan(twice, "we're still on at nine tonight", 8)!.start - 10) < 0.5);
  // not found for sure: nothing moves
  assert.deepEqual(featureMoves({ captions, singers, roles, D: 5, heard: say(40, "something else entirely was sung here by nobody") }), []);
  assert.deepEqual(featureMoves({ captions, singers, roles, D: 5, heard: [] }), []);
  assert.equal(lineSpan(heard, "ok", 0), null, "two words are not a line");
  // never onto the artist's opening performance, never onto another featured singer's scene
  const early = [...say(5.2, "9% is plenty I already got us a ride")];
  assert.deepEqual(featureMoves({ captions, singers, roles, D: 5, heard: early }), [], "scene 2 is the artist's opening performance");
  const onHis = [...say(15.6, "9% is plenty I already got us a ride")];
  assert.deepEqual(featureMoves({ captions, singers, roles, D: 5, heard: onHis }), [], "scene 4 is DESMOND's");
  const pipe = read("app", "lib", "music-video-pipeline.server.ts");
  assert.ok(pipe.includes("[scenes[m.from], scenes[m.to]] = [scenes[m.to], scenes[m.from]];"), "the scenes change places…");
  assert.ok(pipe.includes("if (approvedImgs) [approvedImgs[m.from], approvedImgs[m.to]] = [approvedImgs[m.to], approvedImgs[m.from]];"), "…and the approved stills go with them");
  assert.ok(pipe.includes("scenes.forEach((s, i) => { s.kind = rolesNow[i]; });"), "a scene keeps its kind where it goes");
  assert.ok(pipe.indexOf("const moves = featureMoves(") < pipe.indexOf("const mixed = await mixFeaturedVoices("), "before the voices are mixed");
});

test("the star's own voice: a switch in the room, and whose voice it is is decided on the server", () => {
  const ui = read("app", "routes", "web.film.tsx");
  // the page asks; it never says which voice
  assert.ok(ui.includes(`{tmpl?.lipSyncSinger && singVoice && artistPick && songSource !== "upload" && <input type="hidden" name="filmSingVoice" value="1" />}`));
  assert.ok(ui.includes(`<button type="button" role="switch" aria-checked={singVoice} data-starvoice=""`), "the star's row under Who sings?");
  assert.ok(ui.includes(`{artistPick && songSource !== "upload" && canSingImg(artistPick) ? (`), "only a star who has a voice of their own, never over a brought song");
  const act = ui.slice(ui.indexOf(`const genSingVoice = ((form.get("filmSingVoice") as string) || "") === "1";`), ui.indexOf("// Pre-approved per-scene STILLS"));
  assert.ok(act.includes(`let genArtistVoiceId = "";`) && !act.includes(`form.get("filmArtistVoiceId")`), "an id the page sends is never used");
  assert.ok(act.includes(`const v = await (await import("../lib/mv-voices.server")).singVoiceForImg(shop.id, star); if (v) genArtistVoiceId = v.voiceId;`));
});

test("the star is fitted to their own octave too — only when clearly in the wrong one", async () => {
  const m = await import("../app/lib/mv-feature.ts");
  // 2026-12-31, measured on three bench songs' vocal tracks
  assert.equal(m.starOctaveShift(304, "m"), -12, "the rock: a man at 304 Hz, beside a woman at 334 — he comes down");
  assert.equal(m.starOctaveShift(199, "m"), 0, "the rap stays where it is");
  assert.equal(m.starOctaveShift(235, "m"), 0, "the R&B's verse stays");
  assert.equal(m.starOctaveShift(255, "m"), 0, "…a tenor is not 'the wrong octave'");
  assert.equal(m.starOctaveShift(275, "m"), -12);
  assert.equal(m.starOctaveShift(300, "f"), 0);
  assert.equal(m.starOctaveShift(334, "f"), 0);
  assert.equal(m.starOctaveShift(160, "f"), 12, "a woman handed a man's register goes up");
  assert.equal(m.starOctaveShift(200, "f"), 0);
  // a pitch that could not be read, or a star of no stated sex, moves nothing (a co-star's rule assumes 265 Hz — not this one)
  assert.equal(m.starOctaveShift(null, "m"), 0);
  assert.equal(m.starOctaveShift(304, undefined), 0);
  // the star's margin is wider than a co-star's: 250 Hz moves a featured man, not the star
  assert.equal(m.octaveShiftFor(250, "m"), -12);
  assert.ok(m.STAR_OCTAVE_MARGIN > m.OCTAVE_MARGIN);
  const pipe = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(pipe.includes("const starShift = starOctaveShift(leadHz, opts.artistGender);"));
  assert.ok(pipe.includes("let covered = await coverSongInVoice(hosted, model.url, { pitchChange: pitchChangeOf(starShift) });") && pipe.includes("const hosted = await hostRender(base, songPath);"));
  assert.ok(pipe.includes("const leadHz = opts.starOctave === false ? null : await songVocalPitch(songPath, [{ start: 0, end: targetLen }]);"), "the bench can leave it off, to hear both");
  // the co-stars' octave is measured AFTER the star's (on the song as the star now sings it), so a woman beside a lowered man goes back up
  assert.ok(pipe.indexOf("const starShift = starOctaveShift(") < pipe.indexOf("// WHERE EACH FEATURED LINE IS REALLY SUNG"), "the star is re-voiced before the featured verses are made");
  assert.equal(m.octaveShiftFor(152, "f"), 12);
  assert.equal(m.octaveShiftFor(152, "m"), 0);
});

test("the singer's grit is kept over a cast voice — every genre, at the strength the owner picked", async () => {
  // the owner's ears, 2026-12-31: "the first sample the voice has rasp and passion, raj version does not sound good" → "Rock 5 much better"
  const m = await import("../app/lib/mv-feature.ts");
  assert.deepEqual(m.gritLayer("rock"), { hz: 2500, gain: 0.8 });
  assert.deepEqual(m.gritLayer("Rock "), { hz: 2500, gain: 0.8 });
  // (pop and R&B were sent both ways — the air alone, and this: "Definitely better that way")
  for (const g of ["pop", "rap", "rnb", "country", "", undefined]) assert.deepEqual(m.gritLayer(g as string), { hz: 2500, gain: 0.8 }, String(g));
  assert.equal(m.gritFilter(m.gritLayer("rock")), "[1:a]highpass=f=2500:poles=2,volume=0.8[g];[0:a][g]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.97[o]");
  // a featured singer: the layer is heard ONLY in their stretches (outside them the song is the singer already)
  assert.equal(m.gritFilter(m.gritLayer("rock"), [{ start: 15, end: 20 }, { start: 29.8, end: 34.9 }]),
    "[1:a]highpass=f=2500:poles=2,volume=volume='if(between(t,15.00,20.00)+between(t,29.80,34.90),0.8,0)':eval=frame[g];[0:a][g]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.97[o]");
  assert.equal(m.gritFilter(m.gritLayer("pop"), []), m.gritFilter(m.gritLayer("pop")));
  assert.equal(m.gritFilter(m.gritLayer("pop"), [{ start: 5, end: 5 }, { start: NaN, end: 9 }]), m.gritFilter(m.gritLayer("pop")), "a stretch with no length is no stretch");
  const p = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(p.includes("  const sungPath = songPath;\n  if (opts.singVoice && opts.artistVoiceId) {"), "the song as the engine's own singer sang it is kept");
  assert.ok(p.includes("songPath = await keepGrit(await matchLoudness(covered, songPath), sungPath, base, genre);"), "over the star's whole vocal");
  assert.ok(p.includes("songPath = await keepGrit(mixed.path, sungPath, base, genre, mixed.windows);"), "and put back on a featured singer's stretches");
  const fn = p.slice(p.indexOf("async function keepGrit("), p.indexOf("/** OVER EARLY"));
  assert.ok(fn.includes("return mix;") && fn.includes("finally { if (stem) { try { fs.unlinkSync(stem); }"), "a failure keeps the cast voice as it came; the vocal track is cleared");
});

test("a featured verse gets the same count of lines as any other scene", () => {
  // heard 2026-12-31: a featured singer was written two lines for a five-second scene — her second line was sung after
  // the picture had cut away, in the artist's voice
  const eng = fs.readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(eng.includes("It gets the SAME count as any other scene (${perScene}) and not a line more: a verse that runs on is still being sung after the picture has cut away, and is finished in the artist's voice."));
  assert.ok(eng.indexOf("const perScene = fullSong") < eng.indexOf("It gets the SAME count as any other scene (${perScene})"), "the count is known before it is said");
});

test("the star's octave, stretch by stretch: a chorus the engine's singer took up an octave is sung in the star's own", async () => {
  // the owner's ears, 2026-12-31: "Fire accept for the country one" — the star, a man, at 150–220 Hz, and at 0:29–0:33 and
  // 0:37–0:39 at 280–430 Hz. These are that song's own half-second readings (the vocal track; null = could not tell).
  const m = await import("../app/lib/mv-feature.ts");
  const _ = null;
  const country: Array<number | null> = [_, _, _, _, _, _, _, _, 219, 186, 186, 219, 186, 215, 163, 152, _, _, 164, _, _, 179, 166, 164, _, _, 219, 217, 93, 148, _, _, _, _, _, _, _, 209, 221, 218, 164, 140, 136, _, _, _, _, _, _, _, 185, _, 126, _, _, _, _, _, 319, 369, 433, 368, 389, 372, 297, 287, 282, _, _, 147, 221, _, _, 220, 436, 367, 279, 279, 276, _, _, _, _, 219, 212, 186, 147, 146, 121, _, _, _, _, _, _, 222, 220, 165, 138, 136];
  assert.deepEqual(m.starOctaveStretches(country, "m", 0), [{ start: 29, end: 33.5, shift: -12 }, { start: 37, end: 39, shift: -12 }]);
  // nobody's sex known, or the star test switched off by an unreadable song: nothing moves
  assert.deepEqual(m.starOctaveStretches(country, undefined, 0), []);
  assert.deepEqual(m.starOctaveStretches([_, _, _], "m", 0), []);
  // A VOICE NEAR THE LINE IS NOT TWO OCTAVES: a rap that hovers at 230–275 Hz (the songs he called fire) is left whole
  const rap = Array.from({ length: 120 }, (_x, i) => 230 + ((i * 37) % 46));
  assert.deepEqual(m.starOctaveStretches(rap, "m", 0), []);
  // one high note (a second and a half) is singing, not a wrong octave; two seconds of it is a stretch
  const base = Array.from({ length: 40 }, () => 170 as number | null);
  const note = base.slice(); note[10] = 360; note[11] = 365; note[12] = 362;
  assert.deepEqual(m.starOctaveStretches(note, "m", 0), []);
  const run = note.slice(); run[13] = 358;
  assert.deepEqual(m.starOctaveStretches(run, "m", 0), [{ start: 5, end: 7, shift: -12 }]);
  // a breath inside it (up to a second) does not end it; a longer silence does
  const breath = base.slice(); [10, 11, 12, 15, 16, 17].forEach((i) => { breath[i] = 360; }); breath[13] = _; breath[14] = _;
  assert.deepEqual(m.starOctaveStretches(breath, "m", 0), [{ start: 5, end: 9, shift: -12 }]);
  const apart = base.slice(); [10, 11, 12, 16, 17, 18].forEach((i) => { apart[i] = 360; }); apart[13] = _; apart[14] = _; apart[15] = _;
  assert.deepEqual(m.starOctaveStretches(apart, "m", 0), []);
  // a woman's song that drops under her range for a verse comes UP there
  const her = Array.from({ length: 40 }, () => 300 as number | null); for (let i = 20; i < 28; i++) her[i] = 150;
  assert.deepEqual(m.starOctaveStretches(her, "f", 0), [{ start: 10, end: 14, shift: 12 }]);
  // after the whole song came down an octave (a man's song sung at 330 Hz), a verse that was already low goes back up
  const high = Array.from({ length: 40 }, () => 330 as number | null); for (let i = 4; i < 12; i++) high[i] = 160;
  assert.deepEqual(m.starOctaveStretches(high, "m", -12), [{ start: 2, end: 6, shift: 12 }]);
  // when most of the song is "wrong" there is no rest to leap from: the whole-song rule decides, not this one
  const most = Array.from({ length: 40 }, (_x, i) => (i < 30 ? 340 : 170) as number | null);
  assert.deepEqual(m.starOctaveStretches(most, "m", 0), []);
  // the last stretch never runs past the song
  const tail = base.slice(); for (let i = 34; i < 40; i++) tail[i] = 360;
  assert.deepEqual(m.starOctaveStretches(tail, "m", 0, 0.5, 19.8), [{ start: 17, end: 19.8, shift: -12 }]);

  // CUT AT A BREATH: an edge moves to where singing picks up / a phrase ends when one is within reach
  const snapped = m.snapStretches([{ start: 29, end: 33.5, shift: -12 as const }, { start: 37, end: 39, shift: -12 as const }], [3.5, 29.25, 37.0, 44], [28.5, 33.25, 39.25, 56]);
  assert.deepEqual(snapped.map((s) => [Number(s.start.toFixed(2)), Number(s.end.toFixed(2)), s.shift]), [[29.19, 33.31, -12], [36.94, 39.31, -12]]);
  assert.deepEqual(m.snapStretches([{ start: 10, end: 14 }], [2, 20], [5, 30]), [{ start: 9.94, end: 14.06 }], "nothing near: it stays (with its hair of room)");

  const p = fs.readFileSync(new URL("../app/lib/music-video-pipeline.server.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(p.includes("if (opts.starOctave !== false) covered = await starStretches(covered, hosted, model.url, starShift, opts.artistGender, targetLen);"), "after the whole-song move, before the loudness match and the grit");
  const fn = p.slice(p.indexOf("async function starStretches("), p.indexOf("/** THE SINGER'S GRIT, KEPT (mv-feature.ts gritLayer)"));
  assert.ok(fn.includes("starOctaveStretches(hz, gender, base, STRETCH_STEP_SECONDS, total).filter((s) => Math.abs(base + s.shift) <= 12)"), "never two octaves off the song");
  assert.ok(fn.includes("if (!found.length) return covered;"), "most songs: nothing more is made");
  assert.ok(fn.includes("featureMixFilter(shifts.map((sh) => stretches.filter((s) => s.shift === sh)), total)") && fn.includes("return covered;\n  } finally {"), "the two takes add up to one song; a failure keeps the take as it came");
});

test("a star from the shop's own cast with no voice on their card: the room says so and links to the card", () => {
  // the owner, 2026-12-31: his avatar's song came back in the studio singer's voice — the recorded voice was on another card
  // of the same name, this card had none, and the "own voice" switch was simply not there
  const page = fs.readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(page.includes(`<p className="hv-place-auto" data-novoice="">{t("{name} has no voice on their card yet, so a studio singer sings this.", { name: artistName || t("The star") })}`));
  assert.ok(page.includes("href={`/web/presenters?who=${encodeURIComponent(String((d.roster.find((r) => r.img === artistPick) as { id?: string } | undefined)?.id || \"\"))}`}>{t(\"Give them a voice\")}</a>"));
});
