/* THE LEAN SCENE ENGINE — the server part (2026-12-06; the pure rules are lean-scenes.ts — read its header first).
 *
 * generateTestMovie (film-dialogue.server.ts) asks leanFilm FIRST, once its script and cast are settled. leanFilm answers the
 * piece's id — the film was made here — or null: nothing was made, and the film is made exactly as today, below it.
 *
 * WHEN IT RUNS. ACTED_LEAN "off": never (nothing is read, asked or written). Otherwise: a photographed acted film (not a
 * drawn, cartoon or sung one) on the Kling engine (not Veo, not an engine on trial), not a board's seed job, not a film
 * today's engine has already begun (its clips are checkpointed), whose whole cast is our stock actors or people the story
 * invented (lean-scenes.ts → leanCastOf) — and EITHER the maker picked a Kling 4 engine on the page (film-engine-choice.ts:
 * the page offers it only to whom FILM_ENGINE_CHOICE allows), OR nobody picked and ACTED_LEAN allows it ("on": every film;
 * "admin", the default: a film whose shop belongs to an ADMIN_EMAILS account). A pick of Kling 3, Veo or an engine on trial
 * is today's engine.
 *
 * HOW A FILM IS MADE:
 *   1. THE PLACE PICTURES. Each place's picture is the BOARD's (the film's checkpointed masters — ckMasters — or its
 *      one-person picture, ckSoloMasters), unless the place's words changed since the board drew it (film-seeds.ts →
 *      placePrint). A place with none is drawn once (film-dialogue.server.ts → renderSceneFrame, the storyboard's own
 *      picture, from the place's first shot and the faces of our actors there) and kept (ckLean.places).
 *   2. THE CALLS (lean-scenes.ts → leanCalls): one per scene, split past the engine's longest call.
 *   3. EACH CALL on fal (kling/v4/reference-to-video, or its Flash): the place picture as the first frame, the stock actors as
 *      elements — their element pictures (public/cast-elements/<id>/) and, on Kling 4, their Kling voice (take-elements.server.ts
 *      → klingVoiceFor: made once by fal's create-voice; fal's Kling 4 schema names that same endpoint for its voice_id) — the
 *      shots, 1080p. Three in flight at once. Each request id is checkpointed the moment it is bought (ckLean.calls), so a
 *      restart waits on it again instead of buying it twice; each clip is checkpointed when it is on disk.
 *   4. ONE CALL FAILS (refused, failed, timed out, a clip that does not download) → the WHOLE film is made today's way at once
 *      (the calls still in flight are not waited on): logged, written down (ckLean.failed — a restart never tries lean again)
 *      and null. Nothing is re-voiced, trimmed or sped up.
 *   5. THE FILM: the clips joined in order with straight cuts (assembleTestMovie — the acted film's own join), levelled
 *      (film-loudness.server.ts → levelFilm), a short fade at the very end (the last clip's last 0.6 s, picture and sound),
 *      the maker's captions if asked, the poster, and the piece written as an acted film is (kind "testmovie", its template,
 *      shots, poster, series record) — with `lean` in its meta: the engine, each call's request id, shots and seconds. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  LEAN_ENGINES, leanMakerVoice, aspectOfSize, continuedFrom, returnedFrom, leanSoften, turnsOf, leanPromptMode, leanAllowed, leanCalls, leanFiguresOf, leanTargetSeconds, shortLook, stockForLook, wearOf, leanCastOf, leanCost, leanEngineOf, leanMode, leanRequestBody, leanSeconds, leanStockVoices,
  type LeanAspect, type LeanCall, type LeanCastIn, type LeanEngine, type LeanPerson, type LeanScriptShot,
  PLACE_REAL_HINT, EMPTY_THE_BOARD, closeFraming, emptyPlaceVisual, isCrowded, openingAsk, outsideSightOf, wholeOutfit, roomSaidEmpty, throughGlass, closeOnThing, sentencesOf, revealOf, creatureHeight, voicesLocked, wanDressAsk, recurringThings, thingAsk, takesMakerVoice } from "./lean-scenes.ts";
import { ELEMENT_CAST_IDS, ELEMENT_PICTURES, elementFileUrl, elementRefsFor, nameToken, stockIdOfFace } from "./take-elements.ts";
import { filmTold, applyFitChanges, chainOn, leanCustomAllowed, leanCustomMode, namedIn, lookWithWear, oneTake, runsAtUs, startsOn, wholeShots } from "./lean-scenes.ts";
import { isCharacterVoice } from "./character-voices.ts";
import { placePrint, seedPrintsOf } from "./film-seeds.ts";

type Env = Record<string, string | undefined>;
type Ckpt = (patch: Record<string, unknown>) => Promise<void>;
type FilmAspect = "9:16" | "16:9" | "1:1";

/** What generateTestMovie hands over — everything a lean film is made from. */
export type LeanFilmIn = {
  shopId: string;
  jobId?: string;
  section?: string;
  topic?: string;
  template: { key: string; name: string; sceneHint?: string };
  treatment: { /** the idea's own monster (own-people.server.ts), in its cast by this name */ ownThing?: { name: string; look: string }; title?: string; scenes: LeanScriptShot[]; cast?: string[]; musicMood?: string; /** the length asked (natural-lines.ts → secondsBudget) */ targetSeconds?: number; /** the extra people's faces drawn at Start */ faces?: Record<string, string>; /** …or the stock actor picked at Start to play each (stockForLook) */ figureStock?: Record<string, string> };
  /** the film's cast as the engine settled it (castActors), each with ownVoice: a voice the maker chose */
  cast: ReadonlyArray<NonNullable<LeanCastIn> & { voiceId?: string | null; look?: string | null }>;
  /** the cast as the maker posted it — billed on the poster */
  posterCast?: ReadonlyArray<{ name?: string | null; faceUrl?: string | null }> | null;
  photoreal: boolean;
  /** the film's engine as today's path names it: "kling3", "veo", "trial:<key>" */
  engine: string;
  /** what the maker picked on the page (film-engine-choice.ts), "" for nothing */
  chosen?: string | null;
  aspect: FilmAspect;
  captions?: string;
  series?: { id: string; title: string; episode: number } | null;
  seedsOnly?: boolean;
  resume: { ckMasters?: string; ckSeedPrints?: string; ckClips?: string[] };
  ckpt: Ckpt;
};

/** What a lean film keeps on its job's row (ckLean), so a restart picks it up and never buys a call twice. */
export type LeanKept = { engine?: string; places: Record<string, string>; calls: Record<string, { rid?: string; clip?: string; /** the take whose last frame it started on */ from?: number }>; failed?: string; /** how many calls the film is (the Archive card's "Filming part 1 of 2" — leanStage) */ total?: number; /** each writer-cast person's drawn portrait, by figureId (lean-scenes.ts → leanFiguresOf) — drawn once */ faces?: Record<string, string> };
export const leanKeptOf = (raw: unknown): LeanKept => {
  let v: unknown = raw;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { v = null; } }
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const places: Record<string, string> = {};
  for (const [k, u] of Object.entries((r.places && typeof r.places === "object" ? r.places : {}) as Record<string, unknown>)) if (typeof u === "string" && u) places[k] = u;
  const calls: LeanKept["calls"] = {};
  for (const [k, c] of Object.entries((r.calls && typeof r.calls === "object" ? r.calls : {}) as Record<string, unknown>)) {
    const x = (c && typeof c === "object" ? c : {}) as Record<string, unknown>;
    calls[k] = { ...(typeof x.rid === "string" && x.rid ? { rid: x.rid } : {}), ...(typeof x.clip === "string" && x.clip ? { clip: x.clip } : {}), ...(Number.isInteger(x.from) && Number(x.from) >= 0 ? { from: Number(x.from) } : {}) };
  }
  const faces: Record<string, string> = {};
  for (const [k, u] of Object.entries((r.faces && typeof r.faces === "object" ? r.faces : {}) as Record<string, unknown>)) if (typeof u === "string" && u) faces[k] = u;
  return { ...(typeof r.engine === "string" ? { engine: r.engine } : {}), places, calls, ...(typeof r.failed === "string" && r.failed ? { failed: r.failed } : {}), ...(Object.keys(faces).length ? { faces } : {}), ...(Number(r.total) > 0 ? { total: Math.round(Number(r.total)) } : {}) };
};

/** WHERE A LEAN FILM IS, for the Archive's card (2026-12-07 — the owner: "UI improvements… simplification and accuracy"; a
 *  lean film said only "Rendering" for 15–20 minutes, with the old engine's far longer estimate): "Filming part 1 of 2" while
 *  its calls are made, "Finishing: sound and joins" once every clip is in; and its own estimate — about LEAN_CALL_SECONDS a
 *  part and LEAN_FINISH_SECONDS to finish. null: not a lean film, or nothing kept yet. */
export const LEAN_CALL_SECONDS = 420;
export const LEAN_FINISH_SECONDS = 180;
export function leanStage(raw: unknown): { stage: string; typicalSec: number } | null {
  const k = leanKeptOf(raw);
  if (!k.total || k.failed) return null;
  const done = Object.values(k.calls).filter((c) => !!c.clip).length;
  return { stage: done < k.total ? `Filming part ${Math.min(done + 1, k.total)} of ${k.total}` : "Finishing: sound and joins", typicalSec: LEAN_FINISH_SECONDS + k.total * LEAN_CALL_SECONDS };
}

/** A call's place in ckLean: its scene and part ("3.0") — the same for the same script after a restart. */
export const callKey = (c: Pick<LeanCall, "scene" | "part">): string => `${c.scene}.${c.part}`;

export type LeanDeps = {
  env: () => Env;
  base: () => string;
  falEnabled: () => boolean;
  /** the shop's account is on ADMIN_EMAILS */
  isAdminShop: (shopId: string) => Promise<boolean>;
  /** a key of the job's own row (ckSoloMasters, ckLean) */
  kept: (jobId: string | undefined, key: string) => Promise<string | undefined>;
  voiceFor: (id: string) => Promise<string>;
  /** a voice the maker chose, as Kling's own voice id (maker-voice.server.ts); "" when it cannot be made */
  makerVoice?: (voiceId: string) => Promise<string>;
  /** (Wan) a few seconds of a voice the maker chose, spoken by the CLONE, as a link — "" when it cannot be made */
  makerSample?: (voiceId: string) => Promise<string>;
  /** a /renders picture's width and height ([0, 0] when it cannot be read) */
  sizeOf: (url: string) => Promise<[number, number]>;
  drawPlace: (o: { visual: string; sceneHint: string; faces: string[]; names: string[]; aspect: FilmAspect; /** a picture of the room to keep exactly (the figure is drawn INTO it) */ room?: string; /** an EMPTY place: its own words whole, no two-shot staging line */ empty?: boolean }) => Promise<string | null>;
  /** draw ONE figure INTO a picture — picture 1 the place, picture 2 the figure's own photo (image-generation.server.ts →
   *  renderFigureInto). The first sight and the creature outside go here: drawPlace's room path dropped the photo. `room` ""
   *  draws from the words and the figure's photo alone (picture 1 is then the figure) — the view at a window. */
  drawInto?: (o: { room: string; figure: string; ask: string; aspect: FilmAspect; plain?: boolean }) => Promise<string | null>;
  /** a casting portrait of a person the writer cast, from the writer's words (film-dialogue.server.ts → renderActorPortrait);
   *  absent or null: that person is spoken for by name only, as before */
  /** a take's first frame, with its people in it — looked at; null when none came out right (openingAsk) */
  drawOpening?: (p: { place: string; refs: string[]; ask: string; who: ReadonlyArray<{ name: string; look: string; creature: boolean }>; aspect: string }) => Promise<string | null>;
  drawPortrait?: (look: string, what?: "creature" | "animal") => Promise<string | null>;
  /** LEAN_CUSTOM: the portraits of the shop's own avatars with a turnaround ready (own-elements.server.ts → ownFigureFaces) */
  ownFigures?: (shopId: string) => Promise<string[]>;
  /** …and one's element set, built from that turnaround at first use (→ ownElementSet); null: it cannot be */
  ownSet?: (shopId: string, face: string) => Promise<{ front: string; refs: string[] } | null>;
  /** our stock actors who can be elements, with their looks — who may PLAY a writer-cast person (lean-scenes.ts → stockForLook) */
  stockRoster?: () => Promise<Array<{ id: string; desc: string }>>;
  submit: (model: string, body: Record<string, unknown>) => Promise<string>;
  poll: (model: string, requestId: string, maxMs: number) => Promise<string>;
  /** the clip at `url`, downloaded into the render folder — its local path */
  fetchClip: (url: string, tag: string) => Promise<string>;
  onDisk: (localPath: string) => boolean;
  /** THE DRAWN FIRST SIGHT, LOOKED AT (round 40: drawn into the room, he stood in the open, lit and large): true when the
   *  figure is small, partly hidden and in shadow; null when it cannot be read (the picture is then taken as it is) */
  lookSight?: (url: string) => Promise<boolean | null>;
  /** THE CREATURE DRAWN OUTSIDE, LOOKED AT: true when the figure stands beyond a window's glass, outside the room; false when it
   *  is inside; null when it cannot be read (the picture is then taken as it is) */
  lookOutside?: (url: string) => Promise<boolean | null>;
  /** THE CREATURE DRAWN INTO THE FRAME BEFORE, LOOKED AT: true when it stands at a believable full size, on the floor, not
   *  glowing; false when it came out a doll, floating or pasted; null when it cannot be read (the picture is then taken) */
  /** true: right; false: wrong (a doll, child-sized, twice, floating, pasted, glowing); "small": real, but shorter than its size */
  lookReveal?: (url: string, size?: string, before?: string, where?: { words: string; moved: boolean }) => Promise<boolean | "small" | null>;
  /** THE WORDS FIT THE PICTURE: the frame a take goes on from, and its first shot's words (with who each @Element is) → small
   *  {from, to} changes for words that put someone beside a thing that is not beside them there; null when it could not look */
  fitToStart?: (url: string, words: string, who: Record<string, string>) => Promise<Array<{ from: string; to: string }> | null>;
  /** the last frame of a clip, as a /renders picture — the first frame of the part of its scene that comes next
   *  (lean-scenes.ts → continuedFrom); "" or absent: that part has no first frame, the place is its @Image1 (PLACE_REF) */
  lastFrame?: (clipPath: string) => Promise<string>;
  /** a frame at a second of a clip — the people's own frame before a cutaway to the creature (lean-scenes.ts → peopleThere) */
  frameAt?: (clipPath: string, seconds: number) => Promise<string>;
  /** the room's sound asked for as soon as the takes are known (lean-ambience.server.ts → warmAmbience); live only */
  warmSound?: (calls: ReadonlyArray<{ where: string; placeKey: string }>, log: (s: string) => void) => void;
  /** the same /renders picture with its light gone (acted-grammar.ts → LIGHTS_OUT_GRADE) — a call that opens in the dark */
  darken?: (rel: string) => Promise<string>;
  /** the clip graded down to the dead light (Kling lights a dark call again; the grade keeps it dark) — its new path */
  darkenClip?: (clip: string) => Promise<string>;
  finish: (o: LeanFinishIn) => Promise<string>;
  log: (line: string) => void;
};
/** How long one call is waited on: a 30-second Kling 4 call took ~6½ minutes on the bench; fal's queue adds its own. */
export const LEAN_WAIT_MS = 30 * 60_000;
/** Calls in flight at once. */
export const LEAN_PARALLEL = 3;

