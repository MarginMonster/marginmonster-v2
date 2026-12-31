/* PHASE ONE, THE FIVE — what Horror's room does besides open its builder (app/lib/film-rooms.ts, the foot of it).
 *
 * The owner, 2026-11-30, of the five ideas put to him for the room: "Do all five ideas - we will then test a video
 * through this new room and if flawless we will discuss switch for the other rooms".
 *   1 the total on Start            one number with the Length slider and the builder — the page's own price function
 *   2 three seconds of each telling a clip on each card, from a map; no entry → the card as it was
 *   3 length and shape in the room  the builder's own slider, stops, state and shapes; ticked and closed after Start
 *   4 "Surprise me"                 a starter of the room and a cast dealt from the Cast step's own roster
 *   5 the last cast, remembered     this browser only, written at Start, cleaned against the roster
 * …for a PHASE-ONE room only (PHASE1_ROOMS — Horror, the pilot): every other room, the old home and a builder entered any
 * other way are what they were (tests/film-rooms.test.ts holds those).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as flowLib from "../app/lib/film-flow.ts";
import * as energyLib from "../app/lib/length-energy.ts";
import * as spinLib from "../app/lib/spin-frames.ts";
import { FILM_HEROES, heroShelves } from "../app/lib/film-heroes.ts";
import {
  PHASE1_ROOMS, ROOM_CAST_KEY, ROOM_SAMPLES, ROOM_SHAPES, cleanRoomCast, dealCast, filmRooms, lengthSaid, mergeRoomCast, packRoomCast, readRoomCast,
  roomOf, roomSamples, roomStarters, roomSurprise, roomTotal, tellingRate,
} from "../app/lib/film-rooms.ts";
import { filmQuote, lengthStops, priceWay, secondsFor, tokensFor } from "../app/lib/film-length.ts";
import { filmClock } from "../app/lib/film-flow.ts";
import { estimateFilmTokens } from "../app/lib/plan-config.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const exists = (...p: string[]) => fs.existsSync(path.join(root, ...p));
const ui = read("app", "routes", "web.film.tsx");
const view = read("app", "components", "film", "FilmRooms.tsx");
const model = read("app", "lib", "film-rooms.ts");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const roomsOf = (o: { still?: boolean; member?: boolean } = {}) => {
  const heroes = o.member ? FILM_HEROES.filter((h) => !h.shelf) : [...FILM_HEROES];
  return filmRooms(heroShelves(heroes, { still: o.still !== false }), { lyric: !o.member, cam: !o.member });
};
/** the room's own function of the view, and its sheet */
const roomView = view.slice(view.indexOf("export function FilmRoom("), view.indexOf("export const FILM_ROOMS_CSS"));
const css = view.slice(view.indexOf("export const FILM_ROOMS_CSS"));
const rule = (sel: string) => { const a = css.indexOf(sel); assert.ok(a >= 0, sel); return css.slice(a, css.indexOf("}", a)); };
/** a throw that reads its numbers off a list, then says 0 */
const dice = (...seq: number[]) => { let i = 0; return () => (i < seq.length ? seq[i++] : 0); };

