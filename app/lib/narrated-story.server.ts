/* NARRATED STORIES — one storyteller's voice over a run of pictures, with the words on screen.
 *
 * The owner, 2026-11-17: "We also need to add routes for your stereotypical ai narrated story models
 * (cheaper and popular) either by toggle or by new cards and routes". In Movie Maker a story format can
 * be told two ways: ACTED (the cast speak on camera — film-dialogue.server.ts) or NARRATED (this file).
 *
 * What it costs us, and why it is the cheap, quick one: an acted minute is six generated video clips;
 * a narrated minute is one narration, one alignment pass, six stills and a music bed — about a third of
 * a dollar, done in a couple of minutes.
 *
 *   1. STORY     the approved treatment (each scene: the picture, and the narrator's words for it)
 *   2. VOICE     the narrator reads it — a stock voice, the maker's own, or a PERFORMED character voice
 *                (the Keeper's hollow voice telling a horror story is the point of having one)
 *   3. TIMING    the narration's real word timings → each picture is up exactly as long as its words
 *   4. PICTURES  one still a scene; cast members the maker picked are drawn from their own pictures
 *   5. CUT       a slow move on every still, captions in the chosen style, music ducked under the voice
 *
 * The plain logic (windows, caption cards, the filters) is in narrated-core.ts, where it is tested. */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import os from "node:os";
import { db } from "../db.server";
import { checkpointJob, downloadBuffer, ffprobeDuration, repCreate, repPoll, resolveCaptionFont, resolveTextFont, runFfmpeg } from "./ugc-ad-pipeline.server";
import { captionGraph } from "./caption-burn.server";
import { listenAgain, listenQuality, listenedWords, partOnlyIn, sureWords, timingRecord, type Span } from "./narrated-core";
import { persistRemote, renderCreativeSeed, repRun } from "./image-generation.server";
import { createWhisperx } from "./faceless-video.server";
import { musicBedToDisk } from "./music-generation.server";
import { mirrorRender } from "./object-storage.server";
import { voiceLangOpts, normalizeContentLang } from "./content-lang";
import { AVATAR_VOICE_IDS } from "./avatar-voice-catalog";
import { characterVoice, isCharacterVoice } from "./character-voices";
import { heroName } from "./film-heroes";
import { tellTitle } from "./narrated-formats";
import { posterFilters, posterLayout, posterName, posterScene } from "./story-poster";
import { trimTitle } from "./text-trim";
import { readVoiceSound } from "./voice-sound.server";
import { MOTION_MAX_SCENES, STORY_MOTION_ENGINE, fitMotion, motionChain, seedName, stillCameraOf, storyActionsMode, storyActionsOn, storyPicturesOf, type StillCamera } from "./story-motion";
import { animateScenes, storyMotionOn, type MotionResult, type RefMotion, type ScenePeople } from "./story-motion.server";
import { storyEngineOf } from "./film-engine-costs";
import { SCENE_ACTIONS_SCHEMA, companyIn, headsIn, parseSceneActions, sceneActionsPrompt, type SceneCreature } from "./ref-engines";
import { cameraLine, sceneShot } from "./story-shots";
// EVERYBODY IN EVERY PICTURE IS CLOTHED (2026-11-25 — clothed.server.ts → keepClothed; story-picture.ts → UNCLOTHED_ASKED)
import { CLOTHED_FIRST, dressedInWater, parseStoryUnclothed, storyFirst } from "./story-picture";
import { clothedEditOn, keepClothed } from "./clothed.server";
// EVERY PICTURE FILLS ITS FRAME (2026-11-26 — full-frame.ts: an empty band or a doubled strip, measured; cut off at the end)
import { bandOf, coverBand } from "./full-frame.server";
import { bandCuttable, bandFault } from "./full-frame";
import { farSignatureNote, DOORS_SHUT, DRESSED, FRAMED_FIX, FRAMED_SIZE, framedIn, INSIDE_STAYS, NO_EXTRAS, NO_LENS, NO_LINEUP, NOTHING_WRITTEN, ONE_PICTURE, SHADOW_SHAPE, shadowNote, STORY_SOUND, TODAY_LOOK, TRUE_SIZE, parseStoryGrime, parseStoryInset, storyGrimePrompt, PLACE_FRAMING, PLACE_SHEET_ASPECT, PORTRAIT_ASPECT, STORY_CAST_MAX, STORY_LADDER, castEntry, characterKind, creatureHidden, creatureNote, keptFaults, castStillIn, castToken, noLettering, oneMoment, parseStoryCast, parseStoryCastRead, parseStoryExtras, parseStoryLens, parseStoryOutside, parseStoryPanels, parseStoryTwice, placeKey, placeNote, placeSheetPrompt, placesStillIn, portraitPrompt, readCastToken, recurringPlaces, sameCharacter, insideNote, storyCastPrompt, storyExtrasPrompt, storyPictureInput, storyFaults, storyFix, storyPanelsPrompt, type StoryCastRef, type StoryCheck, type StoryKept, type StoryPlaceRef } from "./story-picture";
import { clampNarrated, filmTemplate, previewFilmTreatment, type FilmTreatment } from "./film-engine.server";
// (2026-11-26) an anime style's story is DRAWN: its own narrator, and its style said first in every picture
import { ANIME_STYLES, drawnLead } from "./anime-styles";
// (2026-11-25, stories up to five minutes: a long story is cut in parts, and read in parts when it is that long)
import { STORY_ONE_CUT, cardsDuring, readingParts, sceneIn, storyJoinArgs, storyPartArgs, storyParts, storySoundArgs } from "./story-join";
import { joinList } from "./acted-staging";
// NIGHT IS NIGHT (2026-11-25): the acted engine's own night rule and night sentence — story-picture.ts → storyNight
import { NIGHT_LINE, nightSetting } from "./acted-staging";
import { NIGHT_STYLE_LIGHT, parseStoryNight, storyNight } from "./story-picture";
// A STORY'S REDRAWS ARE COUNTED, AND THE CHECKS LISTEN TO THE STORY (2026-11-26 — story-picture.ts: a worn place its words ask
// for and a stare its shot asks for are no faults; at most half its scenes in redraws for a soft fault, a quarter for stares,
// a hard one always)
import { coverNow, faultTier, redrawPurse, spendRedraw, stareCounts, wornAsked } from "./story-picture";
// PROPS & MOVES (2026-11-26, SPEC-S16): what a character always has, said in every scene they are in; their move, only in the
// scene that shows it; and nobody else's character in any picture
import { markForFormat, markLine, moveLine, pictureText, scrubFranchise } from "./character-mark";
import { castMarks, mainPlaceOf, pickedPlaceIn } from "./story-picture";
// ONE OUTFIT A PERSON, ONE FACE (2026-12-12 — story-wardrobe.ts): what each person wears is decided once for the whole story
// and said in every picture they are in; their face is the portrait's, said in words; and no torch in a hand nobody wrote
import { castLock, entryWorn, faceHeld, headwearOf, likenessFirst, nightHands, roleOutfit, storyWardrobe, wornLine, type Worn } from "./story-wardrobe";
import { badgeNote, leadRole, roleFor, withLegs } from "./story-wardrobe";
import { backNote, backSeen, buildOf, parseStoryPlace, storyPlacePrompt } from "./story-picture";
import { NO_REAL_MARKS, parseStoryMarks, storyMarksPrompt } from "./story-picture";
import { BOTH_FACES, plainWorn, storyMarksEdit, STORY_MODEL } from "./story-picture";
import { insideView, parseStoryNear } from "./story-picture";
import { agesOff, eachOther, overOnce, parseStoryAges, shoulderOf } from "./story-picture";
import { AGE_BAND, ageYears } from "./story-wardrobe";
import { keyObjectOf, objectIn, objectNote } from "./natural-lines";
import { parseStoryObject } from "./story-picture";
import { buildHeld, buildsOff, hairHeld, parseStoryBuilds, storyPeopleSeen } from "./story-picture";
import { ageHeld, ageOf } from "./story-wardrobe";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "./stock-characters";
import { castSignature } from "./figure-pose";
import { stockIdOfFace } from "./take-elements";
import { stockSpin } from "./presenter-kits";
import { fromCastAllowed, fromCastMode } from "./ref-engines";
import { LEAN_FILM, LEAN_PHONE, LEAN_PLACE, PLAIN_PLACE, PHONE_SENSE, STILL_85, hasPhone, sceneMood } from "./story-picture";
/** STILL_85=off: the seed pictures are asked for as before (no 85 mm film-frame words). */
const still85On = (env: Record<string, string | undefined>): boolean => String(env.STILL_85 || "").trim().toLowerCase() !== "off";
import { ownSpinForFace } from "./custom-avatars.server";
import { streamSeconds } from "./film-join.server";
import { castForMeta, episodeTitle, seriesMeta, type SeriesBrief } from "./film-series";
import { episodeOwnName, type ShowMeta } from "./character-series";
// (2026-12-14 — told-truth.ts: a picture shows its own narration, in the place the maker picked)
import { placeHolds, placeOfIdea, saidShown, toldPlaceOn, toldSaidOn } from "./told-truth";
import { readingTempo, whiteFrame, barBox, barsIn, boldCards, cameraMove, cardsInsideCuts, creatureStandIn, keepToldScenes, captionFilters, captionStyleOf, entryName, STAND_IN_PUSH, frameWords, namedIn, presentIn, sceneCast, sceneWindows, scriptWordTimes, stillHeld, stillMoves, storyFrame, subtitleCards, subtitleChars, type CaptionStyle, type Card, type Window, type WordT } from "./narrated-core";

const RENDERS = () => path.join(process.cwd(), "data", "renders");
const rid = () => crypto.randomBytes(6).toString("hex");
/** A breath after the last word before the video ends. */
const TAIL_S = 0.8;

/** A cast member the maker picked: their picture is what they look like in every scene they are in. */
export type StoryCast = Array<{ name: string; faceUrl?: string | null; kind?: "person" | "cartoon" | "monster"; look?: string }>;

/** The narrator a story format is told by unless the maker picks another: a voice that suits the genre.
 *  Horror is told by the Hollow voice — a creature voice the owner approved, and exactly what a
 *  scary-story narrator should sound like. */
export const DEFAULT_NARRATOR: Record<string, string> = {
  // (a familiar documentary voice, not a creature's: the owner, 2026-11-24 — "Narrated needs the 'discovery
  //  channel guy' or similar yanno, something familiar". The creature voices are still there to be picked.)
  horror: "English_ManWithDeepVoice",
  moral: "English_Trustworth_Man",
  kidstv: "English_CalmWoman",
  testmovie: "English_ManWithDeepVoice",
  // THE NEW MOVIE CATEGORIES (2026-11-25, "Our genres need to be movie categories") are told by the same familiar
  // documentary voice he asked for the day before — each brief already sets its pace (deadpan, tight, at a run,
  // warm and unhurried). Without an entry they fell to the generic default.
  comedy: "English_ManWithDeepVoice",
  thriller: "English_ManWithDeepVoice",
  action: "English_ManWithDeepVoice",
  romance: "English_ManWithDeepVoice",
  scifi: "English_ManWithDeepVoice",
  fantasy: "English_ManWithDeepVoice",
  mystery: "English_ManWithDeepVoice",
};
// THE ANIME STYLES (anime-styles.ts, 2026-11-26) are told by their own voice where the style names one — Dream by
// English_SereneWoman and Retro by English_ConfidentWoman, the voices the Dream and Retro Anime AD recipes were narrated
// by in production (cartoon-styles.json) — and otherwise by their kin's. LISTEN before trusting either: a voice's name
// has lied before (the stock "Friendly" is a man's voice).
for (const s of ANIME_STYLES) DEFAULT_NARRATOR[s.key] = s.narrator || DEFAULT_NARRATOR[s.kin] || "English_ManWithDeepVoice";
export const narratorFor = (template: string | undefined, picked?: string | null): string => {
  const want = (picked || "").trim();
  if (want && (isCharacterVoice(want) || AVATAR_VOICE_IDS.has(want))) return want;
  return DEFAULT_NARRATOR[template || ""] || "English_Trustworth_Man";
};

/** What a picture model must keep about the characters it is shown. Said once, for people and
 *  creatures alike — and it draws ONLY who the scene names, whoever else is on a reference. */
// (story-wardrobe.ts → castLock: the same lock, with whoever the story dresses let out of "the same clothing")

/** One picture from a prompt of any length (the shared helpers cut a prompt at ~460 characters, which is where
 *  a scene's cast notes live), on the good model — and, when it refuses or cannot be reached, on the next one
 *  down (story-picture.ts → STORY_LADDER). Null when none of them draws it. */