const why = (e: unknown): string => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
const parse = (s: string | undefined | null): Record<string, unknown> => { try { const v = JSON.parse(String(s || "")); return v && typeof v === "object" ? (v as Record<string, unknown>) : {}; } catch { return {}; } };
const absOf = (base: string, u: string): string => (/^https?:\/\//.test(u) ? u : `${base}${u.startsWith("/") ? "" : "/"}${u}`);

/** THE LEAN FILM, or null — "make it today's way". Never throws: anything that goes wrong is logged and is a null. */
export async function leanFilm(o: LeanFilmIn, deps: LeanDeps = liveDeps): Promise<string | null> {
  let mode: ReturnType<typeof leanMode>;
  try { mode = leanMode(deps.env()); } catch { return null; }
  if (mode === "off") return null;
  const run = async (p: LeanFilmIn): Promise<string | null> => {
    try { return await leanFilmRun(p, mode as "admin" | "on", deps); }
    catch (e) {
      deps.log(`[lean] not made lean — made today's way: ${why(e)}`);
      try { await p.ckpt({ ckLean: JSON.stringify({ ...leanKeptOf(await deps.kept(p.jobId, "ckLean")), failed: why(e).slice(0, 200) }) }); } catch { /* the record is only a record */ }
      return null;
    }
  };
  // (WAN THAT WILL NOT MAKE IT HANDS OVER TO KLING 4 — 2026-12-23, before Wan became the default: a refused take sent the whole film to
  //  today's shot-by-shot engine, an hour of it. The same film, the same places, on Kling 4 at the same size, at the price quoted. Once:
  //  a job started again after that goes on with Kling. WAN_FALLBACK=off: today's engine, as before.)
  const wan = leanEngineOf(o.chosen);
  if (wan?.family !== "wan" || deps.env().WAN_FALLBACK === "off") return run(o);
  const onKling = { ...o, chosen: wan.resolution === "1080p" ? "kling4" : "kling4720" };
  const record = async () => leanKeptOf(await deps.kept(o.jobId, "ckLean").catch(() => ""));
  const before = await record();
  if (before.engine && leanEngineOf(before.engine)?.family !== "wan") return run(onKling);
  // (a Wan take still in the air writes no more once Kling has the film: the record is Kling's)
  let handedOver = false;
  const made = await run({ ...o, ckpt: async (p) => { if (!handedOver) await o.ckpt(p); } });
  if (made) return made;
  const after = await record();
  // (not a film for this path at all: nothing failed; or every take came back and only the joining did — it is joined again as it is)
  if (!after.failed || (!!after.total && Object.values(after.calls).filter((x) => !!x.clip).length >= after.total)) return null;
  deps.log(`[lean] ${wan.name} did not make it — the same film on Kling 4: ${after.failed.slice(0, 140)}`);
  handedOver = true;
  try { await o.ckpt({ ckLean: JSON.stringify({ engine: onKling.chosen, places: after.places, calls: {} }) }); } catch { return null; }
  return run(onKling);
}

/** Why this film is not one for the lean path ("" — it is), before anything is read or asked. */
export function leanRefusal(o: Pick<LeanFilmIn, "seedsOnly" | "photoreal" | "engine" | "resume" | "chosen">): string {
  if (o.seedsOnly) return "a board's seed job";
  if (o.chosen && !leanEngineOf(o.chosen)) return `the maker picked ${o.chosen}`;
  if (!o.photoreal) return "not a photographed film (drawn, cartoon or sung)";
  if (o.engine !== "kling3") return `its engine is ${o.engine}`;
  if (o.resume.ckClips?.length) return "today's engine has already begun it";
  return "";
}

async function leanFilmRun(o: LeanFilmIn, mode: "admin" | "on", deps: LeanDeps): Promise<string | null> {
  const refused = leanRefusal(o);
  if (refused) { if (!o.seedsOnly) deps.log(`[lean] not this film — ${refused}: today's engine`); return null; }
  const chosen = leanEngineOf(o.chosen);
  // (a Kling 4 engine the maker PICKED was offered to them by the page's own switch; nothing picked: ACTED_LEAN decides)
  if (!chosen && !leanAllowed(mode, mode === "admin" ? await deps.isAdminShop(o.shopId).catch(() => false) : false)) return null;
  // (CUSTOM CREATURES AND AVATARS — lean-scenes.ts → leanCustomMode, LEAN_CUSTOM: operators only by default; the page's price
  //  and the action's charge read the same rule, lean-fallback.ts → leanFallbackWhy)
  const customMode = leanCustomMode(deps.env());
  // (asked only when a cast member needs it: a creature, the thing, or a face that is not one of our actors)
  const needsCustom = o.cast.some((c) => c && (c.kind === "monster" || c.role === "threat" || (!!c.faceUrl && !ELEMENT_CAST_IDS.includes(stockIdOfFace(c.faceUrl)))));
  const custom = needsCustom && customMode !== "off" && leanCustomAllowed(customMode, customMode === "admin" ? await deps.isAdminShop(o.shopId).catch(() => false) : false);
  const ownFaces = custom && deps.ownFigures ? await deps.ownFigures(o.shopId).catch(() => [] as string[]) : [];
  const cast = leanCastOf(o.cast.map((c) => ({ ...c, charVoice: isCharacterVoice(c.voiceId || ""), figure: ownFaces.includes(String(c.faceUrl || "").split(/[?#]/)[0]) })), { custom, makerVoices: takesMakerVoice(chosen || LEAN_ENGINES.kling4), speakers: (o.treatment.scenes || []).flatMap((s) => turnsOf(s?.caption).map((t) => t.speaker)).filter(Boolean) });
  if (!cast.ok) { deps.log(`[lean] not this film — ${cast.why}: today's engine`); return null; }
  const kept = leanKeptOf(await deps.kept(o.jobId, "ckLean"));
  // (A FAILED FINISH IS TRIED AGAIN WITH ITS OWN TAKES — 12-20, "Room Nine": its three takes came back, paid, and the join could
  //  not be written (the disk was full); every retry then went to today's engine, which drew everything again and failed. When
  //  every take of the run is back and still on the disk, the run goes on: its takes are kept (nothing is asked of Kling again)
  //  and only the finish is made again. LEAN_RETRY_FINISH=off: today's engine, as before.)
  const takesBack = !!kept.total && Object.keys(kept.calls).length >= kept.total && Object.values(kept.calls).every((x) => !!x.clip && deps.onDisk(x.clip));
  if (kept.failed && !(takesBack && deps.env().LEAN_RETRY_FINISH !== "off")) { deps.log(`[lean] this film's lean run failed before (${kept.failed.slice(0, 120)}) — today's engine`); return null; }
  if (kept.failed) deps.log(`[lean] this film's ${kept.total} take(s) all came back before it failed (${kept.failed.slice(0, 120)}) — the same takes, joined again (nothing asked of Kling again)`);
  const engine: LeanEngine = chosen || (kept.engine ? leanEngineOf(kept.engine) : null) || LEAN_ENGINES.kling4;
  const base = deps.base();
  if (!base || !deps.falEnabled()) { deps.log("[lean] no fal key or no site address — today's engine"); return null; }
  const scenes = o.treatment.scenes || [];
  if (!scenes.length) return null;
  // (a maker's own avatar: its element set, built from its own turnaround once — never at Register; one that cannot be built
  //  sends the film to today's engine, priced at no more than the page showed)
  const ownSets: Record<string, { front: string; refs: string[] }> = {};
  for (const p of cast.people) {
    if (!p.own) continue;
    const set = deps.ownSet ? await deps.ownSet(o.shopId, p.own).catch(() => null) : null;
    if (!set || !set.front || !set.refs.length) { deps.log(`[lean] not this film — ${p.name}'s element pictures could not be built from their turnaround: today's engine`); return null; }
    ownSets[p.id] = set;
    deps.log(`[lean] ${p.name}: their own element set, from their turnaround (${set.refs.length + 1} pictures)`);
  }

  // 1) THE PLACE PICTURES — the board's, unless its place's words changed since; else drawn once and kept
  const masters = parse(o.resume.ckMasters) as Record<string, { url?: unknown; a?: unknown; b?: unknown; aOnLeft?: unknown }>;
  const solos = parse(await deps.kept(o.jobId, "ckSoloMasters")) as Record<string, { url?: unknown; who?: unknown }>;
  const prints = seedPrintsOf(o.resume.ckSeedPrints);
  const present: Record<string, string[]> = {};
  const sides: Record<string, { left: string; right: string }> = {};
  for (const [k, m] of Object.entries(masters)) {
    const a = typeof m?.a === "string" ? m.a : "", b = typeof m?.b === "string" ? m.b : "";
    if (a || b) present[k] = [a, b].filter(Boolean);
    if (a && b) sides[k] = m.aOnLeft === false ? { left: b, right: a } : { left: a, right: b };
  }
  for (const [k, s] of Object.entries(solos)) if (!present[k] && typeof s?.who === "string" && s.who) present[k] = [s.who];
  // 0) THE WRITER'S OTHER PEOPLE — a face each, drawn once from the writer's words and kept (lean-scenes.ts → leanFiguresOf;
  //    the owner: "generate the reference face of them before shipping to video"). One that cannot be drawn is spoken for by
  //    name, as before — never a reason to leave the lean path.
  // (drawn at Start and shown on the storyboard — treatment.faces — or kept from a run before)
  const faces: Record<string, string> = { ...(o.treatment.faces || {}), ...(kept.faces || {}) };
  // (a cast name with NO face — the dialogue engine adds every speaker, and "THE CLIENT" speaks now — is no actor of ours: it is
  //  one of the writer's people, cast below like any other. "Fluent Through Omar", 2026-12-07: the faceless CLIENT stood in the
  //  cast, so the client was never handed to Kling, and Kling made up a man in a navy suit.)
  const castPeople = cast.people.filter((p) => !!p.id);
  const figures = leanFiguresOf(o.treatment.cast, castPeople, o.template.key, castPeople.some((p) => p.creature) ? null : o.treatment.ownThing?.name);
  // (…PLAYED BY ONE OF OUR STOCK ACTORS when one fits — lean-scenes.ts → stockForLook; the owner: "make the client thing work
  //  being told the first time": four angles hold where one drawn portrait did not. Picked at Start (treatment.figureStock,
  //  shown on the storyboard) or here; never one of the film's own cast, never twice.)
  const playedBy: Record<string, string> = { ...(o.treatment.figureStock || {}) };
  const roster = deps.stockRoster ? await deps.stockRoster().catch(() => []) : [];
  const taken = castPeople.map((p) => p.id);
  for (const f of figures) {
    if (f.other) { delete playedBy[f.id]; continue; }
    if (!playedBy[f.id] && roster.length) playedBy[f.id] = stockForLook(f.look, [...taken, ...Object.values(playedBy)], roster);
    if (playedBy[f.id]) deps.log(`[lean] ${f.name}: played by our ${playedBy[f.id]} (the writer's words: "${f.look.slice(0, 70)}")`);
  }
  for (const f of figures) {
    if (playedBy[f.id] || faces[f.id] || !deps.drawPortrait) continue;
    const url = await deps.drawPortrait(f.look, f.other ? (f.creature ? "creature" : "animal") : undefined).catch((e) => { deps.log(`[lean] ${f.name}: the face could not be drawn (${why(e)})`); return null; });
    if (url) { faces[f.id] = url; deps.log(`[lean] ${f.name}: a face drawn from the writer's words — "${f.look.slice(0, 80)}"`); }
    else deps.log(`[lean] ${f.name}: no face — spoken for by name`);
  }
  const stockLook = (id: string): string => shortLook(roster.find((r) => r.id === id)?.desc || "");
  // ONE OUTFIT A FILM (lean-scenes.ts → wearOf; the owner: "mei attire change… from a white shirt to black shirt"): what each
  // cast entry says they wear rides at their first mention in every call — our actors' photos are all one plain dark tee,
  // so without words every call dressed them its own way.
  const boardLooks = parse(await deps.kept(o.jobId, "ckCastLooks")) as Record<string, unknown>;
  const boardWear = (name: string): string => {
    if (process.env.LEAN_BOARD_WEAR === "off") return "";
    const k = Object.keys(boardLooks).find((x) => !x.startsWith("@") && nameToken(x) === nameToken(name));
    const worn = Object.keys(boardLooks).find((x) => x.startsWith("@worn:") && nameToken(x.slice(6)) === nameToken(name));
    if (worn && typeof boardLooks[worn] === "string") return `wearing ${String(boardLooks[worn]).replace(/^wearing\s+/i, "")}`;
    const w = k && typeof boardLooks[k] === "string" ? wearOf(String(boardLooks[k])) : "";
    return w;
  };
  // (everything the board says this person wears, uncut — wholeOutfit's check for the skirt or dress wearOf's line can cut off)
  const boardAll = (name: string): string => Object.keys(boardLooks).filter((x) => typeof boardLooks[x] === "string" && nameToken(x.startsWith("@worn:") ? x.slice(6) : x.startsWith("@") ? "" : x) === nameToken(name)).map((x) => String(boardLooks[x])).join(" ");
  const entryOf = (name: string): string => (Array.isArray(o.treatment.cast) ? (o.treatment.cast as unknown[]).map(String).find((e) => nameToken(e.split(/[,:—–(]/)[0]) === nameToken(name)) || "" : "");
  const people: LeanPerson[] = [
    // (no outfit in the script: our actor wears what their photos show — the one plain tee — in every call, never a new one)
    // (2026-12-18, rounds 25–28: the board's pictures dressed JAMAL in his portrait's navy tee, then the film put him in whatever
    //  sweater the writer named — the pictures he approved were not the film. One outfit: the board's — the story's wardrobe when
    //  the film was dressed for it ("@worn:"), else what their portrait shows. LEAN_BOARD_WEAR=off: the writer's words, as before.)
    // (…and ONE WHOLE OUTFIT for a person, never a creature — wholeOutfit gives a top-only line its trousers, the same in every call)
    ...castPeople.map((p) => { const said = boardWear(p.name) || wearOf(entryOf(p.name)) || (ELEMENT_CAST_IDS.includes(p.id) ? PHOTO_WEAR : ""); const wear = p.creature ? said : wholeOutfit(said, `${boardAll(p.name)} ${entryOf(p.name)}`); return wear && !p.look ? { ...p, look: wear } : p; }),
    ...figures.filter((f) => playedBy[f.id] || faces[f.id]).map((f) => (playedBy[f.id]
      // (one of our actors plays them: the face is the actor's, the clothes are the writer's — "a tailored grey suit")
      ? { name: f.name, id: playedBy[f.id], look: [stockLook(playedBy[f.id]).replace(/,?\s*wearing .*$/i, ""), wholeOutfit(wearOf(f.look), f.look)].filter(Boolean).join(", ") }
      : { name: f.name, id: f.id, face: faces[f.id], look: f.creature ? shortLook(f.look) : lookWithWear(f.look), ...(f.creature ? { creature: true } : {}) })),
  ];
  // (held to the length asked — its script's shots at the lean pace: lean-scenes.ts → leanTargetSeconds, stretchToLength)
  // (HOW EACH CALL IS SENT — lean-scenes.ts → leanPromptMode: Kling's own structure unless LEAN_PROMPT=shots. Only
  //  operators' films are lean today — ACTED_LEAN — so the guide is the A/B until lean films reach customers)
  const guide = engine.multiPrompt && leanPromptMode() === "guide";
  deps.log(`[lean] calls sent ${guide ? "as ONE prompt in Kling's structure (roles, cast count, look, timed shots, audio)" : "shot by shot (multi_prompt)"}`);
  // (NOBODY IS "ALREADY IN" AN EMPTY ROOM — 12-19: the board's picture of a place shows two people, and the takes were told so
  //  ("@Element1 and @Element2 in frame") and sent both faces — but the picture the take is given is the EMPTY room (LEAN_EMPTY_PLACE),
  //  so the second face had nothing to stand on: MEI on the basement stairs, in takes whose shots never name her. With the whole
  //  shot sent, who is in a take is who its shots show. LEAN_BOARD_PRESENT=on: the board's people, as before.)
  const boardPeople = String(deps.env().LEAN_EMPTY_PLACE || "").trim().toLowerCase() === "off" || !wholeShots() || process.env.LEAN_BOARD_PRESENT === "on";
  if (!boardPeople && Object.keys(present).length) deps.log(`[lean] the board's pictures show people in ${Object.keys(present).length} place(s) — not told to the takes: each take is given the EMPTY room and who its own shots show`);
  const calls = leanCalls({ told: !!filmTold(o.treatment as Parameters<typeof filmTold>[0]), scenes, people, targetSeconds: Number(o.treatment.targetSeconds) > 0 ? Number(o.treatment.targetSeconds) : leanTargetSeconds(scenes.length), genre: o.template.key, topic: o.topic, present: boardPeople ? present : {}, sides: boardPeople ? sides : {}, maxSeconds: engine.maxSeconds, ...(engine.chainMax ? { chainMax: engine.chainMax } : {}) });
  // (THE ROOM'S SOUND IS ASKED FOR NOW — lean-ambience.server.ts → warmAmbience: the bed has the whole render to be made)
  try { deps.warmSound?.(calls, deps.log); } catch { /* never fatal */ }
  if (!calls.length) return null;
  // (THE WRITER'S OWN PROMPT — lean-scenes.ts → filmTold: a film that is one take is sent the words its writer wrote for the engine)
  if (calls.length === 1 && calls[0].whole) { const told = filmTold(o.treatment as Parameters<typeof filmTold>[0]); if (told) { calls[0].story = told; deps.log(`[lean] the writer's own prompt is sent (${told.length} characters)`); } else deps.log("[lean] no prompt of the writer's for this script as it stands — its shots are told in order"); }
  deps.log(`[lean] ${engine.name} — ${calls.length} call(s), ${leanSeconds(calls)} s, ≈ $${leanCost(calls, engine.perSecond).toFixed(2)}: ${calls.map((c) => `scene ${c.scene + 1}${c.part ? `.${c.part + 1}` : ""} ${c.seconds}s (${c.shots.length} shots)`).join(" · ")}`);
  const state: LeanKept = { engine: engine.key, places: { ...kept.places }, calls: { ...kept.calls }, total: calls.length, ...(Object.keys(faces).length ? { faces } : {}) };
  const save = async (): Promise<void> => { try { await o.ckpt({ ckLean: JSON.stringify(state), ckBeat: Date.now() }); } catch { /* a beat that fails is skipped */ } };
  await save();
  const pictures: Record<string, string> = {};
  // (ONE TAKE OPENS ON THE BOARD'S PICTURE — 12-20: the picture the maker approved, per place, unless its words changed since)
  const boardPics: Record<string, string> = {};
  // (THE BOARD NEVER HAD THE FACES OF PEOPLE THE STORY INVENTED — 12-23, Ali and Sara: it drew two children of its own, in other clothes on the road
  //  than in the market, and the film, opening on those pictures, wore whatever each showed. A place with such a person in it takes the board's ROOM,
  //  emptied, and its first frame is drawn with their own portraits (drawOpening). LEAN_BOARD_STRANGERS=on: opens on the board, as before.)
  const strangers = (k: string): boolean => process.env.LEAN_BOARD_STRANGERS !== "on" && !!deps.drawOpening && calls.some((x) => x.placeKey === k && x.elements.some((p) => !p.creature && figures.some((f) => (f.id === p.id || playedBy[f.id] === p.id) && !(o.treatment.faces || {})[f.id])));
  // (the storyboard's picture of a place, unless its words changed since it was drawn)
  const boardOf = (k: string): string => { const p = prints[k]; if (p && p.words !== placePrint(scenes, k, { topic: o.topic, solo: !!p.solo })) return ""; return typeof masters[k]?.url === "string" ? (masters[k].url as string) : typeof solos[k]?.url === "string" ? (solos[k].url as string) : ""; };
  if (calls.length === 1 && calls[0].whole) {
    const c = calls[0]; c.onBoard = !!boardOf(c.placeKey) && !strangers(c.placeKey);
    const seen = new Set([c.placeKey]);
    c.boards = c.shots.flatMap((s) => { const k = s.newPlaceKey || ""; if (!k || seen.has(k)) return []; seen.add(k); const url = boardOf(k); return url ? [{ place: s.newPlace || "", image: absOf(deps.base(), url) }] : []; });
    deps.log(`[lean] the storyboard's pictures are filmed: ${c.onBoard ? "it opens on the first" : "NOT the first (none that is this script's)"}, ${c.boards.length} more place(s)`);
  }
  for (const c of calls) {
    const k = c.placeKey;
    if (pictures[k]) continue;
    const p = prints[k];
    const stale = !!p && p.words !== placePrint(scenes, k, { topic: o.topic, solo: !!p.solo });
    if (!stale) { const bp = typeof masters[k]?.url === "string" ? (masters[k].url as string) : typeof solos[k]?.url === "string" ? (solos[k].url as string) : ""; if (bp) boardPics[k] = bp; }
    // THE PLACE IS DRAWN EMPTY (2026-12-07 — the owner: "Why does the second Omar keep popping up"): @Image1 is a reference
    // Kling reads PEOPLE from, and the board's pictures (and the place drawn with the cast in it) have the cast standing there
    // — in their own clothes, from their own portraits. Kling filmed them as extra people beside the elements: the man in a
    // black tee behind the opening wide, the navy-suit "second Omar" at the end. The people come from the elements alone; the
    // place picture is the empty room. LEAN_EMPTY_PLACE=off: the board's picture, as before.
    const emptyPlace = String(deps.env().LEAN_EMPTY_PLACE || "").trim().toLowerCase() !== "off";
    const board = !emptyPlace && !stale ? (typeof masters[k]?.url === "string" ? (masters[k].url as string) : typeof solos[k]?.url === "string" ? (solos[k].url as string) : "") : "";
    if (board) { pictures[k] = board; deps.log(`[lean] "${k.slice(0, 40)}" — the board's picture is the first frame`); continue; }
    const keptKey = emptyPlace ? `empty:${k}` : k;
    if (state.places[keptKey]) { pictures[k] = state.places[keptKey]; continue; }
    // (NO EMPTY ROOM DRAWN FOR NOTHING — 12-20: a one-take film's only call in a place opens on the board's own picture, which
    //  is its place picture too — the empty room was drawn and never used. Not when that call starts on something else.)
    if (emptyPlace && boardPics[k] && !strangers(k) && oneTake() && process.env.LEAN_BOARD_START !== "off" && calls.filter((x) => x.placeKey === k).length === 1 && !calls.find((x) => x.placeKey === k)?.there) {
      pictures[k] = boardPics[k];
      deps.log(`[lean] "${k.slice(0, 40)}" — no empty room drawn: the film opens on the board's own picture`);
      continue;
    }
    // (THE EMPTY ROOM IS THE BOARD'S ROOM — 12-20, "Room Nine, Thin Walls": a film of several takes in one place opens on the
    //  board's picture, and a take that does not go on from a frame is given the place's empty room — drawn afresh from the
    //  words, a second drawing of them and so never quite the board's room. With a board picture, the empty room is that picture
    //  with its people taken out (renderFigureInto, no figure — lean-scenes.ts → EMPTY_THE_BOARD): the same room in every take.
    //  Tried on a real frame first: both draws kept the room exactly. LEAN_EMPTY_FROM_BOARD=off, or LEAN_BOARD_START=off: drawn
    //  from the words, as before.)
    if (emptyPlace && boardPics[k] && deps.drawInto && process.env.LEAN_EMPTY_FROM_BOARD !== "off" && process.env.LEAN_BOARD_START !== "off") {
      const boardKey = `emptyOfBoard:${k}`;
      if (state.places[boardKey]) { pictures[k] = state.places[boardKey]; continue; }
      const emptied = await deps.drawInto({ room: absOf(base, boardPics[k]), figure: "", ask: EMPTY_THE_BOARD, aspect: o.aspect }).catch(() => null);
      if (emptied) {
        pictures[k] = state.places[boardKey] = emptied;
        deps.log(`[lean] "${k.slice(0, 40)}" — the empty room is the board's own picture with its people taken out: the same room in every take`);
        await save();
        continue;
      }
      deps.log(`[lean] "${k.slice(0, 40)}" — the board's picture could not be emptied: the empty room is drawn from the words`);
    }
    if (emptyPlace) {
      const real = String(deps.env().LEAN_PLACE_REAL || "").trim().toLowerCase() !== "off";
      // (THE WHOLE ASK ARRIVES — 12-19: the picture model was handed its first 500 characters and a "TWO-SHOT… BOTH characters"
      //  line for a room with nobody in it; `empty` sends the place's own words whole — lean-scenes.ts → emptyPlaceVisual)
      const ordered = real && wholeShots() && process.env.LEAN_PLACE_ORDER !== "off";
      const drawnEmpty = await deps.drawPlace({ visual: real ? emptyPlaceVisual(noClock(c.where), c.light, calls.filter((x) => x.placeKey === k).some((x) => isCrowded(x.where, x.shots.map((sh) => String(scenes[sh.index]?.visual || "")).join(" ")))) : `${noClock(c.where).replace(/\b(?:labell?ed|marked|lettered)\b/gi, "plain")}. The place EMPTY — nobody in it, no people at all, no figures in the distance. No clock anywhere. Nothing written anywhere — every box, bin, sign and label plain.`, sceneHint: ordered ? "" : real ? PLACE_REAL_HINT : o.template.sceneHint || "", faces: [], names: [], aspect: o.aspect, ...(ordered ? { empty: true } : {}) });
      if (!drawnEmpty) throw new Error(`the picture of "${k.slice(0, 40)}" could not be drawn`);
      deps.log(`[lean] "${k.slice(0, 40)}" — drawn EMPTY (the people come from their elements alone)`);
      pictures[k] = state.places[keptKey] = drawnEmpty;
      await save();
      continue;
    }
    // (none, or its words changed since the board drew it: drawn once, from the place's first shot that is not an insert)
    const at = scenes.findIndex((s, i) => calls.some((x) => x.placeKey === k && x.shots.some((sh) => sh.index === i)) && s.beat !== "insert");
    // (NO CLOCK IN THE ROOM'S PICTURE — the owner, 2026-12-07: "The digital clock is counting down instead of holding time": a
    //  clock drawn into the place is in every shot, and Kling redraws its digits each time. A clock is an insert's alone.)
    const visual = `${noClock(String(scenes[at >= 0 ? at : c.shots[0].index]?.visual || "").trim())} — ${noClock(c.where)}. No clock anywhere in the room.`;
    // (EVERYONE in the call is drawn into the place, dressed as the script says — the writer's people too, played by our actors:
    //  "Fluent In Front Of Her", 2026-12-07: the client was not in the place's picture, and Kling dressed her in her photo's tee)
    // (12-17 — round 9: VALENTINA, who only comes down at the end, was drawn smiling in the basement from its first shot. The
    //  place is drawn with who its FIRST shot names; the rest arrive as their elements. A first shot that names nobody: everyone, as before)
    const firstNamed = namedIn([String(scenes[at >= 0 ? at : c.shots[0].index]?.visual || "")], c.elements).map((p) => nameToken(p.name));
    const here = c.elements.filter((p2) => !firstNamed.length || firstNamed.includes(nameToken(p2.name))).map((p2) => {
      const m = o.cast.find((x) => nameToken(x.name) === nameToken(p2.name));
      const faceUrl = (m?.faceUrl ? String(m.faceUrl) : "") || p2.face || (ELEMENT_CAST_IDS.includes(p2.id) ? elementFileUrl("", p2.id, ELEMENT_PICTURES.front) : "");
      return { name: p2.name, faceUrl };
    }).filter((m) => !!m.faceUrl);
    const drawn = await deps.drawPlace({ visual, sceneHint: o.template.sceneHint || "", faces: here.map((m) => absOf(base, String(m.faceUrl))), names: here.map((m) => { const w = wearOf(people.find((p) => nameToken(p.name) === nameToken(String(m.name)))?.look || ""); return `${String(m.name)}${w ? ` (${w})` : ""}`; }), aspect: o.aspect });
    if (!drawn) throw new Error(`the picture of "${k.slice(0, 40)}" could not be drawn`);
    deps.log(`[lean] "${k.slice(0, 40)}" — ${stale ? "its words changed since the board drew it" : "no board picture"}: drawn`);
    pictures[k] = state.places[k] = drawn;
    await save();
  }

  // 2) THE VOICES (Kling 4 only — Flash takes none): each stock actor's Kling voice, made once
  const voices: Record<string, string> = {};
  // (LEAN_STOCK_VOICES — lean-scenes.ts → leanStockVoices: "kling", the default, binds none — Kling's own voice for a stock
  //  actor; the owner 2026-12-06: "Klings own voices sound better honestly". A voice the maker chose never reaches this path:
  //  leanCastOf sends that film to today's engine, which re-voices every line in it.)
  if (engine.voices && leanStockVoices() === "clone") {
    const ids = [...new Set(calls.flatMap((c) => c.elements.filter((e) => c.voiced.includes(e.name)).map((e) => e.id)))];
    for (const id of ids) voices[id] = await deps.voiceFor(id).catch(() => "");
    const none = ids.filter((id) => !voices[id]);
    if (none.length) deps.log(`[lean] no Kling voice for ${none.join(", ")} — their element goes without one`);
  }
  // (…AND A VOICE THE MAKER CHOSE — 12-21: theirs is bound, and in a call where they speak everybody else's is too, for Kling takes
  //  all of a call's speakers or none — voicesLocked. One that cannot be made: today's engine, which re-voices the lines; nothing
  //  has been asked of Kling yet.)
  // (WAN is handed a few seconds of each voice, not an id: the cast's from their files, a member's own spoken by its clone)
  const samples: Record<string, string> = {};
  if (engine.family === "wan" && process.env.WAN_VOICES !== "off") {
    for (const e of new Map(calls.flatMap((c) => c.elements.filter((x) => c.voiced.includes(x.name))).map((x) => [x.id, x] as const)).values()) {
      const theirs = cast.people.find((p) => p.id === e.id)?.voice;
      samples[e.id] = theirs ? (deps.makerSample ? await deps.makerSample(theirs).catch(() => "") : "") : ELEMENT_CAST_IDS.includes(e.id) ? `${base}/cast-elements/${e.id}/voice-short.mp3` : "";
      if (theirs && !samples[e.id]) { deps.log(`[lean] ${e.name}'s own voice could not be made for ${engine.name} — today's engine`); return null; }
    }
  } else if (cast.people.some((p) => p.voice)) {
    for (const c of calls) for (const e of c.elements.filter((x) => c.voiced.includes(x.name))) {
      const theirs = cast.people.find((p) => p.id === e.id)?.voice;
      if (voices[e.id] !== undefined && voices[e.id] !== "") continue;
      voices[e.id] = theirs ? (deps.makerVoice ? await deps.makerVoice(theirs).catch(() => "") : "") : c.elements.some((x) => cast.people.find((p) => p.id === x.id)?.voice) ? await deps.voiceFor(e.id).catch(() => "") : "";
      // (…nor when somebody who speaks BESIDE them has none: Kling would then make up a voice for both — voicesLocked)
      // (somebody with no voice chosen and no stock one speaks in the voice the film gave them, when Kling can have it)
      const given = !theirs && !voices[e.id] ? o.cast.find((x) => nameToken(String(x.name || "")) === nameToken(e.name))?.voiceId : null;
      if (given && leanMakerVoice(given) && deps.makerVoice) voices[e.id] = await deps.makerVoice(given).catch(() => "");
      if (!voices[e.id] && c.elements.some((x) => cast.people.find((p) => p.id === x.id)?.voice)) { deps.log(`[lean] ${e.name}'s voice could not be made for ${engine.name} — today's engine`); return null; }
    }
  }
  const aspects: Record<string, LeanAspect> = {};
  for (const k of Object.keys(pictures)) { const [w, h] = await deps.sizeOf(pictures[k]).catch(() => [0, 0] as [number, number]); aspects[k] = aspectOfSize(w, h, o.aspect); }
  // (a writer-cast person's element is their one drawn portrait; our actors', their element pictures)
  const filesFor = (id: string) => (ownSets[id]
    ? { frontalImage: absOf(base, ownSets[id].front), referenceImages: ownSets[id].refs.map((u) => absOf(base, u)) }
    : faces[id]
    ? { frontalImage: absOf(base, faces[id]), referenceImages: [absOf(base, faces[id])] }
    : { frontalImage: elementFileUrl(base, id, ELEMENT_PICTURES.front), referenceImages: elementRefsFor(id).map((f) => elementFileUrl(base, id, f)) });
  // (WAN: EACH ACTOR ALREADY IN THE FILM'S CLOTHES — 2026-12-22, the second film on it: told the clothes in words, one take wore the
  //  script's and the other the T-shirts of their portraits. So their portrait is redrawn once a film in what the script says they
  //  wear, and that picture is the only one of them Wan is given: every take copies the same sweater. Not drawn: the portrait and
  //  the words, as before. WAN_DRESS=off: never.)
  const dressed: Record<string, string> = {};
  if (engine.family === "wan" && deps.drawInto && process.env.WAN_DRESS !== "off") {
    const wearing = new Map(calls.flatMap((c) => c.elements).filter((p) => !p.creature && p.look).map((p) => [p.id, String(p.look)] as const));
    await Promise.all([...wearing].map(async ([id, look]) => {
      const key = `dress:${id}:${look}`.slice(0, 200);
      if (!state.places[key]) {
        const drawn = await deps.drawInto!({ room: filesFor(id).frontalImage, figure: "", ask: wanDressAsk(look), aspect: "1:1", plain: true }).catch(() => null);
        if (!drawn) { deps.log(`[lean] ${id} could not be drawn in the film's clothes — their portrait and the words`); return; }
        state.places[key] = drawn;
      }
      dressed[id] = state.places[key];
    }));
    if (Object.keys(dressed).length) { deps.log(`[lean] in the film's clothes for Wan: ${Object.keys(dressed).join(", ")}`); await save(); }
  }
  // (…AND THE FILM'S OWN THINGS, one picture each — lean-scenes.ts → recurringThings. WAN_THINGS=off: none.)
  const things: Array<{ name: string; image: string }> = [];
  if (engine.family === "wan" && deps.drawInto && process.env.WAN_THINGS !== "off") {
    for (const name of recurringThings(calls)) {
      const key = `thing:${name}`, head = name.split(" ").pop() || name;
      const at = calls.find((c) => pictures[c.placeKey] && c.shots.some((s) => new RegExp(`\\b${head}\\b`, "i").test(String(s.plain || s.prompt || ""))));
      if (!state.places[key] && at) {
        const drawn = await deps.drawInto({ room: absOf(base, pictures[at.placeKey]), figure: "", ask: thingAsk(name), aspect: "1:1", plain: true }).catch(() => null);
        if (drawn) { state.places[key] = drawn; await save(); }
      }
      if (state.places[key]) things.push({ name, image: absOf(base, state.places[key]) });
    }
    if (things.length) deps.log(`[lean] the same thing in every take: ${things.map((t) => t.name).join(", ")}`);
  }
  const takeFilesFor = (id: string) => (dressed[id] ? { frontalImage: absOf(base, dressed[id]), referenceImages: [], dressed: true } : filesFor(id));

  // 3) THE CALLS — three in flight; the first that fails ends the lean film
  const clips: string[] = new Array(calls.length).fill("");
  // (each call's request as sent — the scene editor re-films a scene from it, one person swapped)
  const bodies: Array<Record<string, unknown> | null> = new Array(calls.length).fill(null);
  const run = { failed: "" };
  // (each call's own "done" — a part of a scene that is split waits on the part before it, and starts on its last frame:
  //  lean-scenes.ts → continuedFrom; the owner, "i seen a bad transition in there")
  const gates = calls.map(() => {
    let done: () => void = () => {};
    let fail: (e: unknown) => void = () => {};
    const p = new Promise<void>((a, b) => { done = a; fail = b; });
    p.catch(() => { /* waited on only by the part after it */ });
    return { p, done, fail };
  });
  const one = async (i: number): Promise<void> => {
    const c = calls[i];
    const key = callKey(c);
    const had = state.calls[key] || {};
    if (had.from !== undefined && c.carriedFrom === undefined) c.carriedFrom = had.from;
    if (had.clip && deps.onDisk(had.clip)) { clips[i] = had.clip; return; }
    let rid = had.rid || "";
    if (!rid) {
      let start = "";
      // (the take goes on from a REAL frame filmed before — the words of its first shot are checked against it below)
      let carried = false;
      // (…or, opening a scene back in a room the film already filmed, on the last frame filmed THERE — lean-scenes.ts → returnedFrom)
      // (…and only when that frame shows the people this take's first shot shows — lean-scenes.ts → startsOn)
      // (THE PEOPLE WHO ARE THERE STAY THERE — lean-scenes.ts → peopleThere: the creature's take starts on their own frame)
      const there = c.there && process.env.LEAN_KEEP_THERE !== "off" && (deps.frameAt || deps.lastFrame) ? c.there : null;
      let prev = there ? -1 : startsOn(calls, i);
      const back = prev >= 0 && continuedFrom(calls, i) !== prev ? prev : -1;
      if (!there && prev < 0 && (continuedFrom(calls, i) >= 0 || returnedFrom(calls, i) >= 0)) deps.log(`[lean] scene ${c.scene + 1}${c.part ? `.${c.part + 1}` : ""} — no first frame carried: the frame filmed before it in "${c.placeKey.slice(0, 40)}" does not show who its first shot shows`);
      // ONE TAKE OPENS ON THE BOARD'S PICTURE (12-20 — "Pump Seven, Midnight": the empty room drawn for the film had the car away
      //  from the pump with its door open, and the film kept it; the board's own picture had everything right). The first take
      //  in a place starts on the picture the maker approved, and it is the take's @Image1 too (LEAN_START_IS_PLACE, below).
      //  LEAN_BOARD_START=off: the empty room, as before.
      if (!start && !there && prev < 0 && oneTake() && process.env.LEAN_BOARD_START !== "off" && boardPics[c.placeKey] && !strangers(c.placeKey) && calls.findIndex((x) => x.placeKey === c.placeKey) === i) {
        start = absOf(base, boardPics[c.placeKey]);
        deps.log(`[lean] scene ${c.scene + 1} opens on the board's own picture — the one the maker approved — and it is the take's place picture too`);
      }
      const lockedSight = String(c.shots[0]?.prompt || "").includes("Static locked camera, wide, nobody else in the frame");
      const openOn = async (): Promise<string> => {
        const op = openingAsk(c, String(scenes[c.shots[0]?.index]?.visual || ""));
        const refs = op ? op.who.map((w) => takeFilesFor(w.id)?.frontalImage || "") : [];
        if (!op || !refs.every(Boolean) || !deps.drawOpening || !pictures[c.placeKey]) return "";
        const d = await deps.drawOpening({ place: absOf(base, pictures[c.placeKey]), refs, ask: op.ask, who: op.who, aspect: aspects[c.placeKey] || o.aspect }).catch((e) => { deps.log(`[lean] scene ${c.scene + 1} — its first frame could not be drawn: ${why(e)}`); return null; });
        if (d) { c.ownPicture = true; deps.log(`[lean] scene ${c.scene + 1} opens on its own first frame, with ${op.who.map((w) => w.name).join(", ")} already in it`); return absOf(base, d); }
        deps.log(`[lean] scene ${c.scene + 1} — no first frame that was right: as before`);
        return "";
      };
      // (THEY RUN AT US FROM THE FIRST FRAME — 12-23: carried from a frame of their backs, two children told to run toward the camera ran off, stopped
      //  and doubled back. Such a take is a new camera: a clean cut to its own first frame. Not drawn: the frame before, as before.)
      if (!start && prev >= 0 && runsAtUs(c)) { const d = await openOn(); if (d) { start = d; prev = -1; } }
      if (prev >= 0 && deps.lastFrame && !lockedSight) {
        await gates[prev].p;
        const frame = await deps.lastFrame(clips[prev]).catch((e) => { deps.log(`[lean] no last frame of scene ${c.scene + 1}.${c.part}: ${why(e)} — no first frame, the place as @Image1`); return ""; });
        if (frame) { start = absOf(base, frame); carried = true; c.carriedFrom = prev; deps.log(back >= 0 ? `[lean] scene ${c.scene + 1} is back in "${c.placeKey.slice(0, 40)}" — it starts on the last frame filmed there (scene ${calls[back].scene + 1})` : `[lean] scene ${c.scene + 1}.${c.part + 1} starts where ${c.scene + 1}.${c.part} ended`); }
      }
      if (there) {
        await gates[there.take].p;
        const clip = clips[there.take];
        const grab = there.last && deps.lastFrame ? deps.lastFrame(clip) : deps.frameAt ? deps.frameAt(clip, there.at) : deps.lastFrame!(clip);
        const frame = await grab.catch((e) => { deps.log(`[lean] scene ${c.scene + 1} — no frame of ${there.names.join(" and ")} from scene ${calls[there.take].scene + 1}: ${why(e)} — the place's picture`); return ""; });
        const many = there.names.length > 1;
        if (frame) { start = absOf(base, frame); carried = true; deps.log(`[lean] scene ${c.scene + 1} — ${there.names.join(" and ")} ${many ? "are" : "is"} still here: the take starts on ${many ? "their" : "the"} own frame from scene ${calls[there.take].scene + 1} (${there.at} s in), and ${many ? "they stay" : "stays"} where it shows ${many ? "them" : "them"}`); }
        else c.staying = undefined;
      }
      // (EVERYONE STILL THERE STAYS — startsOn's "staying", 12-19: the frame this take starts on shows its people AND others nothing
      //  said left — THE KEEPER inside, in "Open Door Hours". They join the take, told to stay where the frame shows them, so the
      //  wide never loses them. LEAN_CARRY_STAYING=off: as before.)
      if (start && prev >= 0 && process.env.LEAN_CARRY_STAYING !== "off") {
        const mine = new Set(c.elements.map((e) => nameToken(e.name)));
        const lastShows = new Set((calls[prev].shots[calls[prev].shots.length - 1]?.shows || []).map((n) => nameToken(n)));
        const extra = calls[prev].elements.filter((e) => !mine.has(nameToken(e.name)) && lastShows.has(nameToken(e.name)));
        if (extra.length) {
          c.elements = [...c.elements, ...extra];
          c.staying = extra.map((e) => e.name);
          deps.log(`[lean] scene ${c.scene + 1} — ${c.staying.join(" and ")} still in the frame it starts on: kept in the take, where ${extra.length > 1 ? "they stand" : "they are"}`);
        }
      }
      // (THE CREATURE REVEALED IN THE FRAME BEFORE — startsOn's "revealed", 12-19: the take starts on the frame before it with the
      //  creature drawn into that frame from its own photo, where the words put it, so the people stay exactly where they were —
      //  "They are in the room, not in the room, changing positions in different scenes", the owner. Not drawn: no first frame,
      //  as before. LEAN_REVEAL_FRAME=off: as before.)
      const lockedThere = !!there && !!start && !!c.shots[0]?.sight;
      const reveal = start && prev >= 0 ? revealOf(calls, i, prev) : lockedThere ? (c.elements.find((e) => e.creature)?.name || "") : "";
      // (KEPT IN THE TAKE BEFORE — 12-19, "Keys on Concrete", read free: the creature was kept far back in the take before, so it
      //  may still be in the frame this one starts on — or that take's last shot may have turned away from it. It is drawn where the
      //  words now put it, and the ask says there is only ONE of it: if it is already in picture 1, it has moved. The check below
      //  throws out a drawing with two of it. LEAN_REVEAL_KEPT=off: asked as before.)
      const keptBefore = !!reveal && prev >= 0 && process.env.LEAN_REVEAL_KEPT !== "off" && (calls[prev].staying || []).includes(reveal);
      if (reveal) {
        const thing = c.elements.find((e) => e.creature && e.name === reveal)!;
        const face = filesFor(thing.id)?.frontalImage || "";
        const people = prev >= 0 ? (calls[prev].shots[calls[prev].shots.length - 1]?.shows || []).length : there?.names.length || 0;
        const named = String(c.shots[0].plain ?? "").replace(/\s+/g, " ").replace(/^[^:]{0,80}:\s*/, "").replace(/\s*(?:Nobody speaks\.|No words — [^.]*\.|There is only ONE [^.]*\.|Only [^.]* (?:is|are) in this shot\.)/g, "").replace(/@Element(\d+)/g, (_m: string, d: string) => c.elements[Number(d) - 1]?.name || "someone").replace(/["“”]/g, "'").trim();
        const own = (sentencesOf(named).filter((s) => s.includes(thing.name)).join(" ") || named).slice(0, 300);
        const far = /\b(?:far (?:end|corner|side|wall)|back of|at the end of|end of the|down the|across the|the other end|in the distance|behind them)\b/i.test(own);
        // (its OWN size, from its sheet — "a tall figure" was drawn MEI's height: the owner, "the keeper was child sized", 12-19)
        const size = creatureHeight(thing.id);
        let ask = `Keep picture 1 exactly — the same room, ${people === 1 ? "the same person in the same place and the same pose" : `the same ${people} people in the same places and the same poses`}, the same camera position, framing and light; nothing else changes. Add ONE figure: the character in picture 2, exactly as in picture 2 — the same face, head, body and clothes. Where and how, in the script's own words: "${own}" If a place those words name is not in picture 1, it stands at the nearest place in picture 1 that fits — the camera never moves, turns or zooms to show it, and nobody moves. ${size ? (far ? `It stands on the floor at the back of the room, beyond the people. Its size: ${size}, were it standing beside them — it only looks smaller than the people because it is farther from the camera, in true perspective.` : `Its size: ${size}, in true perspective, its feet on the same floor as theirs.`) : far ? "It stands on the floor at the back of the room, beyond the people: a full-size figure, as tall as a person standing there would be — it only looks smaller than the people because it is farther from the camera, in true perspective." : "A full-size figure, as tall as a person standing there would be, in true perspective."} It is lit only by the room's own light, as real as everything else in the picture, never glowing, never pasted on.`;
        // (the creature's FIRST sight, into the people's own frame: still, half hidden, in shadow — never in the open)
        if (lockedThere && process.env.LEAN_SIGHT_HIDDEN !== "off") { const hid = c.shots[0]?.sight?.behind || ""; ask += ` This is the first moment it is seen: it stands perfectly still, half hidden${hid ? ` behind ${hid}` : ""}, in shadow — only its outline and a faint edge of its face catch the light.`; }
        if (keptBefore) { ask += ` Picture 1 may already show this same character farther away: if so, it is gone from there now — that spot is just empty floor — and it stands only where the words say. There is only ONE of it in the whole picture.`; deps.log(`[lean] scene ${c.scene + 1} — ${thing.name} was kept in the take before: drawn where the words now put it, only one of it`); }
        // (NOTHING ELSE ADDED — "Keys on Concrete": "right behind the car" drew a car into the frame, which then popped in on the cut)
        if (process.env.LEAN_REVEAL_PLACED !== "off") ask += ` Add nothing else: no car, door, wall or furniture that is not already in picture 1 — only the figure.`;
        let drawn: string | null = null, reserve: string | null = null;
        for (let n = 0; face && deps.drawInto && process.env.LEAN_DRAW_INTO !== "off" && n < 3; n++) {
          const d = await deps.drawInto({ room: start, figure: absOf(base, face), ask, aspect: o.aspect }).catch(() => null);
          if (!d) continue;
          const ok = deps.lookReveal ? await deps.lookReveal(absOf(base, d), size, start, { words: own, moved: keptBefore }).catch(() => null) : null;
          deps.log(`[lean] scene ${c.scene + 1} — ${thing.name} drawn into the frame before, drawing ${n + 1} looked at: ${ok === null ? "could not be read" : ok === "small" ? "real, but shorter than asked — kept in reserve, drawn again" : ok ? "full size, standing in the room" : "WRONG (the shot re-framed or the people moved, or not where the words put it, or something else added, or a doll, child-sized, twice, floating, pasted or glowing) — drawn again"}`);
          if (ok === "small") { reserve = reserve || d; continue; }
          if (ok !== false) { drawn = d; break; }
        }
        // (no drawing as tall as asked: the first real one — the people staying where they were matters more than its last inches)
        if (!drawn && reserve) { drawn = reserve; deps.log(`[lean] scene ${c.scene + 1} — no drawing of ${thing.name} came out as tall as asked: the first real one is kept, so the people stay where they were`); }
        if (drawn) { start = absOf(base, drawn); deps.log(`[lean] scene ${c.scene + 1} — starts on the frame before with ${thing.name} drawn into it: the people stay where they were`); }
        // (THE PEOPLE STAY EVEN WHEN THE DRAWING FAILS — 12-19: a fresh frame is where they swapped sides; the take starts on the
        //  frame before as it was, and the creature comes into it. LEAN_REVEAL_KEEP_FRAME=off: no first frame, as before.)
        else if (process.env.LEAN_REVEAL_KEEP_FRAME !== "off") deps.log(`[lean] scene ${c.scene + 1} — ${thing.name} could not be drawn into the frame before without moving anyone: the take starts on that frame as it was, and ${thing.name} comes into it`);
        else { start = ""; deps.log(`[lean] scene ${c.scene + 1} — ${thing.name} could not be drawn into the frame before; no first frame, as before`); }
      }
      // THE FIRST SIGHT IS DRAWN, NOT ASKED FOR (12-18 — the owner, after rounds 33-38 each fixed it with more words: "getting hung
      //  up on the same shit over and over… doing the same thing expecting different result is insanity"). Kling, given the empty
      //  room and told where the creature stands, put him where it liked: under the lamp, in the open. Now the creature is drawn
      //  INTO this film's own picture of the room, in its dark corner, and the take starts on that picture — the model has
      //  nothing to place. LEAN_SIGHT_FRAME=off: the empty room, as before.
      if (lockedSight && process.env.LEAN_SIGHT_FRAME !== "off" && pictures[c.placeKey]) {
        // (the creature by its own flag — it used to be "the take's first element", who can be whoever speaks first)
        const thing = c.elements.find((e) => e.creature) || c.elements[0];
        const face = thing ? filesFor(thing.id)?.frontalImage : "";
        // (what the SCRIPT put it behind or beside — carried on the shot itself; the shot's `prompt` never held it)
        const behind = c.shots[0]?.sight?.behind || (String(c.shots[0]?.prompt || "").match(/hidden behind (the [a-z ]{3,30}?),/) || [])[1] || "";
        const scripted = String(c.shots[0]?.sight?.words || "").replace(/^[A-Za-z -]{0,24}:\s*/, "").replace(/["“”]/g, "'").slice(0, 240);
        const sightVisual = `This exact room, unchanged, from this exact camera position — the same walls, floor, light and things, nothing added or moved. One figure is added, and it is HIDING: ${thing?.name}, exactly the character in the reference photo, stands perfectly still at the very back of the room behind ${behind || "the largest thing that stands there (the stairs, a shelf, a water heater)"}, so that only the head and one shoulder show past its edge; the rest of the body is covered by it.${scripted ? ` The script's own words for it: "${scripted}"` : ""} The figure is SMALL — no taller than a quarter of the picture's height — and in shadow, darker than everything around it, never in the open floor and never under the lamp. It is lit ONLY by this room's own light, in the same colour, grain and focus as the wall behind it, and it casts a soft shadow on the floor and the wall — never a cut-out pasted on top. No glow. Nobody else in the picture.`;
        let drawn: string | null = null;
        for (let n = 0; face && n < 2; n++) {
          // (picture 1 the room, picture 2 the creature's OWN photo — renderFigureInto. drawPlace's room path dropped the photo, cut
          //  this ask at 440 characters and asked for "a NEW camera angle": the review of 12-19. LEAN_DRAW_INTO=off: as before.)
          const d = deps.drawInto && process.env.LEAN_DRAW_INTO !== "off"
            ? await deps.drawInto({ room: absOf(base, pictures[c.placeKey]), figure: absOf(base, String(face)), ask: `Picture 1 is the room; picture 2 is the figure. ${sightVisual.replace(/the reference photo/g, "picture 2")}`, aspect: o.aspect }).catch(() => null)
            : await deps.drawPlace({ visual: sightVisual, sceneHint: o.template.sceneHint || "", faces: [face], names: [thing.name], aspect: o.aspect, room: absOf(base, pictures[c.placeKey]) }).catch(() => null);
          if (!d) continue;
          drawn = d;
          const ok = deps.lookSight ? await deps.lookSight(absOf(base, d)).catch(() => null) : null;
          deps.log(`[lean] scene ${c.scene + 1} — first-sight picture ${n + 1} looked at: ${ok === null ? "could not be read" : ok ? "hidden, small, in shadow" : "in the open — drawn again"}`);
          if (ok !== false) break;
        }
        if (drawn) { start = absOf(base, drawn); deps.log(`[lean] scene ${c.scene + 1} — the first sight drawn into the room's own picture; the take starts on it`); }
        else deps.log(`[lean] scene ${c.scene + 1} — the first sight could not be drawn; the empty room as before`);
      }
      // THE CREATURE OUTSIDE IS DRAWN THERE, NOT ASKED FOR (12-19, "Spin Cycle Visitor": told "stands alone on the empty sidewalk
      //  outside", Kling stood THE KEEPER inside, in front of the glass). The room's own picture with the creature drawn beyond its
      //  window glass — looked at, and the take starts on it only when the figure IS outside. LEAN_OUTSIDE_FRAME=off: as before.
      // (ONE TAKE: the whole film is this call — its picture stays the room, never a view drawn for one shot of it: oneTake)
      const outside = !lockedSight && !start && !oneTake() ? outsideSightOf(c) : null;
      if (outside && pictures[c.placeKey]) {
        const face = filesFor(outside.thing.id)?.frontalImage || "";
        // (the script's words for the picture, without the writer's framing label — "Wide from inside, through the front glass:"
        //  argued with the window crop — and without the take's own engine sentences: the review of 12-19)
        const said = outside.words.replace(/^[^:]{0,80}:\s*/, "").replace(/\s*(?:Nobody speaks\.|No words — [^.]*\.|There is only ONE [^.]*\.|Only [^.]* (?:is|are) in this shot\.|Nobody is in this shot\.)/g, "").replace(/@Element\d+/g, outside.thing.name).replace(/["“”]/g, "'").trim().slice(0, 300);
        // (small and still only when the words have it just stand there — never over "its face pressed to the glass" or "pounds on
        //  the window": the start picture is that moment)
        const acts = /\b(?:press\w*|pound\w*|bang\w*|knock\w*|hammer\w*|slam\w*|claw\w*|scratch\w*|tap\w*|palms?|fists?|hands? (?:on|against)|climb\w*|runs?|running|walks?|walking|moves?|moving)\b/i.test(said);
        const stillness = acts ? "doing just what the script's words below say" : "small and perfectly still";
        // (AT THE WINDOW only when the writer framed the view THROUGH the glass — a POV, "through the front window"; a writer's wide
        //  of the room keeps the room's own camera: the review of 12-19 found the window crop forced on every outside take. The
        //  room's wide: picture 1 the room, picture 2 the creature's own photo — renderFigureInto. The view AT the window is drawn
        //  from words and the photo alone: an image editor keeps picture 1's camera — the live run of 12-19 asked it to move to
        //  the window and it pasted the Keeper into the room's wide instead, twice; drawn from words he stood on the sidewalk.)
        // (the place's own name from the writer's label — "Laundromat: folding table…" is "the laundromat"; "Daniel's kitchen"
        //  keeps its owner's name)
        const placeName = String(c.where || "").replace(/\s+/g, " ").split(":")[0].replace(/\s+(?:at|by|in|on|during)\s+.*$/i, "").replace(/^(?:the|a|an)\s+/i, "").trim();
        const placeWord = !placeName ? "the place" : /^[A-Z][\w-]*'s\s/.test(placeName) ? placeName.replace(/^([A-Z][\w-]*'s)\s+(.*)$/, (_m, who: string, rest: string) => `${who} ${rest.toLowerCase()}`) : `the ${placeName.toLowerCase()}`;
        // (…and AT THE WINDOW whenever the words never say the room itself is empty — 12-19, "Dryer Nine": "Wide: THE KEEPER stands
        //  alone on the dark sidewalk outside the front glass window", between two shots of DANIEL and MEI at the folding table.
        //  The room's own picture is the room WITHOUT them — the owner, of "Open Door Hours": "They are in the room, not in the
        //  room". LEAN_OUTSIDE_AT_WINDOW=off: as before, the window only when framed through the glass.)
        const atWindow = throughGlass(outside.words) || (process.env.LEAN_OUTSIDE_AT_WINDOW !== "off" && !roomSaidEmpty(outside.words, placeName));
        const night = c.light === "night" ? " in the dark of night" : "";
        const who = "the character in picture 2, exactly as in picture 2 — the same face, head, body and clothes";
        const outVisual = atWindow
          ? `A photograph from inside ${placeWord}${c.light === "night" ? " at night" : ""}, the camera close to its window and looking straight out through the glass: the window glass and its frame fill the picture, and what is outside is what the script's words below say. Beyond the glass, OUTSIDE, stands ONE figure: the character in picture 1, exactly as in picture 1 — the same face, head, body and clothes. It is ${stillness}, lit only by the light out there${night}. Faint reflections of the lights inside lie on the glass between the camera and the figure. Nobody is inside. It is a real photograph of an ordinary place, shot on an 85mm lens with natural film grain. The script's own words for this moment: "${said}"`
          : `Keep picture 1 exactly — the same room, the same camera position and framing, the same light — and add ONE figure: ${who}. It stands OUTSIDE, on the far side of the window glass, seen through it, ${stillness}, lit only by the light out there${night}. Faint reflections of the room's own lights lie on the glass in front of it. Nobody is inside. The script's own words for this moment: "${said}"`;
        let drawn: string | null = null;
        for (let n = 0; face && n < 2; n++) {
          const d = deps.drawInto && process.env.LEAN_DRAW_INTO !== "off"
            ? await deps.drawInto({ room: atWindow ? "" : absOf(base, pictures[c.placeKey]), figure: absOf(base, face), ask: outVisual, aspect: o.aspect }).catch(() => null)
            : await deps.drawPlace({ visual: outVisual.replace(/picture 2/g, "the reference photo").replace(/picture 1/g, atWindow ? "the reference photo" : "the reference picture"), sceneHint: o.template.sceneHint || "", faces: [face], names: [outside.thing.name], aspect: o.aspect, room: absOf(base, pictures[c.placeKey]) }).catch(() => null);
          if (!d) continue;
          const ok = deps.lookOutside ? await deps.lookOutside(absOf(base, d)).catch(() => null) : null;
          deps.log(`[lean] scene ${c.scene + 1} — the creature outside${atWindow ? ", seen from the window" : ""}, drawing ${n + 1} looked at: ${ok === null ? "could not be read" : ok ? "outside, beyond the glass" : "INSIDE the room — drawn again"}`);
          if (ok !== false) { drawn = d; break; }
        }
        if (drawn) { start = absOf(base, drawn); if (atWindow) { c.atWindow = true; c.ownPicture = true; } deps.log(`[lean] scene ${c.scene + 1} — the creature drawn outside the glass${atWindow ? ", seen from the window" : " into the room's own picture"}; the take starts on it`); }
        else deps.log(`[lean] scene ${c.scene + 1} — the creature outside could not be drawn there; filmed as written`);
      }
      // (A CALL THAT OPENS IN THE DARK STARTS FROM A DARK PICTURE — round 16: the bulb died, and the next call began on the lit
      //  room and Kling lit it again. Its first frame, or the place, darkened. LEAN_DARK_START=off: as before.)
      // THE CLOSE SHOT OF A THING STARTS ON ITS OWN PICTURE (12-19 — "Open Door Hours": the dryer close-up cut to a wide of the
      //  EMPTY laundromat, DANIEL and MEI gone from it, though told "no cuts"). Drawn from the room's own picture (picture 1 —
      //  renderFigureInto with no figure): the same things and light, close, at the first instant, before what the shot says
      //  happens. The take starts on it and it is the take's @Image1, so there is no wide to cut to. LEAN_CLOSE_FRAME=off: as before.
      if (!start && !oneTake() && process.env.LEAN_CLOSE_FRAME !== "off" && process.env.LEAN_DRAW_INTO !== "off" && deps.drawInto && pictures[c.placeKey] && closeOnThing(c)) {
        const words = String(c.shots[0].plain ?? "").replace(/\s+/g, " ").replace(/\s*(?:Nobody speaks\.|No words — [^.]*\.|Nobody is in this shot\.)/g, "").replace(/["“”]/g, "'").trim();
        const [head = words, ...more] = sentencesOf(words);
        const rest = more.join(" ").slice(0, 240);
        const lit = c.light === "night" ? ", at night" : c.light === "day" ? ", by day" : "";
        const ask = `A NEW photograph, taken in the place shown in picture 1, for the first instant of this shot of a film: "${head.slice(0, 240)}" The camera stands close to that one thing, so it fills most of the frame; this is never the wide view of picture 1. The same things, colours, walls and light as picture 1${lit}.${rest ? ` Nothing has moved yet: what happens next in the shot ("${rest}") has not begun.` : ""} Nobody is in the picture. It is a real photograph of an ordinary place, shot on an 85mm lens with natural film grain.`;
        const d = await deps.drawInto({ room: absOf(base, pictures[c.placeKey]), figure: "", ask, aspect: o.aspect }).catch(() => null);
        if (d) { start = absOf(base, d); c.ownPicture = true; deps.log(`[lean] scene ${c.scene + 1} — the close shot starts on its own close picture, drawn from the room's: "${head.slice(0, 80)}"`); }
        else deps.log(`[lean] scene ${c.scene + 1} — the close picture could not be drawn; filmed as written`);
      }
      // EVERYBODY IS ALREADY IN IT (12-23 — lean-scenes.ts → openingAsk): a take that goes on from no frame opens on its own first frame, drawn — never on the empty place
      if (!start && !carried && !c.ownPicture && !c.staying?.length && deps.drawOpening && pictures[c.placeKey]) {
        start = await openOn();
      }
      let placeImg = pictures[c.placeKey];
      // (…never a frame carried from a take that already ended in the dark: darkened twice it is black — ONE MINUTE IN TAKES, 12-20)
      const darkAlready = carried && prev >= 0 && /light here is DEAD/.test(String(calls[prev]?.shots[calls[prev].shots.length - 1]?.prompt || ""));
      if (process.env.LEAN_DARK_START !== "off" && deps.darken && !darkAlready && /light here is DEAD/.test(String(c.shots[0]?.prompt || ""))) {
        const rel = start ? start.replace(base, "") : placeImg;
        const d = rel ? await deps.darken(rel).catch(() => "") : "";
        if (d) { if (start) start = absOf(base, d); else placeImg = d; deps.log(`[lean] scene ${c.scene + 1} opens in the dark — its first picture darkened`); }
        // (…AND THE ROOM IT IS SHOWN IS DARK TOO — round 37: only the first frame was darkened; the place reference (@Image1) was
        //  still the lit room with its lamp glowing, and Kling lit the basement again. LEAN_DARK_PLACE=off: as before.)
        if (start && process.env.LEAN_DARK_PLACE !== "off" && placeImg) { const dp = await deps.darken(placeImg).catch(() => ""); if (dp) placeImg = dp; }
      }
      // (A PICTURE MADE FOR THIS TAKE ALONE IS ITS PLACE TOO — 12-19: the view at the window, the close shot of a thing. The take
      //  starts on it and @Image1 is that same picture, so "Keep the room exactly as in the picture" keeps it, never the room's
      //  wide behind the camera. LEAN_OWN_PICTURE=off: the room's picture, as before.)
      if (c.ownPicture && start && process.env.LEAN_OWN_PICTURE !== "off") placeImg = start;
      // (THE PICTURE A TAKE STARTS ON IS ITS PLACE TOO — 12-19, "Dryer Nine": every carried take was sent its start picture AND
      //  the empty room as @Image1, and Kling 4 opened on neither — it framed anew from the room, and DANIEL and MEI swapped sides
      //  (the owner: "They are in the room, not in the room, changing positions in different scenes"). On the bench, the same
      //  take with the start picture alone, and with the start picture as @Image1 too, opened EXACTLY on it, both of them, and
      //  kept them where they stood. LEAN_START_IS_PLACE=off: the room's picture, as before.)
      else if (start && process.env.LEAN_START_IS_PLACE !== "off") placeImg = start;
      // (THE WORDS FIT THE PICTURE — 12-20, "Level Five, Row Ten (3)": the take went on from a frame where nothing stood beside
      //  them, and its first shot said "stand frozen beside the gray car" — Kling made a car appear. One look at the frame it
      //  starts on; words that put someone beside a thing that is not there are changed to fit it. LEAN_FIT_START=off: as before.)
      if (carried && start && !c.ownPicture && deps.fitToStart && process.env.LEAN_FIT_START !== "off" && typeof c.shots[0]?.plain === "string") {
        const was = String(c.shots[0].plain);
        const who = Object.fromEntries(c.elements.map((e, k) => [`@Element${k + 1}`, e.name]));
        const changes = await deps.fitToStart(start, was, who).catch(() => null);
        const fit = applyFitChanges(was, changes);
        if (fit.applied.length) { c.shots[0].plain = fit.text; deps.log(`[lean] scene ${c.scene + 1} — its first shot fitted to the frame it starts on: ${fit.applied.map((x) => `"${x.from}" → "${x.to}"`).join("; ").slice(0, 400)}`); }
        else deps.log(`[lean] scene ${c.scene + 1} — its first shot ${changes === null ? "could not be checked against" : "already fits"} the frame it starts on`);
      }
      const body = leanRequestBody(c, { placeImage: absOf(base, placeImg), startImage: start, filesFor: takeFilesFor, things, voiceFor: (id) => voices[id] || "", sampleFor: (id) => samples[id] || "", aspect: aspects[c.placeKey] || o.aspect, engine, guide, genre: o.template.key });
      bodies[i] = body;
      // (the owner, 12-18: "review render for fixes" — every call's exact words are in the log, so a film can be read against them)
      for (const sh of c.shots) if (sh.cut?.length) deps.log(`[lean] scene ${c.scene + 1} shot ${sh.index + 1} — the creature's first sight is filmed alone; written for this shot and NOT in this take: "${sh.cut.join(" ").slice(0, 300)}"`);
      if (process.env.LEAN_LOG_PROMPTS !== "off") { const p = String((body as Record<string, unknown>).prompt ?? JSON.stringify((body as Record<string, unknown>).multi_prompt ?? "")); for (let at = 0, n = 1; at < p.length; at += 900, n++) deps.log(`[lean] scene ${c.scene + 1}${c.part ? `.${c.part + 1}` : ""} prompt ${n}/${Math.ceil(p.length / 900)}: ${p.slice(at, at + 900)}`); }
      rid = await deps.submit(engine.model, body);
      state.calls[key] = { rid, ...(c.carriedFrom !== undefined ? { from: c.carriedFrom } : {}) };
      await save();
      deps.log(`[lean] scene ${c.scene + 1}${c.part ? `.${c.part + 1}` : ""} asked — ${engine.model} ${rid} (${c.seconds} s, ${c.elements.length} element(s)${engine.voices && c.voiced.some((n) => { const p = c.elements.find((e) => e.name === n); return !!p && !!voices[p.id]; }) ? (voicesLocked(c, (id) => voices[id] || "") ? ", voices bound" : ", voices NOT locked — not everyone who speaks has one") : ""})`);
    }
    // (A CONTENT-CHECKER REFUSAL IS RE-ASKED, SOFTER — 12-17, round 15: with The Keeper's pictures finally sent, fal's checker
    //  refused the basement scene and the whole film fell back to today's engine. The same call, its words softened (leanSoften),
    //  up to twice; anything else fails as before. LEAN_SOFTEN_RETRY=off: as before.)
    // (A TAKE THAT FAILED IN THE QUEUE IS ASKED AGAIN, ONCE — 12-19. A film is now more, shorter takes (each sent only the
    //  people its shots show), and ONE failed take hands the WHOLE film to today's engine — every finished take thrown away
    //  and a different film made. A queue failure is the model's own hiccup, not the request: the same body, once more. Never
    //  after "stopped watching" (that render is alive and paid for) and never a request fal rejected (it would be rejected
    //  again). A second failure hands the film back as before. LEAN_TAKE_RETRY=off: as before.)
    let retried = false;
    let url = "";
    for (let attempt = 0; ; attempt++) {
      try { url = await deps.poll(engine.model, rid, LEAN_WAIT_MS); break; }
      catch (e) {
        if (!retried && bodies[i] && process.env.LEAN_TAKE_RETRY !== "off" && /failed in queue|video result 5\d\d/i.test(why(e))) {
          retried = true;
          rid = await deps.submit(engine.model, bodies[i]);
          state.calls[key] = { rid, ...(c.carriedFrom !== undefined ? { from: c.carriedFrom } : {}) };
          await save();
          deps.log(`[lean] scene ${c.scene + 1}${c.part ? `.${c.part + 1}` : ""} failed in the queue (${why(e).slice(0, 120)}) — the same take asked again, once: ${rid}`);
          attempt--;
          continue;
        }
        if (attempt >= 2 || process.env.LEAN_SOFTEN_RETRY === "off" || !/content checker|content_policy|could not be processed|flagged/i.test(why(e)) || !bodies[i]) throw e;
        bodies[i] = leanSoften(bodies[i], attempt + 1);
        rid = await deps.submit(engine.model, bodies[i]);
        state.calls[key] = { rid, ...(c.carriedFrom !== undefined ? { from: c.carriedFrom } : {}) };
        await save();
        deps.log(`[lean] scene ${c.scene + 1}${c.part ? `.${c.part + 1}` : ""} refused by the content checker — asked again, softer (${attempt + 1}): ${rid}`);
      }
    }
    let clip = await deps.fetchClip(url, `${c.scene}-${c.part}`);
    // (A DARK CALL IS GRADED DARK — round 18: from a darkened first picture Kling still lit the basement again. Every shot of
    //  this call is after the light died, so the whole clip is graded down; the scare stays visible. LEAN_DARK_GRADE=off: as before.)
    if (process.env.LEAN_DARK_GRADE !== "off" && deps.darkenClip && c.shots.length && c.shots.every((x) => /light here is DEAD/.test(String(x.prompt || "")))) {
      const d = await deps.darkenClip(clip).catch((e) => { deps.log(`[lean] scene ${c.scene + 1} could not be graded dark: ${why(e)}`); return ""; });
      if (d) { clip = d; deps.log(`[lean] scene ${c.scene + 1}${c.part ? `.${c.part + 1}` : ""} graded dark (the light is dead)`); }
    }
    clips[i] = clip;
    state.calls[key] = { rid, clip, ...(c.carriedFrom !== undefined ? { from: c.carriedFrom } : {}) };
    await save();
  };
  let next = 0;
  // (the first failure ends the wait at once — the film goes to today's engine without waiting on the calls still in flight;
  //  those finish on their own and keep the record, which says the run failed: a restart never tries it again)
  let failedNow: () => void = () => {};
  const failure = new Promise<void>((resolve) => { failedNow = resolve; });
  const lane = async (): Promise<void> => {
    while (!run.failed && next < calls.length) {
      const i = next++;
      try { await one(i); gates[i].done(); }
      catch (e) {
        gates[i].fail(e);
        if (!run.failed) {
          run.failed = `a call failed (${engine.name}${engine.voices && Object.values(voices).some(Boolean) ? ", with bound voices" : ""}) — scene ${calls[i].scene + 1}${calls[i].part ? `.${calls[i].part + 1}` : ""}: ${why(e)}`;
          state.failed = why(run.failed).slice(0, 200);
          await save();
          failedNow();
        }
      }
    }
  };
  await Promise.race([Promise.all(Array.from({ length: Math.min(LEAN_PARALLEL, calls.length) }, lane)), failure]);
  if (run.failed) throw new Error(run.failed);

  // 4) THE FILM
  // (ONE MINUTE IN TAKES — chainOn: a take that starts on the last frame of the take just before it, in the same place, goes on
  //  from it — joined with a 5-frame dissolve, its room sound running on. A film of one take, or of LEAN_CHAIN=off: straight cuts.)
  const chainedFilm = chainOn(Number(o.treatment.targetSeconds) > 0 ? Number(o.treatment.targetSeconds) : leanTargetSeconds(scenes.length));
  const continues = calls.map((c, i) => chainedFilm && i > 0 && c.carriedFrom === i - 1 && calls[i - 1].placeKey === c.placeKey);
  const id = await deps.finish({ o, calls, clips, engine, rids: calls.map((c) => state.calls[callKey(c)]?.rid || ""), pictures, bodies, continues });
  deps.log(`[lean] made — ${calls.length} call(s), ${leanSeconds(calls)} s on ${engine.name}: piece ${id}`);
  return id;
}

/* ---- the live film's finishing ---- */

/** A place's words without its clocks: a sentence or clause that names a clock is left out ("…while glancing at the digital
 *  wall clock reading 8:47" → "…"). */
export const noClock = (s: string): string => {
  const cutClause = (c: string): string => {
    const at = c.search(/\bclocks?\b/i);
    if (at < 0) return c;
    // (cut from the last joining word before the clock — "…phrases while glancing at the clock" keeps "…phrases"; none: the clause goes)
    const before = c.slice(0, at);
    const joins = [...before.matchAll(/\s(?:while|as|with|under|beside|near|by|and|glancing|watching|checking|beneath|below|above)\b/gi)];
    return joins.length ? before.slice(0, joins[0].index).trimEnd() : "";
  };
  return String(s || "").split(/(?<=[.;])\s+/).map((sent) => {
    const end = /[.;]$/.test(sent) ? sent.slice(-1) : "";
    const kept = sent.replace(/[.;]$/, "").split(",").map((c) => cutClause(c)).filter((c) => c.trim()).join(",").trim();
    return kept && /\p{L}/u.test(kept) ? `${kept}${end}` : "";
  }).filter(Boolean).join(" ");
};
/** What all our element actors wear in their reference photos (public/cast-elements/<id>/front.jpg — looked at 2026-12-07). */
export const PHOTO_WEAR = "wearing a plain dark crew-neck t-shirt";
/** Everybody whose own Kling voice went with the takes: an element that carried a voice_id. */
export function boundVoices(calls: ReadonlyArray<Pick<LeanCall, "elements">>, bodies: ReadonlyArray<unknown>): string[] {
  return [...new Set(calls.flatMap((c, i) => ((bodies[i] as { elements?: Array<{ voice_id?: string }> } | undefined)?.elements || []).flatMap((e, k) => (e?.voice_id && c.elements[k] ? [c.elements[k].name] : []))))];
}
export type LeanFinishIn = { o: LeanFilmIn; calls: LeanCall[]; clips: string[]; engine: LeanEngine; rids: string[]; pictures: Record<string, string>; /** each take that goes on from the one before it (chainOn): a dissolve, its room sound running on */ continues?: boolean[]; /** each call's request as it was sent (null: asked before a restart) — the scene editor re-films a scene from it */ bodies?: Array<Record<string, unknown> | null> };
const RENDERS = () => path.join(process.cwd(), "data", "renders");
const localOf = (u: string): string => path.join(RENDERS(), path.basename(String(u).split(/[?#]/)[0]));
/** The seconds of fade at the very end of a lean film (its last clip's picture and sound). */
export const LEAN_END_FADE = 0.6;

async function finishLive(f: LeanFinishIn): Promise<string> {
  const { o, calls, engine } = f;
  const { runFfmpeg, ffprobeDuration } = await import("./ugc-ad-pipeline.server");
  const { assembleTestMovie } = await import("./film-dialogue.server");
  const { streamSeconds, pictureFrames } = await import("./film-join.server");
  const { joinCheck, FILM_FPS } = await import("./acted-staging");
  let clips = [...f.clips];
  // the room's own sound under each clip (lean-ambience.ts — the owner: "no ambient sound… the only audio is vocals").
  // Before the end fade, so the bed fades with the film. Never fatal: a clip without one is left as it was.
  try { const { withAmbience } = await import("./lean-ambience.server"); clips = await withAmbience({ clips, calls, jobId: o.jobId, continues: f.continues }); }
  catch (e) { console.error(`[lean] room sound not laid: ${why(e)}`); }
  // (THE FINISH'S OWN COPIES — 12-20, the renders disk filled to 100%: every room-sound and end-fade copy made here is cleared
  //  once the film's record is written, unless that record names it as one of the film's shots. The takes themselves stay.
  //  LEAN_KEEP_COPIES=on keeps them all.)
  const made = new Set(clips.filter((c, i) => c !== f.clips[i]));
  // the very end fades (picture and sound) — never fatal: the film then ends as the clip does
  try {
    const last = clips[clips.length - 1];
    const d = ffprobeDuration(last);
    if (d > LEAN_END_FADE + 1) {
      const out = last.replace(/\.mp4$/i, "-end.mp4");
      const st = (d - LEAN_END_FADE).toFixed(2);
      const r = await runFfmpeg(["-y", "-i", last, "-vf", `fade=t=out:st=${st}:d=${LEAN_END_FADE}`, "-af", `afade=t=out:st=${st}:d=${LEAN_END_FADE}`, "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", out]);
      if (r.status === 0 && fs.existsSync(out) && Math.abs(ffprobeDuration(out) - d) < 0.15) { clips[clips.length - 1] = out; made.add(out); }
    }
  } catch (e) { console.error(`[lean] the end fade could not be made: ${why(e)}`); }
  const outName = `tm-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp4`;
  const outPath = path.join(RENDERS(), outName);
  // (every cut between calls a straight one — the cuts inside a call are Kling's own)
  // (…but a take that goes on from the one before it — ONE MINUTE IN TAKES, chainOn — dissolves in over 5 frames: the two frames
  //  are all but the same, and a straight cut between them is a jolt)
  // (…unless that take opens on a CLOSE — 12-20, Room Nine: Kling leaves the frame it starts on at once for a close shot, and the
  //  5-frame dissolve laid take 2's last face, ghosted, over the chain close-up. A straight cut there; the room sound still runs on.
  //  LEAN_CLOSE_DISSOLVE=on: the dissolve, as before.)
  const opensClose = (i: number): boolean => process.env.LEAN_CLOSE_DISSOLVE !== "on" && closeFraming(String(f.calls[i]?.shots[0]?.plain ?? f.calls[i]?.shots[0]?.prompt ?? ""));
  const hard = new Set(clips.map((_, i) => i).filter((i) => i > 0 && (!f.continues?.[i] || opensClose(i))));
  // (THE JOIN NOBODY SHOULD NOTICE — join-match.ts, 12-24: a take that goes on from the one before it starts in its light, its colour and its room. LEAN_JOIN_MATCH=off: as it came)
  if (process.env.LEAN_JOIN_MATCH !== "off") for (let i = 1; i < clips.length; i++) {
    if (hard.has(i)) continue;
    const { matchJoin } = await import("./join-match.server");
    const m = await matchJoin({ run: runFfmpeg, before: clips[i - 1], after: clips[i], out: clips[i].replace(/\.mp4$/i, "-join.mp4"), fps: FILM_FPS, opening: Number(f.calls[i]?.shots[0]?.seconds) || 4, seconds: ffprobeDuration });
    console.log(`[lean] the join into take ${i + 1}: ${m.said}`);
    if (m.file !== clips[i]) { clips[i] = m.file; made.add(m.file); if (m.cut) hard.add(i); }
  }
  const frames = await assembleTestMovie(clips, outPath, o.jobId, undefined, o.aspect, hard);
  try { const { levelFilm } = await import("./film-loudness.server"); await levelFilm(outPath); } catch (e) { console.error(`[lean] loudness not levelled: ${why(e)}`); }
  // 24p — THE TAKES' OWN FRAMES (2026-12-20 — the review of the Room Nine rerun: "every 5th frame of the 30 fps film repeats the
  //  frame before it … all motion hitches six times a second"). The takes are joined at 30 (assembleTestMovie); when every take
  //  WAS made at 24, decimate=cycle=5 drops the one in five the join repeated — never interpolation — the step today's engine's
  //  finish takes (film-finish.ts → allAt24, picturePassArgs). Folded into the grain's encode. LEAN_24P=off: the film stays at 30.
  let at24 = false;
  if (process.env.LEAN_24P !== "off") {
    try {
      const { allAt24, rateOf } = await import("./film-finish");
      const { ffprobeBin } = await import("./ugc-ad-pipeline.server");
      const { spawnSync } = await import("node:child_process");
      const rates = clips.map((c) => { try { return rateOf(String(spawnSync(ffprobeBin(), ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", c], { encoding: "utf8", timeout: 15_000 }).stdout || "").trim()); } catch { return null; } });
      at24 = allAt24(rates);
      if (!at24) console.log(`[lean] 24 fps — none: the takes are at ${rates.map((r) => (r == null ? "?" : r.toFixed(2))).join(", ")}; the film stays at ${FILM_FPS}`);
    } catch (e) { console.error(`[lean] 24 fps not checked: ${why(e)}`); }
  }
  // FILM GRAIN (12-19 — the owner: "a cinematic grain could help hide some of the obvious ai shit"): one light, moving grain over
  //  the whole film, so every take and the drawn-in first sight share one texture. LEAN_GRAIN=off: none; LEAN_GRAIN_AMOUNT: 1-20.
  if (process.env.LEAN_GRAIN !== "off") {
    try {
      const g = outPath.replace(/\.mp4$/i, "-grain.mp4");
      const amount = Math.min(20, Math.max(1, Number(process.env.LEAN_GRAIN_AMOUNT) || 7));
      const r = await runFfmpeg(["-y", "-i", outPath, "-vf", `${at24 ? "decimate=cycle=5," : ""}noise=alls=${amount}:allf=t`, "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", g]); // (uncapped, grain at crf 19 made 6 s weigh 51 MB — measured 12-19)
      if (r.status === 0 && fs.existsSync(g) && ffprobeDuration(g) > 1) { fs.renameSync(g, outPath); console.log(`[lean] film grain laid (${amount})${at24 ? " — at 24 fps, the takes' own frames (one in five that the join repeated, dropped)" : ""}`); }
      else console.error("[lean] film grain not laid — the film as it was");
    } catch (e) { console.error(`[lean] film grain not laid: ${why(e)}`); }
  }
  // (no grain asked: the 24p step on its own)
  if (at24 && process.env.LEAN_GRAIN === "off") {
    try {
      const g = outPath.replace(/\.mp4$/i, "-24.mp4");
      const r = await runFfmpeg(["-y", "-i", outPath, "-vf", "decimate=cycle=5", "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", g]);
      if (r.status === 0 && fs.existsSync(g) && ffprobeDuration(g) > 1) { fs.renameSync(g, outPath); console.log("[lean] 24 fps — the takes' own frames (one in five that the join repeated, dropped)"); }
      else console.error("[lean] 24 fps not made — the film stays at 30");
    } catch (e) { console.error(`[lean] 24 fps not made: ${why(e)}`); }
  }
  // the maker's captions: each shot's line, timed by the shot lengths asked, stretched to each call's real length
  let captioned = "off";
  const { captionStyleOf } = await import("./narrated-core");
  const wantCaptions = captionStyleOf(o.captions, "off");
  if (wantCaptions !== "off") {
    try {
      const { captionFilm } = await import("./film-captions.server");
      const { normalizeContentLang } = await import("./content-lang");
      const { db } = await import("../db.server");
      const lang = (await db.shop.findUnique({ where: { id: o.shopId }, select: { contentLang: true } }))?.contentLang;
      const lines: string[] = [];
      const durs: number[] = [];
      calls.forEach((c, i) => {
        let real = 0; try { real = pictureFrames(clips[i]) / FILM_FPS; } catch { real = c.seconds; }
        const k = real > 0 && c.seconds > 0 ? real / c.seconds : 1;
        for (const s of c.shots) { lines.push(s.turns.map((t) => t.line).join(" ")); durs.push(s.seconds * k); }
      });
      captioned = await captionFilm({ filmPath: outPath, style: wantCaptions, jobId: o.jobId, lang: normalizeContentLang(lang), lines, clipDurs: durs });
    } catch (e) { console.error(`[lean] captions not drawn: ${why(e)}`); }
  }
  const whole = joinCheck({ ...streamSeconds(outPath), frames });
  if (!whole.ok) throw new Error(`the finished film is not whole — ${whole.why}`);
  const buf = fs.readFileSync(outPath);
  try { const { mirrorRender } = await import("./object-storage.server"); await mirrorRender(outName, buf); } catch { /* non-fatal */ }
  let poster: string | null = null;
  if (process.env.STORY_POSTER !== "off") {
    try { const { makeCastPoster } = await import("./story-poster.server"); poster = await makeCastPoster({ cast: o.posterCast || o.cast, title: o.treatment.title || o.topic || "", videoName: outName }); }
    catch (e) { console.error(`[lean] no poster: ${why(e)}`); }
  }
  const { carryRecord, seriesMeta } = await import("./film-series");
  const { heroName } = await import("./film-heroes");
  const { trimTitle } = await import("./text-trim");
  const ownRel = (u: string): string => { const s = String(u || ""); return s.startsWith("/renders/") ? s.split(/[?#]/)[0] : ""; };
  const places = [...new Set(calls.map((c) => c.placeKey))].map((k) => ({ name: k, where: calls.find((c) => c.placeKey === k)?.where || "", img: ownRel(f.pictures[k] || "") })).filter((p) => !!p.img);
  // (who was cast, each place's picture and where it ended — what "Make it a series" carries on; leanCastOf let no creature,
  //  cartoon or thing this far, so every one of them is a person)
  const people = o.cast.filter((c) => !!String(c.name || "").trim()).map((c) => ({ name: String(c.name).trim(), faceUrl: c.faceUrl ?? null, voiceId: c.voiceId ?? null, ...(c.look ? { look: String(c.look) } : {}) }));
  const nextPart = carryRecord({ cast: people, castLines: o.treatment.cast, places, lastPlace: calls[calls.length - 1]?.placeKey || null });
  const { db } = await import("../db.server");
  const asset = await db.asset.create({
    data: {
      shopId: o.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      title: `${heroName(o.template.key, false, o.template.name)} — ${trimTitle(o.treatment.title || o.topic || "dialogue scene", 60)}`,
      bodyJson: JSON.stringify({ style: "TESTMOVIE", videoUrl: `/renders/${outName}`, prompt: o.topic || "", treatment: o.treatment }),
      metaJson: JSON.stringify({
        kind: "testmovie", template: o.template.key, section: o.section || "creator",
        scenes: clips.length, aspect: o.aspect,
        // (the Archive and the shot editor know "kling3" as Kling; what made it is said in `lean`)
        engine: "kling3", host: "fal", voicesLocked: false, captions: captioned,
        ...nextPart,
        ...(o.series ? { series: seriesMeta(o.series) } : {}),
        ...(poster ? { poster } : {}),
        lean: {
          // (WHOSE VOICE WAS REALLY SENT — read off the requests themselves, 12-21: "is it her voice?" could not be answered)
          bound: boundVoices(calls, f.bodies || []), own: o.cast.filter((c) => c.ownVoice && boundVoices(calls, f.bodies || []).some((n) => nameToken(n) === nameToken(String(c.name || "")))).map((c) => String(c.name)),
          engine: engine.key, model: engine.model, resolution: engine.resolution, seconds: leanSeconds(calls), cost: leanCost(calls, engine.perSecond),
          calls: calls.map((c, i) => ({ scene: c.scene, part: c.part, place: c.placeKey, where: c.where, shots: c.shots.map((s) => s.index), seconds: c.seconds, requestId: f.rids[i] || "", elements: c.elements.map((e) => e.name), voiced: engine.voices ? c.voiced : [], people: c.elements.map((e) => ({ name: e.name, id: e.id })), script: c.shots.map((s) => { const sc = (o.treatment.scenes || [])[s.index] || ({} as Record<string, unknown>); return { secs: s.seconds, caption: String((sc as { caption?: unknown }).caption || ""), visual: String((sc as { visual?: unknown }).visual || ""), staging: String((sc as { staging?: unknown }).staging || "") }; }), body: f.bodies?.[i] || null })),
        },
        // each CALL is a shot here (its own cuts are inside it); no seed or prompt — the editor says it cannot re-roll one
        shots: clips.map((c, i) => ({
          url: `/renders/${path.basename(c)}`,
          caption: calls[i].shots.flatMap((s) => s.turns.map((t) => `${t.speaker ? `${t.speaker}: ` : ""}${t.line}`)).join(" ").slice(0, 200),
          dur: calls[i].seconds,
          lean: true,
          ...(i > 0 ? { cut: "hard" } : {}),
        })),
      }),
    },
  });
  if (process.env.LEAN_KEEP_COPIES !== "on") {
    const named = new Set(clips.map((c) => path.basename(c)));
    for (const c of made) if (!named.has(path.basename(c))) { try { fs.rmSync(c, { force: true }); } catch { /* best effort */ } }
  }
  return asset.id;
}

/* ---- the live dependencies ---- */

async function falQueueSubmit(model: string, body: Record<string, unknown>): Promise<string> {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("FAL_KEY not set");
  const res = await fetch(`https://queue.fal.run/${model}`, { method: "POST", headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`fal ${model} submit ${res.status}: ${(await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 300)}`);
  const id = String(((await res.json()) as { request_id?: string }).request_id || "");
  if (!id) throw new Error(`fal ${model}: no request id`);
  return id;
}

export const liveDeps: LeanDeps = {
  env: () => process.env,
  base: () => (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, ""),
  // (fal-video.server.ts → falEnabled, word for word)
  falEnabled: () => !!process.env.FAL_KEY,
  ownFigures: async (shopId) => (await import("./own-elements.server")).ownFigureFaces(shopId),
  ownSet: async (shopId, face) => (await import("./own-elements.server")).ownElementSet(shopId, face),
  isAdminShop: async (shopId) => {
    const { db } = await import("../db.server");
    const { isAdminEmail } = await import("./admin.server");
    const web = await db.connection.findFirst({ where: { kind: "web", externalId: shopId }, include: { account: true } });
    if (web?.account) return isAdminEmail(web.account.email);
    const shop = await db.shop.findUnique({ where: { id: shopId }, select: { domain: true } });
    if (!shop) return false;
    const sh = await db.connection.findFirst({ where: { kind: "shopify", externalId: shop.domain }, include: { account: true } });
    return !!sh?.account && isAdminEmail(sh.account.email);
  },
  kept: async (jobId, key) => {
    if (!jobId) return undefined;
    const { db } = await import("../db.server");
    const row = await db.job.findUnique({ where: { id: jobId }, select: { payload: true } });
    const v = parse(row?.payload)[key];
    return typeof v === "string" ? v : undefined;
  },
  voiceFor: async (id) => (await import("./take-elements.server")).klingVoiceFor(id),
  makerVoice: async (voiceId) => (await import("./maker-voice.server")).makerKlingVoice(voiceId),
  makerSample: async (voiceId) => (await import("./maker-voice.server")).makerVoiceSample(voiceId),
  sizeOf: async (url) => {
    const local = String(url).startsWith("/renders/") ? localOf(url) : "";
    if (!local || !fs.existsSync(local)) return [0, 0];
    const { runFfmpeg } = await import("./ugc-ad-pipeline.server");
    const probe = await runFfmpeg(["-i", local, "-frames:v", "1", "-f", "null", "-"]);
    const m = /Video:[^\n]*?\b(\d{2,5})x(\d{2,5})\b/.exec(probe.stderr);
    return m ? [Number(m[1]), Number(m[2])] : [0, 0];
  },
  drawPortrait: async (look, what) => (what ? (await import("./film-dialogue.server")).renderOtherPortrait(look, what) : (await import("./film-dialogue.server")).renderActorPortrait(look, "realistic")),
  stockRoster: async () => (await import("./avatars")).AVATARS.filter((a) => ELEMENT_CAST_IDS.includes(a.id)).map((a) => ({ id: a.id, desc: a.desc })),
  drawOpening: async (p) => {
    const { persistRemote, repRun } = await import("./image-generation.server"), { anthropicVision } = await import("./anthropic.server");
    const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
    for (let i = 0; i < 2; i++) {
      const u = await persistRemote(await repRun("google/nano-banana", { prompt: p.ask, image_input: [p.place, ...p.refs], aspect_ratio: p.aspect, output_format: "jpg" }), "jpg");
      try {
        const said = await anthropicVision(`This should be one photoreal film frame with exactly these in front of the camera, each ONCE: ${p.who.map((w) => `${w.name} (${w.look || (w.creature ? "a creature" : "a person")})`).join("; ")}. Strangers small in the background are fine. The shot it was asked for: ${p.ask.slice(p.ask.indexOf("THE SHOT:"), p.ask.indexOf("It shows the moment"))} Answer with JSON only: {"all": true|false, "twice": true|false, "sides": true|false}. all: every one of them is there. twice: somebody named is there two times. sides: who is behind whom, and which way they face or run, is as asked.`, [`${base}${u}`], { maxTokens: 120, model: "claude-sonnet-4-6" });
        const j = JSON.parse((said.match(/\{[\s\S]*?\}/) || ["{}"])[0]) as { all?: boolean; twice?: boolean; sides?: boolean };
        if (j.all !== false && j.twice !== true && j.sides !== false) return u;
        console.log(`[lean] a first frame was not right (${JSON.stringify(j)}) — ${i ? "none used" : "drawn again"}`);
      } catch (e) { console.error("[lean] a first frame could not be looked at, used as it is:", e instanceof Error ? e.message.slice(0, 120) : e); return u; }
    }
    return null;
  },
  drawInto: async (p) => (await import("./image-generation.server")).renderFigureInto({ roomUrl: p.room, figureUrl: p.figure, ask: p.ask, aspect: p.aspect, plain: p.plain }),
  drawPlace: async (p) => {
    const { renderSceneFrame } = await import("./film-dialogue.server");
    return renderSceneFrame({ sceneVisual: p.visual, sceneHint: p.sceneHint, castText: p.names.length ? `The people in it: ${p.names.join(" and ")}, each with the face in their reference photo and dressed as said here.` : "", castRefUrls: p.faces, aspect: p.aspect, ...(p.room ? { roomRefUrl: p.room } : {}), ...(p.empty ? { emptyPlace: true } : {}) });
  },
  lookSight: async (url) => {
    const { anthropicVision } = await import("./anthropic.server");
    const raw = await anthropicVision("One picture of a place with ONE figure (a person or a creature) somewhere in it. Answer with JSON only: {\"small\": true|false, \"hidden\": true|false, \"dark\": true|false}. small: the figure is no taller than a third of the picture's height. hidden: part of its body is covered by something in the room in front of it. dark: it stands in shadow, not lit by a lamp and not on open floor in the middle of the room.", [url], { maxTokens: 80, model: "claude-sonnet-4-6" });
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { const j = JSON.parse(m[0]) as { small?: boolean; hidden?: boolean; dark?: boolean }; return !!j.small && (!!j.hidden || !!j.dark); } catch { return null; }
  },
  lookReveal: async (url, size, before, where) => {
    const { anthropicVision } = await import("./anthropic.server");
    // (with the frame before: picture 1 that frame, picture 2 the drawing — "same" is whether the people stayed where they were)
    const two = !!before && process.env.LEAN_REVEAL_SAME !== "off";
    const ask = (two
      ? "Two pictures. Picture 1 is a frame of a film. Picture 2 should be the same frame with ONE figure added that is not like the people (a creature). Answer with JSON only: {\"ok\": true|false, \"same\": true|false, \"tall\": true|false}. same: picture 2 keeps picture 1's camera and framing, and every person stays in the same place and pose, on the same side of the picture — false when the shot was re-framed, zoomed or turned, or anyone moved, swapped sides, sat or crouched. ok: the added figure stands on the floor at a believable full size for where it stands — not a doll or a figurine, not child-sized, not floating, not pasted flat on the picture — it does not glow, and it is in picture 2 only ONCE (ok is false when it appears twice)."
      : "One picture of a room with people in it and ONE figure that is not like them (a creature). Answer with JSON only: {\"ok\": true|false, \"tall\": true|false}. ok: that figure stands on the floor at a believable full size for where it stands — not a doll or a figurine, not child-sized, not floating, not pasted flat on the picture — it does not glow, and it is in the picture only ONCE (ok is false when it appears twice).")
      + (size ? ` tall: judged by perspective, as if it stood where the people stand, its size reads as ${size}; false when it would be shorter than that beside them.` : " tall: true.")
      // (WHERE, AND NOTHING ELSE — 12-19 "Keys on Concrete": a car was added and the figure left far back, and this passed it)
      + (where && process.env.LEAN_REVEAL_PLACED !== "off"
        ? ` Also answer "placed" and "added" in the same JSON. placed: the figure stands as near the camera or as far back as these words put it: "${where.words.replace(/"/g, "'").slice(0, 300)}" — near when they put it close to the lens or right behind or beside someone, far back when they put it at the far end or in the distance; the exact spot (which car, which door) does not matter; false only when it is near where they say far, or far where they say near.`
          + (two ? ` added: picture 2 has a new object that is not in picture 1, besides that one figure — a car, a door, a wall, furniture; light and shadow do not count.` : "")
          + (where.moved && two ? ` This same character may already stand in picture 1, farther away: in picture 2 it must be gone from that spot — ONE of it in picture 2; ok is false when picture 2 still shows it there as well.` : "")
        : "");
    const raw = await anthropicVision(ask, two ? [before!, url] : [url], { maxTokens: 120, model: "claude-sonnet-4-6" });
    const m = raw.match(/\{[\s\S]*\}/);
    // (its own answer, logged with the drawing's name — a WRONG says which part failed)
    console.log(`[lean] reveal check ${String(url).split("/").pop()}: ${(m ? m[0] : raw).replace(/\s+/g, " ").slice(0, 160)}`);
    if (!m) return null;
    try { const j = JSON.parse(m[0]) as { ok?: boolean; same?: boolean; tall?: boolean; placed?: boolean; added?: boolean }; return typeof j.ok !== "boolean" ? null : !j.ok || j.same === false || j.placed === false || j.added === true ? false : j.tall === false ? "small" : true; } catch { return null; }
  },
  fitToStart: async (url, words, who) => {
    const { anthropicVision } = await import("./anthropic.server");
    const names = Object.entries(who).map(([t, n]) => `${t} is ${n}`).join(", ");
    const ask = `Picture 1 is the exact first frame of the next take of a film; the take goes straight on from it, with no jump in time. Below are the words for the take's first shot (${names}). Find words that put a person or a creature beside, at, against or next to a THING — a car, a pump, a door, a table, a wall, a counter — that is NOT next to them in picture 1. For each, give a short change so the words fit picture 1: "stand frozen beside the gray car" when no car is next to them becomes "stand frozen where they are". Also find words that leave unclear WHERE a person is, so they could be put somewhere else than picture 1 shows them: "screams behind the glass" when picture 1 shows her sitting inside the car becomes "screams inside the car, behind its window" — only where someone IS, never where they go during the shot. Change nothing else: not what anyone does, not a spoken line, not the camera words, not a name or an @Element tag. A thing far away or out of the picture is fine when the words do not put anyone next to it. Answer with JSON only: {"changes": [{"from": "the exact words from the shot", "to": "the new words"}]} — an empty list when the words already fit picture 1. The words: ${words.replace(/\s+/g, " ").slice(0, 1200)}`;
    const raw = await anthropicVision(ask, [url], { maxTokens: 300, model: "claude-sonnet-4-6" });
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { const j = JSON.parse(m[0]) as { changes?: Array<{ from: string; to: string }> }; return Array.isArray(j.changes) ? j.changes : null; } catch { return null; }
  },
  lookOutside: async (url) => {
    const { anthropicVision } = await import("./anthropic.server");
    const raw = await anthropicVision("One picture of a room with ONE figure (a person or a creature) in it or beyond its windows. Answer with JSON only: {\"outside\": true|false}. outside: the figure stands OUTSIDE the room — on the far side of a window or glass door, seen through the glass — and not inside the room.", [url], { maxTokens: 60, model: "claude-sonnet-4-6" });
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { const j = JSON.parse(m[0]) as { outside?: boolean }; return typeof j.outside === "boolean" ? j.outside : null; } catch { return null; }
  },
  submit: falQueueSubmit,
  poll: async (model, rid, maxMs) => (await import("./fal-video.server")).falVideoPoll(model, rid, maxMs),
  fetchClip: async (url, tag) => {
    const { download, ffprobeDuration } = await import("./ugc-ad-pipeline.server");
    const file = path.join(RENDERS(), `lean-${Date.now()}-${tag.replace(/[^\w-]/g, "")}-${crypto.randomBytes(4).toString("hex")}.mp4`);
    await download(url, file);
    if (!(fs.existsSync(file) && ffprobeDuration(file) > 1)) throw new Error("the clip did not download");
    return file;
  },
  darkenClip: async (clip) => {
    const { runFfmpeg, ffprobeDuration } = await import("./ugc-ad-pipeline.server");
    // (only a clip that came back LIT is graded — one Kling already made dark would go black: round 21. Its mid frame's mean
    //  brightness: a relit room measured 40–70, a dark one 16–20; above 30 it was lit again.)
    const mid = Math.max(0, ffprobeDuration(clip) / 2);
    const probe = await runFfmpeg(["-v", "info", "-ss", mid.toFixed(2), "-i", clip, "-frames:v", "1", "-vf", "signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-f", "null", "-"]);
    const yavg = Number(((probe.stderr || "").match(/YAVG=([\d.]+)/) || [])[1]);
    // (the owner, 12-18, of round 30's near-black ending: "That dark scene is okay, it's realistic" — the darkness stays)
    if (Number.isFinite(yavg) && yavg <= 30) throw new Error(`already dark (mean ${Math.round(yavg)})`);
    const out = clip.replace(/\.mp4$/i, "") + "-dark.mp4";
    const vf = "eq=gamma=0.85:brightness=-0.04:saturation=0.75,colorbalance=bs=0.05:bm=0.03,curves=all='0/0 0.5/0.36 1/0.85',vignette=PI/5";
    const r = await runFfmpeg(["-y", "-i", clip, "-vf", vf, "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "copy", out]);
    if (r.status !== 0 || !fs.existsSync(out) || Math.abs(ffprobeDuration(out) - ffprobeDuration(clip)) > 0.2) throw new Error(`not graded (${(r.stderr || "").slice(-120)})`);
    return out;
  },
  onDisk: (p) => !!p && fs.existsSync(p),
  lastFrame: async (clip) => {
    const { runFfmpeg } = await import("./ugc-ad-pipeline.server");
    const name = `${path.basename(clip).replace(/\.mp4$/i, "")}-last.jpg`;
    const out = path.join(RENDERS(), name);
    // (a hair before the very end — the last decoded frame, sharp)
    const r = await runFfmpeg(["-y", "-sseof", "-0.12", "-i", clip, "-frames:v", "1", "-q:v", "2", out]);
    if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 5_000) throw new Error(`the last frame could not be taken (${(r.stderr || "").slice(-120)})`);
    try { const { mirrorRender } = await import("./object-storage.server"); await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
    return `/renders/${name}`;
  },
  warmSound: (calls, log) => { void import("./lean-ambience.server").then(({ warmAmbience }) => warmAmbience({ calls, log })).catch(() => {}); },
  frameAt: async (clip, seconds) => {
    const { runFfmpeg } = await import("./ugc-ad-pipeline.server");
    // (a hair before the shot's end — still that shot, never the first frame of the next)
    const at = Math.max(0, Number(seconds) - 0.12);
    const name = `${path.basename(clip).replace(/\.mp4$/i, "")}-at${Math.round(at * 100)}.jpg`;
    const out = path.join(RENDERS(), name);
    const r = await runFfmpeg(["-y", "-ss", at.toFixed(2), "-i", clip, "-frames:v", "1", "-q:v", "2", out]);
    if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 5_000) throw new Error(`the frame at ${at.toFixed(2)} s could not be taken (${(r.stderr || "").slice(-120)})`);
    try { const { mirrorRender } = await import("./object-storage.server"); await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
    return `/renders/${name}`;
  },
  darken: async (rel) => {
    const { runFfmpeg } = await import("./ugc-ad-pipeline.server");
    const { LIGHTS_OUT_GRADE } = await import("./acted-grammar");
    const src = path.join(RENDERS(), path.basename(String(rel).split(/[?#]/)[0]));
    if (!fs.existsSync(src)) throw new Error("no such picture");
    const name = `${path.basename(src).replace(/\.(jpe?g|png|webp)$/i, "")}-dark.jpg`;
    const out = path.join(RENDERS(), name);
    const r = await runFfmpeg(["-y", "-i", src, "-vf", LIGHTS_OUT_GRADE, "-frames:v", "1", "-q:v", "2", out]);
    if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 3_000) throw new Error("not darkened");
    try { const { mirrorRender } = await import("./object-storage.server"); await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
    return `/renders/${name}`;
  },
  finish: finishLive,
  log: (line) => console.log(line),
};