test("1 · the total on Start is the Length slider's own figure — the page's price function, at the length the builder holds", () => {
  /** the Length card's expression (web.film.tsx → lenTokens), written out */
  const lenTokens = (way: "acted" | "narrated", still: boolean, n: number, charge: (k: number) => number, per?: number) =>
    (charge(n) > 0 ? charge(n) : tokensFor(priceWay(way, still), secondsFor(way, n, per)));
  const tellings = [
    { acted: true, still: false, per: undefined as number | undefined },
    { acted: false, still: false, per: undefined as number | undefined },
    { acted: false, still: true, per: undefined as number | undefined },
    { acted: false, still: false, per: 14 as number | undefined }, // a slow narrator
  ];
  const priced = (n: number) => 15 + 40 * n;
  for (const charge of [estimateFilmTokens, priced, () => 0]) {
    for (const tl of tellings) {
      const way = tl.acted ? "acted" : "narrated";
      for (const n of lengthStops(way, { per: tl.per })) {
        const tot = roomTotal({ ...tl, shots: n }, charge)!;
        assert.ok(tot, `${way} ${n}`);
        assert.equal(tot.tokens, lenTokens(way, tl.still, n, charge, tl.per), `${way}${tl.still ? " still" : ""} ${n}: the slider's figure`);
        assert.equal(tot.seconds, secondsFor(way, n, tl.acted ? undefined : tl.per), `${way} ${n}: the slider's seconds`);
        assert.equal(tot.free, charge(n) === 0);
        // …and it is the cards' own rule, not a second sum: the rate under a card is this total over these seconds
        const r = tellingRate({ ...tl, shots: n }, charge)!;
        assert.deepEqual(tot, { tokens: r.tokens, seconds: r.seconds, free: r.free });
      }
    }
  }
  // the owner's example, as the page stands today (films are free while they are finished — it is what it WOULD come to):
  // a Horror film at the four shots its builder opens with is 23 seconds, ≈ 230 tokens (UPDATED 2026-12-14: acted is 10 a
  // second — 30% at the annual token; it was 7 → 165; with FILM_PRICED=off this is the estimate beside "free")
  if (estimateFilmTokens(4) === 0) assert.deepEqual(roomTotal({ acted: true, shots: 4 }, estimateFilmTokens), { tokens: 230, seconds: 23, free: true });
  // PRICED (2026-12-09): the page's charge is filmQuote at the telling — the very same figure, said as charged
  const quoted = (n: number) => filmQuote({ way: "acted", scenes: n }).tokens;
  assert.deepEqual(roomTotal({ acted: true, shots: 4 }, quoted), { tokens: 230, seconds: 23, free: false });
  // the day a price is set it is that price, said as charged
  assert.deepEqual(roomTotal({ acted: true, shots: 4 }, priced), { tokens: 175, seconds: 23, free: false });
  assert.equal(roomTotal({ acted: true, shots: 0 }, () => 0), null, "nothing to say → nothing said");
  // a length, as the room says it: its seconds under a minute, the slider's clock from a minute on
  assert.deepEqual(lengthSaid(23), { seconds: 23, clock: null });
  assert.deepEqual(lengthSaid(59), { seconds: 59, clock: null });
  assert.deepEqual(lengthSaid(60), { seconds: null, clock: "1:00" });
  assert.deepEqual(lengthSaid(104), { seconds: null, clock: filmClock(104) });
  assert.deepEqual(lengthSaid(300), { seconds: null, clock: "5:00" });
  assert.deepEqual(lengthSaid(Number.NaN), { seconds: 0, clock: null });

  // THE PAGE: the one function that quotes and charges; the builder's own way of telling, length and narrator's pace; the
  // rung of the card that is picked — which is the rung Start opens the builder on
  assert.ok(ui.includes("const roomTelling = roomSynced && roomPicked ? { acted: !narrated, still: narrated && (!d.storyMotion || roomPicked.rung === \"still\"), per: narrated ? NARRATOR_PACE[narratorId] : undefined, ...(narrated ? {} : { rate: rateFor(\"acted\", actedEngine).rate }) } : null;"));
  // (while films are free, the estimate is the PICKED engine's — it stayed Kling's after Wan became the default, 2026-12-23)
  assert.deepEqual(roomTotal({ acted: true, shots: 6, held: true, rate: 5 }, () => 0), { tokens: 150, seconds: 30, free: true });
  // (UPDATED 2026-12-09, the price on: the charge is chargeFor(the telling) — filmQuote when FILM_PRICED, else plan-config's 0)
  assert.ok(ui.includes("const roomTotalNow = roomTelling ? roomTotal({ ...roomTelling, shots: scenes, held: !narrated && !tmpl?.lipSyncSinger }, chargeFor(roomTelling)) : null;"));
  assert.ok(ui.includes("d.filmPriced ? filmQuote({ way: o.acted ? \"acted\" : \"narrated\", still: !o.acted && !!o.still, scenes: n, per: o.acted ? undefined : o.per, engine: actedEngine, ...(o.acted && Number(secs) > 0 && d.leanOneTake && madeLean(String(actedEngine)) ? { runSeconds: Number(secs) } : {}) }).tokens : estimateFilmTokens(n);"));
  assert.ok(ui.includes("const lenPer = narrated ? (toldNow !== null ? toldPerFor(toldNow, scenes) : NARRATOR_PACE[narratorId]) : undefined;"), "the pace is the Length step's own expression");
  assert.ok(ui.includes("const lenStill = narrated && (!d.storyMotion || pictures === \"still\");") && ui.includes("if (rung) setPictures(rung);"), "the builder's rung after Start is the card's");
  assert.ok(ui.includes("const cost = d.filmPriced ? quoteNow.tokens : estimateFilmTokens(tmpl?.lipSyncSinger ? mvBillScenes(mvSceneCount, mvSceneSec) : scenes);"), "Generate's price is the same function at the same length");
  // …said through t(), the number as the slider writes it; no figure is written in the page or the view. ONE WORDING on
  // the screen: the slider's own key for the tokens ("≈ {n} tokens" — never a second way of saying "about"), and for a
  // short length the same words on Start and in the line read back above it
  assert.ok(ui.includes("`${t(\"≈ {n} tokens\", { n: roomTotalNow.tokens.toLocaleString(\"en-US\") })} · ${roomRuns.clock !== null ? roomRuns.clock : t(\"{n} seconds\", { n: roomRuns.seconds })}`"));
  assert.ok(read("app", "components", "film", "LengthSlider.tsx").includes('const cost = t("≈ {n} tokens", { n: tokens.toLocaleString("en-US") });'), "the slider's own words for it");
  assert.ok(!ui.includes('t("about {n} tokens"') && !read("app", "lib", "ui-i18n-dict.ts").includes('"about {n} tokens"'), "one way to say the tokens");
  assert.equal(count(ui, 't("{n} seconds", { n: roomRuns.seconds })'), 2, "Start and the line above it: the same words");
  assert.ok(ui.includes("total={roomTotalSaid}"));
  // THE VIEW: on Start, beside the word — and Start still says that pressing it spends nothing
  assert.ok(roomView.includes('<button type="button" className="fr-start" data-total={phase1 && total ? "" : undefined}'));
  assert.ok(roomView.includes('<span aria-hidden="true">▶</span>{phase1 && total ? <> <small className="fr-total">{total}</small></> : null} <small>{t("nothing is spent yet")}</small></button>'));
  assert.ok(rule(".fr .fr-start[data-total]{").includes("flex-wrap:wrap;"), "a long language wraps inside the button, it does not run off it");
  // the line that says films are free is still under the cards, once — and not there at all where the room's Length
  // slider says it beside its estimate (each thing once: the render test below draws both)
  assert.equal(count(roomView, '{t("free while we finish films")}'), 1);
  assert.ok(roomView.includes("{phase1 && ratesFree && !length?.free && rates && picks.some((p) => rates[p.key]) ? <p className=\"fr-note fr-free\">"));
  // THE LINE ABOVE START says the length too: "Horror · Acted Film · 23 seconds · …"
  assert.ok(ui.includes("...(roomRuns ? [roomRuns.clock !== null ? roomRuns.clock : t(\"{n} seconds\", { n: roomRuns.seconds })] : []),"));
  const sum = ui.slice(ui.indexOf("  const roomSummary = room && roomPicked ? ["), ui.indexOf("].join(\" · \") : \"\";", ui.indexOf("  const roomSummary = room && roomPicked ? [")));
  // (2026-11-30: the cast is read back by THE CAST RULE — film-rooms.ts → castSaid; tests/film-room-house.test.ts)
  assert.ok(sum.indexOf("t(roomPicked.name)") < sum.indexOf("roomRuns ?") && sum.indexOf("roomRuns ?") < sum.indexOf("castSaid(") && sum.indexOf("castSaid(") < sum.indexOf("hallFaces.map("), "room · telling · length · cast");
});