async function drawScene(prompt: string, refs: string[], aspect: string): Promise<string | null> {
  // (…with nobody else's character in it, whatever its words: the last net — a maker's own edited "what we see" box
  //  reaches here unread by any writer. SPEC-S16 Decision 5, character-mark.ts → scrubFranchise)
  const full = scrubFranchise(`${frameWords(aspect)} ${prompt} No watermark, no signature.`);
  for (const m of STORY_LADDER) {
    try {
      return await persistRemote(await repRun(m, storyPictureInput(m, { prompt: full, refs, aspect }), 150_000), "jpg");
    } catch (e) {
      console.error(`[narrated] a picture failed on ${m.split("/")[1]} (${refs.length} refs): ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    }
  }
  return null;
}

/** A picture that came back with black bars baked in (a wide composition inside a tall frame)? */
async function letterboxed(rendersUrl: string | null): Promise<boolean> {
  if (!rendersUrl) return false;
  const file = path.join(RENDERS(), path.basename(rendersUrl.split("?")[0]));
  if (!fs.existsSync(file)) return false;
  try { return barsIn((await runFfmpeg(["-loop", "1", "-i", file, "-vf", "cropdetect=limit=10:round=2:reset=0", "-frames:v", "5", "-f", "null", "-"])).stderr); }
  catch { return false; }
}

/** A picture that came back as a small framed panel sitting on a plain ground — the look of a place's design
 *  sheet, copied (story-picture.ts → framedIn)? Read from the picture itself at a small size; a picture that
 *  cannot be read is not called one. */
async function framedPanel(rendersUrl: string | null): Promise<boolean> {
  if (!rendersUrl) return false;
  const file = path.join(RENDERS(), path.basename(rendersUrl.split("?")[0]));
  if (!fs.existsSync(file)) return false;
  const raw = path.join(os.tmpdir(), `framed-${crypto.randomBytes(6).toString("hex")}.rgb`);
  try {
    const r = await runFfmpeg(["-y", "-i", file, "-vf", `scale=${FRAMED_SIZE}:${FRAMED_SIZE}`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", raw]);
    if (r.status !== 0 || !fs.existsSync(raw)) return false;
    return framedIn(new Uint8Array(fs.readFileSync(raw)));
  } catch { return false; }
  finally { try { fs.unlinkSync(raw); } catch { /* nothing to clear */ } }
}

/** THE POSTER (story-poster.ts): the film's cover on the shelf. One ffmpeg frame — the picture with the most
 *  of the cast in it, cropped to the shelf's shape, with the title and the cast's names. Returns its
 *  /renders address; null when there is nothing to draw it from. Throws when it cannot be drawn (no font
 *  for these words, ffmpeg) — the caller ships the film without one. */
async function makeStoryPoster(o: { stills: string[]; visuals: string[]; names: string[]; title: string; videoName: string }): Promise<string | null> {
  const layout = posterLayout({ title: o.title, cast: o.names });
  if (!layout) return null;
  const k = posterScene(o.visuals, o.names, o.stills.map((s) => !!s && fs.existsSync(s)));
  if (k < 0) return null;
  // (the same resolver the captions use: it THROWS for words no font here can draw — then no poster, never boxes)
  const font = await resolveTextFont([...layout.lines, layout.cast, layout.episode, layout.episode2 || ""].join(" "));
  const name = posterName(o.videoName);
  const outPath = path.join(RENDERS(), name);
  const r = await runFfmpeg(["-y", "-i", o.stills[k], "-vf", posterFilters(layout, font), "-frames:v", "1", "-q:v", "3", outPath]);
  if (r.status !== 0 || !fs.existsSync(outPath) || fs.statSync(outPath).size < 5000) throw new Error(`poster ffmpeg ${r.status}: ${r.stderr.slice(-200)}`);
  try { await mirrorRender(name, fs.readFileSync(outPath)); } catch { /* non-fatal, as everywhere else */ }
  return `/renders/${name}`;
}

/** One still per scene. WHO is in a picture is whoever its VISUAL names (see sceneCast) — a scene that
 *  names nobody is drawn with nobody. Cast the maker picked are drawn FROM their own pictures; the
 *  story's other recurring characters from one cast sheet, so they look the same throughout. `only`
 *  re-draws a single scene. Returns /renders URLs made absolute (null where a still could not be made). */
/** WHAT EACH PERSON WEARS IN EACH SCENE (story-wardrobe.ts → storyWardrobe), decided once for the whole story — one function
 *  for the pictures (narratedSceneSeeds) and the piece's own record (wardrobeTrace), so what is recorded is what was drawn. */
/** LESS IS BETTER (2026-12-16) — SEED_LEAN=off brings back the long scene prompt and the genre-styled place sheet. */
const leanSeeds = String(process.env.SEED_LEAN || "").trim().toLowerCase() !== "off";
function storyWardrobes(o: { treatment: FilmTreatment; picked: ReadonlyArray<{ name: string; kind?: string }>; tmpl: ReturnType<typeof filmTemplate>; idea: string }): (name: string, i: number) => Worn {
  // (the ONE picked person of a story whose idea leads with their job is dressed for it when the writer gave no outfit — roleOutfit)
  const people = o.picked.filter((c) => (c.kind || "person") === "person");
  const role = people.length === 1 && !o.tmpl.childSafe ? roleOutfit(o.idea) : null;
  // (…and with ANY number picked, the job the story's own words give each one — story-wardrobe.ts → roleFor, live 2026-12-14)
  const jobTexts = [o.idea, ...(o.treatment.cast || []).map((e) => String(e || "")), ...(o.treatment.scenes || []).map((s) => `${s?.visual || ""} ${s?.caption || ""}`)];
  const lead = o.tmpl.childSafe || people.some((p) => roleFor(p.name, jobTexts)) ? null : leadRole(o.idea, people.map((p) => p.name), (o.treatment.scenes || []).map((s) => s?.visual || ""));
  const tableFor = (name: string): string | null => (o.tmpl.childSafe ? null : roleFor(name, jobTexts)?.worn || (lead && sameCharacter(lead.name, name) ? lead.worn : null) || (role && sameCharacter(people[0].name, name) ? role.worn : null));
  const scenes = o.treatment.scenes || [];
  const nightAt = scenes.map((s) => storyNight({ words: s?.visual || "", said: s?.caption, idea: o.idea, childSafe: o.tmpl.childSafe, cartoon: o.tmpl.cartoon }, nightSetting));
  const everybody = [...o.picked.map((c) => c.name), ...(o.treatment.cast || []).map((e) => entryName(e))].filter(Boolean);
  const wardrobes = new Map<string, Array<Worn | null>>();
  // (THE PICTURE, NOT WORDS — the owner, 2026-12-16: "there shouldnt be build and weight descriptions? just use the fucking
  //  refrence image"): a person PICKED from the cast wears exactly the clothes of their own picture — no outfit is written
  //  for them. The story's own invented people are still dressed by it. STORY_DRESS=on brings back dressing the cast too.)
  const keepLook = String(process.env.STORY_DRESS || "").trim().toLowerCase() !== "on";
  const pickedPeople = new Set(people.map((p) => p.name.trim().toLowerCase()));
  return (name: string, i: number): Worn => {
    const key = name.trim().toLowerCase();
    if (keepLook && pickedPeople.has(key)) return { worn: "", from: "portrait" };
    if (!wardrobes.has(key)) wardrobes.set(key, storyWardrobe({ name, entry: entryWorn(castEntry((o.treatment.cast || []).find((e) => sameCharacter(entryName(e), name)) || "").look), table: tableFor(name), others: everybody.filter((n) => !sameCharacter(n, name)), ownWorld: !!o.tmpl.ownWorld, scenes: scenes.map((s, k) => ({ words: `${s?.visual || ""} ${s?.caption || ""}`, in: presentIn(name, s?.visual || ""), night: nightAt[k] })) }));
    return wardrobes.get(key)![i] || { worn: "", from: "portrait" };
  };
}
/** THE WARDROBE ON THE PIECE'S OWN RECORD (2026-12-14 — the coordinator: Daniel stayed in his flannel as the porter on live, and
 *  nobody can read the job): per picked PERSON, the outfit the writer's "cast" entry ended with ("" = none — the portrait's
 *  clothes were drawn) and, per scene they are in, what their picture was dressed as (null: not in it). Read at ?timing=<id>. */
export type WardrobeTrace = Array<{ name: string; wrote: string; /** where the outfit came from: the writer, the writer ASKED again, the job table, or none (the portrait) */ path?: "writer" | "asked" | "table" | "portrait"; scenes: Array<{ worn: string; from: Worn["from"] } | null> }>;
export function wardrobeTrace(o: { treatment: FilmTreatment; cast?: ReadonlyArray<{ name: string; faceUrl?: string | null; kind?: string }> | null; template?: string; idea?: string }): WardrobeTrace {
  const tmpl = filmTemplate(o.template, o.idea);
  const picked = (o.cast || []).filter((c) => c && c.name && c.faceUrl && (c.kind || "person") === "person");
  const idea = `${o.idea || ""} ${o.treatment.nudge || ""}`.trim();
  const wornIn = storyWardrobes({ treatment: o.treatment, picked, tmpl, idea });
  return picked.slice(0, 4).map((c) => ({
    name: c.name,
    wrote: entryWorn(castEntry((o.treatment.cast || []).find((e) => sameCharacter(entryName(e), c.name)) || "").look).slice(0, 160),
    path: (o.treatment.outfitAsked || []).some((n) => sameCharacter(n, c.name)) ? "asked" : entryWorn(castEntry((o.treatment.cast || []).find((e) => sameCharacter(entryName(e), c.name)) || "").look) ? "writer" : (o.treatment.scenes || []).some((s, i) => presentIn(c.name, s?.visual || "") && wornIn(c.name, i).from === "table") ? "table" : "portrait",
    scenes: (o.treatment.scenes || []).map((s, i) => (presentIn(c.name, s?.visual || "") ? (({ worn, from }) => ({ worn: worn.slice(0, 160), from }))(wornIn(c.name, i)) : null)),
  }));
}
// (where each scene was set, for the record — story-picture.ts → placeTrace)
export { placeTrace, type PlaceTrace } from "./story-picture";
import { placeTrace } from "./story-picture";
import { eyelineLine, eyelineNote, eyeTarget, NEAR_STAYS } from "./story-picture";
export async function narratedSceneSeeds(o: {
  template?: string; treatment: FilmTreatment; cast?: StoryCast; aspect?: string; /** draw only this scene, or only these */ only?: number | number[]; castRef?: string | null;
  /** A JOB THAT IS DRAWING SAYS SO (2026-11-25, stories up to five minutes): called whenever a picture comes back.
   *  The worker took a job nobody had touched for 25 minutes to be dead and started it again beside itself
   *  (job-queue.server.ts → reclaimOrphanJobs; five minutes since 2026-11-25, when the worker began to beat every
   *  job it runs itself — job-beat.ts — so this is a second voice); twelve pictures four at a time were a few minutes, thirty-two —
   *  each up to three goes, each go up to two and a half minutes on each model of the ladder — can be longer
   *  than that. Called at a real step, never on a timer, so a job that is truly stuck still says nothing. */
  beat?: () => unknown;
  /** THE MAKER'S IDEA (2026-11-25): a story whose idea says night ("A night ferry crosses a foggy harbour…") is drawn at
   *  night wherever a scene's own words name no other time of day — story-picture.ts → storyNight. Unset: a scene is at
   *  night only where its own words, its narration or its place say so. */
  idea?: string | null;
}): Promise<{ sceneImgs: (string | null)[]; castRef: string | null; /** the story's own characters, each with its portrait — to be shown */ castCards: StoryCastRef[]; /** the places the story comes back to, each with its design sheet — to be shown */ placeCards: StoryPlaceRef[]; /** for each scene drawn: how wrong the picture that was KEPT still is (0 = nothing; null = not drawn here), and what the look read off it */ sceneFaults: (number | null)[]; sceneChecks: (StoryKept | null)[]; /** what this drawing spent: scenes drawn, scene pictures drawn, the redraw cap and the redraws spent (story-picture.ts → redrawCap) */ placePassed?: Array<boolean | null>; /** each scene's goes, and why each was drawn again */ sceneGoes?: Array<{ goes: number; why: string[]; kept?: number; fault?: number; /** what the cast check said it saw on the last go — who, and what is here */ read?: string; /** what was decided after the last faulted go */ then?: string; /** the last-resort logo edit: kept | still marked | failed | off */ edited?: string } | null>; draws: { scenes: number; pictures: number; cap: number; spent: number } }> {
  const tmpl = filmTemplate(o.template, o.idea);
  const { aspect } = storyFrame(o.aspect);
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const abs = (u: string | null | undefined): string | null => (u ? (u.startsWith("http") ? u : `${base}${u}`) : null);
  // WHAT EVERY PICTURE OF THIS STORY IS TOLD FIRST — its portraits, its place sheets, its scenes and the lenient
  // fallback alike. For a children's format, its G-rating. For a DRAWN one (an anime style, 2026-11-26), its style too
  // (anime-styles.ts → drawnLead): said first so that it survives the lenient path's 500-character cut; so that the
  // place sheet's "like a scale model photographed on a table" is drawn; and so that an invented creature's portrait is
  // drawn in the style instead of PHOTOGRAPHED — portraitPrompt photographs a creature only when this lead is empty
  // (story-picture.ts → CREATURE_REAL).
  const safe = `${tmpl.childSafe ? "Wholesome, child-safe, G-rated, bright and friendly. " : ""}${tmpl.drawn ? drawnLead(tmpl.key) : ""}`;
  // (the idea the story was written from: the maker's — and the starter it was written from when theirs was too short,
  //  which the treatment keeps: film-engine.server.ts → FilmTreatment.nudge)
  const idea = `${o.idea || ""} ${o.treatment.nudge || ""}`.trim();
  const picked = (o.cast || []).filter((c) => c && c.name && c.faceUrl);
  // WHAT EACH CHARACTER ALWAYS HAS, and their move (SPEC-S16, character-mark.ts): read from the cast entries' tags — an
  // invented character's and a picked face's alike (story-picture.ts → castMarks) — and fit for the story: no weapon in a
  // children's story, no move in a horror one
  const marks = castMarks(o.treatment.cast || []);
  for (const [k, m] of marks) { const fit = markForFormat(m, { childSafe: !!tmpl.childSafe, horror: tmpl.key === "horror" }); if (fit) marks.set(k, fit); else marks.delete(k); }
  // the story's recurring characters nobody gave a picture to
  const others = (o.treatment.cast || []).filter((e) => !!e && !picked.some((c) => namedIn(c.name, entryName(e)) || namedIn(entryName(e), c.name)));
  const scenes = o.treatment.scenes;
  const todo = (Array.isArray(o.only) ? o.only : typeof o.only === "number" ? [o.only] : scenes.map((_, i) => i)).filter((i, k, a) => Number.isInteger(i) && i >= 0 && i < scenes.length && a.indexOf(i) === k);
  const who = todo.map((i) => sceneCast(scenes[i]?.visual || "", picked.map((c) => c.name), others));
  // (…and the one creature a scene calls "a hooded shape" is in it — drawn from its portrait, its signature said: narrated-core.ts → creatureStandIn)
  const creatures = picked.filter((c) => c.kind === "monster").map((c) => c.name);
  const standIns = todo.map((i, k) => creatureStandIn(scenes[i]?.visual || "", creatures, who[k].picked.map((p) => picked[p].name)));
  standIns.forEach((w, k) => { if (w) who[k].picked.push(picked.findIndex((c) => c.name === creatures[0])); });

  // THE STORY'S OWN CAST (story-picture.ts): every character the story invented that a scene being drawn
  // needs gets ONE portrait of its own — drawn once, carried between the storyboard's calls in `castRef` —
  // and is then cast like a character the maker picked. (They used to share one sheet, and nobody looked
  // whether the man in scene 3 was the man in scene 2.) A storyboard opened before this still carries the
  // address of that one sheet, and is drawn from it the way it was.
  const carried = readCastToken(o.castRef);
  const sheetRef = carried.sheet ? abs(carried.sheet) : null;
  // (only who THIS story still has a character for, and only a portrait that is still on our disk: the
  //  next episode of a series arrives with last episode's cast, and a missing file is drawn again)
  const cards: StoryCastRef[] = castStillIn(carried.refs, others).filter((c) => fs.existsSync(path.join(RENDERS(), path.basename(c.img))));

  // THE STORY'S PLACES (story-picture.ts): a place at least two scenes are set at gets ONE design sheet —
  // drawn once, beside the portraits, carried in the same token — and every scene set there is drawn with
  // it, so the ferry of scene 1 is the ferry of scene 6. (STORY_PLACES=off: places are drawn from words.)
  const placeList = (o.treatment.places || []).filter((e): e is string => typeof e === "string" && !!e.trim());
  const placeCards: StoryPlaceRef[] = placesStillIn(carried.places, placeList).filter((c) => fs.existsSync(path.join(RENDERS(), path.basename(c.img))));
  // (a place that came in WITH its sheet — the last episode's — is used from its first scene)
  // (…and when the maker PICKED a place, the story's main place has its sheet whatever the count, and a scene that names no place is
  //  set there — story-picture.ts → pickedPlaceIn, mainPlaceOf)
  const mainPlace = pickedPlaceIn(o.idea) ? mainPlaceOf(scenes.map((s) => s?.visual || ""), placeList) : "";
  const wanted = process.env.STORY_PLACES !== "off" && !sheetRef ? recurringPlaces(scenes.map((s) => s?.visual || ""), placeList, placeCards.map((c) => c.name), mainPlace) : [];
  const sheetFor = (name: string): StoryPlaceRef | undefined => placeCards.find((c) => placeKey(c.name) === placeKey(name));
  const needPlaces = wanted.filter((p) => p.scenes.some((i) => todo.includes(i)) && !sheetFor(p.name));
  // (started now, awaited after the portraits: the two are drawn side by side, so a story's pictures take no longer)
  // (a story that is not a children's cartoon is set in today's world unless its words say otherwise — the
  //  children's house came back rough grey stone twice: story-picture.ts → TODAY_LOOK)
  // (…and a genre whose world is its OWN is not — a Fantasy tale's hall drawn as a modern flat, "no cottage and no castle
  //  unless they name one": film-genres.ts → ownWorld, 2026-11-25. A sheet has nobody in it to dress.)
  const sheetsDrawing = Promise.all(needPlaces.map(async (p) => ({ p, img: await drawScene(placeSheetPrompt(p, leanSeeds && !tmpl.drawn && !tmpl.cartoon ? PLAIN_PLACE : tmpl.sceneHint, safe, !tmpl.childSafe && !tmpl.ownWorld), [], PLACE_SHEET_ASPECT) })));

  if (!sheetRef) {
    const need = others
      .filter((e) => who.some((w) => w.others.includes(e)) && !!castEntry(e).name && !cards.some((c) => sameCharacter(c.name, castEntry(e).name)))
      .slice(0, Math.max(0, STORY_CAST_MAX - cards.length));
    // A PORTRAIT IS CLOTHED — in its words and LOOKED AT (2026-11-25, clothed.server.ts → keepClothed). Every scene of
    // that character is drawn FROM it ("the same clothing, and nothing added to what it wears" — CAST_LOCK), so a bare
    // portrait would be a bare figure in every picture of the story: one in water is dressed where it is said
    // (dressedInWater); one drawn unclothed is drawn again with the clothes said first, then dressed by one edit — and if
    // it is still bare it is not a portrait at all (the one more go below, and then the character is drawn from words).
    const portrait = async (e: string): Promise<string | null> => {
      const ask = portraitPrompt(dressedInWater(e), tmpl.sceneHint, safe);
      const img = await drawScene(ask, [], PORTRAIT_ASPECT);
      return img ? keepClothed({ url: img, ref: (u) => abs(u) || u, redraw: () => drawScene(`${CLOTHED_FIRST} ${ask}`, [], PORTRAIT_ASPECT), edit: (u, bare) => clothedEditOn(u, bare, PORTRAIT_ASPECT), still: "drop", log: (l) => console.log(`[narrated] the portrait of ${entryName(e)}: ${l}`) }) : null;
    };
    const drawn = await Promise.all(need.map(async (e) => ({ e, img: await portrait(e) })));
    // (one more go, on its own, for a portrait that did not come back — the whole story is drawn from it)
    for (const d of drawn) if (!d.img) d.img = await portrait(d.e);
    for (const d of drawn) if (d.img) cards.push({ ...castEntry(d.e), img: d.img });
    if (need.length) console.log(`[narrated] the story's own cast: ${drawn.filter((d) => d.img).length} of ${need.length} portraits drawn (${need.map((e) => entryName(e)).join(", ")})`);
  }
  const cardFor = (e: string): StoryCastRef | undefined => cards.find((c) => sameCharacter(c.name, castEntry(e).name));
  for (const d of await sheetsDrawing) if (d.img) placeCards.push({ name: d.p.name, look: d.p.look, img: d.img });
  if (needPlaces.length) console.log(`[narrated] the story's places: ${needPlaces.filter((p) => sheetFor(p.name)).length} of ${needPlaces.length} design sheets drawn (${needPlaces.map((p) => `${p.name} ×${p.scenes.length}`).join(", ")})`);

  const out: (string | null)[] = new Array(scenes.length).fill(null);
  // A PICTURE KEPT WITH SOMETHING STILL WRONG SAYS SO (the best of three goes can still be missing someone):
  // the storyboard flags that scene and says why, so the maker re-rolls the one that needs it.
  const faultsOut: (number | null)[] = new Array(scenes.length).fill(null);
  const checksOut: (StoryKept | null)[] = new Array(scenes.length).fill(null);
  // (the job is at work — said whenever a picture comes back: see `beat`, above. A beat that fails is skipped.)
  const alive = async (): Promise<void> => { try { await o.beat?.(); } catch { /* skipped */ } };
  await alive();
  // A STORY'S REDRAWS ARE COUNTED (story-picture.ts → redrawCap, 2026-11-26: a day of live told stories drew 2.07 pictures
  // a scene, three of "Circling in the Dark"'s four scenes every go there was): this drawing of it may spend at most half
  // its scenes, rounded up, on redraws for a run-down room or a stare — and only half of that on stares. A hard fault (somebody
  // missing or bare, panels, a band no crop puts right, a stranger…) is always drawn again, up to its three goes, and counted
  // against the same cap (review of S14b: never let through to save money). Past it, a picture keeps its best try and its
  // fault is written down as ever. STORY_REDRAW_CAP=off: three goes a scene for every fault, as before.
  const purse = redrawPurse(todo.length, process.env.STORY_REDRAW_CAP !== "off");
  let drawnPictures = 0;
  // (whether the kept go of each scene was drawn WITH its place's sheet — null: not drawn here; placeTrace says the rest)
  const placePassed: Array<boolean | null> = scenes.map(() => null);
  // (…and what the place check last read of each scene: the sheet's place, the picture's, same or not — storyPlacePrompt)
  const placeReads: Array<{ same: boolean; sheet: string; here: string } | null> = scenes.map(() => null);
  // THE STORY'S ONE AGE FOR EACH PERSON (live 2026-12-14, the library Mystery: MEI about forty, then about twenty): from their look's
  // own words (story-wardrobe.ts → ageYears) or, with none, the cast check's FIRST read of their portrait — kept for the story,
  // said the same in every scene, and every picture's age read is held to it (±AGE_BAND years).
  const ageAnchor = new Map<string, number>();
  // THE STORY'S ONE KEY OBJECT (natural-lines.ts → TOLD_KEY_OBJECT, live 2026-12-14): its one description, word for word, in
  // every picture whose words show it — and looked for in the same look as the extras (a SOFT fault, one redraw at most).
  const keyObj = keyObjectOf(o.treatment.keyObject);
  // (…and how many goes each scene took, and why each was drawn again — on the storyboard and the piece's record)
  // (`kept`: which go was kept when every go had a fault — the one with the fewest, weighed — and `fault`: its weight)
  const goesOut: Array<{ goes: number; why: string[]; kept?: number; fault?: number; /** what the cast check said it saw on the last go — who, and what is here */ read?: string; /** what was decided after the last faulted go */ then?: string; /** the last-resort logo edit: kept | still marked | failed | off */ edited?: string } | null> = scenes.map(() => null);
  // (…and everything the story says of its places — its idea, every scene's picture and narration, its places' own words:
  //  "The old roller rink had been closed for hours…" in the first scene's narration is the rink of every scene after it —
  //  story-picture.ts → wornAsked)
  const storyWords = [idea, ...scenes.map((s) => `${s?.visual || ""} ${s?.caption || ""}`), ...placeList].join(" ");
  // WHAT EACH PERSON WEARS, DECIDED ONCE FOR THE WHOLE STORY (story-wardrobe.ts, 2026-12-12: a man in a T-shirt in bed, his
  // portrait's suit seconds later, a black shirt in the hallway): read from EVERY scene of the story, whichever are drawn
  // here — so a scene drawn again alone is dressed as the rest were. The story's own words first; nightclothes for whoever
  // is in bed at night, until its words name the day; else the clothes of their portrait. STORY_WARDROBE=off: as before.
  // (the story's own words: the ONE outfit the writer ends each "cast" entry with — WARDROBE_FIXED asked for it, and no told
  //  picture was ever told it — then what a scene says of them)
  const wardrobeOn = process.env.STORY_WARDROBE !== "off";
  const wornIn = storyWardrobes({ treatment: o.treatment, picked, tmpl, idea });
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      const k = next++;
      const i = todo[k];
      const scene = scenes[i];
      // WHO IS DRAWN FROM A PICTURE HERE: the maker's own cast first, then the story's own characters, each
      // from its portrait — three reference pictures at most (an older storyboard's sheet counts as one).
      const sheet = who[k].others.length && sheetRef ? sheetRef : null;
      const chosen = who[k].picked.map((p) => picked[p]).slice(0, sheet ? 2 : 3);
      const own = sheet ? [] : who[k].others.map(cardFor).filter((c): c is StoryCastRef => !!c).slice(0, Math.max(0, 3 - chosen.length));
      const here: Array<{ name: string; look?: string; faceUrl?: string | null; kind?: "person" | "cartoon" | "monster" }> = [...chosen, ...own.map((c) => ({ name: c.name, look: c.look, faceUrl: c.img, kind: characterKind(c.name, c.look) }))];
      // HOW THIS SCENE IS SEEN (story-shots.ts): the camera line its picture is given — none for a scene with no plan
      // (…what its own words say first — a storyboard written before the words won, or words the maker changed:
      //  story-shots.ts → sceneShot)
      // (…and, for a far view in a tall frame, the frame's shape with it: the bakery's WIDE came back a landscape on a cream
      //  band — story-shots.ts → frameShapeLine, 2026-11-26)
      const cam = sceneShot(scene);
      // (THE FACE THIS MOMENT NEEDS — story-picture.ts → sceneMood: a stock actor is drawn from the expression the scene's words
      //  call for, not their smiling headshot; CAST_EXPRESSIONS=off: the portrait as before)
      const mood = sceneMood(scene.visual || "");
      const faceFor = (c: { faceUrl?: string | null; kind?: string }): string | null | undefined => {
        if (mood === "smile" || (c.kind || "person") !== "person" || String(process.env.CAST_EXPRESSIONS || "").trim().toLowerCase() === "off") return c.faceUrl;
        const id = stockIdOfFace(c.faceUrl);
        return id && fs.existsSync(path.join(process.cwd(), "public", "cast-expr", id, `${mood}.jpg`)) ? `/cast-expr/${id}/${mood}.jpg` : c.faceUrl;
      };
      const people = [...here.map((c) => abs(faceFor(c))).filter((u): u is string => !!u), ...(sheet ? [sheet] : [])];
      // WHERE IT IS SET: the design sheet of the place this scene's words name, as one more reference —
      // after the people, and not counted as one of them when the picture model is chosen
      const setAt = wanted.find((p) => p.scenes.includes(i));
      const place = setAt ? sheetFor(setAt.name) : undefined;
      const placeUrl = place ? abs(place.img) : null;
      // THE ACTOR FROM EVERY SIDE, NOT IN WORDS (the owner, 2026-12-16: "Use the reference images and 3d images. Why the fuck
      // we giving the prompt descriptions?"): a stock PERSON with angle pictures on disk (public/cast-elements/<id>/ — the
      // three-quarter and the profile cut from their own turnaround) is handed them too, AFTER the people and the place so
      // every number said above stays the same; and a person drawn from a picture is not described in words at all — the
      // words drew another man with the same hair, skin and age.
      const angleRefs: string[] = [];
      const angleNotes: string[] = [];
      const leanAngles: string[] = [];
      for (const c of here) {
        if ((c.kind || "person") !== "person" || angleRefs.length >= 4) continue;
        // (a stock actor: the angle pictures cut from their turnaround; else their turnaround itself — a stock kit, or the
        //  shop's own actor's, found by the portrait they were cast with — at a three-quarter turn and in profile)
        const id = stockIdOfFace(c.faceUrl);
        const els = id ? ["q-left.jpg", "profile.jpg"].filter((x) => fs.existsSync(path.join(process.cwd(), "public", "cast-elements", id, x))).map((x) => `/cast-elements/${id}/${x}`) : [];
        const turn = els.length ? null : id ? stockSpin(id) : await ownSpinForFace(c.faceUrl);
        const frames = turn ? [Math.round(turn.n / 8), Math.round(turn.n / 4)].map((k) => `${turn.base}s${String(k % turn.n).padStart(2, "0")}.webp${turn.q}`) : [];
        const got = [...els, ...frames].map((u) => abs(u)).filter((u): u is string => !!u);
        if (!got.length) continue;
        const first = people.length + (placeUrl ? 1 : 0) + angleRefs.length + 1;
        angleRefs.push(...got);
        leanAngles.push(`Image${got.length > 1 ? `s ${first} and ${first + 1} are` : ` ${first} is`} ${c.name} from the side.`);
        angleNotes.push(`Reference image${got.length > 1 ? `s ${first} and ${first + 1} are` : ` ${first} is`} ${c.name} again, turned to the side — the very same face, hair, beard and build as reference image ${here.indexOf(c) + 1}.`);
      }
      const refs = [...people, ...(placeUrl ? [placeUrl] : []), ...angleRefs];
      const notes: string[] = [];
      here.forEach((c, n) => notes.push((c.kind || "person") === "person" && abs(c.faceUrl)
        ? `${c.name} is the person in reference image ${n + 1}: draw exactly that face — the same features, hair, beard and age — never another person who merely fits a description.`
        : `${c.name} is the character in reference image ${n + 1}${c.look ? ` (${c.look.length > 320 ? c.look.slice(0, 320).replace(/\s+\S*$/, "") : c.look})` : ""}.`));
      notes.push(...angleNotes);
      // A CREATURE STAYS THAT CREATURE (story-picture.ts → creatureNote): a werewolf asked to "crouch" came back
      // an ordinary wolf, and one gripped by the sleeve came back a man with a wolf's head in a clean shirt.
      here.forEach((c) => { const note = creatureNote(c.name, c.kind); if (note) notes.push(note); });
      // (…and keeps what makes it itself however small: story-picture.ts → farSignatureNote)
      if (standIns[k]) notes.push(`In these words, "${standIns[k]}" is ${creatures[0]}.`);
      here.forEach((c) => { if (c.kind !== "monster") return; const st = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === stockIdOfFace(c.faceUrl)); const note = st ? farSignatureNote(c.name, castSignature(st.continuity)) : ""; if (note) notes.push(note); });
      // WHAT THEY ALWAYS HAVE (SPEC-S16, character-mark.ts → markLine): said again in every scene they are in, the same as
      // in their portrait — the owner, 2026-11-26: "specific props … that often show in scenes"
      here.forEach((c, n) => { const m = marks.get(c.name.trim().toLowerCase()); if (m?.has) notes.push(markLine(c.name, m.has, n + 1)); });
      // WHAT THEY WEAR, THE SAME IN EVERY SCENE — AND WHOSE FACE IT IS (story-wardrobe.ts → wornLine, faceHeld): of every PERSON
      // drawn from a picture, the maker's and the story's own alike. A creature or a cartoon keeps its reference whole
      // (CAST_LOCK). The face is not said of a DETAIL, which shows none.
      if (wardrobeOn) here.forEach((c, n) => { if ((c.kind || "person") !== "person") return; notes.push(wornLine(c.name, wornIn(c.name, i), n + 1)); if (cam !== "detail") notes.push(faceHeld(c.name, n + 1, wornIn(c.name, i).from === "night" ? "" : headwearOf(c.look) || headwearOf(castEntry((o.treatment.cast || []).find((e) => sameCharacter(entryName(e), c.name)) || "").look))); });
      // …and THEIR MOVE, only in the scene whose words call for it (the writer marked it: FilmScene.move) — at its peak,
      // aimed at a thing and never at us, nobody hurt; drawn wind and speed lines in a drawn story, a stunt performer's real
      // move in any other (character-mark.ts → moveLine)
      const mover = scene.move ? here.find((c) => sameCharacter(c.name, scene.move!)) : undefined;
      const mv = mover ? marks.get(mover.name.trim().toLowerCase())?.move : undefined;
      if (mover && mv) notes.push(moveLine(mover.name, mv, { drawn: !!tmpl.drawn, childSafe: !!tmpl.childSafe }));
      // WHAT FRIGHTENS (story-picture.ts): a creature the STORY invented is mostly hidden — never a cast
      // member the maker chose (a show's own star is seen), never in a children's format
      // (…a creature by its NAME as well as its look: "the ghost lady, a tall woman who…" was drawn whole and lit,
      //  grinning and waving at the window — story-picture.ts → characterKind)
      if (!tmpl.childSafe) own.forEach((c) => { if (characterKind(c.name, c.look) === "monster") notes.push(creatureHidden(c.name)); });
      // (a character drawn from WORDS has its thing too, and never its move or its tag: character-mark.ts → pictureText)
      if (sheet) notes.push(`Reference image ${here.length + 1} is a sheet of other characters: from it take ONLY ${who[k].others.map((e) => pictureText(e, 200)).join("; and ")}.`);
      // (the place's own lines are kept apart: a scene that keeps coming back as a framed panel is drawn once
      //  more WITHOUT its place's sheet — from its words, as every scene was before there were sheets)
      // (the "camera is near them" line is for a scene with NO camera line of its own — it made every picture
      //  at a place the same medium two-shot; a planned scene says where the camera is itself)
      const placeNotes = place && placeUrl ? [placeNote(people.length + 1, place), ...(here.length && !cam ? [PLACE_FRAMING] : [])] : [];
      // (a character with no picture of its own here — its portrait could not be drawn, or it is a fourth
      //  in one scene — is drawn from its words, as every invented character once was)
      const unpictured = sheet ? [] : who[k].others.filter((e) => !own.some((c) => c === cardFor(e)));
      if (unpictured.length) notes.push(`In this picture: ${unpictured.map((e) => pictureText(e, 200)).join("; and ")}.`);
      // THE WORDS THE PICTURE IS DRAWN FROM are tidied first (story-picture.ts): one moment, nothing written.
      // (…and a person the words put IN WATER is dressed in the same words, right behind them — DRESSED at the end of a
      //  long prompt did not dress the woman in the lake: story-picture.ts → dressedInWater, 2026-11-25)
      const written = (scene.visual || "").replace(/\s+/g, " ").trim();
      const visual = dressedInWater(oneMoment(noLettering(written)));
      const twoMoments = oneMoment(written) !== written;
      // NIGHT IS NIGHT (2026-11-25, "Eleven Went Aboard": the idea said "A night ferry crosses a foggy harbour…" and all
      // thirteen pictures were pale misty daylight): is this scene at night — by its picture's words, its narration, its
      // place or the story's idea (story-picture.ts → storyNight, on the acted engine's own rule)? Then its picture is told
      // so right behind its words, from the first go (the acted master's NIGHT_LINE), and its sky is looked at.
      // (…and told to take only the night's light from its style: the Mystery's offers "flat grey daylight through rain" —
      //  story-picture.ts → NIGHT_STYLE_LIGHT, review of S11)
      const night = storyNight({ words: visual, said: scene.caption, place: setAt ? `${setAt.name}: ${setAt.look}` : "", idea, childSafe: tmpl.childSafe, cartoon: tmpl.cartoon }, nightSetting);
      // A WORN PLACE THE STORY ASKS FOR IS NO FAULT, AND NEITHER IS A STARE THE SHOT ASKS FOR (2026-11-26, the live log: 29
      // redraws for "run-down" — an old roller rink, a worn concrete pier, boot-prints in dust — and 58 for "stared into the
      // lens", nine of the eleven looked at a walk toward the camera, a look over a shoulder, a wide, or eyes the words put
      // "just past the camera's edge"): the look is still asked, and its answer not counted here (story-picture.ts →
      // wornAsked, stareCounts). The ordinary home and the working hospital room, whose words never call them old, are
      // looked at as before; so is a face near the lens staring down it.
      // (…and a DETAIL is never "a run-down room": it is one thing filling the frame — live 2026-11-26, "Philomena's wrinkled
      //  hand resting flat on the worn wooden countertop, her fingers tracing an old groove worn into the surface" was drawn
      //  again for looking run-down)
      // (…and no torch in a hand nobody wrote: the night's lines name lights, and a picture model reads a list of props —
      //  story-wardrobe.ts → NIGHT_HANDS)
      if (wardrobeOn && nightHands(visual, night)) notes.push(nightHands(visual, night));
      // (WHAT THE NARRATOR SAYS IS SEEN, AND WHERE THE STORY IS IT STAYS — told-truth.ts)
      if (toldSaidOn(process.env) && saidShown(scene.caption)) notes.push(saidShown(scene.caption));
      if (toldPlaceOn(process.env) && placeHolds(placeOfIdea(o.idea))) notes.push(placeHolds(placeOfIdea(o.idea)));
      const wornHere = cam === "detail" || wornAsked(`${written} ${scene.caption || ""} ${setAt ? `${setAt.name}: ${setAt.look}` : ""}`, storyWords, idea);
      const stareHere = stareCounts(cam, written);
      // WHERE A NEAR FACE LOOKS, said — and a NEAR AND FAR keeps its near place (story-picture.ts → eyelineNote, NEAR_STAYS)
      const eyeNote = (stareHere || cam === "walk") && here.length ? eyelineNote(cam, written, here.map((c) => c.name)) : "";
      if (eyeNote) notes.push(eyeNote);
      if (cam === "depth") notes.push(NEAR_STAYS);
      // (OVER THE SHOULDER: whose shoulder it is is in the picture once — story-picture.ts → overOnce)
      const objHere = keyObj && objectIn(keyObj.name, written) ? keyObj : null;
      if (objHere) notes.push(objectNote(objHere));
      if (cam === "over") { const sh = shoulderOf(written, here.map((c) => c.name)); if (sh) notes.push(overOnce(sh)); }
      // (inside a place with a sheet, its windows show its surroundings, never itself — story-picture.ts → insideView)
      if (place) { const iv = insideView(place.name, written); if (iv) notes.push(iv); }
      // (TOGETHER: both faces seen — story-picture.ts → BOTH_FACES, live 2026-12-14: MEI a dark silhouette from behind at the edge)
      if (cam === "two" && here.filter((c) => (c.kind || "person") === "person").length >= 2) notes.push(BOTH_FACES);
      // NO REAL MARK ON ANYTHING, and EACH ONE'S AGE HOLDS near or far (story-picture.ts → NO_REAL_MARKS; story-wardrobe.ts → ageHeld)
      notes.push(NO_REAL_MARKS);
      if (cam !== "detail") here.forEach((c) => { if ((c.kind || "person") !== "person") return; const age = ageHeld(c.name, ageOf(c.look) || (ageAnchor.has(c.name) ? `about ${ageAnchor.get(c.name)}` : "")); if (age) notes.push(age); });
      // (…and EACH ONE'S BUILD, at any distance, and HAIR worn one way — story-picture.ts → buildHeld, hairHeld; live 2026-12-14, the Romance)
      if (cam !== "detail") here.forEach((c) => { if ((c.kind || "person") !== "person") return; const b = buildHeld(c.name, c.look); if (b) notes.push(b); if (abs(c.faceUrl)) { const h = hairHeld(c.name, c.look, written); if (h) notes.push(h); } });
      // SEEN FROM BEHIND, STILL THEM — and A BADGE CARRIES NO NAME (story-picture.ts → backNote; story-wardrobe.ts → badgeNote)
      if (wardrobeOn) here.forEach((c) => { if ((c.kind || "person") !== "person" || !backSeen(c.name, written)) return; const w = wornIn(c.name, i); notes.push(backNote(c.name, { build: buildOf(c.look), hat: w.from === "night" ? "" : headwearOf(c.look), worn: w.from === "portrait" ? "" : withLegs(w.worn) })); });
      if (wardrobeOn) { const badge = badgeNote(here.map((c) => wornIn(c.name, i).worn), [...here.map((c) => c.name), ...chosen.map((c) => c.name)]); if (badge) notes.push(badge); }
      // (a genre whose world is its OWN — Fantasy, film-genres.ts → ownWorld — is told everybody is clothed, and not that
      //  its places look the way they look TODAY: "no cottage and no castle unless they name one", 2026-11-25)
      // (whoever the story dresses here is let out of the lock's "the same clothing" — story-wardrobe.ts → castLock)
      const dressedHere = wardrobeOn && cam !== "detail" ? here.filter((c) => (c.kind || "person") === "person" && (({ worn, from }) => from !== "portrait" && !!worn.trim())(wornIn(c.name, i))).map((c) => c.name) : [];
      // LESS IS BETTER (the owner, 2026-12-16: "remeber in the past we leaerned less is better on the prompting" — the 12-06
      // bench: one short direction + the actors' pictures beat the whole engine). A realistic story's picture is told only:
      // the scene, who each picture is, a real 85mm film frame, the night if it is night, a phone that works like one, one
      // picture with nothing written. The live prompt it replaces was 13,689 characters, and the faces drifted in it.
      // SEED_LEAN=off brings back the full prompt; a drawn or cartoon format keeps it (its style rules ARE the look).
      const leanOn = String(process.env.SEED_LEAN || "").trim().toLowerCase() !== "off" && !tmpl.drawn && !tmpl.cartoon;
      const leanOf = (withPlace: boolean): string => {
        const who = here.map((c, n) => `Image ${n + 1} is ${c.name}${(c.kind || "person") === "person" ? "" : " — this exact figure, not a person in a costume"}.`);
        const extra = sheet ? [`Image ${here.length + 1} shows the other people in this scene.`] : [];
        const plc = withPlace && placeUrl ? [`Image ${people.length + 1} shows the place: this is that place, seen from where a person stands in it — not the sheet itself. Every picture of this story here shows the SAME room: the same furniture, walls, fixtures and layout — seen from a new camera angle each time (a different side, height or distance), as the light and the moment change.`] : [];
        const stand = standIns[k] ? [`"${standIns[k]}" is ${creatures[0]}.`] : [];
        return [
          `${safe}${visual.slice(0, 600)}${/[.!?]$/.test(visual) ? "" : "."}`,
          ...who, ...(withPlace ? leanAngles : []), ...extra, ...plc, ...stand,
          // (TWO RULES THE SHORT PROMPT LOST — 2026-12-20, the hairenergy tester's door story: the narration put the ghost
          //  outside in the moonlight; the picture put her in the room, right behind the sister. Our Nov 24 rule (INSIDE_STAYS)
          //  and the hidden-creature note were dropped with the long prompt on 12-16, and the hidden note was only ever given
          //  to an invented creature, never a cast one. One short sentence each. LEAN_HIDE=off: as before.)
          ...(process.env.LEAN_HIDE === "off" ? [] : [
            /\b(?:window|door|doorway|glass|porch|outside|peers?|peeks?|through the)\b/i.test(visual) ? "Whoever is inside, or looks out of a window or a door, stays inside; whoever is outside is seen through the glass or the gap, never in the room." : "",
            ...(tmpl.childSafe ? [] : here.filter((c) => c.kind === "monster").map((c) => `${c.name} is mostly hidden — in darkness, far off, or behind something — never lit by anyone's light, never within arm's reach of anyone.`)),
          ]),
          (withPlace ? refs : people).length ? "Draw each one exactly as in their pictures — the same face, hair, body and clothes." : "",
          night ? NIGHT_LINE : "",
          LEAN_FILM,
          LEAN_PLACE,
          hasPhone(visual) ? LEAN_PHONE : "",
          "One single picture. Nothing written anywhere in it.",
        ].filter(Boolean).join(" ");
      };
      const promptOf = (withPlace: boolean): string => leanOn ? leanOf(withPlace) : `${safe}${visual.slice(0, 600)}${/[.!?]$/.test(visual) ? "" : "."}${night ? ` ${NIGHT_LINE} ${NIGHT_STYLE_LIGHT}` : ""} Style: ${tmpl.sceneHint}.${tmpl.faceMood ? ` ${tmpl.faceMood}` : ""}${still85On(process.env) ? ` ${STILL_85}` : ""}${hasPhone(visual) ? ` ${PHONE_SENSE}` : ""}${cam ? ` ${cameraLine(cam, aspect)}` : ""} ${[...notes, ...(withPlace ? placeNotes : [])].join(" ")}${(withPlace ? refs : people).length ? ` ${castLock(dressedHere)}` : ""} ${ONE_PICTURE} ${NO_EXTRAS}${here.length ? ` ${NO_LENS}` : ""}${here.length > 1 ? ` ${NO_LINEUP}` : ""}${insideNote(visual) ? ` ${INSIDE_STAYS} ${DOORS_SHUT} ${TRUE_SIZE}` : ""}${tmpl.childSafe || tmpl.ownWorld ? ` ${DRESSED}` : ` ${TODAY_LOOK}`}${!tmpl.childSafe && shadowNote(visual) ? ` ${SHADOW_SHAPE}` : ""} ${STORY_SOUND} ${NOTHING_WRITTEN}`;
      // …and THE PICTURE IS LOOKED AT before it is kept: is each of the maker's cast in it (never asked
      // about clothes — a story dresses people for the part), and is it one picture. The cast is looked for
      // whenever the scene has any; panels only where the words described two moments (that is when a
      // picture model stacks two views). A look that cannot be made, or says nothing, keeps the picture.
      // (…except in a DETAIL, which shows no face by design — story-shots.ts → detail: one person's hand, a thing. Asked "is
      //  she in it?" against her portrait, the look can only say no: a hard fault, and the redraw it paid for told to draw
      //  her EXACTLY as in her reference image — a face in a picture planned to have none. The S14b review's measured day
      //  had three such calls, all on DETAILs of hands. The other looks are asked as ever.)
      const castPics = cam === "detail" ? [] : here.map((c) => abs(c.faceUrl)).filter((u): u is string => !!u);
      // (…each creature's signature, in the same order, judged by the cast check: story-picture.ts → signatureLine)
      // (…and what is on each PERSON's head in their own picture, said to the check — story-picture.ts → hatLine)
      const castHats = cam === "detail" ? [] : here.filter((c) => !!abs(c.faceUrl)).map((c) => ((c.kind || "person") === "person" ? { hat: headwearOf(c.look) || headwearOf(castEntry((o.treatment.cast || []).find((e) => sameCharacter(entryName(e), c.name)) || "").look), build: buildOf(c.look), worn: wardrobeOn && wornIn(c.name, i).from !== "portrait" ? withLegs(wornIn(c.name, i).worn) : "" } : ""));
      const castSigs = cam === "detail" ? [] : here.filter((c) => !!abs(c.faceUrl)).map((c) => { if (c.kind !== "monster") return ""; const st = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === stockIdOfFace(c.faceUrl)); return st ? castSignature(st.continuity) : ""; });
      // (…and whoever is in it only by a part that shows no face — "the skater's bare feet" — is not asked about: narrated-core.ts
      //  → partOnlyIn, 2026-11-26. They are drawn from their portrait as ever; their answer counts as seen.)
      const partOnly = here.map((c) => partOnlyIn(c.name, written));
      // (who is who, by their looks — so the look can tell the girl at the window from the ghost on the porch)
      const whoIsWho = here.map((c) => (c.look ? `${c.name}: ${c.look.slice(0, 120)}` : c.name));
      let placeMiss = false;
      let studioMiss = false;
      let markMiss = false;
      // (a WALKING figure near the camera who stares: counted — live 2026-12-14, run 4; a small far walker still is not)
      let walkStare: string[] = [];
      let agedWrong: Array<{ k: number; line: string }> = [];
      let objectMiss = false;
      let builtWrong: Array<{ k: number; line: string }> = [];
      let extraSaw = "";
      let objectFlags = 0;
      const lookAtAll = async (got: string): Promise<StoryCheck | null> => {
        placeMiss = false;
        studioMiss = false;
        markMiss = false;
        walkStare = [];
        agedWrong = [];
        objectMiss = false;
        builtWrong = [];
        extraSaw = "";
        const pic = abs(got);
        // (every picture is looked at now — at least for anybody its words do not put there: an empty room at
        //  night came back with a grown man at a screen in it, a house at dusk with a man walking up to it)
        if (!pic) return null;
        try {
          const { anthropicVision } = await import("./anthropic.server");
          const [castRaw, panelsRaw, extrasRaw, grimeRaw, placeRaw, marksRaw] = await Promise.all([
            castPics.length ? anthropicVision(storyCastPrompt(castPics.length, castSigs, castHats), [pic, ...castPics], { maxTokens: 500, model: "claude-sonnet-4-6" }) : Promise.resolve(""),
            // (…and of EVERY drawn picture, 2026-11-26: anime and manga styling invites panels whatever the words say —
            //  anime-styles.ts → ANIME_TAIL says "never a manga page, panels", and this looks; about a cent a go)
            (twoMoments || tmpl.drawn) ? anthropicVision(storyPanelsPrompt(), [pic], { maxTokens: 320, model: "claude-sonnet-4-6" }) : Promise.resolve(""),
            // (…its answer a line longer since it also says whether anybody is unclothed: story-picture.ts → UNCLOTHED_ASKED)
            anthropicVision(storyExtrasPrompt(visual, whoIsWho, objHere ? `${objHere.name}: ${objHere.look}` : ""), [pic], { maxTokens: 900, model: "claude-sonnet-4-6" }).catch(() => ""),
            // (…and a place drawn run-down that its words do not call one — a grown-up story's — or a smaller picture
            //  pasted into a corner of it — any story's: story-picture.ts)
            // (…and a NIGHT scene's sky, last in the same question — no extra call; its answer a line longer: NIGHT_ASKED)
            anthropicVision(storyGrimePrompt(visual, night), [pic], { maxTokens: night ? 420 : 360, model: "claude-sonnet-4-6" }).catch(() => ""),
            // (…and IS IT THE SHEET'S PLACE — only where the scene has a sheet: story-picture.ts → storyPlacePrompt, live 2026-12-14)
            place && placeUrl && cam !== "detail" && process.env.STORY_PLACE_CHECK !== "off" ? anthropicVision(storyPlacePrompt(`${place.name}: ${place.look}`), [pic, placeUrl], { maxTokens: 300, model: "claude-sonnet-4-6" }).catch(() => "") : Promise.resolve(""),
            // (…and a REAL logo or emblem anywhere in it — story-picture.ts → storyMarksPrompt, live 2026-12-14)
            process.env.STORY_MARKS_CHECK !== "off" ? anthropicVision(storyMarksPrompt(), [pic], { maxTokens: 200, model: "claude-sonnet-4-6" }).catch(() => "") : Promise.resolve(""),
          ]);
          const placeRead = parseStoryPlace(String(placeRaw || ""));
          placeMiss = placeRead?.same === false;
          studioMiss = placeRead?.model === true;
          markMiss = parseStoryMarks(String(marksRaw || "")) === true;
          objectMiss = !!objHere && parseStoryObject(String(extrasRaw || "")) === false;
          if (parseStoryExtras(String(extrasRaw || "")) === true) extraSaw = storyPeopleSeen(String(extrasRaw || ""));
          walkStare = cam === "walk" && parseStoryNear(String(marksRaw || "")) === true ? parseStoryLens(String(extrasRaw || "")) || [] : [];
          if (placeRead) placeReads[i] = placeRead;
          const seen = castPics.length ? parseStoryCast(String(castRaw || ""), castPics.length) : [];
          // (…and whoever is drawn TWICE — the little brother on the sofa and again on the porch: story-picture.ts)
          const twice = castPics.length ? parseStoryTwice(String(castRaw || ""), castPics.length) : null;
          const panels = (twoMoments || tmpl.drawn) ? parseStoryPanels(String(panelsRaw || "")) : false;
          const extra = parseStoryExtras(String(extrasRaw || ""));
          // (…and whoever looks OUT, drawn standing out there with what they look at: story-picture.ts)
          const outside = parseStoryOutside(String(extrasRaw || ""));
          // (…and whoever stares into the lens: story-picture.ts → parseStoryLens)
          const lens = parseStoryLens(String(extrasRaw || ""));
          // (…never for a DRAWN story, 2026-11-26: watercolour washes, analogue grain and ink hatching read as "stained,
          //  dusty" to a reader tuned on photographs, and it cannot be re-tuned without real anime stills — so its verdict
          //  is not counted; the inset and the night sky, the other halves of the same question, still are)
          const grimy = tmpl.childSafe || tmpl.drawn || wornHere ? null : parseStoryGrime(String(grimeRaw || ""));
          const inset = parseStoryInset(String(grimeRaw || ""));
          // (…and anybody UNCLOTHED — any story's, a children's too: story-picture.ts → parseStoryUnclothed)
          const bare = parseStoryUnclothed(String(extrasRaw || ""));
          // (…and a night scene's sky read as dusk or day — only a clear "dusk" or "day" is the fault: story-picture.ts → parseStoryNight)
          const dark = night ? parseStoryNight(String(grimeRaw || "")) : null;
          if (seen == null && panels == null && extra == null && outside == null && lens == null && grimy == null && inset == null && bare == null && dark == null) return null;
          castRead = castPics.length ? parseStoryCastRead(String(castRaw || ""), castPics.length) : [];
          if (castPics.length) {
            const lit = here.filter((h) => !!abs(h.faceUrl));
            const ages = parseStoryAges(String(castRaw || ""), castPics.length);
            lit.forEach((h, k) => { if ((h.kind || "person") !== "person" || ageAnchor.has(h.name)) return; const own = ageYears(ageOf(h.look)) ?? ages.own[k]; if (own != null) ageAnchor.set(h.name, own); });
            builtWrong = buildsOff(parseStoryBuilds(String(castRaw || ""), castPics.length), lit.map((h) => ((h.kind || "person") === "person" ? h.look : "")), lit.map((h) => h.name));
            agedWrong = agesOff(ages.here, lit.map((h) => ((h.kind || "person") === "person" ? ageAnchor.get(h.name) ?? null : null)), lit.map((h) => h.name), AGE_BAND);
            if (ages.here.some((a) => a != null)) castAges = lit.map((h, k) => (ages.here[k] != null ? `${h.name} ~${ages.here[k]}` : "")).filter(Boolean).join(", ");
          }
          return { seen: (seen || castPics.map(() => true)).map((v, n) => v || !!partOnly[n]), panels: panels === true, ...(twice ? { twice } : {}), ...(extra ? { extra: true } : {}), ...(outside ? { outside: true } : {}), ...(lens?.length && stareHere ? { lens } : {}), ...(grimy ? { grimy: true } : {}), ...(inset ? { inset: true } : {}), ...(dark === false ? { notNight: true } : {}), ...(bare?.unclothed ? { unclothed: true, unclothedWho: bare.who } : {}) };
        } catch (e) {
          console.error(`[narrated] scene ${i + 1}: the picture could not be looked at, keeping it: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
          return null;
        }
      };
      // (…and a place drawn other than its sheet, read in the same look — story-picture.ts → storyPlacePrompt, 2026-12-14)
      const lookAt = async (got: string): Promise<StoryCheck | null> => { const c = await lookAtAll(got); { const g = goesOut[i]; const lit = here.filter((h) => !!abs(h.faceUrl)); if (g && castRead.length) g.read = (castRead.map((r, n) => `${lit[n]?.name || n + 1}: here ${r.here || "?"}`).join("; ") + (castAges ? ` · ages ${castAges}` : "")).slice(0, 460); } const objNow = !!c && objectMiss && objectFlags++ === 0; if (objNow) goesOut[i]?.why.push("the key object drawn otherwise than described"); if (c?.extra && extraSaw) goesOut[i]?.why.push(`the extras look saw: ${extraSaw}`); if (c && builtWrong.length) goesOut[i]?.why.push(`build: ${builtWrong.map((x) => x.line).join("; ")}`); const offK = [...agedWrong, ...builtWrong]; return c && (objNow || placeMiss || markMiss || studioMiss || walkStare.length || offK.length) ? { ...c, ...(objNow ? { objectOff: true } : {}), ...(offK.length ? { seen: c.seen.map((v, k) => v && !offK.some((x) => x.k === k)) } : {}), ...(agedWrong.length ? { aged: agedWrong.map((x) => x.line) } : {}), ...(builtWrong.length ? { built: builtWrong.map((x) => x.line) } : {}), ...(placeMiss ? { placeOff: true } : {}), ...(markMiss ? { realMark: true } : {}), ...(studioMiss ? { studio: true } : {}), ...(walkStare.length && !c.lens?.length ? { lens: walkStare } : {}) } : c; };
      // up to three goes: a failed draw is tried again, so is a picture that came back letterboxed (kept
      // only if every go did, and then the cut crops into it), and so is one the look found wrong — told
      // what was wrong. The best of the goes is kept, so a picky look can never leave a scene bare.
      let img: string | null = null;
      let barred: string | null = null;
      let best: { img: string; faults: number; check: StoryCheck } | null = null;
      // (what the cast check said it saw on the last go — parseStoryCastRead — and which go is the best so far)
      let castRead: Array<{ own: string; here: string }> = [];
      let castAges = "";
      let bestGo = 0;
      let fix = "";
      // (…and what the next go is told FIRST: a go that came back with somebody unclothed — CLOTHED_FIRST, ahead of
      //  everything, as the acted master's redraw is told: story-picture.ts → storyFirst)
      let first = "";
      // A FRAMED PANEL (the design sheet's look, copied) is never kept: it is drawn again, told so — and
      // after two of them the scene is drawn without its place's sheet
      let framedGoes = 0;
      for (let a = 0; a < 3 && !img; a++) {
        const withPlace = placeNotes.length > 0 && framedGoes < 2;
        // (every go is on the good model now — story-picture.ts → STORY_LADDER; the last go of a scene whose cast
        //  came out wrong twice used to be the one moved up to it)
        const got = await drawScene(`${first}${promptOf(withPlace)}${fix}`, withPlace ? refs : people, aspect);
        await alive();
        placePassed[i] = withPlace;
        { const g = goesOut[i] || (goesOut[i] = { goes: 0, why: [] }); g.goes++; if (!got) g.why.push("no picture came back"); }
        if (got) drawnPictures++;
        // (a letterboxed picture and a framed panel are hard faults: drawn again up to the scene's three goes, counted in the
        //  story's purse — story-picture.ts → spendRedraw; after the last, the letterboxed one is kept, its bars cropped in the
        //  cut, as ever)
        if (got && (await letterboxed(got))) { barred = got; goesOut[i]?.why.push("letterboxed"); const more = a < 2 && spendRedraw(purse, "hard"); console.error(`[narrated] scene ${i + 1} came back letterboxed — ${more ? "drawing it again" : "keeping it, its bars cropped in the cut"}`); if (more) continue; break; }
        if (got && withPlace && (await framedPanel(got))) { framedGoes++; fix = FRAMED_FIX; goesOut[i]?.why.push("a framed panel"); const more = a < 2 && spendRedraw(purse, "hard"); console.error(`[narrated] scene ${i + 1} came back as a framed panel on a plain ground (${place?.name}) — ${more ? `drawing it again${framedGoes >= 2 ? " without the place's sheet" : ""}` : "not kept"}`); if (more) continue; break; }
        if (!got) { if (a >= 1) break; continue; } // two plain failures: stop asking this way
        // AN EMPTY BAND OR A DOUBLED STRIP (2026-11-26, "What His Hands Remember": the bakery drawn as a landscape across the
        // middle of the tall frame, a strip of it repeated above and an empty cream band below — kept by every look) is
        // MEASURED from the picture itself, free (full-frame.ts): a fault like a split picture, its edge named to the next go
        // (storyFix → bandFix). Drawn from a place's sheet it is the sheet's look copied — like a framed panel, it counts
        // toward drawing the scene without the sheet (four of five test draws of the bakery copied the sheet's model).
        const band = await bandOf(got);
        if (band && withPlace) framedGoes++;
        const looked = await lookAt(got);
        const seenAs: StoryCheck | null = band ? { ...(looked || { seen: castPics.map(() => true), panels: false }), band } : looked;
        const faults = seenAs ? storyFaults(seenAs) : 0;
        if (!faults) { img = got; break; }
        if (!best || faults < best.faults) best = { img: got, faults, check: seenAs! };
        if (best.img === got) bestGo = a + 1;
        fix = storyFix(seenAs!, here.map((c) => c.name), here.map((c) => c.kind || "person"));
        first = storyFirst(seenAs);
        // (a REAL logo: the outfit is said plain from now on in this scene's notes — story-picture.ts → plainWorn)
        if (seenAs!.realMark && wardrobeOn) here.forEach((c) => { const w = wornIn(c.name, i).worn; if (!w || w.includes("completely plain fabric")) return; const plain = plainWorn(w); for (let k = 0; k < notes.length; k++) if (notes[k].includes(w)) notes[k] = notes[k].split(w).join(plain); });
        // (a stare the shot does not ask for: the next go is told FIRST where those eyes go — story-picture.ts → eyelineLine)
        if ((stareHere || cam === "walk") && seenAs!.lens?.length) first = `${seenAs!.lens.map((n) => eyelineLine(n, eachOther(cam, written, here.map((c) => c.name), n) || eyeTarget((written.split(/[;:.]/).find((c) => c.includes(n)) || written)))).join(" ")} ${first}`;
        // IS IT DRAWN AGAIN? A band a crop puts right, and nothing else wrong, is covered at once (story-picture.ts → coverNow:
        // below, after the goes — review of S14). A hard fault is drawn again whatever the purse holds; a stare or a run-down
        // room only while the story's purse lasts (story-picture.ts → faultTier, spendRedraw); past it, the best try is kept
        // and its fault written down.
        const cover = coverNow(seenAs);
        const tier = faultTier(seenAs);
        const again = !cover && a < 2 && spendRedraw(purse, tier);
        const then = again ? "drawing it again" : cover ? "a band a crop puts right, and nothing else — covered, not drawn again" : a < 2 ? `the story's redraws${tier === "stare" ? " for a stare" : ""} are spent (${purse.spent} of ${purse.cap} in all, ${purse.spentStares} of ${purse.stares} on stares) — keeping its best try` : "keeping its best try";
        const whyNow = [seenAs!.unclothed ? `somebody unclothed (${seenAs!.unclothedWho || "somewhere in it"})` : "", seenAs!.panels ? "split into panels" : "", seenAs!.seen.includes(false) ? `cast not in it (${here.map((c, n) => (seenAs!.seen[n] ? "" : `${c.name}${castRead[n] ? ` — their picture: ${castRead[n].own}; here: ${castRead[n].here}` : ""}`)).filter(Boolean).join("; ")})` : "", (seenAs!.twice || []).some(Boolean) ? "somebody drawn twice" : "", seenAs!.extra ? "somebody the words do not put there" : "", seenAs!.outside ? "whoever looks out stood outside" : "", seenAs!.lens?.length ? `${seenAs!.lens.join(" and ")} stared into the lens` : "", seenAs!.grimy ? "the place came out run-down" : "", seenAs!.inset ? "a smaller picture pasted into it" : "", seenAs!.notNight ? "a night scene drawn as dusk or day" : "", seenAs!.realMark ? "a real logo or emblem on something" : "", seenAs!.studio ? "the place drawn as a model or on a studio floor" : "", seenAs!.placeOff ? `another place than its sheet${placeReads[i] ? ` (sheet: ${placeReads[i]!.sheet}; here: ${placeReads[i]!.here})` : ""}` : "", seenAs!.band ? `an empty band or a doubled strip (${[...seenAs!.band.sides, ...seenAs!.band.doubled.map((s) => `doubled ${s}`)].join(", ")})` : ""].filter(Boolean).join(", ");
        goesOut[i]?.why.push(whyNow.slice(0, 320));
        if (goesOut[i]) goesOut[i]!.then = then.slice(0, 200);
        console.log(`[narrated] scene ${i + 1} try ${a + 1}: ${whyNow} — ${then}`);
        if (!again) break;
      }
      // ONE MORE GO FOR A LIKENESS (story-wardrobe.ts → likenessFirst): every go faulted, and the best of them still misses one of
      // the MAKER'S people — their face, hair, beard or cap. One go more, the scene's own words as they were with who they are said
      // first; kept only if it weighs less (storyFaults). At most one, on the record; STORY_LIKENESS_GO=off: as before.
      const missedHere = !img && best && process.env.STORY_LIKENESS_GO !== "off" ? here.map((c, n) => ({ c, n })).filter(({ c, n }) => n < chosen.length && (c.kind || "person") === "person" && best!.check.seen[n] === false) : [];
      if (missedHere.length && best) {
        const withPlace = placeNotes.length > 0 && framedGoes < 2;
        spendRedraw(purse, "hard");
        const got = await drawScene(`${likenessFirst(missedHere.map(({ c, n }) => ({ name: c.name, ref: n + 1 })))}${promptOf(withPlace)}`, withPlace ? refs : people, aspect);
        await alive();
        const g = goesOut[i] || (goesOut[i] = { goes: 0, why: [] });
        g.goes++;
        if (got) drawnPictures++;
        const seenAs = got && !(await letterboxed(got)) ? await lookAt(got) : null;
        const faults = seenAs ? storyFaults(seenAs) : Infinity;
        g.why.push(`one more go for ${missedHere.map(({ c }) => c.name).join(", ")}'s likeness — ${!got ? "no picture came back" : faults === 0 ? "kept, nothing wrong" : faults < best.faults ? "kept, it weighs less" : "not kept"}`);
        if (got && seenAs && faults === 0) img = got;
        else if (got && seenAs && faults < best.faults) { best = { img: got, faults, check: seenAs }; bestGo = g.goes; }
      }
      // THE BEST OF THE GOES STILL HAS SOMEBODY UNCLOTHED (every go had: one without it would have weighed less —
      // story-picture.ts → UNCLOTHED_FAULT): that picture is dressed by ONE edit on the story's best model and looked at
      // again (clothed.server.ts → keepClothed). Dressed, it is kept with whatever else its look found; still bare, the
      // picture is kept as it was and its scene is flagged — "Needs clothes" — for the maker to draw again.
      if (!img && best?.check.unclothed) {
        const was = best;
        const dressed = await keepClothed({ url: was.img, ref: (u) => abs(u) || u, seen: { unclothed: true, who: was.check.unclothedWho || "" }, edit: (u, bare) => clothedEditOn(u, bare, aspect), still: "drop", log: (l) => console.log(`[narrated] scene ${i + 1}: ${l}`) });
        if (dressed) {
          const { unclothed: _bare, unclothedWho: _where, ...rest } = was.check;
          best = { img: dressed, faults: storyFaults(rest), check: rest };
          if (!best.faults) img = dressed;
        }
        await alive();
      }
      // A REAL LOGO ON EVERY GO (live 2026-12-14, the Mystery's postal eagle on three goes): the best picture is edited ONCE to take
      // the emblems off (story-picture.ts → storyMarksEdit, the clothing edit's way, on the story's model — about the price of a
      // draw) and looked at again. Clean, it is kept; still marked, the picture is kept as it was and its scene flagged.
      // STORY_MARKS_EDIT=off: no edit, kept and flagged.
      if (!img && best?.check.realMark && process.env.STORY_MARKS_EDIT === "off" && goesOut[i]) goesOut[i]!.edited = "off — kept and flagged";
      if (!img && best?.check.realMark && process.env.STORY_MARKS_EDIT !== "off") {
        const was = best;
        try {
          const { persistRemote, repRun } = await import("./image-generation.server");
          const { anthropicVision } = await import("./anthropic.server");
          const edited = await persistRemote(await repRun(STORY_MODEL, storyPictureInput(STORY_MODEL, { prompt: storyMarksEdit, refs: [abs(was.img) || was.img], aspect }), 150_000), "jpg");
          drawnPictures++;
          const still = edited ? parseStoryMarks(String(await anthropicVision(storyMarksPrompt(), [abs(edited) || edited], { maxTokens: 200, model: "claude-sonnet-4-6" }).catch(() => ""))) : null;
          goesOut[i]?.why.push(still === false ? "a real logo — taken off by one edit" : "a real logo — one edit could not take it off: kept and flagged");
          if (goesOut[i]) goesOut[i]!.edited = !edited ? "no picture came back" : still === false ? "kept" : "still marked";
          console.log(`[narrated] scene ${i + 1}: every go had a real logo — one edit: ${goesOut[i]?.edited || (still === false ? "kept" : "still marked")}`);
          if (edited && still === false) { const { realMark: _mark, ...rest } = was.check; best = { img: edited, faults: storyFaults(rest), check: rest }; if (!best.faults) img = edited; }
        } catch (e) {
          if (goesOut[i]) { goesOut[i]!.edited = "failed"; goesOut[i]!.why.push(`a real logo — the edit failed: ${e instanceof Error ? e.message.slice(0, 80) : e}`); }
          console.error(`[narrated] scene ${i + 1}: the logo could not be edited off — kept and flagged: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
        }
        await alive();
      }
      // A PICTURE STILL BANDED AFTER ITS GOES IS NEVER SHOWN WITH ITS BAND (full-frame.ts → the rule): it is cut to its own
      // content and that content's middle is scaled to cover the frame. Cutting off a sliver leaves it right, and its fault
      // goes; a narrow middle of a wide picture (under COVER_MOST of it kept), or views on a plain ground, is still flagged
      // for the maker to draw again — but no film ever pushes in on an empty cream band.
      // (measured again first: the picture kept may be the one an edit dressed — its band need not be where it was)
      if (!img && best?.check.band) {
        const was = best;
        const { band: _band, ...rest } = was.check;
        const cut = await bandOf(was.img);
        const covered = cut ? await coverBand(was.img, cut) : null;
        if (!cut) { best = { img: was.img, faults: storyFaults(rest), check: rest }; if (!best.faults) img = was.img; }
        else if (covered) {
          // (…and the cover read again: a side the read missed is still in it, and then it is not called right —
          //  review of S14, a black bar over a dark road that the first read did not see)
          const left = await bandOf(covered);
          const right = bandCuttable(cut) && !left;
          const check = right ? rest : { ...rest, band: left || cut };
          best = { img: covered, faults: storyFaults(check), check };
          if (!best.faults) img = covered;
          console.log(`[narrated] scene ${i + 1}: kept with an empty band or a doubled strip — cut to its content and covered (${Math.round(cut.keeps * 100)}% of it kept)${right ? "" : ", still flagged"}`);
        } else console.error(`[narrated] scene ${i + 1}: kept with an empty band or a doubled strip — the cover could not be made, kept as it was (flagged)`);
      }
      // (…and on the record: which go was kept with a fault, and its weight — the fewest, weighed: storyFaults)
      if (!img && best && goesOut[i]) { goesOut[i]!.kept = bestGo; goesOut[i]!.fault = best.faults; }
      if (!img && best) { img = best.img; faultsOut[i] = best.faults; checksOut[i] = { ...best.check, who: here.map((c) => c.name) }; }
      // (…a letterboxed picture kept because every go was letterboxed was never looked at — review of S8, 2026-11-25:
      //  it is looked at for anybody unclothed now, dressed by one edit if it must be, else kept as it is)
      if (!img && barred) img = await keepClothed({ url: barred, ref: (u) => abs(u) || u, edit: (u, bare) => clothedEditOn(u, bare, aspect), log: (l) => console.log(`[narrated] scene ${i + 1} (letterboxed, kept): ${l}`) });
      // the lenient path last: its safety and outage fallbacks still get a picture (without the cast's own looks)
      // (…its words dressed too, and the picture looked at: dressed by one edit, else kept as it is — clothed.server.ts)
      // (…and a night scene's night said FIRST: this prompt is cut at 500 characters, and the night must not be what is cut)
      if (!img) {
        try {
          // (…and a DRAWN story's cut is longer by its lead, 2026-11-26 — review of S15a: the lead, said first, took 171–186 of
          //  the 500 characters, and on a night scene the lead and NIGHT_LINE left 130–145 of the scene's own words)
          const lenient = await renderCreativeSeed(`${safe}${night ? `${NIGHT_LINE} ` : ""}${dressedInWater((scene.visual || "").slice(0, 300))}. ${tmpl.sceneHint}`, aspect, 500 + (tmpl.drawn ? drawnLead(tmpl.key).length : 0));
          img = lenient ? await keepClothed({ url: lenient, ref: (u) => abs(u) || u, edit: (u, bare) => clothedEditOn(u, bare, aspect), log: (l) => console.log(`[narrated] scene ${i + 1} (the lenient path): ${l}`) }) : null;
          // (…and never shown with a band either: cut to its content and covered — full-frame.ts)
          // (…flagged like the others when cutting it off does not leave a right picture — review of S14: the lenient
          //  picture's scene was marked right whatever its cover kept)
          const lb = img ? await bandOf(img) : null;
          if (img && lb) {
            img = (await coverBand(img, lb)) || img;
            if (!bandCuttable(lb)) { faultsOut[i] = bandFault(lb); checksOut[i] = { seen: [], panels: false, band: lb, who: [] }; }
          }
        } catch { img = null; }
      }
      out[i] = img;
      if (img && faultsOut[i] == null) faultsOut[i] = 0;
      await alive();
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, todo.length) }, () => worker()));
  // (what this drawing of the story spent, in one line — the rate the still tier's price rests on, read off the log)
  if (todo.length) console.log(`[narrated] the pictures: ${todo.length} scene${todo.length === 1 ? "" : "s"}, ${drawnPictures} drawn (${(drawnPictures / todo.length).toFixed(2)} a scene), ${purse.spent} of ${purse.cap} redraws spent (${purse.spentStares} of ${purse.stares} on stares)`);
  // (the cast is billed in the story's own order — a character drawn again does not move to the end of the row)
  const billed = (c: StoryCastRef): number => { const k = others.findIndex((e) => sameCharacter(c.name, castEntry(e).name)); return k < 0 ? others.length : k; };
  cards.sort((a, b) => billed(a) - billed(b));
  return { sceneImgs: out.map((u) => abs(u)), castRef: carried.sheet || castToken(cards, placeCards) || null, castCards: cards, placeCards, sceneFaults: faultsOut, sceneChecks: checksOut, draws: { scenes: todo.length, pictures: drawnPictures, cap: purse.cap, spent: purse.spent }, placePassed, sceneGoes: goesOut };
}

/** DRAW ONE CHARACTER AGAIN. The maker does not like how Walter came out: his portrait is dropped, a new one
 *  is drawn, and every scene that names him is drawn again from it — nobody else changes, and no other
 *  scene is touched. Null when there is nothing to do: the story has no such character of its own, no
 *  scene names them, or it is an older storyboard that still draws from one sheet. */
export async function recastStoryCharacter(o: {
  template?: string; treatment: FilmTreatment; cast?: StoryCast; aspect?: string; castRef?: string | null; name: string;
  /** the maker's idea — a night story's scenes are drawn again at night (narratedSceneSeeds → idea) */
  idea?: string | null;
}): Promise<(Awaited<ReturnType<typeof narratedSceneSeeds>> & { scenes: number[] }) | null> {
  const carried = readCastToken(o.castRef);
  if (carried.sheet) return null;
  const entry = (o.treatment.cast || []).find((e) => !!e && sameCharacter(castEntry(e).name, o.name));
  if (!entry) return null;
  const scenes = o.treatment.scenes.map((s, i) => (presentIn(entryName(entry), s?.visual || "") ? i : -1)).filter((i) => i >= 0);
  if (!scenes.length) return null;
  const kept = carried.refs.filter((r) => !sameCharacter(r.name, o.name));
  const r = await narratedSceneSeeds({ template: o.template, treatment: o.treatment, cast: o.cast, aspect: o.aspect, only: scenes, castRef: castToken(kept, carried.places) || null, idea: o.idea });
  return { ...r, scenes };
}

/** THE PICTURES MOVE, A RUN AT A TIME (2026-11-25, stories up to five minutes). story-motion.server.ts brings at most
 *  MOTION_MAX_SCENES scenes of a story to life — the most a story had: twelve — "so a story never moves for ten scenes
 *  and stands still for its last two". A story of thirty-two would have moved for twelve and stood still for twenty.
 *  So a long one is handed over in runs of that many, one after another, and what comes back is put together in the
 *  story's own order (a scene's number in a fault or a look is its number in the story). A story of twelve scenes or
 *  fewer is one run, exactly as before; and the runs share the checkpoint of the clips still being waited for, which
 *  is kept by picture, so a story picked up again neither waits for nor pays for a clip twice. */
/** THE SECONDS OF A STORY THAT MOVE: what its scenes that got a clip are told for (the last one with the story's tail).
 *  A story whose third scene stayed a picture is charged the engine's rate for the first two only (film-engine-costs.ts
 *  → engineRefundOwed, `moved`). */
export function movedSecondsOf(clips: ReadonlyArray<string | null>, windows: ReadonlyArray<{ t0: number; t1: number }>): number {
  const sum = windows.reduce((a, w, i) => a + (clips[i] ? w.t1 + (i === windows.length - 1 ? TAIL_S : 0) - w.t0 : 0), 0);
  return Math.round(sum * 10) / 10;
}

async function animateInRuns(o: Parameters<typeof animateScenes>[0]): Promise<MotionResult> {
  const N = o.seeds.length;
  if (N <= MOTION_MAX_SCENES) return animateScenes(o);
  const out: MotionResult = { clips: new Array(N).fill(null), made: 0, reused: 0, seconds: 0, faults: [], looks: [], outcomes: [] };
  for (let from = 0; from < N; from += MOTION_MAX_SCENES) {
    const to = Math.min(N, from + MOTION_MAX_SCENES);
    const run = await animateScenes({ ...o, seeds: o.seeds.slice(from, to), visuals: o.visuals.slice(from, to), cams: o.cams?.slice(from, to), told: o.told.slice(from, to), still: o.still?.slice(from, to) });
    run.clips.forEach((c, k) => { out.clips[from + k] = c; });
    out.made += run.made; out.reused += run.reused; out.seconds += run.seconds;
    out.faults.push(...run.faults.map((f) => ({ ...f, scene: f.scene + from })));
    out.looks.push(...run.looks.map((l) => ({ ...l, scene: l.scene + from })));
    out.outcomes.push(...run.outcomes.map((x) => ({ ...x, scene: x.scene + from })));
  }
  console.log(`[narrated] ${N} scenes brought to life in runs of ${MOTION_MAX_SCENES}: ${out.clips.filter(Boolean).length} move`);
  return out;
}

/** The readings of a long story, read ONE AFTER ANOTHER (each by `read`), in order. */
async function readingsInTurn(readings: string[], read: (text: string, stage: string) => Promise<{ buf: Buffer }>): Promise<Buffer[]> {
  const out: Buffer[] = [];
  for (let k = 0; k < readings.length; k++) out.push((await read(readings[k], `narration-${k + 1}-of-${readings.length}`)).buf);
  console.log(`[narrated] the story was read in ${readings.length} parts (${readings.map((r) => r.length).join(", ")} characters)`);
  return out;
}

/** The readings joined into one narration: each in its turn, a quarter-second breath between them (the pause the
 *  speech model leaves at a sentence's end is kept as it is). */
async function joinReadings(takes: Buffer[]): Promise<Buffer> {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nvo-"));
  try {
    const files = takes.map((b, k) => { const f = path.join(tmp, `take-${k}.mp3`); fs.writeFileSync(f, b); return f; });
    const out = path.join(tmp, "joined.mp3");
    const graph = `${files.map((_, k) => `[${k}:a]aresample=44100,aformat=channel_layouts=mono${k < files.length - 1 ? ",apad=pad_dur=0.25" : ""}[p${k}]`).join(";")};${files.map((_, k) => `[p${k}]`).join("")}concat=n=${files.length}:v=0:a=1[j]`;
    const r = await runFfmpeg(["-y", ...files.flatMap((f) => ["-i", f]), "-filter_complex", graph, "-map", "[j]", "-ar", "44100", "-b:a", "160k", out]);
    if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 8_000) throw new Error(`[narrated] the readings could not be joined: ${r.stderr.slice(-200)}`);
    return fs.readFileSync(out);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** The narrator reads the whole story. Returns the mp3 on the renders disk and a URL a provider can
 *  fetch it from (the aligner needs one). A character voice is PERFORMED (character-voice.server.ts); a
 *  stock or cloned voice is read by the speech model. */
export async function narrate(text: string, voice: string, lang: string | null | undefined): Promise<{ path: string; url: string }> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  if (isCharacterVoice(voice)) {
    const { speakCharacter } = await import("./character-voice.server");
    const made = await speakCharacter(voice, text, { lang: normalizeContentLang(lang), stage: "narration" });
    return { path: made.path, url: `${base}${made.url}` };
  }
  // HINDI AND URDU are read by a native voice of the narrator's own kind (story-voice.ts) — Urdu by
  // ElevenLabs, and should that fail, by the Hindi voice on the speech model below
  const { storyReader } = await import("./story-voice");
  const reader = storyReader(voice, lang);
  if (reader.engine === "eleven") {
    try {
      const { speakStock } = await import("./character-voice.server");
      const made = await speakStock(reader.voice, text, { lang: normalizeContentLang(lang), stage: "narration" });
      return { path: made.path, url: `${base}${made.url}` };
    } catch (e) { console.error(`[narrated] ${reader.voice} could not read the story — ${reader.backup} reads it: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  }
  const reads = reader.engine === "eleven" ? reader.backup || voice : reader.voice;
  /** one reading by the speech model, as it came back */
  const readOnce = async (text: string, stage: string): Promise<{ buf: Buffer; url: string }> => {
    let url = "";
    try { url = await repPoll(await repCreate("minimax/speech-02-hd", { text, voice_id: reads, ...voiceLangOpts(lang) }), 4 * 60_000, stage); }
    catch { url = await repPoll(await repCreate("minimax/speech-02-turbo", { text, voice_id: reads, ...voiceLangOpts(lang) }), 4 * 60_000, stage); }
    const buf = await downloadBuffer(url);
    if (buf.length < 8_000) throw new Error("[narrated] the narration came back empty");
    return { buf, url };
  };
  // A STORY LONGER THAN THE SPEECH MODEL READS AT ONCE (story-join.ts → readingParts: 10,000 characters, and five
  // minutes of story can come near it) is read in parts, each ending where a sentence does, one after another in
  // the same voice, and joined with a breath between — the way a character's passages are (character-voice.server.ts).
  // A story that fits is read in one go, exactly as it always was.
  const readings = readingParts(text);
  const { buf, url } = readings.length > 1 ? { buf: await joinReadings(await readingsInTurn(readings, readOnce)), url: "" } : await readOnce(text, "narration");
  fs.mkdirSync(RENDERS(), { recursive: true });
  const name = `nvo-${Date.now()}-${rid()}.mp3`;
  const file = path.join(RENDERS(), name);
  fs.writeFileSync(file, buf);
  try { await mirrorRender(name, buf); } catch { /* the disk copy is what is used */ }
  return { path: file, url: base ? `${base}/renders/${name}` : url };
}

/** Put it together: each still for its window with a slow move, captions, the voice over a ducked
 *  music bed. Degrades rather than fails — drop the captions, then the moves and the music — so a
 *  drawing hiccup never costs a finished story. */
/** A picture as it goes into the cut: one that was kept with black bars baked in has them cropped off
 *  (to a file beside it), anything else is the picture itself. */
export async function withoutBars(s: string): Promise<string> {
  const n = seedName(s);
  let crop: string[] = [];
  try { const box = barBox((await runFfmpeg(["-loop", "1", "-i", s, "-vf", "cropdetect=limit=10:round=2:reset=0", "-frames:v", "5", "-f", "null", "-"])).stderr); if (box) crop = ["-vf", `crop=${box.w}:${box.h}:${box.x}:${box.y}`]; } catch { /* as it is */ }
  // (…and a thin WHITE frame: narrated-core.ts → whiteFrame)
  if (!crop.length) try { const box = whiteFrame((await runFfmpeg(["-loop", "1", "-i", s, "-vf", "negate,cropdetect=limit=24:round=2:reset=0", "-frames:v", "5", "-f", "null", "-"])).stderr); if (box) { crop = ["-vf", `crop=${box.w}:${box.h}:${box.x}:${box.y}`]; console.log(`[narrated] a white frame is cut off a picture (${box.w}x${box.h} at ${box.x},${box.y})`); } } catch { /* as it is */ }
  const c = await runFfmpeg(["-y", "-i", s, ...crop, "-frames:v", "1", n]);
  return c.status === 0 && fs.existsSync(n) ? n : s;
}

export async function assembleNarrated(o: {
  stills: string[]; windows: Window[]; voPath: string; musicPath: string | null; cards: Card[]; style: CaptionStyle;
  fontFile: string; W: number; H: number; outPath: string; jobId?: string;
  /** THE PICTURES MOVE (story-motion.ts): a scene's clip, where it has one — it plays in place of the
   *  still. Index-aligned with `stills`; a scene without one keeps its still and its slow push-in. */
  clips?: (string | null)[];
  /** THE CAMERA OF A STILL STORY (story-motion.ts → StillCamera): how each still picture moves, index-aligned with
   *  `stills` — given only for a story told over its stills; none, or a scene with none, moves as it always did
   *  (Gentle: narrated-core.ts → cameraMove). */
  cameras?: (StillCamera | null)[];
}): Promise<void> {
  const beat = async () => { if (o.jobId) await checkpointJob(o.jobId, { ckBeat: Date.now() }); };
  const N = o.stills.length;
  const FPS = 30;
  const total = o.windows[N - 1].t1 + TAIL_S;
  // (a caption stays inside its own scene's frames: narrated-core.ts → cardsInsideCuts — the cut is on a whole frame)
  o = { ...o, cards: cardsInsideCuts(o.cards, o.windows, FPS) };
  // every picture for its window (the last holds through the tail), in whole frames that add up exactly
  const frames = o.windows.map((w, i) => Math.round((i === N - 1 ? total : w.t1) * FPS) - Math.round(w.t0 * FPS));
  const norm: string[] = [];
  // a picture that was kept with black bars baked in has them cropped off here, not shown
  for (const s of o.stills) norm.push(await withoutBars(s));
  await beat();
  // the scenes that MOVE: a clip that is there and plays, and how it fills its window (story-motion.ts)
  const moves = norm.map((_, i) => {
    const c = o.clips?.[i];
    if (!c || !fs.existsSync(c)) return null;
    let have = 0;
    try { have = ffprobeDuration(c); } catch { have = 0; }
    return have > 1 ? { file: c, fit: fitMotion(have, frames[i] / FPS) } : null;
  });
  const anyMoves = moves.some(Boolean);
  const hasMusic = !!o.musicPath && fs.existsSync(o.musicPath);
  // A LONG STORY IS CUT IN PARTS (story-join.ts): more scenes than one cut has ever had here are never opened by one
  // ffmpeg. A story of twelve scenes or fewer is cut below, exactly as it always was.
  if (N > STORY_ONE_CUT) return cutInParts({ ...o, norm, frames, moves, total, hasMusic, beat });
  // (each still's move, by its camera — narrated-core.ts → THE CAMERA OF A STILL STORY)
  const stillMoveOf = (i: number) => cameraMove(o.cameras?.[i], i);
  // the look that was asked for (Highlight is a file for the subtitle renderer), and the same cards as
  // plain drawn text behind it: a renderer that fails must not cost the story its words (caption-burn)
  const cap = captionGraph(o.cards, o.style, o.fontFile, o.W, o.H);
  const captions = cap.plain;

  const build = (useCaptions: boolean, moving: boolean, useMusic: boolean, styled = false, useClips = true): string[] => {
    const a: string[] = ["-y"];
    const clipOf = (i: number) => (useClips && moving ? moves[i] : null);
    // (one decoding thread a scene, as a long story's parts have — story-join.ts → storyPartArgs: measured 2026-11-25)
    norm.forEach((s, i) => {
      const m = clipOf(i);
      if (m) a.push("-threads", "1", "-i", m.file);
      else if (moving) a.push("-threads", "1", "-i", s);
      else a.push("-threads", "1", "-loop", "1", "-t", (frames[i] / FPS).toFixed(3), "-i", s);
    });
    a.push("-i", o.voPath);
    const musicOn = useMusic && hasMusic;
    if (musicOn) a.push("-stream_loop", "-1", "-i", o.musicPath!);
    const f: string[] = [];
    norm.forEach((_, i) => {
      const m = clipOf(i);
      f.push(m
        ? `[${i}:v]${motionChain(m.fit, frames[i], o.W, o.H)}[c${i}]`
        : moving
        ? `[${i}:v]${stillHeld(frames[i], o.W, o.H)}[c${i}]`
        : `[${i}:v]scale=${o.W}:${o.H}:force_original_aspect_ratio=increase,crop=${o.W}:${o.H},setsar=1,fps=${FPS},format=yuv420p[c${i}]`);
    });
    f.push(`${norm.map((_, i) => `[c${i}]`).join("")}concat=n=${N}:v=1:a=0[vcat]`);
    let v = "[vcat]";
    // THE STILLS' SLOW MOVES (narrated-core.ts → A STILL PICTURE'S SLOW MOVE): each held picture moved by its own move
    // over its own frames, in ONE pass over the joined picture — before the words, which stay where they are
    // (a still standing in for a clip — a story that has moving clips, a scene without one — pushes farther: STAND_IN_PUSH)
    const standIn = useClips && moves.some(Boolean);
    const still = moving ? stillMoves(norm.map((_, i) => ({ move: clipOf(i) ? null : stillMoveOf(i), frames: frames[i], ...(standIn ? { push: STAND_IN_PUSH } : {}) }))) : "";
    if (still) { f.push(`[vcat]${still}[vmv]`); v = "[vmv]"; }
    if (useCaptions && captions.length) { f.push(`${v}${(styled && cap.styled ? cap.styled : captions).join(",")}[vf]`); v = "[vf]"; }
    f.push(`[${N}:a]aresample=44100,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100,apad=pad_dur=${TAIL_S}[vo]`);
    let aMap = "[vo]";
    if (musicOn) {
      f.push(`[${N + 1}:a]aresample=44100,volume=0.18,afade=t=out:st=${Math.max(0, total - 1.6).toFixed(2)}:d=1.6[bg]`);
      f.push(`[vo][bg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]`);
      aMap = "[aout]";
    }
    a.push("-filter_complex", f.join(";"), "-map", v, "-map", aMap, "-t", total.toFixed(2),
      "-threads", "2", "-filter_complex_threads", "2",
      // (THE FINISH: the owner, 2026-11-25, of the night-time horror stories: "quality looks rough". Encoded
      //  "veryfast" at CRF 21 they came out at 1.3 Mbps for 720p — and dark, grainy night pictures are what an
      //  encoder starves first: the shadows went to blocks. A finer encode costs a few more seconds of the
      //  server's time and nothing else.)
      "-c:v", "libx264", "-preset", "fast", "-tune", "film", "-crf", "18", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", o.outPath);
    return a;
  };
  const produced = (): boolean => { try { return fs.existsSync(o.outPath) && ffprobeDuration(o.outPath) > 1; } catch { return false; } };
  const rungs: Array<[boolean, boolean, boolean]> = [[true, true, true]];
  if (captions.length) rungs.push([false, true, true]);
  rungs.push([false, false, false]);
  let lastErr = "";
  try {
    // the styled look first, when there is one — and if THAT cannot be drawn, the same cards plain
    if (cap.styled) {
      const run = await runFfmpeg(build(true, true, true, true));
      if (run.status === 0 && produced()) return;
      console.error(`[narrated] the highlight captions could not be drawn — drawn as Bold instead: ${(run.stderr || "").slice(-200)}`);
      await beat();
    }
    // A CLIP MUST NEVER COST THE STORY: with the moving scenes first, and — should that cut fail — the
    // same story from its still pictures, exactly as it was made before the pictures moved.
    if (anyMoves) {
      const run = await runFfmpeg(build(true, true, true));
      if (run.status === 0 && produced()) return;
      console.error(`[narrated] the cut with moving scenes failed — cut from the still pictures instead: ${(run.stderr || "").slice(-240)}`);
      await beat();
    }
    for (const [withCaps, kb, mus] of rungs) {
      const run = await runFfmpeg(build(withCaps, kb, mus, false, false));
      if (run.status === 0 && produced()) {
        if (!withCaps && captions.length) console.error("[narrated] the captions could not be drawn — the story shipped without them");
        return;
      }
      lastErr = (run.stderr || "").slice(-240);
      await beat();
    }
  } finally { cap.cleanup(); }
  throw new Error(`[narrated] ffmpeg failed after ${rungs.length} rungs: ${lastErr}`);
}

/** THE SAME CUT, FOR A STORY TOO LONG FOR ONE ffmpeg (story-join.ts → A LONG TOLD STORY IS CUT IN PARTS).
 *  1) THE SOUND, once, for the whole story: the voice levelled and given its tail, the music ducked under it — the
 *     single cut's own mix (and without the music, should that fail).
 *  2) THE PICTURE, a few scenes at a time, each scene by the chain the single cut gives it and each part's words
 *     drawn on the story's own clock — down the single cut's own ladder: the styled words over the moving scenes,
 *     the plain words over them, the plain words over the still pictures and their slow push-in, no words, the
 *     plain still pictures. Every part is MEASURED: its picture exactly the frames its scenes add up to.
 *  3) The parts end to end, their picture copied as it is, with the sound — and the story MEASURED once more.
 *  A rung any part of which cannot be made is climbed down whole: a story never changes its look halfway. The
 *  parts' files are gone when it returns; it throws when no rung makes the story, as the single cut does. */
async function cutInParts(o: {
  voPath: string; musicPath: string | null; cards: Card[]; style: CaptionStyle; fontFile: string; W: number; H: number; outPath: string;
  norm: string[]; frames: number[]; moves: Array<{ file: string; fit: { speed: number; hold: number } } | null>; total: number; hasMusic: boolean; beat: () => Promise<void>;
  cameras?: (StillCamera | null)[];
}): Promise<void> {
  const FPS = 30;
  const parts = storyParts(o.frames);
  const files = parts.map((_, p) => `${o.outPath}.part${p + 1}.mp4`);
  const sound = `${o.outPath}.sound.wav`;
  const list = `${o.outPath}.parts.txt`;
  // what words the story has, and whether it has the styled look — asked of all its cards, as the single cut asks
  const whole = captionGraph(o.cards, o.style, o.fontFile, o.W, o.H);
  const hasStyled = !!whole.styled;
  const hasWords = whole.plain.length > 0;
  whole.cleanup();
  type Rung = { words: "styled" | "plain" | "none"; clips: boolean; moving: boolean; how: string };
  const rungs: Rung[] = [
    ...(hasStyled ? [{ words: "styled", clips: true, moving: true, how: "with its styled words" } as Rung] : []),
    ...(o.moves.some(Boolean) ? [{ words: "plain", clips: true, moving: true, how: "with its moving scenes" } as Rung] : []),
    { words: hasWords ? "plain" : "none", clips: false, moving: true, how: "over its still pictures" },
    ...(hasWords ? [{ words: "none", clips: false, moving: true, how: "without its words" } as Rung] : []),
    { words: "none", clips: false, moving: false, how: "as plain still pictures" },
  ];
  const tried: string[] = [];
  try {
    // 1) THE SOUND
    let mixed = "";
    for (const music of o.hasMusic ? [true, false] : [false]) {
      const run = await runFfmpeg(storySoundArgs({ voice: o.voPath, music: music ? o.musicPath : null, total: o.total, tail: TAIL_S, out: sound }));
      if (run.status === 0 && fs.existsSync(sound)) { mixed = music ? "with its music" : "with no music"; break; }
      console.error(`[narrated] the long story's sound could not be mixed ${music ? "with its music — mixed without it" : ""}: ${(run.stderr || "").slice(-200)}`);
    }
    if (!mixed) throw new Error("[narrated] the story's sound could not be mixed");
    await o.beat();
    for (const rung of rungs) {
      // 2) THE PICTURE, part by part
      let why = "";
      for (let p = 0; p < parts.length && !why; p++) {
        const part = parts[p];
        const from = part.start / FPS;
        const cap = rung.words === "none" ? null : captionGraph(cardsDuring(o.cards, from, from + part.frames / FPS), o.style, o.fontFile, o.W, o.H);
        try {
          const words = !cap ? [] : rung.words === "styled" ? cap.styled || cap.plain : cap.plain;
          const scenes = Array.from({ length: part.to - part.from }, (_, k) => {
            const i = part.from + k;
            return sceneIn(i, { still: o.norm[i], clip: o.moves[i], camera: o.cameras?.[i] }, o.frames[i], o.W, o.H, { ...rung, standIn: o.moves.some(Boolean) });
          });
          const run = await runFfmpeg(storyPartArgs(scenes, o.frames.slice(part.from, part.to), words, part.clock, files[p]));
          const got = run.status === 0 && fs.existsSync(files[p]) ? streamSeconds(files[p]).video : null;
          if (!(got && Math.abs(got - part.frames / FPS) <= 1.5 / FPS)) {
            why = `part ${p + 1} of ${parts.length} (scenes ${part.from + 1} to ${part.to}): ${run.status === 0 ? `its picture is ${got} s, its scenes ${(part.frames / FPS).toFixed(3)} s` : `ffmpeg stopped: ${(run.stderr || "").slice(-200)}`}`;
          }
        } finally { cap?.cleanup(); }
        await o.beat();
      }
      if (!why) {
        // 3) TOGETHER — each part starting on the frame the one before it ended, and the sound under all of them
        fs.writeFileSync(list, joinList(files, parts.map((x) => x.frames)), "utf8");
        const run = await runFfmpeg(storyJoinArgs({ list, sound, total: o.total, out: o.outPath }));
        const made = run.status === 0 && fs.existsSync(o.outPath) ? streamSeconds(o.outPath) : null;
        const sum = parts.reduce((s, x) => s + x.frames, 0) / FPS;
        if (made && made.video && Math.abs(made.video - sum) <= 2 / FPS && made.audio && made.audio > 1) {
          console.log(`[narrated] ${o.norm.length} scenes cut in ${parts.length} parts (${parts.map((x) => x.to - x.from).join(", ")} scenes) ${rung.how}, ${mixed}: ${sum.toFixed(1)} s`);
          if (tried.length) console.error(`[narrated] the story was cut ${rung.how} after: ${tried.join("; ")}`);
          if (rung.words === "none" && hasWords) console.error("[narrated] the captions could not be drawn — the story shipped without them");
          return;
        }
        why = `the parts put together: ${run.status === 0 ? `its picture ${made?.video} s against ${sum.toFixed(3)} s, its sound ${made?.audio} s` : `ffmpeg stopped: ${(run.stderr || "").slice(-200)}`}`;
      }
      tried.push(`${rung.how} — ${why}`);
      console.error(`[narrated] the long story could not be cut ${rung.how}: ${why}`);
      await o.beat();
    }
  } finally {
    for (const f of [...files, list, sound]) { try { fs.rmSync(f, { force: true }); } catch { /* best effort */ } }
  }
  throw new Error(`[narrated] the story could not be cut in parts — ${tried.join("; ")}`);
}

export async function generateNarratedStory(opts: {
  shopId: string;
  template?: string;
  topic?: string;
  /** The maker-approved story — told word for word. */
  treatment?: FilmTreatment;
  sceneCount?: number;
  /** The narrator: a character voice ("char:…"), a stock voice id, or one of the shop's own voices. */
  narrator?: string;
  captions?: string;
  /** Horror: the member's Blood & gore switch */
  gore?: boolean;
  aspect?: string;
  cast?: StoryCast;
  castGenders?: Array<{ name: string; gender: "m" | "f" }>;
  /** Stills the maker previewed and approved — used as they are. Index-aligned with the scenes. */
  approvedSceneImgs?: (string | null)[];
  section?: string;
  jobId?: string;
  /** NEXT EPISODE (film-series.ts): the series this story continues — told to the writer when the story
   *  is written here, and stored on the asset as meta.series. */
  series?: SeriesBrief | null;
  /** A CHARACTER'S SHOW (character-series.ts): the line every episode ends on, and which episode of which
   *  show this is (kept on the piece as meta.show). */
  signoff?: string;
  show?: ShowMeta | null;
  /** …and who TELLS it: the star's name, when the story is told in the star's own voice — it is then
   *  written as theirs, in the first person (film-engine.server.ts → the TELLER line). */
  teller?: string;
  /** TOLD AGAIN IN ANOTHER LANGUAGE (story-translate.ts): the language to tell it in — the narrator's
   *  voice, the timing and the words on screen all follow it. Unset = the shop's own content language. */
  lang?: string | null;
  /** …and the story it is a re-telling of (its asset id), recorded on the new one. */
  translatedFrom?: string | null;
  /** THE STORY'S OWN CAST as the storyboard drew it (story-picture.ts → castToken): the portraits a scene
   *  drawn here is drawn from, and who the piece says is in it. */
  castRef?: string | null;
  /** THE LADDER's first two rungs (story-motion.ts): "still" = told over its still pictures; anything
   *  else = they move. */
  pictures?: string | null;
  /** …and, told over its stills, how they move (story-motion.ts → StillCamera; unset = Gentle). A scene of the
   *  approved story may name its own (`camera` on the scene: the storyboard's chip on its picture). */
  stillCamera?: string | null;
  /** MOVED ON A REFERENCE ENGINE (film-engine-costs.ts → storyEngineOf: "story:seedance25@720p"): each scene from its
   *  still, the portraits of who is in it and its own action. Written on the job by the action, for an operator's story
   *  only; anything that is not a story engine is a story moved as ever. */
  storyEngine?: string | null;
  /** an OPERATOR's own story (the job's own mark — job-lanes.ts → OPERATOR_MARK): today's engine is given its action
   *  lines for operators only until a real film holds (story-motion.ts → storyActionsMode) */
  byOperator?: boolean;
  resume?: { ckTreatment?: string; ckApproved?: string; ckVoPath?: string; ckVoUrl?: string; ckWords?: string; ckImages?: string; ckMusic?: string; ckMotion?: string; ckCast?: string; ckPictureFaults?: string };
}): Promise<string> {
  const tmpl = filmTemplate(opts.template, opts.topic);
  const { aspect, W, H } = storyFrame(opts.aspect);
  const style = captionStyleOf(opts.captions, "bold");
  const jobId = opts.jobId;
  const resume = opts.resume || {};
  const ckpt = async (patch: Record<string, unknown>) => { if (jobId) await checkpointJob(jobId, patch); };
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const lang = opts.lang || (await db.shop.findUnique({ where: { id: opts.shopId }, select: { contentLang: true } }))?.contentLang;

  // 1) THE STORY
  let treatment: FilmTreatment;
  if (resume.ckTreatment) treatment = JSON.parse(resume.ckTreatment);
  else if (opts.treatment && opts.treatment.scenes?.length) treatment = opts.treatment;
  // (a five-minute story is written here in five answers or more, the job saying it is at work as each comes back)
  else treatment = await previewFilmTreatment({ shopId: opts.shopId, template: tmpl.key, topic: opts.topic, sceneCount: opts.sceneCount, beat: () => ckpt({ ckBeat: Date.now() }), contentLang: lang, mode: "narrated", cast: (opts.cast || []).map((c) => ({ name: c.name, desc: c.look, kind: c.kind })), ...(opts.castGenders?.length ? { castGenders: opts.castGenders } : {}), ...(opts.signoff ? { signoff: opts.signoff } : {}), ...(opts.teller ? { teller: opts.teller } : {}), series: opts.series });
  // (an episode of a show: its OWN name, in full, as its writer gave it — before the show's name goes on)
  const showEpisodeName = opts.show ? episodeOwnName(treatment.title, opts.show.name) : "";
  // an episode is called "<Series> — Episode <N>", however its story was written
  if (opts.series) treatment.title = episodeTitle(opts.series.title, opts.series.episode, treatment.title);
  // …and so is an episode of A CHARACTER'S SHOW: "<Show> — Episode <N>: <its own name>". The show's name is
  // put on it here, the same way every time, so its poster bills the show and names the episode under it
  // (story-poster.ts → posterTitle). Idempotent, so a restart leaves it as it is.
  else if (opts.show) treatment.title = episodeTitle(opts.show.name, opts.show.episode, treatment.title);
  // The scenes it is told in, each with the picture the maker approved for it. On a RESTART both were
  // saved together (ckApproved exists only then). NB the approved story arrives in resume.ckTreatment on
  // the first run too — that field alone does not mean a restart (the first live film re-drew every
  // approved picture because this once assumed it did).
  let approved: (string | null)[] = [];
  let restored = false;
  if (resume.ckApproved) { try { const a = JSON.parse(resume.ckApproved); if (Array.isArray(a)) { approved = a as (string | null)[]; restored = true; } } catch { /* fall through */ } }
  if (!restored) {
    const kept = keepToldScenes(treatment.scenes, opts.approvedSceneImgs || [], clampNarrated(opts.sceneCount ?? treatment.scenes.length));
    treatment.scenes = kept.scenes;
    approved = kept.approved;
  }
  if (treatment.scenes.length < 1) throw new Error("[narrated] the story has nothing to tell"); // (one scene is a whole story since 2026-12-15 — ONE_SCENE_STORY; it was "< 2", and every 8–15 s film failed at Generate)
  await ckpt({ ckTreatment: JSON.stringify(treatment), ckApproved: JSON.stringify(approved) });
  const lines = treatment.scenes.map((s) => (s.caption || "").replace(/\s+/g, " ").trim());

  // 2) THE VOICE — a narrator the shop may use. One of its own voices is checked HERE, at render.
  let narrator = narratorFor(tmpl.key, opts.narrator);
  const wanted = (opts.narrator || "").trim();
  if (wanted && wanted !== narrator) {
    const mine = await db.voiceClone.findFirst({ where: { shopId: opts.shopId, voiceId: wanted, status: "ready" }, select: { voiceId: true } });
    if (mine?.voiceId) narrator = mine.voiceId;
  }
  let voPath = resume.ckVoPath && fs.existsSync(resume.ckVoPath) ? resume.ckVoPath : "";
  let voUrl = voPath ? (resume.ckVoUrl || "") : "";
  if (!voPath) {
    const made = await narrate(lines.join(" "), narrator, lang);
    voPath = made.path; voUrl = made.url;
    // (AS LONG AS WAS ASKED — narrated-core.ts → readingTempo: a story of Narrated's own formats carries its seconds)
    const tempo = readingTempo(ffprobeDuration(voPath), Number((treatment as { tell?: { secs?: number } }).tell?.secs) || 0, TAIL_S);
    if (tempo > 1) {
      const name = `nvo-${Date.now()}-${rid()}.mp3`, file = path.join(RENDERS(), name), was = ffprobeDuration(voPath);
      const r = await runFfmpeg(["-y", "-i", voPath, "-af", `atempo=${tempo}`, "-c:a", "libmp3lame", "-b:a", "192k", file]);
      if (r.status === 0 && fs.existsSync(file) && ffprobeDuration(file) > 2) {
        try { await mirrorRender(name, fs.readFileSync(file)); } catch { /* the disk copy is what is used */ }
        const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
        if (base) { voPath = file; voUrl = `${base}/renders/${name}`; console.log(`[narrated] the reading ran ${was.toFixed(1)} s — played ×${tempo} to fit what was asked`); }
      }
    }
    await ckpt({ ckVoPath: voPath, ckVoUrl: voUrl });
  }
  const voDur = ffprobeDuration(voPath);
  if (!(voDur > 2)) throw new Error("[narrated] the narration is too short to be a story");

  // 3) TIMING — the narration's own word timings, listened for IN THE LANGUAGE IT IS TOLD IN.
  //    (Until 2026-11-23 only an English story was listened to; a Spanish one had its pictures and its
  //    captions timed by the length of the written sentences, a beat off the voice. Measured that day on
  //    real stories: Spanish 174 of 174 words timed, Chinese 278 glyphs, about 13 seconds each. The
  //    language is always named — told a Spanish voice is English, the listener TRANSLATES it.)
  let words: WordT[] = [];
  // (for the piece's timing record: what the first listen had heard when a second was made, and which was kept)
  let firstShare: number | undefined;
  let keptSoft = false;
  if (resume.ckWords) { try { words = JSON.parse(resume.ckWords) as WordT[]; } catch { words = []; } }
  else {
    if (voUrl) {
      try { words = listenedWords(await repPoll(await createWhisperx(voUrl, normalizeContentLang(lang)), 5 * 60_000, "narration-align")); }
      catch (e) { console.error(`[narrated] alignment failed — pictures and captions are timed by length instead: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
      // A LISTEN THAT MISSED PART OF THE STORY IS DONE AGAIN, SOFTER (narrated-core → LISTEN_AGAIN_UNDER): a
      // performed voice's quiet opening is not taken for speech by the stock voice detector. The better
      // of the two listens is kept; a second one that fails leaves the first as it was.
      // …AND SO IS ONE THAT FITTED WORDS WHERE IT WAS NOT SURE OF THEM (narrated-core → sureWords): such
      // words do not count as heard, so the listen that is sure of more of the story is the one kept.
      const first = listenQuality(lines, words);
      if (listenAgain(first)) {
        firstShare = first.share;
        try {
          const again = listenedWords(await repPoll(await createWhisperx(voUrl, normalizeContentLang(lang), { sung: true }), 5 * 60_000, "narration-align-soft"));
          const second = listenQuality(lines, again);
          console.log(`[narrated] the first listen heard ${Math.round(first.share * 100)}% of the story${first.doubted ? ` (and was not sure of ${first.doubted} words)` : ""} — a softer one heard ${Math.round(second.share * 100)}%`);
          if (second.share > first.share) { words = again; keptSoft = true; }
        } catch (e) { console.error(`[narrated] the softer listen failed — keeping the first: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
      }
    }
    await ckpt({ ckWords: JSON.stringify(words) });
  }
  // a creature chain can lead the voice in by a second: every heard word is where it is IN THE FILE,
  // so nothing needs shifting — the windows are simply read off what was heard
  // WORDS THE LISTENER WAS NOT SURE OF ARE NOT BELIEVED (narrated-core → sureWords: a line of this very
  // story was once drawn in the pause before it was spoken, and gone while it was said). Everything
  // below is timed by the words it WAS sure of; `listened` is all of them, kept for the record.
  const listened = words;
  const doubt = sureWords(listened);
  words = doubt.sure;
  const windows = sceneWindows(lines, words, voDur);
  // the captions say what was WRITTEN, timed by what was heard (a transcriber's spelling never reaches
  // the screen) — and, when nothing was heard, each scene's words spread across its window: the same
  // cards either way (the unheard ones used to be whole sentences in capitals, full stops and all)
  // …and a word nobody heard goes where the voice track is SOUNDING (voice-sound.server.ts): a whispered
  // last line came up in the pause before it — 1.7 seconds early, the ending given away — when unheard
  // words were laid straight on from the last heard one.
  const sound: { speech: Span[][]; unread?: string } = words.length ? await readVoiceSound(voPath, voDur) : { speech: [] };
  const speech = sound.speech;
  const timed = scriptWordTimes(lines, words, windows, undefined, speech, doubt.squeezed);
  // WHAT THE TIMING WAS MADE FROM stays with the piece (narrated-core → timingRecord): nobody can read
  // this server's log, and a film listened to again afterwards does not hear what was heard here.
  const timing = timingRecord({ lines, listened, speech, seconds: voDur, timed, plain: scriptWordTimes(lines, words, windows), first: firstShare, soft: keptSoft, unread: sound.unread });
  // (…and what each person was dressed as — wardrobeTrace: the writer's outfit, then each scene's)
  try { const w = wardrobeTrace({ treatment, cast: opts.cast, template: tmpl.key, idea: opts.topic }); if (w.length) timing.wardrobe = w; }
  catch (e) { console.error(`[story] the wardrobe could not be recorded: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  const cards: Card[] = style === "bold" || style === "highlight"
    ? boldCards(timed, normalizeContentLang(lang))
    : style === "subtitles" ? subtitleCards(lines, windows, subtitleChars(W, H), words.length ? timed : undefined) : [];

  // 4) THE PICTURES — the ones the maker approved, else drawn now
  // (…and the story's own cast: what the storyboard drew, or what is drawn here — kept across a restart)
  let storyCastRef = resume.ckCast || opts.castRef || "";
  let pictureFaults: ReturnType<typeof keptFaults> = [];
  let pictureDraws: { scenes: number; pictures: number; cap: number; spent: number } | null = null;
  let placePassed: Array<boolean | null> | null = null;
  let sceneGoes: Array<{ goes: number; why: string[]; kept?: number; fault?: number; /** what the cast check said it saw on the last go — who, and what is here */ read?: string; /** what was decided after the last faulted go */ then?: string; /** the last-resort logo edit: kept | still marked | failed | off */ edited?: string } | null> | null = null;
  if (resume.ckPictureFaults) { try { const p = JSON.parse(resume.ckPictureFaults); if (Array.isArray(p)) pictureFaults = p; } catch { /* none kept */ } }
  let imgs: (string | null)[] = [];
  if (resume.ckImages) { try { imgs = JSON.parse(resume.ckImages) as (string | null)[]; } catch { imgs = []; } }
  if (imgs.length !== treatment.scenes.length) {
    if (approved.length === treatment.scenes.length && approved.every(Boolean)) imgs = approved;
    else {
      // ONLY THE SCENES WITH NO PICTURE ARE DRAWN. (One scene added to an approved storyboard used to
      // have EVERY picture drawn again — and all but that one thrown away for the approved ones.)
      const missing = treatment.scenes.map((_, i) => i).filter((i) => !approved[i]);
      // (…saying the job is at work whenever a picture comes back: a five-minute story is thirty-two of them)
      // (…and the idea it was written from: a night story's pictures are drawn at night — story-picture.ts → storyNight)
      const drawn = await narratedSceneSeeds({ template: tmpl.key, treatment, cast: opts.cast, aspect, only: missing, castRef: storyCastRef || null, beat: () => ckpt({ ckBeat: Date.now() }), idea: opts.topic });
      if (drawn.castRef) storyCastRef = drawn.castRef;
      // (a picture KEPT with somebody still wrong — the best of its goes — is written down: nobody reads
      //  this server's log, and a story made in one press has no storyboard to flag it on)
      pictureFaults = keptFaults(drawn.sceneChecks);
      if (pictureFaults.length) await ckpt({ ckPictureFaults: JSON.stringify(pictureFaults) });
      // (…and how many pictures its scenes took, against the redraws it may spend — story-picture.ts → redrawCap, 2026-11-26)
      pictureDraws = drawn.draws;
      placePassed = drawn.placePassed || null;
      sceneGoes = drawn.sceneGoes || null;
      imgs = treatment.scenes.map((_, i) => approved[i] || drawn.sceneImgs[i] || null);
    }
    await ckpt({ ckImages: JSON.stringify(imgs), ...(storyCastRef ? { ckCast: storyCastRef } : {}) });
  }
  // (…and where each scene was set — placeTrace: its place, whether that place had a design sheet, and — for a picture drawn
  //  here — whether its kept go was drawn WITH the sheet; a storyboard's pictures say that on the storyboard)
  // (…and the story's one key object, "" when the writer gave none — natural-lines.ts → TOLD_KEY_OBJECT)
  timing.key = String(treatment.keyObject || "");
  try { timing.places = { ...placeTrace({ treatment, castRef: storyCastRef || null, idea: opts.topic }), ...(placePassed ? { passed: placePassed } : {}) }; if (sceneGoes) timing.goes = sceneGoes; }
  catch (e) { console.error(`[story] the places could not be recorded: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  // every scene needs a picture on the disk: fetch what is not there, and let a missing one borrow its neighbour's
  const stills: string[] = [];
  for (let i = 0; i < imgs.length; i++) {
    let file = "";
    const u = imgs[i];
    if (u) {
      const local = path.join(RENDERS(), path.basename(u.split("?")[0]));
      if (fs.existsSync(local)) file = local;
      else {
        try {
          const buf = await downloadBuffer(u.startsWith("http") ? u : `${base}${u}`);
          if (buf.length > 3000) { file = path.join(RENDERS(), `nst-${Date.now()}-${i}-${rid()}.jpg`); fs.writeFileSync(file, buf); }
        } catch { /* falls through to a neighbour */ }
      }
    }
    stills.push(file);
  }
  for (let i = 0; i < stills.length; i++) if (!stills[i]) stills[i] = stills.slice(0, i).reverse().find(Boolean) || stills.slice(i + 1).find(Boolean) || "";
  if (stills.some((s) => !s)) throw new Error("[narrated] no pictures could be made for the story");

  // 4b) THE PICTURES MOVE (story-motion.ts) — each scene's own picture, played as one continuous shot for
  //     as long as the scene is told. A scene whose clip cannot be made keeps its still; the story is
  //     never held up or failed by it.
  let motion: MotionResult | null = null;
  const storyEngine = storyEngineOf(opts.storyEngine);
  const motionEngineName = storyEngine ? storyEngine.id : STORY_MOTION_ENGINE;
  if (storyMotionOn(opts.pictures)) {
    try {
      const seeds: string[] = [];
      for (const s of stills) seeds.push(await withoutBars(s));
      // ON A REFERENCE ENGINE: who is in each picture, each with the portrait the picture was drawn from — the maker's own
      // cast first (a stock actor, their own avatar), then the characters the story invented (story-picture.ts)
      let ref: RefMotion | undefined;
      const picked = (opts.cast || []).filter((c) => c && c.name && c.faceUrl);
      const cards = readCastToken(storyCastRef).refs.filter((c) => !picked.some((p) => namedIn(p.name, c.name) || namedIn(c.name, p.name)));
      // A CAST CREATURE'S OWN BEHAVIOUR (stock-characters.ts → behaviour), for each scene it is in: handed to the writer of
      // the action lines and to the look at each clip (ref-engines.ts → creatureBehaviourNote). Any stock creature, by its line.
      const behaviours: SceneCreature[] = (opts.cast || []).filter((c) => c && c.name && c.kind === "monster").map((c) => ({ name: c.name, behaviour: [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === stockIdOfFace(c.faceUrl))?.behaviour || "" })).filter((c) => !!c.behaviour);
      const creaturesIn = (seen: string): SceneCreature[] => behaviours.filter((c) => presentIn(c.name, seen));
      const sceneCreatures = new Map<string, SceneCreature[]>();
      treatment.scenes.forEach((s, i) => { const here = creaturesIn(s.visual || ""); if (here.length && seeds[i] && !sceneCreatures.has(seeds[i])) sceneCreatures.set(seeds[i], here); });
      // HOW MANY OF THE CAST are in each picture (ref-engines.ts → headsIn): the writer keeps a two-person line small, and
      // today's engine is told the count. The maker's cast and the story's own, each once; 0 where it cannot be trusted.
      const everyone = [...new Set([...(opts.cast || []).map((c) => c?.name || "").filter(Boolean), ...cards.map((c) => c.name)])];
      const headsOf = (s: { visual?: string | null; cam?: unknown }): number => headsIn(s.visual, sceneShot(s), everyone.filter((n) => presentIn(n, s.visual || "")).length);
      // WHO ELSE IS IN IT (ref-engines.ts → companyIn): where two or more share the picture the engine is told that what is
      // on each person stays on them; where there is a crowd, the writer keeps the line on the named people.
      const companyOf = (s: { visual?: string | null; cam?: unknown }): "" | "several" | "crowd" => companyIn(s.visual, sceneShot(s), everyone.filter((n) => presentIn(n, s.visual || "")).length);
      const sceneSeveral = new Set<string>();
      treatment.scenes.forEach((s, i) => { if (companyOf(s) && seeds[i]) sceneSeveral.add(seeds[i]); });
      const sceneHeads = new Map<string, number>();
      treatment.scenes.forEach((s, i) => { const n = headsOf(s); if (n && seeds[i] && !sceneHeads.has(seeds[i])) sceneHeads.set(seeds[i], n); });
      // EACH SCENE'S ACTION (ref-engines.ts → sceneActionsPrompt): what changes over the clip, written in one call from the
      // scenes' own pictures and narration. Not written: every scene is sent its picture's words, as the first story was.
      // …ON TODAY'S ENGINE TOO (2026-12-14): the same story on Seedance 1 Pro Fast had its porter push the cart straight at
      // the lens, staring into it, and stand still for the whole of the next scene — the line's eyeline, direction and real
      // movement were only on the reference engines. One text call a story. OPERATORS' stories only by default (STORY_ACTIONS).
      const actions = new Map<string, string>();
      // …AND ON A STORY ENGINE — every member's, now that Kling 4 is what a told story moves on (2026-12-14): written for
      // every story unless STORY_ACTIONS=off.
      if ((storyEngine && storyActionsMode(process.env) !== "off") || storyActionsOn(process.env, !!opts.byOperator)) {
        try {
          const { anthropicText } = await import("./anthropic.server");
          const lines = parseSceneActions(await anthropicText(sceneActionsPrompt(treatment.scenes.map((s, i) => ({ crowd: companyOf(s) === "crowd", visual: s.visual || "", caption: s.caption || "", shot: sceneShot(s), creatures: creaturesIn(s.visual || ""), people: headsOf(s), seconds: windows[i] ? windows[i].t1 + (i === windows.length - 1 ? TAIL_S : 0) - windows[i].t0 : 0 })), [...picked.map((c) => c.name), ...cards.map((c) => c.name)], { filmed: fromCastAllowed(fromCastMode(process.env), !!opts.byOperator), gore: !!opts.gore }), { model: "claude-sonnet-4-6", maxTokens: 1500, jsonSchema: { name: "scene_actions", schema: SCENE_ACTIONS_SCHEMA } }), treatment.scenes.length);
          lines.forEach((l, i) => { if (l && seeds[i] && !actions.has(seeds[i])) actions.set(seeds[i], l); });
          console.log(`[narrated] action lines: ${actions.size} of ${seeds.length} — ${lines.map((l, i) => `#${i + 1} ${l || "(its picture's words)"}`).join(" | ").slice(0, 900)}`);
        } catch (e) { console.error(`[narrated] no action lines — each scene is sent its picture's words: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
      }
      if (storyEngine) {
        const full = (u: string | null | undefined): string => (u ? (u.startsWith("http") ? u : `${base}${u}`) : "");
        const people = new Map<string, ScenePeople>();
        treatment.scenes.forEach((s, i) => {
          const seen = s.visual || "";
          const here = [...picked.filter((c) => presentIn(c.name, seen)).map((c) => ({ name: c.name, img: full(c.faceUrl) })), ...cards.filter((c) => presentIn(c.name, seen)).map((c) => ({ name: c.name, img: full(c.img) }))];
          if (seeds[i] && !people.has(seeds[i])) people.set(seeds[i], here);
        });
        ref = { engine: storyEngine, aspect, people, actions };
        // FILMED FROM THE CAST (ref-engines.ts → fromCastSceneTake; STORY_FROM_CAST, operators only by default): each scene
        // that has cast in it is filmed from their pictures — a person's portrait and a side view, a creature's photo — with
        // no still as its first frame. Any scene whose take fails is made from its still (story-motion.server.ts).
        if (fromCastAllowed(fromCastMode(process.env), !!opts.byOperator)) {
          const sideOf = async (faceUrl: string | null | undefined): Promise<string> => {
            const id = stockIdOfFace(faceUrl);
            if (id && fs.existsSync(path.join(process.cwd(), "public", "cast-elements", id, "q-left.jpg"))) return full(`/cast-elements/${id}/q-left.jpg`);
            // (a CUSTOM actor's turnaround frames are thin 326×900 strips that Kling refuses for their shape — the whole take then
            //  fell back to the still, live-tested 2026-12-16 on Replicate; a custom actor is filmed from the portrait alone)
            if (!id) return "";
            const turn = stockSpin(id);
            return turn ? full(`${turn.base}s${String(Math.round(turn.n / 8) % turn.n).padStart(2, "0")}.webp${turn.q}`) : "";
          };
          const cast = new Map<string, Array<{ name: string; imgs: string[]; creature?: boolean }>>();
          const places = new Map<string, string>();
          for (let i = 0; i < treatment.scenes.length; i++) {
            const seen = treatment.scenes[i].visual || "";
            if (!seeds[i] || cast.has(seeds[i])) continue;
            const here: Array<{ name: string; imgs: string[]; creature?: boolean }> = [];
            for (const c of picked.filter((c) => presentIn(c.name, seen))) {
              const creature = c.kind === "monster";
              const side = creature ? "" : await sideOf(c.faceUrl);
              here.push({ name: c.name, imgs: [full(c.faceUrl), side].filter(Boolean), ...(creature ? { creature } : {}) });
            }
            for (const c of cards.filter((c) => presentIn(c.name, seen))) here.push({ name: c.name, imgs: [full(c.img)].filter(Boolean) });
            if (here.length) { cast.set(seeds[i], here); places.set(seeds[i], seen); }
          }
          if (cast.size) ref.fromCast = { places, cast };
          console.log(`[narrated] filmed from the cast: ${cast.size} of ${seeds.length} scenes (the rest from their stills)`);
        }
        console.log(`[narrated] moved on ${storyEngine.id}: ${[...people.values()].filter((p) => p.length).length} of ${seeds.length} scenes with a portrait beside their still`);
      }
      const end = windows[windows.length - 1].t1 + TAIL_S;
      // (a CREATURE'S face seen close stays still — its picture's slow push-in: the engine softened the lake woman's
      //  too-wide smile into an ordinary face as her close-up moved, 2026-11-25. Only a creature the story invented:
      //  a show's own star moves.)
      // (…AND A CAST CREATURE, BY ITS OWN KIND — 2026-12-14: the rule read only the writer's cast entry, so the same cast
      //  creature's close-up was held on one run and moved on the next, as its look happened to be worded: its skull grew
      //  and its flames turned to a large orange fire. A creature the maker CAST is one whatever the writer called it.)
      const creatures = [...(treatment.cast || []).map((e) => castEntry(e)).filter((c) => !!c.name && characterKind(c.name, c.look) === "monster").map((c) => c.name), ...(opts.series ? [] : (opts.cast || []).filter((c) => !!c?.name && c.kind === "monster").map((c) => c.name))];
      const still = treatment.scenes.map((s) => sceneShot(s) === "close" && creatures.some((n) => presentIn(n, s.visual || "")));
      // (…a run of twelve at a time, for a story longer than that: animateInRuns, above)
      motion = await animateInRuns({
        seeds, visuals: treatment.scenes.map((s) => s.visual || s.caption || ""), cams: treatment.scenes.map((s) => sceneShot(s)),
        told: windows.map((w, i) => (i === windows.length - 1 ? end : w.t1) - w.t0),
        base, W, H, jobId, ckMotion: resume.ckMotion, still, ...(ref ? { ref } : actions.size ? { actions } : {}), ...(sceneCreatures.size ? { creatures: sceneCreatures } : {}), ...(sceneHeads.size ? { heads: sceneHeads } : {}), ...(sceneSeveral.size ? { several: sceneSeveral } : {}),
      });
    } catch (e) { console.error(`[narrated] the pictures could not be brought to life — told over the still pictures: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
  }

  // 5) MUSIC (the story ships without it rather than fail) and THE CUT
  let musicPath: string | null = resume.ckMusic && fs.existsSync(resume.ckMusic) ? resume.ckMusic : null;
  if (!musicPath) {
    try { musicPath = await musicBedToDisk(`${treatment.musicMood || tmpl.musicHint}, instrumental, loopable`); await ckpt({ ckMusic: musicPath }); }
    catch (e) { console.error(`[narrated] no music bed (continuing without): ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  }
  let fontFile = path.join(process.cwd(), "public", "fonts", "Poppins-Bold.ttf");
  // (the resolver only fails for words Poppins cannot draw — Chinese with no font fetched: the story is
  //  then told without words on screen. Drawing them with Poppins made every caption a row of boxes.)
  // (Hindi, Urdu: the face that has the script — the subtitle renderer draws them, caption-burn.server.ts)
  let wordsDrawable = true;
  try { fontFile = await resolveCaptionFont(lines.join(" ")); }
  catch (e) { wordsDrawable = false; console.error(`[narrated] no font for these words — told without captions: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  const outName = `nar-${Date.now()}-${rid()}.mp4`;
  const outPath = path.join(RENDERS(), outName);
  // THE CAMERA OF A STILL STORY (story-motion.ts → StillCamera; the owner, 2026-11-26: "optional selects for the image
  // similar to other providers (shake, slight motion, etch etch)") — for a story told over its stills, and only then: a
  // moving story is the engine's to animate, and a scene of one whose clip could not be made keeps its gentle move.
  // Each scene by its own camera when the storyboard gave it one, else the story's.
  const stillCamera = stillCameraOf(opts.stillCamera) || "gentle";
  const cameras = !storyMotionOn(opts.pictures) ? treatment.scenes.map((s) => stillCameraOf((s as { camera?: unknown }).camera) || stillCamera) : undefined;
  await assembleNarrated({ stills, clips: motion?.clips, windows, voPath, musicPath, cards: wordsDrawable ? cards : [], style, fontFile, W, H, outPath, jobId, cameras });
  try { await mirrorRender(outName, fs.readFileSync(outPath)); } catch { /* non-fatal */ }

  // THE POSTER — who is billed: the cast the maker picked, then the story's own. It never fails the film:
  // without one the shelf shows the first frame, as it always did. (STORY_POSTER=off turns it off.)
  let poster: string | null = null;
  if (process.env.STORY_POSTER !== "off") {
    try {
      const billed = [...(opts.cast || []).map((c) => c?.name || ""), ...readCastToken(storyCastRef).refs.map((c) => c.name)].filter(Boolean);
      // (an episode of a show is billed with its own name IN FULL — the shelf's title is cut to fit a shelf)
      const billedAs = opts.show ? `${opts.show.name} — Episode ${opts.show.episode}${showEpisodeName ? `: ${showEpisodeName}` : ""}` : treatment.title || opts.topic || "";
      poster = await makeStoryPoster({ stills, visuals: treatment.scenes.map((s) => s.visual || ""), names: billed, title: billedAs, videoName: outName });
    } catch (e) { console.error(`[narrated] no poster (the shelf shows the first frame): ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
  }

  const voiceName = characterVoice(narrator)?.label || narrator;
  const asset = await db.asset.create({
    data: {
      shopId: opts.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      // (named after the HERO it was made as — a narrated Short Film is a "Short Story": film-heroes.ts)
      title: `${tellTitle((treatment as { tell?: unknown }).tell) || heroName(tmpl.key, true, tmpl.name)} — ${trimTitle(treatment.title || opts.topic || "a story", 60)}`,
      bodyJson: JSON.stringify({ style: "NARRATED", videoUrl: `/renders/${outName}`, prompt: opts.topic || "", script: lines.join(" "), treatment }),
      metaJson: JSON.stringify({
        kind: "narrated", template: tmpl.key, section: opts.section || "creator", scenes: stills.length,
        aspect, captions: style, narrator, narratorName: voiceName, seconds: Math.round(voDur + TAIL_S),
        // which voice ACTUALLY told it, and whether its pictures were timed to the words or by length
        timedToWords: words.length > 0,
        // how many of its pictures were the ones approved in the storyboard (the rest were drawn at render)
        approvedPictures: approved.filter(Boolean).length,
        // NEXT EPISODE (film-series.ts): who was cast (so the next episode casts them again), and the
        // series this story is an episode of — an ordinary story has no `series`
        cast: castForMeta(opts.cast),
        ...(opts.series ? { series: seriesMeta(opts.series) } : {}),
        // TOLD AGAIN IN ANOTHER LANGUAGE (story-translate.ts): the language this one is told in, and what a
        // re-telling reuses — its pictures (one per scene, on our own disk) and its music bed. A re-telling
        // says which story it came from.
        lang: normalizeContentLang(lang),
        pictures: stills.map((f) => `/renders/${path.basename(f)}`),
        // THE POSTER (story-poster.ts): its cover on the shelf — the title and the cast over its most "cast" picture
        ...(poster ? { poster } : {}),
        ...(musicPath ? { music: path.basename(musicPath) } : {}),
        ...(opts.translatedFrom ? { translatedFrom: String(opts.translatedFrom).slice(0, 64) } : {}),
        // THE STORY'S OWN CAST: the characters it invented, each with its portrait (story-picture.ts)
        ...(readCastToken(storyCastRef).refs.length ? { castCards: readCastToken(storyCastRef).refs } : {}),
        // …and its PLACES: the design sheet each recurring place was drawn from (story-picture.ts)
        ...(readCastToken(storyCastRef).places.length ? { places: readCastToken(storyCastRef).places } : {}),
        // A CHARACTER'S SHOW: which episode of whose show this is (character-series.ts)
        ...(opts.show ? { show: { ...opts.show, ...(showEpisodeName ? { title: showEpisodeName } : {}) } } : {}),
        // what its timing was made from — for the operator alone (web.archive's loader)
        timing,
        // HOW LONG IT RUNS: its narration and the tail — what it is worth when that is under what it was quoted for
        // (film-engine-costs.ts → ranSecondsOf; job-queue.server.ts → settleFilmEngine)
        ranSeconds: Math.round((windows[windows.length - 1].t1 + TAIL_S) * 10) / 10,
        // …and which of its pictures were KEPT with somebody still not right (the best of three goes)
        ...(pictureFaults.length ? { pictureFaults } : {}),
        // …and what its scenes' pictures cost to draw: scenes, pictures, the redraw cap and what was spent of it (not kept
        // across a restart — a story drawn in one go says it)
        ...(pictureDraws ? { pictureDraws } : {}),
        // THE PICTURES MOVE: how many scenes do, what was asked for now (seconds = what was paid for), and
        // why any scene kept its still
        // (a story its maker asked for over STILL pictures says so — it did not lose its motion, it never
        //  asked for any; one told again from it stays still. Under its OWN key, `rung`: it was written as
        //  `pictures: "still"`, over the picture list just above — so a still story lost its pictures, and
        //  Another language, Edit story and its Archive cover had none to reuse. Found in review of S13.)
        ...(storyPicturesOf(opts.pictures) === "still" ? { rung: "still" } : {}),
        // …and THE CAMERA its stills were told with, when its maker picked one (Edit story, Next episode and Another
        // language tell it again with it — story-motion.ts → storyCameraOf); a scene's own stays on the scene
        ...(cameras && stillCamera !== "gentle" ? { stillCamera } : {}),
        ...(motion ? { motion: { engine: motionEngineName, scenes: motion.clips.filter(Boolean).length, of: stills.length, made: motion.made, reused: motion.reused, seconds: motion.seconds, movedSeconds: movedSecondsOf(motion.clips, windows), ...(motion.faults.length ? { faults: motion.faults.slice(0, 8) } : {}), ...(motion.looks.length ? { looks: motion.looks.slice(0, 12) } : {}), ...(motion.outcomes.length ? { outcomes: motion.outcomes.slice(0, 60) } : {}) } } : {}),
      }),
    },
  });
  return asset.id;
}