test("2 · a sample on each telling card: from a map, for a phase-one room's own tellings — no entry, the card as it was", () => {
  // the map names only phase-one rooms, and only tellings a genre room has
  for (const [room, by] of Object.entries(ROOM_SAMPLES)) {
    assert.ok(PHASE1_ROOMS.includes(room), `${room} is a phase-one room`);
    for (const [k, base] of Object.entries(by)) {
      assert.ok(["still", "told", "acted"].includes(k), `${room}/${k}`);
      assert.match(base, /^\/film-samples\/[a-z0-9-]+$/, "a path under public/, without its ending");
    }
  }
  assert.deepEqual(ROOM_SAMPLES.horror, { still: "/film-samples/horror-pictures-9", told: "/film-samples/horror-video-9", acted: "/film-samples/horror-acted-9" });
  const horror = roomOf(roomsOf(), "horror")!;
  assert.deepEqual(roomSamples(horror), {
    still: { src: "/film-samples/horror-pictures-9.mp4", poster: "/film-samples/horror-pictures-9.jpg" },
    told: { src: "/film-samples/horror-video-9.mp4", poster: "/film-samples/horror-video-9.jpg" },
    acted: { src: "/film-samples/horror-acted-9.mp4", poster: "/film-samples/horror-acted-9.jpg" },
  });
  // where pictures cannot move the room has no still card — and so no still sample
  assert.deepEqual(Object.keys(roomSamples(roomOf(roomsOf({ still: false }), "horror")!)), ["told", "acted"]);
  // every other room: none (and none for a room that is not phase one, whatever the map says)
  for (const r of roomsOf().filter((x) => !x.phase1)) assert.deepEqual(roomSamples(r), {}, r.key);
  assert.deepEqual(roomSamples({ ...horror, phase1: undefined }), {});
  assert.deepEqual(roomSamples(null), {});

  // THE VIEW: over the card's own picture (which stays underneath: a clip or a poster that is missing shows it)
  assert.ok(roomView.includes("const clip = phase1 && !round ? samples?.[p.key] : undefined;"));
  assert.ok(roomView.includes('<i className={clip ? "fr-pic has-sample" : "fr-pic"}><img src={p.pic} alt="" loading="lazy" decoding="async" onError={hide} />{clip ? <RoomSample clip={clip} on={pick === p.key} /> : null}</i>'));
  const sample = view.slice(view.indexOf("function RoomSample("), view.indexOf("function RoomCastPick("));
  // muted, looping, inline, nothing loaded until it plays; the poster first
  assert.ok(sample.includes('<video ref={ref} className="fr-sample" src={clip.src} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" disablePictureInPicture'));
  assert.ok(sample.includes('<img className="fr-sample-still" src={clip.poster} alt="" loading="lazy" decoding="async" onError={hide} />'));
  // the poster is that lazy <img> ALONE: a `poster` on the <video> is fetched at once whatever `preload` says, card on
  // screen or not — and would never be seen, the video being shown only once it plays
  assert.equal(count(sample.slice(sample.indexOf("\n  return (\n")), "clip.poster"), 1);
  assert.ok(!/<video[^>]*\sposter=/.test(sample));
  assert.ok(sample.indexOf("fr-sample-still") < sample.indexOf("<video "));
  assert.ok(!/autoPlay|autoplay|controls/.test(sample), "it never plays by itself as an attribute: only when the effect says so");
  // less motion: the poster and no more — the effect leaves before anything is played or watched
  const fx = sample.slice(sample.indexOf("useEffect(() => {"), sample.indexOf("\n  return (\n"));
  assert.ok(fx.indexOf('window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;') > 0);
  assert.ok(fx.indexOf("prefers-reduced-motion") < fx.indexOf("v.play()") && fx.indexOf("prefers-reduced-motion") < fx.indexOf("new IntersectionObserver("));
  // it plays only while its card is on screen — where that cannot be known, only on the picked card — and stops when it leaves
  assert.ok(fx.includes("const io = new IntersectionObserver((seen) => run(!!seen[seen.length - 1]?.isIntersecting), { threshold: 0.35 });"));
  assert.ok(fx.includes("if (!watches) { run(on); return () => v.pause(); }") && fx.includes("return () => { io.disconnect(); v.pause(); };"));
  assert.ok(fx.includes("if (!go) { v.pause(); return; }") && fx.includes("v.muted = true;"));
  // the clip is shown once it is really playing; one that cannot be loaded is taken away
  assert.ok(sample.includes('onPlaying={(e) => e.currentTarget.classList.add("is-live")}') && sample.includes('onError={(e) => { e.currentTarget.style.display = "none"; }}'));
  assert.ok(rule(".fr .fr-sample{").includes("opacity:0;") && rule(".fr .fr-sample{").includes("pointer-events:none;") && rule(".fr .fr-sample.is-live{").includes("opacity:1;"));
  assert.ok(rule(".fr .fr-rung .fr-pic.has-sample{").includes("aspect-ratio:4 / 5;") && rule(".fr .fr-rung .fr-pic.has-sample{").includes("min-height:62px;"));
  // the page hands the room the model's own map
  assert.ok(ui.includes("samples={roomSamples(room)}"));
});

test("2 · every sample the map names is on disk under public/ (the clip and its poster)", () => {
  const missing: string[] = [];
  for (const by of Object.values(ROOM_SAMPLES)) for (const base of Object.values(by)) for (const end of [".mp4", ".jpg"]) {
    if (!exists("public", ...`${base}${end}`.replace(/^\//, "").split("/"))) missing.push(`public${base}${end}`);
  }
  assert.deepEqual(missing, [], "sample files not on disk yet");
});

test("3 · length and shape are picked in the room — on the builder's own slider, stops, state and shapes", () => {
  // the shapes are the Shape step's three, in its order, by its names
  assert.deepEqual(ROOM_SHAPES.map((s) => [s.key, s.name]), [["16:9", "Wide"], ["9:16", "Vertical"], ["1:1", "Square"]]);
  assert.ok(ui.includes('{([["16:9", "Wide"], ["9:16", "Vertical"], ["1:1", "Square"]] as const).map(([a, name]) => ('), "the Shape step's own list");
  // THE PAGE — the room's slider is the builder's: the Length step's stops (its very expression), its length, its handler,
  // its seconds; only while the builder IS the room's hero
  const len = ui.slice(ui.indexOf("  const roomLength = roomLenOn && roomTelling && narrated && toldSlider ? {"), ui.indexOf("  const roomShape: RoomShape | null"));
  assert.ok(ui.includes("const roomLenOn = roomSynced && !!roomTelling && !!tmpl;"));
  // (ONE TAKE, 12-20: an acted story's stops are held to 20 seconds — film-length.ts → heldStops)
  const stops = "stopsWith(lenHold(lengthStops(lenWay, { min: narrated ? undefined : tmpl.minScenes, per: lenPer })), scenes)";
  assert.ok(len.includes(`stops: ${stops},`) && ui.includes(`const lenStops = ${stops};`), "one expression, the Length step's");
  assert.ok(len.includes("value: scenes,") && len.includes("onChange: pickLen,") && len.includes("secondsOf: lenSecs,"));
  assert.ok(len.includes("tokensOf: (n: number) => roomTotal({ ...roomTelling, shots: n, held: lenHeld }, chargeFor(roomTelling))?.tokens ?? 0,"), "the figure on Start, at every stop");
  assert.ok(len.includes("minutesOf: (n: number): [number, number] => (lenOneTake ? oneTakeMinutes(lenSecs(n)) : storyMinutes(lenWay, n, { moves: d.storyMotion && roomPicked?.rung !== \"still\", per: lenPer, veo: dialogueEngine === \"veo\" })),"));
  assert.ok(ui.includes("const lenMinutes = (n: number): [number, number] => (lenOneTake ? oneTakeMinutes(lenSecs(n)) : storyMinutes(lenWay, n, { moves: d.storyMotion && pictures !== \"still\", per: lenPer, veo: dialogueEngine === \"veo\" }));"), "…the Length step's, at the rung the card opens");
  assert.ok(len.includes("free: cost === 0,") && len.includes("disabled: writing, // (12-17:"));
  // (with a script already on the page the room's slider stands still: a length is never changed under a script without being asked)
  // …and it never stands greyed without a word: a script on the page says where the length is changed; a script being
  // written right now says so, in the builder's own words for it (its Write button's)
  assert.ok(ui.includes("lengthNote={roomLength && storyHasWork ? t(\"Your script is written — a new length writes it again.\") : roomLength && writing ? `… ${t(\"Writing your story\")}` : undefined}"));
  assert.ok(ui.includes("<>… {tmpl?.lipSyncSinger ? t(\"Writing your song\") : t(\"Writing your story\")}</>"), "the builder's own words while it writes");
  // ONE length and ONE shape on the page: the room keeps neither
  assert.equal(count(ui, "const [filmAspect, setFilmAspect] = useState<\"9:16\" | \"16:9\" | \"1:1\">(\"16:9\");"), 1);
  assert.equal(count(ui, "const [scenes, setScenes] = useState("), 1);
  // the shape: the builder's pick, behind the Shape step's own "tap again" — the same expression
  const shape = ui.slice(ui.indexOf("  const roomShape: RoomShape | null = roomLenOn ? {"), ui.indexOf("  const surpriseRoom = "));
  assert.ok(shape.includes("value: filmAspect,") && shape.includes("options: ROOM_SHAPES,") && shape.includes("armed: wipeArm.startsWith(\"shape:\") ? wipeArm.slice(6) : null,"));
  const arm = "orArm(`shape:${a}`, filmAspect !== a && (!!seeds || frames.some(Boolean)), () => setFilmAspect(a))";
  assert.ok(shape.includes(arm) && count(ui, arm) === 2, "the Shape step's tap, and the room's");
  // AFTER START the two cards stand ticked and closed with Genre and Cast — each still a tap from being changed
  const start = ui.slice(ui.indexOf("  const startRoom = () => {"), ui.indexOf("  const pickStarter = "));
  assert.ok(start.includes("setStoryCard(null); setStoryDone((sd) => ({ ...sd, genre: true, cast: true, length: true, shape: true }));"));
  assert.ok(ui.includes("className={`mm-card${storyCard === \"length\" ? \" on\" : \"\"}${storyDone.length ? \" done\" : \"\"}`} onClick={() => tapStory(\"length\")}>"));
  assert.ok(ui.includes("className={`mm-card${storyCard === \"shape\" ? \" on\" : \"\"}${storyDone.shape ? \" done\" : \"\"}`} onClick={() => tapStory(\"shape\")}>"));

  // THE VIEW: the film kit's own slider, handed the builder's props; the chips under it; nothing kept here
  assert.ok(view.includes('import { LengthSlider, type LengthSliderProps } from "./LengthSlider";'));
  assert.ok(roomView.includes("<LengthSlider {...length} t={t} />") && roomView.includes("const lenStep = phase1 && length ? ("));
  assert.ok(roomView.includes('<div className="fr-shapes" role="group" aria-label={t("Shape")}>'));
  assert.ok(roomView.includes('aria-pressed={shape.value === s.key} onClick={() => shape.onPick(s.key)}>'));
  assert.ok(roomView.includes('{t("A new shape draws every scene again, and your scene edits start over.")}'));
  // (12-29: …and which TAB of the picker was tapped — People · Animals · Fruit, CastKindTabs)
  // (12-31: …and who was tapped while already cast in another place — useAlreadyCast, a line on the screen, not a cast)
  assert.equal(count(view, "useState"), 4, "the view still keeps only which slot's tray is open, its tab, and the already-cast note");
  assert.ok(!/localStorage|sessionStorage|fetch\(|useFetcher|<form|\.submit\(/.test(view));
  assert.ok(/min-height:44px/.test(rule(".fr .fr-chip{")) && rule(".fr .fr-shapes{").includes("grid-template-columns:repeat(3,minmax(0,1fr));"));
  // the slider's look is the kit's: the room's sheet says nothing of it but how wide it runs on a wide screen
  assert.equal(count(css, ".fk-"), 1);
  assert.ok(css.includes("  .fr.fr-room>section>.fk-len{max-width:560px;}"));
});

test("the room reads top to bottom as one page: tellings → cast → idea → length and shape → the line → Start → found footage", () => {
  // a phase-one room's order — and every other room's, as it always was
  assert.ok(roomView.includes('const steps = (phase1 ? ["pick", "cast", "idea", "len"] : ["idea", "pick", "cast"]).filter('));
  assert.ok(roomView.includes("{phase1 ? <>{pickStep}{castStep}{ideaStep}{lenStep}</> : <>{ideaStep}{pickStep}{castStep}</>}"));
  // each step is there once, and wears the number of its place (no gap where a step is not shown)
  for (const k of ["ideaStep", "pickStep", "castStep", "lenStep"]) assert.equal(count(roomView, `const ${k} = `), 1, k);
  // (UPDATED 2026-12-02, KIDS_HALL_CAST: the cast step has a third branch — the Kids hall with no stock cartoon for the
  //  telling picked: its heading and "We draw the characters for you.", no faces. tests/film-draft-keep.test.ts draws it.)
  for (const k of ["idea", "pick", "cast", "len"]) assert.equal(count(roomView, `<em aria-hidden="true">{no("${k}")}</em>`), k === "cast" ? 3 : 1, k);
  assert.ok(roomView.includes("const no = (k: string) => steps.indexOf(k) + 1;"));
  // then the choices read back, Start, and found footage after it
  const at = (s: string) => { const i = roomView.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at("{phase1 ? <>{pickStep}") < at('{phase1 && summary ? <p className="fr-sum"') && at('<p className="fr-sum"') < at('className="fr-start"') && at('className="fr-start"') < at('{t("Or film it as found footage")}'));
  // a room that is not phase one is handed none of it — and draws none of it even if it were
  for (const gate of ["const clip = phase1 && !round ?", "const lenStep = phase1 && length ?", "{phase1 && surprise ? <button", "{phase1 && total ? <> <small"]) assert.ok(roomView.includes(gate), gate);
  assert.ok(ui.includes("const roomPicked = room?.phase1 ? ") && ui.includes("const roomHero = phaseHero(room, roomPick);"), "the page's figures hang on the room's flag");
});

/* ---- THE ROOM, DRAWN ----
 * The pins above read the source; this RUNS it: the real FilmRoom (and under it the real LengthSlider, film-flow and
 * length-energy), transpiled as tests/film-kit.test.ts does its components and drawn by React's own server renderer —
 * what the page is handed before anything is tapped. (A sample's playing and the remembered cast are effects of a
 * browser: they are not run here.) */
const requireCjs = createRequire(import.meta.url);
function loadTsx(file: string[], mods: Record<string, unknown>): Record<string, unknown> {
  const ts = requireCjs("typescript");
  const js: string = ts.transpileModule(read(...file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", "require", js)(mod, mod.exports, (id: string) => (id === "./figure-life" ? { useFigureLife: () => undefined } : id in mods ? mods[id] : requireCjs(id)));
  return mod.exports;
}
const React = requireCjs("react") as { createElement: (type: unknown, props: unknown) => unknown };
const { renderToStaticMarkup } = requireCjs("react-dom/server") as { renderToStaticMarkup: (el: unknown) => string };
const sliderMod = loadTsx(["app", "components", "film", "LengthSlider.tsx"], { "../../lib/film-flow": flowLib, "../../lib/length-energy": energyLib });
const roomsMod = loadTsx(["app", "components", "film", "FilmRooms.tsx"], {
  "./LengthSlider": sliderMod,
  "../../lib/spin-frames": spinLib,
  // (a turning figure's frame: the kit's own rule needs its JSON — here a figure is only ever a name on a path)
  "../../lib/presenter-kits": { spinFrame: (s: { base: string }, i: number) => `${s.base}s${i}.webp` },
}) as { FilmRoom: unknown };
/** t(), as the page hands it over — here it only fills the {placeholders} in. */
const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
type RoomOf = NonNullable<ReturnType<typeof roomOf>>;
const drawRoom = (room: RoomOf, over: Record<string, unknown> = {}) => renderToStaticMarkup(React.createElement(roomsMod.FilmRoom, {
  room, topic: "", ideaMax: 400, onTopic: nothing, pick: room.options[0]?.key ?? room.cameras[0]?.key ?? null, onPick: nothing,
  starters: ["A door that was not there", "The last bus", "Do not look up"], cast: [], stillOf: (m: string) => `/still-${m}.jpg`,
  onBack: nothing, onStart: nothing, onCamera: nothing, t: say, ...over,
}));
/** everything a phase-one room is handed for the five (figures made up for the test) */
const fiveOf = (room: RoomOf, over: Record<string, unknown> = {}) => ({
  rates: Object.fromEntries(room.options.map((op, i) => [op.key, 2 + i])), ratesFree: true,
  samples: roomSamples(room),
  length: { stops: [2, 3, 4, 5, 6], value: 4, onChange: nothing, secondsOf: (n: number) => n * 6 - 1, tokensOf: (n: number) => n * 29 - 1, minutesOf: (n: number) => [n, n * 2] as [number, number], unit: "shots", free: true },
  shape: { value: "9:16", options: ROOM_SHAPES, armed: null, onPick: nothing },
  total: "≈ 115 tokens · 23 seconds",
  surprise: { armed: false, onTap: nothing },
  casting: { stars: [null, null], roster: [], monster: null, armed: null, onStar: nothing, onMonster: nothing },
  summary: "Horror · Acted Film · 23 seconds · a cast we pick for you",
  ...over,
});
/** the number a step's heading wears */
const stepNo = (html: string, k: string) => { const m = new RegExp(`id="fr-h-${k}"><em aria-hidden="true">(\\d+)</em>`).exec(html); return m ? Number(m[1]) : null; };
const inOrder = (html: string, marks: string[]) => { let last = -1; for (const m of marks) { const i = html.indexOf(m); assert.ok(i > last, `${m} after the one before it`); last = i; } };

test("the room, DRAWN: Horror counts 1 to 4 in its own order with the five in place, each thing once", () => {
  const horror = roomOf(roomsOf(), "horror")!;
  const html = drawRoom(horror, fiveOf(horror));
  // tellings → cast → idea → length and shape → the line → Start (→ found footage), numbered 1 2 3 4 with no gap
  inOrder(html, ['id="fr-h-pick"', 'id="fr-h-cast"', 'id="fr-h-idea"', 'id="fr-h-len"', 'id="fr-sum"', 'class="fr-start"', ...(horror.cameras.length ? ['id="fr-h-alt"'] : [])]);
  assert.deepEqual(["pick", "cast", "idea", "len"].map((k) => stepNo(html, k)), [1, 2, 3, 4]);
  // 2 · a sample on every telling card: a lazy poster picture, and a clip that is fetched only when it plays — no
  // `poster` of its own (that would be fetched at once)
  assert.equal(count(html, "<video"), horror.options.length);
  assert.equal(count(html, 'class="fr-sample-still"'), horror.options.length);
  for (const v of html.match(/<video[^>]*>/g) || []) {
    assert.ok(v.includes('preload="none"') && v.includes('muted=""') && v.includes('loop=""') && v.includes('playsinline=""'), v);
    assert.ok(!/\sposter=|autoplay|controls/i.test(v), v);
  }
  for (const im of html.match(/<img class="fr-sample-still"[^>]*>/g) || []) assert.ok(im.includes('loading="lazy"') && /src="\/film-samples\/horror-[a-z0-9-]+\.jpg"/.test(im), im);
  // 3 · ONE real range control (the builder's slider), and the three shapes under it — the picked one pressed
  assert.equal(count(html, 'type="range"'), 1);
  assert.equal(count(html, "data-shape="), 3);
  inOrder(html, ['id="fr-h-len"', 'type="range"', 'class="fr-shapes"', 'data-shape="16:9"', 'data-shape="9:16"', 'data-shape="1:1"', 'id="fr-sum"']);
  assert.ok(/<button type="button" data-shape="9:16" class="fr-chip on" aria-pressed="true">/.test(html) && count(html, 'class="fr-chip on"') === 1, "the builder's own pick");
  // 4 · Surprise me, once, before the starters
  assert.equal(count(html, "data-surprise"), 1);
  inOrder(html, ['id="fr-h-idea"', "data-surprise", "A door that was not there", 'id="fr-h-len"']);
  // 1 · the total on Start, in the slider's own words for the tokens — and Start still says nothing is spent
  assert.ok(html.includes('<small class="fr-total">≈ 115 tokens · 23 seconds</small>'), "the total, on Start");
  assert.ok(html.includes('<span class="fk-len-cost fk-num">≈ 115 tokens</span>'), "the slider's figure, said the same way");
  assert.equal(count(html, "nothing is spent yet"), 1);
  assert.equal(count(html, "Horror · Acted Film · 23 seconds · a cast we pick for you"), 1);
  // EACH THING ONCE: "free while we finish films" is said by the slider, beside its estimate — and so not under the cards
  assert.equal(count(html, "free while we finish films"), 1);
  assert.ok(html.includes('<span class="fk-len-free">free while we finish films</span>') && !html.includes("fr-free"));
  // …the day films are priced nobody says it; and a slider that does not say it leaves the line under the cards
  assert.equal(count(drawRoom(horror, fiveOf(horror, { ratesFree: false, length: { ...fiveOf(horror).length, free: false } })), "free while we finish films"), 0);
  const cardsSay = drawRoom(horror, fiveOf(horror, { length: { ...fiveOf(horror).length, free: false } }));
  assert.ok(count(cardsSay, "free while we finish films") === 1 && cardsSay.includes('class="fr-note fr-free"') && !cardsSay.includes("fk-len-free"));

  // A SLIDER THAT STANDS STILL SAYS WHY: the page's line is drawn under it, once
  const still = drawRoom(horror, fiveOf(horror, { length: { ...fiveOf(horror).length, disabled: true }, lengthNote: "… Writing your story" }));
  assert.ok(/<input[^>]*type="range"[^>]*disabled=""/.test(still) && still.includes('<p class="fr-note fr-len-note">… Writing your story</p>'));
  assert.ok(!html.includes("fr-len-note"), "no line when there is nothing to say");

  // NO LENGTH HANDED IN (the builder is not yet this room's film): the step is not there, and the others count 1 2 3
  const bare = drawRoom(horror, fiveOf(horror, { length: null, shape: null, total: "" }));
  assert.deepEqual(["pick", "cast", "idea", "len"].map((k) => stepNo(bare, k)), [1, 2, 3, null]);
  assert.ok(!bare.includes('type="range"') && !bare.includes("fr-shapes") && !bare.includes("fr-total") && !bare.includes("data-total"));
  assert.ok(count(bare, "free while we finish films") === 1 && bare.includes('class="fr-note fr-free"'), "then the cards' line says it");
  // …and a phase-one room with no cast to pick counts 1 2 3 too (tellings, idea, length)
  const noCast = drawRoom(horror, fiveOf(horror, { casting: null }));
  assert.deepEqual(["pick", "cast", "idea", "len"].map((k) => stepNo(noCast, k)), [1, null, 2, 3]);
});

test("the room, DRAWN: a room that is not phase one draws none of the five, whatever it is handed — byte for byte what it was", () => {
  const horror = roomOf(roomsOf(), "horror")!;
  const others = roomsOf().filter((r) => !r.phase1);
  assert.ok(others.length >= 5, "the other rooms");
  // (a look at the stock cast, as the page hands a room that does not cast its film)
  const cast = [{ id: "omar", name: "OMAR", spin: { base: "/kits/omar/", q: "", n: 36, w: 400, h: 700, dir: 1 } }, { id: "mei", name: "MEI", spin: { base: "/kits/mei/", q: "", n: 36, w: 400, h: 700, dir: 1 } }];
  for (const r of others) {
    const plain = drawRoom(r, { cast });
    const handed = drawRoom(r, { cast, ...fiveOf(horror, { samples: Object.fromEntries(r.options.map((op) => [op.key, { src: "/x.mp4", poster: "/x.jpg" }])) }) });
    assert.equal(handed, plain, `${r.key}: the same markup with the five handed to it`);
    for (const none of ["<video", "fr-sample", 'type="range"', "fk-len", "fr-shapes", "data-shape", "data-surprise", "fr-total", "data-total", "fr-sum", "fr-rate", "fr-len-note", "free while we finish films"]) assert.ok(!plain.includes(none), `${r.key}: no ${none}`);
    assert.equal(count(plain, "nothing is spent yet"), 1, r.key);
    // its own order, as it always was: what happens → how it's told → who's in it
    const shown = ["idea", "pick", "cast"].filter((k) => stepNo(plain, k) !== null);
    assert.equal(shown[0], "idea", r.key);
    assert.deepEqual(shown.map((k) => stepNo(plain, k)), shown.map((_, i) => i + 1), `${r.key}: 1, 2, 3 with no gap`);
    inOrder(plain, shown.map((k) => `id="fr-h-${k}"`));
  }
  // …and the same room made phase one (the flag alone) is what turns them on
  const other = others.find((r) => r.kind === "genre" && r.options.length > 1)!;
  const turned = drawRoom({ ...other, phase1: true }, fiveOf(other, { samples: { [other.options[0].key]: { src: "/x.mp4", poster: "/x.jpg" } } }));
  assert.ok(turned.includes('type="range"') && turned.includes("data-surprise") && turned.includes("fr-total") && count(turned, "<video") === 1);
});

test("4 · Surprise me: one of the room's starters, and a cast dealt from the roster it is handed — nobody else, nobody twice", () => {
  const roster = ["omar", "mei", "tunde", "valentina", "ava"];
  // a cast, dealt: different faces, as many as there are places, all from the roster
  for (const places of [2, 3]) {
    for (const seq of [[0, 0, 0], [0.99, 0.99, 0.99], [0.5, 0.1, 0.9], [0.2, 0.2, 0.2]]) {
      const got = dealCast(roster, places, dice(...seq));
      assert.equal(got.length, places);
      assert.equal(new Set(got).size, places, "nobody twice");
      for (const id of got) assert.ok(roster.includes(id), id);
      assert.deepEqual(dealCast(roster, places, dice(...seq)), got, "the same throws, the same cast");
    }
  }
  assert.deepEqual(dealCast(roster, 2, dice(0, 0)), ["omar", "mei"]);
  assert.deepEqual(dealCast(roster, 2, dice(0.99, 0.99)), ["ava", "valentina"]);
  assert.deepEqual(dealCast(["omar"], 3, dice(0.5)), ["omar"], "a small roster deals what it has");
  assert.deepEqual(dealCast(["omar", "omar", "", "mei"], 3, dice(0, 0, 0)), ["omar", "mei"]);
  assert.deepEqual(dealCast([], 2, dice(0.3)), []);
  assert.deepEqual(dealCast(roster, 0, dice(0.3)), []);
  // a throw that is not a throw (1, NaN, -1) is the first, never out of the list
  for (const bad of [1, Number.NaN, -1, 7]) assert.deepEqual(dealCast(roster, 1, () => bad), ["omar"]);

  // the room's own starters (Horror's three for the day), one of them — never the one already in the box
  const horror = roomOf(roomsOf(), "horror")!;
  for (const op of horror.options) {
    const starters = roomStarters(horror, op.key, 20421);
    assert.equal(starters.length, 3);
    for (const r of [0, 0.34, 0.67, 0.99]) {
      const s = roomSurprise({ starters, now: "", roster, places: op.acted ? 2 : 3 }, dice(r, 0.5, 0.5, 0.5));
      assert.ok(s.idea && starters.includes(s.idea), `${op.key}: one of the room's starters`);
      assert.equal(s.cast.length, op.acted ? 2 : 3);
      for (const id of s.cast) assert.ok(roster.includes(id));
      const again = roomSurprise({ starters, now: `  ${starters[0]} `, roster, places: 2 }, dice(r, 0, 0));
      assert.notEqual(again.idea, starters[0], "another one than the box holds");
      assert.ok(starters.includes(again.idea!));
    }
  }
  assert.equal(roomSurprise({ starters: ["only one"], now: "only one", roster, places: 2 }, dice(0.5)).idea, "only one", "with one starter, that one");
  assert.deepEqual(roomSurprise({ starters: [], now: "my own idea", roster, places: 2 }, dice(0, 0)), { idea: null, cast: ["omar", "mei"] }, "no starter → the idea is left alone, the cast still dealt");
  assert.deepEqual(roomSurprise({ starters: ["a", "b"], roster: [], places: 2 }, dice(0.99)), { idea: "b", cast: [] });

  // THE PAGE: the room's starters as they are shown; the Cast step's own roster (its people) and places; the Cast step's
  // own state, behind its own "tap again" — and the random throw is made at the tap, never while drawing
  const sur = ui.slice(ui.indexOf("  const surpriseRoom = () => {"), ui.indexOf("  };", ui.indexOf("  const surpriseRoom = () => {")));
  assert.ok(sur.includes("if (!room || !roomSynced) return;"));
  assert.ok(sur.includes("roomSurprise({ starters: roomStarters(room, roomPick, d.day).map((s) => t(s)), now: topic, roster: starRoster.filter((r) => (r.kind || \"person\") === \"person\").map((r) => r.id), places: maxPick }, Math.random);"));
  // RAISED ON PURPOSE (owner 2026-12-10, "needs to totally randomize the prompting": where the room has its pools —
  // lib/surprise-pools.ts, Horror in the hall v2 — the idea is a fresh one every tap; otherwise the starters, as before);
  // old value: orArm("room:surprise", true, () => { if (deal.idea) setTopic(deal.idea.slice(0, IDEA_MAX)); setStoryPick(deal.cast); });
  assert.ok(sur.includes("orArm(\"room:surprise\", true, () => {") && sur.includes("else if (deal.idea) setTopic(deal.idea.slice(0, IDEA_MAX));") && sur.includes("setStoryPick(deal.cast);"));
  assert.ok(sur.includes("const pools = hallV2On && room ? SURPRISE_POOLS[room.key] : undefined;"));
  assert.ok(ui.includes("starters={roomStarters(room, roomPick, d.day)}"), "the very starters under the box");
  assert.ok(ui.includes("surprise={roomCasting ? { armed: wipeArm === \"room:surprise\", onTap: surpriseRoom } : null}"), "only where the room casts");
  // THE VIEW: first in the starters' row, a finger's size; a tap that would start a script over says so
  const idea = roomView.slice(roomView.indexOf("const ideaStep = ("), roomView.indexOf("const pickStep = "));
  assert.ok(idea.includes('{phase1 && surprise ? <button type="button" data-surprise="" className={`fr-surprise${surprise.armed ? " is-arm" : ""}`} onClick={surprise.onTap}><span aria-hidden="true">✦</span> {t("Surprise me")}</button> : null}'));
  assert.ok(idea.indexOf('t("Surprise me")') < idea.indexOf("{starters.map((s) => "));
  assert.ok(idea.includes('{phase1 && surprise?.armed ? <p className="fr-note fr-warn" role="status">{t("That starts your script over — tap it again to go ahead.")}</p> : null}'));
  assert.ok(/min-height:44px/.test(rule(".fr .fr-starters button{")), "the row's buttons — Surprise me is one of them");
  assert.ok(rule(".fr .fr-starters .fr-surprise{").includes("background:var(--fr-gold);"));
});

test("5 · the room's last cast is remembered in this browser — read safely, cleaned against the roster, written at Start", () => {
  assert.equal(ROOM_CAST_KEY, "mm-room-cast-v1");
  // read: anything that is not the shape is nothing, and nothing is thrown
  for (const junk of [null, undefined, "", "not json", "[]", "42", "null", "{\"horror\":7}", "{\"horror\":[\"a\"]}", 7, [], "{\"HORROR!\":{\"cast\":[\"a\"]}}"]) assert.deepEqual(readRoomCast(junk), {}, String(junk));
  assert.deepEqual(readRoomCast('{"horror":{"cast":["tunde","valentina"],"monster":"howl"}}'), { horror: { cast: ["tunde", "valentina"], monster: "howl" } });
  assert.deepEqual(readRoomCast('{"horror":{"cast":["a",7,null,"a","","b"],"monster":9,"more":true},"drama":{}}'), { horror: { cast: ["a", "b"], monster: null }, drama: { cast: [], monster: null } });
  assert.deepEqual(readRoomCast({ horror: { cast: ["a"], monster: "m" } }), { horror: { cast: ["a"], monster: "m" } }, "an object is read as one");
  assert.equal(Object.keys(readRoomCast('{"__proto__":{"cast":["x"]},"constructor":{"cast":["y"]}}')).includes("__proto__"), false);
  assert.equal(readRoomCast(JSON.stringify({ horror: { cast: Array.from({ length: 30 }, (_, i) => `p${i}`), monster: null } })).horror.cast.length, 6, "never a long list");

  // cleaned: ids no longer in the roster are dropped; nobody twice; never more than the telling has places for
  const now = { stars: ["omar", "mei", "tunde", "valentina"], monsters: ["howl", "mary"], max: 2 };
  assert.deepEqual(cleanRoomCast({ cast: ["tunde", "valentina"], monster: "howl" }, now), { cast: ["tunde", "valentina"], monster: "howl" });
  assert.deepEqual(cleanRoomCast({ cast: ["gone", "tunde", "tunde", "mei", "omar"], monster: "deleted" }, now), { cast: ["tunde", "mei"], monster: null });
  assert.deepEqual(cleanRoomCast({ cast: ["tunde", "mei", "omar"], monster: null }, { ...now, max: 3 }), { cast: ["tunde", "mei", "omar"], monster: null });
  assert.deepEqual(cleanRoomCast({ cast: ["howl", "tunde"], monster: "tunde" }, now), { cast: ["tunde"], monster: null }, "a monster is never a star, a star never the monster");
  assert.deepEqual(cleanRoomCast({ cast: ["tunde"], monster: "howl" }, { stars: now.stars, max: 2 }), { cast: ["tunde"], monster: null }, "no monster where the film has no such row");
  for (const none of [null, undefined, {}, { cast: "tunde" as unknown as string[] }]) assert.deepEqual(cleanRoomCast(none, now), { cast: [], monster: null });
  assert.deepEqual(cleanRoomCast({ cast: ["tunde"] }, { ...now, max: 0 }), { cast: [], monster: null });

  // merged: this room's cast put in, the other rooms' kept; packed and read back the same
  const a = mergeRoomCast({}, "horror", { cast: ["tunde", "valentina"], monster: null });
  assert.deepEqual(a, { horror: { cast: ["tunde", "valentina"], monster: null } });
  const b = mergeRoomCast(a, "drama", { cast: ["mei"], monster: null });
  assert.deepEqual(b, { horror: { cast: ["tunde", "valentina"], monster: null }, drama: { cast: ["mei"], monster: null } });
  const c = mergeRoomCast(b, "horror", { cast: [], monster: "howl" });
  assert.deepEqual(c, { horror: { cast: [], monster: "howl" }, drama: { cast: ["mei"], monster: null } }, "an invented cast is remembered as one");
  assert.deepEqual(a, { horror: { cast: ["tunde", "valentina"], monster: null } }, "what it was handed is not changed");
  assert.deepEqual(mergeRoomCast(null, "horror", { cast: ["x"], monster: null }), { horror: { cast: ["x"], monster: null } });
  assert.deepEqual(mergeRoomCast(b, "Not A Room", { cast: ["x"], monster: null }), b);
  assert.deepEqual(readRoomCast(packRoomCast(c)), c);
  assert.equal(packRoomCast(c), '{"horror":{"cast":[],"monster":"howl"},"drama":{"cast":["mei"],"monster":null}}');

  // THE PAGE — one key, this browser, every touch of it in try/catch
  assert.equal(count(ui, "window.localStorage.setItem(ROOM_CAST_KEY, "), 1);
  assert.equal(count(ui, "window.localStorage.getItem(ROOM_CAST_KEY)"), 2, "read to put them back, and read to merge at Start");
  assert.equal(count(model, '"mm-room-cast-v1"'), 1);
  // WRITTEN WHEN START IS PRESSED — not on every tap — and only for a room that cast its film
  const start = ui.slice(ui.indexOf("  const startRoom = () => {"), ui.indexOf("  const pickStarter = "));
  // (2026-12-01: the FILM gets the HALL's cast — hallIds: the picks, and in a house whoever we cast into its lit places;
  //  they are made the builder's picks BEFORE the builder is entered, so `filmCast` carries them. What is KEPT for the
  //  next visit is only who the CUSTOMER chose — hallPicks: the pair we cast into an untouched hall is not their cast,
  //  and kept it would stop the hall revolving in this browser for good.)
  assert.ok(start.includes("        const kept = mergeRoomCast(readRoomCast(window.localStorage.getItem(ROOM_CAST_KEY)), room.key, { cast: hallPicks, monster: pickedMonster?.id ?? null });\n        window.localStorage.setItem(ROOM_CAST_KEY, packRoomCast(kept));\n      } catch {"));
  assert.ok(!start.includes("cast: hallIds"), "the ones we cast are never written down as the customer's");
  assert.ok(start.includes("if (room && roomSynced && go.heroId === heroId) {") && start.includes("      else if (hallOn && hallIds.join(\",\") !== storyPick.join(\",\")) setStoryPick(hallIds);\n") && start.includes("castOurs.current = hallPicks.length && !(hallSaved && !hallHeld)"));
  assert.ok(start.indexOf("setStoryPick(hallIds)") < start.indexOf("enterFormat(go.heroId, go.rung);"));
  assert.ok(start.indexOf("window.localStorage.setItem(ROOM_CAST_KEY") < start.indexOf("enterFormat(go.heroId, go.rung);"));
  // PUT BACK in an effect (the server's page and the browser's first are the same), once a visit, only into empty slots,
  // never under a script — through the Cast step's own state, held to its roster, its monsters and its places
  const back = ui.slice(ui.indexOf("  const roomCastSeen = useRef<string | null>(null);"), ui.indexOf("  const roomRateOf = "));
  // (2026-12-01: leaving the room also starts the hall's revolving cast over — film-rooms.ts → revolves; and a cast that
  //  WAS kept is said to the hall, which then does not revolve over it — only one that still has PEOPLE in it, held to
  //  today's roster first: keptStopsRevolve(back), never the bare entry)
  assert.ok(back.includes("    try { kept = readRoomCast(window.localStorage.getItem(ROOM_CAST_KEY))[roomKey]; } catch { kept = undefined; /* a private window: nobody is remembered */ }\n    const back = cleanRoomCast(kept, {"));
  assert.ok(back.includes("    if (keptStopsRevolve(back)) setHallSaved(true);\n    if (back.cast.length) setStoryPick(back.cast);") && !back.includes("if (kept) setHallSaved(true);"));
  assert.ok(back.includes("useEffect(() => {\n    // (the room is left: the next walk in starts the hall's revolving cast over)\n    if (!roomKey) { roomCastSeen.current = null; setHallTurn(0); setHallHeld(false); setHallSaved(false); return; }\n    if (entered || anim === \"in\" || !room?.phase1 || !roomSynced || roomCastSeen.current === roomKey) return;\n    roomCastSeen.current = roomKey;\n    if (pageHasWork || storyPick.length > 0 || storyMonster) return;"));
  assert.ok(back.includes("try { kept = readRoomCast(window.localStorage.getItem(ROOM_CAST_KEY))[roomKey]; } catch { kept = undefined;"));
  assert.ok(back.includes("const back = cleanRoomCast(kept, { stars: pickRoster.map((r) => r.id), monsters: monsterRoster.map((r) => r.id), max: maxPick });"));
  assert.ok(back.includes("if (back.cast.length) setStoryPick(back.cast);") && back.includes("if (back.monster) setStoryMonster(back.monster);"));
  assert.ok(back.includes("}, [roomKey, roomSynced, entered]);"));
  // nothing of it is read while drawing: storage is touched in that effect and in Start's handler, nowhere else
  assert.ok(!/useState/.test(back), "a mark of the visit, not a second cast");
  // ANOTHER TELLING OF THE SAME ROOM keeps who is standing there (switchHero starts a cast over) — held to that telling's places
  const sync = ui.slice(ui.indexOf("  const syncRoom = (r: Room | null, pick: string | null) => {"), ui.indexOf("  const pickRoom = "));
  assert.ok(sync.includes("const stay = r && r.options.some((op) => op.heroId === heroId) ? { cast: storyPick, monster: storyMonster } : null;"));
  assert.ok(sync.indexOf("const stay = ") < sync.indexOf("switchHero(id);") && sync.indexOf("switchHero(id);") < sync.indexOf("setStoryPick(kept.cast); setStoryMonster(kept.monster);"));
  assert.ok(sync.includes("max: tells ? 3 : 2 });") && sync.includes("if (!stay || !next) return;"));
  // the view keeps none of it
  assert.ok(!/localStorage|sessionStorage/.test(view));
});

test("every new word of the room is in all five languages, and said through t()", () => {
  const dict = read("app", "lib", "ui-i18n-dict.ts");
  const said = (w: string) => assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
  // the view's
  for (const w of ["Surprise me", "How long?", "Shape", "A new shape draws every scene again, and your scene edits start over.", "That starts your script over — tap it again to go ahead.", "nothing is spent yet"]) {
    said(w);
    assert.ok(roomView.includes(`t(${JSON.stringify(w)})`), `the view says ${w} through t()`);
  }
  // the shapes' names, said through t(s.name)
  for (const s of ROOM_SHAPES) said(s.name);
  assert.ok(roomView.includes("<b>{t(s.name)}</b>"));
  // the page's
  for (const w of ["≈ {n} tokens", "{n} seconds", "Writing your story", "Your script is written — a new length writes it again."]) {
    said(w);
    assert.ok(ui.includes(`t(${JSON.stringify(w)}`), `the page says ${w} through t()`);
  }
  // a number keeps its place in every language
  for (const w of ["≈ {n} tokens", "{n} seconds"]) {
    const lines = dict.split("\n").filter((l) => l.startsWith(`  ${JSON.stringify(w)}: `));
    assert.equal(lines.length, 5, w);
    for (const l of lines) assert.equal(l.split("{n}").length - 1, 2, l);
  }
});
