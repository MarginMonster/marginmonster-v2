/* Film Studio — EasyMode's premium long-form tier. Music Video + Kids Cartoon +
 * Skit (members of the shared Film engine). Flow: pick a template → (Skit: pick
 * your product) → write the treatment FREE (no tokens) → read/edit/Randomize →
 * see the live per-scene cost → Generate. Metered by scene count (plan-config.
 * estimateFilmTokens — the SAME function quotes and charges). Gated at
 * "creatorvideo" (all plans). */

import { json, type ActionFunctionArgs, type LinksFunction, type LoaderFunctionArgs, type MetaFunction, type SerializeFrom } from "@remix-run/node";
import { Form, useActionData, useFetcher, useLoaderData, useNavigate, useNavigation, type ShouldRevalidateFunction } from "@remix-run/react";
import { SCRIPT_STATE_INTENT, useScriptJob } from "../components/film/useScriptJob";
import { Fragment, useEffect, useRef, useState } from "react";
import { lookLabel } from "../lib/avatar-looks";
import { createPortal } from "react-dom";
import { SlideConfirm } from "../components/SlideConfirm";
import { Ico } from "../lib/icons";
import { SongPlayer, SongStep, useSongJob, type SongMade } from "../components/film/SongStep";
import { MakingScreen } from "../components/film/MakingScreen";
import { BeatMaker, type BeatMade } from "../components/film/BeatMaker";
import { captionsOfScript, linesHeld, lyricLinesOf, readSongSetup, songStillFits, topicOfWords, wordsFit } from "../lib/mv-own-song";
import { useT } from "../lib/ui-lang";
import { estimateSpeakSeconds, CLIP_MAX_SECONDS } from "../lib/speech-meter";
import { requireWebIdentity } from "../lib/web-auth.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { CONTENT_LANG_NATIVE, askedContentLang, normalizeContentLang } from "../lib/content-lang";
import { AutoPic, LangChips } from "../components/LangChips";
import { db } from "../db.server";
import { isAdminEmail } from "../lib/admin.server";
import { trialEngineOf } from "../lib/fal-video-body";
import { freeLinesFor } from "../lib/natural-lines";
import { OLD_SHOT_SECONDS, childLook, leanFiguresOf, leanRunSeconds, leanShotCount, personName, placedAtHome, shownForLook, stockForLook, thingIn, turnsOf } from "../lib/lean-scenes";
import { scriptCheck, type CheckShot } from "../lib/script-check";
import { ELEMENT_CAST_IDS } from "../lib/take-elements";
/** The hall's recommended people stand still (the owner, 2026-12-07: auto-swapping "seems busy"); true brings the revolving back. */
const HALL_REVOLVES = false;
/** the Horror hall's default anomaly (v2): the stock Keeper — a hooded figure, scary at a glance, nothing gory */
const DEFAULT_ANOMALY = /keeper/i;
import { SONG_LANGS, songLangFor } from "../lib/mv-song";
import { DEFAULT_FILM_ENGINE, FILM_ENGINE_OPTIONS, engineChoiceOffered, engineJobFields, filmEngineChoiceMode, filmEngineOf, filmEngineOption, perSecondLabel, type FilmEngineKey } from "../lib/film-engine-choice";
import { planTrialing, refundTokens, spendTokens, tokensRemainingLive } from "../lib/tokens.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { enqueueJob } from "../lib/job-queue.server";
import { estimateFilmTokens, FILM_PER_SCENE, FILM_BASE } from "../lib/plan-config";
import { externalOrigin } from "../lib/origin.server";
import { AVATAR_VOICES, AVATAR_VOICE_IDS, autoCastVoices } from "../lib/avatar-voice-catalog";
import { CHARACTER_VOICES, NARRATOR_VOICES, characterVoice, characterVoiceSample, isCharacterVoice } from "../lib/character-voices";
import { lookWithMotion } from "../lib/character-motion";
import { SUBGENRES, subgenreOf } from "../lib/mv-songcraft";
import { MV_SETS, mvSetOf } from "../lib/mv-set";
import { OWN_PLACE_MAX, mvPlaceOf, mvWhereOf, placesFor } from "../lib/mv-places";
import { readVideo } from "../lib/mv-read";
import { MUSIC_PIC, MusicPage, type HousePage } from "../components/film/MusicPage";
import { ROOM_SONG_KEY, packRoomSong, readRoomSong, type RoomSong } from "../lib/mv-room-kept";
import { MUSIC_KIT_CSS, MusicTypes, SoundStrip, type MusicType } from "../components/film/MusicKit";
import { StyleDeck } from "../components/film/StyleDeck";
import { MV_ENGINES, mvEngineOf, mvEngineRate } from "../lib/mv-engine";
import { mannerOf, stockPortrait, wornOutfits } from "../lib/mv-looks";
import { GENRE_PACE, MV_DEFAULT_SECONDS, MV_LENGTH_USE, MV_MAX_SECONDS, MV_SECONDS, PACES, PACE_KEYS, cutCount, defaultRole, isPace, lengthLabel, mvBillScenes, paceFor, sceneCountFor, sceneSecondsFor, sceneSecondsOf, shotSlot, type Pace } from "../lib/mv-pace";
import { MAX_COSTARS, sceneCast, singerOf } from "../lib/mv-cast";
import { FEATURE_MIN_SECONDS } from "../lib/mv-feature";
import type { Recast } from "../lib/mv-recast";
import { MV_DRAFT_KEY, draftScenes, packDraft, readDraft, type MvDraft } from "../lib/mv-draft";
import { FILM_HEROES, heroById, heroesFor } from "../lib/film-heroes";
import { CAPTION_STYLES, captionStyleOf, entryName, namedIn, type CaptionStyle } from "../lib/narrated-core";
import { DESIGNED_VOICES, LIVE_AVATARS, OUTFITS, stockCharactersFor, avatarImg, type Avatar } from "../lib/avatars";
import { customSpin, stockCut, stockLooks, stockSpin, type Spin } from "../lib/presenter-kits";
import { CastFigure, CastHoverCard, CastIdCard, CAST_ID_CSS, castAgeText, castSentence, idCardOf, useCastPeek, type CastCardSource } from "../components/CastIdCard";
import { SPIN_STAGE_CSS } from "../components/SpinStage";
import { useModalA11y } from "../lib/use-modal-a11y";
import { favouritesFirst } from "../lib/favourites";
import { nameTok } from "../lib/character-prompts";
// (2026-11-24) the slate that claps when a film is sent off
import { slateTitle } from "../lib/film-slate";
// (2026-11-24) an acted film made in one press is cast with the people picked on the Cast card
import { pickedAsCast } from "../lib/dialogue-cast";
// (2026-11-25) THE MONSTER IS CAST: a Horror film's thing has its own row in the Cast step, rides with the cast as
// `role: "threat"`, and a script's own threat is found the way the film finds it (acted-staging.ts → storyThreat)
import { castRoleOf, type CastRole } from "../lib/dialogue-cast";
import { storyThreat, threatFromWords } from "../lib/acted-staging";
import { castEntry } from "../lib/story-picture";
// (2026-11-24) the posters stand on three shelves: told · acted · sung
import { heroShelves } from "../lib/film-heroes";
// (2026-11-26) …and a tile's zoom key is the hero it opens on its rung: Narrated Pictures' is `still:<id>`
import { posterKey } from "../lib/film-heroes";
// (2026-11-26) …and the ANIME styles on a shelf of their own: a style's template is told only, and draws its own cast
import { animeStyleOf } from "../lib/anime-styles";
// (2026-11-24) THE LYRIC VIDEO: a member's own song, its words on screen — a poster on the sung shelf, its own builder
import { LYRIC_HERO } from "../lib/film-heroes";
// (2026-11-24) FOUND FOOTAGE has its own builder (web.found-footage.tsx): a door to it on the Films shelf, operators only
import { FOUND_FOOTAGE_DOOR } from "../lib/film-heroes";
// (2026-11-26) THE ROWS: the home's rows of FORMAT tiles, each row designated by how it is told (Caught on Cam's cameras
// among them) — and the genre, the first card of the builder a tile opens
import { CAUGHT_ON_CAM, genreWayOf, heroOfTile, homeRows, rowOfWay, tileOfWay, wayParamOf, type HomeRowKey, type HomeTile, type WayKey } from "../lib/film-heroes";
// (2026-11-29) THE LOBBY AND THE ROOMS — the home's front layer: a door per room, and behind it the idea, how it is told,
// a look at the cast, and Start — which opens the builder the tiles opened (film-rooms.ts; FILM_HUBS=off is the old rows)
import { defaultOption, filmRooms, roomOf, roomOfWay, roomStart, roomStarters, roomStepOnly, type FilmRoom as Room } from "../lib/film-rooms";
import { CastFaceRow, FILM_ROOMS_CSS, FilmRoom, type RoomFace } from "../components/film/FilmRooms";
import { FilmPremiere } from "../components/film/FilmPremiere";
// (2026-11-29) PHASE ONE — a room that does half the builder's work (film-rooms.ts → PHASE1_ROOMS: Horror, the pilot):
// the cast is picked in the room, each telling says what a second comes to, and a dark room's builder is dark
import { builderLook, phaseHero, swapPick, tellingRate } from "../lib/film-rooms";
import type { RoomCasting, RoomPickFace } from "../components/film/FilmRooms";
// (2026-11-30) PHASE ONE, THE FIVE — the owner: "Do all five ideas": the total on Start, three seconds of each telling on
// its card, the length and the shape picked in the room, "Surprise me", and the room's last cast remembered (film-rooms.ts)
import { ROOM_CAST_KEY, ROOM_SHAPES, ROOM_WAY_KEY, cleanRoomCast, lengthSaid, mergeRoomCast, mergeRoomWay, packRoomCast, readRoomCast, readRoomWay, roomSamples, roomSurprise, roomTotal, startWrites, surpriseDeals, type RoomCastPick, type RoomWayPick } from "../lib/film-rooms";
import type { RoomEngines, RoomShape } from "../components/film/FilmRooms";
// (2026-11-30) THE HOUSE — a phase-one room that runs dark (Horror) is drawn as the hub its owner picked, mock-up B: the
// whole page dark, a hallway with the cast standing in it and a monster of the cast in the far doorway, the wings as its
// doors, the studio beside it (film-rooms.ts → HOUSE_ROOMS, isHouse; components/film/HorrorHouse.tsx). The same state and
// handlers as the room it replaces; "Your films" is read off the story films the loader already has (shelfFilms).
import { castSaid, isHouse, shelfFilms } from "../lib/film-rooms";
import { HALL_LIT, hallCast, hallHandBack, hallStand, keptStopsRevolve, revolveOrder, revolvePair, revolves } from "../lib/film-rooms";
// (a story room's draft, kept in this browser and offered back — FILM_DRAFT_KEEP; the Kids hall's cartoons — KIDS_HALL_CAST)
import { FILM_DRAFT_KEY, dropFilmDraft, filmDraftTitle, kidsHallFaces, packFilmDrafts, putFilmDraft, readFilmDrafts, roomOfHero, switchOn, type FilmDraft, type FilmDrafts } from "../lib/film-rooms";
// (…its owner tag: the board's own pure hash — film-seeds.ts)
import { seedHash } from "../lib/film-seeds";
import { FILM_HOUSE_CSS, FilmHouse, LengthFoot } from "../components/film/HorrorHouse";
// (…and THE HORROR HALL, V2's pieces — handed to the house only for an operator, behind HORROR_HALL_V2)
import { HALL_V2, nameCase, v2CastLine } from "../components/film/HorrorHallV2";
import { SURPRISE_MEMORY, SURPRISE_POOLS, surpriseIdea } from "../lib/surprise-pools";
// THE GENRE HOUSES (film-houses.ts — the owner, 2026-12-06: "interactive hubs similar to horror for all of the themes …
// with a 'special'"): Horror's house, stamped onto a genre room for an operator, its own scene, pieces and sheet
import { genreHouseKeys, houseUp, sceneOf, type SpecialItem } from "../lib/film-houses";
// SHORTS (film-shorts.ts — an operator's, FILM_SHORTS): one punchy clip, a fourth telling in every genre room
import { SHORT_KEY, SHORT_SECONDS, shortCost, shortJob, shortPreview, shortStarters, shortsOn, withShorts, QUICK_ROOM } from "../lib/film-shorts";
import { quickOn, quickTokens } from "../lib/quick-clip";
/** A Short's preview panel (below the room it was picked in): cream, or dark under a dark room or a house; phone-first. */
const SHORT_CSS = `.fs-short{margin:16px;padding:16px;border-radius:18px;background:#FBF7EE;color:#14201A;border:1px solid rgba(12,122,70,.25)}
.fs-short.is-dark{background:#101A14;color:#EEF3EE;border-color:rgba(255,255,255,.14)}
.fs-short h2{margin:0 0 10px;font-size:18px;font-weight:700}
.fs-short dl{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0;font-size:14px;line-height:1.4}
.fs-short dt{font-weight:600;opacity:.75}
.fs-short dd{margin:0}
.fs-short-cost{font-size:12px;opacity:.75;margin:10px 0 0}
.fs-short-err{color:#C0392B;margin:10px 0 0}
.fs-short-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.fs-short-row button{min-height:44px;padding:0 14px;border-radius:14px;border:0;font:inherit;font-weight:600;cursor:pointer;background:rgba(12,122,70,.14);color:inherit}
.fs-short-row .fs-short-go{flex:1 1 160px;background:#0C7A46;color:#fff;font-weight:700}
.fs-short-row button:disabled{opacity:.6;cursor:default}
@media(max-width:420px){.fs-short dl{grid-template-columns:1fr}.fs-short dt{margin-top:4px}}`;
import { GENRE_PARTS } from "../components/film/GenreHouseParts";
import { GENRE_HOUSE_CSS } from "../components/film/genre-house-css";
// "DON'T KNOW" (dont-know.ts — the owner, 2026-12-06: "a 'Don't Know' section … it will push and provide ideas for
// everything"): an operator's, behind DONT_KNOW — its card in the lobby, and each genre house's far door, "Stuck for an idea?"
import { HOUSE_PLATES, wingIdeas } from "../lib/dont-know";
import { readHandoff } from "../lib/idea-route";
import { TELL_FONTS } from "../components/film/TellCovers";
import { TELL_ENGINES, TELL_HANDOFF_KEY, readTell, tellFormat, tellIn, type Tell, tellQuick } from "../lib/narrated-formats";
import { storyHeroOf } from "../lib/film-series";
import { posterOf } from "../lib/story-poster";
import { storyIsStill } from "../lib/story-motion";
import { useSearchParams } from "@remix-run/react";
// (2026-11-26) THE GUIDE BOX's answer — where an idea would be made — and its starters and Found Footage handoff
import { IDEA_HANDOFF_KEY, dealHeroStarters, packHandoff, routeFromRead, routeIdea, type HeroStarter, type IdeaRoute, type IdeaSignals } from "../lib/idea-route";
import { LYRIC_LOOKS, RIGHTS_ASK, RIGHTS_LINE, RIGHTS_NOTE, lyricEtaMinutes, songTitleOf, type LyricLook, type LyricShape, songFileOf } from "../lib/lyric-video";
import { castFromJobPayloads, episodeCardFor, latestEpisode, nextEpisodeCards, sameThing, seriesBriefOf, seriesKeyOf, type NextEpisodeCard, type SeriesBrief } from "../lib/film-series";
import type { StoryToEdit } from "../lib/story-edit";
import { editCarryFor, storyToEdit } from "../lib/story-edit.server";
// (2026-11-23) a story's pictures move — what that takes is said beside Generate
import { storyPicturesOf, type StoryPictures } from "../lib/story-motion";
import { IDEA_MAX } from "../lib/premise-rules";
import { storyMotionOn } from "../lib/story-motion.server";
// (2026-11-23) THE STORY'S OWN CAST: a portrait for every character a story invents — shown, and kept
import { castCardsOf, castToken, keepGuess, placesOf, readCastToken, type StoryCastRef } from "../lib/story-picture";
// (2026-11-24) KEEP IN MY CAST: a story's own character joins the maker's cast — the one character dialog
import { CharacterForge, FORGE_CSS, type ForgeSeed } from "../components/CharacterForge";
import { VOICE_UI_CSS } from "../components/VoicePicker";
// (2026-11-24) LIGHT BY DEFAULT, DARK BY CHOICE: the Movie Maker's dark side is a movie theater (FS_THEATER)
import { themeOf } from "../lib/theme";
import { useTheme } from "../lib/use-theme";
// (2026-11-24) THE SHELL'S OWN DARK — what any page that is dark under the theme mounts while it is dark —
// is shared (lib/theater-shell.ts); this page's own dark rules (FS_THEATER) follow it in the same <style>
import { THEATER_SHELL_CSS } from "../lib/theater-shell";
// (2026-11-25) THE GENRES ARE MOVIE CATEGORIES — each genre's own places for a scene (the page kept three lists
// of its own; there are eleven genres now, and the table is film-genres.ts) — and its starter ideas, dealt
// under the idea box so the writer is never handed nothing (the film kit's StarterNudges)
import { backdropsOf, dealStarters, notesOf, placeFor, placedIdea, placeRoomOf, placeWords, type PlacePick } from "../lib/film-genres";
import { StarterNudges } from "../components/film/StarterNudges";
import { FILM_KIT_CSS } from "../components/film/film-kit-style";
// (2026-11-25) THE SCENE BOARD: an acted film's script as a storyboard you direct (the owner, of the editor it
// replaced: "Scene design also comes across as fucking boring and a chore") — the script grouped into places
// (film-flow.ts: every edit a function of the flat list), a pencil sketch per place, one-tap director's notes
import { WritersRoom } from "../components/film/WritersRoom";
import { RenderRoom } from "../components/film/RenderRoom";
import { SceneBoard, SKETCHES_DRAWN } from "../components/film/SceneBoard";
// (2026-12-02) …and on each sheet the film's REAL opening picture of that place, drawn as its own job after Start and
// filmed from exactly (the owner: "It needs to use the actual scene seeds"; film-seeds.ts — FILM_BOARD_SEEDS)
import { SEED_INTENTS, filmBoardSeedsOn, filmPrintOf, placeKeys, placeOrder, seedsAllowedFor, sheetSeed, staleSeeds, type FilmSeedsState } from "../lib/film-seeds";
// (round 9 — ACTED_ANCHOR_FACES) …and the cast's own faces on it: what is left of a place's redraws, and the places Generate leaves out
import { SEED_NO_LIMIT, SEED_REDRAWS_A_PLACE, seedsSkipOf } from "../lib/film-seeds";
import { boardSeedOf, type BoardSeed } from "../components/film/SceneBoard";
import { namesSaid, placePeople, redrawsLeftSaid, turnedDown, withFaces } from "../components/film/SceneBoard";
import { KNOWN_FOR_MAX, knownForClean } from "../lib/known-for";

import { addCloseUp, addLine, addScene, cycleSpeaker, flowOf, movePlace, parseBeat, removeAngle, removeLine, removePlace, setAngleShot, setLine, setWhere, speakersOf } from "../lib/film-flow";
import { keepSketches, placesForSketch, sketchKey, sketchesFor, unsketched, type SketchPlace } from "../lib/film-sketch";
import { REWRITE_FAILED, applyRewrite, type RewriteTreatment, type RewrittenLine } from "../lib/film-rewrite";
import { SCENE_EDIT_WHAT_MAX, applySceneEdit, debriefOf } from "../lib/scene-edit";
// (2026-11-25) HOW LONG A FILM IS — a slider up to five minutes, with what it will cost (the owner: "The how long
// can be adjusted to a sexy slider allowing up to 5 minutes with estimated final pricing for generations"). Its
// stops, seconds, tokens and render minutes are film-length.ts's: the very numbers both engines hold a film to.
import { LengthSlider } from "../components/film/LengthSlider";
import { filmClock, seenOf, wordlessSeconds } from "../lib/film-flow";
import { ACTED_CLIP_SECONDS, heldSeconds, heldShotsFor, heldStops, lengthStops, maxShots, oneTakeMinutes, renderMinutes, scriptParts, secondsFor, tokensFor, type FilmWay } from "../lib/film-length";
// (the sixth film, 2026-12-01: the board's total is the engine's own sum of the script — every shot as it is cut)
import { filmSeconds, grammarOn, lengthFitOn } from "../lib/acted-grammar";
// (…and only where the engine fits the length at all: a photographed acted film with the beats — ACTED_STAGING=off, none)
import { grammarFor } from "../lib/acted-grammar";
// (round 6, the eighth film: the figure a script NAMES is its thing, never a talking row — scriptThing; ACTED_NAMED_FIGURE=old: as before)
import { namedFigure, namedFigureOn } from "../lib/acted-grammar";
// (2026-11-25) a told story over still pictures is priced as the cheapest rung — PicturesPick, under the Length slider
import { footageOpenFrom } from "../lib/footage-mode";
import { priceWay, rateFor, tokensAt, filmQuote, filmPricedFrom, NARRATOR_PACE, toldSecondsHeld, toldPerFor, toldScenesFor, toldSecondStops } from "../lib/film-length";
/** film-length.ts's own filmQuote, by another name: the page's component asks through one that knows the story's engine. */
const filmQuoteAsIs = filmQuote;
import { engineOfferedTo, engineRate, priceEngineOfJob, REF_ENGINES, STORY_ENGINES, storyEngineFor, storyEngineRate } from "../lib/film-engine-costs";
import { storyToggleEngines } from "../lib/film-engine-costs";
// (2026-12-14 — lean-fallback.ts: a film the lean path will not make is priced at Kling 3, on the page and in the action alike)
import { priceEngineOfFilm, madeLean } from "../lib/lean-fallback";
import { leanCustomAllowed, leanCustomMode, leanMode, oneTake, priceEnvOf } from "../lib/lean-scenes";
import { ownFigureReady } from "../lib/take-elements";
import { soapImg } from "../lib/soap-cast";
import { isSoapStar, soapFilmLook, soapFilmStars, soapInFilms, soapStarId, soapStarWorld } from "../lib/soap-film-cast";
import { PLACE_WORDS_MAX, sungFilmMinutes } from "../lib/film-length";
// (2026-11-26) …and how its still pictures move — CameraPick, under Still, and on each picture of the storyboard
import { STILL_CAMERAS, STILL_CAMERA_NAMES, stillCameraOf, type StillCamera } from "../lib/story-motion";

// (theme-color: in the DARK theme the Movie Maker is a theater — FS_THEATER, at the foot of this file — and
//  a phone's own bar goes dark with it instead of framing it in white. The shell's loader knows the theme.)
export const links: LinksFunction = () => [{ rel: "stylesheet", href: TELL_FONTS }];
export const meta: MetaFunction = ({ matches }) => {
  const shell = matches.find((m) => m.id === "routes/web")?.data as { theme?: unknown } | undefined;
  return [{ title: "Movie Maker · EasyMode" }, ...(themeOf(shell?.theme) === "dark" ? [{ name: "theme-color", content: "#0A1C13" }] : [])];
};

// THE SCENE BOARD'S TWO ASKS CHANGE NOTHING THE PAGE LOADED (2026-11-25, review of the scene board). A sketch
// and a director's note are answered with a picture address and a scene's lines; no token, film, cast or
// product moves. But every answer to a fetcher re-ran this whole loader (the catalogue, the gallery, the cast,
// the voices, the Archive's stories and their jobs) — and the sketches are asked for BY THEMSELVES, a second
// after every script and every renamed place. Those two do not reload the page's data; everything else does.
// (…and the guide box's reading of an idea — asked each time the member stops typing — never reloads the page)
// (…nor do the board's real scene pictures: asking for them, and asking how they are coming on — every few seconds while
//  they are drawn — film-seeds.ts → SEED_INTENTS)
const BOARD_INTENTS = new Set(["sketchFilmScenes", "rewriteFilmScene", "readIdea", "drawFilmSeeds", "filmSeedsState"]);
// (…nor does asking how a script is coming on — script-jobs.server.ts: every few seconds while it is written)
BOARD_INTENTS.add(SCRIPT_STATE_INTENT);
// (…nor does stepping through a door or back to the lobby — ?room= alone changed, film-rooms.ts → roomStepOnly: the room
//  is already on the page)
export const shouldRevalidate: ShouldRevalidateFunction = ({ formData, formMethod, currentUrl, nextUrl, defaultShouldRevalidate }) =>
  !formMethod && roomStepOnly(currentUrl, nextUrl) ? false :
  BOARD_INTENTS.has(String(formData?.get("intent") || "")) ? false : defaultShouldRevalidate;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  const { LIVE_FILM_TEMPLATES, FILM_TEMPLATES, NARRATABLE_KEYS, GENRES, PROPS, NARRATED_MIN_SCENES, NARRATED_MAX_SCENES, NARRATED_DEFAULT_SCENES } = await import("../lib/film-engine.server");
  // THE ANIME STYLES ARE AN OPERATOR'S (anime-styles.ts → a `drawn` template; the Anime shelf, film-heroes.ts). Films are
  // free while they are being finished (plan-config.ts → FILM_BASE), so every anime story is the house's cost — and the
  // owner has neither priced anime nor looked at a live one yet: operators only until he has (the Lyric Video's and Found
  // Footage's pattern). A page that is not offered a drawn template has no anime hero (heroesFor needs the template), so
  // no Anime shelf, no anime Next episode and no anime story to edit; the action refuses one besides.
  const offered = (t: { drawn?: boolean } | undefined) => !t?.drawn || isAdminEmail(account.email);
  const templates = LIVE_FILM_TEMPLATES.filter(offered).map((t) => ({
    key: t.key, name: t.name, brief: t.brief, defaultScenes: t.defaultScenes, minScenes: t.minScenes, maxScenes: t.maxScenes, needsProduct: !!t.needsProduct, dialogue: !!t.dialogue, lipSyncSinger: !!t.lipSyncSinger, cartoon: !!t.cartoon, sung: !!t.sung, drawn: !!t.drawn, sing: !!t.sing,
  }));
  const narratable = NARRATABLE_KEYS.filter((k) => offered(FILM_TEMPLATES[k]));
  const genres = Object.entries(GENRES).map(([key, g]) => ({ key, label: g.label }));
  // name = the label with its leading emoji stripped ("🐯 Tiger" -> "Tiger"); the picker shows a real
  // generated photo (/propimg/:key) + this clean name instead of an emoji.
  const props = Object.entries(PROPS).map(([key, p]) => ({ key, label: p.label, name: p.label.replace(/^[^\p{L}]+/u, "").trim() || p.label }));
  // The merchant's own catalogue — only products WITH a photo can seed a skit.
  const products = (await db.catalogProduct.findMany({
    where: { shopId: shop.id, imageUrl: { not: null } },
    orderBy: { position: "asc" },
    take: 80,
    select: { title: true, imageUrl: true, description: true },
  })).map((p) => ({ title: p.title, imageUrl: p.imageUrl as string, description: (p.description || "").slice(0, 300) }));
  // The merchant's own Creator-made images — any one can seed a storyboard shot.
  // (The breakthrough path: animating a frame you already made keeps the staging
  // locked in and sidesteps text-to-image refusals on tricky content.)
  const origin = externalOrigin(request);
  const gallery = (await db.asset.findMany({
    where: { shopId: shop.id, type: "IMAGE_AD", status: { not: "FAILED" } },
    orderBy: { createdAt: "desc" },
    take: 24,
    select: { id: true, title: true, bodyJson: true },
  })).map((a) => {
    let url = "";
    try { const b = JSON.parse(a.bodyJson || "{}") as { imageUrl?: string; url?: string }; url = b.imageUrl || b.url || ""; } catch { /* ignore */ }
    if (!url) return null;
    const abs = /^https?:\/\//.test(url) ? url : origin + (url.startsWith("/") ? url : "/" + url);
    return { id: a.id, title: (a.title || "").slice(0, 80), url: abs };
  }).filter((x): x is { id: string; title: string; url: string } => !!x).slice(0, 18);
  // The merchant's PRESENTER ROSTER (same faces as /web/presenters) — any one can be
  // cast as a character's locked face in a dialogue film. Their forged customs first,
  // then the premium-voiced built-in presenters.
  const { customCastFor, stockVoicesFor, favouritesFor } = await import("../lib/custom-avatars.server");
  const custom = await customCastFor(shop.id);
  // the presenters and characters this shop starred (Presenters → ☆) lead the roster
  const favs = await favouritesFor(shop.id);
  // A stock presenter the shop gave a voice of its own (Presenters → open one → Voice) brings that
  // voice into the part, exactly like a custom presenter does; otherwise the film auto-casts a voice.
  const stockVoice = await stockVoicesFor(shop.id);
  // `kind` — a person, or one of the stock CHARACTERS (cartoon characters, monsters). The characters
  // are offered only where a character belongs: the cast step of the story formats (see rosterFor).
  // `sing` — can this one be given a FEATURED VERSE in a music video (sing part of the song in their own
  // voice)? A built-in presenter can: they were cast with a voice. One of the shop's own can if a voice
  // was picked for them. Only a yes/no goes to the page — WHICH voice is decided on the server when the
  // video is made (mv-voices.server.ts).
  const { builtInCanSing } = await import("../lib/mv-voices.server");
  // the looks saved for this shop's presenters (outfits made in the wardrobe, here or on another device)
  const { avatarLooksFor } = await import("../lib/avatar-looks.server");
  const savedLooks = await avatarLooksFor(shop.id);
  // the shop's own cloned voices ("My voices") — offered in the cast's voice menu above the stock ones
  const myVoices = await (await import("../lib/voice-clone.server")).shopVoiceClones(shop.id);
  // THE ID CARD of each built-in face (app/components/CastIdCard.tsx): what the Presenters section's card
  // says, from the same source — the cast's own record, the voice the shop gave them, their kit. Text and
  // counts only: no pictures but the cut-out, and of the turning figure only where its frames are (they
  // load when a card is shown, never before). A face the shop made itself has no card here.
  const cardOf = (a: Avatar): (Omit<CastCardSource, "id" | "name" | "kind" | "custom" | "signature"> & { signature: boolean; cut: string | null; spin: Spin | null }) => {
    const vid = stockVoice[a.id] || a.voiceId || "";
    const own = myVoices.find((v) => v.voiceId === vid);
    const outfits = Math.min(OUTFITS.length, stockLooks(a.id));
    return {
      vibe: a.vibe, about: castSentence(a.desc), age: castAgeText(a.desc), energy: a.energy,
      voice: own ? own.label : characterVoice(vid)?.label || AVATAR_VOICES.find((v) => v.id === vid)?.label || "",
      voiceOwn: !!own, signature: DESIGNED_VOICES.has(a.id),
      outfits: outfits + (savedLooks[a.id] || []).length,
      has3d: Array.from({ length: outfits }, (_, v) => stockSpin(a.id, v)).some(Boolean),
      cut: stockCut(a.id, 0), spin: stockSpin(a.id, 0),
    };
  };
  // THE SHOP'S OWN FACES STAND AS THEMSELVES (the owner, 2026-12-03, of a face of his own shown on a stock body in
  // a hall: "it needs to cycle through avatars foreal when you change them"). A presenter the shop made has a kit of
  // its own — the full-body turn its creation paid for — and a room's hall stands THAT figure, as it does the stock
  // cast's. Read only: nothing is built or charged from here. `OWN_FIGURES=off` is the hall as it was.
  const ownFigure = (c: (typeof custom)[number]): Spin | null => {
    if (process.env.OWN_FIGURES === "off" || c.status !== "ready") return null;
    const s = c.spins.find((x) => x.look === 0);
    return s && s.state === "ready" ? customSpin(c.rowId, { n: s.frames, w: s.frameW, h: s.frameH, dir: s.dir }, 0, s.updatedAt.getTime()) : null;
  };
  const roster = favouritesFirst([
    ...custom.filter((c) => !!c.img && c.status !== "failed").map((c) => ({ id: c.id, name: c.name, img: c.img, figure: ownFigure(c), custom: true, gender: c.gender === "f" ? "f" : "m", voiceId: c.voiceId || null, sing: !!c.voiceId && !isCharacterVoice(c.voiceId), kind: (c.kind || "person") as "person" | "cartoon" | "monster", look: lookWithMotion(c.desc, c.motion, 220), card: null })),
    ...LIVE_AVATARS.map((a) => ({ id: a.id, name: a.name, img: avatarImg(a.id, 0), figure: null as Spin | null, custom: false, gender: a.gender, voiceId: stockVoice[a.id] || null, sing: builtInCanSing(a), kind: "person" as const, look: (a.desc || "").slice(0, 220), card: cardOf(a) })),
    // (the stock characters every member has — and, for the admin account alone until STOCK_PREVIEW_PUBLIC is flipped,
    //  the preview ones after them: more horror creatures for the monster's place, and the legends. stock-characters.ts)
    ...stockCharactersFor(isAdminEmail(account.email)).map((a) => ({ id: a.id, name: a.name, img: avatarImg(a.id, 0), figure: null as Spin | null, custom: false, gender: a.gender, voiceId: stockVoice[a.id] || a.voiceId || null, sing: false, kind: (a.kind || "person") as "person" | "cartoon" | "monster", look: (a.desc || "").slice(0, 220), card: cardOf(a) })),
  ], favs).slice(0, 70);
  // SOAP ACTORS IN ACTED FILMS (soap-film-cast.ts — the owner, 2026-12-29: "Animal cast is compatible with acted cast"): each
  // grown shelf actor with a 3D turn, after everyone else and past the cap. Open to everyone (SOAP_IN_FILMS, "on" by default). They are
  // offered in ONE place, the picker of an acted, photographed film (the page: `pickRoster`) — never recommended, never dealt.
  const soapStars = soapInFilms(isAdminEmail(account.email)) ? soapFilmStars((kit) => !!stockSpin(kit)).map((a) => ({ id: soapStarId(a.id), name: a.name, img: soapImg(a), figure: stockSpin(soapStarId(a.id)), custom: false, gender: a.sex === "f" ? "f" : "m", voiceId: null as string | null, sing: false, kind: "person" as "person" | "cartoon" | "monster", look: soapFilmLook(a), card: null })) : [];
  roster.push(...soapStars);
  // NEXT EPISODE (film-series.ts): this shop's most recent finished STORY films — one per series, by its
  // latest episode — each with what its next episode is set up as. (Only this shop's own films.)
  const storyFilms = await db.asset.findMany({
    where: { shopId: shop.id, type: "VIDEO_AD", status: { not: "FAILED" }, OR: [{ metaJson: { contains: '"kind":"narrated"' } }, { metaJson: { contains: '"kind":"testmovie"' } }] },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, title: true, metaJson: true, bodyJson: true, createdAt: true },
  });
  const nextEpisodes = nextEpisodeCards(storyFilms, 3);
  // A FILM MADE BEFORE FILMS KEPT THEIR CAST (film-series.ts → castFromJobPayloads) opened its next episode
  // with nobody cast, so episode 2 was played by invented faces. The job that rendered it still holds who
  // the maker picked: this shop's own finished render jobs from the minutes around the film's creation.
  // Read-only, at most three small lookups, and only for those older films; any miss leaves it as it was.
  type StoryFilm = (typeof storyFilms)[number];
  const castBack = async (card: NextEpisodeCard, films: StoryFilm[]) => {
    if (card.setup.cast.length) return;
    const film = films.find((r) => r.id === card.from);
    if (!film) return;
    try {
      const at = film.createdAt.getTime();
      const jobs = await db.job.findMany({
        where: { shopId: shop.id, type: "GENERATE_VIDEO_AD", status: "COMPLETED", processedAt: { gte: new Date(at - 2 * 60_000), lte: new Date(at + 10 * 60_000) } },
        select: { payload: true },
        take: 6,
      });
      card.setup.cast = castFromJobPayloads(film, jobs.map((j) => j.payload));
    } catch { /* nobody cast, as before */ }
  };
  for (const card of nextEpisodes) await castBack(card, storyFilms);
  // "NEXT EPISODE", ASKED FROM A FILM ITSELF — the Archive viewer's button lands here with ?episode=<that
  // film's id> (film-series.ts → episodeCardFor). The card opened is the one for the LATEST episode of
  // that film's series, so asking from episode 1 when episode 2 exists makes episode 3. Only this shop's
  // own films are ever read; an id that is not one of them opens the page as usual.
  let openEpisode: NextEpisodeCard | null = null;
  const askedEpisode = (new URL(request.url).searchParams.get("episode") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  if (askedEpisode) {
    let rows: StoryFilm[] = storyFilms;
    if (!rows.some((r) => r.id === askedEpisode)) {
      // older than the newest thirty: the film itself, and whatever later episodes its series has
      const pick = { id: true, title: true, metaJson: true, bodyJson: true, createdAt: true } as const;
      const one = await db.asset.findFirst({ where: { id: askedEpisode, shopId: shop.id, type: "VIDEO_AD", status: { not: "FAILED" } }, select: pick });
      if (one) {
        const later = await db.asset.findMany({
          where: { shopId: shop.id, type: "VIDEO_AD", status: { not: "FAILED" }, id: { not: one.id }, metaJson: { contains: `"id":"${seriesKeyOf(one).replace(/[^A-Za-z0-9_-]/g, "")}"` } },
          orderBy: { createdAt: "desc" }, take: 12, select: pick,
        });
        rows = [...later, one];
      }
    }
    openEpisode = episodeCardFor(askedEpisode, rows);
    if (openEpisode) await castBack(openEpisode, rows);
  }
  // "EDIT STORY", ASKED FROM A FINISHED NARRATED STORY — the Archive viewer's button lands here with
  // ?edit=<its id> (story-edit.ts). The storyboard is handed that story's words and the pictures it was
  // made with; only this shop's own stories are ever read, and an id that is not one opens the page as usual.
  let openStory: StoryToEdit | null = null;
  const askedEdit = (new URL(request.url).searchParams.get("edit") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  if (askedEdit && !openEpisode) { try { openStory = await storyToEdit(shop.id, askedEdit, shop.contentLang); } catch { openStory = null; } }
  // "MAKE THE VIDEO" on a song in the Archive (?song=<its id> — mv-own-song.server.ts): this shop's own song, or the page as usual
  const askedSong = (new URL(request.url).searchParams.get("song") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  const openSong = askedSong ? await (await import("../lib/mv-own-song.server")).songToOpen(shop.id, askedSong).catch(() => null) : null;
  // THE HOUSE's shelf of tapes ("Your films" — film-rooms.ts → shelfFilms): this shop's newest films of a room that is
  // drawn as a house (Horror), read off the story films ALREADY loaded above for "Next episode". No query of its own.
  const jsonOf = (raw: string | null): Record<string, unknown> => { try { const v: unknown = JSON.parse(raw || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {}; } catch { return {}; } };
  // THE GENRE HOUSES (film-houses.ts): an operator's only, while FILM_GENRE_HOUSES is not "off" ("drama,comedy" names
  // only those) — a member is never stamped one, and their page is what it was. Their shelves come off the same rows.
  const genreHouses = genreHouseKeys(process.env.FILM_GENRE_HOUSES, true); // (every member since 2026-12-09 — the owner: "all changes we made need to go live")
  const roomFilms = shelfFilms(storyFilms.map((r) => {
    const hero = storyHeroOf(r.metaJson);
    return { id: r.id, title: r.title, tmpl: hero?.tmpl ?? null, video: String(jsonOf(r.bodyJson).videoUrl || ""), poster: posterOf(r.metaJson), told: hero?.told === "acted" ? ("acted" as const) : storyIsStill(jsonOf(r.metaJson)) ? ("still" as const) : ("told" as const) };
  }), 6, genreHouses);
  return json({
    // what each of the shop's own creatures is KNOWN FOR, as saved on its row (KnownForBox)
    customKnown: Object.fromEntries(custom.filter((c) => c.knownFor?.length).map((c) => [c.id, c.knownFor!])) as Record<string, string[]>,
    tokens: tokensRemainingLive(shop.activePlan),
    roster,
    nextEpisodes,
    roomFilms,
    genreHouses,
    // …and their SPECIALS behind the left door (FILM_SPECIALS=off: the door is photograph only) — an operator's too
    genreSpecials: switchOn(process.env.FILM_SPECIALS),
    // "DON'T KNOW" (dont-know.ts, web.ideas.tsx): its card at the head of the lobby, and each genre house's far door —
    // an operator's, behind DONT_KNOW, as its page is
    dontKnow: switchOn(process.env.DONT_KNOW),
    // THE HORROR HALL, V2 (components/film/HorrorHallV2.tsx — the owner, 2026-12-08: expand "the og one" with the best of
    // the mock-ups): an operator's, while HORROR_HALL_V2 is not "off" — a member's Horror house is what it was, to the byte
    horrorHallV2: switchOn(process.env.HORROR_HALL_V2),
    // THE MUSIC VIDEO PAGE (components/film/MusicPage.tsx — the owner, 2027-01-01: "Just ship it but be prepared to revert if needed"):
    // MUSIC_PAGE=off on the server puts the old Music room back for everybody; ?page=old shows it to one visitor
    musicPage: switchOn(process.env.MUSIC_PAGE) && new URL(request.url).searchParams.get("page") !== "old",
    openEpisode,
    openStory,
    savedLooks,
    // A TRIAL, for the owner's account only (the owner, 2026-11-22: "test monsters in a music video"): a
    // monster can be cast as a music video's star or co-star. Nobody else is offered them there until a
    // finished video has been watched — the music video was built around a real-looking singer.
    mvCreatures: isAdminEmail(account.email),
    // THE LYRIC VIDEO (lyric-video.ts): operators only until the owner sets a price (api.lyric-video.tsx says so too)
    lyricVideo: isAdminEmail(account.email),
    // FOUND FOOTAGE's door (its builder, web.found-footage.tsx, is operators-only too — it 404s for anyone else)
    // (found footage: admins only until FOUND_FOOTAGE_OPEN=on — footage-mode.ts → footageOpenFrom)
    foundFootage: isAdminEmail(account.email) || footageOpenFrom(process.env.FOUND_FOOTAGE_OPEN),
    // SHORTS (film-shorts.ts): the Short card in every genre room — an operator's, while FILM_SHORTS is not "off"
    filmShorts: shortsOn(process.env, isAdminEmail(account.email)),
    // QUICK CLIPS (the home's phone) are everyone's since 2026-12-22, at a price (quick-clip.ts → quickTokens)
    quickClips: quickOn(process.env), quickFree: isAdminEmail(account.email),
    // THE ENGINE, A REAL CHOICE (film-engine-choice.ts — FILM_ENGINE_CHOICE: an operator's unless "on"; "off": nobody)
    engineChoice: engineChoiceOffered(filmEngineChoiceMode(process.env), isAdminEmail(account.email)),
    // AN ENGINE WHOSE COST IS NOT VERIFIED (film-engine-costs.ts → engineOfferedTo: Veo today) is an operator's only
    unverifiedEngines: engineOfferedTo("veo", isAdminEmail(account.email)),
    // THE ENGINE A TOLD STORY MOVES ON (film-engine-costs.ts → storyEngineFor): an operator's switch, film by film — the list
    // is empty for every other account, whose stories move on the default (storyEngineDefault, below: Kling 4)
    storyEngines: isAdminEmail(account.email) ? STORY_ENGINES.map((e) => ({ id: e.id, name: `${REF_ENGINES[e.key].name} ${e.resolution}`, rate: storyEngineRate(e) })) : [],
    storyEngineDefault: storyEngineFor({ admin: isAdminEmail(account.email), env: process.env })?.id || "",
    // …and THE TOGGLE on the story's Length step (film-engine-costs.ts → storyToggleEngines): Kling 4 | Seedance 2.5 · premium,
    // where STORY_ENGINE_TOGGLE offers it (unset: operators only, until the owner has seen it)
    storyEngineChips: storyToggleEngines(process.env, isAdminEmail(account.email)).map((e) => ({ id: e.id, key: e.key, resolution: e.resolution })),
    // (ACTED_LEAN, as the action prices with it — lean-fallback.ts → priceEngineOfFilm)
    leanMode: leanMode(process.env),
    leanAdmin: isAdminEmail(account.email),
    // (…and the switches the price reads, for the page's own sum of a written script — a browser has no process.env, and what
    //  the page quotes must be what the action takes: lean-scenes.ts → priceEnvOf, leanRunSeconds)
    leanPriceEnv: priceEnvOf(process.env),
    // (ONE TAKE — lean-scenes.ts → oneTake: the render time is said a take at a time, about seven minutes each)
    leanOneTake: oneTake(process.env),
    // (LEAN_CUSTOM — the maker's own avatars with a turnaround ready go to Kling 4 as elements: lean-scenes.ts → leanCastOf)
    leanCustom: leanCustomMode(process.env),
    // (…and the soap actors offered above: figures by their own turn — own-elements.server.ts → soapFigureFaces)
    ownFigures: [...custom.filter((c) => c.img && ownFigureReady(c, process.env)).map((c) => c.img.split(/[?#]/)[0]), ...soapStars.map((a) => a.img.split(/[?#]/)[0])],
    // THE WAY A LINK OPENS ON (?way=still|told|acted|anime|kids|sung|cam — film-heroes.ts → wayParamOf): read here so the
    // first paint is already right; a way this account is not offered falls back to the Story on the page
    openWay: wayParamOf(new URL(request.url).searchParams.get("way")),
    // THE LOBBY AND THE ROOMS (film-rooms.ts, 2026-11-29): the home's front layer — a door per room, the room behind it.
    // FILM_HUBS=off is its switch: the home is the rows it was (the old home's code is all still here, untouched)
    filmHubs: (process.env.FILM_HUBS || "").trim().toLowerCase() !== "off",
    // the day the guide box's three starters are dealt by — the server's, so the page never deals them twice
    day: Math.floor(Date.now() / 86_400_000),
    hasPlan: !!shop.activePlan?.active,
    openSong,
    trialing: planTrialing(shop.activePlan),
    canFilm: capabilitiesFor(shop.activePlan).has("creatorvideo"),
    outputLang: normalizeContentLang(shop.contentLang),
    templates,
    genres,
    props,
    products,
    gallery,
    voices: AVATAR_VOICES.map((v) => ({ id: v.id, label: v.label, blurb: v.blurb, gender: v.gender })),
    myVoices,
    perScene: FILM_PER_SCENE,
    base: FILM_BASE,
    // THE PRICE IS ON (2026-12-09): the page quotes filmQuote — what the action charges — unless FILM_PRICED=off
    // (OPERATORS TEST FOR FREE — 2026-12-09: the owner asked for accuracy testing, and an admin wallet paying for its own
    //  tests only ran dry and stopped the tests; the provider bill is the same either way. Customers always pay.)
    filmPriced: filmPricedFrom(process.env.FILM_PRICED) && !isAdminEmail(account.email),
    // NARRATED stories: which formats can be told by a narrator, and how long one may be — the engine's own limits
    // (3 to 32 scenes, five minutes: film-length.ts; it was 12 until 2026-11-25), so a next episode or a story
    // opened to edit keeps the length it has
    // (…of those this account is offered: an anime style is an operator's — `offered`, above)
    narratable,
    narratedScenes: { min: NARRATED_MIN_SCENES, max: NARRATED_MAX_SCENES, def: NARRATED_DEFAULT_SCENES },
    // a story's pictures move (story-motion.ts) — the estimate beside Generate says what that takes
    storyMotion: storyMotionOn(),
    // the script board's total is the ENGINE's own sum (acted-grammar.ts → filmSeconds) — ACTED_LENGTH_FIT=off: as it was
    lengthFit: grammarOn() && lengthFitOn() && grammarFor({ dialogue: true }).beats,
    // the figure a script NAMES ("figure" + its own cast line) is the film's thing first (scriptThing) — ACTED_NAMED_FIGURE=old,
    // or ACTED_GRAMMAR=off: found as before
    namedFigure: grammarOn() && namedFigureOn(),
    // THE BOARD'S REAL SCENE PICTURES (film-seeds.ts — FILM_BOARD_SEEDS=off: the board is the plain sheet, nothing is drawn)
    boardSeeds: filmBoardSeedsOn(),
    // …and the CAST'S OWN FACES on it (ACTED_ANCHOR_FACES, round 9 — acted-picture.ts): "Not them? Redraw" on every picture,
    // the engine's own doubt, the cast's photos under the big view. =off: the board it was
    anchorFaces: (await import("../lib/acted-picture")).anchorFacesOn(),
    // A STORY ROOM'S DRAFT IS KEPT in this browser and offered back after a reload (film-rooms.ts → FILM_DRAFT_KEY) —
    // FILM_DRAFT_KEEP=off: nothing is kept, read or offered, as it was
    filmDraftKeep: switchOn(process.env.FILM_DRAFT_KEEP),
    // …each draft tagged with whose it is — an opaque hash of the shop, never its id (film-rooms.ts → FilmDraft.owner): a
    // browser two shops share never offers one the other's script (the repair of round 11)
    filmDraftOwner: seedHash(`film-draft:${shop.id}`),
    // THE KIDS HALL shows the stock cartoons, or no faces (film-rooms.ts → kidsHallFaces) — KIDS_HALL_CAST=off: the stock
    // people, as it was
    kidsHallCast: switchOn(process.env.KIDS_HALL_CAST),
    defaultNarrator: (await import("../lib/narrated-story.server")).DEFAULT_NARRATOR,
  });
};

// Parse the merchant's custom props (AI-made or their own photos) from a form field: [{key,label,img}].
// Only http(s) image URLs, capped at 6 — so a malformed field can never inject anything odd downstream.
function parseCustomProps(raw: string | null): Array<{ key: string; label: string; img: string }> {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((c) => c && typeof c.key === "string" && typeof c.img === "string" && /^https?:\/\//i.test(c.img))
      .map((c) => ({ key: String(c.key).slice(0, 48), label: String(c.label || "prop").slice(0, 60), img: String(c.img).slice(0, 2000) }))
      .slice(0, 6);
  } catch { return []; }
}
// Extra cast members (beyond the lead artist) sent from the Music Video builder. Images may be
// relative roster paths OR absolute uploads; the pipeline's abs() resolves them. Cap at 2 (3-ref limit).
function parseCastExtra(raw: string | null): Array<{ img: string; name: string }> | undefined {
  if (!raw) return undefined;
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return undefined;
    const out = arr
      .filter((m) => m && typeof m.img === "string" && m.img.trim())
      .map((m) => ({ img: String(m.img).slice(0, 2000), name: String(m.name || "").slice(0, 40) }))
      .slice(0, 2); // 1 star + 2 co-stars = the 3-ref compositing max; more breaks the render
    return out.length ? out : undefined;
  } catch { return undefined; }
}

/** A FEATURED VERSE (Music Video): the co-stars who sing a verse of their own, by NAME. Two at most.
 *  (Only who — the voice each sings in is decided on the server: mv-voices.server.ts.) */
function parseFeature(raw: string | null): Array<{ name: string }> {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x) => x && typeof x.name === "string" && x.name.trim())
      .map((x) => ({ name: String(x.name).trim().slice(0, 40) }))
      .slice(0, 2);
  } catch { return []; }
}

/** Per-scene cast (owner edit): scene index → the cast IMAGES featured in that scene. */
function parseCastForScene(raw: string | null): Record<number, string[]> | undefined {
  if (!raw) return undefined;
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== "object") return undefined;
    const out: Record<number, string[]> = {};
    for (const k of Object.keys(o)) {
      const n = parseInt(k, 10);
      if (!Number.isFinite(n)) continue;
      out[n] = Array.isArray(o[k]) ? o[k].filter((x: unknown) => typeof x === "string").map((x: string) => x.slice(0, 2000)).slice(0, 3) : [];
    }
    return Object.keys(out).length ? out : undefined;
  } catch { return undefined; }
}

/** Wardrobe (owner edit): cast member IMG → an outfit description. */
function parseOutfits(raw: string | null): Record<string, string> | undefined {
  if (!raw) return undefined;
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== "object") return undefined;
    const out: Record<string, string> = {};
    for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === "string" && v.trim()) out[k.slice(0, 2000)] = v.trim().slice(0, 160); }
    return Object.keys(out).length ? out : undefined;
  } catch { return undefined; }
}

/** The approved PICTURE of each picked outfit (cast member img → the picture of them wearing it), as the
 *  wardrobe row made it — they are styled from it, so the look that was tapped is the look that is worn.
 *  Only pictures on our own render disk count: whatever host an address names, it is read as a site path
 *  under /renders/, so nothing else can be fetched through it. At most four (a star and their co-stars). */
/** WHO IS IN A SCENE NOW, by name — sent by the scene's Cast editor so the scene's words can follow its
 *  cast (mv-recast.ts). A short list of short names, whatever was sent; anything else is no list at all. */
function parseSceneWho(raw: string | null): Recast | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as { names?: unknown; lead?: unknown; wasLead?: unknown; beside?: unknown } | null;
    if (!o || typeof o !== "object") return null;
    const nm = (v: unknown): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 40) : "");
    const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(nm).filter(Boolean).slice(0, 6) : []);
    const names = list(o.names);
    return names.length ? { names, lead: nm(o.lead), wasLead: nm(o.wasLead), beside: list(o.beside) } : null;
  } catch { return null; }
}

function parseOutfitImgs(raw: string | null): Record<string, string> | undefined {
  if (!raw) return undefined;
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== "object") return undefined;
    const out: Record<string, string> = {};
    for (const k of Object.keys(o).slice(0, 4)) {
      const v = o[k];
      if (typeof v !== "string") continue;
      let p = "";
      try { p = new URL(v.trim(), "https://site.invalid").pathname; } catch { continue; }
      if (/^\/renders\/[\w.-]+\.(?:jpe?g|png|webp)$/i.test(p)) out[k.slice(0, 2000)] = p;
    }
    return Object.keys(out).length ? out : undefined;
  } catch { return undefined; }
}

/** The cast the maker PICKED for a story (before a word was written): who they are, their picture, what
 *  kind of character they are and what they look like. At most 4; a face must be a site path or http(s).
 *  (2026-11-25) …and the film's THING, when a Horror film's monster was picked in its own row: `role: "threat"`
 *  (dialogue-cast.ts → castRoleOf; one at most — pickedAsCast and castThreat take the first). */
type StoryCastIn = { name: string; faceUrl: string | null; kind: "person" | "cartoon" | "monster"; look: string; voiceId: string | null; role?: CastRole; /** what a creature is KNOWN FOR, as the member left it (the owner 12-17) */ knownFor?: string[] };
function parseStoryCast(raw: string | null): StoryCastIn[] {
  if (!raw) return [];
  try {
    const a = JSON.parse(raw);
    if (!Array.isArray(a)) return [];
    return a
      .filter((x) => x && typeof x.name === "string" && x.name.trim())
      .map((x) => {
        const face = typeof x.faceUrl === "string" && /^(https?:\/\/|\/)/i.test(x.faceUrl.trim()) ? x.faceUrl.trim().slice(0, 2000) : null;
        const kind: StoryCastIn["kind"] = x.kind === "cartoon" || x.kind === "monster" ? x.kind : "person";
        const knownFor = Array.isArray(x.knownFor) ? x.knownFor.filter((k: unknown) => typeof k === "string" && k.trim()).map((k: string) => k.replace(/\s+/g, " ").trim().slice(0, KNOWN_FOR_MAX)).slice(0, 3) : [];
        return { name: String(x.name).trim().slice(0, 40), faceUrl: face, kind, look: typeof x.look === "string" ? x.look.replace(/\s+/g, " ").trim().slice(0, 220) : "", voiceId: typeof x.voiceId === "string" && x.voiceId ? x.voiceId.slice(0, 80) : null, ...castRoleOf(x), ...(knownFor.length ? { knownFor } : {}) };
      })
      .slice(0, 4);
  } catch { return []; }
}

/** NEXT EPISODE (film-series.ts): the series a story continues, from the film it was started from. The
 *  page sends only that film's id; everything else — the series, the episode number, the recap — is read
 *  here from the film's own row, and ONLY from this shop's own films. A film that has been deleted (or is
 *  another shop's, or another format's) means no series: an ordinary new film. */
async function seriesBriefFor(shopId: string, fromId: string, want: { template: string; narrated: boolean }): Promise<{ brief: SeriesBrief; /** the last episode's own cast, as a token (story-picture.ts) — "" when it kept none */ ownCast: string; /** the faces of whoever its writer invented (treatment.faces, figureStock), by figureId */ figures: { faces: Record<string, string>; figureStock: Record<string, string>; /** the idea's own monster, as it was made */ ownThing: { name: string; look: string } | null } } | null> {
  const id = (fromId || "").trim().slice(0, 64);
  if (!id) return null;
  const pick = { id: true, title: true, metaJson: true, bodyJson: true } as const;
  const prev = await db.asset.findFirst({ where: { id, shopId, type: "VIDEO_AD" }, select: pick });
  if (!prev) return null;
  // (THE SERIES' OWN CAST: the characters the last episode invented come back with the portraits they were
  //  drawn from, so episode 2's watchman is episode 1's — read from that film's own row, never the page)
  // A SERIES NEVER FORKS. The page names the series' latest episode — but if an older one is named (a stale
  // tab, a hand-made request), the episode still continues from the LATEST finished one (film-series.ts →
  // latestEpisode). Only this shop's own films; a failed lookup continues from the film that was named.
  let from = prev;
  try {
    const later = await db.asset.findMany({
      where: { shopId, type: "VIDEO_AD", status: { not: "FAILED" }, id: { not: prev.id }, metaJson: { contains: `"id":"${seriesKeyOf(prev).replace(/[^A-Za-z0-9_-]/g, "")}"` } },
      orderBy: { createdAt: "desc" }, take: 12, select: pick,
    });
    from = latestEpisode(prev, [...later, prev]);
  } catch { /* continue from the film that was named */ }
  const brief = seriesBriefOf(from, want);
  // (THE SAME FACES — 12-23: Ali and Sara were invented for episode one; they are the same two children in episode two)
  const kept = (() => { try { const tr = (JSON.parse(from.bodyJson || "{}") as { treatment?: { faces?: unknown; figureStock?: unknown; ownThing?: unknown } }).treatment || {}; const of = (v: unknown): Record<string, string> => (v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([k, x]) => /^fig-/.test(k) && typeof x === "string" && !!x).slice(0, 12)) as Record<string, string> : {}); return { faces: of(tr.faces), figureStock: of(tr.figureStock), ownThing: thingIn(tr.ownThing) }; } catch { return { faces: {}, figureStock: {}, ownThing: null }; } })();
  return brief ? { brief, figures: kept, ownCast: want.narrated ? castToken(castCardsOf(from.metaJson), placesOf(from.metaJson)) : "" } : null;
}

/** The lead's gender (drives the sung voice + casting) and each named co-star's known gender. */
function parseArtistGender(raw: string | null): "m" | "f" | undefined { return raw === "f" ? "f" : raw === "m" ? "m" : undefined; }
function parseCastGenders(raw: string | null): Array<{ name: string; gender: "m" | "f" }> | undefined {
  if (!raw) return undefined;
  try {
    const a = JSON.parse(raw);
    if (!Array.isArray(a)) return undefined;
    const out = a.filter((x) => x && typeof x.name === "string" && (x.gender === "m" || x.gender === "f")).map((x) => ({ name: String(x.name).slice(0, 40), gender: x.gender as "m" | "f" })).slice(0, 4);
    return out.length ? out : undefined;
  } catch { return undefined; }
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const lang = await readUiLang(request);
  const { shop, account } = await requireWebIdentity(request);
  const form = await request.formData();
  const intent = ((form.get("intent") as string) || "").trim();
  const { FILM_TEMPLATES, filmTemplate, previewFilmTreatment, canNarrate, filmShots } = await import("../lib/film-engine.server");

  // THE CAST CHECK, ASKED BY HAND — admin only, and it reads only pictures on our own render disk or among
  // the built-in avatars. The question the storyboard asks about a cast still, put to the same reader with
  // the same pictures: to explain a flag, or to try a change to the question on real stills before it
  // ships. Nothing is made, charged or saved.
  if (intent === "readCastStill") {
    if (!isAdminEmail(account.email)) return json({ error: "Not found" }, { status: 404 });
    const own = (v: unknown): string | null => {
      if (typeof v !== "string" || !v.trim()) return null;
      let p = "";
      try { p = new URL(v.trim(), "https://site.invalid").pathname; } catch { return null; }
      return /^\/(?:renders|avatars)\/[\w.-]+\.(?:jpe?g|png|webp)$/i.test(p) ? p : null;
    };
    const img = own(form.get("img"));
    let refs: string[] = [];
    try { const a = JSON.parse(((form.get("refs") as string) || "[]").trim()); if (Array.isArray(a)) refs = a.map(own).filter((x): x is string => !!x).slice(0, 3); } catch { /* no references */ }
    if (!img) return json({ error: "img must be a picture under /renders/ or /avatars/" }, { status: 400 });
    const { readCastStillByHand } = await import("../lib/music-video-pipeline.server");
    try {
      return json({ ok: true, img, refs, ...(await readCastStillByHand({ img, refs, prop: ((form.get("prop") as string) || "").trim().slice(0, 40) || undefined, question: ((form.get("question") as string) || "").trim() || undefined })) });
    } catch (e) {
      return json({ error: e instanceof Error ? e.message.slice(0, 200) : String(e) }, { status: 502 });
    }
  }

  if (!shop.activePlan?.active) return json({ error: tr(lang, "Pick a plan on the Dashboard first — film runs on tokens.") });
  if (!capabilitiesFor(shop.activePlan).has("creatorvideo")) {
    return json({ error: tr(lang, "Your plan doesn't include video yet — upgrade to make films.") });
  }

  // A SHORT (film-shorts.ts — an operator's, FILM_SHORTS): ONE moment of a genre room, queued as ONE job — one picture
  // and one Kling roll with its sound (film-shorts.server.ts). The page's words are held to film-shorts.ts's rules.
  // WHERE A QUICK CLIP STANDS (the phone on the Movie Maker home plays it once it lands)
  if (intent === "shortStatus") {
    const jobId = ((form.get("jobId") as string) || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
    const job = jobId ? await db.job.findFirst({ where: { id: jobId, shopId: shop.id }, select: { status: true, lastError: true, createdAt: true } }) : null;
    if (!job) return json({ gone: true });
    if (job.status === "FAILED") return json({ failed: true, error: job.lastError || "It didn't finish — your tokens were refunded." });
    const pick = { bodyJson: true } as const;
    const asset = (await db.asset.findFirst({ where: { shopId: shop.id, type: "VIDEO_AD", metaJson: { contains: `"jobId":"${jobId}"` } }, orderBy: { createdAt: "desc" }, select: pick }))
      ?? (job.status === "COMPLETED" ? await db.asset.findFirst({ where: { shopId: shop.id, type: "VIDEO_AD", createdAt: { gte: job.createdAt } }, orderBy: { createdAt: "asc" }, select: pick }) : null);
    let url = "";
    if (asset) { try { const b = JSON.parse(asset.bodyJson || "{}") as { videoUrl?: string; url?: string }; url = b.videoUrl || b.url || ""; } catch { /* no url */ } }
    return json(url ? { done: true, url } : { done: false });
  }
  if (intent === "short") {
    const quick = String(form.get("shortRoom") ?? "").trim().toLowerCase() === QUICK_ROOM;
    if (quick ? !quickOn(process.env) : !shortsOn(process.env, isAdminEmail(account.email))) return json({ error: "Not found" }, { status: 404 });
    const job = shortJob({ idea: form.get("shortIdea"), room: form.get("shortRoom"), seconds: form.get("shortSeconds"), aspect: form.get("shortAspect") });
    if (!job.ok) return json({ error: tr(lang, job.error) }, { status: 400 });
    const making = await db.job.count({ where: { shopId: shop.id, type: "GENERATE_VIDEO_AD", status: { in: ["PENDING", "IN_PROGRESS"] }, payload: { contains: '"contentType":"short"' } } });
    if (making >= 3) return json({ error: tr(lang, "Three Shorts are already being made — wait for one to land in your Archive.") });
    // (taken before it is queued; given back here if it cannot be, and by the queue if it fails — chargedTokens)
    const clipCost = quick && !isAdminEmail(account.email) ? quickTokens(job.ask.seconds) : 0;
    let owed = 0, owedExtra = 0;
    try {
      const paid = clipCost > 0 ? await spendTokens(shop.id, clipCost) : { fromExtra: 0 };
      owed = clipCost; owedExtra = paid.fromExtra;
      const id = await enqueueJob(shop.id, "GENERATE_VIDEO_AD", { ...job.payload, ...(clipCost > 0 ? { prePaid: true, chargedTokens: clipCost, chargedFromExtra: paid.fromExtra } : {}) });
      owed = 0;
      return json({ ok: true as const, shortJob: id });
    } catch (e) {
      if (owed > 0) { try { await refundTokens(shop.id, owed, owedExtra); } catch { /* the owed-refund path logs inside */ } }
      if (e instanceof Error && e.name === "InsufficientTokensError") return json({ error: e.message });
      console.error("[short] could not be queued:", e instanceof Error ? e.message : e);
      return json({ error: tr(lang, "Couldn't start the render — try again in a moment.") });
    }
  }

  // HOW THE BOARD'S REAL SCENE PICTURES ARE COMING ON (filmSeedsState — film-seeds.ts, FILM_BOARD_SEEDS): asked by the page
  // every few seconds while a seed job draws. THIS shop's own seed job only (job-queue.server.ts → filmSeedsState reads the
  // row by its id AND this shop's id, and only places with a print and a picture of ours) — never another member's pictures.
  // Nothing is drawn, written or charged.
  // HOW A SCRIPT IS COMING ON (script-jobs.server.ts): the ticket Start answered with, asked after by the page
  if (intent === SCRIPT_STATE_INTENT) {
    const { scriptJobState } = await import("../lib/script-jobs.server");
    return json({ script: scriptJobState(shop.id, form.get("id")) });
  }
  if (intent === "filmSeedsState") {
    const { filmSeedsState } = await import("../lib/job-queue.server");
    const jobId = ((form.get("jobId") as string) || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
    const seeds = filmBoardSeedsOn() && jobId ? await filmSeedsState(jobId, shop.id, isAdminEmail(account.email)) : null;
    // (an admin's day has no end: said as a number the page can carry)
    return json({ seeds: seeds && !Number.isFinite(seeds.budgetLeft) ? { ...seeds, budgetLeft: 9999 } : seeds });
  }

  // THE GUIDE BOX'S READING (idea-route.ts → ideaReadAsk, 2026-11-26 — the owner: "not routing things properly now"): what
  // KIND of film an idea typed at the top is, read by the small model once the member stops typing. Free to the member —
  // nothing is written, drawn or charged; the answer is only the guess under the box. `text` comes back as it was sent, so
  // the page uses a reading only while the box still says that.
  if (intent === "readIdea") {
    const text = String(form.get("idea") || "").trim().slice(0, IDEA_MAX);
    if (text.length < 12) return json({ text, read: null });
    const { ideaReadAsk, parseIdeaRead } = await import("../lib/idea-route");
    try {
      const { anthropicText } = await import("../lib/anthropic.server");
      return json({ text, read: parseIdeaRead(await anthropicText(ideaReadAsk(text), { maxTokens: 80 })) });
    } catch {
      return json({ text, read: null });
    }
  }

  // A FORMAT THAT IS NAMED MUST EXIST. filmTemplate() answers a key it does not know with the Music Video —
  // right for a page that sends none, wrong for one that sends a WRONG one: a one-press request for
  // "shortstory" (the hero's id on the page, not the engine's key) was taken on 2026-11-24 and a twenty-minute
  // music video nobody asked for was rendered from a story idea. A key that is not a format is refused.
  const templateKey = ((form.get("template") as string) || "").trim();
  if (templateKey && !Object.prototype.hasOwnProperty.call(FILM_TEMPLATES, templateKey)) {
    return json({ error: tr(lang, "That film format doesn't exist — pick one in the Movie Maker."), detail: `unknown template "${templateKey.slice(0, 40)}"` }, { status: 400 });
  }
  const tmpl = filmTemplate(templateKey || undefined);
  // AN ANIME FORMAT (anime-styles.ts → a `drawn` template) is the owner's to look at first: operators only until he has
  // seen it and set a price, and only ever TOLD — its look is drawn, and the acted engine is photoreal or 3D cartoon
  // (S15a's review: until this guard, any member's hand-made request could run one, in either way, at house cost).
  // The Anime shelf (S15b) offers it; anything else asking for it is answered like a format that does not exist.
  if (tmpl.drawn && !isAdminEmail(account.email)) {
    return json({ error: tr(lang, "That film format doesn't exist — pick one in the Movie Maker."), detail: `not offered "${templateKey.slice(0, 40)}"` }, { status: 400 });
  }
  // (…or ACTED, asked for in so many words — 2026-11-28, the acted anime: operators only, as every anime format is, and
  //  not offered on the page until the owner has seen a film of it and said where it goes)
  const drawnActed = !!tmpl.drawn && ((form.get("filmMode") as string) || "").trim() === "acted";
  if (tmpl.drawn && !drawnActed && (intent === "film" || intent === "previewFilmTreatment") && ((form.get("filmMode") as string) || "").trim() !== "narrated") {
    return json({ error: tr(lang, "An anime story is told by a narrator — pick Narrated."), detail: "drawn formats are told only" }, { status: 400 });
  }
  // (an idea is the member's whole story — it was cut at 300 characters, and a tester's came to the writer
  //  ending "…built around the roots of a big tr": IDEA_MAX, premise-rules.ts)
  // (2026-12-13, the owner: "Need a location selecter") THE PLACE PICKED IN THE ROOM — one of the genre's own backdrops, by key —
  // is told to the writer with the idea, in the backdrop's own words. An unknown key is nothing.
  const topicSaid = ((form.get("filmTopic") as string) || "").trim().slice(0, IDEA_MAX);
  // (…or THEIR OWN SETTING — the owner, 2026-12-15: "Need a 'Describe a Setting' tab… created exactly how customer desires": "own:<words>")
  const placeRaw = ((form.get("filmPlace") as string) || "").trim();
  const placeSaid = placeRaw.startsWith("own:") ? placeRaw.slice(4).replace(/\s+/g, " ").trim().slice(0, 240) : placeWords(tmpl.key, placeRaw);
  const topic = placedIdea(topicSaid, placeSaid).slice(0, IDEA_MAX);
  // NARRATED: a storyteller's voice over pictures instead of the cast acting it (story formats only).
  // (…and an ANIME style is ALWAYS told, whatever the request says — the guard above refuses an acted script or film for
  //  one; every other intent that takes a template — the scenes, a re-roll, a recast, the render — is told here, so a
  //  drawn template never reaches the acted engine, whose look is photorealistic or a 3D cartoon: SPEC-S15 → S15d)
  const narrated = ((!!tmpl.drawn && !drawnActed) || ((form.get("filmMode") as string) || "").trim() === "narrated") && canNarrate(tmpl.key);
  // MUSIC VIDEO: the length is picked in seconds and the pace decides how long a scene is — 5 or 10
  // seconds (mv-pace.ts). Anything else, and every older form, is 10.
  const filmSceneSeconds = tmpl.lipSyncSinger ? sceneSecondsOf(((form.get("filmSceneSeconds") as string) || "").trim()) : 10;
  const maxScenes = tmpl.lipSyncSinger ? Math.min(tmpl.maxScenes, Math.floor(MV_MAX_SECONDS / filmSceneSeconds)) : tmpl.maxScenes;
  // A STORY's length is the one limit both engines hold it to (film-engine.server.ts → filmShots, from
  // film-length.ts): its format's floor to five minutes, acted or told — exactly the stops the Length slider
  // offers (2026-11-25; the owner: "allowing up to 5 minutes"). The Music Video and the Kids Music Video keep their
  // own: a sung film's length is its song's.
  const storyLength = !!tmpl.dialogue && !tmpl.lipSyncSinger && !tmpl.sung;
  // (A TOLD STORY TO THE SECOND — the owner, 2026-12-15: the slider sends the seconds; they decide the scenes and each one's share)
  const toldSecs = narrated && Number(form.get("filmSeconds")) > 0 ? toldSecondsHeld(form.get("filmSeconds")) : 0;
  const toldStill = narrated && (storyPicturesOf(form.get("filmPictures")) === "still" || !storyMotionOn());
  // (its format comes with every ask — the script's, the pictures' and the render's: priced and timed as it was written)
  const toldQuick = narrated && tellQuick(String(form.get("filmTellFormat") || ""));
  const toldPer = toldSecs ? toldPerFor(toldSecs, toldScenesFor(toldSecs, toldStill, toldQuick)) : undefined;
  const gore = tmpl.key === "horror" && form.get("filmGore") === "1";
  const clampScenes = (n: number) => toldSecs ? toldScenesFor(toldSecs, toldStill, toldQuick) : (storyLength ? filmShots(tmpl.key, narrated, n) : Math.max(tmpl.minScenes, Math.min(maxScenes, Math.round(n || tmpl.defaultScenes))));
  // The cast the maker picked before the script was written (story formats).
  // (…never for an ANIME story, 2026-11-26: in v1 it draws its own cast, each a portrait in its style. A picked presenter
  //  is a PHOTO — drawn from in a drawn scene it is pasted in photoreal, or the cast check fails it three times a scene;
  //  "your cast, drawn in the style" is a later stream, S15c. The page sends none for one; a hand-made request's is dropped.)
  // (an ACTED anime takes the cast that was picked: each of them is redrawn in its style — film-dialogue.server.ts)
  const castSent = tmpl.lipSyncSinger || (tmpl.drawn && !drawnActed) ? [] : parseStoryCast(form.get("filmCast") as string);
  // NOBODY WAS PICKED (the pair is the room's own) AND THE IDEA SAYS WHO IS IN IT: its own people are the cast, never our pair in their place
  // (own-people.server.ts — the owner, 2026-12-23). A creature the maker chose stays. Asked for a script only; the script carries it on.
  // (a NEXT EPISODE nobody of ours is in: its people are the series' own, and whoever the idea adds)
  const scriptAsked = (intent === "previewFilmTreatment" || intent === "previewFilmScenes") && !form.get("approvedTreatment");
  const isThing = (c: { role?: string; kind?: string }) => c.role === "threat" || c.kind === "monster";
  // (THE CAST IS FOR LOCKING A LOOK — the owner, 12-23: a monster the idea describes is made as described, unless one of ours was picked for it)
  const thingOurs = form.get("filmMonsterOurs") === "1" || !castSent.some(isThing);
  const brings = scriptAsked && !!topicSaid && !form.get("seriesFrom") && (form.get("filmCastOurs") === "1" || !castSent.some((c) => !isThing(c)) || (thingOurs && !!tmpl.dialogue && !tmpl.lipSyncSinger))
    ? await (await import("../lib/own-people.server")).ideaBrings(topicSaid) : { people: false, alone: false, thing: null };
  const ownPeopleSaid = form.get("seriesFrom") ? !castSent.some((c) => !isThing(c)) && intent === "previewFilmTreatment"
    : brings.people && (form.get("filmCastOurs") === "1" || !castSent.some((c) => !isThing(c)));
  const saidOurs = castSent.some((c) => c.name.trim().length > 1 && new RegExp(`(^|[^\\p{L}])${c.name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, "iu").test(topicSaid)); // (the idea names one of ours: they are in it)
  const ownPeople = !saidOurs && ownPeopleSaid;
  const thingSaid = thingOurs && !castSent.some((c) => isThing(c) && c.name.trim().length > 1 && topicSaid.toLowerCase().includes(c.name.trim().toLowerCase())) ? brings.thing : null;
  // (SOMEBODY ALONE IS ALONE — the owner, 12-24: "the auto cast feature now prevent stories ment for someone to be alone": the pair standing in the room gives way to
  //  ONE of them, whoever the idea names, else each in turn. Nobody the maker picked is ever left out.)
  const oursPeople = castSent.filter((c) => !isThing(c));
  const soloName = !ownPeople && brings.alone && form.get("filmCastOurs") === "1" && oursPeople.length > 1
    ? (oursPeople.find((c) => new RegExp(`(^|[^\\p{L}])${c.name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, "iu").test(topicSaid)) || oursPeople[topicSaid.length % oursPeople.length]).name : "";
  const storyCast = castSent.filter((c) => (isThing(c) ? !thingSaid : !ownPeople)).filter((c) => !soloName || isThing(c) || c.name === soloName);
  // DRAMA'S SPECIAL (film-houses.ts — "In their own words"): who of the cast tells it as "I". Taken only from an operator,
  // only for a narrated film, and only as a name in the cast THIS request sends (storyCast — a narrated film's cast is the
  // picked cast; the `cast` field is an acted storyboard's), in that cast's own spelling. It goes to EVERY write of the
  // script — the free preview (previewFilmTreatment), the scene stills' own write (previewFilmScenes) — and to the film's
  // job, whose writer is the same one (narrated-story.server.ts → teller). Anything else is ignored.
  let filmTeller = "";
  if (narrated && isAdminEmail(account.email)) {
    const want = ((form.get("filmTeller") as string) || "").replace(/\s+/g, " ").trim().slice(0, 80);
    const who = want ? storyCast.find((c) => nameTok(c.name) === nameTok(want)) : undefined;
    if (who) filmTeller = who.name;
  }
  // THE LANGUAGE IT IS TOLD IN — the story formats' "Told in" (the account's content language, set from the
  // page as it is picked): sent with every write and with the render, so a story is never written in one
  // language and voiced in another while that setting is still on its way. Unknown or absent: the shop's.
  const askedLang = tmpl.lipSyncSinger || tmpl.sung ? null : askedContentLang(form.get("filmLang"));
  const writeLang = askedLang || shop.contentLang;
  // NEXT EPISODE: the series this story continues (story formats only — never a music video)
  const seriesFrom = ((form.get("seriesFrom") as string) || "").trim();
  // (…and for the board's real scene pictures — drawn for the episode exactly as its film will be: its carried faces, rooms
  //  and opening frame; without it every seed of a Next Episode was drawn without them and thrown away by the film)
  const seriesHit = seriesFrom && tmpl.dialogue && !tmpl.lipSyncSinger && !tmpl.sung && (intent === "previewFilmTreatment" || intent === "previewFilmScenes" || intent === "film" || intent === "drawFilmSeeds")
    ? await seriesBriefFor(shop.id, seriesFrom, { template: tmpl.key, narrated })
    : null;
  const series = seriesHit?.brief || null;
  const ownThing = !narrated && tmpl.dialogue && !tmpl.lipSyncSinger ? thingSaid || (storyCast.some(isThing) ? null : seriesHit?.figures.ownThing) || null : null;
  // THE STORY'S OWN CAST as it comes in: what the page hands back (the storyboard's own portraits), else the
  // last episode's. Read through the token's own check — only portraits on our own renders disk survive it.
  const castRefIn = (name: string): string => { const t = readCastToken(((form.get(name) as string) || "").trim().slice(0, 4000)); return castToken(t.refs, t.places); };
  const seriesCastRef = seriesHit?.ownCast || "";

  // THE SCENE BOARD'S TWO ASKS (2026-11-25) — both FREE, both only for a story's script, neither changes what
  // the film is made of. (The owner, of the script editor the board replaced: "Scene design also comes across as
  // fucking boring and a chore".)
  // SKETCHES: a pencil storyboard frame per place (lib/film-sketch.server.ts). A board, not the film: nothing
  // downstream reads them. One /renders address or null per place sent, in the same order; it never throws, and
  // a member's free sketches have an hourly budget (`by` = the shop).
  if (intent === "sketchFilmScenes") {
    const { parseSketchPlaces, sketchAspect } = await import("../lib/film-sketch");
    const { sketchPlaces } = await import("../lib/film-sketch.server");
    const places = parseSketchPlaces(form.get("places"));
    return json({ sketches: places.length ? await sketchPlaces(places, sketchAspect(form.get("filmAspect")), undefined, shop.id) : [] });
  }
  // DIRECTOR'S NOTES: one place's lines written again to one of the genre's notes (lib/film-rewrite.server.ts).
  // The browser sends the note's KEY; the sentence the writer reads is looked up here, never taken from a form.
  // The reply is that place's new lines — the page puts them into the script itself; a failure says so in one
  // line and the script is as it was.
  // THE SCENE DEBRIEF'S EDIT (lib/scene-edit.ts — the owner, 2026-12-17): one scene written again with the people, place and
  // happening the member set; the rest of the script as it was. Free, like a note.
  if (intent === "editFilmScene") {
    const { editPlace } = await import("../lib/scene-edit.server");
    const placeIndex = parseInt((form.get("placeIndex") as string) || "", 10);
    let scenes: import("../lib/film-flow").FlowScene[] = []; let title: string | undefined;
    try { const t0 = JSON.parse((form.get("approvedTreatment") as string) || ""); if (t0 && Array.isArray(t0.scenes)) { scenes = t0.scenes.slice(0, 80); title = typeof t0.title === "string" ? t0.title : undefined; } } catch { /* none */ }
    let cast: string[] = []; let edit = { people: [] as string[], where: "", what: "" };
    try { const a = JSON.parse((form.get("cast") as string) || "[]"); if (Array.isArray(a)) cast = a.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, 40)).slice(0, 6); } catch { /* none */ }
    try { const e = JSON.parse((form.get("edit") as string) || "{}"); edit = { people: Array.isArray(e.people) ? e.people.filter((x: unknown) => typeof x === "string").map((x: string) => x.slice(0, 40)).slice(0, 6) : [], where: String(e.where || "").slice(0, PLACE_WORDS_MAX), what: String(e.what || "").slice(0, SCENE_EDIT_WHAT_MAX) }; } catch { /* none */ }
    if (!scenes.length || !(placeIndex >= 0)) return json({ error: tr(lang, REWRITE_FAILED), placeIndex });
    const shots = await editPlace({ title, genre: tmpl.name || tmpl.key, scenes, placeIndex, edit, cast });
    return shots ? json({ sceneEdit: { placeIndex, shots, where: edit.where } }) : json({ error: tr(lang, REWRITE_FAILED), placeIndex });
  }
  if (intent === "rewriteFilmScene") {
    const { noteByKey } = await import("../lib/film-rewrite");
    const { rewritePlace } = await import("../lib/film-rewrite.server");
    const placeIndex = parseInt((form.get("placeIndex") as string) || "", 10);
    const note = noteByKey(notesOf(tmpl.key), form.get("note"));
    let treatment: RewriteTreatment | null = null;
    try { const t0 = JSON.parse((form.get("approvedTreatment") as string) || ""); if (t0 && Array.isArray(t0.scenes)) treatment = { title: typeof t0.title === "string" ? t0.title : undefined, scenes: t0.scenes.slice(0, 80) }; } catch { /* no script */ }
    let speakers: string[] = [];
    try { const a = JSON.parse((form.get("speakers") as string) || "[]"); if (Array.isArray(a)) speakers = a.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, 40)).slice(0, 4); } catch { /* none */ }
    if (!note || !treatment || !(placeIndex >= 0)) return json({ error: tr(lang, REWRITE_FAILED), placeIndex });
    const lines = await rewritePlace({ treatment, placeIndex, note, speakers, template: { key: tmpl.key, name: tmpl.name, brief: tmpl.brief, childSafe: tmpl.childSafe } });
    return lines ? json({ rewrite: { placeIndex, lines } }) : json({ error: tr(lang, REWRITE_FAILED), placeIndex });
  }

  // Product (skit): title + photo required for product templates.
  const productTitle = ((form.get("filmProductTitle") as string) || "").trim().slice(0, 120);
  const productImageUrl = ((form.get("filmProductImageUrl") as string) || "").trim().slice(0, 2000);
  const productDescription = ((form.get("filmProductDescription") as string) || "").trim().slice(0, 500);
  if (tmpl.needsProduct && !productImageUrl) {
    return json({ error: tr(lang, "Add your product first — pick one from your store or paste a product image URL.") });
  }

  // FREE — write/re-write the treatment as plain text (no token spend).
  if (intent === "previewFilmTreatment") {
    // (WRITTEN IN THE BACKGROUND — script-jobs.server.ts: `write` is the whole of what this request did; asked with bg=1
    //  the page gets a ticket at once and the answer when it asks after it. Without bg it is answered as it always was.)
    // (a song's words for a song's failure: the Music room showed the film sentence, "…for Horror, a spookier angle…")
    const writeFail = tr(lang, form.get("filmSongLang") ? "We couldn't write your words this time. Try again in a moment." : "Couldn't write that treatment — give it another go, or tweak the premise a little (for Horror, a spookier / less-graphic angle writes more reliably).");
    const write = async (): Promise<Response> => {
    const scenes = clampScenes(parseInt((form.get("filmScenes") as string) || "", 10) || tmpl.defaultScenes);
    const genre = ((form.get("filmGenre") as string) || "").trim();
    const artistName = ((form.get("filmArtistName") as string) || "").trim().slice(0, 60);
    let castNames: string[] | undefined;
    const castNamesRaw = ((form.get("filmCastNames") as string) || "").trim();
    if (castNamesRaw) { try { const a = JSON.parse(castNamesRaw); if (Array.isArray(a)) castNames = a.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, 40)).slice(0, 4); } catch { /* ignore */ } }
    try {
      // (a film the lean engine will make is written in lines of any natural length — natural-lines.ts)
      const freeLines = freeLinesFor({ admin: isAdminEmail(account.email), acted: !!tmpl.dialogue && !narrated && !tmpl.drawn && !tmpl.cartoon && !tmpl.lipSyncSinger });
      // (a lean film is written in shots of ITS pace, so it runs the length asked — lean-scenes.ts → leanShotCount: 52 s is 12 shots, not 9)
      // (ONE TAKE — 12-20: one take is 0:20, and a longer film is whole takes — 0:40, 1:00 (film-length.ts → heldSeconds); a film
      //  of one take is written exactly as before)
      const heldTo = Math.max(ACTED_CLIP_SECONDS, heldSeconds(scenes));
      const writeScenes = freeLines && storyLength ? clampScenes(leanShotCount(Math.min(scenes, heldTo / OLD_SHOT_SECONDS))) : scenes;
      // (…and WHICH ENGINE WILL FILM IT — the prediction the price is made with (lean-fallback.ts → leanFallbackWhy), from the
      //  cast this request sends: a creature, a cartoon or a face the lean engine is not open to for this maker sends the film
      //  to today's engine, and a script for today's engine is written and checked as it always was. 12-19.)
      // (…and THE ENGINE THE MAKER PICKED, where a pick is offered, read as Generate reads it — the review, 12-19: with Kling 3 or
      //  Veo picked, or a voice locked, the script was still written for the lean engine and then filmed by today's, which
      //  found no beat and no staging on any shot. "kling4…" is the lean engine's price: priceEngineOfFilm.)
      const saidEngine = ((form.get("dialogueEngine") as string) || "").trim() === "veo" && engineOfferedTo("veo", isAdminEmail(account.email)) ? "veo" : "kling3";
      const pickedEngine = engineChoiceOffered(filmEngineChoiceMode(process.env), isAdminEmail(account.email)) && filmEngineOf(form.get("filmEngine")) && engineOfferedTo(filmEngineOf(form.get("filmEngine")), isAdminEmail(account.email))
        ? engineJobFields(filmEngineOf(form.get("filmEngine")) as FilmEngineKey) : null;
      const leanEngine = freeLines && madeLean(String(priceEngineOfFilm({
        dialogueEngine: saidEngine, ...(pickedEngine || {}),
        narrated: false, photoreal: !tmpl.drawn && !tmpl.cartoon && !tmpl.sing,
        cast: storyCast.map((c) => ({ name: c.name, faceUrl: c.faceUrl, voiceId: c.voiceId, kind: c.kind, role: c.role })),
        lockVoices: ((form.get("filmLockVoices") as string) || "") === "1",
        leanMode: leanMode(process.env), admin: isAdminEmail(account.email), leanCustom: leanCustomMode(process.env),
        ownFigures: storyCast.length && leanCustomAllowed(leanCustomMode(process.env), isAdminEmail(account.email)) ? await (await import("../lib/own-elements.server")).ownFigureFaces(shop.id).catch(() => [] as string[]) : [],
      })));
      // NARRATED'S OWN FORMATS (narrated-formats.ts — /web/narrated, the owner, 2026-12-22): a TRUE one is written by the fact-first
      // writer, from facts that were looked up — brought from the page that showed them, or looked up now when the idea changed
      // since. Nothing with a source: no script, and the member is told so. A STORY one is the story writer's, with its brief.
      const tell = narrated ? tellIn(form.get("filmTell")) : null;
      const tf = tell ? tellFormat(tell.format) : null;
      if (tell && tf?.truth) {
        const { FACTS_MIN, NoFacts, findFacts } = await import("../lib/story-facts.server");
        const { writeTrueStory } = await import("../lib/story-true.server");
        const { CONTENT_LANGS, normalizeContentLang } = await import("../lib/content-lang");
        const same = (tell.idea || "").trim().toLowerCase() === topic.trim().toLowerCase() && (tell.facts || []).length >= FACTS_MIN;
        let facts = same ? tell.facts || [] : [];
        if (!same) {
          try { facts = await findFacts({ format: tell.format, idea: topic, secs: toldSecs || 30 }); }
          catch (e) { if (e instanceof NoFacts) return json({ error: tr(lang, "We couldn't find enough facts with a source for that. Try a more specific topic."), detail: "no facts" }); throw e; }
        }
        return json({ treatment: await writeTrueStory({ tell: { format: tell.format, idea: topic, facts }, topic, scenes, ...(toldSecs ? { secs: toldSecs } : {}), still: toldStill, langName: CONTENT_LANGS[normalizeContentLang(writeLang)] || "English" }) });
      }
      // (the beat they made: its tempo is read so the words are written to it — beat-combine.server.ts)
      const beatBpm = tmpl.lipSyncSinger && form.get("filmBeatFile") ? await (await import("../lib/beat-combine.server")).beatTempo(form.get("filmBeatFile")) : 0;
      const args = { shopId: shop.id, template: tmpl.key, topic, ...(ownThing ? { ownThing } : {}), ...(ownPeople ? { ownPeople } : {}), freeLines, ...(freeLines ? { leanEngine } : {}), ...(["keep", "story"].includes(String(form.get("filmOutfitMode") || "")) ? { outfits: String(form.get("filmOutfitMode")) } : {}), ...(freeLines && storyLength ? { targetSeconds: Math.min(heldTo, Math.round(scenes * OLD_SHOT_SECONDS)) } : {}), sceneCount: writeScenes, sceneSeconds: filmSceneSeconds, contentLang: writeLang, productTitle, productDescription, ...(tmpl.lipSyncSinger ? { songLang: String(form.get("filmSongLang") || "").trim().slice(0, 5), songStyle: String(form.get("filmSongStyle") || "").trim().slice(0, 30), songNote: String(form.get("filmSongNote") || "").slice(0, 300), ...(beatBpm ? { songBeatBpm: beatBpm } : {}), ownWords: String(form.get("filmOwnWords") || "").slice(0, 4000), mvSet: mvWhereOf(form.get("filmMvSet")) } : {}), genre, ...(tmpl.lipSyncSinger ? { artistName, castNames, artistGender: parseArtistGender(form.get("filmArtistGender") as string) } : {}), castGenders: ownPeople ? undefined : parseCastGenders(form.get("filmCastGenders") as string)?.filter((g) => !soloName || g.name.trim().toLowerCase() === soloName.trim().toLowerCase()), ...(tmpl.lipSyncSinger ? { featureNames: parseFeature(form.get("filmFeature") as string).map((f) => f.name) } : {}), ...(narrated ? { mode: "narrated" as const } : {}), ...(gore ? { gore } : {}), ...(toldStill ? { still: true } : {}), ...(toldSecs ? { toldSecs } : {}), ...(storyCast.length ? { cast: storyCast.map((c) => ({ name: c.name, desc: c.look, kind: c.kind, faceUrl: c.faceUrl, ...(c.role ? { role: c.role } : {}), ...(c.knownFor?.length ? { knownFor: c.knownFor } : {}) })) } : {}), ...(narrated && filmTeller ? { teller: filmTeller } : {}), ...(series ? { series } : {}) };
      if (tf?.brief) (args as { tellBrief?: string }).tellBrief = tf.brief;
      let treatment;
      // One more go before the maker is told it failed: the first write after a restart failed once on
      // the live site (2026-11-21) and the very same request then succeeded twelve times running.
      // (Not for a script written in PARTS — a long film is a plan and up to ten answers, film-length.ts →
      //  scriptParts, each already asked again on its own; asked again whole it is all of them twice over, a wait
      //  of minutes doubled, since the Length slider reaches five minutes, 2026-11-25.)
      const inParts = storyLength && scriptParts(narrated ? "narrated" : "acted", writeScenes).length > 1;
      try { treatment = await previewFilmTreatment(args); }
      catch (first) {
        if (inParts) throw first;
        console.error(`[film] treatment write failed, trying once more: ${first instanceof Error ? first.message.slice(0, 200) : first}`);
        await new Promise((r) => setTimeout(r, 1200));
        treatment = await previewFilmTreatment(args);
      }
      // THE WRITER'S OTHER PEOPLE, SEEN BEFORE GENERATE (lean-scenes.ts → leanFiguresOf; the owner: "generate the reference face of
      // them before shipping to video", "accuracy buffs"): a lean film's extra people — the client, the boss — are drawn now, once,
      // so the storyboard shows who will be in it, and the film is made with these very faces (treatment.faces → the lean
      // engine). One that cannot be drawn is drawn at render, as before.
      if (freeLines && treatment && Array.isArray(treatment.scenes) && !series) treatment = { ...treatment, scenes: placedAtHome(treatment.scenes, normalizeContentLang(writeLang), topicSaid) };
      if (freeLines && treatment && Array.isArray(treatment.cast)) {
        // (A SPEAKER THE CAST DOES NOT NAME is cast too — "The Fern Situation", 2026-12-08: "THE BOSS: In the photo. It had lemons
        //  on it." with no BOSS in the cast: no face for Kling, who would have made one up — the "second Omar" again. Each such
        //  speaker becomes a cast entry, so one of our actors plays them below, shown above Generate and changeable there.)
        const head = (s: string) => personName(String(s || "").split(/[,:—–(]/)[0]).toLowerCase();
        const known = new Set([...treatment.cast.map((e) => head(String(e))), ...storyCast.map((c) => head(c.name))]);
        const uncast = [...new Set((treatment.scenes || []).flatMap((s) => turnsOf(s.caption).map((t) => t.speaker)).filter(Boolean))].filter((sp) => !known.has(head(sp)));
        if (uncast.length) treatment = { ...treatment, cast: [...treatment.cast, ...uncast.slice(0, 2).map((sp) => `${sp}, an adult the story mentions`)] };
        // (…and the idea's own monster stands last in the cast, to be drawn once)
        if (ownThing) treatment = { ...treatment, ownThing, cast: [...(treatment.cast || []).filter((e) => head(String(e)) !== head(ownThing.name)), `${ownThing.name} — ${ownThing.look}`] };
        const figs = leanFiguresOf(treatment.cast, storyCast.map((c) => ({ name: c.name, id: "chosen" })), tmpl.key, ownThing?.name);
        if (figs.length) {
          // (…PLAYED BY ONE OF OUR STOCK ACTORS when one fits — lean-scenes.ts → stockForLook: four angles hold where one drawn
          //  portrait did not; the owner: "make the client thing work being told the first time". Nobody fits: drawn, as before.)
          const { AVATARS } = await import("../lib/avatars");
          const { ELEMENT_CAST_IDS, stockIdOfFace } = await import("../lib/take-elements");
          const roster = AVATARS.filter((a) => ELEMENT_CAST_IDS.includes(a.id)).map((a) => ({ id: a.id, desc: a.desc }));
          const taken = storyCast.map((c) => stockIdOfFace(String((c as { faceUrl?: string }).faceUrl || "")) || nameTok(c.name)).filter(Boolean) as string[];
          const figureStock: Record<string, string> = {};
          const back = seriesHit?.figures;
          for (const f of figs) if (back?.figureStock[f.id] && roster.some((x) => x.id === back.figureStock[f.id])) figureStock[f.id] = back.figureStock[f.id];
          // (THE ROOM'S OWN PAIR FIRST — lean-scenes.ts → shownForLook, the owner 12-30: the two who stood on the stage were set aside
          //  because the idea says who is in it; its people are played by THEM where they fit, and by anybody else of ours only after)
          const shown = ownPeople && form.get("filmCastOurs") === "1" ? roster.filter((r) => castSent.some((c) => !isThing(c) && stockIdOfFace(String((c as { faceUrl?: string }).faceUrl || "")) === r.id)) : [];
          if (shown.length) for (const f of figs) { if (f.other || figureStock[f.id] || back?.faces[f.id]) continue; const id = shownForLook(f.look, [...taken, ...Object.values(figureStock)], shown); if (id) figureStock[f.id] = id; }
          for (const f of figs) { if (f.other || figureStock[f.id] || back?.faces[f.id]) continue; const id = stockForLook(f.look, [...taken, ...Object.values(figureStock)], roster); if (id) figureStock[f.id] = id; }
          // (EVERY ROLE IS CAST — the owner, 2026-12-07: "if the writer writes a scene… with a designated character it actually
          //  require select or choose someone from cast for the role (That way reference photos + voices would be there)". A role
          //  whose words name no man or woman still gets one of our actors — the maker sees who above Generate and can change
          //  it. Only a child is drawn: we have no child actors.)
          for (const f of figs) {
            if (f.other || figureStock[f.id] || back?.faces[f.id] || childLook(f.look)) continue;
            const free = roster.find((r) => ![...taken, ...Object.values(figureStock)].includes(r.id));
            if (free) figureStock[f.id] = free.id;
          }
          const { renderActorPortrait, renderOtherPortrait } = await import("../lib/film-dialogue.server");
          const drawn = await Promise.all(figs.map((f) => (figureStock[f.id] ? Promise.resolve(`/cast-elements/${figureStock[f.id]}/front.jpg`) : back?.faces[f.id] && /^\/renders\/[\w.-]+$/.test(back.faces[f.id]) ? Promise.resolve(back.faces[f.id]) : f.other ? renderOtherPortrait(f.look, f.creature ? "creature" : "animal") : renderActorPortrait(f.look, "realistic").catch(() => null))));
          const faces: Record<string, string> = {};
          figs.forEach((f, i) => { if (drawn[i]) faces[f.id] = drawn[i] as string; });
          if (Object.keys(faces).length || Object.keys(figureStock).length) treatment = { ...treatment, faces, ...(Object.keys(figureStock).length ? { figureStock } : {}) };
        }
      }
      if (ownPeople && treatment) treatment = { ...treatment, ownPeople: true };
      if (soloName && treatment) treatment = { ...treatment, onlyCast: soloName } as typeof treatment;
      return json({ treatment: tell && treatment ? { ...treatment, tell: { format: tell.format, ...(toldSecs ? { secs: toldSecs } : {}) } } : treatment });
    } catch (e) {
      return json({ error: writeFail, detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
    };
    if (form.get("bg") === "1") {
      const { startScriptJob } = await import("../lib/script-jobs.server");
      return json({ scriptJob: startScriptJob(shop.id, "script", write, { error: writeFail }, "script", form.get("filmSongLang") ? { part: "words", title: String(form.get("filmTopic") || "").slice(0, 80) } : undefined) });
    }
    return write();
  }

  // FREE — render ONE scene's storyboard photo so the merchant can approve / steer
  // the composition before spending on the video. Uses the SAME prompt the render uses.
  if (intent === "previewFilmFrame") {
    const sceneVisual = ((form.get("sceneVisual") as string) || "").trim().slice(0, 1500);
    const castText = ((form.get("castText") as string) || "").trim().slice(0, 800);
    const styleRefUrl = ((form.get("styleRefUrl") as string) || "").trim().slice(0, 2000) || null;
    const sceneIndex = parseInt((form.get("sceneIndex") as string) || "0", 10) || 0;
    // Locked cast faces for the characters in this shot (compose the frame from them).
    // Must be ABSOLUTE — Replicate can't fetch a relative /renders URL, and portrait
    // faces come back relative (persistRemote), so absolutize each one here.
    let castRefUrls: string[] | undefined;
    const castRefsRaw = ((form.get("castRefs") as string) || "").trim();
    if (castRefsRaw) {
      try {
        const a = JSON.parse(castRefsRaw);
        if (Array.isArray(a)) castRefUrls = a
          .filter((x) => typeof x === "string" && x)
          .slice(0, 3)
          .map((u: string) => (/^https?:\/\//i.test(u) ? u : `${externalOrigin(request)}${u.startsWith("/") ? "" : "/"}${u}`));
      } catch { /* ignore */ }
    }
    if (!sceneVisual) return json({ error: tr(lang, "Describe the shot first."), sceneIndex });
    try {
      const { previewFilmSceneFrame } = await import("../lib/film-dialogue.server");
      const frameUrl = await previewFilmSceneFrame({ template: tmpl.key, sceneVisual, castText, styleRefUrl, castRefUrls, creatureCast: ((form.get("creatureCast") as string) || "") === "1" });
      if (!frameUrl) return json({ error: tr(lang, "Couldn't render that frame — tweak the shot and try again."), sceneIndex });
      return json({ frameUrl, sceneIndex });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't render that frame — try again."), sceneIndex, detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  // FREE — cast an actor: render a clean, reusable casting portrait for one
  // character, which then locks their face across every shot (the "cast member"
  // primitive). Same free, no-token path as the storyboard frames.
  if (intent === "previewFilmPortrait") {
    const castDesc = ((form.get("castDesc") as string) || "").trim().slice(0, 600);
    const castIndex = parseInt((form.get("castIndex") as string) || "0", 10) || 0;
    if (!castDesc) return json({ error: tr(lang, "Describe the character first."), castIndex });
    try {
      const { renderActorPortrait } = await import("../lib/film-dialogue.server");
      const portraitUrl = await renderActorPortrait(castDesc, tmpl.cartoon ? "cartoon" : "realistic");
      if (!portraitUrl) return json({ error: tr(lang, "Couldn't cast that actor — tweak the description and try again."), castIndex });
      return json({ portraitUrl, castIndex });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't cast that actor — try again."), castIndex, detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  // FREE — SEE THE FILM'S THING (2026-11-25). The owner, of the eighth lake film — right until its last shot,
  // where the reveal drew a stranger: "It looked really good till that last scene bro", then "Monster should be
  // castable also". A Horror script that invents its own threat ("the woman in the lake") had it drawn only once
  // the film was being made, so the maker met it for the first time in the reveal. The Cast step's monster row
  // ("See it · free") draws it NOW, with the ENGINE'S OWN recipe for it (acted-staging.ts → threatPortrait, the
  // told stories' portrait: photographed, clothed, nothing glowing), on the same ladder, and LOOKED at for an
  // unclothed figure the way the engine looks (film-dialogue → clothedOrDropped: edited once, else not used —
  // three lake films in a row had the woman drawn bare). From then on it IS the film's thing: the page sends it
  // with the film as the cast entry with `role: "threat"`, and the engine uses that picture as given. Free, like
  // the page's other stills (the plan's guard above); Horror only. A picture that will not come says so in one
  // calm line on the page, and the film draws it itself when it is made.
  if (intent === "previewFilmThreat") {
    const threatEntry = ((form.get("threatEntry") as string) || "").replace(/\s+/g, " ").trim().slice(0, 600);
    if (tmpl.key !== "horror" || !castEntry(threatEntry).name) return json({ error: tr(lang, "It wouldn't draw just now — the film draws it when it's made.") });
    const absOf = (u: string) => (/^https?:\/\//i.test(u) ? u : `${externalOrigin(request)}${u.startsWith("/") ? "" : "/"}${u}`);
    try {
      const { threatPortrait } = await import("../lib/acted-staging");
      const pic = await import("../lib/story-picture");
      const { repRun, persistRemote } = await import("../lib/image-generation.server");
      const { anthropicVision } = await import("../lib/anthropic.server");
      // (…on a plain backdrop, as the engine draws the script's own figure — the repair of round 6: drawn here without it, the
      //  patient came in a room of her own, was posted as the film's thing, and that room rode into the sighting. A creature
      //  keeps its own recipe's plain dark wall. ACTED_FIGURE_PLAIN=off: as before. The engine's cut to the figure needs a
      //  read and stays the engine's own.)
      const { figurePlainOn, onPlainBackdrop } = await import("../lib/acted-picture");
      const base = threatPortrait(threatEntry, tmpl.sceneHint);
      const prompt = figurePlainOn() && !/this ONE creature alone/.test(base) ? onPlainBackdrop(base) : base;
      const bare = async (u: string) => {
        try { return pic.parseUnclothed(String((await anthropicVision(pic.unclothedPrompt(), [absOf(u)], { maxTokens: 120, model: "claude-sonnet-4-6" })) || "")); }
        catch { return { unclothed: false, who: "" }; } // (a look that cannot be made keeps the picture — as the engine's)
      };
      let threatUrl = "";
      for (const model of pic.STORY_LADDER) {
        try {
          let drawn = await persistRemote(await repRun(model, pic.storyPictureInput(model, { prompt, refs: [], aspect: pic.PORTRAIT_ASPECT }), 150_000), "jpg");
          const seen = await bare(drawn);
          if (seen.unclothed) {
            drawn = await persistRemote(await repRun(pic.STORY_MODEL, pic.storyPictureInput(pic.STORY_MODEL, { prompt: pic.clothedEdit(seen.who), refs: [absOf(drawn)], aspect: pic.PORTRAIT_ASPECT }), 150_000), "jpg");
            if ((await bare(drawn)).unclothed) drawn = "";
          }
          threatUrl = drawn;
        } catch (e) { console.error(`[film] the thing's portrait on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
        if (threatUrl) break;
      }
      if (!threatUrl) return json({ error: tr(lang, "It wouldn't draw just now — the film draws it when it's made.") });
      return json({ threatUrl });
    } catch (e) {
      return json({ error: tr(lang, "It wouldn't draw just now — the film draws it when it's made."), detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  // FREE — edit ONE storyboard frame in place with Creator's photo-edit engine, so
  // the merchant refines a shot ("make it night", "add the mum at the window", "make
  // her face wrong") without ever leaving Film.
  if (intent === "editFilmFrame") {
    const frameUrl = ((form.get("frameUrl") as string) || "").trim().slice(0, 2000);
    const edit = ((form.get("edit") as string) || "").trim().slice(0, 300);
    const sceneIndex = parseInt((form.get("sceneIndex") as string) || "0", 10) || 0;
    if (!frameUrl || !edit) return json({ error: tr(lang, "Pick a frame and describe the change first."), sceneIndex });
    const absUrl = /^https?:\/\//i.test(frameUrl) ? frameUrl : `${externalOrigin(request)}${frameUrl.startsWith("/") ? "" : "/"}${frameUrl}`;
    try {
      // (the PICTURE's address comes back: editImage answers with an Archive asset's id, and the card then showed a dead picture)
      const { editStillInWords } = await import("../lib/image-generation.server");
      return json({ frameUrl: await editStillInWords(absUrl, edit), sceneIndex });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't apply that edit — try rewording it."), sceneIndex, detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  // FREE — PRE-SEED the Music Video: generate every scene's STILL (props placed) so the owner can
  // check accuracy + confirm the prop lands per scene BEFORE paying for the ~40-min render. The
  // approved stills ride back into the render as approvedSceneImgs, so what you see IS what renders
  // (the "limit the surprise" ask). No token spend here — just the seed images.
  // FREE — make a custom PROP from a description: a clean studio photo the merchant can weave in.
  if (intent === "makeProp") {
    const desc = ((form.get("propDesc") as string) || "").trim().slice(0, 120);
    if (!desc) return json({ error: tr(lang, "Describe your prop first.") });
    try {
      const { renderCreativeSeed } = await import("../lib/image-generation.server");
      const img = await renderCreativeSeed(`A professional studio product photo of ${desc}: a single subject centered on a clean light grey seamless background, soft even studio lighting, photorealistic, crisp high detail, no people, no text, no watermark.`, "1:1");
      if (!img) return json({ error: tr(lang, "Couldn't make that prop — try a different description.") });
      return json({ img: /^https?:\/\//i.test(img) ? img : `${externalOrigin(request)}${img.startsWith("/") ? "" : "/"}${img}` });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't make that prop — give it another go."), detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  // FREE — make a custom ARTIST from a description: a realistic portrait to star in the video.
  if (intent === "makeArtist") {
    const desc = ((form.get("artistDesc") as string) || "").trim().slice(0, 120);
    if (!desc) return json({ error: tr(lang, "Describe your artist first.") });
    try {
      const { renderCreativeSeed } = await import("../lib/image-generation.server");
      const img = await renderCreativeSeed(`A realistic head-and-shoulders portrait of ${desc}: a real person looking at camera, natural genuine expression, soft studio lighting, photorealistic, sharp detailed face, plain neutral background, no text, no watermark.`, "9:16");
      if (!img) return json({ error: tr(lang, "Couldn't make that avatar — try a different description.") });
      return json({ img: /^https?:\/\//i.test(img) ? img : `${externalOrigin(request)}${img.startsWith("/") ? "" : "/"}${img}` });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't make that avatar — give it another go."), detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  // FREE — WARDROBE: generate the SAME avatar wearing a chosen outfit (identity locked). The merchant
  // saves it as that avatar's "style"; the picked outfit also rides the render as a description.
  // LOOKS THIS BROWSER MADE BEFORE LOOKS WERE KEPT ON THE PRESENTER (they lived in its storage only):
  // handed over once, so they show on the presenter's card too. Nothing is generated or charged.
  if (intent === "saveKnownFor") {
    let lines: unknown = [];
    try { lines = JSON.parse(((form.get("lines") as string) || "[]").slice(0, 2000)); } catch { /* none */ }
    const { saveKnownFor } = await import("../lib/custom-avatars.server");
    return json({ ok: await saveKnownFor(shop.id, String(form.get("avatarId") || "").slice(0, 60), lines) });
  }
  if (intent === "adoptOutfitLooks") {
    let list: unknown = [];
    try { list = JSON.parse(((form.get("looks") as string) || "[]").slice(0, 60_000)); } catch { /* nothing to adopt */ }
    const { saveAvatarLook } = await import("../lib/avatar-looks.server");
    const { LOOKS_PER_REQUEST } = await import("../lib/avatar-looks");
    let kept = 0;
    for (const x of (Array.isArray(list) ? list : []).slice(0, LOOKS_PER_REQUEST)) {
      const o = (x && typeof x === "object" ? x : {}) as { avatarId?: unknown; desc?: unknown; img?: unknown };
      if (await saveAvatarLook(shop.id, o.avatarId, o.desc, o.img)) kept++;
    }
    return json({ ok: true, kept });
  }
  if (intent === "styleOutfit") {
    const src = ((form.get("outfitImg") as string) || "").trim().slice(0, 2000);
    const desc = ((form.get("outfitDesc") as string) || "").trim().slice(0, 160);
    // WHO it is for (their id in the roster): the look is kept on that presenter
    const outfitAvatarId = ((form.get("outfitAvatarId") as string) || "").trim();
    if (!src || !desc) return json({ error: tr(lang, "Pick an avatar and an outfit first.") });
    // (what is asked for is read first, as every picture made from a member's words is)
    // (a CHARACTER, a monster or a soap actor is dressed too — every cast member has a wardrobe — and keeps the
    //  way it is drawn: "photorealistic" turned a cartoon into a person)
    const outfitDrawn = form.get("outfitDrawn") === "1";
    { const v = await (await import("../lib/prompt-safety.server")).screenCreatePrompt(`${outfitDrawn ? "A character" : "A real person"} dressed in ${desc}`); if (!v.ok) return json({ error: v.message }); }
    try {
      const { editSubjectIntoScene } = await import("../lib/image-generation.server");
      const absSrc = /^https?:\/\//i.test(src) ? src : `${externalOrigin(request)}${src.startsWith("/") ? "" : "/"}${src}`;
      const img = await editSubjectIntoScene(absSrc, outfitDrawn
        ? `Keep this EXACT character identical — same head, face, body, colours, proportions and the SAME art style and rendering as the picture; do NOT turn it into a different character or a real person. Change ONLY the clothing: dress them in ${desc}, fully dressed. A full-body picture, head to toe with the feet in frame, standing, facing the camera, plain light neutral studio background, no text, no watermark.`
        : `Keep this EXACT person identical — same face, hair, skin, build and identity; do NOT swap them for a different person. Change ONLY their clothing: dress them in ${desc}. A FULL-BODY photograph, head to toe with the shoes in frame, standing relaxed and facing the camera, soft studio lighting, photorealistic, sharp detailed face, plain light neutral studio background, no text, no watermark.`, 900);
      if (!img) return json({ error: tr(lang, "Couldn't make that outfit — try another.") });
      // Archive the generated outfit so it's saved alongside the merchant's other work.
      try {
        await db.asset.create({ data: {
          shopId: shop.id, type: "IMAGE_AD", status: "PENDING",
          title: `Wardrobe — ${desc.slice(0, 50)}`,
          bodyJson: JSON.stringify({ imageUrl: img, url: img, style: "WARDROBE", outfit: desc }),
          metaJson: JSON.stringify({ kind: "wardrobe", section: "creator", outfit: desc.slice(0, 120) }),
        } });
      } catch { /* archive is best-effort — never fail the gen on it */ }
      // …and KEPT ON THE PRESENTER: it shows on their card in Presenters and is offered again wherever
      // they are dressed (avatar-looks.ts). A look that cannot be kept never costs the picture.
      if (outfitAvatarId) { const { saveAvatarLook } = await import("../lib/avatar-looks.server"); await saveAvatarLook(shop.id, outfitAvatarId, desc, img); }
      return json({ img: /^https?:\/\//i.test(img) ? img : `${externalOrigin(request)}${img.startsWith("/") ? "" : "/"}${img}` });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't make that outfit — give it another go."), detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  if (intent === "previewFilmScenes") {
    // (in the background too — a music video's Start writes the song AND draws its pictures: script-jobs.server.ts)
    const draw = async (): Promise<Response> => {
    const genre = ((form.get("filmGenre") as string) || "").trim();
    let filmProps: string[] | undefined;
    const propsRaw = ((form.get("filmProps") as string) || "").trim();
    if (propsRaw) { try { const p = JSON.parse(propsRaw); if (Array.isArray(p)) filmProps = p.filter((x) => typeof x === "string").slice(0, 12); } catch { /* ignore malformed */ } }
    const customProps = parseCustomProps(form.get("filmCustomProps") as string);
    let approvedTreatment: Treatment | undefined;
    const approvedRaw = ((form.get("approvedTreatment") as string) || "").trim();
    if (approvedRaw) { try { const tObj = JSON.parse(approvedRaw); if (tObj && Array.isArray(tObj.scenes) && tObj.scenes.length) approvedTreatment = tObj; } catch { /* ignore malformed */ } }
    const scenes = clampScenes(parseInt((form.get("filmScenes") as string) || "", 10) || tmpl.defaultScenes);
    const heroUrl = ((form.get("filmHeroUrl") as string) || "").trim().slice(0, 2000) || undefined;
    const castExtra = parseCastExtra(form.get("filmCastExtra") as string);
    const castForScene = parseCastForScene(form.get("filmCastForScene") as string);
    const outfits = parseOutfits(form.get("filmOutfits") as string);
    const outfitImgs = parseOutfitImgs(form.get("filmOutfitImgs") as string);
    const pvArtistName = ((form.get("filmArtistName") as string) || "").trim().slice(0, 60);
    let pvCastNames: string[] | undefined;
    const pvCastRaw = ((form.get("filmCastNames") as string) || "").trim();
    if (pvCastRaw) { try { const a = JSON.parse(pvCastRaw); if (Array.isArray(a)) pvCastNames = a.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, 40)).slice(0, 4); } catch { /* ignore */ } }
    const filmAspect = ((form.get("filmAspect") as string) || "").trim();
    try {
      if (narrated) {
        // NARRATED: one picture a scene; picked cast are drawn from their own pictures.
        let tr0 = approvedTreatment as unknown as import("../lib/film-engine.server").FilmTreatment | undefined;
        if (!tr0) tr0 = await previewFilmTreatment({ shopId: shop.id, template: tmpl.key, topic, ...(ownPeople ? { ownPeople } : {}), sceneCount: scenes, ...(toldSecs ? { toldSecs } : {}), ...(gore ? { gore } : {}), ...(toldStill ? { still: true } : {}), contentLang: writeLang, mode: "narrated", ...(filmTeller ? { teller: filmTeller } : {}), cast: storyCast.map((c) => ({ name: c.name, desc: c.look, kind: c.kind, faceUrl: c.faceUrl, ...(c.role ? { role: c.role } : {}), ...(c.knownFor?.length ? { knownFor: c.knownFor } : {}) })), castGenders: ownPeople ? undefined : parseCastGenders(form.get("filmCastGenders") as string), series });
        const { narratedSceneSeeds } = await import("../lib/narrated-story.server");
        // (the story's own cast is drawn here — a portrait each — unless it is the next episode of a series,
        //  which opens with the faces the last one had)
        // (the IDEA rides along: a scene whose words name no time of day is drawn at the idea's — a "night ferry"
        //  told over pale misty daylight, the first long told story, 2026-11-25 — story-picture.ts → storyNight)
        const r = await narratedSceneSeeds({ template: tmpl.key, treatment: tr0, cast: storyCast, aspect: filmAspect, castRef: seriesCastRef || null, idea: topic });
        if (!r.sceneImgs.some(Boolean)) return json({ error: tr(lang, "Couldn't preview the scenes — try again in a moment.") });
        // (sceneFaults / sceneChecks: a picture kept with someone still missing is flagged on its card)
        // (THE WARDROBE, FOR THE OPERATOR — narrated-story.server.ts → wardrobeTrace: what the writer dressed each picked person
        //  in, and what each scene's picture was dressed as; readable right after "Write it and draw it", before any Generate)
        const wardrobe = isAdminEmail(account.email) ? (await import("../lib/narrated-story.server")).wardrobeTrace({ treatment: tr0, cast: storyCast, template: tmpl.key, idea: topic }) : undefined;
        // (…and where each scene was set: its place, whether that place had a design sheet, whether its picture was drawn WITH it)
        const places = isAdminEmail(account.email) ? { ...(await import("../lib/narrated-story.server")).placeTrace({ treatment: tr0, castRef: r.castRef, idea: topic }), passed: r.placePassed || [], goes: r.sceneGoes || [] } : undefined;
        // (…and the story's one key object — natural-lines.ts → TOLD_KEY_OBJECT; "" when the writer gave none)
        if (places) (places as Record<string, unknown>).key = tr0?.keyObject || "";
        return json({ ok: true, sceneImgs: r.sceneImgs, sceneFaults: r.sceneFaults, sceneChecks: r.sceneChecks, treatment: tr0, propForScene: {}, castRef: r.castRef, castCards: r.castCards, ...(wardrobe ? { wardrobe } : {}), ...(places ? { places } : {}) });
      }
      if (tmpl.lipSyncSinger) {
        // Music Video engine: artist hero (merchant-picked avatar or auto-cast) + extra cast + props.
        const { previewMusicVideoScenes } = await import("../lib/music-video-pipeline.server");
        const r = await previewMusicVideoScenes({ shopId: shop.id, topic, genre, sceneCount: scenes, sceneSeconds: filmSceneSeconds, props: filmProps, customProps, heroUrl, castExtra, castForScene, outfits, outfitImgs, artistName: pvArtistName, castNames: pvCastNames, artistGender: parseArtistGender(form.get("filmArtistGender") as string), castGenders: parseCastGenders(form.get("filmCastGenders") as string), featureNames: parseFeature(form.get("filmFeature") as string).map((f) => f.name), songStyle: String(form.get("filmSongStyle") || "").trim().slice(0, 30), songNote: String(form.get("filmSongNote") || "").slice(0, 300), ...(songFileOf(String(form.get("filmSongUrl") || "")) ? { songUrl: `/renders/${songFileOf(String(form.get("filmSongUrl") || ""))}` } : {}), aspect: filmAspect, treatment: approvedTreatment as unknown as Parameters<typeof previewMusicVideoScenes>[0]["treatment"] });
        const sceneImgs = (r.sceneImgs || []).map((u) => u || null);
        if (!sceneImgs.some(Boolean)) return json({ error: tr(lang, "Couldn't preview the scenes — try again in a moment.") });
        // sceneFaults: how each cast picture fared when it was looked at (0 = right, more = worth a re-roll)
        // sceneChecks: what the check read off each kept picture (null = it was not looked at)
        return json({ ok: true, sceneImgs, sceneFaults: r.sceneFaults, sceneChecks: r.sceneChecks, treatment: r.treatment, propForScene: r.propForScene, artistRef: r.artistRef, castRefs: r.castRefs });
      }
      // generateFilm engine (Kids Music Video / narrated story formats) — cast-locked scene seeds.
      const { previewFilmSceneSeeds } = await import("../lib/film-engine.server");
      const r = await previewFilmSceneSeeds({ shopId: shop.id, template: tmpl.key, topic, sceneCount: scenes, treatment: approvedTreatment as unknown as Parameters<typeof previewFilmSceneSeeds>[0]["treatment"], product: tmpl.needsProduct ? { title: productTitle, imageUrl: productImageUrl, description: productDescription } : undefined });
      const sceneImgs = (r.sceneImgs || []).map((u) => u || null);
      if (!sceneImgs.some(Boolean)) return json({ error: tr(lang, "Couldn't preview the scenes — try again in a moment.") });
      return json({ ok: true, sceneImgs, treatment: r.treatment, propForScene: {}, castRef: r.castRef });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't preview the scenes — try again."), detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
    };
    if (form.get("bg") === "1") {
      const { startScriptJob } = await import("../lib/script-jobs.server");
      return json({ scriptJob: startScriptJob(shop.id, "scenes", draw, { error: tr(lang, "Couldn't preview the scenes — try again.") }) });
    }
    return draw();
  }

  // FREE — RE-ROLL one storyboard scene (reusing the artist hero) when it came back wrong (prop
  // missing / an uninvited character). Fast — just that one still, not the whole batch.
  if (intent === "rerollFilmScene") {
    const artistRef = ((form.get("artistRef") as string) || "").trim().slice(0, 2000);
    const castRef = ((form.get("castRef") as string) || "").trim().slice(0, 4000);
    const sceneVisual = ((form.get("sceneVisual") as string) || "").trim().slice(0, 1500);
    const sceneIndex = parseInt((form.get("sceneIndex") as string) || "0", 10) || 0;
    const propKey = ((form.get("propKey") as string) || "").trim() || undefined;
    const genre = ((form.get("filmGenre") as string) || "").trim();
    const rerollAspect = ((form.get("filmAspect") as string) || "").trim();
    let sceneCastRefs: string[] = [];
    const scrRaw = ((form.get("sceneCastRefs") as string) || "").trim();
    if (scrRaw) { try { const a = JSON.parse(scrRaw); if (Array.isArray(a)) sceneCastRefs = a.filter((x) => typeof x === "string").slice(0, 2); } catch { /* ignore */ } }
    const rerollCustomProps = parseCustomProps(form.get("filmCustomProps") as string);
    // The scene's CURRENT type + the video's scene count, so the re-roll frames the shot for what it is now.
    const rerollKindRaw = ((form.get("sceneKind") as string) || "").trim();
    const rerollKind = rerollKindRaw === "perform" || rerollKindRaw === "broll" ? rerollKindRaw : undefined;
    const rerollSceneCount = parseInt((form.get("sceneCount") as string) || "", 10) || undefined;
    // A featured verse: the co-star who LEADS this scene (their own performance), as their styled picture.
    const rerollLeadRef = ((form.get("sceneLeadRef") as string) || "").trim().slice(0, 2000) || undefined;
    if (!sceneVisual) return json({ error: tr(lang, "Preview the scenes first."), sceneIndex });
    try {
      let img: string | null = null;
      let faults: number | null = null;
      // what the check read off the picture (a music video's cast still) — null = it was not looked at
      let check: unknown = null;
      // the scene's words as they are drawn (rewritten below when its cast was just changed)
      let visualNow = sceneVisual;
      // a told story's own cast after this draw (a character first seen in THIS scene gets its portrait now)
      let ownCast: { castRef: string | null; castCards: StoryCastRef[] } | null = null;
      if (narrated) {
        // the scene as it reads NOW (the maker may have edited the words), drawn again on its own
        let scenesNow: Array<{ visual: string; caption?: string }> = [];
        let castBible: string[] = [];
        // (the story's PLACES ride with its treatment: a scene drawn again is set where it was — story-picture.ts)
        let placeBible: string[] = [];
        // (…and the starter it was written from, when the maker typed no idea of their own — its night counts too)
        let nudgeNow: string | undefined;
        try { const tObj = JSON.parse(((form.get("approvedTreatment") as string) || "").trim() || "{}"); if (Array.isArray(tObj.scenes)) scenesNow = tObj.scenes; if (Array.isArray(tObj.cast)) castBible = tObj.cast.filter((x: unknown) => typeof x === "string"); if (Array.isArray(tObj.places)) placeBible = tObj.places.filter((x: unknown) => typeof x === "string").slice(0, 2); if (typeof tObj.nudge === "string") nudgeNow = tObj.nudge.slice(0, 400); } catch { /* fall back to the one scene */ }
        if (!scenesNow[sceneIndex]) { scenesNow = []; scenesNow[sceneIndex] = { visual: sceneVisual }; for (let k = 0; k < sceneIndex; k++) scenesNow[k] = { visual: "" }; }
        else scenesNow[sceneIndex] = { ...scenesNow[sceneIndex], visual: sceneVisual };
        const { narratedSceneSeeds } = await import("../lib/narrated-story.server");
        const r = await narratedSceneSeeds({ template: tmpl.key, treatment: { title: "", musicMood: "", cast: castBible, places: placeBible, scenes: scenesNow.map((x) => ({ visual: String(x?.visual || ""), caption: String(x?.caption || "") })), ...(nudgeNow ? { nudge: nudgeNow } : {}) }, cast: storyCast, aspect: rerollAspect, only: sceneIndex, castRef: castRef || null, idea: topic });
        img = r.sceneImgs[sceneIndex] || null;
        ownCast = { castRef: r.castRef, castCards: r.castCards };
        faults = r.sceneFaults[sceneIndex] ?? null; check = r.sceneChecks[sceneIndex] ?? null;
      } else if (tmpl.lipSyncSinger) {
        if (!artistRef) return json({ error: tr(lang, "Preview the scenes first."), sceneIndex });
        // THE WORDS FOLLOW THE CAST (mv-recast.ts): the scene's Cast editor says who is in the scene now.
        // Words that would be wrong for them — another lead, or the name of someone who has left it — are
        // rewritten first; the picture is drawn from the NEW words, and they go back to the card.
        const who = parseSceneWho(form.get("sceneWho") as string);
        if (who) {
          const { recastSceneText } = await import("../lib/mv-recast.server");
          const rc = await recastSceneText(sceneVisual, who, rerollKind === "perform");
          visualNow = rc.visual;
          if (rc.by !== "kept") console.log(`[mv-recast] scene ${sceneIndex + 1} — its words were rewritten for its cast (by the ${rc.by})`);
        }
        const { rerollMusicVideoScene } = await import("../lib/music-video-pipeline.server");
        const r = await rerollMusicVideoScene({ artistRef, sceneIndex, propKey, genre, castRefs: sceneCastRefs, aspect: rerollAspect, customProps: rerollCustomProps, kind: rerollKind, sceneCount: rerollSceneCount, sceneSeconds: filmSceneSeconds, leadRef: rerollLeadRef, manner: String(form.get("filmManner") || "").replace(/\s+/g, " ").trim().slice(0, 90),
          sceneVisual: visualNow,
        });
        img = r.img; faults = r.faults; check = r.reading ?? null;
      } else {
        const { rerollFilmSceneSeed } = await import("../lib/film-engine.server");
        // (2026-11-22) the cast in the writer's words and where the scene is ride along, so a re-rolled scene is
        // told who is who and where — as a first-drawn one is
        let castWords: string[] = [];
        try { const a = JSON.parse(((form.get("sceneCastWords") as string) || "[]").slice(0, 4000)); if (Array.isArray(a)) castWords = a.filter((x) => typeof x === "string").slice(0, 6); } catch { /* none sent */ }
        const sceneWhere = ((form.get("sceneWhere") as string) || "").trim().slice(0, 300);
        img = await rerollFilmSceneSeed({ template: tmpl.key, sceneVisual, castRef: castRef || undefined, cast: castWords, where: sceneWhere || undefined });
      }
      if (!img) return json({ error: tr(lang, "Couldn't re-roll that scene — try again."), sceneIndex });
      return json({ ok: true, sceneIndex, img, faults, check, ...(visualNow !== sceneVisual ? { visual: visualNow } : {}), ...(ownCast ? ownCast : {}) });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't re-roll that scene — try again."), sceneIndex, detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  // FREE — DRAW ONE OF A TOLD STORY'S OWN CHARACTERS AGAIN (story-picture.ts): the maker does not like how
  // one of them came out. A new portrait, and every scene that names them drawn again from it — nobody else
  // changes, no other scene is touched, no word is rewritten.
  if (intent === "recastStoryCharacter") {
    const name = ((form.get("castName") as string) || "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!narrated || !name) return json({ error: tr(lang, "Preview the scenes first.") });
    let tObj: { scenes?: unknown; cast?: unknown; places?: unknown; nudge?: unknown } = {};
    try { tObj = JSON.parse(((form.get("approvedTreatment") as string) || "").trim() || "{}"); } catch { /* nothing to draw from */ }
    const scenesNow = Array.isArray(tObj.scenes) ? (tObj.scenes as Array<{ visual?: unknown; caption?: unknown }>).slice(0, 12).map((x) => ({ visual: String(x?.visual || "").slice(0, 1500), caption: String(x?.caption || "") })) : [];
    const castBible = Array.isArray(tObj.cast) ? (tObj.cast as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 8) : [];
    const placeBible = Array.isArray(tObj.places) ? (tObj.places as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 2) : [];
    if (!scenesNow.length) return json({ error: tr(lang, "Preview the scenes first.") });
    try {
      const { recastStoryCharacter } = await import("../lib/narrated-story.server");
      // (the idea — and the starter, when there was no idea — ride along: a scene drawn again is at the idea's time of day)
      const recastNudge = typeof tObj.nudge === "string" ? tObj.nudge.slice(0, 400) : "";
      const r = await recastStoryCharacter({ template: tmpl.key, treatment: { title: "", musicMood: "", cast: castBible, places: placeBible, scenes: scenesNow, ...(recastNudge ? { nudge: recastNudge } : {}) }, cast: storyCast, aspect: ((form.get("filmAspect") as string) || "").trim(), castRef: ((form.get("castRef") as string) || "").trim().slice(0, 4000) || null, name, idea: topic });
      if (!r || !r.scenes.some((i) => r.sceneImgs[i])) return json({ error: tr(lang, "Couldn't draw {name} again — try again.", { name }), recastName: name });
      return json({ ok: true, recastName: name, scenes: r.scenes, sceneImgs: r.sceneImgs, sceneFaults: r.sceneFaults, sceneChecks: r.sceneChecks, castRef: r.castRef, castCards: r.castCards });
    } catch (e) {
      return json({ error: tr(lang, "Couldn't draw {name} again — try again.", { name }), recastName: name, detail: e instanceof Error ? e.message.slice(0, 160) : String(e) });
    }
  }

  // PAID — enqueue the render. Charge by the ACTUAL scene count (the approved
  // treatment's length if one was approved, else the slider), so the quote the
  // merchant saw == the debit. The queue's refundPrepaidOnce returns chargedTokens
  // on terminal failure; this catch covers a charge that never gets a job row.
  if (intent === "film" || intent === "drawFilmSeeds") {
    const seedsOnly = intent === "drawFilmSeeds";
    // FREE FILMS, CAPPED — OFF until the owner turns it on. While films cost 0 tokens (plan-config
    // FILM_BASE / FILM_PER_SCENE), one account could render hundreds of dollars of acted films a day (Kling
    // ≈ $0.28 a second). FILM_FREE_DAILY_CAP=<n> in the environment limits each account to n films in any
    // 24 hours. Admins are never capped, and the cap stops applying the moment films have a price.
    // (…and never for the board's pictures: a board is not a film — it has a budget of its own, below)
    // THE PRICE IS ON (2026-12-09): films are charged filmQuote unless FILM_PRICED=off — and only then is this cap read.
    const filmPriced = filmPricedFrom(process.env.FILM_PRICED) && !isAdminEmail(account.email);
    const freeCap = parseInt(process.env.FILM_FREE_DAILY_CAP || "", 10);
    if (!seedsOnly && Number.isFinite(freeCap) && freeCap > 0 && !filmPriced && estimateFilmTokens(1) === 0 && !isAdminEmail(account.email)) {
      const made = await db.job.count({
        where: { shopId: shop.id, type: "GENERATE_VIDEO_AD", createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, payload: { contains: '"contentType":"film"' } },
      });
      if (made >= freeCap) return json({ error: tr(lang, "You've made {n} films in the last 24 hours. Movie Maker is free while we finish it, so it's limited to {n} a day for now — come back tomorrow for more.", { n: freeCap }) });
    }
    // THE BOARD'S REAL SCENE PICTURES (drawFilmSeeds — film-seeds.ts, FILM_BOARD_SEEDS): asked with the Generate form itself
    // and read below EXACTLY as the film is — the cast and its thing, the shape, the outfits, the script, the series — then
    // handed to a seed job as the film's own payload, so the picture on a sheet is the picture the film would draw. Free.
    // An acted film's only, with a script (the review's finding 4: never a told, sung, lip-synced or drawn-and-told one);
    // anything else is answered "none", and the board stays the plain sheet.
    const noSeeds = (none: FilmSeedsState["none"], budgetLeft = 0): FilmSeedsState => ({ jobId: "", status: "done", places: {}, drawing: "", wanted: [], none, filmPrint: "", fresh: true, budgetLeft });
    if (seedsOnly) {
      const none: FilmSeedsState["none"] = !filmBoardSeedsOn() ? "switch-off"
        : !seedsAllowedFor(tmpl, narrated ? "narrated" : undefined) || (tmpl.drawn && !drawnActed) ? "not-two"
        : !((form.get("approvedTreatment") as string) || "").trim() ? "no-script" : "";
      if (none) return json({ seeds: noSeeds(none) });
    }
    const approvedRaw = ((form.get("approvedTreatment") as string) || "").trim();
    let approvedTreatment: string | undefined;
    let scenes = clampScenes(parseInt((form.get("filmScenes") as string) || "", 10) || tmpl.defaultScenes);
    // (a written lean script's own run, for the price — filmQuote's runSeconds, the same figure the page quotes with)
    let scriptRun: number | undefined;
    // (…and as today's engine times it — the price of a film the lean engine will not make: the review, 12-19)
    let scriptRunToday: number | undefined;
    // (…and who speaks in it: a thing given lines keeps its character voice — lean-fallback.ts → script)
    let scriptScenes: Array<{ caption?: string | null }> | null = null;
    if (approvedRaw) {
      try {
        const t = JSON.parse(approvedRaw) as { scenes?: unknown[]; targetSeconds?: unknown };
        const n = Array.isArray(t.scenes) ? t.scenes.length : 0;
        if (n > 0) { approvedTreatment = approvedRaw; scenes = clampScenes(n); scriptScenes = t.scenes as Array<{ caption?: string | null }>; }
        if (n > 0 && Number(t.targetSeconds) > 0) {
          scriptRun = leanRunSeconds(t.scenes as Array<{ caption?: string; beat?: string; secs?: unknown }>, Number(t.targetSeconds), tmpl.key);
          scriptRunToday = leanRunSeconds(t.scenes as Array<{ caption?: string; beat?: string; secs?: unknown }>, Number(t.targetSeconds), tmpl.key, { ...process.env, LEAN_WHOLE_SHOT: "off" });
        }
      } catch { /* malformed — fall back to the slider count + engine-written treatment */ }
    }
    // Per-scene APPROVED storyboard frames (Test Movie) — index-aligned with scenes;
    // an entry overrides that scene's auto-seed so it lands as the merchant staged it.
    let approvedFrames: (string | null)[] | undefined;
    const framesRaw = ((form.get("approvedFrames") as string) || "").trim();
    if (framesRaw) {
      try { const f = JSON.parse(framesRaw); if (Array.isArray(f)) approvedFrames = f.map((x) => (typeof x === "string" && x ? x : null)); } catch { /* ignore malformed */ }
    }
    // Locked cast (name + face + voice per character) the merchant cast in the UI —
    // drives per-shot identity conditioning and the voice pin in the render.
    let cast: Array<{ name: string; faceUrl: string | null; voiceId: string | null; kind?: "person" | "cartoon" | "monster"; look?: string; role?: CastRole }> | undefined;
    const castRaw = ((form.get("cast") as string) || "").trim();
    if (castRaw) {
      try {
        const c = JSON.parse(castRaw);
        if (Array.isArray(c)) {
          const named = c.filter((x) => x && typeof x.name === "string" && x.name.trim());
          // THE FILM'S THING (2026-11-25): a Horror film's monster, or the portrait drawn of its script's own threat,
          // comes as the one entry with `role: "threat"` — the first; the cast's own eight come before it
          const thingAt = named.findIndex((x) => !!castRoleOf(x).role);
          const mapped = named
            .map((x, k) => ({
              name: String(x.name).slice(0, 80), faceUrl: x.faceUrl ? String(x.faceUrl).slice(0, 2000) : null, voiceId: x.voiceId ? String(x.voiceId).slice(0, 80) : null,
              // what a cast member IS, when it is not a person — with what it looks like, in the maker's own words
              // (…and the thing's look is kept whatever it is: the threat a script invented is a figure, not a creature)
              ...(x.kind === "cartoon" || x.kind === "monster" ? { kind: x.kind as "cartoon" | "monster", look: typeof x.look === "string" ? x.look.replace(/\s+/g, " ").trim().slice(0, 220) : "" } : k === thingAt && typeof x.look === "string" ? { look: x.look.replace(/\s+/g, " ").trim().slice(0, 220) } : {}),
              ...(k === thingAt ? castRoleOf(x) : {}),
            }))
            .filter((x, k) => k < 8 || k === thingAt);
          if (mapped.length) cast = mapped;
        }
      } catch { /* ignore malformed */ }
    }
    // A cast voice must be a stock voice or one of THIS shop's own voices — never an id the client made
    // up (which could be another shop's cloned voice).
    if (cast) {
      const { shopVoiceClones } = await import("../lib/voice-clone.server");
      const mine = new Set((await shopVoiceClones(shop.id)).map((v) => v.voiceId));
      cast = cast.map((c) => ({ ...c, voiceId: c.voiceId && (AVATAR_VOICE_IDS.has(c.voiceId) || isCharacterVoice(c.voiceId) || mine.has(c.voiceId)) ? c.voiceId : null }));
    }
    // NARRATED: who tells it, and how the words are put on screen. A narrator is a stock voice, a
    // character voice, or one of THIS shop's own voices — anything else falls back to the format's own.
    let filmNarrator = "";
    const filmCaptions: CaptionStyle = captionStyleOf(((form.get("filmCaptions") as string) || "").trim(), "off");
    if (narrated) {
      const want = ((form.get("filmNarrator") as string) || "").trim().slice(0, 80);
      if (want && (AVATAR_VOICE_IDS.has(want) || isCharacterVoice(want))) filmNarrator = want;
      else if (want) {
        const { shopVoiceClones } = await import("../lib/voice-clone.server");
        if ((await shopVoiceClones(shop.id)).some((v) => v.voiceId === want)) filmNarrator = want;
      }
    }
    // (DRAMA'S TELLER — `filmTeller` — is read with the picked cast, above: storyCast)
    // The picked cast rides along with what each one IS and looks like (a creature stays a creature).
    if (storyCast.length) {
      const byName = new Map(storyCast.map((c) => [nameTok(c.name), c]));
      if (cast) cast = cast.map((c) => { const p = c.kind ? undefined : byName.get(nameTok(c.name)); return p && p.kind !== "person" && c.faceUrl === p.faceUrl ? { ...c, kind: p.kind, look: p.look } : c; });
      else if (narrated) cast = storyCast.map((c) => ({ name: c.name, faceUrl: c.faceUrl, voiceId: null, kind: c.kind, look: c.look }));
      // AN ACTED FILM MADE IN ONE PRESS has no storyboard to cast it in: the people picked on the Cast card
      // ARE its cast — their pictures and their own voices (dialogue-cast.ts → pickedAsCast). They were sent
      // and dropped: a Short Film made on 2026-11-24 with OMAR + ROSA picked was acted by two strangers.
      // (With a storyboard the page sends the cast it shows, above — an emptied one stays empty.)
      else if (tmpl.dialogue && !approvedTreatment) {
        const { shopVoiceClones } = await import("../lib/voice-clone.server");
        const mine = new Set((await shopVoiceClones(shop.id)).map((v) => v.voiceId));
        const acted = pickedAsCast(storyCast, (v) => AVATAR_VOICE_IDS.has(v) || isCharacterVoice(v) || mine.has(v));
        if (acted.length) cast = acted;
      }
    }
    // THE MONSTER PICKED ON THE CAST STEP, WITH A SCRIPT WRITTEN (2026-11-25): it is not one of the script's
    // characters, so a storyboard's cast has no row for it — the page sends it after them (`role: "threat"`); a cast
    // sent without it still gets it here, from the picks, so the film's thing is never dropped on the way.
    const pickedThing = storyCast.find((c) => c.role === "threat" && !!c.faceUrl);
    if (pickedThing && tmpl.dialogue && !narrated && approvedTreatment && !(cast || []).some((c) => c.role === "threat")) {
      cast = [...(cast || []), { name: pickedThing.name, faceUrl: pickedThing.faceUrl, voiceId: null, ...(pickedThing.kind !== "person" ? { kind: pickedThing.kind } : {}), look: pickedThing.look, role: "threat" as const }];
    }
    // "Lock these voices" (dialogue films): every character speaks in exactly the voice picked for them.
    const filmLockVoices = ((form.get("filmLockVoices") as string) || "") === "1";
    // Swappable render engine (Test Movie): Kling 3 Omni is the DEFAULT (owner A/B win —
    // cheaper, quality held); "veo" switches to premium Veo 3. Only Test Movie reads it.
    // (VEO'S COST IS NOT VERIFIED — film-engine-costs.ts: an operator's until it is; anyone else's film is Kling's)
    const dialogueEngine = ((form.get("dialogueEngine") as string) || "").trim() === "veo" && engineOfferedTo("veo", isAdminEmail(account.email)) ? "veo" : "kling3";
    // (A CHEAPER ENGINE ON TRIAL — an operator's film only; nothing on the page sends it: fal-video-body.ts)
    const filmTrialEngine = isAdminEmail(account.email) ? trialEngineOf(((form.get("filmTrialEngine") as string) || "").trim()) : "";
    // THE ENGINE, A REAL CHOICE (film-engine-choice.ts): the Engine step's pick, read only from an account it is offered to — an
    // acted film's only. What it puts on the job (engineJobFields) is spread after dialogueEngine below, so it is what is made.
    const engineJob = !narrated && engineChoiceOffered(filmEngineChoiceMode(process.env), isAdminEmail(account.email)) && filmEngineOf(form.get("filmEngine")) && engineOfferedTo(filmEngineOf(form.get("filmEngine")), isAdminEmail(account.email))
      ? engineJobFields(filmEngineOf(form.get("filmEngine")) as FilmEngineKey) : null;
    // THE ENGINE THIS FILM'S JOB CARRIES — built here, from picks checked above, and put on the job as it is: the price below
    // is read from THESE fields (film-engine-costs.ts → priceEngineOfJob), never from a price the page sent.
    // …and THE ENGINE A TOLD STORY MOVES ON (storyEngineFor): Kling 4 for every account; the one picked for this film where
    // the pick is offered (operators, until the owner has seen the control); null — as today — only under STORY_ENGINE=today
    const storyEngine = narrated ? storyEngineFor({ picked: form.get("filmStoryEngine"), admin: isAdminEmail(account.email), env: process.env, per: toldPer ?? NARRATOR_PACE[filmNarrator] }) : null;
    const jobEngine = { dialogueEngine, ...(filmTrialEngine ? { filmTrialEngine } : {}), ...(engineJob || {}), ...(storyEngine ? { filmStoryEngine: storyEngine.id } : {}) };
    const filmAspectRaw = ((form.get("filmAspect") as string) || "").trim();
    const filmAspect = filmAspectRaw === "16:9" || filmAspectRaw === "1:1" ? filmAspectRaw : "9:16";
    // Music Video genre (rap/pop/rock/rnb/country) — only the lip-sync Music Video reads it.
    const filmGenre = ((form.get("filmGenre") as string) || "").trim();
    // …and how fast it is CUT. Unset = the genre's own pace; anything that isn't a pace is dropped.
    const filmPaceRaw = ((form.get("filmPace") as string) || "").trim();
    const filmPace = isPace(filmPaceRaw) ? filmPaceRaw : "";
    // BYO-song: a merchant-uploaded track URL (from /api/film-song-upload) used INSTEAD of generating one.
    const filmSongUrl = ((form.get("filmSongUrl") as string) || "").trim();
    // Artist (Music Video) — the merchant picked one of their avatars to BE the star (empty = auto-cast).
    const filmHeroUrl = ((form.get("filmHeroUrl") as string) || "").trim().slice(0, 2000);
    // Props (Music Video) — keys the merchant picked, woven into the scenes. JSON array of strings.
    let filmProps: string[] | undefined;
    const propsRaw = ((form.get("filmProps") as string) || "").trim();
    if (propsRaw) { try { const p = JSON.parse(propsRaw); if (Array.isArray(p)) filmProps = p.filter((x) => typeof x === "string").slice(0, 12); } catch { /* ignore malformed */ } }
    // Custom props (AI-made or the merchant's own photo) — each carries its own image to seed from.
    const filmCustomProps = parseCustomProps(form.get("filmCustomProps") as string);
    // Extra cast (Music Video) — co-stars beyond the lead, composed into perform scenes.
    const filmCastExtra = parseCastExtra(form.get("filmCastExtra") as string);
    // Per-scene cast (Music Video owner edit) — scene index → the cast imgs featured in that scene.
    const filmCastForScene = parseCastForScene(form.get("filmCastForScene") as string);
    // Wardrobe (Music Video owner edit) — cast member img → an outfit description.
    const filmOutfits = parseOutfits(form.get("filmOutfits") as string);
    // …and the approved picture of each picked outfit: they are styled from it (the wardrobe is locked).
    const filmOutfitImgs = parseOutfitImgs(form.get("filmOutfitImgs") as string);
    // Names (Music Video) — the picked avatar + co-stars, so the writer never invents "AI slop" names.
    const genArtistName = ((form.get("filmArtistName") as string) || "").trim().slice(0, 60);
    let genCastNames: string[] | undefined;
    const genCastRaw = ((form.get("filmCastNames") as string) || "").trim();
    if (genCastRaw) { try { const a = JSON.parse(genCastRaw); if (Array.isArray(a)) genCastNames = a.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, 40)).slice(0, 4); } catch { /* ignore */ } }
    const genArtistGender = parseArtistGender(form.get("filmArtistGender") as string);
    const genCastGenders = parseCastGenders(form.get("filmCastGenders") as string);
    // Avatar-voice singing (opt-in beta) — sing the song in the picked avatar's OWN voice (seed-vc).
    const genSingVoice = ((form.get("filmSingVoice") as string) || "") === "1";
    // (THE STAR'S OWN VOICE — the owner, 2026-12-31: "incorporate the byo voice… or use actors saved voices". The page
    //  says only that it is wanted; WHOSE voice is read here from the star's own picture — the voice they were cast with,
    //  or the one this shop gave them (their own recorded voice included): mv-voices.server.ts. An id the page sends is
    //  never used: it could be another shop's.)
    let genArtistVoiceId = "";
    // (never over a song they brought: their track is not re-voiced)
    if (tmpl.lipSyncSinger && genSingVoice && !filmSongUrl) {
      const star = ((form.get("filmHeroUrl") as string) || "").trim().slice(0, 2000);
      if (star) { const v = await (await import("../lib/mv-voices.server")).singVoiceForImg(shop.id, star); if (v) genArtistVoiceId = v.voiceId; }
    }
    // A FEATURED VERSE (Music Video) — the co-stars who sing a verse in their OWN voice. The page says
    // only WHO; whose voice that is, is decided here from the co-star's own picture (the voice they were
    // cast with, or the one this shop gave them — mv-voices.server.ts), never from an id the page sends.
    // The singer must be one of the co-stars actually in this video.
    let filmFeatureVoices: Array<{ name: string; voiceId: string; pitch: number; gender: "m" | "f" }> = [];
    if (tmpl.lipSyncSinger && filmCastExtra?.length) {
      const asked = parseFeature(form.get("filmFeature") as string);
      if (asked.length) {
        const { singVoiceForImg } = await import("../lib/mv-voices.server");
        for (const m of filmCastExtra) {
          if (!asked.some((f) => nameTok(f.name) === nameTok(m.name))) continue;
          const v = await singVoiceForImg(shop.id, m.img);
          if (v) filmFeatureVoices.push({ name: m.name, ...v });
        }
      }
    }
    // Pre-approved per-scene STILLS (Music Video storyboard) — render these EXACT images, no re-seed.
    // Keep positions (a null = that scene seeds fresh), so the index stays aligned with the scenes.
    let approvedSceneImgs: (string | null)[] | undefined;
    const seedsRaw = ((form.get("approvedSceneImgs") as string) || "").trim();
    if (seedsRaw) { try { const s = JSON.parse(seedsRaw); if (Array.isArray(s) && s.length) approvedSceneImgs = s.map((x) => (typeof x === "string" && x ? x.slice(0, 2000) : null)); } catch { /* ignore malformed */ } }
    // THE PRICE (2026-12-09 — film-length.ts → filmQuote, the one function the page quotes with): a story by the seconds
    // the Length slider says it runs, at its rung (film-length.ts's rates, derived from film-engine-costs.ts's table — a told story is
    // "still" when asked for over its stills or when this server's pictures cannot move, as the page says it); a sung film
    // by the seconds it runs (its scenes × each scene's seconds) at the acted rate. `scenes` is the count made: the approved
    // script's, else the slider's — and the page quotes that same count. FILM_PRICED=off: free, as before (the estimate
    // of plan-config.ts, 0, and the daily cap above).
    // (an acted film at the rate of the engine its job carries — "Engine type will need to change the specific token costs")
    // (…and Kling 3's for a film the lean path will not make: a cartoon, a creature or the thing in its cast, a face not ours,
    //  a voice the maker chose — lean-fallback.ts, the page's own call with the cast it posted)
    const quoteEngine = priceEngineOfFilm({ narrated, ...jobEngine, photoreal: !tmpl.drawn && !tmpl.cartoon && !tmpl.sing, cast: cast || null, lockVoices: !!cast && filmLockVoices, leanMode: leanMode(process.env), admin: isAdminEmail(account.email), script: scriptScenes,
      leanCustom: leanCustomMode(process.env), ownFigures: !narrated && cast && leanCustomAllowed(leanCustomMode(process.env), isAdminEmail(account.email)) ? await (await import("../lib/own-elements.server")).ownFigureFaces(shop.id).catch(() => [] as string[]) : [] });
    const quote = filmQuote({
      way: narrated ? "narrated" : "acted",
      still: narrated && (storyPicturesOf(form.get("filmPictures")) === "still" || !storyMotionOn()),
      scenes,
      per: narrated ? toldPer ?? NARRATOR_PACE[filmNarrator] : undefined,
      // (the Kids Music Video — sung, not lip-synced — is at the acted rate too: errs toward profit until its cost is re-measured)
      ...(tmpl.lipSyncSinger || tmpl.sung ? { mvSeconds: scenes * filmSceneSeconds } : {}),
      ...(tmpl.lipSyncSinger && engineJob ? { mvEngine: engineJob.filmEngine } : {}),
      // (…the run timed as the engine that films it times it)
      ...(!narrated && scriptRun ? { runSeconds: madeLean(String(quoteEngine)) ? scriptRun : scriptRunToday || scriptRun } : {}),
      engine: quoteEngine,
    });
    const cost = filmPriced ? quote.tokens : estimateFilmTokens(tmpl.lipSyncSinger ? mvBillScenes(scenes, filmSceneSeconds) : scenes);
    // EDIT STORY (story-edit.ts): a narrated story opened from a finished one and told again carries over
    // what the page is not trusted to say — the language it is told in, the first story it is a telling
    // of, and its music bed. Read from THIS shop's own story; any other id is an ordinary new story.
    const editFrom = ((form.get("editFrom") as string) || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
    const edited = narrated && editFrom ? await editCarryFor(shop.id, editFrom, shop.contentLang) : null;

    // WHAT THE FILM IS MADE OF — the job's payload, but for what it was paid (below). One object: the film is queued with
    // it, and so is the board's seed job (drawFilmSeeds), so a seed is drawn from exactly what the film would draw it from.
    const filmJob: Record<string, unknown> = {
        section: "creator", contentType: "film",
        filmTemplate: tmpl.key, filmTopic: topic, filmScenes: scenes,
        approvedTreatment,
        ...(approvedFrames ? { approvedFrames } : {}),
        ...(cast ? { cast } : {}),
        ...(cast && filmLockVoices ? { filmLockVoices: true } : {}),
        ...(narrated ? { filmMode: "narrated", ...(filmNarrator ? { filmNarrator } : {}) } : {}),
        ...(gore ? { filmGore: true } : {}),
        ...(narrated && filmTeller ? { filmTeller } : {}),
        // (…told in the language it was written in — an edited story's own, below, wins)
        ...(narrated && askedLang ? { filmLang: askedLang } : {}),
        // THE LADDER (story-motion.ts): a told story asked for over STILL pictures — nothing is spent on motion
        ...(narrated && storyPicturesOf(form.get("filmPictures")) === "still" ? { filmPictures: "still" } : {}),
        // …and THE CAMERA its stills move by (story-motion.ts → StillCamera: only a camera is passed on; the cut applies
        // it only to a story told over its stills — narrated-story.server.ts)
        ...(narrated && stillCameraOf(form.get("filmStillCamera")) ? { filmStillCamera: stillCameraOf(form.get("filmStillCamera")) } : {}),
        ...(filmCaptions !== "off" || narrated ? { filmCaptions } : {}),
        // THE OUTFIT SWITCH (acted-staging.ts): an acted film's cast keeps its look, or is dressed for the story
        ...(!narrated && ["keep", "story"].includes(((form.get("filmOutfitMode") as string) || "").trim()) ? { filmOutfitMode: ((form.get("filmOutfitMode") as string) || "").trim() } : {}),
        ...(filmGenre ? { filmGenre } : {}),
        ...(filmPace ? { filmPace } : {}),
        ...(tmpl.lipSyncSinger ? { filmSceneSeconds } : {}),
        ...(filmSongUrl ? { filmSongUrl } : {}),
        ...(filmHeroUrl ? { filmHeroUrl } : {}),
        ...(filmCastExtra ? { filmCastExtra } : {}),
        ...(filmCastForScene ? { filmCastForScene } : {}),
        ...(filmOutfits ? { filmOutfits } : {}),
        ...(filmOutfitImgs ? { filmOutfitImgs } : {}),
        ...(genArtistName ? { filmArtistName: genArtistName } : {}),
        ...(genCastNames?.length ? { filmCastNames: genCastNames } : {}),
        ...(genArtistGender ? { filmArtistGender: genArtistGender } : {}),
        ...(genCastGenders?.length ? { filmCastGenders: genCastGenders } : {}),
        ...(genSingVoice && genArtistVoiceId ? { filmSingVoice: true, filmArtistVoiceId: genArtistVoiceId } : {}),
        ...(filmFeatureVoices.length ? { filmFeatureVoices } : {}),
        // THE SONG THEY HEARD AND SAID YES TO (mv-own-song.server.ts): the video is made of that very take
        ...(tmpl.lipSyncSinger && !filmSongUrl && form.get("filmSongId") ? (await import("../lib/mv-own-song.server")).songForJob(shop.id, form.get("filmSongId"), {
          captions: captionsOfScript(approvedTreatment), sceneSeconds: filmSceneSeconds, genre: filmGenre, star: filmHeroUrl,
          voice: genSingVoice && !!genArtistVoiceId, features: filmFeatureVoices.map((v) => v.name),
        }) : {}),
        ...(filmProps?.length ? { filmProps } : {}),
        ...(filmCustomProps.length ? { filmCustomProps } : {}),
        ...(approvedSceneImgs?.length ? { approvedSceneImgs } : {}),
        // THE STORY'S OWN CAST: the portraits the storyboard drew its scenes from (or, for the next episode
        // of a series made in one go, the last episode's) — a scene drawn by the job uses them, and the
        // finished story keeps who is in it
        ...(narrated && (castRefIn("filmCastRef") || seriesCastRef) ? { filmCastRef: castRefIn("filmCastRef") || seriesCastRef } : {}),
        // NEXT EPISODE: the series it continues, read from this shop's own film above — written onto the
        // new film's asset row when the pipeline creates it (meta.series)
        ...(series ? { filmSeries: series } : {}),
        ...(edited ? { filmLang: edited.lang, ...(edited.translatedFrom ? { filmTranslatedFrom: edited.translatedFrom } : {}), ...(edited.musicFile ? { ckMusic: edited.musicFile } : {}) } : {}),
        ...jobEngine, filmAspect,
        ...(tmpl.needsProduct ? { filmProductTitle: productTitle, filmProductImageUrl: productImageUrl, filmProductDescription: productDescription } : {}),
        productTitle: (productTitle || topic || tmpl.name).slice(0, 60),
    };

    // THE BOARD'S PICTURES ARE QUEUED HERE — free, with the film's own payload (job-queue.server.ts → queueFilmSeeds: a
    // budget of their own, admins none; a whole board stops every earlier one of this shop still drawing; a redraw names
    // this shop's own seed job as its base and only places of this script, each at most twice). What comes back is the
    // board as it starts. A redraw that cannot be had says so in one calm line; a board over the day's budget leaves every
    // sheet saying it is drawn when Generate is pressed; anything else that is not an acted script: the plain sheet.
    if (seedsOnly) {
      const { queueFilmSeeds, filmSeedsState } = await import("../lib/job-queue.server");
      const admin = isAdminEmail(account.email);
      const seedsBase = ((form.get("seedsBase") as string) || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
      let redraw: string[] = [];
      try { const a = JSON.parse(((form.get("redraw") as string) || "").trim() || "[]"); if (Array.isArray(a)) redraw = a.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.slice(0, 60)).slice(0, 40); } catch { /* none */ }
      // (an admin's day has no end: said as a number the page can carry)
      const said = (s: FilmSeedsState | null): FilmSeedsState | null => (s && !Number.isFinite(s.budgetLeft) ? { ...s, budgetLeft: 9999 } : s);
      try {
        const got = await queueFilmSeeds({ shopId: shop.id, film: filmJob, filmPrint: filmPrintOf((n) => form.get(n)), ...(seedsBase ? { seedsBase, redraw } : {}), admin });
        if ("jobId" in got) return json({ seedJob: got.jobId, seeds: said(await filmSeedsState(got.jobId, shop.id, admin)) });
        if (seedsBase) return json({ error: tr(lang, "Drawn when you press Generate") });
        return json({ seeds: noSeeds(got.refused === "budget" ? "" : got.refused === "switch-off" ? "switch-off" : "not-two") });
      } catch (e) {
        console.error("[film] the board's pictures were not queued:", e instanceof Error ? e.message.slice(0, 200) : e);
        return json(seedsBase ? { error: tr(lang, "Drawn when you press Generate") } : { seeds: noSeeds("plan") });
      }
    }
    // THE BOARD THE FILM IS SHOT FROM (FILM_BOARD_SEEDS): the seed job whose pictures it takes — this shop's own seed job
    // (job-queue.server.ts → ownSeedJob), for an acted script only (the review's finding 19: never a told, sung or
    // lip-synced film's) — and the print of the inputs the film is made with. The worker takes the seeds when the film
    // starts, and only when that print is the board's (takeBoardSeeds). Off, or none: the payload is what it always was.
    const seedsAsked = ((form.get("seedsFrom") as string) || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
    const seedsFrom = seedsAsked && approvedTreatment && filmBoardSeedsOn() && seedsAllowedFor(tmpl, narrated ? "narrated" : undefined) && !(tmpl.drawn && !drawnActed)
      && (await (await import("../lib/job-queue.server")).ownSeedJob(shop.id, seedsAsked)) ? seedsAsked : "";
    // …LESS THE PLACES THE MEMBER TURNED DOWN with no redraw left (ACTED_ANCHOR_FACES, round 9): never taken from the board —
    // the film draws them itself (takeBoardSeeds; film-seeds.ts → seedsSkipOf reads the list). Off, or none: nothing added.
    const seedsSkip = seedsFrom && (await import("../lib/acted-picture")).anchorFacesOn() ? seedsSkipOf(form.get("seedsSkip")) : [];

    // ONE PRESS, ONE CHARGE (2026-12-09, the price on): the page sends a key for the film it is sending (filmNonce — a new
    // one after each film is queued). The same key again — a double tap before the button greyed, a browser's "resend"
    // — is answered as the film already queued, and nothing is spent twice: held here while it is being queued (one
    // server), and found on the job's own payload after.
    const filmNonce = ((form.get("filmNonce") as string) || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
    const nonceKey = filmNonce ? `${shop.id}:${filmNonce}` : "";
    // (held BEFORE the look at the jobs, with no wait between the check and the hold: two presses in the same instant
    //  cannot both pass)
    if (nonceKey) {
      if (FILM_SENDING.has(nonceKey)) return json({ ok: true, queued: "film", cost, scenes, again: true });
      FILM_SENDING.add(nonceKey);
      let seen = false;
      try {
        seen = (await db.job.count({
          where: { shopId: shop.id, type: "GENERATE_VIDEO_AD", createdAt: { gte: new Date(Date.now() - 6 * 60 * 60 * 1000) }, payload: { contains: `"filmNonce":"${filmNonce}"` } },
        })) > 0;
      } catch { /* no answer: the hold above still stops a second press while this one is sent */ }
      if (seen) { FILM_SENDING.delete(nonceKey); return json({ ok: true, queued: "film", cost, scenes, again: true }); }
    }
    // (an operator's film is marked so it may render beside their others — never anything to do with what is charged)
    const operatorMark = isAdminEmail(account.email) ? { __operator: true } : {};
    let unbacked = 0, unbackedFromExtra = 0;
    try {
      const { fromExtra } = await spendTokens(shop.id, cost);
      unbacked = cost; unbackedFromExtra = fromExtra;
      const madeJob = await enqueueJob(shop.id, "GENERATE_VIDEO_AD", {
        ...filmJob,
        ...(seedsFrom ? { seedsFrom, boardPrint: filmPrintOf((n) => form.get(n)) } : {}),
        ...(seedsSkip.length ? { seedsSkip } : {}),
        ...(filmNonce ? { filmNonce } : {}),
        // (an OPERATOR's film may render beside their others — job-lanes.ts → OPERATOR_MARK: accuracy testing, 2026-12-09)
        ...operatorMark,
        prePaid: true, chargedTokens: cost, chargedFromExtra: fromExtra, initiator: "web",
        // (what it was quoted on: a film made on a cheaper engine is given the difference back — job-queue.server.ts → settleFilmEngine)
        ...(filmPriced ? { quotedEngine: quote.engine, quotedSeconds: quote.seconds } : {}),
      });
      unbacked = 0;
      // (…with its job, so the page that sent it can tell when it has landed: the music room's making screen)
      return json({ ok: true, queued: "film", cost, scenes, jobId: madeJob });
    } catch (e) {
      if (unbacked > 0) {
        try { await refundTokens(shop.id, unbacked, unbackedFromExtra); } catch { /* owed-refund path logs inside */ }
      }
      const name = e instanceof Error ? e.name : "";
      if (name === "InsufficientTokensError") return json({ error: e instanceof Error ? e.message : tr(lang, "Not enough tokens.") });
      console.error("[film] enqueue failed:", e instanceof Error ? e.message : e);
      return json({ error: tr(lang, "Couldn't start the render — try again in a moment.") });
    } finally {
      if (nonceKey) FILM_SENDING.delete(nonceKey);
    }
  }

  return json({ error: tr(lang, "Unknown action.") });
};

// (`singer`: Music Video featured verse — the NAME of the co-star who sings this scene; absent = the artist)
type Scene = { visual: string; caption?: string; where?: string; shot?: string; tone?: string; kind?: "perform" | "broll"; singer?: string; /** a told story's still picture's OWN camera (CameraPick on the storyboard) */ camera?: StillCamera };
// (`nudge`: the starter the server dealt when the idea was under three words — film-genres.ts → nudgeFor — in
//  ENGLISH, as the dictionary keys it; the page puts it back in the idea box, said in the member's language)
type Treatment = { /** a music video's cast: outfit and manner (mv-looks.ts) */ looks?: import("../lib/mv-looks").MvLook[]; title?: string; scenes: Scene[]; musicMood: string; cast?: string[]; nudge?: string; /** the length an acted (lean) script was written to, in seconds */ targetSeconds?: number; /** Narrated's own format, and its facts */ tell?: Tell };

/** THE NUDGE COMES BACK (2026-11-25). An idea of a word or two is not written as typed: the server deals one of
 *  the genre's starters and writes from that (film-genres.ts → nudgeFor), and says which (`treatment.nudge`).
 *  The idea box then holds what the story was written from — the starter, in the member's language (`shown`) —
 *  so it can be read, changed and written again. What the member DID type is not thrown out of the box: unless
 *  the starter already says it (the server takes the starter that holds the typed word: "lighthouse" → the
 *  lighthouse one), it stays after the starter, in brackets. Pure — tests/film-builder-top.test.ts runs it. */
function nudgeFill(shown: string, english: string, sent: string): string {
  const typed = (sent || "").replace(/\s+/g, " ").trim();
  if (!typed || !/[\p{L}\p{N}]/u.test(typed)) return shown;
  const says = (s: string) => (s || "").toLowerCase().includes(typed.toLowerCase());
  return says(english) || says(shown) ? shown : `${shown} (${typed})`;
}
// A locked "actor": one character's reusable face + pinned voice, cast once and
// reused as the identity reference for every shot they appear in.
// autoVoice = the voice was picked FOR this character (not by the merchant, not brought by a presenter),
// so it may still be re-picked when the rest of the cast changes.
// kind / look = what a cast member IS and looks like when they came from the cast (a cartoon character
// and a monster are drawn and filmed as what they are, not as people).
/* THE SLATE. Pressing Generate is "action!" — so the page claps a slate, and it is THIS film's slate: its
 * title (the first words of the idea when nothing is written yet), its format, how many scenes, today's
 * date, and its director: you. One clap, no sound; with reduced motion it is simply shut. (The owner,
 * 2026-11-24: "genius level artistic detail additions that make the app feel alive".) */
function Slate({ title, format, scenes }: { title: string; format: string; scenes: number }) {
  const t = useT();
  // (the date is the member's own, so it is read once the page is theirs — never on the server)
  const [when, setWhen] = useState("");
  useEffect(() => { try { setWhen(new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })); } catch { setWhen(""); } }, []);
  return (
    <div className="fs-slate" role="img" aria-label={t("Slate: {title}", { title })}>
      <span className="fs-slate-stick" aria-hidden="true" />
      <div className="fs-slate-board" aria-hidden="true">
        <span className="fs-slate-bar" />
        <div className="fs-slate-prod"><i>{t("Production")}</i><b>{title}</b></div>
        <div className="fs-slate-cells">
          <span><i>{t("Director")}</i><b>{t("You")}</b></span>
          <span><i>{t("Scenes")}</i><b>{scenes}</b></span>
          <span><i>{t("Date")}</i><b>{when || "—"}</b></span>
        </div>
        <div className="fs-slate-fmt">{format}</div>
      </div>
    </div>
  );
}

type CastMember = { name: string; desc: string; faceUrl: string | null; voiceId: string | null; autoVoice?: boolean; kind?: "person" | "cartoon" | "monster"; look?: string };

/** WHAT THE CAST STEP'S CARD SAYS ONCE A SCRIPT EXISTS (2026-11-25): who is in the film and how many of
 *  them have a face yet — "Araceli · Tuan", "1/2 cast". The owner, of the page as it was: "It looks like
 *  there is two cast selection cards per story (Bottom one comes across as extra)". The second one is gone
 *  and the step's own card carries what it told him, at a glance, on a card half a phone wide:
 *   - `names`: the characters' names in the script's order, " · " between them — three at most, then "+2"
 *     (eight people are allowed; eight names are not a glance). A character still without a name is counted
 *     and not named.
 *   - `discs`: one per character, five at most (`more` = the rest): their picture when they have one, else
 *     the first letter of their name (a character added a moment ago, with no name yet: "?").
 *   - `done` / `total` / `all`: how many have a face — `all` only when there is somebody and every one does.
 *  Pure — no hook, nothing of the page — so tests/film-one-cast.test.ts RUNS it. */
const CAST_CARD_NAMES = 3;
const CAST_CARD_DISCS = 5;
function castCardSummary(cast: Array<{ name: string; faceUrl: string | null }>) {
  const named = cast.map((c) => (c.name || "").trim()).filter(Boolean);
  const names = named.slice(0, CAST_CARD_NAMES).join(" · ") + (named.length > CAST_CARD_NAMES ? ` +${named.length - CAST_CARD_NAMES}` : "");
  const discs = cast.slice(0, CAST_CARD_DISCS).map((c) => ({ name: (c.name || "").trim(), img: c.faceUrl || null, letter: (Array.from((c.name || "").trim())[0] || "?").toUpperCase() }));
  const done = cast.filter((c) => !!c.faceUrl).length;
  return { names, discs, more: Math.max(0, cast.length - CAST_CARD_DISCS), done, total: cast.length, all: cast.length > 0 && done === cast.length };
}

/* THE MONSTER IS CAST (2026-11-25). The eighth render of the lake idea ("…a woman is standing waist-deep in the
 * lake, perfectly still, smiling") was right until its last shot, where the reveal drew a different creature. The
 * owner: "It looked really good till that last scene bro" — then "Monster should be castable also". The engine now
 * gives a film ONE picture of its thing (film-dialogue → the film's thing); this is the page's half. In a Horror
 * film the thing has its OWN row in the Cast step, under the stars: "We invent it", or one of the cast's monsters —
 * never one of the two places for the two who talk (a monster picked as a star ate one, and the member could not
 * tell it would be the threat). Once a script exists the row shows what the film's thing IS — the monster picked,
 * or the threat the writer wrote, which the maker can SEE before paying ("See it · free"). A picture of it rides
 * with the film as the cast entry with `role: "threat"` (dialogue-cast.ts → castThreat), and every shot that
 * shows it is drawn from that picture. Pure — tests/film-monster-slot.test.ts RUNS these three. */

/** WHICH OF A SCRIPT'S CAST LINES IS THE FILM'S THING — found the way the film itself finds it (acted-staging.ts →
 *  storyThreat: a cast line that is neither of those who talk, and a creature or a figure by its name: "the woman
 *  in the lake"); or, when the maker picked a monster, that monster's own line if the writer gave it one. Either
 *  way it is the monster row's: it is never a talking row with a voice, and never one of "1/2 cast".
 *  (Review, 2026-11-25: …and when the script gave its thing NO cast line, the first figure its words put in view,
 *  else the maker's idea — acted-staging.ts → threatFromWords, as the film does since the ninth lake film, whose
 *  writer listed only the two who talk. Without it this row said "A monster we pick" with nothing to see, for the
 *  very film that drew its woman wrong. `idea` = the idea box, `names` = the cast's people, as the film is given.
 *  Such an entry is no line of the script's, so it never takes a talking row away.)
 *  (Round 6, the eighth film — `named` (the loader's namedFigure: ACTED_NAMED_FIGURE, ACTED_GRAMMAR): the figure the script
 *  NAMES — its "figure" and that figure's own cast line (acted-grammar.ts → namedFigure, as the engine reads it) — is tried
 *  FIRST. "THE PATIENT IN BED NINE, an old woman … who never speaks" was found by neither storyThreat nor threatFromWords, so
 *  the Cast card posted her as a third TALKING row, PATIENT, with no face and an auto-picked voice, and the engine — finding a
 *  cast member of that name — never drew her one portrait: shot 2's woman and shot 13's were two different women. `stars`:
 *  the people the maker picked — never the figure, as the engine has it: one with a photo is a star.) */
function scriptThing(tr: { scenes?: ReadonlyArray<{ visual?: string; caption?: string }>; cast?: ReadonlyArray<string>; figure?: string | null } | null | undefined, picked?: string | null, idea?: string | null, names?: ReadonlyArray<string>, named?: { stars?: ReadonlyArray<string> } | false | null): { entry: string; name: string; look: string } | null {
  const cast = (tr?.cast || []).filter((e): e is string => typeof e === "string" && !!e.trim());
  const scenes = tr?.scenes || [];
  // (who talks: the speaker of each line, read the way the page reads a line — "Mara: …")
  const speakers = Array.from(new Set(scenes.map((s) => (/^\s*([^:]{1,40}):/.exec(s?.caption || "")?.[1] || "").trim()).filter(Boolean)));
  if (picked) {
    const k = nameTok(picked);
    const own = cast.find((e) => !!k && nameTok(castEntry(e).name) === k && !speakers.some((s) => nameTok(s) === k));
    return own ? { entry: own, ...castEntry(own) } : null;
  }
  if (!cast.length && !scenes.length) return null;
  // (the figure the script names, by its own line — the line exactly as the cast has it, so the Cast step leaves it out)
  const fig = named ? namedFigure({ figure: tr?.figure, cast, speakers: [...speakers, ...(named.stars || [])] }) : null;
  if (fig) {
    const entry = cast.find((e) => e.replace(/\s+/g, " ").trim() === fig.entry) || fig.entry;
    return { entry, name: fig.name, look: castEntry(entry).look };
  }
  const found = storyThreat({ cast, speakers, last: scenes[scenes.length - 1]?.visual })
    || (scenes.length ? threatFromWords({ visuals: scenes.map((s) => s?.visual), said: scenes.map((s) => s?.caption), idea, speakers, cast, names: names || [] }) : null);
  return found ? { entry: found.entry, name: found.name, look: castEntry(found.entry).look } : null;
}

/** WHAT THE FILM'S THING IS — for the Cast card, the monster row and the form: the monster picked (its face and
 *  name, as picked); else the script's own threat (its name and look, and its portrait once the maker has drawn
 *  it — the page hands it in only for the very line it was drawn from, and it must carry the same name); else nothing known yet: "a
 *  monster we pick" (name ""). null outside Horror. `see`: the row offers to draw it. */
function filmThing(o: { on: boolean; picked?: { name: string; img: string; look?: string | null } | null; script?: { name: string; look: string } | null; face?: { name: string; url: string } | null }): { name: string; img: string | null; look: string; picked: boolean; see: boolean } | null {
  if (!o.on) return null;
  if (o.picked) return { name: o.picked.name, img: o.picked.img || null, look: (o.picked.look || "").trim(), picked: true, see: false };
  if (o.script) {
    const face = o.face && o.face.name.trim().toLowerCase() === o.script.name.trim().toLowerCase() ? o.face.url : null;
    return { name: o.script.name, img: face, look: o.script.look, picked: false, see: true };
  }
  return { name: "", img: null, look: "", picked: false, see: false };
}

/** …AND AS THE FILM IS SENT: the cast entry the engine reads as its thing (`role: "threat"`) — only with a
 *  picture, which the engine uses as given and never draws again. A picked monster says what it is (`kind:
 *  "monster"`); the threat a script invented is a figure, its look in the writer's words (the engine reads its
 *  picture as a person's, PHOTOGRAPHED — never "a practical-effects creature"). It never speaks: no voice. */
function thingCastEntry(thing: { name: string; img: string | null; look: string; picked: boolean } | null): { name: string; faceUrl: string; voiceId: null; kind?: "monster"; look: string; role: "threat" } | null {
  if (!thing || !thing.name.trim() || !thing.img) return null;
  return { name: thing.name.trim().slice(0, 80), faceUrl: thing.img, voiceId: null, ...(thing.picked ? { kind: "monster" as const } : {}), look: thing.look.replace(/\s+/g, " ").trim().slice(0, 220), role: "threat" };
}

/** …AND AS THE CARD AND THE ROW SAY IT (UI audit 2026-12-02): a script names its figure in capitals, as it names its
 *  speakers, and a figure whose "name" is a description — it starts with the/a/an, or runs past three words — was shouted
 *  on the Cast card: "and THE OLD PATIENT IN BED NINE". Such a name is said in lower case ("and the old patient in bed
 *  nine"; the monster row, which starts with it, "The old patient in bed nine"); a short name ("ETTA") and a picked
 *  monster's own name stay as they are. Display only — the film is given the name exactly as it is.
 *  (Round 8 review: only a SHOUTED name is lowered — "Bloody Mary Of Elm Street" keeps its capitals — and a written name
 *  that starts the row always starts it with a capital: "the woman in the lake" → "The woman in the lake".) */
function thingSaid(thing: { name: string; picked: boolean }, start = false): string {
  const n = thing.name.replace(/\s+/g, " ").trim();
  const said = !thing.picked && n === n.toUpperCase() && (/^(the|a|an) /i.test(n) || n.split(" ").length > 3) ? n.toLowerCase() : n;
  return start && !thing.picked ? `${said.charAt(0).toUpperCase()}${said.slice(1)}` : said;
}

// Backdrop presets — like the avatar-AI backdrop picker: tap one to set a scene's location (the `where`), or
// type your own. Each story GENRE has its own nine (film-genres.ts → backdropsOf): one list offered everywhere
// asked a Kids Cartoon about a lost bandana whether it happens in a Bar, a Diner or a Warehouse, and offered a
// horror story an Office (seen making both as a customer, 2026-11-22). The page kept three lists of its own
// here until 2026-11-25, when the genres became movie categories and the table moved to film-genres.ts.
// (Which backdrop a scene is in — its key as a WHOLE WORD of the scene's `where`: a lighthouse lit up "Old
//  house", and a carpark would have lit "Car" and "Park", seen 2026-11-22 — is film-flow.ts → backdropIs, which
//  the scene board asks; the page's own copy went with the editor it served.)

/** PROPS, in a music video — hidden for now (the owner, 2026-12-31: "Also props. I think we may need to hide that for now.
 *  Couldn't they just describe the type of video in a prompt and the writer deliver?"). Nothing is deleted: the step, the
 *  builder's card and what is sent all come back with this one switch. */
const MV_PROPS_ON: boolean = false;
// The Music Video's EXACT-length tiers are picked in SECONDS (MV_SECONDS in mv-pace.ts); each scene is
// one generated clip of 5 or 10 seconds (the pace decides), and the engine fits the song to EXACTLY
// scenes × that — the picked length is what renders (and what's billed).

/* ---------- the landing's moving pictures ----------
 * Real renders made on this page — one short clip per format (public/landing/film-loop-<key>.mp4, a
 * 16:9 cut, a 4:5 "-tall" cut for phones, and a poster of its first frame). The hero plays them one
 * after another; each format card plays its own when you point at it. Cut by scratch tooling from the
 * founder's own archive; generated actors and cartoons only. Bump the versions when a file is replaced.
 *
 * Each clip is ONE continuous take with nothing blended into it. The first set (v1) ran through the
 * dissolves the film engine used to put between takes, and had its own tail cross-faded into its head
 * to loop "seamlessly" — both read as a glitch every few seconds, and the owner saw it at once. A clip
 * repeats with a plain jump; its in and out points were picked where the two frames are most alike.
 *
 * v3 (2026-11-18): Short Film and Moral Story were two people in side profile ("weak sauce flex", the
 * owner, 11-17). Their clips and covers are now from films made after the acted films' two-shot was
 * opened up — both faces toward the camera, the story's object in the picture (the neon OPEN sign, the
 * broken pocket watch) — and they have their own 4:5 covers, since a centre crop of a two-shot on a
 * phone card cut both faces in half.
 *
 * v4 (2026-11-22): the NARRATED heroes (film-heroes.ts) have posters of their own, cut from narrated
 * stories made that day with stock presenters and a stock character: three scenes side by side, each a
 * whole upright picture with its caption burned in — the poster looks like what the hero makes. Keyed by a
 * hero's `media` ("horrorstory", "shortstory", "moralstory"); the acted heroes keep the earlier files.
 * v5, same day: the WIDE posters of those three are made from the stories' clean stills instead — on a
 * desktop card the poster's name sits over the lower half, and burned-in captions under it were clutter.
 * The phone (4:5) posters keep the film frame with its caption, which sits above the name there. */
const LOOP_V = 8;
const STILL_V = 11;
/** a song's languages, each by its own name (mv-song.ts) */
const SONG_LANG_NAMES: Record<string, string> = Object.fromEntries(Object.entries(SONG_LANGS).map(([k, l]) => [k, l.native]));
const LOOP_KEYS = ["musicvideo", "testmovie", "shortstory", "kidstv", "moralstory", "moral", "horrorstory", "horror", "kidsmusicvideo"];
/** Formats whose cover has its own 4:5 picture for phones (the rest are one picture cropped both ways).
 *  (2026-11-25: the genres added that day each have one — a told Story's poster is a strip of three upright
 *  pictures, and a centre crop of it on a phone card was the middle panel alone. The sign-in lobby keeps the
 *  very same list: tests/auth-lobby.test.ts holds the two together.) (2026-11-26: and the six anime styles' — the
 *  Anime shelf's posters, and the pictures its camera tiles preview on: posterPicOf.) */
const TALL_STILLS = new Set(["kidstv", "kidsmusicvideo", "testmovie", "moral", "horrorstory", "shortstory", "moralstory", "comedy", "comedystory", "thriller", "thrillerstory", "action", "romance", "romancestory", "scifi", "scifistory", "fantasy", "fantasystory", "mystery", "mysterystory", "animedream", "animeretro", "animeneon", "animesky", "animeink", "animepastel", "animeblade", "animequest"]);
const stillOf = (key: string) => `/landing/film-still-${key}.jpg?v=${STILL_V}`;
const stillFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const el = e.currentTarget;
  if (!el.dataset.fb) { el.dataset.fb = "1"; el.src = "/landing/film-hero.jpg?v=5"; }
};

/** One clip of the hero's reel. `key` is the format it shows off ("" for the opening clip). */
type ReelClip = { key: string; src: string; poster: string };
const HERO_REEL: ReelClip[] = [
  { key: "", src: "/landing/film-hero.mp4", poster: "/landing/film-hero.jpg?v=5" },
  ...LOOP_KEYS.map((key) => ({ key, src: `/landing/film-loop-${key}.mp4?v=${LOOP_V}`, poster: `/landing/film-loop-${key}.jpg?v=${LOOP_V}` })),
];

/** The hero's reel: real renders, one after another, cross-fading. Two players are stacked — the one in
 *  front plays its clip through once; the one behind already holds the next clip, so the hand-over is a
 *  fade and never a blank frame. A viewer who asked for reduced motion gets the first poster, still. */
function HeroReel({ clips, onShow }: { clips: ReelClip[]; onShow: (key: string) => void }) {
  const [slot, setSlot] = useState<[number, number]>([0, clips.length > 1 ? 1 : 0]);
  const [front, setFront] = useState(0);
  const vids = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([null, null]);
  const live = useRef({ front: 0, slot: [0, 0] as [number, number], still: false, away: false });
  live.current.front = front;
  live.current.slot = slot;
  const swap = useRef<number | null>(null);

  const advance = (from: number) => {
    const st = live.current;
    if (from !== st.front || clips.length < 2 || st.still || st.away) return;
    const back = 1 - from;
    const v = vids.current[back];
    if (!v) return;
    try { v.currentTime = 0; } catch { /* not loaded yet — it starts from the top anyway */ }
    v.muted = true;
    v.play().catch(() => undefined);
    setFront(back);
    onShow(clips[st.slot[back]].key);
    // once the cross-fade is over, the player that just left takes the clip after the one now showing
    if (swap.current) window.clearTimeout(swap.current);
    swap.current = window.setTimeout(() => {
      setSlot((s) => { const next: [number, number] = [s[0], s[1]]; next[from] = (s[back] + 1) % clips.length; return next; });
    }, 1000);
  };

  useEffect(() => {
    live.current.still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const first = vids.current[0];
    if (first && !live.current.still) { first.muted = true; first.play().catch(() => undefined); }
    onShow(clips[0].key);
    // it plays only while it can be seen: scrolled away, the clip in front is paused, and picks up on the way back
    const host = first?.closest(".fs-head") || null;
    let io: IntersectionObserver | null = null;
    if (host && typeof IntersectionObserver !== "undefined" && !live.current.still) {
      io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          live.current.away = !e.isIntersecting;
          const v = vids.current[live.current.front];
          if (!v) continue;
          if (e.isIntersecting) v.play().catch(() => undefined); else v.pause();
        }
      }, { threshold: 0.05 });
      io.observe(host);
    }
    return () => { if (swap.current) window.clearTimeout(swap.current); io?.disconnect(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // a clip that never reports its end (it failed to load, or stalled) must not freeze the reel
  useEffect(() => {
    if (clips.length < 2) return;
    const id = window.setTimeout(() => advance(front), 12000);
    return () => window.clearTimeout(id);
  }, [front]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {[0, 1].map((k) => {
        const c = clips[slot[k]];
        return (
          <span key={k} className={`fs-reel${front === k ? " on" : ""}`} aria-hidden="true">
            <img className="fs-reel-amb" src={c.poster} alt="" />
            <video ref={(el) => { vids.current[k] = el; }} className="fs-head-vid" src={c.src} poster={c.poster}
              muted playsInline preload="auto" loop={clips.length < 2} onEnded={() => advance(k)} />
          </span>
        );
      })}
    </>
  );
}

/** Each ROW's icon on the home (film-heroes.ts → THE ROWS): how it is told — a book, a clapper, a note, a camera. */
const ROW_ICON: Record<HomeRowKey, string> = { told: "book", acted: "film", sung: "music", cam: "camera" };

/** A format card's cover: its still, and the format's loop playing over it while a pointer is on the card
 *  (or it has keyboard focus) — on a touch screen, while the card is on screen. The clip is fetched the
 *  first time it is needed, in the cut that fits the card (16:9 on a wide screen, 4:5 on a phone). */
function LoopCover({ k, loop, tall, still, clip, strip }: { k: string; /** it has a loop and a phone cut though its key is not in LOOP_KEYS / TALL_STILLS (the Lyric Video's card) */ loop?: boolean; tall?: boolean; /** a cover not named after a film key — its picture and its clip by address, one cut for every screen (the Found Footage door, the Narrated Video's tile) */ still?: string; clip?: string; /** a wide strip of three upright pictures: a phone's card shows its MIDDLE one (the Narrated Video's tile) */ strip?: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [on, setOn] = useState(false);
  const has = !!clip || (loop ?? LOOP_KEYS.includes(k));
  useEffect(() => {
    const v = ref.current;
    const card = v ? (v.closest(".fs-fmt") as HTMLElement | null) : null;
    if (!v || !card || !window.matchMedia) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = () => {
      if (clip && !v.getAttribute("src")) v.src = clip;
      if (!v.getAttribute("src")) v.src = `/landing/film-loop-${k}${window.matchMedia("(min-width:640px)").matches ? "" : "-tall"}.mp4?v=${LOOP_V}`;
      v.muted = true;
      v.play().catch(() => undefined);
    };
    const stop = () => { v.pause(); setOn(false); };
    if (window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
      card.addEventListener("pointerenter", start);
      card.addEventListener("pointerleave", stop);
      card.addEventListener("focus", start);
      card.addEventListener("blur", stop);
      return () => {
        card.removeEventListener("pointerenter", start);
        card.removeEventListener("pointerleave", stop);
        card.removeEventListener("focus", start);
        card.removeEventListener("blur", stop);
      };
    }
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => { for (const e of entries) (e.isIntersecting ? start : stop)(); }, { threshold: 0.65 });
    io.observe(card);
    return () => io.disconnect();
  }, [k, clip]);
  return (
    <>
      {still ? <img src={still} alt="" loading="lazy" onError={stillFallback} className={strip ? "is-strip" : undefined} /> : (tall ?? TALL_STILLS.has(k)) ? (
        <picture>
          <source media="(max-width:639px)" srcSet={`/landing/film-still-${k}-tall.jpg?v=${STILL_V}`} />
          <img src={stillOf(k)} alt="" loading="lazy" onError={stillFallback} />
        </picture>
      ) : (
        <img src={stillOf(k)} alt="" loading="lazy" onError={stillFallback} />
      )}
      {has && <video ref={ref} className={`fs-fmt-vid${on ? " on" : ""}${strip ? " is-strip" : ""}`} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" onPlaying={() => setOn(true)} />}
    </>
  );
}

/* STILL OR MOVING — A TOLD STORY'S TWO RUNGS, WHERE ITS LENGTH AND ITS PRICE ARE (2026-11-25).
 * The owner, with a photo of the Stories shelf ("A narrator tells it over moving pictures"): "Stories narrated moving
 * pictures - we also need the timeless pictures with narration as an extremely cheap base tier". The engine already
 * told a story over its still pictures when asked (story-motion.ts → THE LADDER) — but the asking was the sixth of
 * six cards, with no price on it, and he had never met it. So the choice sits in the Length step, under the slider
 * that already shows the estimate: two tiles, each with its OWN estimate for the length on the slider (film-length.ts
 * → tokensFor, 1.5 tokens a second over stills against 3.5 moving), the still one marked the cheapest — and the slider's
 * own estimate follows the one picked. Each tile shows what it makes, on the format's own poster picture: the still
 * one creeps in as a still story's picture does; the moving one runs in a strip of film, and plays the format's own
 * clip where it has one. (Moving stays the default: it is the fuller film, and the tester whose stories were told
 * over stills, 2026-11-23, said they "only stop screen on one image".) Nothing is redrawn by choosing. */
function PicturesPick({ value, onPick, media, tokens, t }: {
  value: StoryPictures; onPick: (k: StoryPictures) => void;
  /** the hero's poster key (film-heroes.ts → media) */
  media: string;
  /** what the story at the slider's length is estimated at, told each way */
  tokens: (k: StoryPictures) => number;
  t: (s: string, p?: Record<string, string | number>) => string;
}) {
  const vid = useRef<HTMLVideoElement | null>(null);
  const clip = LOOP_KEYS.includes(media);
  useEffect(() => {
    const v = vid.current;
    if (!v || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    v.muted = true;
    v.play().catch(() => undefined);
  }, [media]);
  const still = Math.max(0, Math.round(tokens("still")));
  const moving = Math.max(0, Math.round(tokens("moving")));
  const pic = TALL_STILLS.has(media) ? `/landing/film-still-${media}-tall.jpg?v=${STILL_V}` : stillOf(media);
  const opts: ReadonlyArray<{ k: StoryPictures; name: string; line: string; n: number }> = [
    { k: "still", name: "Still pictures", line: "a slow camera move on each · ready sooner", n: still },
    { k: "moving", name: "Moving pictures", line: "every picture comes to life", n: moving },
  ];
  return (
    <div className="mm-pics">
      <div className="mm-pics-h" aria-hidden="true">{t("The pictures")}</div>
      <div className="mm-pics-row" role="group" aria-label={t("The pictures")}>
        {opts.map((o) => (
          <button type="button" key={o.k} className={`mm-pic is-${o.k}${value === o.k ? " on" : ""}`} aria-pressed={value === o.k} onClick={() => onPick(o.k)}>
            <span className="mm-pic-view" aria-hidden="true">
              <img src={pic} alt="" loading="lazy" onError={stillFallback} />
              {o.k === "moving" && clip && <video ref={vid} src={`/landing/film-loop-${media}-tall.mp4?v=${LOOP_V}`} muted loop playsInline preload="metadata" tabIndex={-1} />}
              {o.k === "still" && still < moving && <em className="mm-pic-tag">{t("Cheapest")}</em>}
              {value === o.k && <span className="mm-pic-chk"><Ico n="check" size={12} /></span>}
            </span>
            <span className="mm-pic-txt">
              <b>{t(o.name)}</b>
              <span className="mm-pic-cost">{t("≈ {n} tokens", { n: o.n.toLocaleString("en-US") })}</span>
              <small>{t(o.line)}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* THE ENGINE A MOVING STORY IS MADE ON — the toggle (2026-12-14, the owner: "Kling 4" the default | "Seedance 2.5 · premium").
 * Two chips under the pictures, in their tiles' own look (no picture: the engine is not a thing to see), each with what THIS
 * story comes to on it. The pick posts as filmStoryEngine; the action takes it only where the toggle is offered
 * (film-engine-costs.ts → storyEngineFor). */
function StoryEnginePick({ value, onPick, chips, tokens, t }: {
  value: string; onPick: (id: string) => void;
  chips: ReadonlyArray<{ id: string; key: string; resolution: string }>;
  /** what the story at the slider's length comes to on this engine */
  tokens: (id: string) => number;
  t: (s: string, p?: Record<string, string | number>) => string;
}) {
  return (
    <div className="mm-eng">
      <div className="mm-pics-h" aria-hidden="true">{t("The motion")}</div>
      {(() => {
        // (the owner, 2026-12-15: "the options to the right being the lesser options look backwards. Need a 'Budget Engines' above the
        //  ones on the left and remove the premium tabs… This is a simple option — not an upgrade. One just happens to cost more")
        const chip = (c: { id: string; key: string; resolution: string }) => {
          const on = value === c.id;
          const n = Math.max(0, Math.round(tokens(c.id)));
          const kling = c.key === "kling4";
          const name = kling ? "Kling 4" : "Seedance 2.5";
          return (
            <button type="button" key={c.id} className={`mm-eng-chip${on ? " on" : ""}`} aria-pressed={on} onClick={() => onPick(c.id)}>
              <span className="mm-eng-top">
                <span className="mm-eng-mark"><img src={kling ? "/ai-logos/kuaishou.svg" : "/ai-logos/bytedance.svg"} alt="" width={18} height={18} /></span>
                <b>{name}</b>
              </span>
              <span className="mm-pic-cost">{t("≈ {n} tokens", { n: n.toLocaleString("en-US") })}</span>
              <small>{c.resolution}{kling && c.resolution === "1080p" ? <> · {t("Recommended")}</> : null}</small>
            </button>
          );
        };
        const lo = chips.filter((c) => c.resolution === "720p"), hi = chips.filter((c) => c.resolution !== "720p");
        if (!lo.length || !hi.length) return <div className="mm-eng-row" role="group" aria-label={t("The motion")}>{chips.map(chip)}</div>;
        return (
          <div className="mm-eng-cols" role="group" aria-label={t("The motion")}>
            <div className="mm-eng-col"><span className="mm-eng-colh">{t("Full HD engines")}</span>{hi.map(chip)}</div>
            <div className="mm-eng-col"><span className="mm-eng-colh">{t("Budget engines")}</span>{lo.map(chip)}</div>
          </div>
        );
      })()}
    </div>
  );
}

/* THE CAMERA OF A STILL STORY (2026-11-26). The owner, of the still tier: "Image still story line needs optional selects
 * for the image similar to other providers (shake, slight motion, etch etch)". So a story told over its stills says how
 * they move — Gentle (what a still story always did, and stays unless its maker picks another), Zoom in, Zoom out, Pan,
 * Handheld, Shake, No move (story-motion.ts → StillCamera; the moves are narrated-core.ts's, all in the cut's one
 * perspective pass) — as ONE row of small tiles under Still, each the picture ITSELF doing its move, live: that is the
 * explanation, there is no paragraph. The same row, on one picture of the storyboard, gives that picture its own camera
 * (its first tile is the story's camera — `story`). The tiles' moves are each the camera's, made larger: a ten-second
 * creep would not show in a tile. Less motion: the tiles stand still, and say their names. */
const posterPicOf = (media: string): string => (TALL_STILLS.has(media) ? `/landing/film-still-${media}-tall.jpg?v=${STILL_V}` : stillOf(media));
function CameraPick({ value, onPick, pic, story, t }: {
  /** the camera picked — null on a storyboard picture that follows the story's */
  value: StillCamera | null;
  onPick: (k: StillCamera | null) => void;
  /** what every tile moves: the format's poster in the Length step, the scene's own picture on the storyboard */
  pic: string;
  /** on a storyboard picture: the story's own camera (its tile comes first, "Story's camera") */
  story?: StillCamera;
  t: (s: string, p?: Record<string, string | number>) => string;
}) {
  const opts: ReadonlyArray<{ k: StillCamera | null; name: string; moves: StillCamera }> = [
    ...(story ? [{ k: null, name: "Story's camera", moves: story }] : []),
    ...STILL_CAMERAS.map((k) => ({ k, name: STILL_CAMERA_NAMES[k], moves: k })),
  ];
  return (
    <div className={`mm-cams${story ? " is-scene" : ""}`} role="group" aria-label={t("The camera")}>
      {opts.map((o) => {
        const on = value === o.k;
        return (
          <button type="button" key={o.k || "story"} className={`mm-cam is-${o.moves}${o.k ? "" : " is-story"}${on ? " on" : ""}`} aria-pressed={on} onClick={() => onPick(o.k)}>
            <span className="mm-cam-view" aria-hidden="true">
              <span className="mm-cam-hand"><img src={pic} alt="" loading="lazy" onError={stillFallback} /></span>
              {on && <span className="mm-cam-chk"><Ico n="check" size={10} /></span>}
            </span>
            <span className="mm-cam-nm">{t(o.name)}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────── THE LYRIC VIDEO BUILDER (lyric-video.ts) ─────────
 * The owner, 2026-11-24: "simple active exciting lyrics … input link and it converts to a Lyric Video". So the
 * whole builder is: drop a song or paste a YouTube link, tick that it's yours (or you have its owner's permission),
 * paste the lyrics if you want the words spot-on, pick a look and a shape, press one button. An upload goes where
 * a Music Video's own track goes (api.film-song-upload); a link is fetched to the same place (api.lyric-video.tsx →
 * songFromLink); the video is made by the queue (job "lyricvideo"). THE TICK — his word, 2026-11-24: "include
 * regulatory things like 'you must have permissions from song owner'" — is asked before a link is fetched and
 * before a video is made, and the server checks it too. Operators only until the owner sets a price. */
type LyricSong = { url: string; name: string; seconds: number | null; /** the YouTube address it was fetched from */ link?: string };
const clockOf = (s: number | null): string => (s && s > 0 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "");
function LyricVideoBuilder({ t }: { t: ReturnType<typeof useT> }) {
  const [song, setSong] = useState<LyricSong | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [err, setErr] = useState("");
  // (THE LINK BOX IS OPEN FROM THE START — the owner, 2026-12-31: "Lyric video maker also needs to be able to take a link for a
  //  song … Without that it's basically useless bro": it could, behind a small "Have a YouTube link?" nobody saw)
  const [linkOpen, setLinkOpen] = useState(true);
  const [link, setLink] = useState("");
  const [linkNote, setLinkNote] = useState("");
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [lyrics, setLyrics] = useState("");
  const [look, setLook] = useState<LyricLook>("bold");
  const [shape, setShape] = useState<LyricShape>("9:16");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  // whose song it is: ticked before a link is fetched and before a video is made
  const [rights, setRights] = useState(false);
  const [rightsNeed, setRightsNeed] = useState(false);
  const [fetching, setFetching] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const rightsRef = useRef<HTMLInputElement | null>(null);
  const minutes = lyricEtaMinutes(song?.seconds ?? 180);
  /** Asked for the tick and it isn't there: say so where they are, and bring them to the box. */
  const askRights = (where: "link" | "make") => {
    setRightsNeed(true);
    if (where === "link") setLinkNote(t(RIGHTS_ASK)); else setErr(t(RIGHTS_ASK));
    try { rightsRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); rightsRef.current?.focus({ preventScroll: true }); } catch { /* an old browser */ }
  };
  // anything changed after a video was sent is the start of the next one
  useEffect(() => { setSent(null); }, [song, title, lyrics, look, shape]);

  const take = async (file?: File | null) => {
    if (!file || busy || fetching) return;
    setErr(""); setLinkNote(""); setBusy(true);
    // how long the song is, read in the browser — for the time the video will take
    const seconds = await new Promise<number | null>((resolve) => {
      let settled = false;
      const done = (v: number | null) => { if (!settled) { settled = true; resolve(v); } };
      try {
        const u = URL.createObjectURL(file);
        const a = new Audio();
        a.preload = "metadata";
        a.onloadedmetadata = () => { done(Number.isFinite(a.duration) ? a.duration : null); URL.revokeObjectURL(u); };
        a.onerror = () => { done(null); URL.revokeObjectURL(u); };
        a.src = u;
        window.setTimeout(() => done(null), 6000);
      } catch { done(null); }
    });
    try {
      const fd = new FormData(); fd.set("song", file);
      const r = await fetch("/api/film-song-upload", { method: "POST", body: fd });
      const j = (await r.json().catch(() => ({}))) as { songUrl?: string; name?: string; error?: string };
      if (j.songUrl) { const name = j.name || file.name; setSong({ url: j.songUrl, name, seconds }); setTitle(songTitleOf(name)); }
      else setErr(j.error || t("Couldn't upload that song — mind trying again?"));
    } catch { setErr(t("Couldn't upload that song — mind trying again?")); }
    finally { setBusy(false); }
  };
  const takeLink = async () => {
    const l = link.trim();
    if (!l || busy || fetching) return;
    if (!rights) { askRights("link"); return; }
    setLinkNote(""); setErr(""); setFetching(true);
    try {
      const fd = new FormData(); fd.set("intent", "link"); fd.set("link", l); fd.set("rights", "yes");
      const r = await fetch("/api/lyric-video", { method: "POST", body: fd });
      const j = (await r.json().catch(() => ({}))) as { songUrl?: string; name?: string; title?: string; seconds?: number | null; source?: string; error?: string };
      if (j.songUrl) {
        setSong({ url: j.songUrl, name: j.name || j.title || l, seconds: typeof j.seconds === "number" && j.seconds > 0 ? j.seconds : null, link: j.source || undefined });
        setTitle((j.title || songTitleOf(j.name || "")).slice(0, 80));
        setLinkOpen(false); setLink("");
      } else setLinkNote(j.error || t("We couldn't fetch that song — try again, or upload the song file."));
    } catch { setLinkNote(t("We couldn't fetch that song — try again, or upload the song file.")); }
    finally { setFetching(false); }
  };
  const make = async () => {
    if (!song || sending) return;
    if (!rights) { askRights("make"); return; }
    setErr(""); setSending(true);
    try {
      const fd = new FormData();
      fd.set("intent", "make"); fd.set("songUrl", song.url); fd.set("songName", song.name); fd.set("title", title);
      fd.set("lyrics", lyrics); fd.set("look", look); fd.set("shape", shape); fd.set("rights", "yes");
      if (song.link) fd.set("songLink", song.link);
      const r = await fetch("/api/lyric-video", { method: "POST", body: fd });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (j.ok) setSent(minutes);
      else setErr(j.error || t("Couldn't start it — mind trying again?"));
    } catch { setErr(t("Couldn't start it — mind trying again?")); }
    finally { setSending(false); }
  };

  return (
    <div className="lv">
      <p className="lv-intro">{t("Drop in a song or paste a YouTube link — we catch every word, draw the pictures and cut them on the beat.")}</p>
      {/* 1 · THE SONG */}
      {song ? (
        <div className="lv-song">
          <span className="lv-song-ico" aria-hidden="true"><Ico n="music" size={20} /></span>
          <input className="lv-song-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={t("Song title")} aria-label={t("Song title")} />
          {song.link ? <span className="lv-song-src">{t("from YouTube")}</span> : null}
          {clockOf(song.seconds) ? <span className="lv-song-len">{clockOf(song.seconds)}</span> : null}
          {/* another song is another confirmation */}
          <button type="button" className="lv-song-x" onClick={() => { setSong(null); setTitle(""); setRights(false); setRightsNeed(false); setLinkOpen(true); }}>{t("Change")}</button>
        </div>
      ) : (
        <div className={`lv-drop${drag ? " drag" : ""}${busy ? " busy" : ""}`} role="button" tabIndex={0} aria-busy={busy}
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileRef.current?.click(); } }}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files?.[0]); }}>
          <input ref={fileRef} type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg" hidden onChange={(e) => { take(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
          <span className="lv-drop-ico" aria-hidden="true">{busy ? <span className="mm-ptile-spin" /> : <Ico n="upload" size={24} />}</span>
          <b>{busy ? t("Uploading your song…") : t("Drop your song here")}</b>
          <span>{t("or tap to choose · MP3, WAV or M4A, up to 25 MB")}</span>
        </div>
      )}
      {song && (song.seconds || 0) > 360 && <p className="lv-note" role="status">{t("A song over 6 minutes is made into a 6-minute video, faded out at the end.")}</p>}
      {!song && (
        <div className="lv-linkrow">
          {linkOpen ? (
            <div className="lv-link">
              <input value={link} onChange={(e) => { setLink(e.target.value); setLinkNote(""); }} placeholder={t("Paste a YouTube link")} inputMode="url" maxLength={2000} readOnly={fetching}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); takeLink(); } }} aria-label={t("Paste a YouTube link")} />
              <button type="button" onClick={takeLink} disabled={!link.trim() || busy || fetching} aria-busy={fetching}>
                {fetching ? <><span className="mm-ptile-spin" aria-hidden="true" /> {t("Getting the song…")}</> : <><Ico n="link" size={14} /> {t("Use link")}</>}
              </button>
            </div>
          ) : (
            <button type="button" className="lv-linkbtn" onClick={() => setLinkOpen(true)}><Ico n="link" size={13} /> {t("Have a YouTube link?")}</button>
          )}
          {linkNote && <p className="lv-note" role="status">{linkNote}</p>}
        </div>
      )}

      {/* WHOSE SONG — ticked before a link is fetched and before a video is made (the owner, 2026-11-24: "you must
          have permissions from song owner"); the server checks it too, and the piece keeps it */}
      <label className={`lv-rights${rights ? " on" : ""}${rightsNeed && !rights ? " need" : ""}`}>
        <input ref={rightsRef} type="checkbox" checked={rights}
          onChange={(e) => { const on = e.currentTarget.checked; setRights(on); if (on && rightsNeed) { setRightsNeed(false); setLinkNote(""); setErr(""); } }} />
        <span className="lv-rights-txt">
          <b>{t(RIGHTS_LINE)}</b>
          <small>{t(RIGHTS_NOTE)} <a href="/terms#songs" target="_blank" rel="noopener noreferrer">{t("Terms")}</a></small>
        </span>
      </label>

      {/* 2 · THE WORDS (optional) */}
      <button type="button" className={`lv-lyr-toggle${lyricsOpen ? " on" : ""}`} aria-expanded={lyricsOpen} onClick={() => setLyricsOpen((v) => !v)}>
        <Ico n="pencil" size={14} /> <b>{t("Paste the lyrics")}</b> <em>{t("optional — for spot-on words")}</em>
      </button>
      {lyricsOpen && (
        <textarea className="lv-lyrics" rows={7} value={lyrics} onChange={(e) => setLyrics(e.target.value)} maxLength={12000}
          placeholder={t("One line of the song per line. Leave it empty and we'll listen for the words.")} />
      )}

      {/* 3 · THE LOOK — a real frame of each */}
      <div className="lv-h">{t("The look")}</div>
      <div className="lv-looks" role="radiogroup" aria-label={t("The look")}>
        {LYRIC_LOOKS.map((lk) => (
          <button type="button" role="radio" aria-checked={look === lk.key} key={lk.key} className={`lv-look is-${lk.key}${look === lk.key ? " on" : ""}`} onClick={() => setLook(lk.key)}>
            <span className="lv-look-pic"><img src={`/landing/lyric-look-${lk.key}.jpg?v=1`} alt="" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
              {look === lk.key && <span className="lv-look-chk" aria-hidden="true"><Ico n="check" size={12} /></span>}</span>
            <b>{t(lk.label)}</b>
            <span>{t(lk.blurb)}</span>
          </button>
        ))}
      </div>

      {/* 4 · THE SHAPE */}
      <div className="lv-h">{t("The shape")}</div>
      <div className="lv-seg" role="radiogroup" aria-label={t("The shape")}>
        <button type="button" role="radio" aria-checked={shape === "9:16"} className={shape === "9:16" ? "on" : ""} onClick={() => setShape("9:16")}>
          <i className="lv-seg-tall" aria-hidden="true" /> <b>{t("Vertical")}</b> <small>{t("for Reels, TikTok, Shorts")}</small>
        </button>
        <button type="button" role="radio" aria-checked={shape === "16:9"} className={shape === "16:9" ? "on" : ""} onClick={() => setShape("16:9")}>
          <i className="lv-seg-wide" aria-hidden="true" /> <b>{t("Wide")}</b> <small>{t("for YouTube")}</small>
        </button>
      </div>

      {/* 5 · ONE BUTTON */}
      <button type="button" className="mm-go lv-go" onClick={make} disabled={!song || sending || busy || fetching}>
        {sending ? <>… {t("Starting")}</> : <><Ico n="music" size={17} /> {t("Make my lyric video")}</>}
      </button>
      <div className="mm-eta"><span aria-hidden="true">⏱</span> {t("Ready in about {n} min · it lands in your Archive", { n: minutes })}</div>
      <p className="mm-note">{t("Free while we test it — pricing comes later.")}</p>
      {err && <p className="fs-err">{err}</p>}
      {sent !== null && (
        <p className="fs-ok" role="status"><Ico n="check" size={14} /> {t("Rolling! Your lyric video lands in your Archive in about {n} min.", { n: sent })} <a href="/web/archive">{t("Open the Archive")}</a></p>
      )}
    </div>
  );
}

/* The Lyric Video's styles: its builder (its tile on the Music row is the page's own poster, with no badge since the
 * ROWS of 2026-11-26), and a Found Footage door's. In the page's own colours (the theme's variables), so it is right in
 * the light and the dark alike; a phone first (two looks to a row), four looks to a row on a wide screen. */
const LV_STYLE = `
.t-ff{background:linear-gradient(135deg,#5B6B60,#1A2420);}
a.fs-fmt.fs-door{display:block;text-decoration:none;color:inherit;}
.lv{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;max-width:760px;margin:0 auto;padding:4px 0 28px;}
.lv-intro{margin:2px 0 4px;color:var(--ink2);font-size:14.5px;line-height:1.45;text-align:center;}
.lv-drop{display:grid;justify-items:center;gap:6px;padding:26px 18px;border:2px dashed var(--line);border-radius:18px;background:var(--card);cursor:pointer;text-align:center;transition:border-color .15s,background .15s,transform .15s;}
.lv-drop:hover,.lv-drop:focus-visible,.lv-drop.drag{border-color:var(--green);background:color-mix(in srgb,var(--green) 7%,var(--card));}
.lv-drop.drag{transform:scale(1.01);}
.lv-drop.busy{cursor:progress;opacity:.85;}
.lv-drop b{font-size:17px;color:var(--ink);}
.lv-drop span{font-size:13px;color:var(--ink3,#6E7A72);}
.lv-drop-ico{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green);}
.lv-drop-ico svg{stroke:currentColor;}
.lv-song{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:16px;background:var(--card);}
.lv-song-ico{flex:0 0 auto;width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(135deg,#F2A93B,#C2487E);color:#fff;}
.lv-song-ico svg{stroke:#fff;}
.lv-song-title{flex:1 1 0;width:0;min-width:0;border:0;background:transparent;color:var(--ink);font:700 16px Poppins,sans-serif;padding:6px 2px;border-bottom:1px dashed transparent;}
.lv-song-title:focus{outline:none;border-bottom-color:var(--green);}
.lv-song-len{flex:0 0 auto;font-size:13px;color:var(--ink3,#6E7A72);font-variant-numeric:tabular-nums;}
.lv-song-x{flex:0 0 auto;min-height:36px;border:1px solid var(--line);background:transparent;color:var(--ink2);border-radius:10px;padding:0 12px;font-weight:600;cursor:pointer;}
.lv-linkrow{display:grid;gap:6px;justify-items:center;}
.lv-linkbtn{border:0;background:transparent;color:var(--ink2);font-size:13px;font-weight:600;cursor:pointer;min-height:32px;display:inline-flex;align-items:center;gap:6px;}
.lv-linkbtn svg,.lv-link svg,.lv-lyr-toggle svg{stroke:currentColor;}
.lv-link{display:flex;gap:8px;width:100%;}
.lv-link input{flex:1;min-width:0;min-height:44px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:var(--card);color:var(--ink);font-size:14px;}
.lv-link button{flex:0 0 auto;min-height:44px;border:0;border-radius:12px;padding:0 14px;background:var(--green);color:#fff;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;}
.lv-link button:disabled{opacity:.5;cursor:default;}
.lv-note{margin:0;font-size:13px;color:var(--ink2);text-align:center;}
.lv-lyr-toggle{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:46px;padding:10px 14px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);cursor:pointer;text-align:left;}
.lv-lyr-toggle em{font-style:normal;font-size:12.5px;color:var(--ink3,#6E7A72);}
.lv-lyr-toggle.on{border-color:var(--green);}
.lv-lyrics{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:14px;padding:12px;background:var(--card);color:var(--ink);font:14px/1.5 Poppins,sans-serif;resize:vertical;}
.lv-h{margin-top:6px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3,#6E7A72);}
.lv-looks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
@media(min-width:640px){.lv-looks{grid-template-columns:repeat(4,minmax(0,1fr));}}
.lv-look{display:grid;gap:3px;padding:6px 6px 10px;border:2px solid var(--line);border-radius:16px;background:var(--card);color:var(--ink);text-align:left;cursor:pointer;transition:border-color .15s,transform .15s;}
.lv-look:hover{transform:translateY(-1px);}
.lv-look.on{border-color:var(--green);box-shadow:0 8px 22px -14px var(--green);}
.lv-look b{font-size:14px;padding:0 4px;}
.lv-look > span:not(.lv-look-pic){font-size:12px;line-height:1.3;color:var(--ink3,#6E7A72);padding:0 4px;}
.lv-look-pic{position:relative;display:block;aspect-ratio:4/5;border-radius:11px;overflow:hidden;background:linear-gradient(160deg,#1d1a2e,#0c0b14);margin-bottom:4px;}
.lv-look-pic img{width:100%;height:100%;object-fit:cover;display:block;}
.lv-look-chk{position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--green);}
.lv-look-chk svg{stroke:#fff;}
.lv-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;}
.lv-seg button{display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:10px;min-height:56px;padding:8px 12px;border:2px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);text-align:left;cursor:pointer;}
.lv-seg button.on{border-color:var(--green);}
.lv-seg b{font-size:14px;}
.lv-seg small{grid-column:2;font-size:11.5px;color:var(--ink3,#6E7A72);}
.lv-seg i{grid-row:span 2;display:block;border:2px solid currentColor;border-radius:4px;opacity:.7;}
.lv-seg-tall{width:14px;height:24px;}
.lv-seg-wide{width:26px;height:15px;}
.lv-go{margin-top:6px;}
.lv .fs-ok a{color:inherit;font-weight:700;margin-left:4px;}
.lv-link button .mm-ptile-spin{width:14px;height:14px;border-width:2px;border-color:rgba(255,255,255,.45);border-top-color:#fff;}
.lv-song-src{flex:0 0 auto;font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#C4302B;background:color-mix(in srgb,#C4302B 11%,transparent);border-radius:6px;padding:3px 7px;white-space:nowrap;}
.lv-rights{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:start;gap:10px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--card);cursor:pointer;transition:border-color .15s,box-shadow .15s;}
.lv-rights input{width:20px;height:20px;margin:1px 0 0;accent-color:var(--green);cursor:pointer;}
.lv-rights-txt{display:grid;gap:3px;min-width:0;}
.lv-rights-txt b{font-size:14px;line-height:1.35;font-weight:600;color:var(--ink);}
.lv-rights-txt small{font-size:12px;line-height:1.45;color:var(--ink3,#6E7A72);}
.lv-rights-txt a{color:var(--green);font-weight:700;white-space:nowrap;}
.lv-rights.on{border-color:var(--green);}
.lv-rights.need{border-color:#D14343;box-shadow:0 0 0 3px color-mix(in srgb,#D14343 20%,transparent);}
.fs-theater .lv-intro,.fs-theater .lv-h,.fs-theater .lv-note,.fs-theater .lv-linkbtn,.fs-theater .lv-rights-txt small{color:#D8CFBA;}
.fs-theater .lv-drop,.fs-theater .lv-song,.fs-theater .lv-lyr-toggle,.fs-theater .lv-look:not(.on),.fs-theater .lv-seg button:not(.on),.fs-theater .lv-rights:not(.on):not(.need){box-shadow:0 0 0 1px rgba(231,200,121,.5);}
`;

/** One face of the roster, as the page has it. */
type RosterFace = SerializeFrom<typeof loader>["roster"][number];
/** A face a picker offers, as its ID card needs it: who they are, and what picking them does THERE. */
type PeekTarget = { r: RosterFace; picked: boolean; pick: () => void; disabled: boolean };

/** What a face's ID card shows — through idCardOf, the one mapping the Presenters section uses too. */
function peekCard(x: PeekTarget, t: ReturnType<typeof useT>) {
  const c = x.r.card;
  if (!c) return null;
  return {
    ...idCardOf({ ...c, id: x.r.id, name: x.r.name, kind: x.r.kind, custom: x.r.custom }, t),
    // their figure turning on the card — its frames load only now, when a card is shown
    figure: <CastFigure spin={c.spin} img={c.cut || x.r.img} name={x.r.name} />,
  };
}

/** THE CAST ID CARD of the Movie Maker's pickers: ONE layer for all of them (see `peek` in FilmStudio).
 *  With a mouse, the card floats beside the face pointed at; after a finger's hold, the same card opens
 *  as a sheet. Both portal themselves to <body>. */
function CastPeek({ peek, targets }: { peek: ReturnType<typeof useCastPeek>; targets: Record<string, PeekTarget> }) {
  const t = useT();
  const held = peek.held ? targets[peek.held.id] : undefined;
  const pointed = !held && peek.at ? targets[peek.at.id] : undefined;
  // the face that was held is not on the page any more (its picker closed under it): nothing to show
  useEffect(() => { if (peek.held && !held) peek.close(); });
  if (held) return <CastPeekSheet key={peek.held?.id} x={held} onClose={peek.close} />;
  const card = pointed ? peekCard(pointed, t) : null;
  return card && peek.at ? <CastHoverCard key={peek.at.id} anchor={peek.at.anchor}><CastIdCard size="mini" {...card} /></CastHoverCard> : null;
}

/** The card as a sheet over the page, for a finger: the card, a close button, and ONE button that picks
 *  them ("Picked" when they already are). */
function CastPeekSheet({ x, onClose }: { x: PeekTarget; onClose: () => void }) {
  const t = useT();
  const ref = useModalA11y<HTMLDivElement>(true, onClose);
  // The finger that opened this is still on the glass. Whatever its lifting does is not a choice made
  // HERE: nothing in the sheet answers a click until a press has started inside it (a keyboard's click,
  // detail 0, always counts).
  const armed = useRef(false);
  const card = peekCard(x, t);
  if (!card) return null;
  return createPortal(
    <div className="fs-peek" onPointerDownCapture={() => { armed.current = true; }}
      onClickCapture={(e) => { if (!armed.current && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); } }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className="fs-peek-sheet" role="dialog" aria-modal="true" aria-label={x.r.name}>
        <div className="fs-peek-head">
          <button type="button" className="fs-peek-x" onClick={onClose} aria-label={t("Close")}><span aria-hidden="true">✕</span></button>
        </div>
        <CastIdCard size="mini" {...card} />
        <button type="button" className={`fs-peek-pick${x.picked ? " on" : ""}`} disabled={x.picked || x.disabled} onClick={() => { x.pick(); onClose(); }}>
          {x.picked ? <><Ico n="check" size={14} /> {t("Picked")}</> : t("Pick {name}", { name: x.r.name })}
        </button>
      </div>
    </div>,
    document.body,
  );
}

export default function FilmStudio() {
  const d = useLoaderData<typeof loader>();
  // LIGHT unless this member chose the dark — and then this page is a movie theater (FS_THEATER)
  const theme = useTheme();
  // Who can be cast where. The Music Video is built around a real-looking singer, so it is offered
  // people only. A story's cast step offers whoever belongs in that kind of film, the likeliest first:
  // cartoon characters lead a Kids Cartoon (and no monster is offered to a children's show), monsters
  // lead a Horror Story; a cartoon character is not offered to the live-action formats, which would
  // redraw it as a real animal.
  const people = d.roster.filter((r) => r.kind === "person" && !isSoapStar(r));
  // (…and, on the owner's account while it is being tried, monsters too — `mvCreatures` in the loader)
  const mvRoster = d.mvCreatures ? d.roster.filter((r) => r.kind === "person" || r.kind === "monster") : people;
  const rosterFor = (format: string) => {
    const order: Array<"person" | "cartoon" | "monster"> = format === "kidstv" ? ["cartoon", "person"] : format === "horror" ? ["monster", "person"] : ["person", "monster"];
    return order.flatMap((k) => d.roster.filter((r) => r.kind === k && !isSoapStar(r)));
  };
  const t = useT();
  const nav = useNavigation();
  const navigate = useNavigate();
  const actionData = useActionData<typeof action>() as { ok?: boolean; queued?: string; cost?: number; error?: string } | undefined;
  // (a script is written in the background — useScriptJob looks like the fetcher this was, and waits on a ticket)
  const treatmentFetcher = useScriptJob<{ treatment?: Treatment; error?: string }>("script", t("We restarted while this was being written — press Start again."));
  // Music Video STORYBOARD: pre-seed every scene's still (props placed) BEFORE paying for the video,
  // so the owner checks accuracy + the prop per scene and the render uses those EXACT stills (no surprise).
  // (`castCards`: a told story's own cast — the characters it invented, each with the portrait every scene
  //  it is in is drawn from; `castRef` is the same thing as a token, handed back unread)
  const sceneSeedsFetcher = useScriptJob<{ ok?: boolean; sceneImgs?: (string | null)[]; sceneFaults?: (number | null)[]; sceneChecks?: unknown[]; treatment?: Treatment; propForScene?: Record<number, string>; artistRef?: string | null; castRef?: string | null; castCards?: StoryCastRef[]; error?: string }>("scenes", t("We restarted while this was being written — press Start again."));
  // (`visual`: the scene's words as rewritten for who is in it now — only when the re-roll changed them)
  const rerollSceneFetcher = useFetcher<{ ok?: boolean; sceneIndex?: number; img?: string; faults?: number | null; check?: unknown; visual?: string; castRef?: string | null; castCards?: StoryCastRef[]; error?: string }>();
  // Make-your-own prop: describe it → we generate a studio photo of it (free).
  const propMakerFetcher = useFetcher<{ img?: string; error?: string }>();
  // Make-your-own artist: describe a face → we generate a portrait (free), like the presenter forge.
  const artistMakerFetcher = useFetcher<{ img?: string; error?: string }>();
  // Wardrobe: generate the SAME avatar wearing a chosen outfit (identity locked), saved as a style.
  const outfitFetcher = useFetcher<{ img?: string; error?: string }>();
  const lookSyncFetcher = useFetcher<{ ok?: boolean; kept?: number }>(); // hands this browser's older looks to the server, once
  // (`faults`: how each cast picture fared when it was looked at — more than 0 = something was still off
  //  in the best of the tries, and the scene is flagged as worth a re-roll)
  const [seeds, setSeeds] = useState<{ imgs: (string | null)[]; treatment: Treatment; propForScene: Record<number, string>; artistRef: string | null; castRef: string | null; castRefs: string[]; faults?: (number | null)[]; checks?: unknown[]; castCards?: StoryCastRef[] } | null>(null);
  // Per-scene CO-STAR edit (owner): scene index → the co-star imgs featured in that scene (the artist
  // always leads a perform scene). Unset scenes fall back to an intelligent default (one rotating
  // co-star per perform scene) so the roster isn't crammed into every card.
  const [castForScene, setCastForScene] = useState<Record<number, string[]>>({});
  const [sceneCastPick, setSceneCastPick] = useState<number | null>(null);
  const [sceneCastDraft, setSceneCastDraft] = useState<string[]>([]);
  // (true for a moment while a KEPT music video is being put back — mv-draft.ts. Putting it back sets the
  //  idea, the cast, the shape … all at once, and each of those, changed by hand, rightly starts the
  //  storyboard over; changed by the restore they must not.)
  const restoring = useRef(false);
  // EDIT STORY: the finished story this storyboard was opened from (story-edit.ts) — while it lasts
  const [editing, setEditing] = useState<{ from: string; title: string; kept: boolean } | null>(null);
  // …and WHO SINGS it, staged the same way: the name of the co-star whose scene it becomes ("" = the star)
  const [sceneSingerDraft, setSceneSingerDraft] = useState<string>("");
  // PER-SCENE WARDROBE: scene index → cast member img → what they wear in THAT scene ("" = their own
  // look; a description = one of their saved outfits). No entry = their look for the whole video.
  const [sceneOutfits, setSceneOutfits] = useState<Record<number, Record<string, string>>>({});
  const [sceneWearDraft, setSceneWearDraft] = useState<Record<string, string>>({});
  const [sceneWearText, setSceneWearText] = useState<Record<string, string>>({}); // describe-an-outfit text, per person
  const [sceneWearNewFor, setSceneWearNewFor] = useState<string | null>(null); // whose "New look" box is open
  // Wardrobe (owner edit): cast member IMG → an outfit description. Applied when they're styled into
  // the genre, so they wear it for the whole video. Empty = keep their own look. The render keys on
  // this desc; `outfitPreview` holds a GENERATED thumbnail of the avatar wearing it (display + "saved
  // as a style"). The picker opens on an avatar's wardrobe icon (not a doomscroll list).
  const [outfits, setOutfits] = useState<Record<string, string>>({});
  // Saved generated outfits per avatar (a gallery) — persists across open/close so a generated outfit
  // is still there when you click out + back. Each = {desc (drives the render), img (the thumbnail)}.
  const [outfitStyles, setOutfitStyles] = useState<Record<string, Array<{ desc: string; img: string }>>>({});
  const [wardrobeOpen, setWardrobeOpen] = useState<string | null>(null); // which CAST member's outfit slider is open (artist's always shows)
  const [outfitBusyFor, setOutfitBusyFor] = useState<{ img: string; desc: string } | null>(null);
  const [outfitDrafts, setOutfitDrafts] = useState<Record<string, string>>({}); // describe-an-outfit text, per avatar
  // Wardrobe PERSISTS across reloads (it's keyed by avatar img, which is stable) — otherwise a generated
  // costume vanished the moment the page reloaded ("didn't save on my character"). localStorage, client-only.
  const wardrobeFirstPersist = useRef(true);
  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    let local: Record<string, Array<{ desc: string; img: string }>> = {};
    try { const o = JSON.parse(localStorage.getItem("mm-wardrobe-v1") || "{}"); if (o && typeof o === "object") { if (o.outfitStyles && typeof o.outfitStyles === "object") local = o.outfitStyles; if (o.outfits && typeof o.outfits === "object") setOutfits(o.outfits); } } catch { /* ignore */ }
    // SAVED LOOKS (kept on the presenter — avatar-looks.ts) join the ones this browser holds: a look made
    // on another device, or in the Presenters section's own cast, is here too. This browser's own that
    // the server has never seen are handed over once, so they show on the presenter's card.
    const merged: Record<string, Array<{ desc: string; img: string }>> = { ...local };
    const adopt: Array<{ avatarId: string; desc: string; img: string }> = [];
    for (const r of d.roster) {
      const mine = (merged[r.img] || []).filter((s) => s && typeof s.desc === "string" && typeof s.img === "string");
      const kept = (d.savedLooks || {})[r.id] || [];
      for (const s of mine) if (!kept.some((k) => k.desc === s.desc)) adopt.push({ avatarId: r.id, desc: s.desc, img: s.img });
      const extra = kept.filter((k) => !mine.some((s) => s.desc === k.desc));
      if (mine.length || extra.length) merged[r.img] = [...mine, ...extra];
    }
    setOutfitStyles(merged);
    if (adopt.length) lookSyncFetcher.submit({ intent: "adoptOutfitLooks", looks: JSON.stringify(adopt.slice(0, 40)) }, { method: "post" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (wardrobeFirstPersist.current) { wardrobeFirstPersist.current = false; return; } // skip the initial empty write (would clobber the restore)
    if (typeof localStorage === "undefined") return;
    try { localStorage.setItem("mm-wardrobe-v1", JSON.stringify({ outfits, outfitStyles })); } catch { /* quota / private mode */ }
  }, [outfits, outfitStyles]);
  const [rerollingScene, setRerollingScene] = useState<number | null>(null);
  /** a music video's picture that could not be drawn again: its card says so, with the way to try again (the answer used to be dropped) */
  const [rerollErr, setRerollErr] = useState<number | null>(null);
  // DRAW ONE CHARACTER AGAIN (a told story's own cast): who is being redrawn, and the scenes that follow them
  const [recasting, setRecasting] = useState<{ name: string; scenes: number[] } | null>(null);
  const recastFetcher = useFetcher<{ ok?: boolean; recastName?: string; scenes?: number[]; sceneImgs?: (string | null)[]; sceneFaults?: (number | null)[]; sceneChecks?: unknown[]; castRef?: string | null; castCards?: StoryCastRef[]; error?: string }>();
  // Storyboard (dialogue): per-scene approved frames + which scene is rendering now.
  const previewFrameFetcher = useFetcher<{ frameUrl?: string; sceneIndex?: number; error?: string }>();
  const [frames, setFrames] = useState<(string | null)[]>([]);
  const [framingIndex, setFramingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<Record<number, string>>({});
  // Cast (dialogue): the locked actors + which one is being cast right now.
  const portraitFetcher = useFetcher<{ portraitUrl?: string; castIndex?: number; error?: string }>();
  const [cast, setCast] = useState<CastMember[]>([]);
  const [lockVoices, setLockVoices] = useState(false);
  const [castingIndex, setCastingIndex] = useState<number | null>(null);
  // Build the cast from the treatment's character list: parse a name, keep the
  // description, and auto-pick a gender-appropriate voice the merchant can change.
  // The SPEAKING name — the single word the captions use (e.g. "Dominic" from
  // "Chef Dominic Kane, a tall…"). Strip a leading title so the cast name matches
  // the caption's speaker by first token (the engine + flow both key off that).
  const TITLE_WORD = /^(the|chef|dr|doctor|mr|mrs|ms|miss|sir|madam|officer|detective|det|captain|capt|sergeant|sgt|professor|prof|coach|agent|father|mother|aunt|uncle|grandma|grandpa|king|queen|prince|princess|lord|lady|sister|brother|nurse|judge|mayor|pastor|reverend|rev)\.?$/i;
  const speakName = (entry: string) => {
    const head = (entry.split(/[,:—–]/)[0] || entry).trim();
    const words = head.split(/\s+/).filter(Boolean);
    return ((words.find((w) => !TITLE_WORD.test(w)) || words[0] || head) || "").slice(0, 40);
  };
  const deriveCast = (tr2: Treatment): CastMember[] => {
    // Two characters of the same gender get DIFFERENT voices. They both used to get that gender's first
    // voice — harmless while the voice was only a hint, but with the voices locked it made two people in
    // one scene speak with a single voice.
    // …and the pick now reads the character's AGE as well as gender (a child gets the young voice, an
    // elder the mature one) — see autoCastVoices.
    // (…and a Horror film's THING is not one of them: it never speaks — it is the Cast step's monster row, 2026-11-25)
    // (…and the figure the script NAMES is that thing — round 6: no faceless PATIENT row with a voice)
    const thingEntry = monsterOn && !narrated ? scriptThing(tr2, pickedMonster?.name, null, undefined, d.namedFigure && { stars: pickedStars.map((r) => r.name) })?.entry : undefined;
    const entries = (Array.isArray(tr2.cast) ? tr2.cast : []).filter((entry) => entry !== thingEntry).slice(0, 8);
    const picks = autoCastVoices(entries.map((entry) => ({ desc: entry, voiceId: null, auto: true })));
    return entries.map((entry, k) => ({
      name: speakName(entry) || entry.slice(0, 40), desc: entry.trim().slice(0, 300), faceUrl: null,
      voiceId: picks[k], autoVoice: true,
    }));
  };
  /** Re-pick the voices that were chosen FOR characters, around the ones that were chosen BY someone. */
  const rebalanceVoices = (list: CastMember[]): CastMember[] => {
    const picks = autoCastVoices(list.map((c) => ({ desc: c.desc, voiceId: c.voiceId, auto: !!c.autoVoice })));
    return list.map((c, k) => (c.autoVoice ? { ...c, voiceId: picks[k] } : c));
  };

  const [template, setTemplate] = useState(d.templates[0]?.key || "musicvideo");
  const tmpl = d.templates.find((x) => x.key === template) || d.templates[0];
  // …and the HERO it was opened as (film-heroes.ts): the template plus the way it is told. The heroes this
  // account is offered are the ones whose template it has (and, for a narrated one, that can be narrated).
  const heroes = heroesFor(d.templates.map((x) => x.key), d.narratable || []);
  // THE ROWS (film-heroes.ts → homeRows — 2026-11-26, that evening; the owner: "I liked when it was rows designated (the
  // genere tiles are what complicated things)"): Stories · Films · Music · Caught on Cam (an operator's, as its builder
  // is), each a few FORMAT tiles, one tap from their builders. The shelves are the WAYS the tiles are made of — and what
  // the builder's Genre card offers.
  const shelves = heroShelves(heroes, { still: d.storyMotion });
  const rows = homeRows(shelves, heroes, { lyric: d.lyricVideo, cam: d.foundFootage });
  // the ways this viewer is offered (the guide box guesses among them); a link's way (?way=) is ITS ROW, brought into view
  // and ringed — nothing is entered — and while that way is a story's, a story idea is guessed in it
  const ways: WayKey[] = [...shelves.map((sh) => sh.key), ...(d.foundFootage ? (["cam"] as const) : [])];
  const wayLit: WayKey = d.openWay && ways.includes(d.openWay) ? d.openWay : "told";
  const [ringRow, setRingRow] = useState<HomeRowKey | null>(() => rowOfWay(rows, d.openWay));
  // THE LOBBY AND THE ROOMS (film-rooms.ts): the same shelves, grouped by what is being MADE. A room is open IN PLACE —
  // `roomKey`, shown at once — and named in the address (?room=<key>: a link opens it, Back leaves it); the address is
  // followed, never waited for. `roomPick` is the room's step 2: a telling, a style, a format — or a camera.
  const hubs = d.filmHubs;
  const rooms = hubs ? filmRooms(shelves, { lyric: d.lyricVideo, cam: d.foundFootage }) : [];
  houseUp(rooms, d.genreHouses);
  // (…and, for an operator while FILM_SHORTS is on, the Short as a fourth telling of every genre room — film-shorts.ts)
  withShorts(rooms, !!d.filmShorts);
  const [searchParams] = useSearchParams();
  const urlRoom = searchParams.get("room");
  // the way the lobby already chose (?way=acted|told|still): the house then shows no "Type of video" cards
  const urlWay = searchParams.get("way");
  // (a music video's own types — the first screen of its room: ?way=studio is the sung video in the studio)
  const wayOf = (r: Room | null): string | null => (r?.kind === "music" && urlWay === "studio" ? r.options.find((op) => op.tmpl === "musicvideo")?.key ?? null : r && urlWay && r.options.some((op) => op.key === urlWay) ? urlWay : null);
  // (a link's way — ?way=still|told|acted — is the telling a room opens with; ?way=anime|kids|sung|cam rings its door)
  const firstPick = (r: Room | null): string | null => (!r ? null : r.kind === "cam" ? r.cameras[0]?.key ?? null : defaultOption(r, d.openWay)?.key ?? null);
  const [roomKey, setRoomKey] = useState<string | null>(() => roomOf(rooms, urlRoom)?.key ?? null);
  const room = roomOf(rooms, roomKey);
  const [roomPick, setRoomPick] = useState<string | null>(() => wayOf(roomOf(rooms, urlRoom)) ?? firstPick(roomOf(rooms, urlRoom)));
  const [ringDoor, setRingDoor] = useState<string | null>(() => roomOfWay(rooms, d.openWay)?.key ?? null);
  useEffect(() => {
    const r = roomOf(rooms, urlRoom);
    if ((r?.key ?? null) === roomKey) return;
    setRoomKey(r?.key ?? null);
    setRoomPick(wayOf(r) ?? firstPick(r));
  }, [urlRoom]); // eslint-disable-line react-hooks/exhaustive-deps
  // (the room rises from its top; back in the lobby, the door that was left is where the eye is)
  const lastRoom = useRef<string | null>(roomKey);
  useEffect(() => {
    const was = lastRoom.current;
    lastRoom.current = roomKey;
    if (was === roomKey || typeof window === "undefined") return;
    window.requestAnimationFrame(() => (roomKey ? document.getElementById("fr-room") : document.querySelector(`.fr-door[data-room="${was}"]`))?.scrollIntoView({ block: roomKey ? "start" : "center" }));
  }, [roomKey]);
  useEffect(() => {
    if (!ringDoor || roomKey) return;
    const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => document.querySelector(`.fr-door[data-room="${ringDoor}"]`)?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // WHO'S IN IT is a look at the stock cast — their turning figures — and no more: the cast is picked in the builder
  // (THE KIDS HALL — KIDS_HALL_CAST, 2026-12-02: the stock CARTOONS the picked telling's Cast step offers — film-rooms.ts →
  //  kidsHallFaces — or, where it offers none, no faces and "We draw the characters for you." (`roomDrawn`); never the
  //  photoreal people over a kids' cartoon. Off, or any other room: the stock people, as it was.)
  const kidsHall = hubs && !!d.kidsHallCast && room?.kind === "kids";
  const kidsTelling = kidsHall && room ? room.options.find((op) => op.key === roomPick) || defaultOption(room) : null;
  const kidsFaces = kidsTelling ? kidsHallFaces(rosterFor(kidsTelling.tmpl).map((r) => ({ id: r.id, name: r.name, kind: r.kind, custom: r.custom, spin: r.card?.spin || null }))) : [];
  const roomDrawn = kidsHall && kidsFaces.length === 0;
  const roomCast: RoomFace[] = !hubs ? [] : kidsHall ? kidsFaces.map((r) => ({ id: r.id, name: r.name, spin: r.spin as RoomFace["spin"] }))
    : d.roster.filter((r) => r.kind === "person" && !r.custom && !!r.card?.spin).slice(0, 3).map((r) => ({ id: r.id, name: r.name, spin: r.card!.spin as RoomFace["spin"] }));
  const [heroId, setHeroId] = useState(() => FILM_HEROES.find((h) => h.tmpl === (d.templates[0]?.key || "musicvideo"))?.id || "musicvideo");
  // THE LYRIC VIDEO is open (its own builder, not a film template's — so the format it was opened over stays as it was)
  const [lyricOn, setLyricOn] = useState(false);
  const hero = lyricOn ? LYRIC_HERO : heroById(heroId);
  // The Veo dialogue pipeline supports the per-scene storyboard (approve each frame).
  const isStoryboard = !!tmpl?.dialogue; // any dialogue card (Short Film, Moral, Horror) → the chat-flow UI + dialogue engine
  // (the board counts a script the ENGINE's way — acted-grammar.ts → filmSeconds — only for a format that HAS the beats: a
  //  photographed acted film; a kids', cartoon, anime or sung one is counted as it always was — the repair, 2026-12-02)
  const boardFit = !!d.lengthFit && !tmpl?.cartoon && !tmpl?.drawn && !tmpl?.sung && !tmpl?.lipSyncSinger;
  // Test Movie can render its spoken dialogue on either engine: Veo (default,
  // short cinematic beats) or Kling 3 Omni (longer single takes, native lip-sync).
  // Only submitted for testmovie; the action ignores it for every other template.
  const [dialogueEngine, setDialogueEngine] = useState<"veo" | "kling3">("kling3");
  // THE ENGINE, A REAL CHOICE (film-engine-choice.ts): offered to whom the loader says (d.engineChoice) — Kling 4 unless
  // another is picked; a pick of Veo also sets the engine everything else on the page reads (its time, its estimate)
  const [filmEngine, setFilmEngine] = useState<FilmEngineKey>(DEFAULT_FILM_ENGINE);
  const pickEngine = (k: FilmEngineKey): void => { setFilmEngine(k); setDialogueEngine(engineJobFields(k).dialogueEngine); };
  const [filmAspect, setFilmAspect] = useState<"9:16" | "16:9" | "1:1">("16:9");
  // Music Video output shape — its OWN state (defaults to the owner-validated 9:16; the picker lets them
  // choose 16:9 / 1:1). Kept separate from the dialogue-flow filmAspect so neither changes the other.
  const [mvAspect, setMvAspect] = useState<"9:16" | "16:9" | "1:1">("9:16");
  // …ONCE THE SCENES ARE DRAWN the shape is not a free choice any more: the pictures are drawn IN a
  // shape, so another one draws them all again and the storyboard's edits (words, cast, outfits, props,
  // re-rolls) start over. The buttons sit right above "Render", and one tap used to wipe the storyboard
  // without a word (seen on the live site, 2026-11-22). The first tap now says so and the second does
  // it — the app's own "Tap again to …" way of asking. With no scenes drawn yet it is one tap, as before.
  const [shapeArm, setShapeArm] = useState<"" | "9:16" | "16:9" | "1:1">("");
  const seedsDrawn = !!seeds;
  useEffect(() => { setShapeArm(""); }, [seedsDrawn, mvAspect]);
  const pickMvAspect = (a: "9:16" | "16:9" | "1:1") => {
    if (a === mvAspect) { setShapeArm(""); return; }
    if (seedsDrawn && shapeArm !== a) { setShapeArm(a); return; }
    setMvAspect(a);
  };
  // Music Video genre (lip-sync lane only) — drives the song + the artist/settings.
  const [filmGenre, setFilmGenre] = useState<string>(d.genres?.[0]?.key || "rap");
  // PACE — how fast the video is cut. "" = whatever the genre is cut at (rap fast, country slow); picking
  // one here holds it, whatever genre is chosen afterwards.
  const [pacePick, setPacePick] = useState<Pace | "">("");
  // THE SONG'S SET-UP (mv-songcraft.ts — the owner, 2026-12-31: subgenres under each beat, and "a prompt to set up before
  // generating a song"): the style picked under the beat ("" = the writer picks what fits) and the maker's words on the sound
  const [mvStyle, setMvStyle] = useState("");
  /* THE LANGUAGE IT IS SUNG IN (the owner, 2027-01-01: "Dont forget that we are global"): what was tapped, else the genre's own
   * (Latin in Spanish, K-Pop in Korean…), else the account's (mv-song.ts → songLangFor) */
  const [mvLangPick, setMvLangPick] = useState("");
  const [mvSound, setMvSound] = useState("");
  /** (the operator's beat creator — BeatMaker.tsx — and what was tapped in it, kept between the room's screens) */
  const [beatMade, setBeatMade] = useState<BeatMade | null>(null);
  // (A MADE BEAT OUTLIVES A REFRESH: the owner made one he called fire and it lived only in the open page. Kept on this device, for a
  //  week; read after the first draw so the server's page and the browser's are the same.)
  useEffect(() => {
    try { const k = JSON.parse(window.localStorage.getItem("mm-beat-v1") || "null") as { at?: number; made?: BeatMade; note?: string } | null; if (k?.made?.takes?.length && Date.now() - (k.at || 0) < 7 * 86_400_000) { setBeatMade(k.made); if (k.note) setMvSound(k.note); if (k.made.genre) setFilmGenre(k.made.genre); } } catch { /* nothing kept */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // THE WORDS FIRST (the owner, 2027-01-01): we write them, or they are the maker's own — then the topic is their first line
  const [ownOn, setOwnOn] = useState(false);
  const [ownText, setOwnText] = useState("");
  const takeOwn = (v: string) => { setOwnText(v); setTopic(topicOfWords(v)); setTreatment(null); };
  const pickOwn = (on: boolean) => { if (on === ownOn) return; setOwnOn(on); setTreatment(null); setTopic(on ? topicOfWords(ownText) : ""); };
  // ONE BOX FOR THE WORDS (the owner, 2027-01-02: "either putting your lyrics, or typing a sentence and we add the rest. I made a song
  // with \"yo what up\" and it came out as just a bunch of broken ai English"): a hook or an idea is written into a song around it;
  // a whole song pasted in is sung as typed. One line can never be "the whole song", four or more read as one unless they say otherwise.
  const [boxRaw, setBoxRaw] = useState("");
  const boxChose = useRef<boolean | null>(null);
  const flatIdea = (v: string) => v.replace(/\s*[\r\n]+\s*/g, " / ").trim().slice(0, IDEA_MAX);
  const takeBox = (v: string) => {
    const n = lyricLinesOf(v).length, own = n < 2 ? false : boxChose.current ?? n >= 4;
    setBoxRaw(v);
    if (own) { if (!ownOn) setOwnOn(true); takeOwn(v); return; }
    if (ownOn) { setOwnOn(false); setTreatment(null); }
    setOwnText(v); setTopic(flatIdea(v));
  };
  const boxOwn = (on: boolean) => { boxChose.current = on; if (on === ownOn) return; const v = boxText; setOwnOn(on); setTreatment(null); setBoxRaw(v); setOwnText(v); setTopic(on ? topicOfWords(v) : flatIdea(v)); };
  // A TEMPLATE for the whole video (mv-set.ts — the owner, 2026-12-31: "Studio template for Easymode music video"):
  // "" = a new place every scene, as before. It changes only what the writer is told about the pictures.
  const [mvSet, setMvSet] = useState<string>(() => (roomOf(rooms, urlRoom)?.kind === "music" && urlWay === "studio" ? "studio" : "")); // (…or a place: mv-places.ts)
  /** "Describe a setting" was tapped just now: its box takes the cursor once (on every visit to the video part it opened the phone keyboard) */
  const ownTapped = useRef(false);
  /** the Music room's first screen is up (which type?) — until one is picked, or the address names one */
  const [mvAsk, setMvAsk] = useState(() => { const r = roomOf(rooms, urlRoom); return !!r && !wayOf(r) && !d.openSong; });
  useEffect(() => { if (roomOf(rooms, urlRoom)?.kind !== "music") { setMvAsk(true); return; } if (!d.openSong) setMvAsk(!urlWay); }, [urlRoom, urlWay]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setMvStyle((s) => (subgenreOf(filmGenre, s) ? s : "")); }, [filmGenre]);
  const mvLang = songLangFor(filmGenre, mvLangPick, d.outputLang);
  /** (the Music page) which cards the maker has set by hand, and what the words in the box had filled */
  const mvByHand = useRef<{ genre?: boolean; lang?: boolean; place?: boolean; sound?: boolean }>({});
  const mvFilled = useRef<{ lang?: string; place?: string; sound?: string }>({});
  const mvPace: Pace = paceFor(filmGenre, pacePick);
  // LENGTH — picked in SECONDS (the owner: "by seconds and not scenes — that way there could potentially
  // be many scenes to come out and it works better with pace"). How many scenes that is follows from the
  // pace: a slow video is made of ten-second scenes, a medium or fast one of five-second scenes.
  const [mvSeconds, setMvSeconds] = useState<number>(MV_DEFAULT_SECONDS);
  const mvSceneSec = sceneSecondsFor(mvPace);
  // LYRICS ON SCREEN for the music video. Off unless picked: the format is a performance video, not a
  // karaoke one (film-engine: captions:false) — the lyrics are an option the maker turns on.
  const [mvLyrics, setMvLyrics] = useState<CaptionStyle>("off");
  // BYO-song (Music Video): "write" = auto-generate the song, "upload" = merchant's own track.
  const [songSource, setSongSource] = useState<"write" | "upload">("write");
  const [filmSongUrl, setFilmSongUrl] = useState("");
  const hearRef = useRef<HTMLAudioElement | null>(null);
  const hearStop = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hearAt = useRef(-1);
  useEffect(() => () => { if (hearStop.current) clearTimeout(hearStop.current); hearRef.current?.pause(); }, []);
  const [songName, setSongName] = useState("");
  const [songBusy, setSongBusy] = useState(false);
  const songInputRef = useRef<HTMLInputElement | null>(null);
  const [songErr, setSongErr] = useState<"" | "file" | "net">("");
  const uploadSong = async (file?: File | null) => {
    if (!file) return;
    setSongErr("");
    // (too big or not a song: said on the page, before anything is sent — the limit was a secret until a grey pop-up named it)
    if (file.size > 25 * 1024 * 1024 || (!/^audio\//.test(file.type) && !/\.(mp3|wav|m4a|aac|ogg)$/i.test(file.name))) { setSongErr("file"); return; }
    setSongBusy(true);
    try {
      const fd = new FormData(); fd.set("song", file);
      const r = await fetch("/api/film-song-upload", { method: "POST", body: fd });
      const j = await r.json();
      if (j?.songUrl) { setFilmSongUrl(j.songUrl); setSongName(j.name || file.name); }
      else setSongErr(r.status === 400 ? "file" : "net");
    } catch { setSongErr("net"); }
    finally { setSongBusy(false); }
  };
  // (one line for every place a song is uploaded: a file we cannot use, or a connection that dropped)
  const songErrLine = songErr ? <p className="fs-err" role="alert">{t(songErr === "file" ? "We couldn't use that file. Upload an MP3, WAV or M4A under 25 MB." : "Couldn't upload that song — mind trying again?")}</p> : null;
  // Props (Music Video) — up to 6 "cool shit" items woven into the scenes.
  const [filmProps, setFilmProps] = useState<string[]>([]);
  const toggleProp = (k: string) => setFilmProps((p) => (p.includes(k) ? p.filter((x) => x !== k) : p.length < 6 ? [...p, k] : p));
  // Custom props the merchant made — AI-generated from a description, or their own uploaded photo.
  // Each carries its own image so it seeds the render directly (no "generate a tiger" guesswork).
  const [customProps, setCustomProps] = useState<Array<{ key: string; label: string; img: string }>>([]);
  const [propMakerOpen, setPropMakerOpen] = useState(false);
  const [propDesc, setPropDesc] = useState("");
  const [propPhotoBusy, setPropPhotoBusy] = useState(false);
  const propPhotoRef = useRef<HTMLInputElement | null>(null);
  const propPendingRef = useRef(false);
  const makingProp = propMakerFetcher.state !== "idle";
  const newPropKey = () => `custom-${(typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10))}`;
  const addCustomProp = (label: string, img: string) => {
    const key = newPropKey();
    setCustomProps((p) => [...p, { key, label: label.slice(0, 40) || "My prop", img }]);
    setFilmProps((p) => (p.length < 6 && !p.includes(key) ? [...p, key] : p)); // auto-select the new prop
  };
  // The photo for a prop key (catalog → generated /propimg, custom → the merchant's own image).
  const propThumb = (k: string) => { const cp = customProps.find((c) => c.key === k); return cp ? cp.img : `/propimg/${k}`; };
  const makeAiProp = () => {
    const desc = propDesc.trim();
    if (!desc || makingProp) return;
    propPendingRef.current = true;
    propMakerFetcher.submit({ intent: "makeProp", propDesc: desc }, { method: "post" });
  };
  const uploadPropPhoto = async (file?: File | null) => {
    if (!file) return;
    setPropPhotoBusy(true);
    try {
      const fd = new FormData(); fd.set("productPhoto", file);
      const r = await fetch("/api/buddy-upload", { method: "POST", body: fd });
      const j = await r.json();
      if (j?.frameUrl) addCustomProp((file.name || "My prop").replace(/\.[^.]+$/, ""), j.frameUrl);
      else alert(j?.error || "Couldn't add that photo.");
    } catch { alert("Couldn't add that photo."); }
    finally { setPropPhotoBusy(false); }
  };
  // When the AI prop photo comes back, add it to the picker (auto-selected) and reset the maker.
  useEffect(() => {
    if (propMakerFetcher.state !== "idle" || !propPendingRef.current) return;
    const img = propMakerFetcher.data?.img;
    if (img) { propPendingRef.current = false; addCustomProp(propDesc.trim(), img); setPropDesc(""); setPropMakerOpen(false); }
    else if (propMakerFetcher.data?.error) { propPendingRef.current = false; }
  }, [propMakerFetcher.state, propMakerFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // ARTIST maker — create a face from a description, or upload your own. Mirrors the presenter picker
  // (custom-generate + upload) so the artist chooser looks like the avatar selectors elsewhere.
  const [customArtists, setCustomArtists] = useState<Array<{ img: string; name: string }>>([]);
  const [artistMakerOpen, setArtistMakerOpen] = useState(false);
  const [artistDesc, setArtistDesc] = useState("");
  const [artistPhotoBusy, setArtistPhotoBusy] = useState(false);
  const artistPendingRef = useRef(false);
  const makingArtist = artistMakerFetcher.state !== "idle";
  const makeAiArtist = () => {
    const desc = artistDesc.trim();
    if (!desc || makingArtist) return;
    artistPendingRef.current = true;
    artistMakerFetcher.submit({ intent: "makeArtist", artistDesc: desc }, { method: "post" });
  };
  // (the cast picker's own hand — CastFaceRow: this page's icons, and the star's "Create")
  const castIcons = { auto: <Ico n="wand" size={20} />, create: <Ico n="wand" size={18} />, upload: <Ico n="camera" size={18} />, check: <Ico n="check" size={11} />, spin: <span className="mm-ptile-spin" /> };
  const artistCreate = { open: artistMakerOpen, onToggle: () => setArtistMakerOpen((v) => !v), desc: artistDesc, onDesc: setArtistDesc, onMake: makeAiArtist, busy: makingArtist,
    placeholder: t("e.g. a young woman with curly red hair; a bearded man in a leather jacket"), makeLabel: makingArtist ? <>… {t("Making")}</> : <><Ico n="wand" size={13} /> {t("Make it — free")}</> };
  /* THE HOUSE'S CAST PICKER MAKES SOMEBODY NEW TOO (2026-12-10, the owner: "the cast picker from music video that has the
   * create option also"): the same "Create" (described, made free) and "Upload" — and, as a story's own character is
   * kept, the face opens in the character dialog (CharacterForge, below) to be kept in their cast; once kept they are
   * in the house's roster, to pick. Its own fetcher and words: the music video's star is never touched. */
  const castMakerFetcher = useFetcher<{ img?: string; error?: string }>();
  const [castMakerOpen, setCastMakerOpen] = useState(false);
  const [makerDesc, setMakerDesc] = useState("");
  const [castPhotoBusy, setCastPhotoBusy] = useState(false);
  const castPendingRef = useRef(false);
  const makingCast = castMakerFetcher.state !== "idle";
  const makeCastFace = () => {
    const desc = makerDesc.trim();
    if (!desc || makingCast) return;
    castPendingRef.current = true;
    castMakerFetcher.submit({ intent: "makeArtist", artistDesc: desc }, { method: "post" });
  };
  const uploadCastPhoto = async (file?: File | null) => {
    if (!file) return;
    setCastPhotoBusy(true);
    try {
      const fd = new FormData(); fd.set("productPhoto", file);
      const r = await fetch("/api/buddy-upload", { method: "POST", body: fd });
      const j = await r.json();
      if (j?.frameUrl) setKeepRef.current?.({ img: j.frameUrl, name: (file.name || "").replace(/\.[^.]+$/, "").slice(0, 24) || t("New character"), look: "" });
      else alert(j?.error || "Couldn't add that photo.");
    } catch { alert("Couldn't add that photo."); }
    finally { setCastPhotoBusy(false); }
  };
  // (keep is declared further down — reached through a ref, so the order of the page's hooks is unchanged)
  const setKeepRef = useRef<((s: { img: string; name: string; look: string }) => void) | null>(null);
  useEffect(() => {
    if (castMakerFetcher.state !== "idle" || !castPendingRef.current) return;
    const img = castMakerFetcher.data?.img;
    if (img) { castPendingRef.current = false; const name = makerDesc.trim().slice(0, 24) || t("New character"); setKeepRef.current?.({ img, name, look: makerDesc.trim() }); setMakerDesc(""); setCastMakerOpen(false); }
    else if (castMakerFetcher.data?.error) { castPendingRef.current = false; }
  }, [castMakerFetcher.state, castMakerFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const castMaker = {
    create: { open: castMakerOpen, onToggle: () => setCastMakerOpen((v) => !v), desc: makerDesc, onDesc: setMakerDesc, onMake: makeCastFace, busy: makingCast, error: castMakerFetcher.data?.error || null,
      placeholder: t("e.g. a young woman with curly red hair; a bearded man in a leather jacket"), makeLabel: makingCast ? <>… {t("Making")}</> : <><Ico n="wand" size={13} /> {t("Make it — free")}</> },
    upload: { busy: castPhotoBusy, onFile: uploadCastPhoto },
  };
  const uploadArtistPhoto = async (file?: File | null) => {
    if (!file) return;
    setArtistPhotoBusy(true);
    try {
      const fd = new FormData(); fd.set("productPhoto", file);
      const r = await fetch("/api/buddy-upload", { method: "POST", body: fd });
      const j = await r.json();
      if (j?.frameUrl) { setCustomArtists((a) => [...a, { img: j.frameUrl, name: (file.name || "My avatar").replace(/\.[^.]+$/, "").slice(0, 24) }]); setArtistPick(j.frameUrl); }
      else alert(j?.error || "Couldn't add that photo.");
    } catch { alert("Couldn't add that photo."); }
    finally { setArtistPhotoBusy(false); }
  };
  // The CAST LIBRARY — additional named cast beyond the lead artist (co-stars, a love interest,
  // dancers). Faces come from the same pool (roster / your custom avatars); each gets a name, and on
  // the scenes below you pick which appear in each shot. The lead (artistPick) stays the star/singer.
  const [castExtra, setCastExtra] = useState<Array<{ img: string; name: string }>>([]);
  const addCastMemberMv = (img: string, name: string) => setCastExtra((c) => (c.some((m) => m.img === img) ? c.filter((m) => m.img !== img) : (c.length >= 2 ? c : [...c, { img, name: (name || "").trim() || `Cast ${c.length + 1}` }])));
  const renameCastMemberMv = (img: string, name: string) => setCastExtra((c) => c.map((m) => (m.img === img ? { ...m, name } : m)));
  useEffect(() => {
    if (artistMakerFetcher.state !== "idle" || !artistPendingRef.current) return;
    const img = artistMakerFetcher.data?.img;
    if (img) { artistPendingRef.current = false; const name = artistDesc.trim().slice(0, 24) || "Custom"; setCustomArtists((a) => [...a, { img, name }]); setArtistPick(img); setArtistDesc(""); setArtistMakerOpen(false); }
    else if (artistMakerFetcher.data?.error) { artistPendingRef.current = false; }
  }, [artistMakerFetcher.state, artistMakerFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  // Music Video card-builder: which summary step is expanded for editing (null = all collapsed).
  type CardKey = "artist" | "genre" | "song" | "props" | "length" | "pace";
  const [openCard, setOpenCard] = useState<CardKey | null>(null);
  // A numbered step flow: each step turns green once you've set it, so you move through 1→5 like a
  // guided checklist. Opening a step (and it already has a smart default) counts it as done.
  const [stepsDone, setStepsDone] = useState<Record<string, boolean>>({});
  const tapCard = (key: CardKey) => {
    setOpenCard((cur) => (cur === key ? null : key));
    setStepsDone((d) => (d[key] ? d : { ...d, [key]: true }));
  };
  const [topic, setTopic] = useState("");
  // (the music video's idea box grows with its text — CSS `field-sizing` where the browser has it; sized
  //  by hand where it does not, so the idea is never a wrapped line hidden under a one-row box)
  useEffect(() => {
    if (typeof document === "undefined" || (typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content"))) return;
    const el = document.getElementById("mm-topic-in") as HTMLTextAreaElement | null;
    if (el && el.tagName === "TEXTAREA") { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; }
  }, [topic, template]);
  // The merchant can PICK one of their avatars to BE the artist ("" = auto-cast one for the genre).
  const [artistPick, setArtistPick] = useState<string>("");
  const artistName = artistPick ? (d.roster.find((r) => r.img === artistPick)?.name || customArtists.find((c) => c.img === artistPick)?.name || "") : "";
  const castNames = castExtra.map((m) => (m.name || "").trim()).filter(Boolean);
  // WHAT THE CAST OF A MUSIC VIDEO WEARS (mv-looks.ts) — the other movies' switch, and the same remembered choice: an outfit picked for
  // somebody always wins; "Fit the story" dresses the rest in what the song's writer chose for them.
  const [outfitPick, setOutfitPick] = useState<"keep" | "story" | null>(null);
  const mvPeople = [...(artistPick ? [{ img: artistPick, name: artistName }] : []), ...castExtra.map((m) => ({ img: m.img, name: (m.name || "").trim() }))];
  const mvDress: "keep" | "story" = outfitPick ?? (mvPeople.some((p) => !stockPortrait(p.img) || !!outfits[p.img]) ? "keep" : "story");
  const mvWorn = (tr?: { looks?: unknown } | null) => wornOutfits({ mode: mvDress, looks: tr?.looks, people: mvPeople, picked: outfits });
  // Gender drives BOTH the sung VOICE (a female avatar must sing in a female voice — the tester's main
  // bug: "female character sing in male voice") and how the writer casts each person (no man in a
  // "girlfriend" role). Seeded from the roster's known gender; a toggle lets the owner set it for an
  // UPLOADED face whose gender we can't know.
  const genderOfImg = (img: string): "m" | "f" | null => { const g = (d.roster.find((r) => r.img === img) as { gender?: string } | undefined)?.gender; return g === "f" || g === "m" ? g : null; };
  const [artistGender, setArtistGender] = useState<"m" | "f">("m");
  useEffect(() => { const g = genderOfImg(artistPick); if (g) setArtistGender(g); }, [artistPick]); // eslint-disable-line react-hooks/exhaustive-deps
  const castGenders = castExtra.map((m) => ({ name: (m.name || "").trim(), gender: genderOfImg(m.img) })).filter((c): c is { name: string; gender: "m" | "f" } => !!c.name && !!c.gender);
  // Avatar-voice singing (opt-in beta): only when the picked artist is a CUSTOM avatar that has its own
  // MiniMax voice — then the song can be sung in THAT voice (the re-voice step). Library avatars keep the sung voice.
  const artistVoiceId = (d.roster.find((r) => r.img === artistPick) as { voiceId?: string | null } | undefined)?.voiceId || "";
  const [singVoice, setSingVoice] = useState(false);
  // A star on YOUR OWN voice sings in it by default (that's what the voice is for); a star on a stock
  // voice starts with the toggle off, as before. Either way it stays a switch the merchant can flip.
  useEffect(() => { if (restoring.current) return; setSingVoice(!!artistVoiceId && d.myVoices.some((v) => v.voiceId === artistVoiceId)); }, [artistVoiceId]); // eslint-disable-line react-hooks/exhaustive-deps
  // A FEATURED VERSE — a co-star SINGS part of the song, in their own voice (the owner: "another cast
  // member sings that part of the song in their voice like real music"). The maker turns it on for a
  // co-star; the writer gives them a verse and marks its scenes; the render re-voices that stretch of the
  // song as them and puts them on camera for it (mv-feature.ts). A co-star can be featured when they have
  // a voice of their own — every presenter does; a face that was only uploaded or drawn has none.
  const [featPick, setFeatPick] = useState<string[]>([]);
  /** does the person in this picture have a voice of their own to sing in? (which voice is the server's business) */
  const canSingImg = (img: string): boolean => !!(d.roster.find((r) => r.img === img) as { sing?: boolean } | undefined)?.sing;
  /** who CAN sing a verse: a co-star with a name and a voice of their own */
  const singable = castExtra.filter((m) => canSingImg(m.img) && !!(m.name || "").trim());
  const featured = singable.filter((m) => featPick.includes(m.img));
  const featKey = featured.map((m) => m.img).join(",");
  const featureJson = JSON.stringify(featured.map((m) => ({ name: m.name.trim() })));
  const toggleFeat = (img: string) => setFeatPick((p) => (p.includes(img) ? p.filter((x) => x !== img) : [...p, img]));
  const [scenes, setScenes] = useState(tmpl?.defaultScenes || 6);
  const [treatment, setTreatment] = useState<Treatment | null>(null);
  // WHO PLAYS THE WRITER'S ROLES (the client, the boss — cast at Start, treatment.figureStock): the role whose picker is open,
  // and the change — the script and its board carry it, so the film is made with the actor shown
  const [rolePick, setRolePick] = useState<string | null>(null);
  const setRole = (fid: string, id: string) => {
    type Roles = { faces?: Record<string, string>; figureStock?: Record<string, string> };
    const recast = <T,>(t: T): T => { const r = t as unknown as Roles; return { ...t, faces: { ...(r.faces || {}), [fid]: `/cast-elements/${id}/front.jpg` }, figureStock: { ...(r.figureStock || {}), [fid]: id } }; };
    setTreatment((cur) => (cur ? recast(cur) : cur));
    setSeeds((prev) => (prev ? { ...prev, treatment: recast(prev.treatment) } : prev));
    setRolePick(null);
  };
  // MUSIC VIDEO: the scene count is the picked seconds ÷ the pace's scene length. A song written for a
  // different number of scenes is a different song, so it is cleared with the count (the stills go with
  // `scenes`, in the effect further down).
  const mvWant = sceneCountFor(mvSeconds, mvSceneSec);
  useEffect(() => {
    if (!tmpl?.lipSyncSinger) return;
    const n = sceneCountFor(mvSeconds, mvSceneSec);
    setScenes(n);
    setTreatment((cur) => (cur && cur.scenes.length !== n ? null : cur));
  }, [mvSeconds, mvSceneSec, tmpl?.lipSyncSinger]); // eslint-disable-line react-hooks/exhaustive-deps
  // …and it STAYS that until a song exists. (Opening the format card reset the count to the format's
  // default — three — while the picker still said 30 seconds: "15s · 3 scenes", seen live 2026-11-21.
  // Whatever sets the count, with no song written it is the picked length's.)
  useEffect(() => {
    if (tmpl?.lipSyncSinger && !treatment && !seeds && scenes !== mvWant) setScenes(mvWant);
  }, [tmpl?.lipSyncSinger, treatment, seeds, scenes, mvWant]);
  // Product (skit): title + photo + (catalog) description.
  const [prodTitle, setProdTitle] = useState("");
  const [prodImage, setProdImage] = useState("");
  const [prodDesc, setProdDesc] = useState("");

  // ───── The STORY builder (Short Film · Moral Story · Horror Story · Kids Cartoon) ─────
  // The same tap-a-card flow as the Music Video (the owner: "we need the other film creators to have
  // the same setup as music video with all of the bells and whistle pickers").
  // (…and its FIRST card, "genre" — the Genre card, an anime's Style: the genre is picked in the builder, not on the home)
  type StoryCard = "genre" | "cast" | "told" | "length" | "shape" | "captions" | "voice" | "motion";
  // THE LADDER's first two rungs (story-motion.ts): do a told story's pictures move? They do unless its maker
  // says otherwise — and the choice is only offered where the server can make them move at all.
  const [pictures, setPictures] = useState<StoryPictures>("moving");
  // …and told over its stills, how they move (CameraPick; story-motion.ts → StillCamera): Gentle unless its maker picks
  // another. `camPick`: the storyboard picture whose own camera is being picked (one at a time), or null.
  const [stillCamera, setStillCamera] = useState<StillCamera>("gentle");
  const [camPick, setCamPick] = useState<number | null>(null);
  const [storyCard, setStoryCard] = useState<StoryCard | null>(null);
  const [storyDone, setStoryDone] = useState<Record<string, boolean>>({});
  const tapStory = (key: StoryCard) => { setStoryCard((cur) => (cur === key ? null : key)); setStoryDone((sd) => (sd[key] ? sd : { ...sd, [key]: true })); };
  // HOW IT'S TOLD: acted (the cast speak on camera) or narrated (a storyteller's voice over a picture
  // for every scene, the words on screen — quick, and the format story channels are built on).
  const [told, setTold] = useState<"acted" | "narrated">("acted");
  const canTell = !!tmpl?.dialogue && (d.narratable || []).includes(template);
  const narrated = canTell && told === "narrated";
  // WHO'S IN IT: picked from the cast BEFORE a word is written, so the story is written FOR them.
  const [storyPick, setStoryPick] = useState<string[]>([]);
  const maxPick = narrated ? 3 : 2; // three pictures is the most a scene can be drawn from; a spoken scene is two people
  // THE MONSTER (2026-11-25 — "Monster should be castable also"): in a Horror film the film's thing is cast in its
  // OWN row of the Cast step, under the stars — never as one of them (`maxPick` keeps the two places for the two who
  // talk; a monster picked there ate one). `storyMonster`: the roster id of the monster picked, or null — "We invent
  // it". Horror only, acted and told: no other format has a monster (a Thriller is written as "never the
  // supernatural", and a Kids Cartoon is never offered one). It rides with the stars (`pickedCast`, `filmCastJson`)
  // as the cast entry with `role: "threat"` — the writer writes ABOUT it, by its name (dialogue-cast.ts →
  // castForWriter, premise-rules.ts → chosenThreat), and a film made in one press is cast with it (pickedAsCast).
  const monsterOn = isStoryboard && template === "horror";
  const [storyMonster, setStoryMonster] = useState<string | null>(null);
  /** the member has chosen the house's anomaly themselves (one, or None): the default is never put back */
  const anomalyChosen = useRef(false);
  const pickedMonster = monsterOn && storyMonster ? d.roster.find((r) => r.id === storyMonster && r.kind === "monster") || null : null;
  // AN ANIME STORY DRAWS ITS OWN CAST (2026-11-26): nobody is picked for one — a picked presenter is a photo, and a
  // photo in a drawn scene is pasted in photoreal (S15c will draw the maker's cast in the style first). So its picks
  // are none, whatever was picked before, and no `filmCast` is sent for it; the Cast step says so in one line.
  const castDrawn = !!tmpl?.drawn;
  const pickedStars = castDrawn ? [] : storyPick.map((id) => d.roster.find((r) => r.id === id)).filter((r): r is (typeof d.roster)[number] => !!r);
  const pickedCast = pickedMonster ? [...pickedStars, pickedMonster] : pickedStars;
  /** WHO IS REALLY IN THE SCRIPT: the idea's own people and monster in place of the pair (and the creature) that only stood in the room */
  /** the one of the room's pair who is in it, when the idea is about somebody alone */
  const onlyCast = String((treatment as { onlyCast?: string } | null)?.onlyCast || "").toLowerCase();
  const filmStars = (treatment as { ownPeople?: boolean } | null)?.ownPeople ? [] : pickedStars.filter((r) => !onlyCast || r.name.toLowerCase() === onlyCast);
  const filmMonster = (treatment as { ownThing?: unknown } | null)?.ownThing ? null : pickedMonster;
  const ownFaces = (() => { const tr = treatment as unknown as { cast?: string[]; faces?: Record<string, string>; ownThing?: { name?: string } } | null; return tr?.faces ? leanFiguresOf(tr.cast, filmStars.map((x) => ({ name: x.name, id: "chosen" })), template, tr.ownThing?.name).filter((x) => tr.faces?.[x.id]).map((x) => ({ name: x.name, img: tr.faces![x.id] })) : []; })();
  const inFilm = [...filmStars.map((x) => ({ name: x.name, img: x.img })), ...(filmMonster ? [{ name: filmMonster.name, img: filmMonster.img }] : []), ...ownFaces];
  // THE OUTFIT SWITCH (2026-11-29 — the owner: "a SIMPLE toggle … either lock the outfit selected or randomize based on
  // scene to deliver best look. Needs to work in unison not against it self"). ONE choice for the whole film, read by the
  // engine in one place (acted-staging.ts → dressesCast): "keep" — they wear exactly what their picture wears; "story" —
  // we dress them once to fit the story. Until it is touched it follows the cast: anybody picked in a look that was MADE
  // for them (their own presenter, a saved outfit) keeps it; a cast of stock portraits is dressed for the story. A touch
  // is remembered on this device.
  useEffect(() => { try { const v = window.localStorage.getItem("mm-outfit-mode"); if (v === "keep" || v === "story") setOutfitPick(v); } catch { /* private window: it follows the cast */ } }, []);
  const chooseOutfit = (v: "keep" | "story") => { setOutfitPick(v); try { window.localStorage.setItem("mm-outfit-mode", v); } catch { /* not remembered, still chosen */ } };
  const outfitPeople = pickedStars.filter((r) => (r.kind || "person") === "person");
  const outfitMade = outfitPeople.some((r) => !/^\/avatars\/[a-z0-9-]+_0\.jpg(?:\?.*)?$/i.test(String(r.img || "")));
  const outfitNow: "keep" | "story" = outfitPick ?? "keep";
  const outfitOn = isStoryboard && !narrated && !tmpl?.lipSyncSinger && outfitPeople.length > 0;
  // THE PICKED STARS' GENDERS REACH THE STORY'S WRITER (2026-11-26 — a tester's Comedy Story: three men picked for an idea
  // with a Barnaby, a Pippin and a Duchess; the narration had the third "enter, teacup in hand … she mused" over a picture
  // of a man). A music video always told its writer (castGenders); a story never did. People only — a monster or a
  // cartoon is never "a man" or "a woman" to the writer.
  const storyGenders = pickedStars.filter((r) => (r.kind || "person") === "person" && !!(r.name || "").trim()).map((r) => ({ name: (r.name || "").trim(), gender: ((r as { gender?: string }).gender === "f" ? "f" : "m") as "m" | "f" }));
  // WHAT THE CREATURE IS KNOWN FOR (the owner 12-17 — set on its ID card in Presenters, not here): a member's own creature's
  // lines ride from its row; a stock creature's edits from this device; none → the writer uses the stock creature's three.
  const [knownEdits, setKnownEdits] = useState<Record<string, string[]>>({});
  useEffect(() => {
    if (!pickedMonster || knownEdits[pickedMonster.id]) return;
    try { const kept = JSON.parse(localStorage.getItem(`kf:${pickedMonster.id}`) || "null"); if (Array.isArray(kept)) setKnownEdits((m) => ({ ...m, [pickedMonster.id]: kept.map(String).slice(0, 3) })); } catch { /* none kept */ }
  }, [pickedMonster?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const knownOf = (id: string): string[] => d.customKnown?.[id] || knownEdits[id] || [];
  // (a script cast with the idea's own people: the pair that stood in the room is not in the film)
  const filmCastJson = JSON.stringify(pickedCast.filter((r) => !onlyCast || r === pickedMonster || r.name.toLowerCase() === onlyCast).filter((r) => (r === pickedMonster ? !(treatment as { ownThing?: unknown } | null)?.ownThing : !(treatment as { ownPeople?: boolean } | null)?.ownPeople)).map((r) => (r === pickedMonster
    ? { name: r.name, faceUrl: r.img, kind: r.kind, look: r.look, voiceId: null, role: "threat", ...(knownForClean(knownOf(r.id)).length ? { knownFor: knownForClean(knownOf(r.id)) } : {}) }
    : { name: r.name, faceUrl: r.img, kind: r.kind, look: r.look, voiceId: r.voiceId })));
  const toggleStoryPick = (id: string) => setStoryPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= maxPick ? p : [...p, id]));
  // (in Horror the stars are PEOPLE, and its monsters are offered in their own row)
  const starRoster = monsterOn ? rosterFor(template).filter((r) => r.kind !== "monster") : rosterFor(template);
  const monsterRoster = monsterOn ? rosterFor(template).filter((r) => r.kind === "monster") : [];
  // WHO A PLACE CAN BE GIVEN TO: the stars — and, in an acted, photographed film, the soap actors with a turn (soap-film-cast.ts).
  // `starRoster` stays people: it is who we recommend, deal and write for; a soap actor is in a film only when picked.
  const soapOffered = isStoryboard && !narrated && !castDrawn && !tmpl?.lipSyncSinger && !tmpl?.cartoon;
  const pickRoster = soapOffered ? [...starRoster, ...d.roster.filter(isSoapStar)] : starRoster;
  /** One tap picks a monster, a second tap un-picks it — one at most. */
  const pickMonster = (id: string) => setStoryMonster((cur) => (cur === id ? null : id));
  /** A film's cast as it comes BACK (a next episode, a story opened to edit), as roster ids in its order: in a Horror
   *  film the stars are its people, `max` of them, and its first monster is the film's thing again, in its own row.
   *  (Review, 2026-11-25: the film's thing is sent after the people, so it was the face sliced off at `max` — the
   *  next episode of a film with Mara, Jonah and a picked monster came back without its monster.) */
  const backPicks = (ids: string[], tmplKey: string, max: number): { stars: string[]; monster: string | null } => {
    if (tmplKey !== "horror") return { stars: ids.slice(0, max), monster: null };
    const isMon = (id: string) => d.roster.some((r) => r.id === id && r.kind === "monster");
    return { stars: ids.filter((id) => !isMon(id)).slice(0, max), monster: ids.find(isMon) || null };
  };
  // (another format — and a next episode, or a story opened to edit — starts the monster over with the stars:
  //  switchHero. Then a next episode, or a told story opened to edit, brings its cast back as picks: a monster
  //  among them is the film's thing again, in its own row — never a star nobody can see in the stars' row)
  useEffect(() => {
    if (!monsterOn) return;
    const isMonster = (id: string) => d.roster.some((r) => r.id === id && r.kind === "monster");
    const m = storyPick.find(isMonster);
    if (!m) return;
    setStoryPick((p) => p.filter((id) => !isMonster(id)));
    setStoryMonster(m);
  }, [monsterOn, storyPick.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  // THE THREAT THE WRITER WROTE, SEEN BEFORE IT IS PAID FOR. With "We invent it", an acted film's script brings
  // its own threat ("the woman in the lake"); "See it · free" draws it now, on the engine's own recipe for it (the
  // action's `previewFilmThreat` → acted-staging.ts → threatPortrait), and from then on it IS the film's thing:
  // posted with the film as its `role: "threat"` entry, so the engine never draws it again. Kept beside the cast,
  // never in it (it never speaks: no voice, not one of "1/2 cast", not a speaker to the server) and by its LINE —
  // the words it was drawn from: a rewrite that keeps the same line keeps its picture; one that keeps its name and
  // changes its look does not (review, 2026-11-25: "the woman in the lake" written again in a black veil would have
  // kept the white nightgown's picture, and been sent with the veil's words); a story started over loses it.
  // (the idea and the cast's people go in as the film is given them — scriptThing → threatFromWords)
  const storyThing = monsterOn && !narrated && !pickedMonster && treatment ? scriptThing(treatment, null, topic, cast.map((c) => c.name), d.namedFigure && { stars: pickedStars.map((r) => r.name) }) : null;
  const [threatFace, setThreatFace] = useState<{ name: string; entry: string; url: string } | null>(null);
  const [threatErr, setThreatErr] = useState("");
  useEffect(() => { if (!treatment) { setThreatFace(null); setThreatErr(""); } }, [treatment]);
  const threatFetcher = useFetcher<{ threatUrl?: string; error?: string }>();
  const threatDrawing = threatFetcher.state !== "idle";
  const threatAsked = useRef<{ entry: string; name: string } | null>(null);
  const threatNow = useRef("");
  threatNow.current = storyThing?.entry || "";
  const seeThreat = () => {
    if (!storyThing || threatDrawing) return;
    threatAsked.current = { entry: storyThing.entry, name: storyThing.name };
    setThreatErr("");
    threatFetcher.submit({ intent: "previewFilmThreat", template, threatEntry: storyThing.entry }, { method: "post" });
  };
  useEffect(() => {
    if (threatFetcher.state !== "idle" || !threatAsked.current) return;
    const asked = threatAsked.current;
    threatAsked.current = null;
    // (only for the very line it was drawn from: a story started over or rewritten while it drew has another one, or none)
    if (asked.entry !== threatNow.current) return;
    if (threatFetcher.data?.threatUrl) setThreatFace({ name: asked.name, entry: asked.entry, url: threatFetcher.data.threatUrl });
    else setThreatErr(asked.name); // (one calm line; the row stays as it was, and the film draws it when it is made)
  }, [threatFetcher.state, threatFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const thing = filmThing({ on: monsterOn, picked: pickedMonster && !(treatment as { ownThing?: unknown } | null)?.ownThing ? { name: pickedMonster.name, img: pickedMonster.img, look: pickedMonster.look } : null, script: storyThing, face: threatFace && storyThing && threatFace.entry === storyThing.entry ? threatFace : null });
  // …and as the acted film is sent, once its script is on the page (with none, the picks are its cast and the
  // monster keeps its role there — the action → pickedAsCast)
  const thingPost = treatment && !narrated ? thingCastEntry(thing) : null;
  // THE NARRATOR ("" = the format's own: a hollow voice for horror, a warm one for a moral…)
  const [narrPick, setNarrPick] = useState("");
  // (an operator's switch: the reference engine this told story is moved on — "today" = as every member's is)
  const [storyEngine, setStoryEngine] = useState<string>(d.storyEngineDefault || "today");
  // (the Horror room — the owner, 2026-12-15, "human like narrator… the discovery channel voice": the documentary reader by default)
  const narratorId = narrPick || (d.horrorHallV2 && (room?.key === "horror" || !!room?.house) ? "char:nar-documentary" : "") || (d.defaultNarrator as Record<string, string>)[template] || "English_Trustworth_Man";
  const narratorName = characterVoice(narratorId)?.label || d.voices.find((v) => v.id === narratorId)?.label || d.myVoices.find((v) => v.voiceId === narratorId)?.label || "";
  // CAPTIONS ("" = the usual for the way it is told: big words on a narrated story, none on an acted film)
  const [capPick, setCapPick] = useState<CaptionStyle | "">("");
  // WHERE IT HAPPENS, picked in the room: a backdrop's key of this genre, "" = the writer decides
  // (…of THIS genre only — film-genres.ts → placeFor, 2026-12-14: Horror's "Motel" was still held in the Thriller house,
  //  which has a motel of its own and no Where row to show or clear it)
  const [placePick, setPlacePick] = useState<PlacePick | null>(null);
  const [placeOwn, setPlaceOwn] = useState<string | null>(null);
  useEffect(() => { setPlaceOwn(null); }, [template]);
  const filmPlace = placeOwn !== null && placeOwn.trim() ? `own:${placeOwn.trim().slice(0, 240)}` : placeFor(placePick, template);
  const setFilmPlace = (key: string) => { setPlaceOwn(null); setPlacePick(key ? { tmpl: template, key } : null); };
  const captions: CaptionStyle = capPick || "off";
  // NEXT EPISODE (film-series.ts): the film this one continues — its series' title and this episode's
  // number, shown above the idea box; only `from` (the earlier film's id) is sent, the server reads the
  // rest from that film itself. null = an ordinary new film.
  const [series, setSeries] = useState<{ from: string; title: string; episode: number } | null>(null);
  // …and the cast as that film had it (face + voice, by name): when the script comes back, each character
  // who is still in it by name gets the same face and the same voice again
  const [seriesCast, setSeriesCast] = useState<NextEpisodeCard["setup"]["cast"]>([]);
  // …and the characters the last episode INVENTED, who come back with the faces they had (a told story — and, since
  //  S10b, an acted one: the faces it first showed them with, film-series.ts → carryRecord)
  const [seriesOwn, setSeriesOwn] = useState<NextEpisodeCard["setup"]["returning"]>([]);
  // …and the card the episode was opened from (THE EPISODE BANNER: who comes back, and the line it picks up from).
  // Held, not looked up again: the loader's cards move on as soon as a film is made, the episode being made does not.
  const episodeCard = useRef<NextEpisodeCard | null>(null);
  // …and THE SERIES' THING, already seen (S10b review, 2026-11-25): when an episode's script brings back the thing the
  // last one drew (sameThing — "the woman in the lake", or "the pale woman"), its row shows THAT picture and the film is
  // sent with it, as if "See it" had drawn it. Without this the row offered "See it · free" on a bare name, and a tap
  // drew a NEW woman that was then posted as the film's thing — the episode's monster no longer the series' monster.
  useEffect(() => {
    const ep = episodeCard.current;
    // (a picture already held for THIS line — "See it" pressed, or this — stays; one held for a line since rewritten does not)
    if (!series || !storyThing || threatFace?.entry === storyThing.entry || !ep || ep.from !== series.from || !ep.thing || !sameThing(ep.thing.name, storyThing.name)) return;
    setThreatFace({ name: storyThing.name, entry: storyThing.entry, url: ep.thing.img });
  }, [series?.from, storyThing?.entry, threatFace?.entry]); // eslint-disable-line react-hooks/exhaustive-deps
  const castFromSeries = (list: CastMember[]): CastMember[] => {
    if (!series || !seriesCast.length) return list;
    return rebalanceVoices(list.map((c) => {
      const was = seriesCast.find((m) => nameTok(m.name) === nameTok(c.name));
      if (!was) return c;
      const face = !c.faceUrl && was.faceUrl ? { faceUrl: was.faceUrl, ...(was.kind ? { kind: was.kind, look: was.look } : {}) } : {};
      const voice = was.voiceId ? { voiceId: was.voiceId, autoVoice: false } : {};
      return { ...c, ...face, ...voice };
    }));
  };
  // a different cast, or a different way of telling it, is a different story: script and pictures start over
  // (…and so is another monster: the script is written ABOUT the film's thing, by its name)
  useEffect(() => { setTreatment(null); setSeeds(null); setFrames([]); setCast([]); }, [told, storyPick.join(","), storyMonster]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!tmpl?.dialogue) return;
    // (a next episode is opened with its own length, cast and shape: those are set with it)
    if (restoring.current) return;
    setScenes(told === "narrated" && canTell ? d.narratedScenes.def : (tmpl?.minScenes || 1));
    setStoryPick((p) => p.slice(0, told === "narrated" ? 3 : 2));
    // a narrated story is made for a phone, an acted film for a wide screen — until the maker picks a shape
    if (!storyDone.shape) setFilmAspect(told === "narrated" && canTell ? "9:16" : "16:9");
  }, [told]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The characters the maker picked arrive in the script's cast (the Cast step's panel) already wearing their own face and voice. */
  const castFromPicked = (list: CastMember[]): CastMember[] => {
    if (!pickedCast.length) return list;
    return rebalanceVoices(list.map((c) => {
      const p = pickedCast.find((r) => nameTok(r.name) === nameTok(c.name));
      return p ? { ...c, faceUrl: p.img, kind: p.kind, look: p.look, ...(p.voiceId ? { voiceId: p.voiceId, autoVoice: false } : {}) } : c;
    }));
  };
  /* THE LENGTH A SCRIPT STANDS FOR, on the slider (12-19: Back from a 7-shot board set the slider to 0:41 — its shots at the old
   * engine's 5.8 s each — while the script was written to 0:23, and Start then wrote the next one to 41 s). A lean acted script
   * written to a length stands for that length; any other script for its count, as before. */
  const lenOfScript = (tr: { scenes?: unknown[]; targetSeconds?: number } | null | undefined): number => {
    const asked = Number(tr?.targetSeconds);
    if (tr && !narrated && !tmpl?.lipSyncSinger && asked > 0) return heldShotsFor(asked, tmpl?.minScenes);
    return tr?.scenes?.length || 0;
  };
  const setStoryLen = (n: number) => { setScenes(n); if (treatment && lenOfScript(treatment) !== n) { setTreatment(null); setFrames([]); setCast([]); } };
  // A TAP THAT WOULD THROW THE STORY AWAY ASKS FIRST. Another face, another way of telling it, another
  // length or "Rewrite" starts the script over — rightly: it is a different story — but it did so on ONE
  // tap, with a written (and often hand-edited) script, its casting and its drawn pictures on the page, and
  // not a word said (audit of the story formats, 2026-11-22). The first tap now only says what it will do;
  // the second does it — the app's own "tap again" way of asking. With nothing written yet it is one tap.
  const [wipeArm, setWipeArm] = useState("");
  const storyHasWork = !tmpl?.lipSyncSinger && (!!treatment || !!seeds);
  useEffect(() => { setWipeArm(""); }, [storyCard, template, storyHasWork]);
  const orArm = (key: string, wipes: boolean, go: () => void) => {
    if (!wipes || !storyHasWork || wipeArm === key) { setWipeArm(""); go(); } else setWipeArm(key);
  };
  const wipeNote = (prefix: string) => (wipeArm.startsWith(prefix)
    ? <p className="mm-note mm-shape-warn" role="status">{t("That starts your script over — tap it again to go ahead.")}</p>
    : null);
  // ONE PLACE TO CAST A FILM (2026-11-25). The owner, with photos of the page: "It looks like there is two
  // cast selection cards per story (Bottom one comes across as extra)", and after trying a Moral Film: "again
  // moral film also expands the second cast option at the bottom, but we can do this in the top". The Cast
  // step picked who stars BEFORE a script existed, and once one was written a whole second section — "Cast
  // your movie" — opened lower down for the script's characters: two places for one decision. The STEP is
  // now the only one. Before a script its panel is what it was (we cast it, or pick who stars); once an
  // acted film HAS a script (`scripted`) the same panel holds the script's characters — a face, a look and
  // a voice each — and the card above it says who they are and how many have a face.
  const scripted = !!treatment && isStoryboard && !narrated && cast.length > 0;
  // "Start over with different stars": the picker of before the script, behind one quiet line. A pick there
  // writes a different story (the effect above wipes the script), so it is not laid beside the characters
  // it would throw away — it is opened on purpose, its faces still ask twice (`orArm`), and it closes
  // again with the script it replaced.
  const [castOver, setCastOver] = useState(false);
  useEffect(() => { if (!scripted) setCastOver(false); }, [scripted]);
  // THE CARD ASKS ONCE. A script that has just arrived pulses the Cast card once and puts one quiet line on
  // it — "tap to give them faces (optional)" — until the step HAS been opened once since (`castSeen`).
  // Nothing opens by itself and nothing waits on it: Generate invents a face for anyone left without one,
  // as it always did.
  const [castSeen, setCastSeen] = useState(false);
  useEffect(() => { if (!scripted) setCastSeen(false); else if (storyCard === "cast") setCastSeen(true); }, [scripted, storyCard]);
  // …and the pulse is kept for when the card can be SEEN (`castLit`): on a phone the script is written from
  // the card BELOW the steps, with this one scrolled off the top — a pulse nobody is looking at is no pulse.
  const castCardRef = useRef<HTMLButtonElement | null>(null);
  const [castLit, setCastLit] = useState(false);
  useEffect(() => {
    if (!scripted || castSeen) { setCastLit(false); return; }
    const el = castCardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setCastLit(true); return; }
    const io = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) { setCastLit(true); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [scripted, castSeen]);
  // THE LANGUAGE A STORY IS TOLD IN (content-lang.ts) — written, spoken and captioned. It is the account's
  // content language (the Studio's "Writing in" is the same setting), picked here for the story formats and
  // sent with every write and with the render (the action → askedLang). A story already written in another
  // language starts over — its words ARE the story — asked first, like every other start-over. Not for a
  // sung format (its song's language is the music model's), nor for a finished story being edited (it keeps
  // its own).
  const langOn = isStoryboard && !tmpl?.lipSyncSinger && !tmpl?.sung && !editing;
  const langFetcher = useFetcher();
  const [storyLang, setStoryLang] = useState<string>(d.outputLang);
  const pickStoryLang = (code: string) => {
    if (code === storyLang) { setWipeArm(""); return; }
    orArm(`lang:${code}`, true, () => {
      setStoryLang(code);
      langFetcher.submit({ intent: "setLang", contentLang: code }, { method: "post", action: "/web" });
      setTreatment(null); setSeeds(null); setFrames([]); setCast([]);
    });
  };
  /** A REWRITE KEEPS ITS CASTING: whoever is still in the story BY NAME keeps the face and the voice the
   *  maker gave them (a rewrite used to hand back a blank cast, every portrait and voice to be picked again). */
  const keepCasting = (next: CastMember[], prev: CastMember[]): CastMember[] => {
    if (!prev.length) return next;
    return rebalanceVoices(next.map((c) => {
      const was = prev.find((p) => nameTok(p.name) === nameTok(c.name));
      if (!was) return c;
      const face = !c.faceUrl && was.faceUrl ? { faceUrl: was.faceUrl, kind: was.kind, look: was.look } : {};
      const voice = was.voiceId && was.autoVoice === false && c.autoVoice !== false ? { voiceId: was.voiceId, autoVoice: false } : {};
      return { ...c, ...face, ...voice };
    }));
  };
  // THE IDEA BOX DOES NOT THROW WORK AWAY. Typing in it wiped the drawn scenes on the first keystroke (and,
  // in a music video, the song with them): one stray letter cost a storyboard. What is made now stays until
  // the maker starts it over — a line under the box says so, and starting over uses the new idea.
  const [ideaChanged, setIdeaChanged] = useState(false);
  /* THE WRITER'S NUDGE (2026-11-25). The owner: "the "write your dialogue" button generates a random scene and
   * dialogue, atleast need a starter "nudge" couple sentences to hand to the writer". The box said "…or leave
   * blank and we'll surprise you", and a blank box got a film about nothing its maker had in mind. Now a story
   * format deals three of its genre's starters under the box (StarterNudges; "More ideas" deals three others),
   * and an EMPTY box never reaches the writer: "Write" and Generate put the cursor in the box instead, say so,
   * and stir the starters once (`nudgeUrge`).
   * EXCEPT A NEXT EPISODE: there an empty box is the normal case — the last episode's ending and its recap ARE
   * the idea (the owner: "need the ability to pick up where left off to continue") — so the writer is called.
   * (And a finished story opened to be edited has its own words; a sung format has no starters.) */
  const nudgeable = isStoryboard && !tmpl?.lipSyncSinger && !series && !editing && dealStarters(template, 0, 1).length > 0;
  const [nudgeSeed, setNudgeSeed] = useState(0);
  const [nudgeUrge, setNudgeUrge] = useState(false);
  // (a different hand of starters each visit — dealt in the browser, so the page the server drew is the same)
  useEffect(() => { setNudgeSeed(Math.floor(Math.random() * 1e6)); }, []);
  useEffect(() => { setNudgeUrge(false); }, [template, series?.from]);
  /** No idea in the box, and this format wants one: the box asks instead of the writer being called. */
  const noIdeaYet = () => {
    if (!nudgeable || topic.trim()) return false;
    // (urged again while it already was: the stir is played again)
    if (nudgeUrge) { setNudgeUrge(false); window.requestAnimationFrame(() => setNudgeUrge(true)); } else setNudgeUrge(true);
    const box = document.getElementById("fs-topic-in");
    if (box) {
      const reduce = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      box.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      box.focus({ preventScroll: true });
    }
    return true;
  };
  // the idea the writer was last sent, and the box as the server's starter filled it (THE NUDGE COMES BACK)
  const sentTopic = useRef("");
  const nudgeFilled = useRef<string | null>(null);

  // When a fresh treatment arrives, adopt it (and lock the scene count to it) + cast.
  useEffect(() => {
    const tr2 = treatmentFetcher.data?.treatment;
    if (tr2 && tr2.scenes?.length) { setTreatment(tr2); setScenes(lenOfScript(tr2)); setFrames([]); setCast((prev) => keepCasting(castFromSeries(castFromPicked(deriveCast(tr2))), prev)); setIdeaChanged(false); }
    // (…and once a script is there, steps 5 and 6 — Captions, and the Narrator or Engine — stand ticked beside the other four:
    //  each already holds its default, and a grey "5" and "6" read as "not done yet". Still a tap from being changed. UI audit
    //  2026-12-02, the owner's "Fix all".)
    if (tr2 && tr2.scenes?.length && isStoryboard) setStoryDone((sd) => (sd.captions && sd.voice ? sd : { ...sd, captions: true, voice: true }));
  }, [treatmentFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  // THE NUDGE COMES BACK (nudgeFill): the server wrote from a starter it dealt — the box now holds it, said in
  // the member's language, to be read and changed. Only while the box is what was sent (typed since: theirs).
  useEffect(() => {
    const tr2 = treatmentFetcher.data?.treatment;
    if (!tr2?.nudge || !tr2.scenes?.length || topic !== sentTopic.current) return;
    const fill = nudgeFill(t(tr2.nudge), tr2.nudge, sentTopic.current);
    nudgeFilled.current = fill;
    setTopic(fill);
  }, [treatmentFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Store each actor's portrait as it's cast; clear the busy flag.
  useEffect(() => {
    if (portraitFetcher.state !== "idle") return;
    const data = portraitFetcher.data;
    if (data && data.portraitUrl && typeof data.castIndex === "number") {
      const idx = data.castIndex, url = data.portraitUrl;
      setCast((prev) => prev.map((c, j) => (j === idx ? { ...c, faceUrl: url, kind: undefined, look: undefined } : c)));
    }
    setCastingIndex(null);
  }, [portraitFetcher.state, portraitFetcher.data]);

  // Store each storyboard frame as it arrives; clear the busy flag.
  useEffect(() => {
    if (previewFrameFetcher.state !== "idle") return;
    const data = previewFrameFetcher.data;
    if (data && data.frameUrl && typeof data.sceneIndex === "number") {
      const idx = data.sceneIndex, url = data.frameUrl;
      setFrames((prev) => { const next = prev.slice(); next[idx] = url; return next; });
    }
    setFramingIndex(null);
  }, [previewFrameFetcher.state, previewFrameFetcher.data]);

  const writing = treatmentFetcher.state !== "idle";
  const generating = nav.state !== "idle" && nav.formData?.get("intent") === "film";
  // ONE PRESS, ONE CHARGE (2026-12-09, the price on): the key Generate sends with the film (the action's filmNonce) — made
  // once the page is up (not on the server: the two would differ), and a NEW one after each film is queued, so the same
  // film sent twice by a double tap or a browser's "resend" is charged once, and the next film is a film of its own.
  const [filmNonce, setFilmNonce] = useState("");
  useEffect(() => { setFilmNonce(Math.random().toString(36).slice(2, 12) + Date.now().toString(36)); }, [actionData?.ok && actionData?.queued === "film" ? actionData : null]); // eslint-disable-line react-hooks/exhaustive-deps
  // How many scenes the music video has RIGHT NOW: the storyboard's own count once it exists (the maker
  // can add and remove scenes there), else the song's, else what the picked length works out to.
  const mvSceneCount = seeds?.treatment.scenes.length || treatment?.scenes.length || scenes;
  // Everyone who SINGS a verse in the video as it stands — the co-stars asked for one, and any the maker
  // gave a scene to in the storyboard. Their voices ride with the render.
  const scenesNow: Scene[] = seeds?.treatment.scenes || treatment?.scenes || [];
  const singingNow = singable.filter((m) => featPick.includes(m.img) || scenesNow.some((s) => singerOf(s, [m.name]) === 0));
  const featureAllJson = JSON.stringify(singingNow.map((m) => ({ name: m.name.trim() })));
  /** a video this short has no room to share (the artist needs a turn too) */
  const tooShortToFeature = mvSceneCount * mvSceneSec < FEATURE_MIN_SECONDS;
  /* THE PRICE (2026-12-09 — the owner: "Do it"). What Generate says is what the action takes: film-length.ts → filmQuote,
   * with the very inputs the action reads from this form — the count it makes (the script's own, `mvSceneCount`: the
   * storyboard's, else the written script's, else the slider's — the approvedTreatment the form sends), the telling, the
   * rung (told over stills when picked, or when this server's pictures cannot move), the narrator's pace; a sung film by
   * the seconds it runs (its scenes × each scene's seconds: a Music Video's pace, any other sung film's ten) at the acted
   * rate. FILM_PRICED=off (d.filmPriced false): free, as before — plan-config.ts's estimate, 0. */
  // (a written lean script: priced by the seconds it really runs — the same leanRunSeconds the action prices with)
  const priceScript = (seeds?.treatment || treatment) as unknown as { scenes?: Array<{ caption?: string; beat?: string; secs?: unknown }>; targetSeconds?: number } | undefined;

  // (the engine an acted film's job will carry — the action's own fields: film-engine-costs.ts → priceEngineOfJob)
  // (…and Kling 3's when the lean path will not make it — lean-fallback.ts, with the very cast the hidden "cast" field posts)
  const postedCast = isStoryboard && !narrated && (cast.some((c) => c.faceUrl || c.voiceId) || !!thingPost) ? [...cast.map((c) => ({ name: c.name, faceUrl: c.faceUrl, voiceId: c.voiceId, ...(c.faceUrl && c.kind && c.kind !== "person" ? { kind: c.kind } : {}) })), ...(thingPost ? [thingPost] : [])] : null;
  const actedEngineOn = (key: FilmEngineKey) => priceEngineOfFilm({ narrated: false, ...(d.engineChoice ? engineJobFields(key) : { dialogueEngine }), photoreal: !tmpl?.drawn && !tmpl?.cartoon && !tmpl?.sing, cast: postedCast, lockVoices: !!postedCast && lockVoices && cast.some((c) => c.voiceId), leanMode: d.leanMode, admin: d.leanAdmin, leanCustom: d.leanCustom, ownFigures: d.ownFigures, script: priceScript?.scenes || null });
  const actedEngine = actedEngineOn(filmEngine);
  // (the run as the engine that films it times it — the whole-shot engine for a Kling 4 film, today's timing for any other: the
  //  review, 12-19, saw a Kling 3 film's price move with the new engine's 3-second floor)
  const runEnvNow = madeLean(String(actedEngine)) ? d.leanPriceEnv : { ...d.leanPriceEnv, LEAN_WHOLE_SHOT: "off" };
  const scriptRunNow = !narrated && priceScript?.scenes?.length && Number(priceScript.targetSeconds) > 0 ? leanRunSeconds(priceScript.scenes, Number(priceScript.targetSeconds), tmpl?.key, runEnvNow) : 0;
  // (…and a told story's: the reference engine an operator picked for it, when one is — the action's own rule)
  // (…and every other story's: the engine a told story moves on when nobody picks — Kling 4 — as the loader named it)
  const toldPicked = storyEngine !== "today" && (d.storyEngines.some((e) => e.id === storyEngine) || d.storyEngineChips.some((e) => e.id === storyEngine) || storyEngine === d.storyEngineDefault) ? storyEngine : undefined;
  // (…and with no engine picked, THE LOADER'S DEFAULT — storyEngineFor's, the one the action makes and charges by — never the
  //  engine-less quote (Seedance 1 Pro Fast): live 2026-12-14, Start said "≈ 105 tokens" and the story then cost 335 on Kling 4.
  //  Only an operator's own "As today" — offered by the operators' list alone — leaves it to the old engine.)
  const toldEngine = toldPicked ?? (storyEngine === "today" && d.storyEngines.length ? undefined : d.storyEngineDefault || undefined);
  // (EVERY TOLD FIGURE ON THIS PAGE IS THAT ENGINE'S — Generate's, the slider's stops, the Still / Moving tiles, the rooms':
  //  below this line a told quote is asked for on the story's own engine whatever else it names; an acted one passes as it is)
  const filmQuote = (o: Parameters<typeof filmQuoteAsIs>[0]): ReturnType<typeof filmQuoteAsIs> => filmQuoteAsIs(o.way === "narrated" ? { ...o, engine: toldEngine } : o);
  const quoteNow = filmQuote({
    engine: narrated ? toldEngine : actedEngine,
    way: narrated ? "narrated" : "acted",
    still: narrated && (!d.storyMotion || pictures === "still"),
    scenes: mvSceneCount,
    per: narrated ? NARRATOR_PACE[narratorId] : undefined,
    // (the Kids Music Video — sung, not lip-synced — is at the acted rate too: errs toward profit until its cost is re-measured)
    ...(tmpl?.lipSyncSinger || tmpl?.sung ? { mvSeconds: mvSceneCount * (tmpl?.lipSyncSinger ? mvSceneSec : 10) } : {}),
    ...(tmpl?.lipSyncSinger && d.engineChoice ? { mvEngine: filmEngine } : {}),
    ...(scriptRunNow ? { runSeconds: scriptRunNow } : {}),
  });
  const cost = d.filmPriced ? quoteNow.tokens : estimateFilmTokens(tmpl?.lipSyncSinger ? mvBillScenes(mvSceneCount, mvSceneSec) : scenes);
  // …said under Generate, how it is reached: "35 seconds of film at 10 tokens a second: 350 Tokens" — the rate is the film's own engine's (with "you have N" beside it)
  const costRuns = lengthSaid(quoteNow.seconds);
  const costLine = t("{time} of film at {rate} tokens a second: {cost} Tokens", {
    time: costRuns.clock !== null ? costRuns.clock : t("{n} seconds", { n: costRuns.seconds }),
    rate: String(quoteNow.rate), cost: cost.toLocaleString("en-US"),
  });
  /** What a told or acted film of n shots (scenes) comes to — filmQuote again, for the slider's stops and the rooms' figures
   *  (a telling's own: acted, or told at its rung and narrator's pace). FILM_PRICED=off: plan-config.ts's 0 — the rooms
   *  then show the estimate beside "free while we finish films", as before (film-rooms.ts → tellingRate). */
  const chargeFor = (o: { acted: boolean; still?: boolean; per?: number }) => (n: number, secs?: number): number =>
    d.filmPriced ? filmQuote({ way: o.acted ? "acted" : "narrated", still: !o.acted && !!o.still, scenes: n, per: o.acted ? undefined : o.per, engine: actedEngine, ...(o.acted && Number(secs) > 0 && d.leanOneTake && madeLean(String(actedEngine)) ? { runSeconds: Number(secs) } : {}) }).tokens : estimateFilmTokens(n);
  const affordable = d.tokens >= cost;
  const productReady = !tmpl?.needsProduct || !!prodImage.trim();
  const canGo = d.hasPlan && d.canFilm && affordable && productReady && !generating;
  // THE BUTTON SAYS IT WORKED. "Render these scenes" used to go straight back to itself, live, the moment
  // the render was queued — the only sign was a line under it, and a second tap queued the same video
  // again. It now stays "Rendering…" for the storyboard that was SENT, and comes back the moment anything
  // in it changes (a re-roll, a new line, another shape): that is a different video.
  const renderSig = seeds ? JSON.stringify([seeds.imgs, seeds.treatment, mvAspect, mvLyrics, mvPace]) : "";
  const sigAtSubmit = useRef("");
  // THE LAST STEP IS A SLIDE (the owner, 2026-12-30: "a confirmation popup with a slider that customer has to slide over to confirm,
  // then it makes everything. The slider can send the total bill and charge the tokens"): Generate opens the bill; only the slide sends it.
  const [slideFor, setSlideFor] = useState<HTMLFormElement | null>(null);
  const slid = useRef(false);
  const askSlide = (e: React.FormEvent<HTMLFormElement>): boolean => { if (slid.current) { slid.current = false; return false; } e.preventDefault(); setSlideFor(e.currentTarget); return true; };
  const [sentSig, setSentSig] = useState("");
  useEffect(() => { if (actionData?.ok && sigAtSubmit.current) setSentSig(sigAtSubmit.current); }, [actionData]);
  // (…and the send is remembered in this browser: "Make another video" landed under a banner offering the one just sent, with a live make button)
  useEffect(() => { if (actionData?.ok && tmpl?.lipSyncSinger) { try { window.localStorage.setItem("mm-mv-sent", String(Date.now())); } catch { /* private mode */ } } }, [actionData]); // eslint-disable-line react-hooks/exhaustive-deps
  // (THE ROLLING CLOCK STARTS WHEN THIS SEND CAME BACK — 12-20: RenderRoom kept its start per title, so a second film with the
  //  same title in the tab opened at 77:48, "Last cut. Almost ready". One stamp per answer, kept while that answer is shown.)
  const sentAt = useRef<{ of: unknown; at: number }>({ of: null, at: 0 });
  if (actionData && sentAt.current.of !== actionData) sentAt.current = { of: actionData, at: Date.now() };
  const alreadySent = !!renderSig && sentSig === renderSig;

  // A MUSIC VIDEO IN THE MAKING IS KEPT (mv-draft.ts). The song, the pictures, who is in each and what
  // they wear lived only in the open page: a refresh lost them, and so did every update we shipped (the
  // next tap landed on "EasyMode just updated", and its reload came back to an empty Movie Maker).
  //  · written to this browser whenever a storyboard changes — never erased here: a kept video is
  //    replaced only by the next storyboard, or by its own age;
  //  · found on arrival and OFFERED (one card) — never put back unasked;
  //  · "Not now" only puts the card away.
  const [draft, setDraft] = useState<MvDraft | null>(null);
  /** the song they said yes to, kept with its video (filled in below, where the song is) */
  const draftSong = useRef<MvDraft["song"]>(undefined);
  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    let kept: MvDraft | null = null;
    try { kept = readDraft(localStorage.getItem(MV_DRAFT_KEY), Date.now()); } catch { kept = null; }
    // (one that was sent is not "still here": a storyboard changed after the send is written later than it, and is)
    try { if (kept && kept.at <= Number(localStorage.getItem("mm-mv-sent") || 0)) kept = null; } catch { /* private mode */ }
    if (kept && d.templates.some((x) => x.key === kept!.template && x.lipSyncSinger)) setDraft(kept);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (typeof localStorage === "undefined" || !tmpl?.lipSyncSinger || !seeds) return;
    const text = packDraft({ engine: filmEngine, template, topic, genre: filmGenre, pace: pacePick, seconds: mvSeconds, scenes, aspect: mvAspect, lyrics: mvLyrics, artist: artistPick, artistGender, singVoice, customArtists, cast: castExtra, feat: featPick, props: filmProps, customProps, songSource, songUrl: filmSongUrl, seeds, castForScene, sceneOutfits, room: { style: mvStyle, lang: mvLangPick, sound: mvSound, set: mvSet, own: ownOn ? ownText : "" }, song: draftSong.current }, Date.now());
    if (!text) return;
    try { localStorage.setItem(MV_DRAFT_KEY, text); } catch { /* quota / private mode */ }
  }, [filmEngine, template, topic, filmGenre, pacePick, mvSeconds, scenes, mvAspect, mvLyrics, artistPick, artistGender, singVoice, customArtists, castExtra, featPick, filmProps, customProps, songSource, filmSongUrl, seeds, castForScene, sceneOutfits]); // eslint-disable-line react-hooks/exhaustive-deps
  const resumeDraft = () => {
    const k = draft;
    if (!k) return;
    restoring.current = true;
    window.setTimeout(() => { restoring.current = false; }, 600);
    setTemplate(k.template); setHeroId(FILM_HEROES.find((h) => h.tmpl === k.template)?.id || k.template); setEntered(true); setAnim(""); setZoomKey(null);
    setFromRoom(room ? room.key : null); // (picked up inside a room it is that room's page: its header, and its own ways back)
    setTopic(k.topic); if (k.genre) setFilmGenre(k.genre); setPacePick(isPace(k.pace) ? k.pace : ""); if (k.seconds) setMvSeconds(k.seconds); setScenes(k.scenes);
    setMvAspect(k.aspect); setMvLyrics(k.lyrics === "bold" || k.lyrics === "subtitles" ? k.lyrics : "off");
    setCustomArtists((cur) => [...cur, ...k.customArtists.filter((c) => !cur.some((x) => x.img === c.img))]);
    setArtistPick(k.artist); wroteStar.current = k.artist || ""; setArtistGender(k.artistGender); setSingVoice(k.singVoice);
    setCastExtra(k.cast); setFeatPick(k.feat); setFilmProps(k.props); setCustomProps(k.customProps); setSongSource(k.songSource); setFilmSongUrl(k.songUrl);
    setTreatment(k.seeds.treatment as unknown as Treatment);
    setSeeds(k.seeds as unknown as NonNullable<typeof seeds>);
    setCastForScene(k.castForScene); setSceneOutfits(k.sceneOutfits);
    // (…and THE SONG they fell for: without it the video sang a new one — found on the live site, 2027-01-01)
    if (filmEngineOf(k.engine)) pickEngine(filmEngineOf(k.engine) as FilmEngineKey); // (filmed on the engine they picked, not the page's own)
    if (k.room) { setMvStyle(k.room.style); setMvLangPick(k.room.lang); setMvSound(k.room.sound); setMvSet(mvWhereOf(k.room.set)); setOwnOn(!!k.room.own); setOwnText(k.room.own); }
    if (k.song) { songJob.adopt(k.song.made); setSongOf({ captions: k.song.captions, ask: k.song.ask }); setSongYes(k.song.made.id); }
    setDraft(null);
  };

  const bump = (delta: number) => {
    const n = Math.max(tmpl.minScenes, Math.min(tmpl.maxScenes, scenes + delta));
    setScenes(n);
    if (treatment && treatment.scenes.length !== n) { setTreatment(null); setFrames([]); setCast([]); }
  };
  // A HERO is a format AS IT IS TOLD (film-heroes.ts): the way a story is told — acted, or narrated — is
  // part of what was picked on the grid, not a switch in here (the owner, 2026-11-22: "we don't use a
  // toggle but create a new hero"). Opening one sets the engine's template AND how it is told; the length
  // and the shape that go with that way of telling are set here too, since the effect that follows `told`
  // does not run when two heroes in a row are told the same way.
  /** NARRATED's own format this story is made in, and its looked-up facts (narrated-formats.ts); null: an ordinary story */
  const [tell, setTell] = useState<Tell | null>(null);
  const switchHero = (id: string) => {
    const h = heroById(id);
    if (!h) return;
    const nt = d.templates.find((x) => x.key === h.tmpl);
    const openNarrated = !!nt?.dialogue && h.told === "narrated" && (d.narratable || []).includes(h.tmpl);
    setTell(null);
    setHeroId(h.id);
    setTemplate(h.tmpl); setScenes(nt?.lipSyncSinger ? mvWant : openNarrated ? d.narratedScenes.def : (nt?.minScenes || 1)); setTreatment(null); setFrames([]); setCast([]);
    setTold(openNarrated ? "narrated" : "acted"); setStoryPick([]); setStoryMonster(null); setNarrPick(""); setCapPick(""); setStoryCard(null); setStoryDone({}); setPictures("moving");
    setStillCamera("gentle"); setCamPick(null);
    if (nt?.dialogue) setFilmAspect(openNarrated ? "9:16" : "16:9");
    // another format is an ordinary new film (a next episode sets its series again right after this)
    setSeries(null); setSeriesCast([]); setSeriesOwn([]);
  };
  /* THE GENRE IS A SETUP STEP (2026-11-26). The owner, of the home's genre posters: "Does genre even matter ?" — "Genre may
   * be able to be just added at the setup step before seed generation". It matters — it picks the template: the writer's
   * brief, the look and the light, the places, the starters, the director's notes, the narrator — but it is not a PATH. A
   * tile on the home opens its builder at once, and the genre (an anime's style) is the builder's FIRST card, its panel the
   * genres of the way it was opened in (film-heroes.ts → genreWayOf). Not for a Kids Cartoon or a sung format — one format
   * each — and not for a next episode or a story opened to edit: their genre is the series' own, the story's own. */
  const genreWay = lyricOn ? null : genreWayOf(hero);
  const genreSh = genreWay ? shelves.find((sh) => sh.key === genreWay) : undefined;
  const genreOn = isStoryboard && !series && !editing && !!genreSh && genreSh.heroes.length > 1 && genreSh.heroes.some((h) => h.id === heroId);
  // (the steps count on after it — Genre 1, Cast 2 … Narrator or Engine 6; without it Cast 1 … 5, as they were)
  const stepAt = genreOn ? 1 : 0;
  const genreCardRef = useRef<HTMLButtonElement | null>(null);
  /** ANOTHER GENRE — not another format (switchHero starts everything over). The template is the new genre's; what the
   *  member SET stays: the idea, the stars, the length (held to the new genre's range — an acted film still at its old
   *  genre's opening length takes the new one's), the shape, the captions, the narrator, the still camera, the engine, how
   *  it is told and on which rung. What the old genre WROTE goes: the script, its pictures, its cast — and a Horror film's
   *  monster where the new genre has none. */
  const switchGenre = (id: string) => {
    const h = heroById(id);
    const nt = h ? d.templates.find((x) => x.key === h.tmpl) : undefined;
    if (!h || !nt || !tmpl) return;
    setHeroId(h.id);
    setTemplate(h.tmpl);
    setScenes(narrated
      ? Math.max(d.narratedScenes.min, Math.min(d.narratedScenes.max, scenes))
      : Math.max(nt.minScenes, Math.min(nt.maxScenes, scenes === tmpl.defaultScenes ? nt.defaultScenes : scenes)));
    setTreatment(null); setSeeds(null); setFrames([]); setCast([]);
    if (h.tmpl !== "horror") setStoryMonster(null);
    setStoryCard(null);
    setStoryDone((sd) => ({ ...sd, genre: true }));
    // (the tile that was tapped goes with its panel: the card it was opened from takes the focus)
    window.requestAnimationFrame(() => genreCardRef.current?.focus({ preventScroll: true }));
  };
  /** A genre's tile. With a script or a storyboard on the page it ASKS FIRST, the page's own "tap again" (orArm — as a new
   *  length does): the first tap says what it would do, the second does it. The genre already picked closes the panel. */
  const pickGenre = (id: string) => {
    // (never while a script or its pictures are being made: the old genre's would land under the new one)
    if (writing || seedBusy) return;
    if (id === heroId) { setWipeArm(""); setStoryCard(null); return; }
    orArm(`genre:${id}`, true, () => switchGenre(id));
  };
  // NEXT EPISODE — one tap on a card of the "Next episode" row (film-series.ts): open that film's format
  // with everything set as it was for that film — the same cast (same people, same order), length, shape,
  // captions, and narrator or camera and voices — an empty idea box, and the series it continues.
  const startEpisode = (c: NextEpisodeCard) => {
    const h = heroById(c.heroId);
    if (!h || !heroes.some((x) => x.id === h.id)) return;
    const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAnim("in");
    window.setTimeout(() => {
      // (the hero's own defaults — its length and shape — must not land on top of the episode's)
      restoring.current = true;
      window.setTimeout(() => { restoring.current = false; }, 600);
      switchHero(h.id);
      const nt = d.templates.find((x) => x.key === h.tmpl);
      const isNarr = h.told === "narrated";
      const s = c.setup;
      const done: Record<string, boolean> = {};
      // the same roster members, in the same order (a face no longer in the roster is left out)
      const ids = s.cast.map((m) => (m.faceUrl ? d.roster.find((r) => r.img === m.faceUrl)?.id : undefined)).filter((x): x is string => !!x);
      // (…and a Horror film's monster in its own row — backPicks)
      const back = backPicks(ids.filter((x, k) => ids.indexOf(x) === k), h.tmpl, isNarr ? 3 : 2);
      if (back.stars.length) { setStoryPick(back.stars); done.cast = true; }
      if (back.monster) { setStoryMonster(back.monster); done.cast = true; }
      setSeriesCast(s.cast);
      // (an ACTED episode's own people come back too — the faces the last one invented, which no roster pick holds: the
      //  Cast card says "Back: …" before a word is written, and the script's cast gets them by name — S10b)
      setSeriesOwn(isNarr ? (s.returning || []) : s.cast.filter((m) => !!m.faceUrl && !d.roster.some((r) => r.img === m.faceUrl)).map((m) => ({ name: m.name, img: m.faceUrl as string })));
      episodeCard.current = c;
      if (s.scenes) {
        setScenes(isNarr ? Math.max(d.narratedScenes.min, Math.min(d.narratedScenes.max, s.scenes)) : Math.max(nt?.minScenes || 1, Math.min(nt?.maxScenes || s.scenes, s.scenes)));
        done.length = true;
      }
      if (s.aspect) { setFilmAspect(s.aspect); done.shape = true; }
      const cap = CAPTION_STYLES.find((k) => k.key === s.captions);
      if (cap) { setCapPick(cap.key); done.captions = true; }
      if (isNarr && s.narrator && (CHARACTER_VOICES.some((v) => v.id === s.narrator) || d.voices.some((v) => v.id === s.narrator) || d.myVoices.some((v) => v.voiceId === s.narrator))) { setNarrPick(s.narrator); done.voice = true; }
      if (!isNarr && s.engine && (s.engine !== "veo" || d.unverifiedEngines)) { setDialogueEngine(s.engine); done.voice = true; }
      if (!isNarr) setLockVoices(s.lockVoices);
      // (a story made over STILL pictures goes on over still pictures — the cheap tier its maker picked; it used to
      //  open on Moving, and the next episode was told over paid motion — review of S13)
      if (isNarr && s.still) setPictures("still");
      // (…and it moves as the last one did — its CAMERA, 2026-11-26)
      if (isNarr && s.camera) setStillCamera(s.camera);
      setStoryDone(done);
      setTopic(""); setIdeaChanged(false);
      setSeries({ from: c.from, title: c.title, episode: c.episode });
      setEntered(true); setAnim(""); setZoomKey(null);
    }, reduce ? 0 : 400);
  };
  /** ✕ on the episode line: drop the link — an ordinary new film. (What was already written for the episode
   *  was written AS the episode, so it starts over — asked first, the page's own "tap again" way.) */
  const dropSeries = () => orArm("series:", storyHasWork, () => {
    setSeries(null); setSeriesCast([]); setSeriesOwn([]);
    if (storyHasWork) { setTreatment(null); setSeeds(null); setFrames([]); setCast([]); }
  });
  // "NEXT EPISODE", ASKED FROM THE FILM ITSELF: the Archive viewer's button opens this page with
  // ?episode=<that film's id>, and the loader hands back the card for its series' latest episode
  // (d.openEpisode). Its setup opens by itself, once — and the address is tidied THROUGH THE ROUTER, so a
  // refresh starts from the posters instead of opening the episode again. (Tidying it behind the router's
  // back with history.replaceState did not hold: the router put ?episode= back on its next navigation —
  // seen live the moment Generate was pressed.)
  const openedEpisode = useRef(false);
  useEffect(() => {
    if (!d.openEpisode || openedEpisode.current) return;
    openedEpisode.current = true;
    startEpisode(d.openEpisode);
    navigate("/web/film", { replace: true, preventScrollReset: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // EDIT STORY — a finished narrated story, opened in THIS storyboard (story-edit.ts). The Archive viewer's
  // button lands here with ?edit=<its id>; the loader hands back its words and the pictures it was made
  // with (d.openStory). It opens by itself, once; Generate then tells it again as a new piece, and only a
  // picture that is missing is drawn. Its format, shape, captions, narrator and cast are set as they were.
  const startEdit = (st: StoryToEdit) => {
    const h = heroById(st.heroId);
    if (!h || !heroes.some((x) => x.id === h.id)) return;
    const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAnim("in");
    window.setTimeout(() => {
      // (the hero's own defaults — its length and shape — must not land on top of the story's)
      restoring.current = true;
      window.setTimeout(() => { restoring.current = false; }, 600);
      switchHero(h.id);
      const done: Record<string, boolean> = { length: true, shape: true, captions: true };
      const ids = st.cast.map((m) => (m.faceUrl ? d.roster.find((r) => r.img === m.faceUrl)?.id : undefined)).filter((x): x is string => !!x);
      const back = backPicks(ids.filter((x, k) => ids.indexOf(x) === k), h.tmpl, 3);
      if (back.stars.length) { setStoryPick(back.stars); done.cast = true; }
      if (back.monster) { setStoryMonster(back.monster); done.cast = true; }
      setScenes(Math.max(d.narratedScenes.min, Math.min(d.narratedScenes.max, st.treatment.scenes.length)));
      setFilmAspect(st.aspect);
      setCapPick(st.captions);
      // (a story told over STILL pictures is edited as one — it used to open on Moving: review of S13)
      if (st.still) setPictures("still");
      // (…with the CAMERA it was told with; each picture's own comes back on its scene, in st.treatment — 2026-11-26)
      if (st.camera) setStillCamera(st.camera);
      if (st.narrator && (CHARACTER_VOICES.some((v) => v.id === st.narrator) || d.voices.some((v) => v.id === st.narrator) || d.myVoices.some((v) => v.voiceId === st.narrator))) { setNarrPick(st.narrator); done.voice = true; }
      setStoryDone(done);
      setTopic(st.topic); setIdeaChanged(false);
      // The storyboard itself goes in a moment LATER: the effects that clear it when the way of telling,
      // the cast or the shape changes run on the changes just made, and would take it away again.
      window.setTimeout(() => {
        setTreatment(st.treatment);
        setSeeds({ imgs: st.pictures, treatment: st.treatment, propForScene: {}, artistRef: null, castRef: st.castRef || null, castRefs: [], faults: [], checks: [], castCards: st.ownCast || [] });
        setEditing({ from: st.from, title: st.title, kept: st.picturesKept });
        setIdeaChanged(false);
        setEntered(true); setAnim(""); setZoomKey(null);
      }, 160);
    }, reduce ? 0 : 400);
  };
  const openedStory = useRef(false);
  useEffect(() => {
    if (!d.openStory || openedStory.current) return;
    openedStory.current = true;
    startEdit(d.openStory);
    navigate("/web/film", { replace: true, preventScrollReset: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // …and the edit lasts as long as the storyboard it loaded: start over, another format or another way
  // of telling is an ordinary new story again
  useEffect(() => { if (!seeds) setEditing(null); }, [seeds]);
  // Cinematic format entry: you land on the poster GRID; tap a card and IT zooms in while the
  // other cards are thrown away, then it becomes that format's builder. Back reverses it.
  const [entered, setEntered] = useState(false);
  // (a video in hand is never asked its type again; the Lyric Video's builder is left to the first screen)
  useEffect(() => { if (entered) setMvAsk(lyricOn); }, [entered, lyricOn]);
  const [zoomKey, setZoomKey] = useState<string | null>(null);
  const [anim, setAnim] = useState<"" | "in" | "out">("");
  // which format the hero's reel is showing off right now ("" = its opening clip)
  const [reelKey, setReelKey] = useState("");
  // THE RUNG A TILE OPENS ON (film-heroes.ts → SHELVES, 2026-11-26 — the owner, of the still tier: "Maybe just make it an
  // additional tier on the actual movie maker (would look like more options)"). A told hero opens from two tiles, Narrated
  // Video and Narrated Pictures: `rung` is the tile's, and the tile that pops is the one tapped (posterKey).
  // It is set AFTER switchHero, whose own setPictures("moving") runs first in the same batch — so the tile's rung wins.
  // Re-entering the same hero from the other tile changes ONLY the rung: its script, cast and storyboard are kept (a
  // still story's pictures are the same pictures — Still and Moving are the two tiles of its Length step).
  const enterFormat = (key: string, rung?: StoryPictures) => {
    // Clean, robust transition (the old fly-to-viewport-center math glitched the card up into the hero,
    // worse now the layout is full-bleed): the tapped card POPS in place + the others recede, then the
    // format's own banner + builder fade in where the hero was. No position math to get wrong.
    const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setZoomKey(posterKey(key, rung)); setAnim("in");
    // (the Lyric Video is not a film hero — switchHero passes it by — so opening it is said here, and the format
    //  that was open before it is kept as it was)
    setLyricOn(key === LYRIC_HERO.id);
    // (going back to the posters and into the SAME format again keeps what was being made there: it used to
    //  come back blank — script, cast and pictures gone — because every entry reset the builder)
    // (`key` is a hero's id; two heroes can share a template — Horror Story and Horror Film — so the test
    //  is on the hero, not the template)
    window.setTimeout(() => { if (key !== heroId) switchHero(key); if (rung) setPictures(rung); setEntered(true); setAnim(""); setZoomKey(null); }, reduce ? 0 : 400);
  };
  /* THE GUIDE BOX (2026-11-26 — the owner: "I'm not really sure what the describe box at the top hero will be for, unless it
   * guides user on page to actual prompt to use"). It IS the builder's own box, raised to the top: bound to the same
   * `topic`, so whatever way into a builder is taken carries the idea. The line under it says WHERE it would be made
   * (idea-route.ts → routeIdea: keywords — free, instant): the TILE, and the genre it opens with; a chip SHOWS that tile
   * (brought into view, ringed); Start goes there — the tile's own path, enterFormat, its genre already picked — or, for
   * Caught on Cam, to Found Footage with the idea in this tab's sessionStorage. NOTHING is made or spent from here: the
   * builder's Generate does that. */
  const [starterRoute, setStarterRoute] = useState<{ text: string; route: IdeaRoute } | null>(null);
  const [askUrge, setAskUrge] = useState(false);
  const idea = topic.trim();
  // THE IDEA, READ (idea-route.ts → ideaReadAsk, 2026-11-26 — the owner: "not routing things properly now"): the keywords
  // sent a crown-jewels farce, a train thriller and a puppy's bedtime story to a Drama. Once the member stops typing (0.9 s)
  // the small model reads what KIND of film it is; that reading is the guess while the box still says what was read, and
  // the keywords answer until it comes back. A starter's own route still wins for a starter's own words.
  const readFetcher = useFetcher<{ text?: string; read?: IdeaSignals | null; error?: string }>();
  const readSent = useRef("");
  useEffect(() => {
    // (the lobby and the rooms have no guess to make: a room already says what it is — nothing is asked from there)
    if (hubs || entered || idea.length < 12 || idea === readSent.current || (starterRoute && starterRoute.text === topic)) return;
    const id = window.setTimeout(() => { readSent.current = idea; readFetcher.submit({ intent: "readIdea", idea }, { method: "post" }); }, 900);
    return () => window.clearTimeout(id);
  }, [idea, entered]); // eslint-disable-line react-hooks/exhaustive-deps
  const ideaRead = readFetcher.data && readFetcher.data.text === idea ? readFetcher.data.read || null : null;
  const routeOpts = { heroes, ways, current: wayLit };
  const guess: IdeaRoute = starterRoute && starterRoute.text === topic ? starterRoute.route : ideaRead ? routeFromRead(ideaRead, topic, routeOpts) : routeIdea(topic, routeOpts);
  // WHERE IT LANDS ON THE ROWS (film-heroes.ts → tileOfWay): the tile — ringed (`is-guess`) and named by the first chip —
  // and, by the second, the genre (an anime's style, a camera) it opens with: the one Start opens
  const guessTile = !idea ? null : tileOfWay(rows, guess);
  const guessOn = rows.flatMap((r) => r.tiles).find((w) => w.key === guessTile);
  const guessName = !guessTile ? null : guess.way === "cam" ? CAUGHT_ON_CAM.name : guessOn?.name || null;
  const guessPick = !idea ? null : guess.way === "cam" ? CAUGHT_ON_CAM.cameras.find((c) => c.key === (guess.camera || "house"))?.name || null
    : guess.heroId ? (() => { const h = heroes.find((x) => x.id === guess.heroId); return h && (guessOn?.heroes.length || 0) > 1 ? h.card : null; })() : null;
  // (…and a tile tapped with an idea in the box opens THAT genre: the guess where it falls in the tile's way, else the same
  //  genre in this one — film-heroes.ts → heroOfTile)
  const tileGuess = idea ? guess : null;
  // (a tile whose builder already holds the member's own genre re-opens THAT one — their pick and their work kept, never
  //  replaced by the first genre or a guess: review of the genre step, 2026-11-26)
  const tileHero = (w: HomeTile): string => (!lyricOn && w.heroes.some((h) => h.id === heroId) ? heroId : heroOfTile(w, tileGuess));
  const openTile = (w: HomeTile) => { setRingRow(null); enterFormat(tileHero(w), w.rung); };
  const starters: HeroStarter[] = dealHeroStarters(ways, d.day);
  const showGuess = () => {
    setRingRow(null);
    if (typeof window === "undefined" || !guessTile) return;
    window.requestAnimationFrame(() => {
      const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      document.querySelector(`.fs-shelf [data-tile="${guessTile}"]`)?.scrollIntoView({ block: "center", inline: "center", behavior: still ? "auto" : "smooth" });
    });
  };
  const startIdea = () => {
    if (!idea) {
      document.getElementById("fs-ask-in")?.focus();
      setAskUrge(true);
      window.setTimeout(() => setAskUrge(false), 900);
      return;
    }
    if (guess.way === "cam") {
      try { window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(idea, Date.now())); } catch { /* the camera is still the one asked for */ }
      navigate(`/web/found-footage?camera=${guess.camera || "house"}`);
      return;
    }
    if (!guess.heroId) { showGuess(); return; }
    setRingRow(null);
    enterFormat(guess.heroId, guess.rung);
  };
  /* A ROOM'S OWN WAYS IN AND OUT (film-rooms.ts). A door opens its room in place and names it in the address; "‹ Movies"
   * is the lobby again. START is a tile's own path — enterFormat(hero, rung), the hero and the rung the room's pick stands
   * for (roomStart) — with the idea already in the builder's box, because the room's box IS `topic`; a camera's is Found
   * Footage's link, the idea riding this tab's sessionStorage as the guide box's does. Nothing is made or spent here. */
  const handOffIdea = () => { if (idea) { try { window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(idea, Date.now())); } catch { /* the camera is still the one asked for */ } } };
  const openRoom = (key: string, way?: string) => {
    const r = roomOf(rooms, key);
    if (!r) return;
    const p = way && r.options.some((op) => op.key === way) ? way : firstPick(r);
    setRingDoor(null); setRoomKey(r.key); setRoomPick(p);
    syncRoom(r, p);
    navigate({ search: way && p === way ? `?room=${r.key}&way=${way}` : `?room=${r.key}` }, { preventScrollReset: true });
  };
  /* PHASE ONE (film-rooms.ts → PHASE1_ROOMS — Horror, the pilot; 2026-11-29, the owner on his phone: "if we make the
   * initial lander phase 1 (preselects some shit) before entering the next phase it handles half the work through one
   * page then the rest on the other … Make characters swappable on the first lander on horror").
   * THE ROOM IS THE BUILDER'S FIRST PAGE, NOT A COPY OF IT. While a phase-one room is open the builder is kept ON the
   * hero the room's telling stands for (syncRoom → switchHero — the builder's own way of becoming that hero; nothing is
   * entered). So "Who's in it" in the room IS the Cast step's state — `storyPick`, `storyMonster` — read through the Cast
   * step's own rules for that telling (`maxPick`, `starRoster`, `monsterOn`, `monsterRoster`), and changed through its own
   * taps (toggleStoryPick, pickMonster, and orArm: a tap that would start a written script over asks twice). Start is then
   * enterFormat on the hero the builder already is: no switch, nothing reset, nothing handed over — the Cast card, the
   * hidden `filmCast` / `filmCastGenders` fields and the film itself say what the room said.
   * It never throws work away to do that: with a script or a storyboard of ANOTHER film on the page the builder is left
   * as it is, and the room shows the look at the cast it always did ("You pick the cast in the next step"). */
  const pageHasWork = !!treatment || !!seeds;
  const syncRoom = (r: Room | null, pick: string | null) => {
    const id = phaseHero(r, pick);
    if (!id || id === heroId || pageHasWork || !heroes.some((h) => h.id === id)) return;
    // (ANOTHER TELLING OF THE SAME ROOM keeps who is standing in its slots — 2026-11-30: the room's last cast is remembered
    //  and "Surprise me" deals one, and a tap on another card emptied them. switchHero starts the cast over, as it does for
    //  another format; here the format is the same film told another way, so the same people are put back, held to what
    //  the Cast step offers that telling — its roster, its places: three told, two acted. From any other builder: nobody.)
    const stay = r && r.options.some((op) => op.heroId === heroId) ? { cast: storyPick, monster: storyMonster } : null;
    switchHero(id);
    const next = stay ? heroById(id) : null;
    if (!stay || !next) return;
    const nt = d.templates.find((x) => x.key === next.tmpl);
    const tells = !!nt?.dialogue && next.told === "narrated" && (d.narratable || []).includes(next.tmpl);
    const mon = !!nt?.dialogue && next.tmpl === "horror";
    // (a soap actor stays through another ACTED, photographed telling — the one kind of film that casts them; any other drops them)
    const soapStay = !tells && !!nt?.dialogue && !nt?.drawn && !nt?.lipSyncSinger && !nt?.cartoon ? d.roster.filter(isSoapStar).map((x) => x.id) : [];
    const kept = cleanRoomCast(stay, { stars: [...rosterFor(next.tmpl).filter((x) => !mon || x.kind !== "monster").map((x) => x.id), ...soapStay], monsters: mon ? rosterFor(next.tmpl).filter((x) => x.kind === "monster").map((x) => x.id) : [], max: tells ? 3 : 2 });
    setStoryPick(kept.cast); setStoryMonster(kept.monster);
  };
  const pickRoom = (key: string) => { setRoomPick(key); syncRoom(room, key); };
  // (a room opened by its address — a link, Back, a reload — and the room come back to from its builder)
  useEffect(() => {
    if (entered || anim === "in" || d.openEpisode || d.openStory) return;
    syncRoom(room, roomPick);
  }, [roomKey, roomPick, entered]); // eslint-disable-line react-hooks/exhaustive-deps
  /* AN IDEA BROUGHT FROM "DON'T KNOW" (dont-know.ts, web.ideas.tsx — the owner, 2026-12-06: "a 'Don't Know' section … it
   * will push and provide ideas for everything"). "Make this" there leaves the idea in this TAB's sessionStorage — never
   * the address, which says only `idea=1` (and, for a room of styles or formats, `pick=` — one of the room's own) — and
   * this page puts it in the room's own box, once: the box IS `topic`, so it is the builder's too. Read only where the
   * address asks; removed once read; then the address is tidied THROUGH THE ROUTER (behind its back it does not hold —
   * the Next-episode note above). Nothing is written, made or spent: the room's Start is still the person's. */
  /* AN EXACT CAST (memory-bank.ts, 2026-12-29 — `?cast=exact`, said by a page that sends a room its people): the hall stands
   * nobody of ours in a place nobody was picked for. Who the sender picked is the cast; anybody else is made from the idea's
   * own words (found live: a memory's "Rosa, silver hair, blue cardigan" was played by whoever stood in the second place).
   * Read once with the idea, and gone when the room is left. */
  const [castExact, setCastExact] = useState(false);
  const ideaBrought = useRef(false);
  useEffect(() => {
    if (ideaBrought.current || searchParams.get("idea") !== "1") return;
    ideaBrought.current = true;
    try {
      const brought = readHandoff(window.sessionStorage.getItem(IDEA_HANDOFF_KEY), Date.now(), IDEA_MAX);
      window.sessionStorage.removeItem(IDEA_HANDOFF_KEY);
      if (brought) setTopic(brought.slice(0, IDEA_MAX));
    } catch { /* a nicety: the room is still the one asked for */ }
    const r = roomOf(rooms, searchParams.get("room"));
    const want = (searchParams.get("pick") || "").trim().toLowerCase();
    if (r && want && r.options.some((op) => op.key === want)) setRoomPick(want);
    if (searchParams.get("cast") === "exact") setCastExact(true);
    const rest = new URLSearchParams(searchParams);
    rest.delete("idea");
    rest.delete("pick");
    rest.delete("cast");
    navigate({ search: rest.toString() ? `?${rest.toString()}` : "" }, { replace: true, preventScrollReset: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* FROM /web/narrated (narrated-formats.ts → packTell): the format, the idea, its facts, the narrator, the length and the shape were
   * all chosen there, so this page opens ON the script being written — the same request its own button makes, and free. Read once,
   * from this tab; then the address is tidied. */
  const tellBrought = useRef(false);
  useEffect(() => {
    if (tellBrought.current || searchParams.get("tell") !== "1") return;
    tellBrought.current = true;
    let o: ReturnType<typeof readTell> = null;
    try { o = readTell(window.sessionStorage.getItem(TELL_HANDOFF_KEY), Date.now()); window.sessionStorage.removeItem(TELL_HANDOFF_KEY); } catch { /* nothing brought */ }
    if (!o || !heroById(o.hero)) { navigate("/web/narrated", { replace: true }); return; }
    const still = o.still || !d.storyMotion;
    switchHero(o.hero);
    setTell({ ...o.tell, idea: o.idea });
    setTopic(o.idea); setPictures(still ? "still" : "moving");
    setScenes(toldScenesFor(o.secs, still, tellQuick(o.tell))); setToldPick(o.secs);
    setFilmAspect(o.aspect); setCapPick(o.captions);
    if (characterVoice(o.narrator) || d.voices.some((v) => v.id === o!.narrator) || d.myVoices.some((v) => v.voiceId === o!.narrator)) setNarrPick(o.narrator);
    if (d.storyEngineChips.some((e) => e.id === o!.engine)) setStoryEngine(o.engine);
    setStoryDone({ genre: true, cast: true, length: true, shape: true, captions: true, voice: true });
    setFromRoom(null); setRingRow(null);
    setEntered(true); setAnim(""); setZoomKey(null);
    roomDraws.current = true;
    navigate("/web/film", { replace: true, preventScrollReset: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // (a script kept in this browser, or opened again, knows its format)
  useEffect(() => { const x = treatment ? tellIn((treatment as { tell?: unknown }).tell) : null; if (x && !tell) setTell(x); }, [treatment]); // eslint-disable-line react-hooks/exhaustive-deps
  const tellName = narrated && tell ? tellFormat(tell.format)?.name || "" : "";
  const tellTrue = narrated && !!tellFormat(tell?.format)?.truth;
  // (…from Narrated the script writes itself: until it is here — or could not be written — the page is the writers' room and nothing else;
  //  then it goes to the script)
  const tellWaits = !!tellName && !treatment && !seeds && !treatmentFetcher.data?.error && (writing || treatmentFetcher.state !== "idle" || !treatmentFetcher.data);
  // (its format was chosen there: no Genre step here — and a true one is about real things, so no Cast step either)
  useEffect(() => { if (genreCardRef.current) genreCardRef.current.hidden = !!tellName; if (castCardRef.current) castCardRef.current.hidden = tellTrue; });
  const tellShown = useRef(false);
  useEffect(() => {
    if (!tellName) { tellShown.current = false; return; }
    if (tellWaits) { if (!tellShown.current) window.scrollTo(0, 0); tellShown.current = true; return; }
    if (!treatment || !tellShown.current) return;
    tellShown.current = false;
    window.requestAnimationFrame(() => document.querySelector(".mm-sb-head")?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }, [tellName, tellWaits, !treatment]); // eslint-disable-line react-hooks/exhaustive-deps
  const roomHero = phaseHero(room, roomPick);
  const roomSynced = !!room && !!roomHero && roomHero === heroId && !lyricOn && isStoryboard && !castDrawn;
  // (`kind`: the picker's tab — a soap actor stands under Animals or Fruit, never among the people; the owner, 2026-12-29)
  const roomFace = (r: RosterFace): RoomPickFace => ({ id: r.id, name: r.name, img: r.img, spin: ((r.card?.spin || r.figure) as RoomPickFace["spin"]) || null, kind: soapStarWorld(r.id) });
  /** a slot takes a face — the same face again steps out, as a second tap on it does in the Cast step; null = "We
   *  invent them": the one in that slot is un-picked */
  /* THE HALL'S OWN CAST (film-rooms.ts → HALL_LIT, hallStand, revolvePair; 2026-12-01 — the owner: "would it be better
   * for it to revolve avatars for a better look until selecting one?"). In a HOUSE, a lit place nobody is picked for is
   * not empty: one of the customer's avatars (their own first, then stock) stands in it, and until the customer has
   * anything to do with the cast the two change, one at a time (`hallTurn`, counted by the hall's own clock). What is
   * standing there is what the film gets: the moment a face is picked for ANY place the ones standing become picks too
   * (so everybody stays where they stand), and Start sends whoever stands in the hall then (startRoom).
   * Never under a script or a storyboard on the page (`pageHasWork`): the cast is what that work was written for. */
  const [hallTurn, setHallTurn] = useState(0);
  const [hallHeld, setHallHeld] = useState(false);
  const [hallSaved, setHallSaved] = useState(false);
  const hallOn = roomSynced && !pageHasWork && isHouse(room) && !castExact;
  useEffect(() => { if (!roomKey) setCastExact(false); }, [roomKey]);
  // (the KIDS house recommends the stock cartoons — kidsHallFaces, as the Kids room always has — never photoreal grown-ups
  //  or anyone's own characters: 2026-12-07, its first look had two men in suits standing in the playroom)
  const hallOrder = hallOn ? (room?.key === "kids" ? kidsFaces.map((f) => f.id) : revolveOrder(starRoster)) : [];
  const hallPicks = pickedStars.map((r) => r.id);
  const hallPair = revolvePair(hallOrder, hallTurn);
  const hallNow = hallStand(hallPicks, hallPair, hallOrder);
  /** everybody in the hall, in the hall's order — the picks, with the ones we cast in the lit places nobody picked */
  const hallIds = hallOn ? hallCast(hallPicks, hallPair, hallOrder, maxPick) : hallPicks;
  const hallFaces = hallIds.map((id) => d.roster.find((r) => r.id === id)).filter((r): r is RosterFace => !!r);
  // (NO LONGER REVOLVES — the owner, 2026-12-07: "no longer a fan of the actors swapping in or swapping out auto - it seems busy. They need
  //  to be \"Reccomended\" then changeable upon the clicks". The recommended pair stands still; a tap changes them.)
  const hallRevolves = HALL_REVOLVES && hallOn && revolves({ count: hallOrder.length, picked: hallPicks.length, held: hallHeld, saved: hallSaved });
  const roomStar = (slot: number, id: string | null) => {
    setHallHeld(true);
    const cur = pickedStars[slot]?.id;
    const out = id === null || id === cur ? cur : null;
    if (out) {
      // (a LIT place of a house handed back to us: the one we cast steps into THAT place and nobody else moves —
      //  hallHandBack; un-picking shifted the one beside them a place to the left. Behind the lit two, and wherever
      //  the hall casts nobody, the place is simply emptied.)
      // (v2's hall stands nobody we cast — 2026-12-12: an emptied place is a silhouette again, nobody steps into it)
      const back = hallOn && !hallV2On ? hallHandBack(hallIds, slot, hallPair, hallOrder) : null;
      orArm(`cast:${out}`, true, () => { if (back) setStoryPick(back); else toggleStoryPick(out); });
      return;
    }
    // (in a house the ones standing in the lit places are picked with it — hallIds — so nobody moves)
    // (v2: only who the member picked — the ones we would cast stay unseen until Start, so nobody appears unasked)
    if (id) orArm(`cast:${id}`, true, () => setStoryPick(swapPick(hallV2On ? hallPicks : hallIds, slot, id, maxPick)));
  };
  const roomMonster = (id: string | null) => {
    anomalyChosen.current = true;
    if (id) { orArm(`cast:monster:${id}`, true, () => pickMonster(id)); return; }
    // ("We invent it": the picked one is un-picked — pickMonster's own second tap)
    orArm("cast:monster:", !!storyMonster, () => { if (storyMonster) pickMonster(storyMonster); });
  };
  const roomCasting: RoomCasting | null = roomSynced ? {
    stars: Array.from({ length: maxPick }, (_, k) => (pickedStars[k] ? roomFace(pickedStars[k]) : null)),
    roster: pickRoster.map(roomFace),
    monster: monsterOn ? { picked: pickedMonster ? roomFace(pickedMonster) : null, roster: monsterRoster.map(roomFace) } : null,
    armed: wipeArm.startsWith("cast:") ? wipeArm.slice(5) : null,
    disarm: () => setWipeArm((a) => (a.startsWith("cast:") ? "" : a)),
    onStar: roomStar,
    onMonster: roomMonster,
    // (the house's picker makes somebody new too — the music video's Create and Upload; drawn by v2's hall only)
    maker: castMaker,
    // (a house's hall: its two lit places, and who we cast into them while nobody is picked)
    ...(isHouse(room) ? { lit: HALL_LIT } : {}),
    ...(hallOn ? { auto: {
      stand: Array.from({ length: HALL_LIT }, (_, k) => { const r = hallNow.ours[k] ? starRoster.find((x) => x.id === hallNow.ids[k]) : null; return r ? roomFace(r) : null; }),
      coming: (() => { if (!hallRevolves) return null; const next = revolvePair(hallOrder, hallTurn + 1).find((id) => !hallPair.includes(id)); const r = next ? starRoster.find((x) => x.id === next) : null; return r ? roomFace(r) : null; })(),
      revolving: hallRevolves,
      onTurn: () => setHallTurn((n) => n + 1),
      onHold: () => setHallHeld(true),
    } } : {}),
  } : null;
  /* THE MUSIC ROOM'S ARTIST STANDS ON ITS STAGE (the owner, 2026-12-29: "Music video make doesn't make any sense and looks
   * pretty fucked (also no cast person slot)"). A music video is not a storyboard, so the room had no cast at all: the artist
   * was only picked on the page after Start. The stage's places are the builder's OWN state — place 0 is `artistPick`, the
   * two behind it are `castExtra` — so whoever is put here is who the builder opens with, and nothing is kept twice. */
  const mvStage = !!room && room.kind === "music" && !!tmpl?.lipSyncSinger && !!roomHero && roomHero === heroId && !lyricOn;
  const mvFaceOf = (img: string): RoomPickFace | null => {
    const r = d.roster.find((x) => x.img === img);
    if (r) return roomFace(r);
    const c = customArtists.find((x) => x.img === img);
    return c ? { id: c.img, name: c.name, img: c.img, spin: null } : null;
  };
  // A TAP ON THE STAGE ASKS FIRST once there are words or a song (review 2027-01-02: one tap on any face beside a finished song deleted
  // the lyrics and the song and locked "Your video" again, without a word): the app's own tap-again, which the other rooms already had
  const [mvCastArm, setMvCastArm] = useState<string | null>(null);
  const musicCasting: RoomCasting | null = mvStage ? {
    stars: [artistPick ? mvFaceOf(artistPick) : null, ...[0, 1].map((k) => (castExtra[k] ? mvFaceOf(castExtra[k].img) : null))],
    roster: mvRoster.map(roomFace),
    monster: null,
    armed: mvCastArm,
    disarm: () => setMvCastArm(null),
    onStar: (slot, id) => {
      const img = id ? mvRoster.find((r) => r.id === id)?.img || id : "";
      const standing = slot === 0 ? artistPick : castExtra[slot - 1]?.img;
      const armKey = id ?? (standing ? mvFaceOf(standing)?.id || standing : "");
      const same = slot > 0 && !!img && img === artistPick; // changes nothing: it keeps its "already your star" note
      // THE STAR ALONE, WITH A SONG IN HAND, COSTS NOTHING (the rock walk, 2027-01-02: the stage was left empty — "or leave it blank and
      // we cast one" — the song was made, and a tap on the stage in the video's part answered "That starts your song over"). The song
      // is kept: its pictures are written again for the new face at the next "Draw my scenes" (wroteStar), and it is sung again at
      // the make only when the voice has to change (songAsk). A face that is a feature, or anything while we are writing, still asks.
      const keeps = slot === 0 && songFirst && !!songJob.song && !!treatment && !writing && !chainToScenes && !songJob.busy && !castExtra.some((m) => m.img === img);
      if (armKey && !same && !keeps && mvCastArm !== armKey && songRoom && (!!treatment || writing || chainToScenes || songJob.busy)) { setMvCastArm(armKey); return; }
      setMvCastArm(null);
      if (slot === 0) {
        setArtistPick(!img || img === artistPick ? "" : img);
        if (img) setCastExtra((c) => c.filter((m) => m.img !== img));
        return;
      }
      // (WHOEVER IS PICKED FIRST IS THE ARTIST — found on the live room, 12-29: a tap on the second place with nobody
      //  singing made a co-star of the only person in the video, and the line under it still said "an artist we pick")
      if (img && !artistPick) { setArtistPick(img); return; }
      const k = slot - 1;
      setCastExtra((c) => {
        if (!img || c[k]?.img === img) return c.filter((_, i) => i !== k);
        if (img === artistPick) return c;
        const name = (mvRoster.find((r) => r.img === img)?.name || "").trim() || `Cast ${Math.min(k, c.length) + 1}`;
        const next = c.filter((m) => m.img !== img);
        if (k < next.length) next[k] = { img, name }; else next.push({ img, name });
        return next.slice(0, 2);
      });
    },
    onMonster: () => {},
    lit: 1,
  } : null;
  /* THE ROOM'S LAST CAST, REMEMBERED (film-rooms.ts → ROOM_CAST_KEY; 2026-11-30). A convenience of this browser: when
   * Start is pressed the room's people (and its monster) are written down (startRoom), and the next time the room is
   * opened they are already standing in its slots. They are put there through the Cast step's own state — once a visit,
   * after the page is on screen (an effect: the server's page and the browser's first are the same), only into EMPTY
   * slots, never under a script on the page, and held to what the Cast step offers now (cleanRoomCast: a presenter
   * deleted since is simply not there). `roomCastSeen` is a mark, not a cast: the cast is still only `storyPick` and
   * `storyMonster`. */
  const roomCastSeen = useRef<string | null>(null);
  // (the remembered shape, waiting for the builder to become the remembered telling — then put in, once)
  const wayKept = useRef<RoomWayPick | null>(null);
  useEffect(() => {
    const way = wayKept.current;
    if (!way || !room || pageHasWork) return;
    const op = room.options.find((x) => x.key === way.pick);
    if (!op || op.heroId !== heroId) return;
    wayKept.current = null;
    setFilmAspect(way.aspect);
    setStoryDone((sd) => ({ ...sd, shape: true }));
  }, [heroId]); // eslint-disable-line react-hooks/exhaustive-deps
  // (…THE ROOM'S LAST WAY AND SHAPE, read once a visit — film-rooms.ts → ROOM_WAY_KEY, 12-20: the room's card is put on the
  //  telling the last film here was started with, and its shape put in once the builder is that telling (wayKept, above).
  //  Never over a link's ?way=, never under work on the page.)
  const roomWaySeen = useRef<string | null>(null);
  useEffect(() => {
    if (!roomKey) { roomWaySeen.current = null; return; }
    if (entered || anim === "in" || !room?.phase1 || !roomSynced || roomWaySeen.current === roomKey) return;
    roomWaySeen.current = roomKey;
    if (pageHasWork || d.openWay) return;
    let way: RoomWayPick | undefined;
    try { way = readRoomWay(window.localStorage.getItem(ROOM_WAY_KEY))[roomKey]; } catch { way = undefined; /* a private window */ }
    const op = way ? room.options.find((x) => x.key === way!.pick) : undefined;
    if (!way || !op) return;
    if (op.heroId === heroId) { setFilmAspect(way.aspect); setStoryDone((sd) => ({ ...sd, shape: true })); }
    else { wayKept.current = way; setRoomPick(way.pick); }
  }, [roomKey, roomSynced, entered]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // (the room is left: the next walk in starts the hall's revolving cast over)
    if (!roomKey) { roomCastSeen.current = null; setHallTurn(0); setHallHeld(false); setHallSaved(false); return; }
    if (entered || anim === "in" || !room?.phase1 || !roomSynced || roomCastSeen.current === roomKey) return;
    roomCastSeen.current = roomKey;
    if (pageHasWork || storyPick.length > 0 || storyMonster) return;
    let kept: RoomCastPick | undefined;
    try { kept = readRoomCast(window.localStorage.getItem(ROOM_CAST_KEY))[roomKey]; } catch { kept = undefined; /* a private window: nobody is remembered */ }
    const back = cleanRoomCast(kept, { stars: pickRoster.map((r) => r.id), monsters: monsterRoster.map((r) => r.id), max: maxPick });
    // (a cast kept from a visit before: the hall does not revolve over it — film-rooms.ts → revolves. Only a kept cast
    //  that still has PEOPLE in it: an entry with nobody — every Start wrote one before 2026-12-01 — is no cast, and
    //  the hall revolves — keptStopsRevolve)
    if (keptStopsRevolve(back)) setHallSaved(true);
    if (back.cast.length) setStoryPick(back.cast);
    if (back.monster) setStoryMonster(back.monster);
  }, [roomKey, roomSynced, entered]); // eslint-disable-line react-hooks/exhaustive-deps
  /* WHAT A SECOND OF EACH TELLING COMES TO (film-rooms.ts → tellingRate) — the Length card's own figure (lenTokens: the
   * price a film is charged, estimateFilmTokens; while that is zero, film-length.ts's estimate at the telling's rung) for
   * the length the builder OPENS that telling with (switchHero's), over the seconds that length runs at that telling's
   * own narrator's pace. One function for every account: a film is charged the same to a member and to an operator. */
  const roomRateOf = (op: Room["options"][number]) => {
    const nt = d.templates.find((x) => x.key === op.tmpl);
    const tells = !op.acted && !!nt?.dialogue && (d.narratable || []).includes(op.tmpl);
    const o = {
      acted: !tells,
      still: tells && (!d.storyMotion || op.rung === "still"),
      shots: tells ? d.narratedScenes.def : (nt?.minScenes || 1),
      per: tells ? NARRATOR_PACE[(d.defaultNarrator as Record<string, string>)[op.tmpl] || "English_Trustworth_Man"] : undefined,
      // (while films are free the figure is an ESTIMATE: it is the picked engine's — it stayed Kling's after Wan became the default, 2026-12-23)
      // (…and A TOLD ONE'S IS ITS OWN ENGINE'S TOO — the launch walk, 12-30: a room's narrated card said "≈ 3.8 tokens / second", the
      //  engine-less figure, while the Narrated page said 8 for the same video, and 8 is what it is made on and charged at — toldEngine)
      rate: tells ? rateFor(priceWay("narrated", !d.storyMotion || op.rung === "still"), toldEngine).rate : rateFor("acted", actedEngine).rate,
    };
    // (priced: filmQuote at this telling — chargeFor; FILM_PRICED=off: 0, and the estimate is shown beside "free")
    return tellingRate(o, chargeFor(o));
  };
  // (a Short is not a story's telling: it has no per-second figure of a film's — its preview says what it is)
  const roomRates = room?.phase1 ? room.options.filter((op) => op.key !== SHORT_KEY).map((op) => ({ key: op.key, rate: roomRateOf(op) })).filter((x) => !!x.rate) : [];
  // THE CHOICES, READ BACK above Start: "Horror · Acted Film · 23 seconds · MEI & OMAR vs. HOWL" — and, by THE CAST RULE
  // (2026-11-30, the owner: "Cast it from your avatars or we cast it for you … same for monsters"), a place nobody was
  // picked for is cast by us, never "invented": "a cast we pick for you", "vs. a monster we pick" (castSaid) — the
  // monster's in a customer's words since that evening ("'We cast the monster for you' doesn't make sense"); and with
  // nobody picked at all it is said once: "we pick the cast and the monster"
  const roomPicked = room?.phase1 ? room.options.find((op) => op.key === roomPick) : undefined;
  /* THE TOTAL ON START (film-rooms.ts → roomTotal; 2026-11-30): what the film AS IT STANDS comes to and how long it runs —
   * the Length slider's own figure (lenTokens: estimateFilmTokens, the one function that quotes and charges; while that
   * is zero, the estimate at the telling's rung) at the length the builder holds (`scenes`), at the builder's own
   * narrator's pace. Said only while the builder IS the room's hero (roomSynced): then `narrated`, `scenes` and the
   * narrator are that film's, and the rung is the one Start opens it on — so Start, the slider above it and the builder's
   * Length card after it say one number — and in ONE wording: the slider's own "≈ {n} tokens", and the same words for a
   * short length on Start and in the line read back above it ("23 seconds"). */
  // (A TOLD STORY TO THE SECOND — the seconds picked on the slider; read here so Start and the line above it say them too —
  //  2026-12-16: the slider read 0:10 and Start "8 seconds", the scenes' own length)
  const [toldPick, setToldPick] = useState<number | null>(null);
  // (Horror: the Blood & gore switch — off is classic horror; the owner, 2026-12-16)
  const [goreOn, setGoreOn] = useState(false);
  const toldNow = narrated && toldPick !== null ? toldPick : null;
  const roomTelling = roomSynced && roomPicked ? { acted: !narrated, still: narrated && (!d.storyMotion || roomPicked.rung === "still"), per: narrated ? NARRATOR_PACE[narratorId] : undefined, ...(narrated ? {} : { rate: rateFor("acted", actedEngine).rate }) } : null;
  // (ONE TAKE, 12-20: an acted story is held to 20 s — Start says what the slider says: film-length.ts → heldSeconds)
  const roomTotalNow = roomTelling ? roomTotal({ ...roomTelling, shots: scenes, held: !narrated && !tmpl?.lipSyncSinger }, chargeFor(roomTelling)) : null;
  const roomRuns = roomTotalNow ? lengthSaid(toldNow ?? roomTotalNow.seconds) : null;
  const roomTotalSaid = roomTotalNow && roomRuns
    ? `${t("≈ {n} tokens", { n: roomTotalNow.tokens.toLocaleString("en-US") })} · ${roomRuns.clock !== null ? roomRuns.clock : t("{n} seconds", { n: roomRuns.seconds })}`
    : "";
  const roomSummary = room && roomPicked ? [
    // (a room whose pick has the room's own name said it twice — "Music Video · Music Video", the owner's phone, 12-29)
    t(room.name), ...(t(roomPicked.name) === t(room.name) ? [] : [t(roomPicked.name)]),
    // (THE STAR, and who FEATURES — the owner, 12-29: "claims who is the star and Features for other people within the video")
    ...(musicCasting ? [artistName ? `${artistName.toUpperCase()}${castNames.length ? ` ${t("feat.")} ${castNames.map((n) => n.toUpperCase()).join(" & ")}` : ""}` : t("an artist we pick for you")] : []),
    // (…and how long it runs, in Start's own words under it: "23 seconds", "1:44")
    ...(roomRuns ? [roomRuns.clock !== null ? roomRuns.clock : t("{n} seconds", { n: roomRuns.seconds })] : []),
    // (a house: the people named are the ones STANDING IN ITS HALL, in the hall's order — hallFaces; while every one of
    //  them is one we cast, it says so: "we cast TUNDE & VALENTINA for you")
    ...(roomCasting ? [castSaid(
      { stars: hallFaces.map((r) => r.name.toUpperCase()), ...(roomCasting.monster ? { monster: pickedMonster ? pickedMonster.name.toUpperCase() : null } : {}), ours: hallOn && !pickedStars.length && hallFaces.length > 0 },
      { open: t("a cast we pick for you"), vs: (name) => t("vs. {name}", { name }), vsOpen: t("vs. a monster we pick"), bothOpen: t("we pick the cast and the monster"), ours: (names) => t("we cast {names} for you", { names }) },
    )] : []),
  ].join(" · ") : "";
  /* A DARK ROOM'S BUILDER IS DARK (film-rooms.ts → builderLook; the owner: "going from horror's dark phase one to light
   * phase two is odd, both should be dark"). `fromRoom` is the room Start was pressed in — for that builder visit only:
   * it is dropped when the builder is left, and the page is the member's own theme again. Nothing is restyled: `look` is
   * what this route's root carries, so the dark is the Movie Maker's own theater, and the shell's dark that comes with it. */
  const [fromRoom, setFromRoom] = useState<string | null>(null);
  useEffect(() => { if (!entered && anim !== "in") setFromRoom(null); }, [entered]); // eslint-disable-line react-hooks/exhaustive-deps
  /* THE LYRIC VIDEO OPENS ITS OWN BUILDER (the owner, 2026-12-31, of the Music room with "Lyric Video" picked and a box asking
   * "What's the song about?": "needs to be able to take a link for a song"). A lyric video is made FROM a song — a file or a
   * link — and its builder is where that is asked, so the pick goes straight there: the room's idea box is the sung video's.
   * Once per pick (Back from the builder lands in the room and stays there; another type and back to it opens it again). */
  const lyricOpened = useRef(false);
  useEffect(() => {
    const isLyric = !!room && room.options.find((op) => op.key === roomPick)?.heroId === LYRIC_HERO.id;
    if (!isLyric) { lyricOpened.current = false; return; }
    if (lyricOpened.current || entered || anim === "in" || d.openEpisode || d.openStory) return;
    lyricOpened.current = true;
    setFromRoom(room!.key);
    enterFormat(LYRIC_HERO.id);
  }, [roomPick, roomKey]); // eslint-disable-line react-hooks/exhaustive-deps
  /* THE HOUSE IS THE WHOLE PAGE, DARK (film-rooms.ts → isHouse; the owner, of the plain dark room on a cream page: "on
   * desktop the room is smaller than the page view, looks off"). While a house is open the page's `look` is the dark —
   * the very switch a dark room's builder uses, so the shell, the header and this route's root go dark the one way they
   * always did — and it is the member's own theme again on every way out: the lobby (no room), a builder (builderLook),
   * another page (the sheets leave with this route). `houseSeen` is the house this visit has already walked into: its
   * entrance plays when it is walked into from the lobby or by a link, not when the room is come back to from its builder. */
  const house = !entered && hubs && isHouse(room);
  const houseSeen = useRef<string | null>(null);
  useEffect(() => { if (!roomKey) houseSeen.current = null; else if (house) houseSeen.current = roomKey; }, [roomKey, house]);
  const leaveRoom = () => { setRoomKey(null); navigate({ search: "" }, { preventScrollReset: true }); };
  /* A GENRE HOUSE (film-houses.ts — the owner, 2026-12-06: "interactive hubs similar to horror for all of the themes and
   * unique to the themes with a 'special' similar to caught on film section in horror"). An operator's only: the room was
   * stamped a house in `rooms` (houseUp, d.genreHouses), and its special door is there only while d.genreSpecials. */
  const genreScene = house && room?.house ? sceneOf(room.key, d.genreSpecials) : undefined;
  /* THE HORROR HALL, V2 (HorrorHallV2.tsx — an operator's, behind HORROR_HALL_V2) and its line under Start, in its own
   * words (the owner, 2026-12-09, of "VALENTINA & JAMAL vs. a monster we pick"): "Valentina & Jamal and a monster" —
   * names as they are written, "and" the monster, no "vs", no "we pick", no "we cast … for you" */
  const hallV2On = !!d.horrorHallV2 && room?.key === "horror" && !genreScene;
  // (EVERY ROOM, THE SAME STUDIO — the owner, 2026-12-16: "The exact flow in horror main hub needs to match every theme
  //  systematically"): a genre house takes Horror's v2 studio — its steps, narrator & captions, Where, motion, length, recap —
  //  under its own hall. The hall-only parts (the slide, the anomaly, the templates) stay hallV2On's.
  const studioV2On = !!d.horrorHallV2 && !!room && (room.key === "horror" ? !genreScene : !!genreScene);
  // (the v2 Horror hub is a light page of its own — the owner, 2026-12-12: "the background needs to be shared" — so it
  //  keeps the member's own theme, the app's background; every other house is still the dark page it was)
  /* PAGE TWO OF THE SLIDE ROOM (2026-12-12, found testing it as a customer): the hub is light, and Start dropped the
   * member into the dark builder under the old hero picture, asked for the idea again and showed four ticked cards for
   * what the hub had just asked. From the slide room the builder keeps the member's theme, wears a plain header that
   * says what was chosen, hides the four cards the hub already answered, and shows ONE button until the script exists. */
  const v2Builder = entered && !!d.horrorHallV2 && (fromRoom === "horror" || !!roomOf(rooms, fromRoom)?.house);
  const look = entered ? (v2Builder ? theme : builderLook(roomOf(rooms, fromRoom), theme)) : house && !studioV2On ? "dark" : theme;
  /* AN ANOMALY STANDS THERE FROM THE START (the owner, 2026-12-11: "The silhouette is fucked… PRE-SELECT a default
   * one"): in v2's hall, while the member has not chosen one themselves (anomalyChosen) and nothing is written yet
   * (hallOn), the house's default stands in the water — DEFAULT_ANOMALY, the stock Keeper (a hooded figure: scary from
   * across the room, nothing gory), or the first anomaly offered. A remembered pick is never overwritten (a functional
   * update: whatever is set first stays). "None", chosen, is kept. */
  useEffect(() => {
    if (!hallV2On || !hallOn || !monsterOn || storyMonster || anomalyChosen.current || !monsterRoster.length) return;
    const def = monsterRoster.find((r) => DEFAULT_ANOMALY.test(`${r.id} ${r.name} ${r.img}`)) || monsterRoster[0];
    setStoryMonster((cur) => cur || def.id);
  }, [hallV2On, hallOn, monsterOn, storyMonster, monsterRoster.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const roomSummaryV2 = hallV2On && roomCasting && roomPicked ? [
    v2CastLine(
      // (only the people SHOWN — the ones the member picked; nobody picked: "Auto-cast" — 2026-12-12)
      { stars: pickedStars.map((r) => nameCase(r.name)), ...(roomCasting.monster ? { monster: pickedMonster ? nameCase(pickedMonster.name) : null } : {}) },
      { open: t("Auto-cast"), and: (name) => t("and {name}", { name }), andOpen: t("and an anomaly") },
    ),
    t(roomPicked.name),
  ].join(" · ") : undefined;
  /* ITS FAR DOOR, "STUCK FOR AN IDEA?" (dont-know.ts → wingIdeas; an operator's, behind DONT_KNOW): four ideas — the house's
   * own (never one of the studio's three), one of its special's, one from another house — each taken by the house's own
   * hands: an idea into the box, the rest to takeSpecial (a walk to the other house carries its idea in this page's box). */
  // (dealt for the telling picked: an Acted Film is pitched only what it can film, and never the studio's own three)
  const houseIdeas = genreScene && room && d.dontKnow ? wingIdeas(room.key, rooms, d.day, { houses: d.genreHouses, specials: d.genreSpecials, pick: roomPick }) : null;
  /* ITS SPECIAL, TAPPED (film-houses.ts → SpecialGo). The house hands the card here and keeps nothing: a LINK is followed —
   * the card's idea, or the box's, riding this tab's sessionStorage as a camera's does, and never over a set premise
   * (`handoff`); a WALK opens that room on this page with its pick made, the card's idea put in the page's own box.
   * (A card that is only an idea the house puts into its own box; Drama's teller is `tellerRow`.) Nothing is made or
   * spent here: each builder's own Start or Generate does that. */
  const takeSpecial = (item: SpecialItem) => {
    const g = item.go;
    const words = (item.idea ? t(item.idea) : idea).slice(0, IDEA_MAX);
    if (g.kind === "link") {
      if (g.handoff && words) { try { window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(words, Date.now())); } catch { /* the builder still opens */ } }
      navigate(g.href);
      return;
    }
    // (a template of this room's own builder: switched on here; the script in hand was written for another video)
    if (g.kind === "set") { setMvSet(mvSetOf(g.set)); setTreatment(null); return; }
    if (g.kind !== "walk") return;
    const r = roomOf(rooms, g.room);
    if (!r) return;
    if (item.idea) setTopic(words);
    const pick = r.options.some((op) => op.key === g.pick) ? g.pick : firstPick(r);
    setRingDoor(null); setRoomKey(r.key); setRoomPick(pick);
    syncRoom(r, pick);
    navigate({ search: `?room=${r.key}` }, { preventScrollReset: true });
  };
  /* DRAMA'S SPECIAL — "In their own words": one of the hall's cast (one with a voice) tells the film as "I", in their own
   * voice — the builder's narrator becomes their voice, and the film is sent with their name (`filmTeller`, which the
   * action takes from an operator only, for a narrated film, for a name in the cast it is sent). Forgotten with the room. */
  const [tellerId, setTellerId] = useState<string | null>(null);
  useEffect(() => { setTellerId(null); }, [roomKey]);
  // (a script written for one teller is THEIRS, told as "I": another teller — or none — starts it over, as another cast
  //  does. Its own effect, here: the cast's reset above runs before `tellerId` exists. Not on the first render.)
  const tellerWas = useRef<string | null>(null);
  useEffect(() => {
    if (tellerWas.current === tellerId) return;
    tellerWas.current = tellerId;
    setTreatment(null); setSeeds(null); setFrames([]); setCast([]);
  }, [tellerId]); // eslint-disable-line react-hooks/exhaustive-deps
  const tellerFace = tellerId ? hallFaces.find((r) => r.id === tellerId && !!r.voiceId) || null : null;
  const tellerRow = genreScene?.special?.items.some((i) => i.go.kind === "teller") ? {
    id: tellerFace?.id ?? null,
    faces: hallFaces.filter((r) => !!r.voiceId).map(roomFace),
    onPick: (id: string | null) => {
      const r = id ? hallFaces.find((x) => x.id === id && !!x.voiceId) : null;
      setTellerId(r ? r.id : null);
      if (!r?.voiceId) return;
      // THE TELLING FIRST, THE TELLER AFTER IT: switching to the told telling (pickRoom → syncRoom → switchHero) queues
      // "no narrator" and an emptied cast — queued first, the teller's own updates land on them and win, as the last ones
      // queued in one tap do. (In the other order an Acted house lost the teller's voice and the teller with it.)
      if (roomPick === "acted" && room?.options.some((op) => op.key === "told")) pickRoom("told");
      // (whoever stands in the hall is the film's cast from now on — the teller among them — and the telling is a narrated one)
      setHallHeld(true);
      if (hallOn) setStoryPick(hallIds);
      setNarrPick(r.voiceId);
    },
  } : null;
  /* A SHORT (film-shorts.ts — an operator's, FILM_SHORTS). Its Start enters no builder: it opens the Short's PREVIEW
   * under the room — the shot read back in plain words, free — and only "Make it" there queues the one job. */
  const shortFetcher = useFetcher<{ ok?: boolean; shortJob?: string; error?: string }>();
  const [shortOpen, setShortOpen] = useState(false);
  const shortPicked = !!room && roomPick === SHORT_KEY && room.options.some((op) => op.key === SHORT_KEY);
  useEffect(() => { if (!shortPicked) setShortOpen(false); }, [shortPicked, roomKey]);
  /** "Surprise me" for a Short: one of the genre's three, never the one already in the box while there is another */
  const surpriseShort = () => {
    const all = shortStarters(room?.key).map((s) => t(s));
    const fresh = all.filter((s) => s !== topic.trim());
    const from = fresh.length ? fresh : all;
    if (from.length) setTopic(from[Math.floor(Math.random() * from.length)]);
  };
  /** the pair WE stood in the room, when the maker picked nobody (own-people.server.ts); changed since: it is a pick */
  const castOurs = useRef("");
  const oursSent = (): Record<string, string> => ({ ...(storyMonster && !anomalyChosen.current ? { filmMonsterOurs: "1" } : {}), ...castSentOurs() });
  const castSentOurs = () => (castOurs.current && castOurs.current === storyPick.join(",") ? { filmCastOurs: "1" } : {}) as Record<string, string>;
  const startRoom = () => {
    if (shortPicked) {
      setShortOpen(true);
      window.requestAnimationFrame(() => document.getElementById("fs-short")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    if (drawnReady) { openDrawn(); return; }
    const go = room ? roomStart(room, roomPick) : null;
    if (!go) return;
    if ("href" in go) { handOffIdea(); navigate(go.href); return; }
    setRingRow(null);
    // (the builder a dark room opens is dark for this visit — `look`, below)
    setFromRoom(room ? room.key : null);
    // PHASE ONE: Genre and Cast were decided in the room — in the builder their cards stand ticked, closed, each still a
    // tap from being changed. (Only when the builder already IS the room's hero: then enterFormat switches nothing, and
    // these marks — and the cast — are what the builder opens with. Otherwise it opens as it always did.)
    // (2026-11-30: …and so were Length and Shape — the room's slider and chips ARE the builder's `scenes` and `filmAspect`;
    //  page two is then Captions, the Narrator or Engine, and the storyboard.)
    if (roomSynced && go.heroId === heroId) { setStoryCard(null); setStoryDone((sd) => ({ ...sd, genre: true, cast: true, length: true, shape: true })); }
    // THE ROOM'S CAST IS REMEMBERED for the next visit (this browser only; written here, when Start is pressed — not on
    // every tap): who stands in the slots, and the monster. Nothing depends on it: a browser that will not keep it starts
    // the same film.
    if (room && roomSynced && go.heroId === heroId) {
      // THE FILM IS CAST WITH WHOEVER STANDS IN THE HALL when Start is pressed (2026-12-01): the ones we cast into its
      // lit places become the builder's picks here — the Cast card, the hidden `filmCast` field and the film say the
      // names the hall and the line above Start said. (hallIds is the picks themselves wherever the hall casts nobody.)
      // (THE SLIDE ROOM, 2026-12-12 — found testing it as a customer: one actor picked, and the film was cast with two. Its
      //  empty places say "Optional": whoever the member picked IS the cast, and nobody is cast beside them. Nobody picked
      //  at all is still "Auto-cast", as the line above Start says.)
      if (hallV2On && hallPicks.length) { if (hallPicks.join(",") !== storyPick.join(",")) setStoryPick(hallPicks); }
      else if (hallOn && hallIds.join(",") !== storyPick.join(",")) setStoryPick(hallIds);
      // (…and the cast only REMEMBERED from the last visit, never touched in this one, is not a pick for this story either)
      castOurs.current = hallPicks.length && !(hallSaved && !hallHeld) ? "" : (hallPicks.length ? hallPicks : hallIds).join(",");
      try {
        // (REMEMBERED: only who the CUSTOMER chose — hallPicks. The pair we cast into an untouched hall is not their
        //  cast: kept, it would stand there on every visit after and the hall would never revolve again.)
        const kept = mergeRoomCast(readRoomCast(window.localStorage.getItem(ROOM_CAST_KEY)), room.key, { cast: hallPicks, monster: pickedMonster?.id ?? null });
        window.localStorage.setItem(ROOM_CAST_KEY, packRoomCast(kept));
      } catch { /* not remembered, still started */ }
      // (…AND THE WAY AND SHAPE it was started with — the next visit opens on them: film-rooms.ts → ROOM_WAY_KEY)
      try { if (roomPick) window.localStorage.setItem(ROOM_WAY_KEY, JSON.stringify(mergeRoomWay(window.localStorage.getItem(ROOM_WAY_KEY), room.key, { pick: roomPick, aspect: filmAspect }))); } catch { /* not remembered, still started */ }
    }
    enterFormat(go.heroId, go.rung);
    // START WRITES THE SCRIPT (2026-12-01, going through the Horror room as a customer: Start landed on a page whose
    // next button was "Write the dialogue" — a second Start). The room already has the idea, the cast and the length:
    // the script is asked for as the builder opens (free, as that button is). Nothing is made or spent.
    // (…only when there IS an idea, and only for an ACTED telling — film-rooms.ts → startWrites, 2026-12-14. The mark used
    //  to be set on every Start and cleared only by a write: pressed with an empty box, the writer was called at the first
    //  LETTER typed in the builder; pressed for a narrated telling, which never writes here, it stayed up for the next
    //  acted builder opened by any other door. With no idea the builder's own "Write the dialogue" is the next step.)
    roomWrites.current = startWrites(topic, heroById(go.heroId)?.told);
    // (THE MUSIC ROOM'S START MAKES THE SCENES, 2026-12-30: the room now asks the genre, the song, the length and the shape, so
    //  the page after it has nothing left to ask before its own "Make the scenes — free" — the same free step, done at Start.
    //  Its cards stand ticked, each still a tap from being changed. Not with an empty idea, nor "I have a track" with no file.)
    if (mvStage) { setStepsDone((sd) => ({ ...sd, artist: true, genre: true, song: true, props: true, length: true, pace: true })); roomSongs.current = !!topic.trim() && (songSource !== "upload" || !!filmSongUrl); }
    // (…AND A TOLD ONE IS WRITTEN AND DRAWN — the owner, 2026-12-16, of page two's "Write it and draw it — free": "im still
    //  getting the second layer option here. It should be direct to prompt writing." In the v2 studio, Start IS that button.)
    roomDraws.current = studioV2On && heroById(go.heroId)?.told !== "acted" && !!topic.trim();
  };
  const pickStarter = (st: HeroStarter) => {
    const shown = t(st.text);
    setTopic(shown);
    setStarterRoute({ text: shown, route: st.route });
  };
  // THE IDEA LANDS: a builder entered with words already in the box glides to that box and glows once, so the member
  // SEES their words arrive (never for a next episode, an edit, or a builder already holding a script or pictures; the
  // caret only where there is a mouse — a phone's keyboard never pops over the builder)
  useEffect(() => {
    if (!entered || !topic.trim() || series || editing || treatment || seeds) return;
    const id = window.setTimeout(() => {
      const box = document.getElementById("fs-topic-in") || document.getElementById("mm-topic-in");
      if (!box) return;
      const r = box.getBoundingClientRect();
      const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (r.top < 0 || r.bottom > window.innerHeight) box.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
      const wrap = box.closest(".mm-topic");
      wrap?.classList.add("is-landed");
      window.setTimeout(() => wrap?.classList.remove("is-landed"), 1600);
      if (window.matchMedia?.("(pointer: fine)").matches) (box as HTMLElement).focus({ preventScroll: true });
    }, 450);
    return () => window.clearTimeout(id);
  }, [entered]); // eslint-disable-line react-hooks/exhaustive-deps
  const exitFormat = () => {
    if (tellName) { navigate("/web/narrated"); return; }
    setAnim("out");
    window.setTimeout(() => { setEntered(false); setAnim(""); setLyricOn(false); }, 300);
  };
  /* A WIDE SCREEN'S ARROWS (FS_SHELF_GO, 2026-11-25): each shelf is told which way its row can still go
   * (data-moved: it has left its start; data-end: it is at its end) and where its pictures' middle is (--go-y,
   * from the shelf's top: the row's top, its air above the posters, half a picture) — on arrival, on every
   * scroll of a row, and when the window or the fonts change the layout. Only attributes of the shelf are
   * written; nothing here moves a row. */
  useEffect(() => {
    if (entered) return;
    const rows = Array.from(document.querySelectorAll<HTMLElement>(".fs-shelf .fs-fmtgrid"));
    const ends = (row: HTMLElement) => {
      const shelf = row.parentElement;
      if (!shelf) return;
      const x = Math.abs(row.scrollLeft);
      shelf.toggleAttribute("data-moved", x > 2);
      shelf.toggleAttribute("data-end", x >= row.scrollWidth - row.clientWidth - 2);
    };
    const place = () => rows.forEach((row) => {
      const pic = row.querySelector<HTMLElement>(".fs-fmt-cover");
      if (pic && row.parentElement) row.parentElement.style.setProperty("--go-y", `${Math.round(row.offsetTop + (parseFloat(getComputedStyle(row).paddingTop) || 0) + pic.offsetHeight / 2)}px`);
      ends(row);
    });
    const onScroll = (e: Event) => ends(e.currentTarget as HTMLElement);
    rows.forEach((row) => row.addEventListener("scroll", onScroll, { passive: true }));
    window.addEventListener("resize", place);
    place();
    let live = true;
    document.fonts?.ready.then(() => { if (live) place(); }).catch(() => undefined);
    return () => { live = false; rows.forEach((row) => row.removeEventListener("scroll", onScroll)); window.removeEventListener("resize", place); };
  }, [entered, heroes.length, d.lyricVideo, d.foundFootage]); // eslint-disable-line react-hooks/exhaustive-deps
  // A LINK'S WAY (?way=) is its row, brought into view once, on arrival, and ringed until a tile or the guide box's chip is
  // tapped (`ringRow`). Nothing is entered.
  useEffect(() => {
    if (!ringRow || entered) return;
    const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => document.getElementById(`fs-row-${ringRow}`)?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pickCatalog = (idx: number) => {
    const p = d.products[idx];
    if (!p) return;
    setProdTitle(p.title || ""); setProdImage(p.imageUrl || ""); setProdDesc(p.description || "");
    setTreatment(null); setFrames([]); setCast([]);
  };
  /* a room's Start asked for the script (startRoom): written once the builder it opened is the dialogue one, with the
   * idea in its box and no script yet — the same request the "Write the dialogue" button makes */
  const roomWrites = useRef(false);
  // A SCRIPT STILL BEING WRITTEN WHEN THE PAGE WAS CLOSED (useScriptJob → resumed, 2026-12-31): the page comes back the way
  // Start left it — the idea in its box and the room started — so the script arrives on its storyboard exactly as it would
  // have. (Start is pressed for the maker a moment after the room has put its remembered cast back; the script is being
  // written or already kept, so nothing is written twice: the effect below finds `writing` and stands down.)
  const startRoomNow = useRef(startRoom);
  startRoomNow.current = startRoom;
  const resumedOnce = useRef(false);
  useEffect(() => {
    if (!treatmentFetcher.resumed || resumedOnce.current || entered) return;
    resumedOnce.current = true;
    // (THE MUSIC ROOM MAKES ITS SONG IN THE ROOM: the words land there, and are sung there)
    if (room?.kind === "music" && studioV2On && treatmentFetcher.asked?.filmSongLang) { if (!topic.trim()) setTopic(String(treatmentFetcher.asked?.filmTopic || "")); setChainToScenes(true); return; }
    const idea = String(treatmentFetcher.asked?.filmTopic || "");
    if (idea) { setTopic(idea); sentTopic.current = idea; }
    const id = window.setTimeout(() => startRoomNow.current(), 350);
    return () => window.clearTimeout(id);
  }, [treatmentFetcher.resumed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!roomWrites.current || !entered || !isStoryboard || narrated) return;
    if (treatment || writing || !topic.trim()) { if (treatment || writing) roomWrites.current = false; return; }
    roomWrites.current = false;
    writeTreatment();
  });
  /** the set the words' scenes were written for: another one rewrites the pictures round the same song */
  const wroteSet = useRef("");
  /** …and the STAR they were written for: another one, with a song in hand, rewrites the pictures round the same song too */
  const wroteStar = useRef("");
  const writeTreatment = (_e?: unknown, songWords?: string, say?: string) => {
    // (THE WRITER'S NUDGE: an empty box asks for an idea instead — but a next episode's is the last one's ending)
    if (noIdeaYet()) return;
    sentTopic.current = topic;
    wroteSet.current = mvSet; wroteStar.current = artistPick || "";
    treatmentFetcher.submit(
      { intent: "previewFilmTreatment", ...oursSent(), ...(!narrated && outfitOn ? { filmOutfitMode: outfitNow } : {}), template, filmTopic: say ? `${topic}. This time: ${say}` : topic, filmPlace, ...(narrated && tell ? { filmTell: JSON.stringify(tell), filmTellFormat: tell.format } : {}), filmScenes: String(scenes), ...(!narrated ? { dialogueEngine, ...(d.engineChoice ? { filmEngine } : {}), ...(lockVoices && cast.some((c) => c.voiceId) ? { filmLockVoices: "1" } : {}) } : {}), ...(toldNow !== null ? { filmSeconds: String(toldNow) } : {}), ...(goreOn ? { filmGore: "1" } : {}), ...(narrated && pictures === "still" ? { filmPictures: "still" } : {}), ...(tmpl?.lipSyncSinger ? { filmSceneSeconds: String(mvSceneSec) } : {}), ...(tmpl?.lipSyncSinger && featured.length ? { filmFeature: featureJson } : {}), filmGenre, ...(tmpl?.lipSyncSinger && songSource === "write" ? { filmSongLang: mvLang } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && mvStyle ? { filmSongStyle: mvStyle } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && mvSound.trim() ? { filmSongNote: mvSound.trim() } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && beatToSing ? { filmBeatFile: beatToSing } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && (songWords || (ownOn && ownText.trim())) ? { filmOwnWords: songWords || ownText } : {}), ...(tmpl?.lipSyncSinger && mvSet ? { filmMvSet: mvSet } : {}), filmProductTitle: prodTitle, filmProductImageUrl: prodImage, filmProductDescription: prodDesc, ...(tmpl?.lipSyncSinger ? { ...(artistName ? { filmArtistName: artistName } : {}), ...(castNames.length ? { filmCastNames: JSON.stringify(castNames) } : {}), filmArtistGender: artistGender } : {}), ...(tmpl?.lipSyncSinger ? (castGenders.length ? { filmCastGenders: JSON.stringify(castGenders) } : {}) : storyGenders.length ? { filmCastGenders: JSON.stringify(storyGenders) } : {}), ...(narrated ? { filmMode: "narrated" } : {}), ...(narrated && tellerFace ? { filmTeller: tellerFace.name } : {}), ...(!tmpl?.lipSyncSinger && pickedCast.length ? { filmCast: filmCastJson } : {}), ...(series && isStoryboard ? { seriesFrom: series.from } : {}), ...(langOn ? { filmLang: storyLang } : {}) },
      { method: "post" }
    );
  };
  // Pre-seed the storyboard: render every scene's still (props placed) for approval before paying.
  const firePreviewScenes = (tr?: Treatment | null) => {
    const useTr = tr || treatment;
    const worn: Record<string, string> = tmpl?.lipSyncSinger ? mvWorn(useTr) : outfits;
    sceneSeedsFetcher.submit(
      { intent: "previewFilmScenes", ...oursSent(), template, filmTopic: topic, filmPlace, ...(narrated && tell ? { filmTellFormat: tell.format } : {}), filmScenes: String(scenes), ...(toldNow !== null ? { filmSeconds: String(toldNow) } : {}), ...(goreOn ? { filmGore: "1" } : {}), ...(narrated && pictures === "still" ? { filmPictures: "still" } : {}), ...(tmpl?.lipSyncSinger ? { filmSceneSeconds: String(mvSceneSec) } : {}), ...(tmpl?.lipSyncSinger && featured.length ? { filmFeature: featureJson } : {}), ...(tmpl?.lipSyncSinger && songSource === "upload" && filmSongUrl ? { filmSongUrl } : {}), filmGenre, ...(tmpl?.lipSyncSinger && songSource === "write" ? { filmSongLang: mvLang } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && mvStyle ? { filmSongStyle: mvStyle } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && mvSound.trim() ? { filmSongNote: mvSound.trim() } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && beatToSing ? { filmBeatFile: beatToSing } : {}), ...(tmpl?.lipSyncSinger && songSource === "write" && ownOn && ownText.trim() ? { filmOwnWords: ownText } : {}), ...(tmpl?.lipSyncSinger && mvSet ? { filmMvSet: mvSet } : {}), filmAspect: tmpl?.lipSyncSinger ? mvAspect : filmAspect, ...(narrated ? { filmMode: "narrated" } : {}), ...(narrated && tellerFace ? { filmTeller: tellerFace.name } : {}), ...(!tmpl?.lipSyncSinger && pickedCast.length ? { filmCast: filmCastJson } : {}), ...(filmProps.length ? { filmProps: JSON.stringify(filmProps) } : {}), ...(customProps.length ? { filmCustomProps: JSON.stringify(customProps) } : {}), ...(artistPick ? { filmHeroUrl: artistPick } : {}), ...(castExtra.length ? { filmCastExtra: JSON.stringify(castExtra) } : {}), ...(useTr && castExtra.length ? { filmCastForScene: JSON.stringify(resolveCastMap(useTr.scenes)) } : {}), ...(Object.keys(worn).length ? { filmOutfits: JSON.stringify(worn) } : {}), ...(Object.keys(outfitImgs).length ? { filmOutfitImgs: JSON.stringify(outfitImgs) } : {}), ...(artistName ? { filmArtistName: artistName } : {}), ...(castNames.length ? { filmCastNames: JSON.stringify(castNames) } : {}), ...(artistGender ? { filmArtistGender: artistGender } : {}), ...(tmpl?.lipSyncSinger ? (castGenders.length ? { filmCastGenders: JSON.stringify(castGenders) } : {}) : storyGenders.length ? { filmCastGenders: JSON.stringify(storyGenders) } : {}), ...(useTr ? { approvedTreatment: JSON.stringify(useTr) } : {}), ...(series && isStoryboard ? { seriesFrom: series.from } : {}), ...(langOn ? { filmLang: storyLang } : {}) },
      { method: "post" }
    );
  };
  const previewScenes = () => firePreviewScenes();
  const seedBusy = sceneSeedsFetcher.state !== "idle";
  // ONE button that does BOTH — write the song, then build the scenes (owner: "same thing, one
  // button, do both"). We chain two fast calls so the song's words AUTOPOPULATE the filmstrip in
  // seconds, then the stills fill in — instead of one long silent wait. A BYO track skips the write.
  const [chainToScenes, setChainToScenes] = useState(false);
  /* HEAR THE SONG, THEN FILM IT (components/film/SongStep.tsx — the owner, 2027-01-01: "if they like they make video"). A song
   * we write is sung before one picture is drawn; the pictures wait for their yes, and the video is made of that very song. */
  const songFirst = !!tmpl?.lipSyncSinger && songSource === "write";
  const [songOf, setSongOf] = useState<{ captions: string[]; ask: string } | null>(null);
  const songAsk5 = JSON.stringify([!!(singVoice && artistPick), singVoice ? artistPick : "", featured.map((m) => m.name.trim()).sort(), filmGenre, mvSceneSec]);
  // (…and the SEX of the voice that sings it: a woman put on the stage after a man sang it is sung again at the make — the words stay.
  //  A song kept before the sex was noted is held as it was.)
  const songAsk = `${songAsk5.slice(0, -1)},${JSON.stringify(artistGender)}]`;
  const askHeld = (kept: string): boolean => kept === songAsk || kept === songAsk5;
  const songAsked = useRef("");
  /* THE ROOM'S SONG (the owner, 2027-01-01: "integrate all of this part into the same control page. Generate song within the flow, get the
   * song you want before progressing further to the rest"): written, sung, heard and picked in step 02; the steps after it open on a yes.
   * Where it had got to is kept in this browser (mv-room-kept.ts), so leaving the page loses nothing. */
  const songRoom = mvStage && studioV2On && songFirst && !d.musicPage;
  // A SONG DROPPED ANYWHERE ON THE PAGE IS TAKEN while the upload box is up (let go a few pixels outside it, the browser opened the
  // file itself: the tab became a bare audio player and the set-up was gone), and the box lights up while a file is held over the page
  const [songDrag, setSongDrag] = useState(false);
  useEffect(() => {
    if (!mvStage || songSource !== "upload") return;
    const hasFile = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");
    const over = (e: DragEvent) => { if (!hasFile(e)) return; e.preventDefault(); setSongDrag(true); };
    const leave = (e: DragEvent) => { if (!e.relatedTarget) setSongDrag(false); };
    const drop = (e: DragEvent) => { if (!hasFile(e)) return; e.preventDefault(); setSongDrag(false); if (!songBusy) void uploadSong(e.dataTransfer!.files[0]); };
    window.addEventListener("dragover", over); window.addEventListener("dragleave", leave); window.addEventListener("drop", drop);
    return () => { window.removeEventListener("dragover", over); window.removeEventListener("dragleave", leave); window.removeEventListener("drop", drop); };
  }, [mvStage, songSource, songBusy]); // eslint-disable-line react-hooks/exhaustive-deps
  const [songYes, setSongYes] = useState("");
  /* SONG, THEN VIDEO (the owner, 2027-01-02: "Either upload a song to make a video for, Or… we can help them make one. After they have a song
   * all the controls should be focused on the video" · "I do genuinely like the 2 toggle for song then video"). The video's part opens once
   * there is a song; until then this stands at "video" and the song's part is shown, so a song picked on an earlier visit opens on its video. */
  const [mvPart, setMvPart] = useState<"song" | "video">("video");
  const goPart = (to: "song" | "video") => {
    setMvPart(to);
    const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // (on one column the video's part lands on Helpurr's tip, one block higher: a newcomer reads "leave these" before "Outfits")
    const oneCol = !!window.matchMedia?.("(max-width: 1023.98px)").matches;
    window.setTimeout(() => ((to === "video" && oneCol && document.querySelector(".fh-undertip")) || document.querySelector(".mvp-tabs"))?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }), 80);
  };
  const keptSong = useRef<Omit<RoomSong<SongMade, Treatment>, "at"> | null>(null);
  const keepRoomSong = (r: typeof keptSong.current) => {
    keptSong.current = r;
    try { const text = r ? packRoomSong(r, Date.now()) : ""; if (text) window.localStorage.setItem(ROOM_SONG_KEY, text); else window.localStorage.removeItem(ROOM_SONG_KEY); } catch { /* private mode: it is only not kept */ }
  };
  const songJob = useSongJob<Treatment>((song, tr2) => {
    setTreatment(tr2); setSongOf({ captions: tr2.scenes.map((x) => x.caption || ""), ask: songAsked.current });
    if (keptSong.current) keepRoomSong({ ...keptSong.current, state: "ready", treatment: tr2, song, captions: tr2.scenes.map((x) => x.caption || ""), ask: songAsked.current, job: undefined, yes: false });
  }, (job) => { if (keptSong.current) keepRoomSong({ ...keptSong.current, state: "singing", job }); });
  draftSong.current = songJob.song && songOf ? { made: songJob.song, captions: songOf.captions, ask: songOf.ask } : undefined;
  const songSetup = () => JSON.stringify({ topic, genre: filmGenre, pace: pacePick, seconds: mvSeconds, aspect: mvAspect, lyrics: mvLyrics, artist: artistPick || "", artistGender, singVoice, customArtists, cast: castExtra.map((c) => ({ img: c.img, name: c.name })), feat: featPick, style: mvStyle, lang: mvLang, sound: mvSound, set: mvSet, own: ownOn ? ownText : "", ask: songAsk });
  const roomWhere = `/web/film?room=music&way=${mvSet === "studio" ? "studio" : "musicvideo"}`;
  // THE BEAT THEY MADE, to be sung over: the recording on the beat creator's card (the operator's until the creator is everyone's)
  // (a beat on its way: the main button waits those few seconds — pressed before it landed, the creator left the page and its answer was dropped)
  const [beatBusy, setBeatBusy] = useState<"" | "make" | "edit">("");
  // WHAT ALREADY HAS AN ANSWER IS ONE ROW UNTIL IT IS TAPPED OPEN (review 2027-01-02): the beat creator and the language in the song's
  // part; outfits, lyrics on screen and the cut speed in the video's
  const [beatOpen, setBeatOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mvOpen, setMvOpen] = useState<"" | "dress" | "lyrics" | "cut">("");
  const beatToSing = d.leanAdmin && beatMade?.genre === filmGenre && beatMade.takes?.length ? (beatMade.takes[beatMade.takes.length - 1].url.split("?")[0].split("/").pop() || "") : "";
  // (its tempo, as the server measures the recording: how many lines of theirs fit is counted from it — mv-own-song.ts linesHeld)
  const [beatBpm, setBeatBpm] = useState(0);
  useEffect(() => {
    if (!beatToSing) { setBeatBpm(0); return; }
    let on = true;
    fetch(`/api/mv-beat?tempo=${encodeURIComponent(beatToSing)}`).then((r) => r.json()).then((j: { bpm?: number }) => { if (on) setBeatBpm(Number(j?.bpm) || 0); }).catch(() => {});
    return () => { on = false; };
  }, [beatToSing]);
  const askSong = (tr2: Treatment, change?: { beat?: string; words?: string; patch?: boolean }) => {
    songAsked.current = songAsk;
    if (!(change && keptSong.current?.song) && (songRoom || keptSong.current)) keepRoomSong({ state: "written", where: keptSong.current?.where || roomWhere, setup: JSON.parse(songSetup()), ask: songAsk, treatment: tr2 });
    void songJob.make({
      setup: songSetup(),
      treatment: JSON.stringify(tr2), genre: filmGenre, sceneSeconds: String(mvSceneSec), style: mvStyle, note: mvSound.trim(), topic,
      star: artistPick || "", starName: artistName || "", starGender: artistGender, ...(singVoice && artistPick ? { singVoice: "1" } : {}),
      cast: JSON.stringify(castExtra.map((c) => ({ img: c.img, name: c.name, gender: castGenders.find((g) => g.name === c.name)?.gender }))), features: JSON.stringify(featured.map((m) => m.name.trim())),
      ...(beatToSing && !change?.beat && !change?.patch ? { beatFile: beatToSing } : {}),
      ...(change?.beat ? { beat: change.beat } : {}), ...(change?.words ? { words: change.words } : {}), ...(change?.patch && songJob.song ? { patch: songJob.song.id } : {}),
    });
  };
  useEffect(() => { if (!treatment) { songJob.clear(); setSongOf(null); } }, [treatment]); // eslint-disable-line react-hooks/exhaustive-deps
  // A SONG FROM THE ARCHIVE OPENS WHERE IT WAS LEFT: the room as it was set, the song there to be heard, one tap from its video
  const songOpened = useRef(false);
  useEffect(() => {
    const o = d.openSong;
    if (!o || songOpened.current) return;
    songOpened.current = true;
    const k = o.setup, tr2 = o.treatment as Treatment;
    setTemplate("musicvideo"); setHeroId(FILM_HEROES.find((h) => h.tmpl === "musicvideo")?.id || "musicvideo"); setEntered(true); setAnim(""); setZoomKey(null);
    putSetup(k, o.captions.length);
    setTreatment(tr2); songJob.adopt(o.song); setSongOf({ captions: o.captions, ask: k.ask });
  }, [d.openSong]); // eslint-disable-line react-hooks/exhaustive-deps
  /** the room as it was set when a song was made */
  function putSetup(k: RoomSong["setup"], lines: number) {
    restoring.current = true;
    window.setTimeout(() => { restoring.current = false; }, 600);
    setTopic(k.topic); setFilmGenre(k.genre); setPacePick(isPace(k.pace) ? k.pace : ""); setMvSeconds(k.seconds); if (lines) setScenes(lines); // (a music video: a line a scene)
    setMvAspect(k.aspect); setMvLyrics(k.lyrics === "bold" || k.lyrics === "subtitles" ? k.lyrics : "off");
    setCustomArtists((cur) => [...cur, ...k.customArtists.filter((c) => !cur.some((x) => x.img === c.img))]);
    setArtistPick(k.artist); wroteStar.current = k.artist || ""; setArtistGender(k.artistGender); setSingVoice(k.singVoice); setCastExtra(k.cast); setFeatPick(k.feat);
    setMvStyle(k.style); setMvLangPick(k.lang); setMvSound(k.sound); setMvSet(mvWhereOf(k.set)); setOwnOn(!!k.own); setOwnText(k.own); setSongSource("write");
    wroteSet.current = mvWhereOf(k.set);
  }
  // BACK IN THE ROOM with a song left in the making, or made and not filmed yet: it opens there again, once a visit
  const roomBack = useRef(false);
  useEffect(() => {
    if (!songRoom || mvAsk) { if (!mvStage) roomBack.current = false; return; }
    if (roomBack.current) return;
    roomBack.current = true;
    if (treatment || seeds || writing || songJob.busy || entered) return;
    let k: RoomSong<SongMade, Treatment> | null = null;
    try { k = readRoomSong<SongMade, Treatment>(window.localStorage.getItem(ROOM_SONG_KEY), Date.now()); } catch { k = null; }
    if (!k || k.where !== roomWhere) return;
    const { at, ...rest } = k;
    keptSong.current = rest;
    putSetup(k.setup, k.treatment?.scenes.length || 0);
    if (k.state === "writing") { treatmentFetcher.pickUp(k.where); return; }
    const tr2 = k.treatment!;
    songAsked.current = k.ask || ""; setTreatment(tr2);
    if (k.state === "singing" && k.job) { if (k.song) { songJob.adopt(k.song); setSongOf({ captions: k.captions || [], ask: k.ask || "" }); } void songJob.follow(k.job, at); }
    else if (k.state === "ready" && k.song) { songJob.adopt(k.song); setSongOf({ captions: k.captions || [], ask: k.ask || "" }); if (k.yes) setSongYes(k.song.id); }
  }, [songRoom, mvAsk, mvStage]); // eslint-disable-line react-hooks/exhaustive-deps
  /* THE SET-UP SURVIVES A RELOAD (review 2027-01-02, and the engineer's own walk: a reload or an app update emptied the lyrics, the kind,
   * the length, the cast and an uploaded song, while the beat card stayed). Kept in this browser for a day, tied to the room's type,
   * read back through the same validator the room's kept song uses. Once the words exist the room's own kept song takes over, as before;
   * a song opened from the Archive is left alone. */
  const SETUP_KEY = "mm-mv-setup-v1";
  const partsRoom = mvStage && studioV2On && !d.musicPage;
  const setupBack = useRef(false);
  useEffect(() => {
    if (!partsRoom || mvAsk || setupBack.current) return;
    setupBack.current = true;
    if (d.openSong || keptSong.current || treatment || seeds || writing || songJob.busy || entered) return;
    try {
      const s = JSON.parse(window.localStorage.getItem(SETUP_KEY) || "null");
      const setup = s && s.where === roomWhere && typeof s.at === "number" && Date.now() - s.at < 24 * 3_600_000 ? readSongSetup(s.setup) : null;
      if (!setup) return;
      putSetup(setup, 0);
      if (typeof s.box === "string" && s.box) setBoxRaw(s.box.slice(0, 4000));
      if (typeof s.chose === "boolean") boxChose.current = s.chose;
      if (s.source === "upload") { setSongSource("upload"); if (typeof s.songUrl === "string" && s.songUrl) { setFilmSongUrl(s.songUrl); setSongName(typeof s.songName === "string" ? s.songName.slice(0, 200) : ""); } }
    } catch { /* nothing kept */ }
  }, [partsRoom, mvAsk]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!partsRoom || !setupBack.current || restoring.current || entered || treatment || seeds) return;
    const id = window.setTimeout(() => { try { window.localStorage.setItem(SETUP_KEY, JSON.stringify({ at: Date.now(), where: roomWhere, setup: JSON.parse(songSetup()), box: boxRaw, chose: boxChose.current, source: songSource, songUrl: filmSongUrl, songName })); } catch { /* private mode */ } }, 500);
    return () => window.clearTimeout(id);
  }, [partsRoom, topic, boxRaw, ownOn, ownText, filmGenre, mvSeconds, pacePick, mvAspect, mvLyrics, artistPick, artistGender, singVoice, castExtra, featPick, mvStyle, mvLangPick, mvSound, mvSet, songSource, filmSongUrl, songName, treatment, seeds]); // eslint-disable-line react-hooks/exhaustive-deps
  // (its video is on the way: the room is free for another song)
  useEffect(() => { if (actionData?.ok && keptSong.current) { keepRoomSong(null); } if (actionData?.ok && tmpl?.lipSyncSinger) { try { window.localStorage.removeItem("mm-mv-setup-v1"); } catch { /* private mode */ } } }, [actionData]); // eslint-disable-line react-hooks/exhaustive-deps
  /* ITS SCENES WERE DRAWN ALREADY (2027-01-01, found coming back on a phone: the song was there, and "Make my video" drew all of its
   * scenes again): the room is put as they were drawn, and its button opens them — until something they are drawn from is changed. */
  const drawnMine = mvStage && !seeds && !!draft?.song && !!songJob.song && songYes === songJob.song.id && draft.song.made.id === songJob.song.id;
  const drawnFrom = JSON.stringify([topic.trim(), filmGenre, artistPick || "", artistGender, castExtra.map((c) => c.img), featPick, mvSet, mvAspect, pacePick, scenes, filmProps, outfits, mvDress]);
  const drawnStep = useRef(0);
  const [drawnPut, setDrawnPut] = useState(0);
  const [drawnAs, setDrawnAs] = useState("");
  useEffect(() => {
    if (!drawnMine || !draft) { drawnStep.current = 0; setDrawnAs(""); return; }
    if (drawnStep.current === 0) {
      drawnStep.current = 1;
      restoring.current = true;
      window.setTimeout(() => { restoring.current = false; }, 600);
      setMvAspect(draft.aspect); setPacePick(isPace(draft.pace) ? draft.pace : ""); setScenes(draft.scenes); setFilmProps(draft.props); setCustomProps(draft.customProps);
      setMvLyrics(draft.lyrics === "bold" || draft.lyrics === "subtitles" ? draft.lyrics : "off");
      if (draft.room) { setMvSet(mvWhereOf(draft.room.set)); wroteSet.current = mvWhereOf(draft.room.set); }
      if (filmEngineOf(draft.engine)) pickEngine(filmEngineOf(draft.engine) as FilmEngineKey);
      setDrawnPut((n) => n + 1);
    } else if (drawnStep.current === 1) { drawnStep.current = 2; setDrawnAs(drawnFrom); }
  }, [drawnMine, drawnPut]); // eslint-disable-line react-hooks/exhaustive-deps
  const drawnReady = drawnMine && !!drawnAs && drawnAs === drawnFrom;
  const openDrawn = () => { setFromRoom(room ? room.key : null); resumeDraft(); setMvLyrics(mvLyrics); pickEngine(filmEngine); }; // (the words on screen and the engine draw nothing: as they stand now)
  /* THE WORDS FIRST (the owner, 2027-01-02: "Most people will want to secure the lyrics before putting it to a beat also right?"): what we
   * write stands to be read, changed or written again; the beat is picked under it; then it is sung. Their own lyrics are sung at once. */
  const beatPicked = JSON.stringify([mvStyle, mvSound.trim()]);
  const wroteBeat = useRef(beatPicked);
  const singWords = (words?: string) => {
    if (!treatment || writing || songJob.busy || beatBusy) return;
    // (the words were written for the beat as it was then: one picked since is told to the producer)
    const beat = wroteBeat.current === beatPicked ? "" : [mvStyle ? `Make it ${subgenreOf(filmGenre, mvStyle)?.sound || ""}` : "", mvSound.trim()].filter(Boolean).join(". ") || "Choose the beat that fits these words best";
    setSongYes(""); madeFrom.current = roomIs; wroteBeat.current = beatPicked;
    askSong(treatment, { ...(beat ? { beat } : {}), ...(words ? { words } : {}) });
  };
  const wordsAgain = (say: string) => {
    if (writing || songJob.busy) return;
    keepRoomSong({ state: "writing", where: roomWhere, setup: JSON.parse(songSetup()) });
    wroteBeat.current = beatPicked; setChainToScenes(true); madeFrom.current = roomIs; writeTreatment(undefined, undefined, say);
  };
  const makeRoomSong = () => {
    if (writing || songJob.busy || beatBusy) return;
    if (!topic.trim()) { const box = document.getElementById("fr-idea"); box?.scrollIntoView({ block: "center" }); box?.focus({ preventScroll: true }); return; }
    setSongYes(""); setSeeds(null); setTreatment(null); songJob.clear(); setSongOf(null); setBeatOpen(false);
    keepRoomSong({ state: "writing", where: roomWhere, setup: JSON.parse(songSetup()) });
    wroteBeat.current = beatPicked; setChainToScenes(true); madeFrom.current = roomIs; writeTreatment();
    // (the set-up folds away under the button that was pressed: the cat is brought to where they are looking)
    const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => document.querySelector(".hv-sec-song")?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }), 150);
  };
  const newRoomSong = () => { setSongYes(""); setSeeds(null); setTreatment(null); keepRoomSong(null); setMvStyle(""); setMvSound(""); setBeatOpen(false); };
  const useRoomSong = () => {
    if (!songJob.song) return;
    setSongYes(songJob.song.id);
    if (keptSong.current) keepRoomSong({ ...keptSong.current, yes: true });
    goPart("video");
  };
  /** ANOTHER PLACE, THE SAME SONG: the pictures are written again round the words as they were sung, and only the pictures change */
  const samePics = useRef<Treatment | null>(null);
  const rewriteScenes = () => {
    if (!treatment) return;
    samePics.current = treatment;
    madeFrom.current = roomIs; // (the pictures are written again for the room as it stands: it has not "moved" from them)
    setChainToScenes(true);
    writeTreatment(undefined, treatment.scenes.flatMap((x) => (x.caption || "").split(/\s*\/\s*/)).map((l) => l.trim()).filter(Boolean).join("\n"));
  };
  /* THE PAGE AFTER THE ROOM is the other movies': the cat while the scenes are drawn, then the scenes and the one button (the owner,
   * 2027-01-01: "needs to follow the same flow as the other movie makers with the badass cat loading screens"). Its set-up cards are the room's. */
  const mvTidy = entered && !!d.horrorHallV2 && template === "musicvideo" && !lyricOn && (!!seeds || seedBusy || (fromRoom === "music" && (songSource === "upload" ? !!filmSongUrl : !!songJob.song && songYes === songJob.song.id)));
  const songStage = songFirst && !mvTidy && !seeds && !seedBusy && (writing || chainToScenes || !!treatment);
  const songHeld = !!songJob.song && !!songOf && askHeld(songOf.ask) && songStillFits({ captions: songOf.captions, sceneSeconds: mvSceneSec }, { captions: ((seeds?.treatment || treatment)?.scenes || []).map((x) => x.caption || ""), sceneSeconds: mvSceneSec });
  const makeStoryboard = () => {
    if (writing || seedBusy) return;
    if (songSource === "upload" && filmSongUrl) { previewScenes(); return; } // own track — no song to write
    if (treatment && !seeds) { if (songFirst && !songJob.song) askSong(treatment); else if (songFirst && mvTidy && (wroteSet.current !== mvSet || wroteStar.current !== (artistPick || ""))) rewriteScenes(); else previewScenes(); return; } // song already written — sing it, then add visuals
    if (noIdeaYet()) return;                                                 // a story with no idea yet: the box asks first (nothing is thrown away)
    if (seeds) { setSeeds(null); songJob.clear(); setSongOf(null); }         // start over — fresh song + scenes
    setChainToScenes(true);
    if (tmpl?.lipSyncSinger) madeFrom.current = roomIs;
    writeTreatment();
  };
  /* the Music room's Start asked for the song and its scenes (startRoom): made once its builder is up, the same free
   * request its "Make the scenes" button makes — and only if nothing is written, drawn or being made already */
  const roomSongs = useRef(false);
  /* WHAT THE SONG IN HAND WAS MADE FROM: everything in the room that changes the song itself (not its shape on screen) */
  const roomIs = JSON.stringify([topic.trim(), filmGenre, mvSeconds, mvStyle, mvLang, mvSound.trim(), ownOn ? ownText.trim() : "", artistPick || "", artistGender, singVoice, castExtra.map((c) => c.img), featPick]);
  const madeFrom = useRef("");
  useEffect(() => { if (!treatment && !seeds) { if (!writing) madeFrom.current = ""; } else if (!madeFrom.current) madeFrom.current = roomIs; }); // (one put back from a draft or the Archive: as it stands then)
  const roomMoved = !!madeFrom.current && madeFrom.current !== roomIs;
  useEffect(() => {
    if (!roomSongs.current || !entered || !tmpl?.lipSyncSinger) return;
    roomSongs.current = false;
    if (writing || seedBusy) return;
    // (THE SONG IS PICKED: its scenes are drawn — and written again first, where the place is another one)
    const setMoved = wroteSet.current !== mvSet || wroteStar.current !== (artistPick || "");
    if (songSource === "write" && songJob.song && treatment) {
      if (seeds && !setMoved) return;
      if (seeds) setSeeds(null);
      if (setMoved) rewriteScenes(); else previewScenes();
      return;
    }
    // (walked back to the room and changed what it is about: a new song, never the old video under a button that says "Make my song")
    if (treatment || seeds) {
      if (!roomMoved || songSource !== "write") return;
      setSeeds(null); setTreatment(null); songJob.clear(); setSongOf(null); setChainToScenes(true);
      madeFrom.current = roomIs; writeTreatment();
      return;
    }
    makeStoryboard();
  });
  // (the room's Start asked for the story and its pictures — startRoom → roomDraws: done once the told builder it opened is up)
  const roomDraws = useRef(false);
  useEffect(() => {
    if (!roomDraws.current || !entered || !isStoryboard || !narrated) return;
    if (treatment || seeds || writing || seedBusy || !topic.trim()) { if (treatment || seeds) roomDraws.current = false; return; }
    roomDraws.current = false;
    makeStoryboard();
  });
  // When the song lands during a chain, auto-continue into the stills (with the fresh treatment).
  // If the writer came back with an ERROR instead, the chain ends there and the button comes back: it
  // used to stay "Building the scenes…", disabled, until the page was reloaded — one failed write was a
  // dead end (seen on the live site, 2026-11-21).
  useEffect(() => {
    if (!chainToScenes || writing) return;
    const tr2 = treatmentFetcher.data?.treatment;
    const was = samePics.current;
    if (tr2 && tr2.scenes?.length) {
      setChainToScenes(false); samePics.current = null;
      if (was) { const next = { ...was, scenes: was.scenes.map((x, i) => ({ ...x, visual: tr2.scenes[i]?.visual || x.visual })) }; setTreatment(next); setScenes(next.scenes.length); firePreviewScenes(next); }
      else if (songRoom && !ownOn) { setTreatment(tr2); keepRoomSong({ state: "written", where: roomWhere, setup: keptSong.current?.setup || JSON.parse(songSetup()), treatment: tr2, ask: songAsk }); }
      else if (songFirst) askSong(tr2);
      // (the room was left for another movie while its words were written: they are kept for when it is opened again)
      else if (keptSong.current?.state === "writing") keepRoomSong({ ...keptSong.current, state: "written", treatment: tr2, ask: keptSong.current.setup.ask });
      else firePreviewScenes(tr2);
    }
    else if (treatmentFetcher.data?.error) { setChainToScenes(false); if (songRoom) window.setTimeout(() => document.querySelector(".hv-sec-song .fs-err, .hv-sec-song .sgs-err")?.scrollIntoView({ block: "center" }), 150); if (keptSong.current?.state === "writing") keepRoomSong(treatment && songRoom ? { ...keptSong.current, state: "written", treatment, ask: songAsk } : null); if (was) { samePics.current = null; wroteSet.current = "?"; } }
  }, [treatmentFetcher.data, writing, chainToScenes]); // eslint-disable-line react-hooks/exhaustive-deps
  /* THE LENGTH SLIDER (2026-11-25). The owner, of the Length step's buttons ("≈ 10s · 2 shots" … "≈ 30s · 6
   * shots"): "The how long can be adjusted to a sexy slider allowing up to 5 minutes with estimated final pricing
   * for generations". One strip (the film kit's LengthSlider), from the format's floor to five minutes; everything
   * it says — the stops, how long the film runs, what it will cost, how long it takes to make — is film-length.ts's,
   * by the way the story is told, and the action holds the film to the same numbers (filmShots). */
  const lenWay: FilmWay = narrated ? "narrated" : "acted";
  // (A TOLD STORY TO THE SECOND — the owner, 2026-12-15: "should be to the second"): the seconds picked on the slider; until one is
  // picked, what the scenes come to. They decide the scenes (toldScenesFor) and each scene's share (toldPerFor).
  // (a told story goes at its narrator's pace: a slow, performed voice takes longer a scene — and still stops at 5:00)
  const lenPer = narrated ? (toldNow !== null ? toldPerFor(toldNow, scenes) : NARRATOR_PACE[narratorId]) : undefined;
  // (ONE TAKE — 12-20: an acted story is at most ACTED_MAX_SECONDS, one Kling take; a music video keeps its song's length)
  const lenHeld = !narrated && !tmpl?.lipSyncSinger;
  const lenHold = (stops: number[]): number[] => (lenHeld ? heldStops(stops) : stops);
  const lenSecs = (n: number) => (lenHeld ? heldSeconds(n, lenPer) : secondsFor(lenWay, n, lenPer));
  // (…made a take at a time — Kling 4, one take: about seven minutes a take, one after another, and three to finish: film-length.ts →
  //  oneTakeMinutes. "About 25 min to render" for a 0:20 film was the old engine's shot-by-shot sum.)
  const lenOneTake = lenHeld && !!d.leanOneTake && madeLean(String(actedEngine));
  const lenMinutes = (n: number): [number, number] => (lenOneTake ? oneTakeMinutes(lenSecs(n)) : storyMinutes(lenWay, n, { moves: d.storyMotion && pictures !== "still", per: lenPer, veo: dialogueEngine === "veo" }));
  // what the film will cost: while films are free, the ESTIMATE film-length.ts makes (said beside "free while we
  // finish films" — the page's FREE badges stay); the day a price is set, that price (plan-config.ts →
  // estimateFilmTokens, the one function that quotes AND charges), so the slider never says one number and the
  // button another
  // …AND AT ITS RUNG (2026-11-25, film-length.ts → priceWay): a told story over STILL pictures is the cheapest — as is
  // every told story on a server whose pictures cannot move (d.storyMotion off: the choice is not offered there)
  const lenStill = narrated && (!d.storyMotion || pictures === "still");
  // …AND PRICED (2026-12-09): the figure is filmQuote's — what Generate says and the action takes — priced or free; while
  // FILM_PRICED=off it is the estimate beside "free while we finish films", as before (the very same number)
  const lenTokens = (n: number) => filmQuote({ way: lenWay, still: lenStill, scenes: n, per: lenPer, engine: actedEngine, ...(lenOneTake ? { runSeconds: lenSecs(n) } : {}) }).tokens;
  // what the story at the slider's length comes to told each way — the two tiles under the slider (PicturesPick)
  const picTokens = (k: StoryPictures) => filmQuote({ way: lenWay, still: k === "still", scenes: lenPending ?? scenes, per: lenPer }).tokens;
  // …and what it comes to moved on each engine of the toggle (StoryEnginePick) — each engine's own quote, not the picked one's
  const engTokens = (id: string) => filmQuoteAsIs({ way: "narrated", still: false, scenes: lenPending ?? scenes, per: lenPer, engine: id }).tokens;
  // A SLIDER CANNOT ASK FIRST PER VALUE. Each length button was armed before it threw a written script away (the
  // page's "tap again" way); a drag passes through a dozen lengths. So with a script on the page a new length is
  // held as PENDING — the thumb shows it, nothing is thrown away — and one calm line under the slider asks, "This
  // rewrites your script", Rewrite / Keep, through the page's own arming (orArm, key "len:"). Keep — or anything
  // that drops the arming: closing the card, another format, another armed tap — puts the thumb back. A length is
  // never changed under a written script without that tap.
  const [lenDraft, setLenDraft] = useState<number | null>(null);
  const lenPending = wipeArm === "len:" && lenDraft !== null ? lenDraft : null;
  /** A STORY WITH SEVERAL THINGS HAPPENING IN IT OPENS AT HALF A MINUTE (12-23: a tester's five events were told in twelve seconds — "makes zero sense"):
   *  only while nobody has moved the length themselves, in an acted room, before there is a script. The price beside it moves with it. */
  const lenTouched = useRef(false);
  useEffect(() => {
    if (lenTouched.current || narrated || !roomSynced || pageHasWork || !tmpl?.dialogue || tmpl.lipSyncSinger) return;
    const said = topic.trim(), many = said.length >= 220 || said.split(/[.!?۔।。]+\s*/).filter((x) => x.trim().length > 12).length >= 4;
    const half = stopsWith(lenHold(lengthStops(lenWay, { min: tmpl.minScenes, per: lenPer })), scenes).find((n) => lenSecs(n) >= 28);
    if (many && half && lenSecs(scenes) < 20) setScenes(half);
  }, [topic, roomSynced, narrated]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickLen = (n: number) => {
    lenTouched.current = true;
    if (!treatment || lenOfScript(treatment) === n) { setLenDraft(null); orArm("len:", false, () => setStoryLen(n)); return; }
    setLenDraft(n);
    // (the first move ARMS — orArm's first tap; while armed, a move only changes what is pending)
    if (wipeArm !== "len:") orArm("len:", true, () => setStoryLen(n));
  };
  const keepLen = () => { setLenDraft(null); setWipeArm(""); };
  /** the told slider: seconds in; the scenes follow */
  const pickSecs = (secs: number) => { setToldPick(toldSecondsHeld(secs)); pickLen(toldScenesFor(secs, lenStill, tellQuick(tell))); };
  const toldSlider = narrated ? {
    stops: toldSecondStops(),
    value: toldNow ?? secondsFor("narrated", scenes, NARRATOR_PACE[narratorId]),
    onChange: pickSecs,
    secondsOf: (x: number) => x,
    tokensOf: (x: number) => filmQuote({ way: "narrated", still: lenStill, scenes: toldScenesFor(x, lenStill, tellQuick(tell)), per: toldPerFor(x, toldScenesFor(x, lenStill, tellQuick(tell))), engine: actedEngine }).tokens,
    minutesOf: (x: number): [number, number] => storyMinutes("narrated", toldScenesFor(x, lenStill, tellQuick(tell)), { moves: d.storyMotion && pictures !== "still", per: toldPerFor(x, toldScenesFor(x, lenStill, tellQuick(tell))), veo: false }),
    unit: "seconds" as const,
  } : null;
  /* LENGTH AND SHAPE, IN THE ROOM (film-rooms.ts → PHASE1_ROOMS; 2026-11-30 — "Do all five ideas"). The room's slider is
   * THIS slider — the film kit's LengthSlider on the builder's own stops (the Length step's expression, below), its own
   * `scenes`, its own pickLen, its own seconds and render time — and its three chips are the Shape step's three, on the
   * builder's own `filmAspect` behind the Shape step's own "tap again". Nothing is copied or handed over at Start: the
   * Length and Shape cards of the builder say what the room said because they read the same state. Only while the
   * builder IS the room's hero (roomSynced).
   * THE RUNG is the one thing the room knows before the builder does: Narrated Pictures and Narrated Video are one hero,
   * and Start opens it on the card's rung (enterFormat → setPictures). So what the slider says a length comes to, and how
   * long it takes to make, are said for the rung of the card that is picked (roomTelling) — the figures the builder's own
   * slider shows once it is on that rung.
   * A SCRIPT ALREADY ON THE PAGE (the room come back to from its builder): a slider cannot ask first per value, so here
   * it stands still and says where the length is changed — the builder's Length step, which asks (pickLen, above). */
  const roomLenOn = roomSynced && !!roomTelling && !!tmpl;
  const roomLength = roomLenOn && roomTelling && narrated && toldSlider ? {
    ...toldSlider,
    tokensOf: (x: number) => roomTotal({ ...roomTelling, shots: toldScenesFor(x, lenStill, tellQuick(tell)), per: toldPerFor(x, toldScenesFor(x, lenStill, tellQuick(tell))) }, chargeFor(roomTelling))?.tokens ?? 0,
    free: cost === 0,
    disabled: writing, // (12-17: "after hitting write scenes then going back… the control for the length" was locked — a new length arms, then writes again)
  } : roomLenOn && roomTelling ? {
    stops: stopsWith(lenHold(lengthStops(lenWay, { min: narrated ? undefined : tmpl.minScenes, per: lenPer })), scenes),
    value: scenes,
    onChange: pickLen,
    secondsOf: lenSecs,
    tokensOf: (n: number) => roomTotal({ ...roomTelling, shots: n, held: lenHeld }, chargeFor(roomTelling))?.tokens ?? 0,
    minutesOf: (n: number): [number, number] => (lenOneTake ? oneTakeMinutes(lenSecs(n)) : storyMinutes(lenWay, n, { moves: d.storyMotion && roomPicked?.rung !== "still", per: lenPer, veo: dialogueEngine === "veo" })),
    // (an acted film is metered in SECONDS — the owner, 2026-12-06: "meter by second not by shots"; a told story counts scenes)
    unit: (narrated ? "scenes" : "seconds") as "scenes" | "seconds",
    free: cost === 0,
    disabled: writing, // (12-17: "after hitting write scenes then going back… the control for the length" was locked — a new length arms, then writes again)
  } : null;
  const roomShape: RoomShape | null = roomLenOn ? {
    value: filmAspect,
    options: ROOM_SHAPES,
    armed: wipeArm.startsWith("shape:") ? wipeArm.slice(6) : null,
    onPick: (key) => { const a = ROOM_SHAPES.find((s) => s.key === key)?.key; if (a) orArm(`shape:${a}`, filmAspect !== a && (!!seeds || frames.some(Boolean)), () => setFilmAspect(a)); },
  } : null;
  /* A MUSIC VIDEO'S LENGTH AND SHAPE ARE THE OTHER MOVIES' (the owner, 2026-12-31: "the cut how long doesn't make any sense -
   * no visuals, difficult to even judge"; the shape "same as Shape selector with the info"): the film kit's own slider on the
   * music video's stops — what each length costs and how long it takes to make — with the shape, its icons and what each is
   * for, in its foot. The state is the builder's own (mvSeconds, mvAspect and its "tap again"). */
  const mvLength = mvStage ? {
    stops: MV_SECONDS.filter((x) => x <= MV_MAX_SECONDS),
    value: mvSeconds,
    onChange: (x: number) => setMvSeconds(x),
    secondsOf: (x: number) => x,
    tokensOf: (x: number) => filmQuote({ way: "acted", scenes: sceneCountFor(x, mvSceneSec), mvSeconds: x, engine: actedEngine, ...(d.engineChoice ? { mvEngine: filmEngine } : {}) }).tokens,
    minutesOf: (x: number): [number, number] => sungFilmMinutes(sceneCountFor(x, mvSceneSec), { lipSync: true, sceneSec: mvSceneSec }),
    unit: "seconds" as const,
    free: cost === 0,
  } : null;
  const mvShape: RoomShape | null = mvStage ? {
    value: mvAspect,
    options: ROOM_SHAPES,
    armed: shapeArm || null,
    onPick: (key) => { if (key === "9:16" || key === "16:9" || key === "1:1") pickMvAspect(key); },
  } : null;
  /* THE ENGINE, IN THE LENGTH CARD (2026-12-23 — the owner: "I don't see engine selection options here?"): the builder's own pick
   * (filmEngine, pickEngine) and its own options; each says what THIS length comes to on it. Not where today's engine films it
   * whatever is picked (a drawn film, a sung one). */
  const roomEngines: RoomEngines | null = mvStage && d.engineChoice ? {
    // (A MUSIC VIDEO'S: the same makers and sizes, at what a music video on each comes to — mv-engine.ts)
    value: filmEngine,
    options: FILM_ENGINE_OPTIONS.filter((o) => mvEngineOf(o.key) && engineOfferedTo(o.key, d.leanAdmin)).map((o) => { const k = mvEngineOf(o.key) || "wan30720"; return {
      key: o.key, maker: o.name.split(" · ")[0], res: o.name.split(" · ")[1] || "", blurb: MV_ENGINES[k].blurb, best: o.tag === "recommended", tokens: tokensAt(mvEngineRate(k), mvSeconds),
    }; }),
    onPick: (key) => { const o = FILM_ENGINE_OPTIONS.find((x) => x.key === key); if (o) pickEngine(o.key); },
  } : roomLenOn && roomLength && !narrated && d.engineChoice && !tmpl?.drawn && !tmpl?.cartoon && !tmpl?.sing && !tmpl?.lipSyncSinger && !tmpl?.sung ? {
    value: filmEngine,
    options: FILM_ENGINE_OPTIONS.filter((o) => engineOfferedTo(o.key, d.leanAdmin)).map((o) => ({
      key: o.key, maker: o.name.split(" · ")[0], res: o.name.split(" · ")[1] || "", blurb: o.blurb, best: o.tag === "recommended",
      tokens: tokensAt(rateFor("acted", actedEngineOn(o.key)).rate, roomLength.secondsOf(roomLength.value)),
    })),
    onPick: (key) => { const o = FILM_ENGINE_OPTIONS.find((x) => x.key === key); if (o) pickEngine(o.key); },
  } : null;
  /* "SURPRISE ME" (film-rooms.ts → roomSurprise): one tap — one of the room's own starters in the box (the three under
   * it, said as they are shown), and a cast dealt into every slot from the Cast step's own roster: its PEOPLE (in a genre
   * whose roster offers monsters as stars, nobody is surprised with one; Horror's monster keeps its own row, as picked).
   * The cast goes in through the Cast step's state and its "tap again": with a script on the page the first tap asks. */
  /** (v2) what Surprise me has already said this visit — its keys, never said again */
  const surpriseSeen = useRef<string[]>([]);
  /** the cast "Surprise me" last dealt — the only picks it may deal over (surpriseDeals) */
  const surpriseDealt = useRef<string[]>([]);
  const surpriseRoom = () => {
    if (!room || !roomSynced) return;
    const deal = roomSurprise({ starters: roomStarters(room, roomPick, d.day).map((s) => t(s)), now: topic, roster: starRoster.filter((r) => (r.kind || "person") === "person").map((r) => r.id), places: maxPick }, Math.random);
    // (THE HORROR HALL, V2 — the owner, 2026-12-10: "needs to totally randomize the prompting": where the room has its
    //  pools (surprise-pools.ts), the idea is a fresh one every tap, fitted to how many people are in it, never one said
    //  already this visit — the cast is dealt as ever)
    const pools = hallV2On && room ? SURPRISE_POOLS[room.key] : undefined;
    const fresh = pools ? surpriseIdea(pools, { people: storyPick.filter(Boolean).length || 1 + Math.floor(Math.random() * 3), seen: surpriseSeen.current }, Math.random) /* (as many people as he has picked; nobody picked yet — one, two or three, a fresh number every tap: the owner, 2026-12-12, "keeps suggesting groups of threes") */ : null;
    orArm("room:surprise", true, () => {
      if (fresh) { surpriseSeen.current = [...surpriseSeen.current, fresh.key].slice(-SURPRISE_MEMORY); setTopic(fresh.idea.slice(0, IDEA_MAX)); }
      else if (deal.idea) setTopic(deal.idea.slice(0, IDEA_MAX));
      // (the v2 hub — the owner, 2026-12-12: "clicking Suggest a plot changing the cast is bad": it writes the idea only)
      // (…and in every other house a cast the MEMBER picked is kept too — film-rooms.ts → surpriseDeals, 2026-12-14: one actor
      //  picked in the Comedy house, then "Surprise me" for an idea, and both places were re-dealt to strangers. It still
      //  deals a cast where nobody chose one, and deals its own last deal again.)
      if (!hallV2On && surpriseDeals(storyPick, surpriseDealt.current)) { surpriseDealt.current = deal.cast; setStoryPick(deal.cast); }
    });
  };
  // Rewrite: the new length, and the script written again at it — free, as "Write the dialogue" is; a told story
  // that had its pictures is drawn again too, as "Write it and draw it" does. Written once the new length is ON the
  // page (the writer is sent the length the page holds), so from an effect.
  const [lenRedo, setLenRedo] = useState<{ draw: boolean } | null>(null);
  const rewriteAtLen = () => {
    // (not while the pictures are still being drawn: makeStoryboard refuses then, and the script would be thrown away
    //  with nothing drawn or written after it)
    if (lenPending === null || writing || seedBusy) return;
    // (an EMPTY idea box asks for an idea first, and the script stays: thrown away, and then nothing written in its
    //  place because the writer is never called without an idea, the member would be left with less than they had —
    //  review of 2026-11-25. The length stays pending, its line still asking.)
    if (noIdeaYet()) return;
    const n = lenPending;
    orArm("len:", true, () => { setLenDraft(null); setStoryLen(n); setLenRedo({ draw: narrated && !!seeds }); });
  };
  useEffect(() => {
    if (!lenRedo) return;
    setLenRedo(null);
    if (lenRedo.draw) makeStoryboard(); else writeTreatment();
  }, [lenRedo]); // eslint-disable-line react-hooks/exhaustive-deps
  // A SLOW NARRATOR PICKED AFTER A LONG LENGTH: the story still ends at five minutes (maxShots at its pace) — while
  // nothing is written; a story already written keeps the length it has
  useEffect(() => {
    if (!narrated || restoring.current || treatment || seeds) return;
    const most = maxShots("narrated", lenPer);
    if (scenes > most) setScenes(most);
  }, [narratorId]); // eslint-disable-line react-hooks/exhaustive-deps
  // A LONG FILM TAKES LONG TO MAKE (a five-minute acted film is two to three hours of honest work): past twenty
  // minutes the Generate area says so in one calm line — about how long, and that it waits in the Archive
  const [renderLo, renderHi] = lenMinutes(scenes);
  const renderAbout = (renderLo + renderHi) / 2;
  const longRender = isStoryboard && renderAbout > LONG_RENDER_MINUTES;
  // Capture the previewed stills + the hero; the render then uses these EXACT images (no surprise),
  // and the hero lets a single scene be re-rolled without changing the artist.
  useEffect(() => {
    const sd = sceneSeedsFetcher.data;
    const crefs = (sd as { castRefs?: string[] } | undefined)?.castRefs;
    if (sd?.ok && sd.sceneImgs && sd.treatment) setSeeds({ imgs: sd.sceneImgs, treatment: sd.treatment, propForScene: sd.propForScene || {}, artistRef: sd.artistRef || null, castRef: sd.castRef || null, castRefs: Array.isArray(crefs) ? crefs : [], castCards: Array.isArray(sd.castCards) ? sd.castCards : [], faults: Array.isArray(sd.sceneFaults) ? sd.sceneFaults : [], checks: Array.isArray(sd.sceneChecks) ? sd.sceneChecks : [] });
  }, [sceneSeedsFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  // Re-roll ONE storyboard scene (reusing the hero / cast ref) when it came back wrong; swap that still.
  // (`who` — the people in the scene BY NAME — rides only with the Cast editor's own re-roll: the scene's
  //  words are then rewritten for them first, mv-recast.ts. A plain re-roll keeps the maker's words.)
  const rerollScene = (i: number, propOverride?: string, castOverride?: string[], singerOverride?: string, wearOverride?: Record<string, string>, who?: Recast) => {
    if (!seeds || recasting || (!narrated && !seeds.artistRef && !seeds.castRef)) return;
    const pk = propOverride !== undefined ? propOverride : (seeds.propForScene[i] || "");
    // Resolve THIS scene's co-stars → their styled refs so the re-roll composes the right faces. (In a
    // co-star's own performance the list may hold the ARTIST — beside them — whose picture is the hero's.)
    const costarImgs = castOverride !== undefined ? castOverride : sceneCostars(seeds.treatment.scenes, i);
    // (each from the picture of what they wear IN THIS SCENE — sceneRefOf — which is their look for the
    //  video unless the scene has an outfit of its own)
    const sceneCastRefs = costarImgs.map((img) => sceneRefOf(i, img, img === artistPick ? seeds.artistRef : costarImgToRef(img), wearOverride)).filter(Boolean) as string[];
    const sceneArtistRef = artistPick ? sceneRefOf(i, artistPick, seeds.artistRef, wearOverride) : seeds.artistRef;
    // who LEADS it: the co-star whose verse it is, when it is a performance — else the artist
    const sc = singerOverride !== undefined ? { ...seeds.treatment.scenes[i], singer: singerOverride } : seeds.treatment.scenes[i];
    const leadImg = sceneLeadImg(sc, i, seeds.treatment.scenes.length);
    const leadRef = leadImg ? sceneRefOf(i, leadImg, costarImgToRef(leadImg), wearOverride) : null;
    setRerollErr(null);
    setRerollingScene(i);
    rerollSceneFetcher.submit(
      { intent: "rerollFilmScene", template, filmGenre, filmTopic: topic, filmPlace, ...(leadRef ? { sceneLeadRef: leadRef } : {}), ...(tmpl?.lipSyncSinger ? { filmSceneSeconds: String(mvSceneSec) } : {}), filmAspect: tmpl?.lipSyncSinger ? mvAspect : filmAspect, ...(narrated ? { filmMode: "narrated", approvedTreatment: JSON.stringify(seeds.treatment), ...(pickedCast.length ? { filmCast: filmCastJson } : {}) } : {}), artistRef: sceneArtistRef || "", castRef: seeds.castRef || "", sceneVisual: seeds.treatment.scenes[i]?.visual || "", sceneWhere: seeds.treatment.scenes[i]?.where || "", ...(seeds.treatment.cast?.length ? { sceneCastWords: JSON.stringify(seeds.treatment.cast) } : {}), sceneIndex: String(i), sceneKind: sceneKind(seeds.treatment.scenes[i], i, seeds.treatment.scenes.length), sceneCount: String(seeds.treatment.scenes.length), ...(pk ? { propKey: pk } : {}), ...(sceneCastRefs.length ? { sceneCastRefs: JSON.stringify(sceneCastRefs) } : {}), ...(customProps.length ? { filmCustomProps: JSON.stringify(customProps) } : {}), ...(who ? { sceneWho: JSON.stringify(who) } : {}), ...(tmpl?.lipSyncSinger ? { filmManner: mannerOf((seeds.treatment as { looks?: unknown }).looks, leadRef && sc?.singer ? sc.singer : artistName) } : {}) },
      { method: "post" }
    );
  };
  // DRAW ONE CHARACTER AGAIN — the ↻ on a face in a told story's "Starring" row. The maker does not like how
  // one of the story's own characters came out: a new portrait is drawn, and every scene that names them is
  // drawn again from it. Nobody else changes, no other scene is touched, no word is rewritten.
  const recastCharacter = (name: string) => {
    if (!seeds || !narrated || recasting || rerollingScene !== null) return;
    const entry = (seeds.treatment.cast || []).find((e) => entryName(e).trim().toLowerCase() === name.trim().toLowerCase());
    const theirs = entry ? seeds.treatment.scenes.map((s, i) => (namedIn(entryName(entry), s?.visual || "") ? i : -1)).filter((i) => i >= 0) : [];
    setRecasting({ name, scenes: theirs });
    recastFetcher.submit(
      { intent: "recastStoryCharacter", template, filmMode: "narrated", filmAspect, filmTopic: topic, filmPlace, approvedTreatment: JSON.stringify(seeds.treatment), ...(pickedCast.length ? { filmCast: filmCastJson } : {}), castRef: seeds.castRef || "", castName: name },
      { method: "post" }
    );
  };
  useEffect(() => {
    const rd = recastFetcher.data;
    if (recastFetcher.state !== "idle" || !rd) return;
    if (rd.ok && Array.isArray(rd.scenes) && Array.isArray(rd.sceneImgs)) {
      const done = rd.scenes, imgs = rd.sceneImgs, nf = rd.sceneFaults || [], nc = rd.sceneChecks || [];
      const got = (j: number) => done.includes(j) && !!imgs[j];
      setSeeds((prev) => (prev ? { ...prev,
        ...(typeof rd.castRef === "string" && rd.castRef && Array.isArray(rd.castCards) ? { castRef: rd.castRef, castCards: rd.castCards } : {}),
        imgs: prev.imgs.map((u, j) => (got(j) ? imgs[j] : u)),
        faults: prev.imgs.map((_, j) => (got(j) ? nf[j] ?? null : (prev.faults || [])[j] ?? null)),
        checks: prev.imgs.map((_, j) => (got(j) ? nc[j] ?? null : (prev.checks || [])[j] ?? null)) } : prev));
    }
    setRecasting(null);
  }, [recastFetcher.state, recastFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  /** WHY a still is flagged, in two words — from what the check read off it (mv-cast.ts CastCheck). The
   *  flag used to say only "Worth a re-roll", with the reason in a tooltip a phone does not have. */
  const flagWhy = (i: number): string => {
    const c = ((seeds?.checks || [])[i] || null) as { seen?: boolean[]; twin?: boolean; twice?: boolean[]; extra?: boolean; outside?: boolean; lens?: string[]; grimy?: boolean; inset?: boolean; unclothed?: boolean; dressed?: boolean[]; odd?: boolean; mic?: string; bars?: boolean; panels?: boolean; who?: string[] } | null;
    if (!c) return t("Worth a re-roll");
    // (the heaviest fault first: somebody still unclothed after its goes and its one edit — story-picture.ts → UNCLOTHED_FAULT.
    //  Two short words: on a phone the flag is a third of the card, and "Someone unclothed" broke as "unclothe-d" in a mock)
    if (c.unclothed === true) return t("Needs clothes");
    // (…or a smaller picture pasted into a corner of it — the same fault to a viewer: story-picture.ts)
    if (c.panels === true || c.inset === true) return t("Split picture");
    // (a told story knows WHO it looked for: "Marta is missing")
    const gone = (c.seen || []).map((x, k) => (x === false ? (c.who || [])[k] || "" : "")).filter(Boolean);
    // (…a short name: the flag sits on a third of a phone-wide card, and a long one filled half the picture)
    if (gone.length === 1 && gone[0].length <= 16 && (c.seen || []).filter((x) => x === false).length === 1) return t("{name} is missing", { name: gone[0] });
    if ((c.seen || []).some((x) => x === false)) return t("Missing someone");
    // (a told story's own looks — story-picture.ts: whoever looks out drawn standing outside with it, somebody
    //  its words do not put there, somebody drawn twice)
    if (c.outside === true) return t("Standing outside");
    if (c.extra === true) return t("A stranger in it");
    if (c.twin === true || (c.twice || []).some((x) => x === true)) return t("Someone doubled");
    if (Array.isArray(c.lens) && c.lens.length) return t("Staring at camera");
    if (c.grimy === true) return t("Looks run-down");
    // (a night scene that still reads as day after its goes — story-picture.ts → NOT_NIGHT_FAULT)
    if ((c as { notNight?: boolean }).notNight === true) return t("Should be night");
    if ((c.dressed || []).some((x) => x === false)) return t("Wrong clothes");
    if (c.odd === true) return t("Looks impossible");
    if (c.bars === true) return t("Bars round the picture");
    if (c.mic && c.mic !== "none") return t("Stray microphone");
    return t("Worth a re-roll");
  };
  // Tap a scene still to inspect it big (lightbox).
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  useModalA11y<HTMLDivElement>(!!zoomImg, () => setZoomImg(null)); // (Escape closes the enlarged picture — review 2027-01-02; the ref is not attached: its tags stay as they are)
  // KEEP IN MY CAST: a character the story invented, opened in the character dialog (CharacterForge) with
  // the portrait the story drew — from the big view of that portrait.
  const [keep, setKeep] = useState<ForgeSeed | null>(null);
  // (a face the house's picker made or was handed: into the same dialog, to be kept in their cast)
  setKeepRef.current = (s) => setKeep({ img: s.img, name: s.name, look: s.look, ...keepGuess(s.look) });
  // THE CAST ID CARD in every picker where a face is chosen (the story's cast, the music video's star and
  // co-stars, a scene's "add to this scene", the acted film's roster): with a mouse it floats beside the
  // face pointed at, as in the Presenters section; with a finger, HOLD a face and it opens as a sheet
  // with one button that picks them. A tap still picks, exactly as before. ONE hook for all four, and ONE
  // layer (<CastPeek>, below the page) — each picker says, per face, what picking them does (`peekOn`).
  // Never over the enlarged scene still.
  const peek = useCastPeek(!zoomImg);
  const peekTargets: Record<string, PeekTarget> = {};
  const peekOn = (key: string, r: RosterFace | undefined, picked: boolean, pick: () => void, disabled = false) => {
    if (!r?.card) return undefined; // a face the shop made, or an uploaded photo: no card — as before
    peekTargets[key] = { r, picked, pick, disabled };
    return peek.bind(key);
  };
  // (a picker that keeps its faces by picture — a scene's cast — finds who they are in the roster)
  const faceOfImg = (img: string): RosterFace | undefined => (img ? d.roster.find((r) => r.img === img) : undefined);
  // …and how a finger learns it: one quiet line under the first picker of each flow, on a touch screen
  // only (the page's CSS shows it where nothing hovers)
  const peekHint = <p className="fs-peek-hint">{t("Hold a face to see their card.")}</p>;
  // Per-scene PROP edit (post-creation): STAGE a prop in a draft (no auto-regen), then an explicit
  // "Regenerate this scene" CTA re-rolls just that scene with it.
  const [scenePropPick, setScenePropPick] = useState<number | null>(null);
  const [scenePropDraft, setScenePropDraft] = useState<string>("");
  /* EDIT THIS SCENE, IN WORDS (the owner, 2027-01-02, of the cards' props button: "Props are still listed here. Need removed or replaced
   * with a describe an edit selector for scene"): the change is made to THE picture on the card — the same people, place and framing —
   * by the picture editor the storyboard already has (editFilmFrame). Free, like a re-roll; the picture that comes back is the one filmed. */
  const [sceneFixPick, setSceneFixPick] = useState<number | null>(null);
  const [sceneFixDraft, setSceneFixDraft] = useState("");
  const [sceneFixErr, setSceneFixErr] = useState("");
  // TAP-AGAIN, the app's own pattern, on the four taps that threw work away at once in a music video (review 2027-01-02): a scene's X
  // (a 25 px dot, and a removed scene also has the song sung again), "Draw every scene again", "Start over" and the stage's faces
  const [sceneArm, setSceneArm] = useState<number | null>(null);
  useEffect(() => { if (sceneArm === null) return; const id = window.setTimeout(() => setSceneArm(null), 3500); return () => window.clearTimeout(id); }, [sceneArm]);
  const [redrawArm, setRedrawArm] = useState(false);
  const [overArm, setOverArm] = useState(false);
  const sceneFixFetcher = useFetcher<{ frameUrl?: string; sceneIndex?: number; error?: string }>();
  const applySceneFix = (i: number) => {
    const cur = seeds?.imgs[i], say = sceneFixDraft.replace(/\s+/g, " ").trim().slice(0, 200);
    if (!seeds || !cur || !say || rerollingScene !== null) return;
    setSceneFixErr(""); setRerollErr(null); setRerollingScene(i);
    sceneFixFetcher.submit({ intent: "editFilmFrame", frameUrl: cur, edit: `${say}. Change only that: every face, the clothes, the place and the framing stay as they are.`, sceneIndex: String(i) }, { method: "post" });
  };
  useEffect(() => {
    const fd = sceneFixFetcher.data;
    if (sceneFixFetcher.state !== "idle" || !fd) return;
    if (fd.frameUrl && typeof fd.sceneIndex === "number") {
      const idx = fd.sceneIndex, nimg = fd.frameUrl;
      setSeeds((prev) => (prev ? { ...prev, imgs: prev.imgs.map((u, j) => (j === idx ? nimg : u)), faults: prev.imgs.map((_, j) => (j === idx ? null : (prev.faults || [])[j] ?? null)), checks: prev.imgs.map((_, j) => (j === idx ? null : (prev.checks || [])[j] ?? null)) } : prev));
      setSceneFixPick(null); setSceneFixDraft("");
    } else setSceneFixErr(fd.error || "Couldn't apply that edit — try rewording it.");
    setRerollingScene(null);
  }, [sceneFixFetcher.state, sceneFixFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  // THE MAKING SCREEN: the page becomes it the moment a music video is sent ("it can't be this")
  const [makingOpen, setMakingOpen] = useState(false);
  useEffect(() => { if (actionData?.ok && tmpl?.lipSyncSinger) setMakingOpen(true); }, [actionData]); // eslint-disable-line react-hooks/exhaustive-deps
  // THE MAKING SCREEN KNOWS WHEN THE VIDEO LANDS (the rock walk, 2027-01-02: it still said "Now filming… about 10–15 min" after the
  // video was in the Archive — it had taken five). The make answers with its job; the page asks how that job stands (the question
  // a quick clip asks — shortStatus, the shop's own jobs only) and the screen becomes the video, ready to play.
  const madeJob = tmpl?.lipSyncSinger ? ((actionData as unknown as { jobId?: string } | undefined)?.jobId || "") : "";
  const [madeVideo, setMadeVideo] = useState<{ job: string; url?: string } | null>(null);
  useEffect(() => {
    if (!madeJob) return;
    let alive = true, timer = 0, asked = 0;
    const look = async () => {
      asked += 1;
      try {
        const fd = new FormData(); fd.append("intent", "shortStatus"); fd.append("jobId", madeJob);
        const r = await fetch("/web/film?_data=routes%2Fweb.film", { method: "POST", body: fd, credentials: "include" });
        const j = (await r.json()) as { done?: boolean; url?: string; failed?: boolean; gone?: boolean };
        if (!alive) return;
        if (j.done && j.url) { setMadeVideo({ job: madeJob, url: j.url }); return; }
        if (j.failed) { setMadeVideo({ job: madeJob }); return; }
        if (j.gone) return;
      } catch { /* ask again */ }
      if (alive && asked < 240) timer = window.setTimeout(look, 12_000);
    };
    timer = window.setTimeout(look, 20_000);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [madeJob]);
  const madeNow = madeVideo && madeVideo.job === madeJob ? madeVideo : null;
  // (one that stopped can be made again: the make button comes back, and the next press is a film of its own — a new filmNonce)
  const madeFailed = !!madeNow && !madeNow.url;
  useEffect(() => {
    if (sceneCastPick === null && scenePropPick === null) return;
    const el = typeof document !== "undefined" ? document.querySelector(".mm-sc-drawer") : null;
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [sceneCastPick, scenePropPick]);
  const openScenePropPick = (i: number) => {
    if (scenePropPick === i) { setScenePropPick(null); return; }
    setSceneCastPick(null);
    setScenePropDraft(seeds?.propForScene[i] || "");
    setScenePropPick(i);
  };
  const confirmScenePropMv = (i: number) => {
    setSeeds((prev) => {
      if (!prev) return prev;
      const pf = { ...prev.propForScene };
      if (scenePropDraft) pf[i] = scenePropDraft; else delete pf[i];
      return { ...prev, propForScene: pf };
    });
    setScenePropPick(null);
    rerollScene(i, scenePropDraft);
  };
  useEffect(() => {
    const rd = rerollSceneFetcher.data;
    if (rerollSceneFetcher.state === "idle" && rd) {
      if (rd.ok && typeof rd.sceneIndex === "number" && rd.img) {
        const idx = rd.sceneIndex, nimg = rd.img, nf = rd.faults ?? null, nc = rd.check ?? null;
        // the scene's words, if the re-roll rewrote them for who is in it now: the card says what the picture shows
        const nv = typeof rd.visual === "string" && rd.visual.trim() ? rd.visual.trim().slice(0, 400) : null;
        // (a told story: a character first drawn in THIS scene has its portrait now — the cast is kept whole)
        const cast = typeof rd.castRef === "string" && rd.castRef && Array.isArray(rd.castCards) ? { castRef: rd.castRef, castCards: rd.castCards } : null;
        setSeeds((prev) => (prev ? { ...prev, ...(cast || {}),
          treatment: nv ? { ...prev.treatment, scenes: prev.treatment.scenes.map((s, j) => (j === idx ? { ...s, visual: nv } : s)) } : prev.treatment,
          imgs: prev.imgs.map((u, j) => (j === idx ? nimg : u)), faults: prev.imgs.map((_, j) => (j === idx ? nf : (prev.faults || [])[j] ?? null)), checks: prev.imgs.map((_, j) => (j === idx ? nc : (prev.checks || [])[j] ?? null)) } : prev));
      } else if (rd.error && tmpl?.lipSyncSinger) setRerollErr(typeof rd.sceneIndex === "number" ? rd.sceneIndex : rerollingScene);
      setRerollingScene(null);
    }
  }, [rerollSceneFetcher.state, rerollSceneFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  // Any setup change invalidates the preview — the stills would no longer match the new settings
  // (the artist too: a different face means the stills show the wrong person).
  // (…and the LOOK picked for anyone: the wardrobe is locked, so stills drawn in the old look would be rendered in it)
  // (NOT the idea box: what is typed there is used the next time the maker starts over — see `ideaChanged`)
  useEffect(() => { if (restoring.current) return; setSeeds(null); setCastForScene({}); setSceneCastPick(null); setSceneOutfits({}); }, [filmGenre, JSON.stringify(filmProps), scenes, songSource, filmSongUrl, artistPick, mvAspect, featKey, JSON.stringify(outfits), tmpl?.lipSyncSinger ? mvDress : ""]); // eslint-disable-line react-hooks/exhaustive-deps
  // (an acted film's approved frames too: they were drawn in the old shape, and were still sent as the shots' seeds)
  useEffect(() => { if (!tmpl?.lipSyncSinger) { setSeeds(null); setFrames([]); } }, [filmAspect]); // eslint-disable-line react-hooks/exhaustive-deps
  // Artist or cast CHANGED → clear the SCRIPT too so it re-writes with the picked names. Fixes the
  // "Kazon" AI-slop name persisting from a treatment that was written before the cast was set.
  // (…and so does who SINGS: a featured verse is written into the song)
  // (…but the STAR ALONE, with a song in hand, keeps the words and the song: onStar's `keeps`. The pictures are written again.)
  const castRest = `${castExtra.map((m) => m.img).join(",")}|${featKey}`, lastCastRest = useRef(castRest);
  useEffect(() => {
    const starOnly = lastCastRest.current === castRest; lastCastRest.current = castRest;
    if (restoring.current) return;
    if (starOnly && songRoom && songFirst && songJob.song && treatment) return;
    setTreatment(null);
  }, [artistPick, castExtra.map((m) => m.img).join(","), featKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // MUSIC VIDEO: a different idea is a different song. (Editing the idea cleared the stills but kept the
  // song, and "Make the scenes" then drew new pictures for the OLD song — "song already written".)
  // …but only while there are no pictures: once the scenes are drawn, the song and the storyboard both stay
  // (the note under the idea box says so) and "Start over" writes a new song from the new idea.
  useEffect(() => {
    if (restoring.current) return;
    // (the box filled with the starter a script was just written from is not a new idea — THE NUDGE COMES BACK)
    if (nudgeFilled.current !== null && topic === nudgeFilled.current) return;
    if (seeds || (treatment && !tmpl?.lipSyncSinger)) setIdeaChanged(true);
    else if (tmpl?.lipSyncSinger) setTreatment(null);
  }, [topic]); // eslint-disable-line react-hooks/exhaustive-deps
  // If the pictures then go another way (a new genre, a new star…), a music video's song goes with them —
  // it was written for the old idea — and the note has nothing left to be about.
  useEffect(() => {
    if (seeds || !ideaChanged) return;
    if (tmpl?.lipSyncSinger) setTreatment(null);
    if (tmpl?.lipSyncSinger || !treatment) setIdeaChanged(false);
  }, [!!seeds, !!treatment]); // eslint-disable-line react-hooks/exhaustive-deps
  // Click-to-edit the storyboard text — polish a scene's "what happens" or its words in place; the
  // render reads the edited treatment. Editing the VISUAL marks the still stale (re-roll to match).
  // Writes to the stills' snapshot once they exist, otherwise to the autopopulated story treatment.
  const editSceneText = (i: number, field: "visual" | "caption", value: string) => {
    if (seeds) {
      setSeeds((prev) => (prev ? { ...prev, treatment: { ...prev.treatment, scenes: prev.treatment.scenes.map((s, j) => (j === i ? { ...s, [field]: value } : s)) } } : prev));
    } else if (treatment) {
      setTreatment({ ...treatment, scenes: treatment.scenes.map((s, j) => (j === i ? { ...s, [field]: value } : s)) });
    }
  };
  // A STILL PICTURE'S OWN CAMERA (CameraPick on the storyboard, 2026-11-26): kept ON its scene, so it goes where the
  // scene goes (a scene removed takes its camera with it) and rides the approved story to the cut; null = the story's
  const setSceneCamera = (i: number, cam: StillCamera | null) => {
    const as = (s: Scene): Scene => { if (cam) return { ...s, camera: cam }; const { camera: _drop, ...rest } = s; return rest; };
    if (seeds) setSeeds((prev) => (prev ? { ...prev, treatment: { ...prev.treatment, scenes: prev.treatment.scenes.map((s, j) => (j === i ? as(s) : s)) } } : prev));
    else if (treatment) setTreatment({ ...treatment, scenes: treatment.scenes.map((s, j) => (j === i ? as(s) : s)) });
  };
  // (its row opens under the picture's card, and is brought into view on a phone)
  useEffect(() => {
    if (camPick === null) return;
    const el = typeof document !== "undefined" ? document.querySelector(".mm-cam-drawer") : null;
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [camPick]);
  // (…and it closes when a scene is added or taken away: the row is a picture's, and the pictures have moved)
  useEffect(() => { setCamPick(null); }, [seeds?.treatment.scenes.length]);
  // Each scene is a PERFORMANCE shot (the artist sings, lip-synced) or a CUT SCENE / b-roll (cars,
  // props, dancing — no lip-sync). The default is the director's cadence the pipeline films by — ONE
  // function for both (mv-pace.ts defaultRole): a short video leads with the performance, a longer one
  // intercuts. The song writer now sets each scene's kind as it writes; the merchant can flip any scene.
  const defaultSceneRole = (i: number, n: number): "perform" | "broll" => defaultRole(i, n, mvSceneSec);
  const sceneKind = (sc: Scene, i: number, n: number): "perform" | "broll" => sc?.kind || defaultSceneRole(i, n);
  const setSceneKind = (i: number, kind: "perform" | "broll") => {
    // a scene that becomes a CUT SCENE is nobody's to sing: a co-star is heard only while they are seen
    // singing (mv-feature.ts voiceWindows), so the mark that made it theirs goes with the performance
    const as = (s: Scene): Scene => { if (kind === "perform") return { ...s, kind }; const { singer: _drop, ...rest } = s; return { ...rest, kind }; };
    if (seeds) setSeeds((prev) => (prev ? { ...prev, treatment: { ...prev.treatment, scenes: prev.treatment.scenes.map((s, j) => (j === i ? as(s) : s)) } } : prev));
    else if (treatment) setTreatment({ ...treatment, scenes: treatment.scenes.map((s, j) => (j === i ? as(s) : s)) });
  };
  // ---- Per-scene CO-STAR cast (owner edit) ---------------------------------
  // The default (mv-cast.ts defaultCostars — the SAME function the render uses when no cast is sent):
  // the artist leads every performance with EVERY picked co-star beside them, dancing; a cut scene has
  // the co-stars its words name, the dance cut scene has them all, and any other cut scene is the
  // artist's or the scenery's. (It used to put ONE co-star, in rotation, in each performance — so a
  // short video could never show the second: the tester's "they only show one back character".)
  // Owner overrides (castForScene) win.
  // A FEATURED VERSE changes one thing here: a PERFORMANCE in a co-star's own verse is LED by that
  // co-star (it is their voice, so their mouth), and by default they have the shot to themselves.
  const castNamesAll = castExtra.map((m) => m.name || "");
  /** The co-star (their picture) who leads scene i — a performance in their own verse — or "" for the artist. */
  const sceneLeadImg = (sc: Scene | undefined, i: number, n: number): string => {
    if (!sc || !castExtra.length || sceneKind(sc, i, n) !== "perform") return "";
    const k = singerOf(sc, castNamesAll);
    return k >= 0 ? castExtra[k]?.img || "" : "";
  };
  const costarsByDefault = (sc: Scene, i: number, n: number): string[] => {
    if (!castExtra.length) return [];
    const role = sceneKind(sc, i, n);
    return sceneCast({ scene: sc, role, slot: shotSlot(role, i), names: castNamesAll }).others.map((w) => (w < 0 ? artistPick : castExtra[w]?.img)).filter(Boolean);
  };
  const defaultSceneCostars = (scenesArr: Scene[], i: number): string[] => costarsByDefault(scenesArr[i], i, scenesArr.length);
  /** The same scene, sung by `name` (a co-star's name, or "" for the artist). */
  const sungBy = (s: Scene, name: string): Scene => { const { singer: _drop, ...rest } = s; return name ? { ...rest, singer: name } : rest; };
  /** Whose scene i is as it stands: the co-star's name, or "" for the artist. */
  const sceneSingerName = (sc: Scene | undefined, i: number, n: number): string => { const img = sceneLeadImg(sc, i, n); return img ? (castExtra.find((m) => m.img === img)?.name || "").trim() : ""; };
  /** Scene i as the OPEN EDITOR has it — sung by whoever is staged to sing it. */
  const draftScene = (scenesArr: Scene[], i: number): Scene => (sceneCastPick === i && scenesArr[i] ? sungBy(scenesArr[i], sceneSingerDraft) : scenesArr[i]);
  /** STAGE who sings scene i (a co-star's name, or "" for the artist) — nothing is drawn until
   *  "Regenerate scene". Whoever now leads is not also "beside" themselves, and a verse of one's own is
   *  a shot of one's own until people are added: the default the song's own featured verse gets
   *  (mv-cast.ts sceneCast). It used to be a row of pills that drew the scene again at once and closed
   *  the editor — throwing away an outfit picked in it a moment before. */
  const stageSceneSinger = (i: number, name: string) => {
    if (!seeds) return;
    setSceneSingerDraft(name);
    setSceneCastDraft(costarsByDefault(sungBy(seeds.treatment.scenes[i], name), i, seeds.treatment.scenes.length));
  };
  /** The name that hands a scene to this co-star — "" unless they have a voice of their own AND the
   *  name leads back to them (a scene is given by NAME: with two co-stars of one name it would go to
   *  the first, so the second is not offered a mic that would light someone else's row). */
  const micNameOf = (img: string): string => {
    const m = singable.find((x) => x.img === img);
    const name = (m?.name || "").trim();
    return m && castExtra[singerOf({ singer: name }, castNamesAll)]?.img === img ? name : "";
  };
  const sceneCostars = (scenesArr: Scene[], i: number): string[] => castForScene[i] ?? defaultSceneCostars(scenesArr, i);
  // The whole scene→co-stars map (defaults + overrides) — what the preview + the render receive.
  const resolveCastMap = (scenesArr: Scene[]): Record<number, string[]> => {
    const m: Record<number, string[]> = {};
    scenesArr.forEach((_, i) => { m[i] = sceneCostars(scenesArr, i); });
    return m;
  };
  // A co-star's source img → its styled ref (index-aligned: castExtra[k] ↔ seeds.castRefs[k]). A member
  // added AFTER the preview has no styled ref yet — fall back to their raw face so the re-roll still
  // composes them (the full GENERATE re-styles every member, so the final video is consistent).
  const costarImgToRef = (img: string): string | null => {
    const k = castExtra.findIndex((m) => m.img === img);
    if (k >= 0 && seeds?.castRefs?.[k]) return seeds.castRefs[k];
    return img || null;
  };
  const castMemberName = (img: string): string => (img === artistPick ? artistName : (castExtra.find((m) => m.img === img)?.name || ""));
  const openSceneCastPick = (i: number) => {
    if (sceneCastPick === i) { setSceneCastPick(null); return; }
    setScenePropPick(null); setSceneFixPick(null);
    setSceneWearDraft({ ...(sceneOutfits[i] || {}) }); setSceneWearText({}); setSceneWearNewFor(null);
    setSceneCastDraft(seeds ? sceneCostars(seeds.treatment.scenes, i) : []);
    setSceneSingerDraft(seeds ? sceneSingerName(seeds.treatment.scenes[i], i, seeds.treatment.scenes.length) : "");
    setSceneCastPick(i);
  };
  // (a scene holds whoever leads it and MAX_COSTARS more. A full one is not changed by adding: it used to
  //  push the first co-star out, unasked, to let a third in — the editor says it is full instead)
  const toggleSceneCastDraft = (img: string) => setSceneCastDraft((prev) => (prev.includes(img) ? prev.filter((x) => x !== img) : prev.length >= MAX_COSTARS ? prev : [...prev, img]));
  // ONE button for the whole editor: who SINGS the scene, who is in it AND what each of them wears in it
  // (staged, then drawn once). Only people who are in the scene keep an outfit of their own for it.
  const confirmSceneCastMv = (i: number) => {
    if (!seeds) return;
    const scenesArr = seeds.treatment.scenes;
    const inScene = new Set(sceneDraftPeople(scenesArr, i));
    const wear: Record<string, string> = {};
    for (const k of Object.keys(sceneWearDraft)) if (inScene.has(k)) wear[k] = sceneWearDraft[k];
    // a new singer is written into the scene itself: the name rides with the song and the render
    const singer = sceneSingerDraft;
    const newSinger = singer !== sceneSingerName(scenesArr[i], i, scenesArr.length);
    if (newSinger) setSeeds((prev) => (prev ? { ...prev, treatment: { ...prev.treatment, scenes: prev.treatment.scenes.map((s, j) => (j === i ? sungBy(s, singer) : s)) } } : prev));
    setCastForScene((prev) => ({ ...prev, [i]: sceneCastDraft }));
    setSceneOutfits((prev) => { const n = { ...prev }; if (Object.keys(wear).length) n[i] = wear; else delete n[i]; return n; });
    setSceneCastPick(null);
    // THE WORDS FOLLOW THE CAST: who is in the scene now, by name. The scene's words are rewritten for
    // them before it is drawn (they used to stay "OMAR sings … VALENTINA dancing beside him" under a
    // picture of KEIKO — and the picture model drew the VALENTINA it was told about; mv-recast.ts).
    const who = { names: [artistName, ...castNamesAll].map((n) => (n || "").trim()).filter(Boolean), lead: singer || (artistName || "").trim(), wasLead: sceneSingerName(scenesArr[i], i, scenesArr.length) || (artistName || "").trim(), beside: sceneCastDraft.map((img) => castMemberName(img).trim()).filter(Boolean) };
    rerollScene(i, undefined, sceneCastDraft, newSinger ? singer : undefined, wear, who);
  };
  // ---- Wardrobe (owner edit) ------------------------------------------------
  // Folded INTO the avatar picker: select an avatar → an outfit slider opens under it (presets + your
  // SAVED generated outfits, which persist). Picking a preset/describing GENERATES the SAME avatar in
  // that outfit (identity locked) and saves it as a style; the chosen outfit also rides the render as a
  // description. You can still change it per-scene below.
  const OUTFIT_PRESETS: Array<{ k: string; label: string; desc: string }> = [
    { k: "suit", label: "Sharp suit", desc: "a sharp tailored suit" },
    { k: "street", label: "Streetwear", desc: "stylish modern streetwear" },
    { k: "glam", label: "Glam stage", desc: "a glamorous sequined stage outfit" },
    { k: "casual", label: "Casual", desc: "relaxed casual everyday clothes" },
    { k: "western", label: "Western", desc: "western country attire with denim and boots" },
    { k: "leather", label: "Leather", desc: "an edgy black leather jacket look" },
    { k: "allwhite", label: "All white", desc: "a clean all-white designer outfit" },
    { k: "formal", label: "Formal", desc: "elegant formal evening wear" },
  ];
  const styleFor = (img: string, desc: string): string | undefined => (outfitStyles[img] || []).find((s) => s.desc === desc)?.img;
  /** WHO a picture is, as the roster knows them ("" for a face that is not a presenter) — a look made
   *  for a presenter is kept on them (avatar-looks.ts). */
  const rosterIdOf = (img: string): string => d.roster.find((r) => r.img === img)?.id || "";
  // Select an outfit for an avatar (sets the render desc) and GENERATE it if not already saved. Clearing
  // returns to their own look. A generated outfit is appended to outfitStyles[img] so it stays saved.
  const applyOutfit = (img: string, desc: string) => {
    setOutfits((p) => { const n = { ...p }; if (desc) n[img] = desc; else delete n[img]; return n; });
    if (!desc) return;
    if (styleFor(img, desc)) return; // already generated + saved — selecting is enough
    setOutfitDrafts((d) => ({ ...d, [img]: "" }));
    setOutfitBusyFor({ img, desc });
    outfitFetcher.submit({ intent: "styleOutfit", outfitImg: img, outfitDesc: desc, outfitAvatarId: rosterIdOf(img) }, { method: "post" });
  };
  useEffect(() => {
    const r = outfitFetcher.data;
    if (outfitFetcher.state === "idle" && r && outfitBusyFor) {
      const { img, desc } = outfitBusyFor;
      if (r.img) { const im = r.img; setOutfitStyles((p) => ({ ...p, [img]: [...(p[img] || []).filter((s) => s.desc !== desc), { desc, img: im }] })); }
      if (r.img && sceneCastPick !== null) setSceneWearDraft((dd) => ({ ...dd, [img]: desc }));
      setOutfitBusyFor(null);
    }
  }, [outfitFetcher.state, outfitFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  // The face to SHOW for an avatar — the thumbnail of its selected outfit if generated, else the original.
  const avatarFace = (img: string): string => styleFor(img, outfits[img] || "") || img;
  // THE WARDROBE IS LOCKED: the approved PICTURE of each picked outfit rides with its description, and
  // the cast is styled from it — the look that was tapped is the look that is worn, in every scene.
  const outfitImgs: Record<string, string> = {};
  for (const img of Object.keys(outfits)) { const pic = styleFor(img, outfits[img]); if (pic) outfitImgs[img] = pic; }
  // ---- PER-SCENE WARDROBE ------------------------------------------------------------------------
  // The owner, 2026-11-22: "need to make per scene outfit editable on the seed revision system before
  // final video generate cta" — and then: "leave the wardrobe stuff inside of the avatar edit option
  // (bundled them) no extra button". So it lives in the scene's CAST editor: who is in the scene, and
  // under them what each one wears in it. The wardrobe is locked for the whole video (above); here ONE
  // scene can break from it — a deliberate change of look, the way a real video has them. A scene is
  // drawn from each person's reference picture, so a scene's outfit is simply a different picture of
  // them: their own (Own look) or the saved picture of an outfit. Nothing else about the scene changes.
  const sceneWearOf = (i: number, img: string, draft?: Record<string, string>): string | undefined => (draft ?? sceneOutfits[i] ?? {})[img];
  /** The picture of a cast member a scene is drawn from: `videoRef` (their look for the whole video)
   *  unless this scene has an outfit of its own for them. */
  const sceneRefOf = (i: number, img: string, videoRef: string | null, draft?: Record<string, string>): string | null => {
    const w = sceneWearOf(i, img, draft);
    if (w === undefined) return videoRef;
    if (w === "") return img;
    return styleFor(img, w) || videoRef;
  };
  /** The face to show for them on a scene's card. */
  const sceneFace = (i: number, img: string): string => { const w = sceneWearOf(i, img); return w === undefined ? avatarFace(img) : w === "" ? img : (styleFor(img, w) || avatarFace(img)); };
  /** Who is in the scene AS THE EDITOR HAS IT NOW and has a picture to dress: whoever leads it, then
   *  whoever has been put beside them (the draft — so a co-star just added can be dressed at once). */
  const sceneDraftPeople = (scenesArr: Scene[], i: number): string[] => {
    const lead = sceneLeadImg(draftScene(scenesArr, i), i, scenesArr.length) || artistPick;
    return [...new Set([lead, ...sceneCastDraft].filter((x): x is string => !!x))];
  };
  const sceneWearChanged = (i: number): boolean => !!sceneOutfits[i] && Object.keys(sceneOutfits[i]).length > 0;
  const setWearDraft = (img: string, v: string | undefined) => setSceneWearDraft((d) => { const n = { ...d }; if (v === undefined) delete n[img]; else n[img] = v; return n; });
  // A NEW outfit made from a scene: generated and saved beside their other looks (it does NOT become
  // their look for the whole video), then picked for this scene.
  const makeSceneOutfit = (img: string, desc: string) => {
    const dsc = desc.replace(/\s+/g, " ").trim().slice(0, 160);
    if (!dsc || outfitBusyFor) return;
    setSceneWearText((d) => ({ ...d, [img]: "" }));
    setSceneWearNewFor(null);
    if (styleFor(img, dsc)) { setWearDraft(img, dsc); return; }
    setOutfitBusyFor({ img, desc: dsc });
    outfitFetcher.submit({ intent: "styleOutfit", outfitImg: img, outfitDesc: dsc, outfitAvatarId: rosterIdOf(img) }, { method: "post" });
  };
  const reindexWear = (m: Record<number, Record<string, string>>, removed: number): Record<number, Record<string, string>> => {
    const out: Record<number, Record<string, string>> = {};
    Object.keys(m).forEach((k) => { const n = +k; if (n < removed) out[n] = m[n]; else if (n > removed) out[n - 1] = m[n]; });
    return out;
  };
  const presetLabel = (desc: string): string | undefined => OUTFIT_PRESETS.find((o) => o.desc === desc)?.label;
  // The outfit SLIDER (opens under the selected avatar). SAVED looks (Own look + generated outfits, big
  // thumbnails side by side) on top; the preset "suggestions" below are just hints to generate (each
  // moves up into the saved row once made); a describe-your-own "Make it" row at the bottom.
  const outfitSlider = (img: string, name: string) => {
    const cur = outfits[img] || "";
    const draft = outfitDrafts[img] || "";
    const busyDesc = outfitBusyFor && outfitBusyFor.img === img ? outfitBusyFor.desc : null;
    const saved = outfitStyles[img] || [];
    const suggestions = OUTFIT_PRESETS.filter((o) => !saved.some((s) => s.desc === o.desc) && o.desc !== busyDesc);
    const look = (faceUrl: string, desc: string, label: string, own: boolean) => {
      const on = own ? !cur : cur === desc;
      return (
        <button type="button" key={own ? "own" : desc} className={`mm-wd2-look${on ? " on" : ""}`} onClick={() => applyOutfit(img, own ? "" : desc)} disabled={!!busyDesc} title={label}>
          <span className="mm-wd2-lookimg"><img src={faceUrl} alt="" />{on && <span className="mm-wd2-lookchk" aria-hidden="true"><Ico n="check" size={12} /></span>}</span>
          <span className="mm-wd2-lookname">{label}</span>
        </button>
      );
    };
    return (
      <div className="mm-wd2">
        <div className="mm-wd2-h"><Ico n="shirt" size={13} /> {t("{name}'s wardrobe", { name })}</div>
        <div className="mm-wd2-hint">{t("Tap a look to use it. Tap a suggestion to generate it — it saves here beside the others. Or describe your own below.")}</div>
        <div className="mm-wd2-lock"><Ico n="lock" size={11} /> {t("The look you pick is what they wear in every scene.")}</div>
        <div className="mm-wd2-saved">
          {look(img, "", t("Own look"), true)}
          {saved.map((s) => look(s.img, s.desc, presetLabel(s.desc) ? t(presetLabel(s.desc) as string) : (s.desc.length > 18 ? s.desc.slice(0, 18) + "…" : s.desc), false))}
          {busyDesc && (
            <span className="mm-wd2-look is-making" aria-live="polite">
              <span className="mm-wd2-lookimg wb-cookimg mm-wd2-cook"><span className="wb-bufwrap"><span className="wb-spin" /></span></span>
              <span className="mm-wd2-lookname">{presetLabel(busyDesc) ? t(presetLabel(busyDesc) as string) : t("Making…")}</span>
            </span>
          )}
        </div>
        {suggestions.length > 0 && (
          <div className="mm-wd2-sugs">
            <span className="mm-wd2-sugl">{t("Suggestions")}</span>
            {suggestions.map((o) => (
              <button type="button" key={o.k} className="mm-wd2-sug" onClick={() => applyOutfit(img, o.desc)} disabled={!!busyDesc}>+ {t(o.label)}</button>
            ))}
          </div>
        )}
        <div className="mm-wd2-make">
          <input className="mm-wardrobe-input" value={draft} onChange={(e) => setOutfitDrafts((d) => ({ ...d, [img]: e.target.value }))} placeholder={t("Describe an outfit — a red sequin dress, a varsity jacket…")} maxLength={160} onKeyDown={(e) => { if (e.key === "Enter" && draft.trim()) { e.preventDefault(); applyOutfit(img, draft.trim()); } }} aria-label={t("Describe an outfit for {name}", { name })} />
          <button type="button" className="mm-wd2-gen" onClick={() => draft.trim() && applyOutfit(img, draft.trim())} disabled={!draft.trim() || !!busyDesc}><Ico n="wand" size={13} /> {t("Make it")}</button>
        </div>
      </div>
    );
  };
  // Add / reorder / delete scenes in the pre-editor. Structural edits keep the stills (imgs) and the
  // per-scene prop map index-aligned to the scenes array, so nothing shifts out from under a still.
  const structEditScenes = (fn: (cur: { scenes: Scene[]; imgs: (string | null)[]; prop: Record<number, string> }) => { scenes: Scene[]; imgs: (string | null)[]; prop: Record<number, string> }) => {
    // Adding / removing / reordering shifts scene indices — the per-scene cast overrides (keyed by
    // index) would misalign, so clear them back to the intelligent default rather than mismatch faces.
    setCastForScene({}); setSceneCastPick(null); setScenePropPick(null); setSceneFixPick(null); setSceneFixDraft(""); setSceneFixErr("");
    if (seeds) {
      setSeeds((prev) => {
        if (!prev) return prev;
        const r = fn({ scenes: prev.treatment.scenes, imgs: prev.imgs, prop: prev.propForScene });
        return { ...prev, treatment: { ...prev.treatment, scenes: r.scenes }, imgs: r.imgs, propForScene: r.prop };
      });
    } else if (treatment) {
      const r = fn({ scenes: treatment.scenes, imgs: [], prop: {} });
      setTreatment({ ...treatment, scenes: r.scenes });
    }
  };
  const reindexProp = (prop: Record<number, string>, removed: number) => {
    const out: Record<number, string> = {};
    Object.keys(prop).forEach((k) => { const n = +k; if (n < removed) out[n] = prop[n]; else if (n > removed) out[n - 1] = prop[n]; });
    return out;
  };
  const sbAddScene = () => structEditScenes(({ scenes, imgs, prop }) => ({ scenes: [...scenes, { visual: "", caption: "", kind: "broll" }], imgs: [...imgs, null], prop }));
  const sbRemoveScene = (i: number) => {
    setRerollErr(null);
    setSceneOutfits((prev) => reindexWear(prev, i));
    structEditScenes(({ scenes, imgs, prop }) => ({ scenes: scenes.filter((_, j) => j !== i), imgs: imgs.filter((_, j) => j !== i), prop: reindexProp(prop, i) }));
  };

  // The storyboard: ONE collapsed button → a swipeable filmstrip of the actual scene stills (each
  // re-rollable, text click-to-edit), so you approve what will render before paying. Reused by BOTH
  // the Music Video card-builder and the film flow — one row, so it never turns a page into a doom-scroll.
  // The Make-the-scenes button (Music Video): one button that writes the song AND builds the scenes.
  // Lives in the final "make & generate" card, next to Generate — not floating in the filmstrip.
  // Loading as a PROCESS (not an all-at-once "sketching"): a determinate bar + "scene N of M" + ETA
  // that advances while the stills render, so the wait reads like Archive loading, with an end in sight.
  const [seedPct, setSeedPct] = useState(0);
  // How long the stills take, roughly: dressing the cast for the genre first (the star, and the co-stars
  // beside them — measured on the live site at about half a minute), then three scenes at a time; a scene
  // with co-stars in it is drawn AND checked, and sometimes drawn again. (It said "about 3s left" for a
  // minute and a half on the first storyboard with two co-stars.)
  // MEASURED on the live site, 2026-11-21/22: six scenes with two co-stars ≈ 90 s; twenty-four upright
  // scenes of one artist ≈ 230 s (the upright picture is the slower, sharper kind: ~25 s a wave of three).
  const mvCast = !!tmpl?.lipSyncSinger && castExtra.length > 0;
  // (a told story: its cast's portraits first, then four pictures at a time, each drawn AND looked at —
  //  measured on the live site 2026-11-23: six scenes with two characters ≈ 45 s, with three ≈ 70 s)
  const seedWaveSec = narrated ? 24 : !tmpl?.lipSyncSinger ? 9 : mvCast ? 27 : mvAspect === "9:16" ? 25 : 12;
  const seedEstSec = Math.max(14, (tmpl?.lipSyncSinger ? (mvCast ? 30 : artistPick ? 25 : 12) : narrated ? 15 : 0) + Math.ceil(scenes / (narrated ? 4 : 3)) * seedWaveSec);
  useEffect(() => {
    if (!seedBusy) { setSeedPct(0); return; }
    const estMs = seedEstSec * 1000;
    const start = Date.now();
    const id = window.setInterval(() => {
      const el = Date.now() - start;
      setSeedPct(Math.min(92, (1 - Math.exp(-el / (estMs * 0.6))) * 100));
    }, 350);
    return () => window.clearInterval(id);
  }, [seedBusy, scenes, seedEstSec]);
  const seedProgressUI = () => {
    const estSec = seedEstSec;
    const cur = Math.min(scenes, Math.floor((seedPct / 100) * scenes) + 1);
    const left = Math.max(3, Math.ceil((1 - seedPct / 100) * estSec));
    return (
      <div className="mm-sb-prog" role="status" aria-live="polite">
        <div className="mm-sb-prog-top"><span><span className="mm-sb-prog-spin" aria-hidden="true" /> {t("Drawing your scenes")}</span><span className="mm-sb-prog-eta">{t("about {n}s left", { n: left })}</span></div>
        <div className="mm-sb-prog-track"><div className="mm-sb-prog-fill" style={{ width: `${Math.round(seedPct)}%` }} /></div>
        <div className="mm-sb-prog-step">{t("Scene {cur} of {total} · rendering…", { cur, total: scenes })}</div>
      </div>
    );
  };
  const makeBtn = () => {
    const hasStills = !!seeds;
    const busy = writing || seedBusy || chainToScenes;
    // (the owner 12-17, a told film: "The writing your story still looks pretty not good" — the same writers' room as Acted)
    if (writing && !tmpl?.lipSyncSinger) return <WritersRoom t={t} scary={tmpl?.key === "horror"} writing onWrite={makeStoryboard} error={null} />;
    return (<>
      <button type="button" className="mm-preview-btn" onClick={() => { if (tmpl?.lipSyncSinger && hasStills && !overArm) { setOverArm(true); window.setTimeout(() => setOverArm(false), 3500); return; } setOverArm(false); makeStoryboard(); }} disabled={busy || !d.hasPlan}>
        {busy ? (writing ? <>… {tmpl?.lipSyncSinger ? t("Writing your song") : t("Writing your story")}</> : <>… {tmpl?.lipSyncSinger ? t("Building the scenes") : t("Drawing the scenes")}</>)
          : hasStills && overArm ? t("Tap again to start over")
          : hasStills ? <><Ico n="refresh" size={13} /> {tmpl?.lipSyncSinger ? (songSource === "upload" && filmSongUrl ? t("Start over — new scenes") : t("Start over — new song + scenes")) : t("Start over — a new story")}</>
          : tmpl?.lipSyncSinger ? <><Ico n="wand" size={14} /> {t("Make the scenes — free")}</>
          : <><Ico n="wand" size={14} /> {t("Write it and draw it — free")}</>}
      </button>
      {sceneSeedsFetcher.data?.error && <p className="fs-err">{sceneSeedsFetcher.data.error}</p>}
      {seedBusy && !hasStills && seedProgressUI()}
    </>);
  };
  // A BROUGHT SONG, PART BY PART: play scene i's own stretch of it (i × the scene's seconds), and stop at its end
  const hearScene = (i: number) => {
    if (!filmSongUrl || typeof Audio === "undefined") return;
    const a = (hearRef.current = hearRef.current || new Audio());
    if (hearStop.current) { clearTimeout(hearStop.current); hearStop.current = null; }
    const from = i * mvSceneSec;
    if (!a.paused && hearAt.current === i) { a.pause(); hearAt.current = -1; return; }
    if (a.src !== new URL(filmSongUrl, window.location.href).href) a.src = filmSongUrl;
    hearAt.current = i;
    const go = () => { try { a.currentTime = from; } catch { /* not seekable yet */ } void a.play().catch(() => {}); hearStop.current = setTimeout(() => { a.pause(); hearAt.current = -1; }, mvSceneSec * 1000); };
    if (a.readyState >= 1) go(); else a.addEventListener("loadedmetadata", go, { once: true });
  };
  const storyboard = (autofill = false, makeFn?: () => void, filmstripOnly = false) => {
    // AUTOPOPULATE (autofill flows, e.g. Music Video): the filmstrip fills from the STORY the moment
    // there's a treatment — each scene's "what happens" + words appear immediately (free, click-to-edit).
    // The STILLS fill in when you Preview; until then each frame is a placeholder. So the strip builds
    // itself from the story + song + artist you set, and you polish the words before spending on visuals.
    // Non-autofill flows keep their own story view and only reveal the filmstrip once stills exist.
    // filmstripOnly (Music Video) = render JUST the swipeable strip; the Make button lives in the gen card.
    const strip = seeds?.treatment || (autofill ? treatment : null);
    const hasStills = !!seeds;
    const busy = makeFn ? (writing || seedBusy || chainToScenes) : seedBusy;
    return (
    <div className="mm-storyboard">
      {zoomImg && typeof document !== "undefined" && createPortal(
        <div className="mm-lightbox" onClick={() => setZoomImg(null)} role="dialog" aria-label={t("Scene preview")}>
          <img src={zoomImg} alt="" onClick={(e) => e.stopPropagation()} />
          {(() => {
            // KEEP IN MY CAST: this picture is the portrait of one of the story's own characters
            const star = narrated ? (seeds?.castCards || []).find((c) => c.img === zoomImg) : undefined;
            return star ? (
              <button type="button" className="mm-lightbox-keep" onClick={(e) => { e.stopPropagation(); setKeep({ img: star.img, name: star.name, look: star.look, ...keepGuess(star.look) }); setZoomImg(null); }}>
                <Ico n="presenter" size={16} /> {t("Keep {name} in my cast", { name: star.name })}
              </button>
            ) : null;
          })()}
          <button type="button" className="mm-lightbox-x" onClick={() => setZoomImg(null)} aria-label={t("Close")}>✕</button>
        </div>,
        document.body,
      )}
      {!filmstripOnly && (<>
      <button type="button" className="mm-preview-btn" onClick={makeFn || previewScenes} disabled={busy || !d.hasPlan}>
        {busy ? (makeFn && writing ? <>… {t("Writing your song")}</> : <>… {t("Building the scenes")}</>)
          : hasStills ? <><Ico n="refresh" size={13} /> {makeFn ? (songSource === "upload" && filmSongUrl ? t("Start over — new scenes") : t("Start over — new song + scenes")) : t("Re-roll the scenes")}</>
          : strip ? <><Ico n="image" size={13} /> {t("Add the visuals — free")}</>
          : makeFn ? <><Ico n="wand" size={14} /> {t("Make the scenes — free")}</>
          : <><Ico n="film" size={13} /> {t("Preview the scenes — free")}</>}
      </button>
      {sceneSeedsFetcher.data?.error && <p className="fs-err">{sceneSeedsFetcher.data.error}</p>}
      {seedBusy && !hasStills && seedProgressUI()}
      </>)}
      {strip && (() => {
        const isMv = !!tmpl?.lipSyncSinger;
        return (
        <>
          <div className={`mm-sb-head${isMv ? " is-mv" : ""}`}><Ico n="check" size={13} /> {isMv
            ? t("Every scene of your video. Tap anything to change it.")
            : (hasStills
              ? t("Swipe through your story — this is exactly what renders. Re-roll any scene that's off, then Generate.")
              : t("Here's your story, scene by scene — tap any line to polish it. Add the visuals to see each scene come to life."))}{narrated && seeds ? <> {t("The narrator reads each scene's words over its picture.")}{d.storyMotion && pictures !== "still" ? <> {t("In the finished story every picture moves.")}</> : null}</> : null}</div>
          {/* THE SOURCES of a true format: every fact it was written from, and the page it was read on */}
          {narrated && (treatment?.tell?.facts || []).length > 0 && (
            <details className="mm-src">
              <summary><Ico n="check" size={13} /> {t("Written from {n} facts, each with its source", { n: (treatment?.tell?.facts || []).length })}</summary>
              <ol>{(treatment?.tell?.facts || []).map((f, k) => <li key={k}>{f.fact} <a href={f.url} target="_blank" rel="noreferrer nofollow">{f.source}</a></li>)}</ol>
            </details>
          )}
          {/* THE STORY'S CAST, the way a film opens on its stars: who the maker picked (their own pictures) and
              every character the story invented — each with the ONE portrait every scene it is in is drawn
              from (story-picture.ts). Tap a face to see it whole. */}
          {narrated && seeds && (() => {
            const own = seeds.castCards || [];
            const stars = [
              ...pickedCast.map((r) => ({ name: r.name, look: r.kind && r.kind !== "person" ? (r.look || "") : "", img: r.img })),
              ...own.filter((c) => !pickedCast.some((r) => nameTok(r.name) === nameTok(c.name))),
            ].filter((c) => c.name && c.img);
            // THE STORY'S PLACES (story-picture.ts): what it keeps coming back to, drawn ONCE as a design sheet
            // that every scene set there is drawn from — the same ferry in scene 1 and in scene 6
            const places = readCastToken(seeds.castRef).places;
            if (!stars.length && !places.length) return null;
            return (
              <div className="mm-stars">
                <div className="mm-stars-h"><b>{t("Starring")}</b>{recasting
                  ? <span role="status">{t("Drawing {name} again — the scenes they are in follow.", { name: recasting.name })}</span>
                  : (own.length > 0 || places.length > 0) && <span>{places.length > 0 && own.length === 0 ? t("It looks like this in every scene.") : t("They look like this in every scene.")}</span>}</div>
                {recastFetcher.state === "idle" && recastFetcher.data?.error && <p className="fs-err">{recastFetcher.data.error}</p>}
                <div className="mm-stars-row">
                  {stars.map((c, k) => {
                    // (one of the story's OWN characters can be drawn again — ↻, the scenes' own control; a
                    //  presenter the maker picked is who they are)
                    const mine = own.some((o) => o.name === c.name && o.img === c.img);
                    return (
                      <div key={`${c.name}|${c.img}`} className="mm-star" style={{ ["--i" as string]: k }}>
                        <button type="button" className="mm-star-pic" onClick={() => setZoomImg(c.img)} title={c.look ? `${c.name} — ${c.look}` : c.name}>
                          <img src={c.img} alt={c.name} loading="lazy" />
                          {recasting?.name === c.name && <span className="mm-sb-busy mm-sb-busy-rose"><span className="wb-bufwrap"><span className="wb-spin" /></span></span>}
                        </button>
                        {mine && <button type="button" className="mm-sb-reroll" onClick={() => recastCharacter(c.name)} disabled={!!recasting || rerollingScene !== null} title={t("Draw {name} again — the scenes they are in are drawn again too", { name: c.name })} aria-label={t("Draw {name} again", { name: c.name })}><Ico n="refresh" size={12} /></button>}
                        <span className="mm-star-nm">{c.name}</span>
                        {c.look ? <span className="mm-star-lk">{c.look}</span> : null}
                      </div>
                    );
                  })}
                  {places.map((p, k) => (
                    <div key={`place|${p.img}`} className="mm-star is-place" style={{ ["--i" as string]: stars.length + k }}>
                      <button type="button" className="mm-star-pic" onClick={() => setZoomImg(p.img)} title={`${p.name} — ${p.look}`}>
                        <img src={p.img} alt={p.name} loading="lazy" />
                        <span className="mm-star-tag"><Ico n="image" size={10} /> {t("Place")}</span>
                      </button>
                      <span className="mm-star-nm">{p.name.charAt(0).toUpperCase() + p.name.slice(1)}</span>
                      {p.look ? <span className="mm-star-lk">{p.look}</span> : null}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
          {/* Pre-editor: a vertical list of scene cards (not a cramped strip) — each with its still, an
              editable "what we see" + "words", and a Performance/Cut-scene type you can flip. */}
          <div className={`mm-sb-list${isMv ? " is-mv" : ""}${narrated ? " is-told" : ""}`}>
            {strip.scenes.map((sc, i) => {
              const u = seeds?.imgs[i] ?? null;
              const pk = seeds?.propForScene[i];
              const pl = pk ? ((d.props || []).find((pp) => pp.key === pk)?.label || customProps.find((c) => c.key === pk)?.label || pk) : "";
              const perform = !isMv || sceneKind(sc, i, strip.scenes.length) === "perform";
              // a featured verse: who leads this shot (a co-star, in their own performance) and whose
              // voice is heard over it
              const leadImg = isMv ? sceneLeadImg(sc, i, strip.scenes.length) : "";
              // …and as the OPEN EDITOR has it: a singer can be staged there before anything is drawn
              const draftLead = isMv && sceneCastPick === i ? sceneLeadImg(draftScene(strip.scenes, i), i, strip.scenes.length) : leadImg;
              // (there is a choice of singer only in a performance, and only with a co-star who has a voice)
              const canPickSinger = isMv && perform && singable.length > 0;
              // (a told story's pictures are looked at too: one kept with someone still missing is flagged)
              const flagged = (isMv || narrated) && !!seeds && ((seeds.faults || [])[i] || 0) > 0 && rerollingScene !== i;
              // one editor at a time, opened as a drawer that spans the whole row under this card
              const editing = isMv && !!seeds && (sceneCastPick === i || scenePropPick === i);
              return (
                <Fragment key={i}>
                <div className={`mm-sc${isMv ? (perform ? " is-perform" : " is-broll") : ""}${editing ? " is-editing" : ""}`} data-check={isMv && seeds && (seeds.checks || [])[i] != null ? JSON.stringify((seeds.checks || [])[i]) : undefined}>
                  <div className="mm-sc-frame" style={(isMv ? mvAspect : narrated ? filmAspect : "9:16") !== "9:16" ? { aspectRatio: (isMv ? mvAspect : filmAspect) === "16:9" ? "16 / 9" : "1 / 1" } : undefined}>
                    {u ? <img src={u} alt={t("Scene {n}", { n: i + 1 })} loading="lazy" className="mm-sc-zoomable" onClick={() => setZoomImg(u)} /> : isMv && seeds && (seeds.artistRef || seeds.castRef) && rerollingScene !== i ? <button type="button" className="mm-sc-empty" onClick={() => rerollScene(i)} disabled={!(sc?.visual || "").trim() || rerollingScene !== null}><Ico n="wand" size={18} />{t("Draw")}</button> : <span className="mm-sc-load wb-cookimg" aria-hidden="true"><span className="wb-bufwrap"><span className="wb-spin" /></span></span>}
                    {(rerollingScene === i || !!recasting?.scenes.includes(i)) && <span className="mm-sb-busy mm-sb-busy-rose"><span className="wb-bufwrap"><span className="wb-spin" /></span>{isMv ? <b className="mm-sb-busy-tx">{t("Drawing…")}</b> : null}</span>}
                    <span className="mm-sb-num">{i + 1}</span>
                    {/* the picture was looked at and something was still off (someone missing, doubled, or a stray microphone) */}
                    {flagged && rerollErr !== i && <button type="button" className="mm-sb-flag" onClick={() => rerollScene(i)} disabled={rerollingScene !== null || !!recasting} title={narrated ? t("We checked this picture and something looks off. Tap to draw it again.") : t("We checked this picture and something looks off — someone missing or doubled, the wrong clothes, or a stray microphone. Tap to draw it again.")}><Ico n="refresh" size={11} /> {flagWhy(i)}</button>}
                    {isMv && rerollErr === i && rerollingScene !== i ? <button type="button" className="mm-sb-flag" onClick={() => rerollScene(i)} disabled={rerollingScene !== null}><Ico n="refresh" size={11} /> {t("Try again")}</button> : null}
                    {/* THIS PICTURE'S CAMERA (a story told over its stills, 2026-11-26): the story's, quietly, until the
                        maker gives the picture its own — then it is said in green. One tap opens the row under the card. */}
                    {narrated && lenStill && !!seeds && (() => {
                      const own = stillCameraOf(sc?.camera);
                      const said = t("Scene {n} · camera: {name}", { n: i + 1, name: own ? t(STILL_CAMERA_NAMES[own]) : t("Story's camera") });
                      return (
                        <button type="button" className={`mm-sc-cam${own ? " is-own" : ""}${camPick === i ? " open" : ""}`} onClick={() => setCamPick(camPick === i ? null : i)} aria-expanded={camPick === i} aria-label={said} title={said}>
                          <Ico n="camera" size={11} /><span>{t(STILL_CAMERA_NAMES[own || stillCamera])}</span>
                        </button>
                      );
                    })()}
                    <button type="button" className={`mm-sc-x${isMv && sceneArm === i ? " is-arm" : ""}`} onClick={() => { if (isMv && sceneArm !== i) { setSceneArm(i); return; } setSceneArm(null); sbRemoveScene(i); }} disabled={strip.scenes.length <= 1} title={t("Remove this scene")} aria-label={isMv && sceneArm === i ? t("Tap again to remove scene {n} and its lines", { n: i + 1 }) : t("Remove scene {n}", { n: i + 1 })}>{isMv && sceneArm === i ? t("Tap again to delete") : isMv ? <Ico n="x" size={13} /> : "✕"}</button>
                    {seeds && (narrated || seeds.artistRef || seeds.castRef) && <button type="button" className="mm-sb-reroll" onClick={() => rerollScene(i)} disabled={rerollingScene !== null || !!recasting} title={t("Re-roll this scene")} aria-label={t("Re-roll scene {n}", { n: i + 1 })}><Ico n="refresh" size={12} /></button>}
                  </div>
                  <div className="mm-sc-bd">
                    {isMv
                      ? <button type="button" className="mm-sc-type" onClick={() => setSceneKind(i, perform ? "broll" : "perform")} title={t("Tap to change")} aria-label={`${t("Scene {n}", { n: i + 1 })}: ${perform ? t("Singing") : t("No singing")}. ${t("Tap to change")}`}><span className="mm-sc-dot" aria-hidden="true" /> {perform ? t("Singing") : t("No singing")} <Ico n="refresh" size={12} /></button>
                      : <span className="mm-sc-num">{t("Scene {n}", { n: i + 1 })}</span>}
                    <textarea className="mm-sc-what" value={sc?.visual || ""} onChange={(e) => editSceneText(i, "visual", e.target.value)} rows={2} maxLength={400} placeholder={t("what we see in this scene…")} aria-label={t("Scene {n} — what we see", { n: i + 1 })} />
                    {isMv
                      ? (songSource === "upload" && filmSongUrl
                        /* A BROUGHT SONG's words are its own (the owner's five-minute walk, 2026-12-31: the storyboard showed lines the
                           writer made up under a song that says something else). Each scene plays ITS stretch of the track instead —
                           how the maker checks who sings there before switching the singer. */
                        ? <button type="button" className="mm-sc-type mm-sc-hear" onClick={() => hearScene(i)} aria-label={t("Hear scene {n}'s part of your song", { n: i + 1 })}><Ico n="music" size={11} /> {t("Hear this part")}</button>
                        /* EVERY SCENE SHOWS ITS LINE OF THE SONG (the five-minute walk, 2026-12-31: a 6-scene song showed 2 of its 6
                           lines — the song goes on over a cut scene, and "Tap any line to change it" hid the rest). A Performance is
                           sung to camera; a Cut scene's line is heard over it, shown quieter. */
                        : (perform || !!sc?.caption) && <div className={`mm-sc-lyr${perform ? "" : " mm-sc-over"}`}><span className="mm-sc-lyr-ico" aria-hidden="true"><Ico n="music" size={12} /></span><textarea className="mm-sc-words" value={sc?.caption || ""} onChange={(e) => editSceneText(i, "caption", e.target.value)} rows={1} maxLength={300} placeholder={t("the words sung here…")} aria-label={perform ? t("Scene {n} — the words", { n: i + 1 }) : t("Scene {n} — the words heard over it", { n: i + 1 })} /></div>)
                      : narrated
                      ? <div className="mm-sc-lyr mm-sc-told"><span className="mm-sc-lyr-ico" aria-hidden="true"><Ico n="mic" size={12} /></span><textarea className="mm-sc-words" value={sc?.caption || ""} onChange={(e) => editSceneText(i, "caption", e.target.value)} rows={4} maxLength={480} placeholder={t("what the narrator says over this picture…")} aria-label={t("Scene {n} — the narrator's words", { n: i + 1 })} /></div>
                      : ((sc?.caption != null) && <div className="mm-sc-lyr"><span className="mm-sc-lyr-ico" aria-hidden="true">♪</span><textarea className="mm-sc-words" value={sc?.caption || ""} onChange={(e) => editSceneText(i, "caption", e.target.value)} rows={1} maxLength={300} placeholder={t("the words / lyrics…")} aria-label={t("Scene {n} — the words", { n: i + 1 })} /></div>)}
                    {isMv ? (
                      <>
                        <div className="mm-sc-chips">
                          {leadImg
                            ? <span className="mm-sc-chip mm-chip-av mm-chip-lead mm-chip-sings" title={t("{name} sings this part — in their own voice", { name: castMemberName(leadImg) || t("Cast") })}><img src={sceneFace(i, leadImg)} alt="" /><Ico n="mic" size={10} /> {castMemberName(leadImg) || t("Cast")}</span>
                            : (artistName && <span className="mm-sc-chip mm-chip-av mm-chip-lead">{artistPick ? <img src={sceneFace(i, artistPick)} alt="" /> : null}{artistName}</span>)}
                          {sceneCostars(strip.scenes, i).filter((img) => img !== leadImg).map((img) => <span className="mm-sc-chip mm-chip-av" key={img} title={castMemberName(img) || t("Cast")}><img src={sceneFace(i, img)} alt="" /><span className="mm-chip-nm">{castMemberName(img) || t("Cast")}</span></span>)}
                        </div>
                        {/* EDIT THIS SCENE: who is in it (and what they wear), and what is in it — each opens a drawer under the row */}
                        {seeds && (
                          <><div className="mm-sc-acts">
                            <button type="button" className={`mm-sc-act is-cast${sceneCastPick === i ? " open" : ""}`} onClick={() => openSceneCastPick(i)} disabled={rerollingScene === i} aria-expanded={sceneCastPick === i} aria-label={t("Edit who's in this scene and what they wear")}><Ico n="star" size={12} /> {t("Cast")}{sceneWearChanged(i) ? <span className="mm-sc-act-tag" title={t("Outfit changed")}><Ico n="shirt" size={10} /></span> : null}</button>
                            <button type="button" data-scenefix="" className={`mm-sc-act is-fix${sceneFixPick === i ? " open" : ""}`} onClick={() => { setSceneFixErr(""); setSceneFixDraft(""); setSceneFixPick(sceneFixPick === i ? null : i); }} disabled={rerollingScene === i} aria-expanded={sceneFixPick === i}><Ico n="wand" size={12} /> {t("Edit this scene")}</button>
                          </div>
                          {sceneFixPick === i ? (
                            <div className="mm-sc-fix">
                              <textarea rows={3} autoFocus value={sceneFixDraft} maxLength={200} placeholder={t("Say the change: make it night, add rain, he's laughing")} aria-label={t("Edit this scene")} onChange={(e) => setSceneFixDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); applySceneFix(i); } }} />
                              <button type="button" onClick={() => applySceneFix(i)} disabled={!sceneFixDraft.trim() || rerollingScene !== null}>{rerollingScene === i ? t("Changing…") : rerollingScene !== null ? `${t("Scene {n}", { n: rerollingScene + 1 })}: ${t("Drawing…")}` : t("Change it")}</button>
                              {sceneFixErr ? <p className="fs-err" role="alert">{t(sceneFixErr)}</p> : <small>{t("Only that changes in this picture. Free.")}</small>}
                            </div>
                          ) : null}</>
                        )}
                      </>
                    ) : (pl && <div className="mm-sc-chips"><span className="mm-sc-chip mm-chip-pr">{t(pl)}</span></div>)}
                  </div>
                </div>
                {editing && (
                  <div className="mm-sc-drawer" role="group" aria-label={t("Edit scene {n}", { n: i + 1 })}>
                    <div className="mm-sd-head">
                      <span className="mm-sd-title"><span className="mm-sd-num">{i + 1}</span>{sceneCastPick === i ? t("Who's in this scene") : t("Props in this scene")}</span>
                      <button type="button" className="mm-sd-x" onClick={() => { setSceneCastPick(null); setScenePropPick(null); }} aria-label={t("Close")}>✕</button>
                    </div>
                        {seeds && sceneCastPick === i && (
                          <div className="mm-sc-castedit">
                            {/* THE PEOPLE IN THIS SCENE — one list: who is in it, who SINGS it, and beside each what
                                they wear in it (the owner: "leave the wardrobe stuff inside of the avatar edit
                                option … no extra button"). It used to be a row of "who sings" pills, a strip of
                                faces, and then the same people a third time as outfit rows. */}
                            <div className="mm-sw-people">
                              {sceneDraftPeople(strip.scenes, i).map((img) => {
                                const cur = sceneWearDraft[img]; // undefined = the look they have for the whole video
                                const videoDesc = outfits[img] || "";
                                const saved = (outfitStyles[img] || []).filter((s) => s.desc !== videoDesc);
                                const making = outfitBusyFor && outfitBusyFor.img === img ? outfitBusyFor.desc : null;
                                const text = sceneWearText[img] || "";
                                const nm = castMemberName(img) || t("Cast");
                                const leads = img === (draftLead || artistPick);
                                // WHO SINGS a performance — the star, or a co-star with a voice of their own (a
                                // featured verse): the mic on their own row. Staged like everything else here.
                                const micName = micNameOf(img);
                                return (
                                  <div className="mm-sw-row" key={img} role="group" aria-label={t("What {name} wears in this scene", { name: nm })}>
                                    <div className="mm-sw-name">
                                      <span>{nm}</span>
                                      {!canPickSinger
                                        ? (leads ? <span className="mm-sw-tag">{t("Lead")}</span> : null)
                                        : leads
                                          ? (draftLead
                                              ? <button type="button" className="mm-sw-mic on" aria-pressed={true} onClick={() => stageSceneSinger(i, "")} title={t("Give this scene back to {name}", { name: artistName || t("The star") })}><Ico n="mic" size={10} /> {t("Sings this scene")}</button>
                                              : <span className="mm-sw-tag"><Ico n="mic" size={10} /> {t("Sings this scene")}</span>)
                                          : img === artistPick
                                            ? <button type="button" className="mm-sw-mic" aria-pressed={false} onClick={() => stageSceneSinger(i, "")} title={t("Give this scene back to {name}", { name: nm })}><Ico n="mic" size={10} /> {t("Sing this scene")}</button>
                                            : micName
                                              ? <button type="button" className="mm-sw-mic" aria-pressed={false} onClick={() => stageSceneSinger(i, micName)} title={t("{name} sings this part — in their own voice", { name: nm })}><Ico n="mic" size={10} /> {t("Sing this scene")}</button>
                                              : null}
                                      {!leads && <button type="button" className="mm-sw-rm" onClick={() => toggleSceneCastDraft(img)} aria-label={t("Remove {name} from this scene", { name: nm })} title={t("Remove {name} from this scene", { name: nm })}>✕</button>}
                                    </div>
                                    <div className="mm-sw-looks">
                                      <button type="button" className={`mm-sw-look${cur === undefined ? " on" : ""}`} aria-pressed={cur === undefined} onClick={() => setWearDraft(img, undefined)} title={t("Video look")}><img src={avatarFace(img)} alt="" /><span>{t("Video look")}</span></button>
                                      {videoDesc && <button type="button" className={`mm-sw-look${cur === "" ? " on" : ""}`} aria-pressed={cur === ""} onClick={() => setWearDraft(img, "")} title={t("Own look")}><img src={img} alt="" /><span>{t("Own look")}</span></button>}
                                      {saved.map((s) => {
                                        const label = presetLabel(s.desc) ? t(presetLabel(s.desc) as string) : (lookLabel(s.desc) || s.desc);
                                        return <button type="button" key={s.desc} className={`mm-sw-look${cur === s.desc ? " on" : ""}`} aria-pressed={cur === s.desc} onClick={() => setWearDraft(img, s.desc)} title={label}><img src={s.img} alt="" /><span>{label}</span></button>;
                                      })}
                                      {making && <span className="mm-sw-look is-making" aria-live="polite"><span className="mm-sw-cook wb-cookimg"><span className="wb-bufwrap"><span className="wb-spin" /></span></span><span>{t("Making…")}</span></span>}
                                      {/* a look that does not exist yet: one tile, which opens the one box to describe it */}
                                      <button type="button" className={`mm-sw-look mm-sw-new${sceneWearNewFor === img ? " on" : ""}`} aria-expanded={sceneWearNewFor === img} onClick={() => setSceneWearNewFor(sceneWearNewFor === img ? null : img)} disabled={!!outfitBusyFor} title={t("New look")}><span className="mm-sw-plus" aria-hidden="true">＋</span><span>{t("New look")}</span></button>
                                    </div>
                                    {sceneWearNewFor === img && (
                                      <div className="mm-sw-make">
                                        <input className="mm-wardrobe-input" autoFocus value={text} onChange={(e) => setSceneWearText((d) => ({ ...d, [img]: e.target.value }))} placeholder={t("An outfit just for this scene — a white tux, a red dress…")} maxLength={160} onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) { e.preventDefault(); makeSceneOutfit(img, text); } }} aria-label={t("Describe an outfit for {name}", { name: nm })} />
                                        <button type="button" className="mm-wd2-gen" onClick={() => makeSceneOutfit(img, text)} disabled={!text.trim() || !!outfitBusyFor}><Ico n="wand" size={13} /> {t("Make it")}</button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                            <div className="mm-cp-hint">{t("Only this scene changes. Everywhere else they keep the look you picked.")}</div>
                            {/* …and whoever is NOT in it yet: the rest of the cast first, then faces from the roster.
                                A scene holds whoever leads it and two more — a FULL one says so, instead of offering
                                faces that would push somebody out of it unasked. */}
                            {sceneCastDraft.length >= MAX_COSTARS ? (
                              <div className="mm-sw-add mm-sw-full"><div className="mm-cp-hint">{t("This scene is full. Take someone out to add another.")}</div></div>
                            ) : (
                            <div className="mm-sw-add">
                              <div className="mm-sw-name"><span>{t("Add to this scene")}</span></div>
                              <div className="mm-sc-castpick">
                                {/* in a co-star's own performance the STAR is someone who can stand beside them */}
                                {draftLead && artistPick && !sceneCastDraft.includes(artistPick) && (
                                  <button type="button" className="mm-cp-opt mm-cp-add" onClick={() => toggleSceneCastDraft(artistPick)} title={artistName}
                                    {...peekOn(`scene:${artistPick}`, faceOfImg(artistPick), false, () => toggleSceneCastDraft(artistPick))}>
                                    <span className="mm-cp-img" style={{ backgroundImage: `url(${artistPick})` }} aria-hidden="true" /><span className="mm-cp-plus" aria-hidden="true">＋</span>{artistName || t("The star")}
                                  </button>
                                )}
                                {castExtra.filter((m) => m.img !== draftLead && !sceneCastDraft.includes(m.img)).map((m) => (
                                  <button type="button" key={m.img} className="mm-cp-opt mm-cp-add" onClick={() => toggleSceneCastDraft(m.img)} title={m.name}
                                    {...peekOn(`scene:${m.img}`, faceOfImg(m.img), false, () => toggleSceneCastDraft(m.img))}>
                                    <span className="mm-cp-img" style={{ backgroundImage: `url(${m.img})` }} aria-hidden="true" /><span className="mm-cp-plus" aria-hidden="true">＋</span>{m.name || t("Cast")}
                                  </button>
                                ))}
                                {/* (a face from the roster JOINS the cast — so it is offered only while the cast has room:
                                    a third co-star is never added, and the tile used to put them in the picture anyway) */}
                                {(castExtra.length < MAX_COSTARS ? [...customArtists.map((c) => ({ img: c.img, name: c.name })), ...mvRoster.map((r) => ({ img: r.img, name: r.name }))] : []).filter((r) => r.img && !castExtra.some((m) => m.img === r.img)).slice(0, 14).map((r) => (
                                  <button type="button" key={`pool-${r.img}`} className="mm-cp-opt mm-cp-add" onClick={() => { addCastMemberMv(r.img, r.name); toggleSceneCastDraft(r.img); }} title={r.name}
                                    {...peekOn(`scene:${r.img}`, faceOfImg(r.img), false, () => { addCastMemberMv(r.img, r.name); toggleSceneCastDraft(r.img); })}>
                                    <span className="mm-cp-img" style={{ backgroundImage: `url(${r.img})` }} aria-hidden="true" /><span className="mm-cp-plus" aria-hidden="true">＋</span>{r.name}
                                  </button>
                                ))}
                              </div>
                              <div className="mm-cp-hint">{draftLead
                                ? t("{name} sings this one, so they lead the shot. Add who stands beside them — up to 2.", { name: castMemberName(draftLead) || t("This co-star") })
                                : t("The star always leads. Add up to 2 co-stars for this scene — or pick a face from your cast / the roster.")}</div>
                            </div>
                            )}
                            <div className="mm-sc-propcta">
                              <button type="button" className="mm-sp-confirm" onClick={() => confirmSceneCastMv(i)} disabled={rerollingScene !== null || !!outfitBusyFor}><Ico n="refresh" size={12} /> {t("Regenerate scene {n}", { n: i + 1 })}</button>
                              <button type="button" className="mm-sp-cancel" onClick={() => setSceneCastPick(null)}>{t("Cancel")}</button>
                            </div>
                          </div>
                        )}
                        {seeds && scenePropPick === i && (
                          <div className="mm-sc-propedit">
                            <div className="mm-sc-proppick">
                              <button type="button" className={`mm-sp-opt${!scenePropDraft ? " on" : ""}`} onClick={() => setScenePropDraft("")}>{t("None")}</button>
                              {(d.props || []).map((pp) => (
                                <button type="button" key={pp.key} className={`mm-sp-opt${scenePropDraft === pp.key ? " on" : ""}`} onClick={() => setScenePropDraft(pp.key)} title={t(pp.label)}>
                                  <span className="mm-sp-img" style={{ backgroundImage: `url(/propimg/${pp.key})` }} aria-hidden="true" />{t(pp.label)}
                                </button>
                              ))}
                              {customProps.map((c) => (
                                <button type="button" key={c.key} className={`mm-sp-opt${scenePropDraft === c.key ? " on" : ""}`} onClick={() => setScenePropDraft(c.key)} title={c.label}>
                                  <span className="mm-sp-img" style={{ backgroundImage: `url(${c.img})` }} aria-hidden="true" />{c.label}
                                </button>
                              ))}
                              <button type="button" className="mm-sp-opt mm-sp-new" onClick={() => setOpenCard("props")} title={t("Create or upload a prop")}>
                                <span className="mm-sp-img mm-sp-newimg" aria-hidden="true">＋</span>{t("New")}
                              </button>
                            </div>
                            <div className="mm-sc-propcta">
                              <button type="button" className="mm-sp-confirm" onClick={() => confirmScenePropMv(i)} disabled={rerollingScene !== null}><Ico n="refresh" size={12} /> {t("Regenerate scene {n}", { n: i + 1 })}</button>
                              <button type="button" className="mm-sp-cancel" onClick={() => setScenePropPick(null)}>{t("Cancel")}</button>
                            </div>
                          </div>
                        )}
                  </div>
                )}
                {/* …ITS ROW, opened from the chip on the picture: the story's camera first, then each camera — every tile
                    THIS picture doing the move. A tap picks it and closes the row. */}
                {narrated && lenStill && !!seeds && camPick === i && (
                  <div className="mm-sc-drawer mm-cam-drawer" role="group" aria-label={t("Scene {n} · camera: {name}", { n: i + 1, name: stillCameraOf(sc?.camera) ? t(STILL_CAMERA_NAMES[stillCameraOf(sc?.camera) as StillCamera]) : t("Story's camera") })}>
                    <div className="mm-sd-head">
                      <span className="mm-sd-title"><span className="mm-sd-num">{i + 1}</span>{t("The camera")}</span>
                      <button type="button" className="mm-sd-x" onClick={() => setCamPick(null)} aria-label={t("Close")}>✕</button>
                    </div>
                    <CameraPick value={stillCameraOf(sc?.camera)} story={stillCamera} pic={u || posterPicOf(heroById(heroId)?.media || "shortstory")} onPick={(k) => { setSceneCamera(i, k); setCamPick(null); }} t={t} />
                  </div>
                )}
                </Fragment>
              );
            })}
          </div>
          <button type="button" className="mm-sc-add" onClick={() => { const n = strip.scenes.length; sbAddScene(); window.setTimeout(() => document.querySelectorAll<HTMLTextAreaElement>(".mm-sb-list.is-mv .mm-sc-what")[n]?.focus(), 80); }}>+ {t("Add a scene")}</button>
        </>
        );
      })()}
    </div>
    );
  };
  const editCaption = (i: number, v: string) => {
    if (!treatment) return;
    setTreatment({ ...treatment, scenes: treatment.scenes.map((s, j) => (j === i ? { ...s, caption: v } : s)) });
  };
  const editVisual = (i: number, v: string) => {
    if (!treatment) return;
    setTreatment({ ...treatment, scenes: treatment.scenes.map((s, j) => (j === i ? { ...s, visual: v } : s)) });
  };

  // ---- THE SCRIPT AS PLACES (lib/film-flow.ts) --------------------------------------------------------
  // Each line carries where (its place) + shot (its camera angle). The flat list is GROUPED into places →
  // angles → lines for the board; every edit writes straight back to the flat list, so the existing submit
  // (approvedTreatment = treatment) carries the whole structure to the engine. Inside a place it plays as one
  // seamless take; a new place is a scene-change cut (cast carried); a new angle is a same-room cut. (This was
  // inline here until 2026-11-25: the scene board and this page must agree on what a place is to the index, so
  // the grouping and every edit are one plain file, tested on their own — tests/film-kit.test.ts.)
  const flow = flowOf(treatment?.scenes);
  // (the cast's own spelling of each name first, then anybody the script has speaking who is not in the cast)
  const speakerNames = speakersOf(treatment?.scenes, cast.map((c) => c.name));
  const displayName = (sp: string) => speakerNames.find((n) => nameTok(n) === nameTok(sp)) || sp;
  const faceOf = (name: string) => cast.find((c) => c.name && name && nameTok(c.name) === nameTok(name))?.faceUrl || null;
  // (the scene debrief: the cast AND the picked creature — 12-17, the corner scene listed Daniel alone with Lullaby in it)
  const debriefCast = [...cast.map((c) => c.name), ...(pickedMonster?.name && !cast.some((c) => nameTok(c.name) === nameTok(pickedMonster.name)) ? [pickedMonster.name] : [])];
  /* EVERY EDIT IS MADE ON THE LATEST SCRIPT (2026-11-25). The next script was built from the `treatment` this
   * render saw, so two edits in one event lost the first — and the board makes that likely: a place being
   * retyped is sent, then a move, a removal or a note, in one tap. Each edit is now handed the script as it
   * stands (setTreatment's own argument), and a director's note's reply lands on it the same way. The scene
   * count follows the script's length — an acted film's only (a music video's count drives resets of its own). */
  const mutateScenes = (fn: (scenes: Scene[]) => Scene[]) => setTreatment((tr) => (tr ? { ...tr, scenes: fn(tr.scenes.slice()) } : tr));
  const actedScript = !!treatment && isStoryboard && !narrated && !tmpl?.lipSyncSinger;
  useEffect(() => { if (treatment && actedScript) setScenes(lenOfScript(treatment)); }, [treatment?.scenes.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // (the script as it stands NOW — for what is sent a moment after an edit: noteScene)
  const scriptNow = useRef<Treatment | null>(null);
  scriptNow.current = treatment;

  /* SKETCHES (lib/film-sketch.ts) — a pencil storyboard frame of each place, developing in on its sheet. FREE;
   * a board, not the film: nothing downstream reads them. Asked for when a script arrives and when a place's
   * words change — about a second after the last change (the board sends a place only when it is closed, never
   * a keystroke), for the places that have no sketch yet and were not already asked for (a failed one is not
   * asked for again and again: `sketchTried`). Kept BY THE PLACE'S WORDS, so a place moved or removed needs
   * nothing; a new script asks once more for what failed; a new shape draws them again. A failure is silent:
   * the drawn blank sheet stays. */
  const [sketchByWhere, setSketchByWhere] = useState<Record<string, string>>({});
  const sketchFetcher = useFetcher<{ sketches?: (string | null)[] }>();
  const sketchSent = useRef<SketchPlace[] | null>(null);
  const sketchTried = useRef<Set<string>>(new Set());
  const placesKey = flow.map((l) => l.where).join("|");
  useEffect(() => {
    // (no pencil sketches since 2026-12-02 — the owner: "Remove the scribble bullshit"; SceneBoard → SKETCHES_DRAWN)
    if (!SKETCHES_DRAWN || !actedScript || sketchFetcher.state !== "idle") return;
    const id = window.setTimeout(() => {
      const places = unsketched(placesForSketch(scriptNow.current?.scenes), sketchByWhere, sketchTried.current);
      if (!places.length) return;
      places.forEach((p) => sketchTried.current.add(sketchKey(p.where)));
      sketchSent.current = places;
      sketchFetcher.submit({ intent: "sketchFilmScenes", template, filmAspect, places: JSON.stringify(places) }, { method: "post" });
    }, 900);
    return () => window.clearTimeout(id);
  }, [placesKey, sketchFetcher.state, actedScript]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const got = sketchFetcher.data;
    if (sketchFetcher.state !== "idle" || !sketchSent.current) return;
    const sent = sketchSent.current;
    sketchSent.current = null;
    if (got?.sketches) setSketchByWhere((k) => keepSketches(k, sent, got.sketches || []));
  }, [sketchFetcher.state, sketchFetcher.data]);
  // a new shape (or another format) draws them again — and what was on its way for the old one is not kept
  useEffect(() => { setSketchByWhere({}); sketchTried.current = new Set(); sketchSent.current = null; }, [filmAspect, template]);

  /* DIRECTOR'S NOTES (lib/film-rewrite.ts) — the genre's four notes and "New take", one tap each: the writer is
   * handed the whole script, the place and the note, and that place's lines come back new. FREE. Meanwhile the
   * sheet shimmers and the board holds every control; the new lines go into the script through mutateScenes
   * (so onto the script as it stands) and glow for a second. A reply asked for on a script that has since been
   * replaced (Rewrite all, the idea box's Write) is dropped. A failure says one calm line, and nothing changes. */
  const scriptGen = useRef(0);
  // (a new script — written, or gone — clears what was asked of the old one: its failed sketches get one more
  //  chance, and a note's reply on it will not be put into the new one)
  useEffect(() => { scriptGen.current += 1; sketchTried.current = new Set(); }, [treatmentFetcher.data, !treatment]); // eslint-disable-line react-hooks/exhaustive-deps
  const [notingPlace, setNotingPlace] = useState<number | null>(null);
  const [noteFail, setNoteFail] = useState<{ place: number; text: string } | null>(null);
  const rewriteFetcher = useFetcher<{ rewrite?: { placeIndex: number; lines: RewrittenLine[] }; error?: string; placeIndex?: number }>();
  // (THE SCENE DEBRIEF — lib/scene-edit.ts: a scene written again with the people, place and happening the member set)
  const sceneEditFetcher = useFetcher<{ sceneEdit?: { placeIndex: number; shots: { visual: string; caption: string }[]; where: string }; error?: string; placeIndex?: number }>();
  const sceneEditSent = useRef(false);
  const editScene = (li: number, edit: { people: string[]; where: string; what: string }) => {
    if (!treatment || notingPlace !== null || sceneEditFetcher.state !== "idle" || writing) return;
    setNotingPlace(li); setNoteFail(null);
    noteAt.current = scriptGen.current;
    const tr = scriptNow.current;
    if (!tr) { setNotingPlace(null); return; }
    sceneEditSent.current = true;
    sceneEditFetcher.submit({ intent: "editFilmScene", template, placeIndex: String(li), edit: JSON.stringify(edit), approvedTreatment: JSON.stringify(tr), cast: JSON.stringify(cast.map((c) => c.name)) }, { method: "post" });
  };
  useEffect(() => {
    if (sceneEditFetcher.state !== "idle" || !sceneEditSent.current) return;
    sceneEditSent.current = false;
    const got = sceneEditFetcher.data;
    if (got?.sceneEdit && noteAt.current === scriptGen.current) { const { placeIndex, shots, where } = got.sceneEdit; mutateScenes((ss) => applySceneEdit(ss, placeIndex, shots, where)); }
    else if (!got?.sceneEdit) setNoteFail({ place: typeof got?.placeIndex === "number" ? got.placeIndex : notingPlace ?? 0, text: got?.error || t(REWRITE_FAILED) });
    setNotingPlace(null);
  }, [sceneEditFetcher.state, sceneEditFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const noteAt = useRef(0);
  const noteSent = useRef(false);
  const noteScene = (li: number, key: string) => {
    if (!treatment || notingPlace !== null || rewriteFetcher.state !== "idle" || writing) return;
    setNotingPlace(li); setNoteFail(null);
    noteAt.current = scriptGen.current;
    // (sent a moment later, from the script as it stands THEN: the board puts a place that was being retyped
    //  into the script in the same tap, and the writer must be handed that script)
    window.setTimeout(() => {
      const tr = scriptNow.current;
      if (!tr || noteAt.current !== scriptGen.current) { setNotingPlace(null); return; }
      noteSent.current = true;
      rewriteFetcher.submit({ intent: "rewriteFilmScene", template, placeIndex: String(li), note: key, approvedTreatment: JSON.stringify(tr), speakers: JSON.stringify(speakersOf(tr.scenes, cast.map((c) => c.name))) }, { method: "post" });
    }, 0);
  };
  useEffect(() => {
    if (rewriteFetcher.state !== "idle" || !noteSent.current) return;
    noteSent.current = false;
    const got = rewriteFetcher.data;
    if (got?.rewrite && noteAt.current === scriptGen.current) { const { placeIndex, lines } = got.rewrite; mutateScenes((ss) => applyRewrite(ss, placeIndex, lines)); }
    else if (!got?.rewrite) setNoteFail({ place: typeof got?.placeIndex === "number" ? got.placeIndex : notingPlace ?? 0, text: got?.error || t(REWRITE_FAILED) });
    setNotingPlace(null);
  }, [rewriteFetcher.state, rewriteFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  // (the line about a failed note goes by itself)
  useEffect(() => { if (!noteFail) return; const id = window.setTimeout(() => setNoteFail(null), 7000); return () => window.clearTimeout(id); }, [noteFail]);

  /* THE BOARD'S REAL SCENE PICTURES (FILM_BOARD_SEEDS, 2026-12-02 — lib/film-seeds.ts). The owner: "Remove the scribble
   * bullshit" … "It needs to use the actual scene seeds" … "You can also manually review the scene seeds and view what the
   * editor is writing live before it generates a video". After Start each place's sheet shows the film's own opening
   * picture of that place — drawn as its own job (DRAW_FILM_SEEDS) by the film engine's own steps: the cast's real faces,
   * the story's clothes, in colour, a one-person place its one-person picture — and Generate films from exactly those
   * (`seedsFrom`, on the Generate form: the worker copies them into the film's own checkpoints when it starts, and the
   * render draws again only a place that has changed since).
   *   ASKED ONCE PER SCRIPT: when a new script arrives (Start, Rewrite all) — a moment later, once its cast is on the
   *     page — with the Generate form as it then stands, the very fields the film is sent with. Never while typing. A
   *     later change only FADES what it touched (film-seeds.ts → sheetSeed: a place's own words → "Redraw"; the cast, the
   *     shape, the outfits, the idea, a new deploy → "Redraw all"); a tap draws it again (and with it every other faded
   *     place, and any place that has none).
   *   HOW IT IS COMING ON is asked while it draws: every 4 seconds for a minute, then 8, then 15 — never while the page
   *     is hidden, and the board changes only when what came back did (the review's finding 15).
   *   OFF (FILM_BOARD_SEEDS=off, or a film that is not acted): nothing is asked, every sheet is the plain sheet it was, and
   *     the Generate form sends exactly what it sent. */
  const seedsOn = !!d.boardSeeds && actedScript && seedsAllowedFor(tmpl, narrated ? "narrated" : undefined);
  const seedsOnNow = useRef(false);
  seedsOnNow.current = seedsOn;
  // (the Generate form — its fields are what a board is drawn with, and what a film's print is read from)
  const genForm = (): HTMLFormElement | null => (typeof document === "undefined" ? null : document.querySelector<HTMLFormElement>(".fs-go-card form"));
  const genField = (n: string): string => { const el: unknown = genForm()?.elements.namedItem(n); return el && typeof el === "object" && "value" in el ? String((el as { value: unknown }).value ?? "") : ""; };
  const [boardSeeds, setBoardSeeds] = useState<FilmSeedsState | null>(null);
  // (while a redraw waits to start, the places it keeps are shown from the board it was asked from)
  const seedsKept = useRef<FilmSeedsState | null>(null);
  const [seedJob, setSeedJob] = useState<string | null>(null);
  const [printNow, setPrintNow] = useState("");
  const seedAsk = useFetcher<{ seedJob?: string; seeds?: FilmSeedsState; error?: string }>();
  const seedPoll = useFetcher<{ seeds?: FilmSeedsState }>();
  const seedAskIdle = useRef(true);
  seedAskIdle.current = seedAsk.state === "idle";
  const seedPollIdle = useRef(true);
  seedPollIdle.current = seedPoll.state === "idle";
  // (which script the board's pictures are for: one more each time a script arrives or goes — an answer asked for an
  //  earlier one is dropped)
  const seedScript = useRef(0);
  const seedAskGen = useRef(-1);
  const seedAskPlace = useRef<number | null>(null);
  // (the place a Redraw was tapped on — the first of the places it asks for)
  const seedAskKey = useRef("");
  // (REFUSED REDRAWS — the place drawn again twice already, or the day's drawings used: that sheet says the render draws it
  //  when Generate is pressed, and offers no Redraw to be refused again — the review of 2026-12-02)
  const [seedRefused, setSeedRefused] = useState<string[]>([]);
  // (…and the PICTURE each was refused or turned down on — ACTED_ANCHOR_FACES: a place is turned down only while the board
  //  still shows that picture. Room nine turned down, then drawn again ALONG with the corridor it was carried from, is a NEW
  //  picture — shown, and taken by the film — never a paid draw left hidden and skipped: repair of round 9, review-customer)
  const refusedAt = useRef<Record<string, string>>({});
  // (always a new list: the same place turned down again on its NEW picture must show at once)
  const refuse = (k: string, url: string) => { refusedAt.current[k] = url; setSeedRefused((r) => [...r.filter((x) => x !== k), k]); };
  // (A PLACE RENAMED: its new key → the key its picture was drawn under — the sheet keeps that picture, faded, until it is
  //  drawn under its new name; every other edit fades a picture, and a full stop in a place's name wiped it to bare paper)
  const renamedFrom = useRef<Record<string, string>>({});
  // (what the board was last told, as text: a poll that brings nothing new changes nothing — the review's finding 15)
  const seedsSeen = useRef("");
  // the film's print NOW — read off the Generate form after each render, as the action reads the posted one
  useEffect(() => {
    if (!seedsOn) return;
    const p = filmPrintOf(genField);
    if (p !== printNow) setPrintNow(p);
  });
  const askSeeds = (redraw?: { base: string; keys: string[]; place: number }) => {
    const f = genForm();
    if (!f || !seedsOnNow.current || !seedAskIdle.current) return;
    const fd = new FormData(f);
    fd.set("intent", SEED_INTENTS.draw);
    fd.delete("seedsFrom");
    fd.delete("seedsSkip");
    if (redraw) { fd.set("seedsBase", redraw.base); fd.set("redraw", JSON.stringify(redraw.keys)); }
    seedAskGen.current = seedScript.current;
    seedAskPlace.current = redraw ? redraw.place : null;
    seedAskKey.current = redraw ? redraw.keys[0] || "" : "";
    // (a whole new board starts its own count of redraws: nothing of it is refused yet)
    if (!redraw) setSeedRefused([]);
    seedAsk.submit(fd, { method: "post" });
  };
  // a new script: the old board's pictures go, and the new one's are asked for once its cast is on the page
  useEffect(() => {
    const tr2 = treatmentFetcher.data?.treatment;
    if (!tr2?.scenes?.length) return;
    seedScript.current += 1;
    setBoardSeeds(null); setSeedJob(null); seedsKept.current = null;
    setSeedRefused([]); renamedFrom.current = {};
    if (!d.boardSeeds) return;
    const gen = seedScript.current;
    let id = 0;
    // (an ask for the script before it still on its way: this one goes when that one is back — the server then stops
    //  the earlier board)
    const ask = (tries: number) => {
      if (gen !== seedScript.current) return;
      if (!seedAskIdle.current && tries > 0) { id = window.setTimeout(() => ask(tries - 1), 1500); return; }
      askSeeds();
    };
    id = window.setTimeout(() => ask(8), 1500);
    return () => window.clearTimeout(id);
  }, [treatmentFetcher.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!treatment) { seedScript.current += 1; setBoardSeeds(null); setSeedJob(null); seedsKept.current = null; } }, [!treatment]); // eslint-disable-line react-hooks/exhaustive-deps
  // what the ask answered: the job that draws them (and the board as it starts) — or why none will be drawn
  useEffect(() => {
    const got = seedAsk.data;
    if (seedAsk.state !== "idle" || !got || seedAskGen.current < 0) return;
    const gen = seedAskGen.current;
    seedAskGen.current = -1;
    if (gen !== seedScript.current) return; // (asked for a script since replaced)
    // (a whole board that will not be drawn leaves no job behind it: Generate is then sent with none)
    if (got.seedJob) setSeedJob(got.seedJob);
    else if (seedAskPlace.current === null) setSeedJob(null);
    if (got.seeds) { seedsSeen.current = JSON.stringify(got.seeds); setBoardSeeds(got.seeds); }
    // (a redraw that cannot be had — the place drawn again twice already, or the day's drawings used: said ON THAT SHEET,
    //  "Drawn when you press Generate", with no Redraw left on it to be refused again — the review of 2026-12-02)
    if (got.error && seedAskPlace.current !== null) {
      seedsKept.current = null;
      const k = seedAskKey.current;
      if (k) refuse(k, boardSeeds?.places[k]?.url || "");
      else setNoteFail({ place: seedAskPlace.current, text: got.error });
    }
  }, [seedAsk.state, seedAsk.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const seedActive = !!seedJob && (!boardSeeds || boardSeeds.jobId !== seedJob || boardSeeds.status === "waiting" || boardSeeds.status === "drawing");
  useEffect(() => {
    if (!seedJob || !seedActive) return;
    let gone = false;
    let id = 0;
    const t0 = Date.now();
    const ask = () => { if (!gone && seedPollIdle.current && !document.hidden) seedPoll.submit({ intent: SEED_INTENTS.state, jobId: seedJob }, { method: "post" }); };
    // (…and a board not done in 45 minutes is no longer asked after: the page stays as it was last told)
    const next = () => { const el = Date.now() - t0; if (el > 45 * 60_000) return; id = window.setTimeout(() => { ask(); next(); }, el < 60_000 ? 4000 : el < 180_000 ? 8000 : 15_000); };
    next();
    const back = () => { if (!document.hidden) ask(); };
    document.addEventListener("visibilitychange", back);
    return () => { gone = true; window.clearTimeout(id); document.removeEventListener("visibilitychange", back); };
  }, [seedJob, seedActive]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const got = seedPoll.data?.seeds;
    if (seedPoll.state !== "idle" || !got || got.jobId !== seedJob) return;
    const k = JSON.stringify(got);
    if (k === seedsSeen.current) return;
    seedsSeen.current = k;
    setBoardSeeds(got);
  }, [seedPoll.state, seedPoll.data]); // eslint-disable-line react-hooks/exhaustive-deps
  /* A STORY ROOM'S DRAFT IS KEPT (film-rooms.ts → FILM_DRAFT_KEY; FILM_DRAFT_KEEP — 2026-12-02, the follow-ups' E4: "A
   * RELOAD LOSES THE WHOLE SCRIPT … though the board job and its pictures still exist on the server").
   *   WRITTEN to this browser, under the room the film's hero is made in, a moment after each change while a story's script
   *     is on the page: the script with its edits, the idea, the length, the picks and the monster, the hero and its rung,
   *     the shape, the script's characters with their faces, the thing "See it" drew, the board's seed job. Never for a next
   *     episode or a story opened to edit (each has its own way back).
   *   FORGOTTEN when the film is sent (Generate queued it), when the maker starts over IN THAT ROOM (the script thrown away:
   *     another cast, length, genre or format, a new language, "Start over"), and after FILM_DRAFT_HOURS.
   *   OFFERED on the next visit, never put back unasked: ONE quiet line — in the room, above it (in the Horror house, the
   *     studio's first thing); in its builder, above the board's place while no script is there — "Pick up where you left
   *     off" over the film's {title}, Restore and ✕. ✕ puts it away
   *     for this visit (it is still kept). Restore puts it ALL back the way an edit of a story is opened (startEdit: the
   *     setup first, the script a moment later, past the effects that clear a script when the cast or the telling
   *     changes) and READS THE BOARD'S JOB AGAIN (filmSeedsState): its pictures come back, and those the film's inputs
   *     have moved past since fade as they would (a new deploy: "Redraw all"). A job the server no longer answers for is
   *     simply not put back — the board is the plain sheet, and Generate draws every place itself.
   *   OFF (FILM_DRAFT_KEEP=off): nothing is read, written or offered — the page as it was. */
  const draftOn = hubs && !!d.filmDraftKeep;
  const [drafts, setDrafts] = useState<FilmDrafts>({});
  /** the rooms whose offer was put away (✕) or taken (Restore) on this visit */
  const [draftAway, setDraftAway] = useState<string[]>([]);
  useEffect(() => {
    if (!draftOn) return;
    try { setDrafts(readFilmDrafts(window.localStorage.getItem(FILM_DRAFT_KEY), Date.now())); } catch { /* a private window: nothing kept, nothing offered */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** the room this builder's film is kept under — the room its hero is made in — and whether this film is one to keep */
  const draftRoom = draftOn && !lyricOn ? roomOfHero(rooms, heroId)?.key ?? null : null;
  const draftKeeps = !!draftRoom && isStoryboard && !tmpl?.lipSyncSinger && !series && !editing;
  /** the script that was sent: not written down again */
  const draftSent = useRef<Treatment | null>(null);
  /** a restored board's job while the server is asked about it (its pictures are put back only for the script restored) —
   *  with the places the maker had turned down on it (the repair of round 11) */
  const draftJob = useRef<{ job: string; gen: number; refused: Record<string, string> } | null>(null);
  const draftSeedRead = useFetcher<{ seeds?: FilmSeedsState | null }>();
  const storeDrafts = (change: (all: FilmDrafts) => FilmDrafts) => {
    try { window.localStorage.setItem(FILM_DRAFT_KEY, packFilmDrafts(change(readFilmDrafts(window.localStorage.getItem(FILM_DRAFT_KEY), Date.now())))); } catch { /* not kept; the page is as it was */ }
  };
  const forgetDraft = (key: string) => { storeDrafts((all) => dropFilmDraft(all, key)); setDrafts((all) => dropFilmDraft(all, key)); };
  useEffect(() => {
    if (!draftKeeps || !draftRoom || !treatment || draftSent.current === treatment) return;
    const key = draftRoom;
    // (a restored board's job, while the server is still being asked about it, is kept too)
    const asking = draftJob.current;
    const askingNow = !seedJob && !!asking && asking.gen === seedScript.current;
    // (the repair of round 11: a told story's script AS EDITED on its storyboard — the one Generate sends; the places the maker
    //  turned down, each on the picture it was turned down on; the steps' picks; and whose it is)
    const kept: Omit<FilmDraft, "v" | "at"> = {
      heroId, rung: narrated ? pictures : null, topic, scenes, aspect: filmAspect, stars: storyPick, monster: storyMonster,
      treatment: seeds?.treatment ?? treatment, cast, thing: threatFace, seedJob: seedJob || (askingNow && asking ? asking.job : null),
      refused: askingNow && asking ? asking.refused : Object.fromEntries(seedRefused.map((k) => [k, refusedAt.current[k] ?? ""])),
      picks: { captions: capPick, narrator: narrPick, engine: dialogueEngine, lockVoices, camera: stillCamera },
      owner: d.filmDraftOwner || "",
    };
    const id = window.setTimeout(() => {
      if (draftSent.current && draftSent.current === scriptNow.current) return;
      storeDrafts((all) => putFilmDraft(all, key, kept, Date.now()));
    }, 400);
    return () => window.clearTimeout(id);
  }, [draftKeeps, draftRoom, treatment, seeds?.treatment, topic, scenes, storyPick.join(","), storyMonster, heroId, pictures, filmAspect, cast, threatFace, seedJob, seedRefused.map((k) => `${k}=${refusedAt.current[k] ?? ""}`).join(","), capPick, narrPick, dialogueEngine, stillCamera]); // eslint-disable-line react-hooks/exhaustive-deps
  // …forgotten when the maker starts over: a script that was on the page, kept, and is thrown away
  const draftWas = useRef<{ key: string | null; had: boolean }>({ key: null, had: false });
  useEffect(() => {
    const was = draftWas.current;
    draftWas.current = { key: draftKeeps ? draftRoom : null, had: !!treatment };
    if (!draftOn || !was.had || !was.key || treatment || restoring.current) return;
    // (…started over IN THAT ROOM: a film of another room's begun — its Start, its tile — leaves this room's draft kept and
    //  offered; the repair of round 11)
    if ((roomOfHero(rooms, heroId)?.key ?? null) !== was.key) return;
    forgetDraft(was.key);
  }, [!treatment]); // eslint-disable-line react-hooks/exhaustive-deps
  // …and when the film is sent
  useEffect(() => {
    if (!draftOn || !draftKeeps || !draftRoom || !actionData?.ok || actionData.queued !== "film") return;
    // (KEPT, no longer forgotten — 12-20, the owner's editor notes: "the board is gone once a film is sent". The board stays in
    //  this browser for its room, so the maker can come back, fix one shot and send it again: the next script written there,
    //  Start over, or FILM_DRAFT_HOURS replace it. The script sent is not written down again.)
    draftSent.current = scriptNow.current;
  }, [actionData]); // eslint-disable-line react-hooks/exhaustive-deps
  /** THE OFFER: the kept draft of the room open (or of this builder's room, while it has no script), for a hero this page
   *  is still offered — never over work on the page, a script being written, a next episode or a story being edited */
  const draftKey = !draftOn || pageHasWork || writing || series || editing || anim === "in" ? null : entered ? (draftKeeps ? draftRoom : null) : room ? room.key : null;
  const draftOffer: FilmDraft | null = (() => {
    const k = draftKey && !draftAway.includes(draftKey) ? drafts[draftKey] : undefined;
    // (…and only this shop's: a browser two shops share never offers one the other's script — the repair of round 11)
    return k && k.owner === (d.filmDraftOwner || "") && heroes.some((h) => h.id === k.heroId) ? k : null;
  })();
  const restoreFilmDraft = () => {
    const k = draftOffer;
    const key = draftKey;
    const h = k ? heroById(k.heroId) : null;
    if (!k || !key || !h) return;
    setDraftAway((a) => [...a, key]);
    // (a room's Start that was waiting for an idea must not write a new script under the one coming back)
    roomWrites.current = false;
    const wasIn = entered;
    const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!wasIn) setAnim("in");
    window.setTimeout(() => {
      // (the hero's own defaults — its length and shape — must not land on top of the draft's)
      restoring.current = true;
      window.setTimeout(() => { restoring.current = false; }, 600);
      setLyricOn(false);
      switchHero(h.id);
      if (k.rung) setPictures(k.rung);
      const nt = d.templates.find((x) => x.key === h.tmpl);
      const tells = !!nt?.dialogue && h.told === "narrated" && (d.narratable || []).includes(h.tmpl);
      const mon = !!nt?.dialogue && h.tmpl === "horror";
      // (held to who the Cast step offers now: a presenter deleted since is simply not there)
      // (…and, for an acted, photographed film, the soap actors it can cast — soap-film-cast.ts: the first draft restored with one
      //  came back without her, and she would have been filmed as an invented face)
      const soapBack = !tells && !!nt?.dialogue && !nt?.drawn && !nt?.lipSyncSinger && !nt?.cartoon ? d.roster.filter(isSoapStar).map((x) => x.id) : [];
      const back = cleanRoomCast({ cast: k.stars, monster: k.monster }, { stars: [...rosterFor(h.tmpl).filter((x) => !mon || x.kind !== "monster").map((x) => x.id), ...soapBack], monsters: mon ? rosterFor(h.tmpl).filter((x) => x.kind === "monster").map((x) => x.id) : [], max: tells ? 3 : 2 });
      setStoryPick(back.cast); setStoryMonster(back.monster);
      setScenes(tells ? Math.max(d.narratedScenes.min, Math.min(d.narratedScenes.max, k.scenes)) : Math.max(nt?.minScenes || 1, Math.min(nt?.maxScenes || k.scenes, k.scenes)));
      setFilmAspect(k.aspect);
      setTopic(k.topic); setIdeaChanged(false);
      setStoryCard(null);
      // (the steps' picks as they were — each checked again, as startEdit checks a story's: the repair of round 11)
      const pk = k.picks;
      if (CAPTION_STYLES.some((c) => c.key === pk.captions)) setCapPick(pk.captions as CaptionStyle);
      if (pk.narrator && (CHARACTER_VOICES.some((v) => v.id === pk.narrator) || d.voices.some((v) => v.id === pk.narrator) || d.myVoices.some((v) => v.voiceId === pk.narrator))) setNarrPick(pk.narrator);
      if ((pk.engine === "veo" && d.unverifiedEngines) || pk.engine === "kling3") setDialogueEngine(pk.engine);
      setLockVoices(pk.lockVoices);
      if ((STILL_CAMERAS as ReadonlyArray<string>).includes(pk.camera)) setStillCamera(pk.camera as StillCamera);
      setStoryDone({ genre: true, cast: true, length: true, shape: true, captions: true, voice: true });
      // (the builder is the room's: dark from a dark room, and the room come back to shows this telling)
      const r = roomOfHero(rooms, h.id);
      if (r) setFromRoom(r.key);
      const op = r && r.key === roomKey ? r.options.find((o) => o.heroId === h.id && (!k.rung || !o.rung || o.rung === k.rung)) : undefined;
      if (op) setRoomPick(op.key);
      // The script goes in a moment LATER: the effects that clear it when the cast or the telling changes run on the
      // changes just made, and would take it away again (startEdit's own way).
      window.setTimeout(() => {
        setTreatment(k.treatment as unknown as Treatment);
        setCast(k.cast);
        setThreatFace(k.thing);
        setEntered(true); setAnim(""); setZoomKey(null);
        // THE BOARD'S PICTURES: its job read again — put back only while this script is still the one on the page
        if (k.seedJob && d.boardSeeds) {
          draftJob.current = { job: k.seedJob, gen: seedScript.current, refused: k.refused };
          draftSeedRead.submit({ intent: SEED_INTENTS.state, jobId: k.seedJob }, { method: "post" });
        }
      }, 160);
    }, wasIn || reduce ? 0 : 400);
  };
  useEffect(() => {
    const want = draftJob.current;
    if (draftSeedRead.state !== "idle" || !want) return;
    draftJob.current = null;
    const got = draftSeedRead.data?.seeds;
    if (!got || got.jobId !== want.job || want.gen !== seedScript.current || seedJob) return;
    seedsSeen.current = JSON.stringify(got);
    setBoardSeeds(got);
    setSeedJob(want.job);
    // (…and the places the maker turned down on it, each on the picture it was turned down on: Generate still skips them —
    //  seedsSkip; a place drawn again since shows its new picture, as it would have — refusedNow. The repair of round 11)
    refusedAt.current = { ...want.refused };
    setSeedRefused(Object.keys(want.refused));
  }, [draftSeedRead.state, draftSeedRead.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const draftLine = draftOffer && draftKey ? (
    <div className="fs-keep" role="status">
      {/* (two short lines in the strip's own 44 px — the words small, the film's title bold under them: at 390 px the one
          line left no room for the title, and in French and German none at all — the repair of round 11) */}
      <span className="fs-keep-t" dir="auto"><small className="fs-keep-k">{t("Pick up where you left off")}</small><b className="fs-keep-n">{filmDraftTitle(draftOffer)}</b></span>
      <button type="button" className="fs-keep-go" onClick={restoreFilmDraft}>{t("Restore")}</button>
      <button type="button" className="fs-keep-x" onClick={() => setDraftAway((a) => [...a, draftKey])} aria-label={t("Not now")} title={t("Not now")}>✕</button>
    </div>
  ) : null;
  // the board as it is shown: a redraw that has not started yet keeps showing the places it keeps
  const seedsShown: FilmSeedsState | null = (() => {
    const kept = seedsKept.current;
    if (!boardSeeds || !kept || !(boardSeeds.status === "waiting" || boardSeeds.status === "drawing")) return boardSeeds;
    const places = { ...boardSeeds.places };
    for (const [k, v] of Object.entries(kept.places)) if (!places[k] && !boardSeeds.wanted.includes(k)) places[k] = v;
    return { ...boardSeeds, places };
  })();
  const seedsBusy = seedAsk.state !== "idle" || seedActive;
  const filmStale = !!seedsShown && (!seedsShown.fresh || (!!printNow && seedsShown.filmPrint !== printNow));
  /* THE CAST'S OWN FACES (ACTED_ANCHOR_FACES, round 9 — PLAN 3b/3c). The ninth film's board drew strangers for VALENTINA and
   * JAMAL; every check passed them, a fresh picture had no button, and Generate films from exactly the board's pictures. The
   * owner: the faces must be the cast's, and he looks at every scene picture before Generate. So, only while it is on:
   *   NOT THEM? REDRAW on every picture, fresh or faded, with what is left of the place's two redraws (the server's own count,
   *     film-seeds.ts → redrawsLeft; an admin's day has no end: no count). None left: a tap asks for nothing (nothing is spent
   *     past the limit) — the sheet says "Drawn fresh when you press Generate" and Generate leaves that place out of the
   *     hand-over (`seedsSkip`): the film draws it itself, never the picture the member said was not them.
   *   THE DOUBT only from the ENGINE's own verdict (film-seeds.ts → SeedPlace.doubt: kept as strangers, as the closest or the
   *     last try, faces drawn too small) — never the face read, which says no to every real JAMAL. "Might not look like
   *     {names}" on the picture, its Redraw lit, and one line above Generate while a redraw is left. Never a blocker.
   *   THE BIG VIEW shows the cast's own photos under the picture, named: the owner's portrait | picture check in one look.
   * Off: none of it — the board, its big view and the Generate form are the ones before it. */
  const anchorOn = seedsOn && !!d.anchorFaces;
  const sheetKeys = anchorOn ? placeKeys(treatment?.scenes, topic) : [];
  // (the places turned down NOW: refused on the picture the board still shows — a place drawn again since, along with
  //  another, is its new picture's again — refusedAt)
  const refusedNow = anchorOn ? seedRefused.filter((k) => (seedsShown?.places[k]?.url || "") === (refusedAt.current[k] ?? "")) : seedRefused;
  // (redraws left for a place: the server's own count — a key it does not list has had none; an admin: no count. While a
  //  redraw waits to start, the places it keeps are counted as the board it was asked from counted them)
  const leftOf = (k: string): number => redrawsLeftSaid(seedsShown?.redrawsLeft?.[k] ?? seedsKept.current?.redrawsLeft?.[k], SEED_REDRAWS_A_PLACE, SEED_NO_LIMIT);
  // (each sheet by its ENGINE place key, as sheetSeed keys it — SceneBoard.tsx → withFaces; a place carried from one turned
  //  down is drawn again with it by the film, and says so too — turnedDown)
  const facesOn = (b: BoardSeed | null, li: number): BoardSeed | null => {
    const k = sheetKeys[flow[li]?.firstIdx ?? -1] || "";
    return k ? withFaces(b, { refused: turnedDown(k, refusedNow, (x) => seedsShown?.places[x]?.from), filmStale, left: leftOf(k), doubt: namesSaid(seedsShown?.places[k]?.doubt || [], displayName, t) }) : b;
  };
  /** Each sheet's picture slot, from the board's state (film-seeds.ts → sheetSeed; SceneBoard.tsx → boardSeedOf): a
   *  /renders picture shown small from its thumbnail (seedthumb.$file.tsx) and big from itself. */
  const boardSeedList: (BoardSeed | null)[] | undefined = seedsOn
    ? flow.map((loc): BoardSeed | null => {
      const s = sheetSeed({ state: seedsShown, scenes: treatment?.scenes, topic, firstIdx: loc.firstIdx, filmPrintNow: printNow || seedsShown?.filmPrint || "", on: seedsOn });
      // (a place RENAMED shows the picture it had, faded — its Redraw draws it under its new name)
      const was = s.kind === "missing" || s.kind === "atGenerate" ? seedsShown?.places[renamedFrom.current[s.key] || ""] : undefined;
      const shown = was ? { kind: "seed", url: was.url, stale: true } : s;
      // (a redraw of it was refused: the render draws it at Generate — no Redraw left to be refused again)
      if (!filmStale && s.kind !== "plain" && seedRefused.includes(s.key) && (s.kind === "missing" || (s.kind === "seed" && s.stale) || !!was)) return { show: "later" };
      return boardSeedOf(shown, filmStale);
    })
      // (the cast's own faces — ACTED_ANCHOR_FACES; off: each sheet's slot exactly as above)
      .map((b, li) => (anchorOn ? facesOn(b, li) : b))
    : undefined;
  /** ONE LINE ABOVE GENERATE (ACTED_ANCHOR_FACES): the first scene whose picture the engine doubts and that can still be drawn
   *  again — never a blocker; a tap takes the member to that picture (its "Not them? Redraw" focused), nothing is drawn. */
  const doubtAt = anchorOn && boardSeedList ? boardSeedList.findIndex((b) => b?.show === "seed" && !!b.doubt && (b.left ?? 0) > 0) : -1;
  const doubtSeed = doubtAt >= 0 ? boardSeedList?.[doubtAt] : null;
  const seeSheet = (li: number) => {
    const cell = typeof document === "undefined" ? null : document.querySelectorAll<HTMLElement>(".fk-wall > .fk-cell")[li];
    if (!cell) return;
    const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    cell.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    cell.querySelector<HTMLButtonElement>(".fk-again")?.focus({ preventScroll: true });
  };
  /** THE BIG VIEW'S FACES (ACTED_ANCHOR_FACES): under a scene's picture, the cast's own photos, named — the people of that
   *  place (a one-person place: its one; two to a place: its two, the film's pair when the lines name fewer). */
  const zoomCast: Array<{ name: string; face: string }> = (() => {
    if (!anchorOn || !zoomImg || !boardSeedList) return [];
    const li = boardSeedList.findIndex((b) => b?.show === "seed" && b.full === zoomImg);
    const loc = li >= 0 ? flow[li] : undefined;
    if (!loc) return [];
    const place = seedsShown?.places[sheetKeys[loc.firstIdx] || ""];
    const solo = !!place?.solo;
    // (who the ENGINE drew there, left to right — film-seeds.ts → SeedPlace.who; a board from before it: guessed from the lines)
    const drawnWho = (place?.who || []).map(displayName);
    return (drawnWho.length ? drawnWho : placePeople(loc, { solo, speakers: speakerNames, shown: displayName })).map((name) => ({ name, face: faceOf(name) || "" })).filter((c) => !!c.face);
  })();
  /** "Redraw" (or "Draw") on a sheet: that place drawn again — with every other faded place and every place that has none,
   *  in one job; the others are kept. "Redraw all" (the film's own inputs changed, or a deploy): a new board. */
  const redrawSeeds = (li: number) => {
    const st = seedsShown;
    const loc = flow[li];
    if (!st || !loc || !treatment || seedsBusy) return;
    if (filmStale || !st.jobId) { seedsKept.current = null; askSeeds(); return; }
    const keys = placeKeys(treatment.scenes, topic);
    // ("Not them? Redraw" with none left — ACTED_ANCHOR_FACES: nothing is asked, nothing spent; the sheet says the film draws
    //  it fresh when Generate is pressed, and Generate leaves it out of the hand-over)
    const tapped = keys[loc.firstIdx] || "";
    if (anchorOn && tapped && st.places[tapped] && leftOf(tapped) <= 0) { refuse(tapped, st.places[tapped].url); return; }
    const want = [...new Set([keys[loc.firstIdx], ...staleSeeds(st, treatment.scenes, topic, printNow || st.filmPrint), ...placeOrder(keys).filter((k) => !st.places[k])])].filter(Boolean);
    seedsKept.current = st;
    askSeeds({ base: st.jobId, keys: want, place: li });
  };
  /** A place's name edited (onWhere): its new key remembers the key its picture was drawn under — the edit itself unchanged. */
  const renamed = (before: Scene[], li: number, after: Scene[]): Scene[] => {
    const at = flowOf(before)[li]?.firstIdx;
    if (at === undefined) return after;
    const was = placeKeys(before, topic)[at], now = placeKeys(after, topic)[at];
    if (was && now && was !== now) renamedFrom.current[now] = renamedFrom.current[was] || was;
    return after;
  };
  // Render (or re-roll) one scene's storyboard photo. Reuses a prior approved frame
  // as the style reference so faces + wardrobe stay consistent across shots.
  // The locked cast faces for the characters whose name appears in a shot — so the
  // frame is composed from the exact same actors every time (the consistency lever).
  // (WHO IS IN THE PICTURE — the owner 12-17: "I prompted Daniel to go to the basement, but it drew Mei in the basement also":
  //  the people its VISUAL names; a voice heard from off screen is not drawn. Only when the visual names nobody, its speakers)
  const shotNames = (s: Scene): string[] => {
    const inPic = cast.filter((c) => c.name && !!nameTok(c.name) && s.visual.toLowerCase().includes(nameTok(c.name)));
    const heard = cast.filter((c) => c.name && !!nameTok(c.name) && String(s.caption || "").toLowerCase().includes(nameTok(c.name)));
    return (inPic.length ? inPic : heard).map((c) => c.name as string);
  };
  const shotCastRefs = (s: Scene): string[] => {
    const names = shotNames(s);
    return cast
      .filter((c) => c.faceUrl && c.name && names.includes(c.name))
      .map((c) => c.faceUrl as string)
      .slice(0, 3);
  };
  const makeFrame = (i: number) => {
    if (!treatment || framingIndex !== null) return;
    const s = treatment.scenes[i];
    if (!s?.visual.trim()) return;
    const names = shotNames(s);
    const castAll = (treatment.cast || []).map(String);
    const castOnly = names.length ? castAll.filter((line) => names.some((n) => line.toLowerCase().includes(nameTok(n)))) : castAll;
    const castText = `${(castOnly.length ? castOnly : castAll).join("; ")}${names.length ? `. ONLY ${names.join(" and ")} ${names.length === 1 ? "is" : "are"} in this picture — nobody else.` : ""}`;
    // Anchor every shot to the ESTABLISHING frame (the first one set), not the most
    // recent — chaining shot→shot let the room drift a little each time and it compounded.
    // One fixed anchor keeps all shots in the same set (same booth, new angles).
    // (…and the room it is drawn in is a SAME-PLACE picture only: the living room's frame dragged its people into the basement)
    const samePlace = (j: number): boolean => !!s.where && String(treatment.scenes[j]?.where || "").trim().toLowerCase() === String(s.where).trim().toLowerCase();
    const styleRef = frames.find((f, j) => !!f && j !== i && samePlace(j)) || "";
    setFramingIndex(i);
    previewFrameFetcher.submit(
      { intent: "previewFilmFrame", template, sceneVisual: s.visual, castText, styleRefUrl: styleRef, sceneIndex: String(i), castRefs: JSON.stringify(shotCastRefs(s)), ...(cast.some((c) => c.faceUrl && c.kind && c.kind !== "person") ? { creatureCast: "1" } : {}) },
      { method: "post" }
    );
  };
  // Use an image the merchant already made (e.g. in Creator) as this scene's frame.
  const useFrameUrl = (i: number, url: string) => {
    const u = url.trim();
    if (u !== "" && !/^(https?:\/\/|\/)/.test(u)) return; // wait for a plausible URL
    setFrames((prev) => { const next = prev.slice(); next[i] = u || null; return next; });
  };
  // ── Cast handlers: lock a face (render a portrait / pick a made image), pick a voice.
  const makePortrait = (i: number) => {
    if (castingIndex !== null) return;
    const c = cast[i];
    if (!c || !c.desc.trim()) return;
    setCastingIndex(i);
    portraitFetcher.submit(
      { intent: "previewFilmPortrait", castDesc: c.desc, castIndex: String(i), template },
      { method: "post" }
    );
  };
  const useCastFace = (i: number, url: string) => {
    const u = url.trim();
    if (u !== "" && !/^(https?:\/\/|\/)/.test(u)) return;
    setCast((prev) => prev.map((c, j) => (j === i ? { ...c, faceUrl: u || null, kind: undefined, look: undefined } : c)));
  };
  const setCastVoice = (i: number, voiceId: string) => {
    setCast((prev) => rebalanceVoices(prev.map((c, j) => (j === i ? { ...c, voiceId: voiceId || null, autoVoice: false } : c))));
  };
  // Casting one of YOUR PRESENTERS brings their voice with them — only the face used to come across, so
  // a presenter you'd given a voice (or your own voice) showed up in the film sounding like someone else.
  const castPresenter = (i: number, r: { img: string; voiceId?: string | null; kind?: "person" | "cartoon" | "monster"; look?: string }) => {
    const u = (r.img || "").trim();
    if (u !== "" && !/^(https?:\/\/|\/)/.test(u)) return;
    // …and the others' automatic voices are re-picked around it, so the presenter's voice isn't also
    // on someone else in the scene.
    setCast((prev) => rebalanceVoices(prev.map((c, j) => (j === i ? { ...c, faceUrl: u || null, kind: r.kind || "person", look: r.look || "", ...(r.voiceId ? { voiceId: r.voiceId, autoVoice: false } : {}) } : c))));
  };
  // "Lock these voices" (dialogue films): each character speaks in exactly the voice picked for them.
  // Off by default — the video model voices the lines itself — and it switches itself ON the moment a
  // character is given one of your OWN voices, because picking that only means something if it's used.
  const castHasOwnVoice = cast.some((c) => !!c.voiceId && d.myVoices.some((v) => v.voiceId === c.voiceId));
  useEffect(() => { if (castHasOwnVoice) setLockVoices(true); }, [castHasOwnVoice]);
  // THE OTHER FORMATS' GENERATE BUTTON SAYS IT WORKED, the way the music video's does (`alreadySent`): it
  // went straight back to a live "Generate …" the moment the film was queued, and a second tap queued the
  // same film again (audit of the story formats, 2026-11-22). It stays sent for the film that WAS sent and
  // comes back the moment anything in it changes — a line, a face, a shape: that is another film.
  // (the IDEA counts only while there is no script: once one is written IT is the film, and a letter typed
  //  in the idea box afterwards changes nothing that renders — it made the button live again, seen 11-22)
  // (another monster, or the picture of the film's thing, is another film too)
  const storySig = `story:${JSON.stringify([template, treatment ? "" : topic, scenes, told, storyPick, storyMonster, thing?.img || "", filmAspect, captions, outfitOn ? outfitNow : "", narratorId, dialogueEngine, lockVoices, prodTitle, prodImage, treatment, frames, seeds?.imgs || null, cast.map((c) => [c.name, c.faceUrl, c.voiceId]), series?.from || ""])}`;
  const storySent = sentSig === storySig;
  // Make the cast editable + buildable — rename, re-describe, add your own character, or remove one.
  // This is how you "create" a cast member (a cartoon character for Kids Cartoon, an actor for a film):
  // add one, describe it, then Cast a face (cartoon-styled for cartoon templates).
  const setCastName = (i: number, name: string) => setCast((prev) => prev.map((c, j) => (j === i ? { ...c, name } : c)));
  const setCastDesc = (i: number, desc: string) => setCast((prev) => prev.map((c, j) => (j === i ? { ...c, desc } : c)));
  const addCastMember = () => setCast((prev) => (prev.length >= 8 ? prev : [...prev, { name: "", desc: "", faceUrl: null, voiceId: null }]));
  const removeCastMember = (i: number) => setCast((prev) => prev.filter((_, j) => j !== i));
  // Hear an actor's voice — the real MiniMax sample (public/voice-samples/<id>.mp3).
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const playVoice = (voiceId: string | null) => {
    if (!voiceId) return;
    // one of the shop's own voices plays its own preview line; stock voices play the bundled sample
    const own = d.myVoices.find((v) => v.voiceId === voiceId);
    if (own && !own.preview) return;
    try {
      if (voiceAudioRef.current) { voiceAudioRef.current.pause(); }
      // a performed character voice plays the take that was approved for it
      const a = new Audio(own ? own.preview : isCharacterVoice(voiceId) ? characterVoiceSample(voiceId) : `/voice-samples/${voiceId}.mp3`);
      voiceAudioRef.current = a;
      a.play().catch(() => { /* autoplay / missing sample — fine */ });
    } catch { /* no Audio — fine */ }
  };
  // Edit the current frame in place (Creator's photo-edit engine) — refine without leaving.
  const applyEdit = (i: number) => {
    if (framingIndex !== null) return;
    const cur = frames[i]; const edit = (editDraft[i] || "").trim();
    if (!cur || !edit) return;
    setFramingIndex(i);
    previewFrameFetcher.submit(
      { intent: "editFilmFrame", frameUrl: cur, edit, sceneIndex: String(i) },
      { method: "post" }
    );
  };

  // (Each poster's identity — name, line, note, tint, media — lives with its HERO in film-heroes.ts.
  //  What a poster says is in our own words: never another company's show, artist or rating system by
  //  name — two of them once said "Peppa / Bluey" and "CoComelon"; the owner, 2026-11-17: "they can't
  //  say those things".)
  const heroTitle = tellName || hero?.name || tmpl?.name || "Film";
  /* THE ROOM ASKS THE REST TOO (the owner, 2026-12-12: "the options at least"): captions and the narrator sit under Shape
   * in the slide room — the same state the builder's Captions and Narrator cards set, so the next page asks neither again. */
  const roomVoiceDef = "char:nar-documentary";
  const roomVoices = studioV2On ? (() => {
    // (people-like narrators first; the old speech-model voices are not offered here — "obviously ai")
    const all = [...NARRATOR_VOICES.map((v) => ({ id: v.id, label: t(v.label), blurb: t(v.blurb) })), ...d.myVoices.map((v) => ({ id: v.voiceId, label: v.label, blurb: t("your own voice") })), ...CHARACTER_VOICES.map((v) => ({ id: v.id, label: t(v.label), blurb: t(v.blurb) }))];
    // (OUR PICK STANDS FIRST — not whoever was tapped: a tapped chip that jumped to the front moved under the finger; and
    //  the row is keyed by our pick, so when the pick changes with the type of video it starts again at its left edge —
    //  found on the live page 2026-12-12: the row had slid 800 px along and our pick was out of sight)
    const at = all.findIndex((v) => v.id === roomVoiceDef);
    return at > 0 ? [all[at], ...all.slice(0, at), ...all.slice(at + 1)] : all;
  })() : [];
  // (A ROOM THAT IS NOT A GENRE DEALS ITS FILM'S OWN PLACES — found walking the site as a customer, 12-30: the Kids room offered
  //  Drama's nine, "Bar" among them, and a pick from them was then dropped, because a pick is only sent when it is one of its
  //  template's places (placeFor). A genre room's key reads as its genre; Kids and Anime are read by the template they make.
  //  The pictures are named for the genre's room: only Horror had any, so every other room showed nine black tiles.)
  const placeTmpl = room && room.kind !== "genre" ? template : room?.key;
  const roomPlaces = studioV2On && room ? backdropsOf(placeTmpl) : [];
  const placePics = placeRoomOf(placeTmpl);
  // (THE ORDER — the owner, 2026-12-15: "Narrator needs to be first selection when clicking either Narrated option",
  //  "Captions directly after Narrator", "the engine options should be at bottom before final CTA"): under the type of video,
  //  the narrator then the captions; the shape and length; then where, the engine, and Start
  // (ANIME, KIDS and MUSIC pick a style or a format, not a telling: what THAT film is says whether a voice tells it — a music
  //  video was asked for its narrator, found 2026-12-22)
  const roomTold = room?.kind === "genre" ? (roomPick === "acted" ? "acted" : "narrated") : FILM_HEROES.find((h) => h.id === roomPick)?.told ?? null;
  const roomNarrOn = roomTold === "narrated";
  // (Narrator & captions are ONE step now, 05 — the owner, 2026-12-15)
  const roomTop = roomTold ? 1 : 0;
  // (the owner, 2026-12-15: "The length slider needs to be the last thing before CTA": Where and the engine come before it now)
  // (SHAPE AND ENGINE ARE IN THE LENGTH CARD — 2026-12-23, the owner: "Shape needs built into the length slider and removed from the
  //  top steps": where the lobby already chose the way, nothing is left of step 02 and every number after it moves up)
  const ideaStep = room && ((wayOf(room) && roomShape) || mvStage) ? 2 : 3;
  // (the Music room is in two parts, each counted from 1)
  const step = (k: number) => (studioV2On && mvStage && !d.musicPage ? String(k) : String(ideaStep + k).padStart(2, "0"));
  const roomEngineChips = studioV2On && roomPick === "told" && d.storyMotion && d.storyEngineChips.length > 1 ? <StoryEnginePick value={storyEngine} onPick={setStoryEngine} chips={d.storyEngineChips} tokens={engTokens} t={t} /> : null;
  const roomExtrasTop = studioV2On && roomTold ? (<>
    <div className="fh-sec hv-sec-extras">
    <div className="fh-lab"><i>{step(1)}</i><span id="fh-h-voice">{roomNarrOn ? t("Narrator & captions") : t("Captions")}</span></div>
    {roomNarrOn && (
      <div>
        <div className="hv-voices" key={roomVoiceDef} role="group" aria-labelledby="fh-h-voice">
          {roomVoices.map((v) => (
            <div className={`hv-vo${narratorId === v.id ? " on" : ""}`} key={v.id}>
              <button type="button" className="hv-vo-pick" aria-pressed={narratorId === v.id} onClick={() => setNarrPick(v.id)}><b>{v.label}</b><small>{!narrPick && narratorId === v.id ? t("Our pick") : v.blurb}</small></button>
              <button type="button" className="hv-vo-play" onClick={() => playVoice(v.id)} aria-label={t("Hear {name}", { name: v.label })} title={t("Hear this voice")}><span><Ico n="sound" size={14} /></span></button>
            </div>
          ))}
        </div>
      </div>
    )}
    <div>
      {roomNarrOn ? <span className="hv-cap-h" id="fh-h-caps">{t("Captions")}</span> : <span id="fh-h-caps" hidden>{t("Captions")}</span>}
      <div className="hv-caps" role="group" aria-labelledby="fh-h-caps">
        {CAPTION_STYLES.map((c) => (
          <button type="button" key={c.key} className={`hv-cap${captions === c.key ? " on" : ""}`} aria-pressed={captions === c.key} title={t(c.blurb)} onClick={() => setCapPick(c.key)}>
            {/* (the owner, 2026-12-15: "Caption placeholders need to be examples") a real frame, captioned in that style */}
            <span className="hv-cap-demo is-shot" aria-hidden="true" style={{ backgroundImage: `url(/film-samples/cap-${c.key}.jpg)` }} />
            <b>{t(c.label)}</b>
            <small className="hv-cap-where">{t(c.key === "off" ? "No words on screen" : c.key === "subtitles" ? "A small line at the bottom" : c.key === "highlight" ? "Big, low in the middle · lit word by word" : "Big, low in the middle")}</small>
          </button>
        ))}
      </div>
    </div>
    </div>
  </>) : null;
  const roomLenStep = ideaStep + 2 + roomTop + (roomEngineChips ? 1 : 0);
  /* THE MUSIC ROOM ASKS FOR THE SONG AND THE CUT (the owner, 2026-12-30: "He music video thing is still missing all the old
   * controls"). The room had the artist, the idea and Start; the genre, the song, the length, the pace, the shape, the lyrics
   * on screen, two voices and the props were a page later. They are the builder's OWN state, shown here too: nothing is kept
   * twice, and the builder's cards open on what was picked here. */
  const stripGo = (e: { currentTarget: HTMLElement }, dir: -1 | 1) => { const r = e.currentTarget.parentElement?.querySelector(".hv-where") as HTMLElement | null; r?.scrollBy({ left: dir * r.clientWidth * 0.8, behavior: "smooth" }); };
  // (each of the song's controls, once: the room draws them where they always stood, the Music page where it wants them)
  const mvStylesNode = songSource === "write" && (SUBGENRES[filmGenre] || []).length > 0 ? (
        <div className="hv-spots mk-styles hv-mv-style" role="group" aria-label={t("Style")}>
          <span className="hv-spots-h">{t("Style")}</span>
          <button type="button" className={`hv-spot${mvStyle ? "" : " on"}`} aria-pressed={!mvStyle} onClick={() => { setMvStyle(""); setTreatment(null); }}>{t("Surprise me")}</button>
          {SUBGENRES[filmGenre].map((sg) => (
            <button type="button" key={sg.key} data-style={sg.key} className={`hv-spot${mvStyle === sg.key ? " on" : ""}`} aria-pressed={mvStyle === sg.key} onClick={() => { setMvStyle(sg.key); setTreatment(null); }}>{sg.label}</button>
          ))}
        </div>
      ) : null;
  /* THE PLAYER (components/film/StyleDeck.tsx — the owner's pick, 2027-01-02: "Do B"): every style a track with its own beat, and a beat of their own at its foot */
  const mvDeckNode = d.leanAdmin ? (
        <BeatMaker genre={filmGenre} genreLabel={t((d.genres || []).find((g) => g.key === filmGenre)?.label || "")} style={mvStyle} value={beatMade} note={mvSound} onBusy={setBeatBusy} onChange={(m, n) => { setBeatMade(m); setMvSound(n); try { if (m?.takes?.length) window.localStorage.setItem("mm-beat-v1", JSON.stringify({ at: Date.now(), made: m, note: n })); else window.localStorage.removeItem("mm-beat-v1"); } catch { /* private mode: it lives in the page */ } }} t={t} />
      ) : (
        <StyleDeck genre={filmGenre} label={(d.genres || []).find((g) => g.key === filmGenre)?.label || ""} styles={SUBGENRES[filmGenre] || []} value={mvStyle} onPick={setMvStyle} t={t}>
          <input className="hv-mv-beatbox" aria-label={t("Describe your beat")} value={mvSound} maxLength={300} onChange={(e) => setMvSound(e.target.value.replace(/[\r\n]+/g, " "))} placeholder={t("Or describe your beat: slow piano, heavy drums, a choir")} />
        </StyleDeck>
      );
  const mvLangsNode = songSource === "write" && !ownOn ? (
        <LangChips value={mvLang} onPick={(k) => { setMvLangPick(k); setTreatment(null); }} label={t("What language is it sung in?")} langs={SONG_LANG_NAMES} />
      ) : null;
  // (the lyrics box stood under a language strip and a beat creator, three screens down: both fold to a row where they stand)
  const beatRow = d.leanAdmin && !beatOpen && !beatToSing ? (
    <button type="button" className="mk-fold is-long" onClick={() => setBeatOpen(true)}>
      <Ico n="headphones" size={20} />
      <span><b>{t("Your beat")}</b><small>{mvSound.trim() ? t("Your beat so far: {beat}", { beat: mvSound.trim() }) : t("Free to hear. Skip it and we match the beat to your words.")}</small></span>
      <em>{t("Make my own beat")}</em>
    </button>
  ) : null;
  const langQuiet = !!mvLangsNode && !langOpen && !mvLangPick && mvLang === songLangFor("", "", d.outputLang);
  const mvSourceNode = (<>
      <div className="hv-songsrc is-two" role="group" aria-labelledby="fh-h-song">
        <button type="button" data-src="write" className={`hv-src${songSource === "write" ? " on" : ""}`} aria-pressed={songSource === "write"} onClick={() => { if (songSource === "write") return; setSongSource("write"); const back = boxRaw.trim() ? boxRaw : ownText; if (back.trim()) takeBox(back); }}>
          <span className="hv-src-ico" aria-hidden="true"><Ico n="wand" size={20} /></span>
          <span className="hv-src-tx"><b>{t("Make me a song")}</b><small>{t("Type one line. We write it, make the beat and sing it.")}</small></span>
        </button>
        <button type="button" data-src="upload" className={`hv-src${songSource === "upload" ? " on" : ""}`} aria-pressed={songSource === "upload"} onClick={() => { setSongSource("upload"); pickOwn(false); setMvPart("song"); }}>
          <span className="hv-src-ico" aria-hidden="true"><Ico n="music" size={20} /></span>
          <span className="hv-src-tx"><b>{t("I have a song")}</b><small>{t("Upload it. We build the video around it.")}</small></span>
        </button>
      </div>
      {songSource === "upload" ? (
        <div className={`mk-drop${filmSongUrl ? " is-in" : ""}${songBusy ? " is-busy" : ""}${songDrag ? " is-over" : ""}`}>
          <input ref={songInputRef} type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/aac,.mp3,.wav,.m4a,.aac" hidden onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void uploadSong(f); }} />
          <span className="mk-drop-ico" aria-hidden="true"><Ico n={filmSongUrl ? "check" : "upload"} size={26} /></span>
          <b>{songBusy ? t("Uploading…") : filmSongUrl ? songName || t("Song uploaded") : t("Upload your song")}</b>
          {songBusy ? null : <small>{filmSongUrl ? t("We build the whole video around this track: your artist, the shots and the lip-sync.") : <><span className="mk-drop-d">{t("MP3, WAV or M4A. Drop it here or choose the file.")}</span><span className="mk-drop-t">{t("MP3, WAV or M4A.")}</span></>}</small>}
          <button type="button" className="mk-drop-btn" onClick={() => songInputRef.current?.click()} disabled={songBusy}>{filmSongUrl ? t("Choose another file") : t("Choose file")}</button>
          {songErrLine}
        </div>
      ) : null}
  </>);
  const mvVerseNode = (
      // (nobody is on the stage yet: there is nothing to choose, so nothing is asked)
      !artistPick && singable.length === 0 ? null : <div className="hv-verse" role="group" aria-label={t("Who sings?")}>
        <span className="hv-spots-h">{t("Who sings?")}</span>
        {/* (A SONG OF THEIR OWN already has its voices: the owner, 2026-12-31 — "it would need to judge voices for the parts to make
            sure they are sang properly". We listen to it; a second voice heard is the feature's, and nothing of it is re-voiced.) */}
        <p className="hv-place-auto">{songSource === "upload" ? t("{star} is on camera for your whole track. Your track itself is never changed.", { star: artistName || t("The star") }) : t("{star} is the one singing on camera. Choose the voice you hear:", { star: artistName || t("The star") })}</p>
        {/* THE STAR'S OWN VOICE (the owner, 2026-12-31: "incorporate the byo voice" · "or use actors saved voices"): off, the
            song's own singer sings it; on, the song is sung in the voice the star speaks in — the one they were cast with, or
            the one given to them on their page (a recorded voice included). The builder's own switch (singVoice). */}
        {artistPick && songSource !== "upload" && canSingImg(artistPick) ? (
          <button type="button" role="switch" aria-checked={singVoice} data-starvoice="" className={`hv-verse-row${singVoice ? " on" : ""}`} onClick={() => setSingVoice((v) => !v)}>
            <img className="hv-verse-face" src={artistPick} alt="" loading="lazy" />
            <span className="hv-verse-tx"><b>{t("Sing it in {name}'s own voice", { name: artistName || t("The star") })}</b><small>{singVoice ? t("On. It sounds like {name}. The first song in a new voice takes about 8 minutes longer.", { name: artistName || t("The star") }) : t("Off. A studio singer picked to fit the song sings it.")}</small></span>
            <span className="hv-vsw" aria-hidden="true" />
          </button>
        ) : artistPick && songSource !== "upload" && (d.roster.find((r) => r.img === artistPick) as { custom?: boolean; kind?: string } | undefined)?.custom && ((d.roster.find((r) => r.img === artistPick) as { kind?: string } | undefined)?.kind || "person") === "person" ? (
          /* ONE OF THEIR OWN CAST WITH NO VOICE ON THEIR CARD (the owner, 2026-12-31, of a song his own avatar did not sing:
             "Daniel does in fact have… a saved voice" — it was on another card of the same name; this card had none, and the
             switch above was simply not there). Say so, and send them to the card. */
          <p className="hv-place-auto" data-novoice="">{t("{name} has no voice on their card yet, so a studio singer sings this.", { name: artistName || t("The star") })} <a href={`/web/presenters?who=${encodeURIComponent(String((d.roster.find((r) => r.img === artistPick) as { id?: string } | undefined)?.id || ""))}`}>{t("Give them a voice")}</a></p>
        ) : null}
        {singable.length === 0 ? <p className="hv-place-auto">{songSource === "upload" ? t("Is there a second voice on it? Add a feature on the stage to be its face.") : t("Want a second singer? Add a feature on the stage, then give them a verse here.")}</p> : null}
        {singable.map((m) => { const on = featPick.includes(m.img); const short = mvSeconds < FEATURE_MIN_SECONDS && !on; const name = m.name.trim(); return (
          <button type="button" key={m.img} role="switch" aria-checked={on} data-verse="" className={`hv-verse-row${on ? " on" : ""}`} disabled={short} onClick={() => toggleFeat(m.img)}>
            <img className="hv-verse-face" src={m.img} alt="" loading="lazy" />
            <span className="hv-verse-tx"><b>{songSource === "upload" ? (on ? t("{name} is the second voice", { name }) : t("Make {name} the second voice", { name })) : on ? t("{name} sings a verse", { name }) : t("Give {name} a verse", { name })}</b><small>{short || (on && mvSeconds < FEATURE_MIN_SECONDS) ? t("A verse needs a video of 20 seconds or more") : songSource === "upload" ? t("We listen for where the voice changes and show {name} singing there. You can switch who sings any scene on the storyboard.", { name }) : t("{name} sings one verse in their own voice while they're on screen.", { name })}</small></span>
            <span className="hv-vsw" aria-hidden="true" />
          </button>
        ); })}
      </div>
  );
  const mvLyricsNode = (
      <div className="hv-caps" role="group" aria-labelledby="fh-h-lyr">
        {CAPTION_STYLES.filter((c) => c.key !== "highlight").map((c) => (
          <button type="button" key={c.key} className={`hv-cap${mvLyrics === c.key ? " on" : ""}`} aria-pressed={mvLyrics === c.key} title={t(c.blurb)} onClick={() => setMvLyrics(c.key)}>
            <span className="hv-cap-demo is-shot" aria-hidden="true" style={{ backgroundImage: `url(/film-samples/cap-${c.key}.jpg)` }} />
            <b>{t(c.label)}</b>
            <small className="hv-cap-where">{t(c.key === "off" ? "No words on screen" : c.key === "subtitles" ? "A small line at the bottom" : "Big, low in the middle")}</small>
          </button>
        ))}
      </div>
  );
  // (a song that is sung is so many scenes of so many seconds: the paces cut from that length of scene are the ones it can have)
  const songInHand = songRoom && !!songJob.song;
  const pacesNow = PACE_KEYS.filter((p) => !songInHand || sceneSecondsFor(p) === mvSceneSec);
  // (the genre's own speed IS "Automatic": it was two buttons with one outcome, so the Automatic button names it and stands for both)
  const genrePace = paceFor(filmGenre, ""); const autoFits = !(songInHand && sceneSecondsFor(genrePace) !== mvSceneSec); const autoOn = !pacePick || pacePick === genrePace;
  const mvPaceNode = (<>
      <div className="hv-spots" role="group" aria-labelledby="fh-h-pace">
        {autoFits ? <button type="button" className={`hv-spot${autoOn ? " on" : ""}`} aria-pressed={autoOn} onClick={() => setPacePick("")}>{t("Automatic")} · {t(PACES[genrePace].label)}</button> : null}
        {pacesNow.filter((p) => !(autoFits && p === genrePace)).map((p) => (
          <button type="button" key={p} className={`hv-spot${pacePick === p ? " on" : ""}`} aria-pressed={pacePick === p} title={t(PACES[p].blurb)} onClick={() => setPacePick(p)}>{t(PACES[p].label)}</button>
        ))}
      </div>
      <p className="hv-place-auto" aria-live="polite">{t(PACES[mvPace].blurb)}</p>
  </>);
  const studioSession = mvSet === "studio";
  // THREE THINGS THAT ALREADY HAVE AN ANSWER ARE ONE ROW EACH (review 2027-01-02: five open, numbered cards for things with a default, and
  // no button on the first screen): the row says what is picked, a tap opens it in place. The place leads, open; the engines stay open.
  const mvRow = (key: "dress" | "lyrics" | "cut", hid: string, icon: string, title: string, value: string) => (
    <button type="button" className="mk-fold" aria-expanded={mvOpen === key} onClick={() => setMvOpen(mvOpen === key ? "" : key)}>
      <Ico n={icon} size={20} /><span><b id={hid}>{title}</b><small>{value}</small></span><em>{mvOpen === key ? t("Done") : t("Change")}</em>
    </button>
  );
  const roomMusic = studioV2On && mvStage ? (<>
    {/* (the place leads: it is the one choice here that changes every picture) */}
    {/* WHERE — the other movies' strip, with a music video's places (mv-places.ts). A studio session has one place: the studio. */}
    {studioSession ? null : (
    <div className="fh-sec hv-sec-extras hv-sec-where hv-mv-where">
      <div className="fh-lab"><i>{step(3)}</i><span id="fh-h-where">{t("Where")}</span></div>
      <div className="hv-where-wrap">
        <button type="button" className="hv-where-arrow is-prev" aria-label={t("Earlier places")} onClick={(e) => stripGo(e, -1)}>‹</button>
        <div className="hv-where" role="group" aria-labelledby="fh-h-where">
          <button type="button" className={`hv-place hv-place-any${mvSet ? "" : " on"}`} aria-pressed={!mvSet} onClick={() => pickMvPlace("")}><span className="hv-place-pic" aria-hidden="true"><AutoPic /></span><b>{t("Automatic")}</b></button>
          <button type="button" className={`hv-place hv-place-own${mvSet.startsWith("own:") ? " on" : ""}`} aria-pressed={mvSet.startsWith("own:")} onClick={() => { if (!mvSet.startsWith("own:")) { ownTapped.current = true; pickMvPlace("own:"); } }}><span className="hv-place-pic" aria-hidden="true"><Ico n="pencil" size={22} /></span><b>{t("Describe a setting")}</b></button>
          {placesFor(filmGenre).map((p) => (
            <button type="button" key={p.key} data-place={p.key} className={`hv-place${mvSet === p.key ? " on" : ""}`} aria-pressed={mvSet === p.key} onClick={() => pickMvPlace(p.key)}><span className="hv-place-pic" aria-hidden="true" style={{ backgroundImage: `url(${MUSIC_PIC(p.key)})`, backgroundPosition: "50% 30%" }} /><b>{t(p.label)}</b></button>
          ))}
        </div>
        <button type="button" className="hv-where-arrow is-next" aria-label={t("More places")} onClick={(e) => stripGo(e, 1)}>›</button>
      </div>
      {mvSet.startsWith("own:") ? (
        <textarea className="hv-place-box" rows={2} maxLength={OWN_PLACE_MAX} ref={(el) => { if (el && ownTapped.current) { ownTapped.current = false; el.focus(); } }} value={mvSet.slice(4)} onChange={(e) => pickMvPlace(`own:${e.target.value.replace(/[\r\n]+/g, " ")}`)} placeholder={t("My uncle's garage in Houston, tools on the wall, an old truck inside")} aria-label={t("Describe a setting")} />
      ) : mvSet ? null : <p className="hv-place-auto">{t("A new place in every scene, picked to fit your song.")}</p>}
    </div>)}
    {/* LYRICS ON SCREEN — the other movies' caption cards (the owner, 2026-12-31: "needs to be the identical captions selector from
        the other movies"), with the styles a song's lyrics are drawn in (film-captions.server.ts → captionLyrics) */}
    {/* OUTFITS — the other movies' switch (state: mvDress) */}
    <div className={`fh-sec hv-sec-extras mk-folded hv-mv-dress${mvOpen === "dress" ? " is-open" : ""}`}>
      {mvRow("dress", "fh-h-dress", "shirt", t("Outfits"), t(mvDress === "keep" ? "Keep their look" : "Fit the song"))}
      {mvOpen === "dress" ? (<>
      <div className="mm-outfit-seg" role="radiogroup" aria-labelledby="fh-h-dress">
        <button type="button" role="radio" aria-checked={mvDress === "keep"} className={mvDress === "keep" ? "on" : ""} onClick={() => chooseOutfit("keep")}><Ico n="lock" size={14} /><b>{t("Keep their look")}</b></button>
        <button type="button" role="radio" aria-checked={mvDress === "story"} className={mvDress === "story" ? "on" : ""} onClick={() => chooseOutfit("story")}><Ico n="wand" size={14} /><b>{t("Fit the song")}</b></button>
      </div>
      <p className="hv-place-auto">{mvDress === "keep" ? t("They wear exactly what's in their picture, in every shot.") : t("We dress them to match your song: one outfit each, the same in every shot.")}</p>
      </>) : null}
    </div>
    <div className={`fh-sec hv-sec-extras mk-folded hv-mv-lyrics${mvOpen === "lyrics" ? " is-open" : ""}`}>
      {mvRow("lyrics", "fh-h-lyr", "article", t("Lyrics on screen"), t(CAPTION_STYLES.find((c) => c.key === mvLyrics)?.label || "Off"))}
      {mvOpen === "lyrics" ? (<>
      {mvLyricsNode}
      </>) : null}
    </div>
    <div className={`fh-sec hv-sec-extras mk-folded hv-mv-cut${mvOpen === "cut" ? " is-open" : ""}`} style={pacesNow.length < 2 ? { display: "none" } : undefined}>
      {mvRow("cut", "fh-h-pace", "scissors", t("How fast do the scenes change?"), autoOn ? `${t("Automatic")} · ${t(PACES[mvPace].label)}` : t(PACES[mvPace].label))}
      {mvOpen === "cut" ? (<>
      {mvPaceNode}
      </>) : null}
    </div>
    <div className="fh-sec hv-sec-extras hv-sec-where hv-mv-props" hidden={!MV_PROPS_ON} style={MV_PROPS_ON ? undefined : { display: "none" }}>
      <div className="fh-lab"><i>{step(5)}</i><span id="fh-h-props">{t("Props")}</span></div>
      <input ref={propPhotoRef} type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden onChange={(e) => { uploadPropPhoto(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
      <div className="hv-where-wrap">
        <button type="button" className="hv-where-arrow is-prev" aria-label={t("Previous")} onClick={(e) => stripGo(e, -1)}>‹</button>
        <div className="hv-where" role="group" aria-labelledby="fh-h-props">
          <button type="button" className={`hv-place hv-place-own${propMakerOpen ? " on" : ""}`} aria-pressed={propMakerOpen} onClick={() => setPropMakerOpen((v) => !v)}><span className="hv-place-pic" aria-hidden="true"><Ico n="wand" size={22} /></span><b>{t("Create AI prop")}</b></button>
          <button type="button" className="hv-place hv-place-own" onClick={() => propPhotoRef.current?.click()}><span className="hv-place-pic" aria-hidden="true"><Ico n="camera" size={22} /></span><b>{propPhotoBusy ? t("Adding…") : t("Add a photo")}</b></button>
          {customProps.map((cp) => (
            <button type="button" key={cp.key} className={`hv-place${filmProps.includes(cp.key) ? " on" : ""}`} aria-pressed={filmProps.includes(cp.key)} onClick={() => toggleProp(cp.key)}><span className="hv-place-pic" aria-hidden="true" style={{ backgroundImage: `url(${cp.img})` }} /><b>{cp.label}</b></button>
          ))}
          {(d.props || []).map((pr) => (
            <button type="button" key={pr.key} className={`hv-place${filmProps.includes(pr.key) ? " on" : ""}`} aria-pressed={filmProps.includes(pr.key)} onClick={() => toggleProp(pr.key)}><span className="hv-place-pic" aria-hidden="true" style={{ backgroundImage: `url(/propimg/${pr.key})` }} /><b>{t(pr.name)}</b></button>
          ))}
        </div>
        <button type="button" className="hv-where-arrow is-next" aria-label={t("Next")} onClick={(e) => stripGo(e, 1)}>›</button>
      </div>
      {propMakerOpen ? (
        <div className="mm-propmaker">
          <input value={propDesc} onChange={(e) => setPropDesc(e.target.value)} maxLength={120} placeholder={t("e.g. a vintage gold microphone, a pet wolf, a neon skateboard")} aria-label={t("Create AI prop")}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); makeAiProp(); } }} />
          <button type="button" onClick={makeAiProp} disabled={!propDesc.trim() || makingProp}>
            {makingProp ? <>… {t("Making")}</> : <><Ico n="wand" size={13} /> {t("Make it — free")}</>}
          </button>
        </div>
      ) : null}
      {propMakerFetcher.data?.error ? <p className="fs-err">{propMakerFetcher.data.error}</p> : null}
      <p className="hv-place-auto">{filmProps.length ? t("{n} of 6 picked. We work them into the scenes.", { n: filmProps.length }) : t("Optional. Tap up to 6 and we work them into the scenes.")}</p>
    </div>
  </>) : null;
  const roomExtras = studioV2On ? (<>
    {roomMusic}
    {mvStage && studioV2On && !d.musicPage ? (
      <div className="fh-sec hv-sec-extras hv-sec-len hv-mv-foot">
        <div className="fh-lab"><i>{step((studioSession ? 4 : 5) - (pacesNow.length < 2 ? 1 : 0))}</i><span>{songRoom ? t("Shape and engine") : t("How long?")}</span></div>
        {songRoom || !mvLength ? (<div className="fk fk-len mk-foot">
          <div className="fk-len-foot"><LengthFoot shape={mvShape} engines={roomEngines} engineNote={t("The engine is the AI that films your video. 1080p is sharper and costs more.")} pickTag={t("Recommended")} t={t} /></div>
          {mvLength ? <p className="mk-cost"><Ico n="hourglass" size={14} /> {t("~{lo}–{hi} min", { lo: Math.max(1, Math.round(mvLength.minutesOf(mvSeconds)[0])), hi: Math.round(mvLength.minutesOf(mvSeconds)[1]) })} · {mvLength.free ? <s>{t("≈ {n} tokens", { n: Math.round(mvLength.tokensOf(mvSeconds)).toLocaleString("en-US") })}</s> : t("≈ {n} tokens", { n: Math.round(mvLength.tokensOf(mvSeconds)).toLocaleString("en-US") })}{mvLength.free ? <em>{t("Free right now")}</em> : null}</p> : null}
        </div>) : (<div id="fh-len"><LengthSlider {...mvLength} foot={<LengthFoot shape={mvShape} engines={roomEngines} engineNote={t("The engine is the AI that films your video. 1080p is sharper and costs more.")} pickTag={t("Recommended")} t={t} />} t={t} /></div>)}
      </div>
    ) : null}
    <div className="fh-sec hv-sec-extras hv-sec-where" style={room?.kind === "music" ? { display: "none" } : undefined}>
      <div className="fh-lab"><i>{step(roomTop + 1)}</i><span id="fh-h-where">{t("Where")}</span></div>
      {/* (the owner 12-17: "There no way to scroll through where's on desktop controls" — arrows on a computer; a phone swipes) */}
      <div className="hv-where-wrap">
      <button type="button" className="hv-where-arrow is-prev" aria-label={t("Earlier places")} onClick={(e) => { const r = e.currentTarget.parentElement?.querySelector(".hv-where") as HTMLElement | null; r?.scrollBy({ left: -r.clientWidth * 0.8, behavior: "smooth" }); }}>‹</button>
      <div className="hv-where" role="group" aria-labelledby="fh-h-where">
        <button type="button" className={`hv-place hv-place-any${filmPlace || placeOwn !== null ? "" : " on"}`} aria-pressed={!filmPlace && placeOwn === null} onClick={() => setFilmPlace("")}><span className="hv-place-pic" aria-hidden="true"><AutoPic /></span><b>{t("Automatic")}</b></button>
        <button type="button" className={`hv-place hv-place-own${placeOwn !== null ? " on" : ""}`} aria-pressed={placeOwn !== null} onClick={() => { setPlacePick(null); setPlaceOwn((o) => (o === null ? "" : o)); }}><span className="hv-place-pic" aria-hidden="true">✎</span><b>{t("Describe a setting")}</b></button>
        {roomPlaces.map((b) => (
          <button type="button" key={b.key} className={`hv-place${filmPlace.split("/")[0] === b.key ? " on" : ""}`} aria-pressed={filmPlace.split("/")[0] === b.key} onClick={() => setFilmPlace(b.key)}><span className="hv-place-pic" aria-hidden="true" style={{ backgroundImage: `url(/film-rooms/places/${placePics}-${b.key}.webp)` }} /><b>{t(b.label)}</b></button>
        ))}
      </div>
      <button type="button" className="hv-where-arrow is-next" aria-label={t("More places")} onClick={(e) => { const r = e.currentTarget.parentElement?.querySelector(".hv-where") as HTMLElement | null; r?.scrollBy({ left: r.clientWidth * 0.8, behavior: "smooth" }); }}>›</button>
      </div>
      {/* (A SPOT INSIDE THE PLACE — the owner, 2026-12-16: "a where inside the where… inside a church sitting at a pew, or praying") */}
      {(() => { const base = filmPlace.split("/")[0]; const b = placeOwn === null ? roomPlaces.find((x) => x.key === base) : null; return b?.spots?.length ? (
        <div className="hv-spots" role="group" aria-label={t("Where inside")}>
          <span className="hv-spots-h">{t("Where inside?")}</span>
          <button type="button" className={`hv-spot${filmPlace === base ? " on" : ""}`} aria-pressed={filmPlace === base} onClick={() => setFilmPlace(base)}>{t("Automatic")}</button>
          {b.spots.map((s) => <button type="button" key={s.key} className={`hv-spot${filmPlace === `${base}/${s.key}` ? " on" : ""}`} aria-pressed={filmPlace === `${base}/${s.key}`} onClick={() => setFilmPlace(`${base}/${s.key}`)}>{t(s.label)}</button>)}
        </div>
      ) : null; })()}
      {!filmPlace && placeOwn === null ? <p className="hv-place-auto">{t("We design the settings to fit your story.")}</p> : null}
      {placeOwn !== null ? (
        <textarea className="hv-place-box" rows={2} maxLength={240} autoFocus value={placeOwn} onChange={(e) => setPlaceOwn(e.target.value)} placeholder={t("e.g. a lake cabin in winter, snow on the porch, one lamp on")} aria-label={t("Describe a setting")} />
      ) : null}
    </div>
    {roomEngineChips ? (
      <div className="fh-sec hv-sec-extras hv-sec-engine">
        <div className="fh-lab"><i>{step(3)}</i><span>{t("The motion")}</span></div>
        {roomEngineChips}
      </div>
    ) : null}
  </>) : null;
  const songLinesNote = (text: string): string => {
              // (over a beat of theirs the voice is sung alone, at the beat's own count: 120 stands in until the tempo is back)
              const over = beatToSing ? beatBpm || 120 : 0;
              const n = lyricLinesOf(text).length, held = linesHeld(filmGenre, mvSeconds, over), fit = wordsFit(filmGenre, mvSeconds, n, over);
              return fit === "none" ? t("One line of the song on each line. Only use words you wrote or have the right to use.")
                : fit === "long" ? t("{n} lines. This length holds about {held}, so pick a longer length or the end gets cut.", { n, held })
                : fit === "short" ? t("{n} lines. This length holds about {held}, so some of it comes round again.", { n, held }) : t("{n} lines. That fits this length.", { n });
            };
  // (what the one box shows: their own words as typed; else the idea — with its line breaks while it is what they typed last)
  const boxText = ownOn ? ownText : flatIdea(boxRaw) === topic ? boxRaw : topic;
  const boxLines = lyricLinesOf(boxText).length;
  const roomWords = { own: ownOn, pick: pickOwn, text: ownText, set: takeOwn, note: songLinesNote(ownText) };
  /* THE SONG, ONE STEP (the owner, 2027-01-01: "step 3 and step five are the same thing right now, we need the song builder from the other
   * section here" · "use the elements that we can from the other movie flows"): who writes it, what it says, the language cards every film
   * has, and the Where strip's cards with a song of each kind to hear. */
  /* THE SONG IS MADE HERE: the set-up, then the one button; the cat while it is written and sung; then the song, to be heard, changed or picked */
  const roomSongOn = songRoom && !entered && !seeds && (songStage || songJob.busy);
  const roomSongMade = songRoom && !!treatment && (roomSongOn || !!seeds);
  const songOpen = !songRoom || (!songJob.busy && !writing && !!songJob.song && songYes === songJob.song.id);
  const genreSaid = [t((d.genres || []).find((g) => g.key === filmGenre)?.label || ""), mvStyle ? t(subgenreOf(filmGenre, mvStyle)?.label || "") : "", lengthLabel(mvSeconds)].filter(Boolean).join(" · ");
  const mvParts = studioV2On && mvStage && !d.musicPage;
  const songIn = songSource === "upload" ? !!filmSongUrl : songOpen;
  const partNow: "" | "song" | "video" = !mvParts ? "" : mvPart === "video" && songIn ? "video" : "song";
  const mvTabs = mvParts ? (<>
    <style dangerouslySetInnerHTML={{ __html: MUSIC_KIT_CSS }} />
    <div className="mvp-tabs" role="group" aria-label={t("Your song, then your video")} data-part={partNow}>
      <button type="button" className={partNow === "song" ? "on" : ""} aria-pressed={partNow === "song"} onClick={() => goPart("song")}><i className={songIn ? "is-in" : undefined}>{songIn ? <Ico n="check" size={16} /> : 1}</i><span><b>{t("Your song")}</b><small className={songIn || (songSource === "write" && songJob.song) ? "is-title" : undefined}>{songIn || (songSource === "write" && songJob.song) ? (songSource === "upload" ? songName.replace(/\.[a-z0-9]+$/i, "") : treatment?.title) || t("Ready") : songSource === "write" && (writing || (chainToScenes && !treatment)) ? t("Writing your words") : songSource === "write" && songJob.busy ? t("Singing your song") : songSource === "write" && treatment ? t("Your words are ready") : t("Write it or upload it")}</small></span></button>
      <button type="button" className={partNow === "video" ? "on" : ""} aria-pressed={partNow === "video"} aria-disabled={!songIn} onClick={() => { if (songIn) { goPart("video"); return; } const el = Array.from(document.querySelectorAll<HTMLElement>(".hv-sec-song .sgs-go, .hv-sec-song .mk-make, .hv-sec-song .mk-drop-btn")).pop(); el?.scrollIntoView({ block: "center", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }}><i>2</i><span><b>{t("Your video")}</b><small>{songIn ? t("Place, outfits and engine") : t("Opens after your song")}</small></span></button>
    </div>
    {!d.canFilm ? <p className="mk-plan"><Ico n="coin" size={18} /><span>{t("Pick a plan to make this.")}</span><a href="/web#plans">{t("See plans")}</a></p> : null}
  </>) : null;
  // (while the song is being made its own step says what is next; the button to the video stands under a song that is in)
  const mvHeld = partNow !== "song" ? null : songIn
    ? <button type="button" className="mk-make" onClick={() => goPart("video")}><Ico n="film" size={20} /><span><b>{t("Next: your video")}</b><small>{t("Place, outfits and engine")}</small></span></button>
    // (under a finished song the next step is said once, by its own "Use this song" button — it was said three times)
    : songSource === "write" && !!songJob.song && !songJob.busy && !writing ? <></>
    : <p className="mk-next"><Ico n="film" size={15} /><span>{t(songSource === "upload" ? "Your video opens when your song is uploaded." : "Your video opens when you pick your song.")}</span></p>;
  const mvSongBar = (<div className="mvp-song">
    <SongPlayer slim url={songSource === "upload" ? filmSongUrl : songJob.song?.url || ""} title={(songSource === "upload" ? songName.replace(/\.[a-z0-9]+$/i, "") : treatment?.title) || t("Your song")} sub={songSource === "upload" || songHeld ? t("Your video uses this exact song.") : t("You changed something, so we sing it again when you make the video.")} seconds={songSource === "upload" ? 0 : songJob.song?.seconds || 0} />
    <button type="button" className="mvp-change" onClick={() => goPart("song")}>{t("Change song")}</button>
    {songSource === "upload" ? (<>
      <label className="mk-sub" htmlFor="fr-idea">{t("What happens in the video?")}</label>
      <textarea id="fr-idea" className="fh-idea" rows={2} value={topic} maxLength={IDEA_MAX} placeholder={t("A night drive after a breakup. One line is enough.")} onChange={(e) => setTopic(e.target.value.replace(/[\r\n]+/g, " "))} />
    </>) : null}
  </div>);
  const roomSong = studioV2On && mvStage ? (partNow === "video" ? mvSongBar : roomSongOn || roomSongMade ? (<>
    {/* (the strip that brings this sheet is not up while a song is) */}
    <style dangerouslySetInnerHTML={{ __html: MUSIC_KIT_CSS }} />
    <SongStep room hasBeat={!!beatToSing} treatment={writing ? null : treatment} writing={writing || (chainToScenes && !treatment)} job={songJob} genreLabel={genreSaid} newVoice={singVoice && !!artistPick} using={false}
      onMake={(change) => { setSongYes(""); setSeeds(null); if (treatment) askSong(treatment, change); }} yes={songOpen} onUse={useRoomSong} onNew={newRoomSong}
      sheet={{ deck: mvDeckNode, ...(d.leanAdmin ? { hint: t("Tap what you want to hear") } : {}), onSing: singWords, onRewrite: wordsAgain, ...(beatToSing ? { sing: t("Combine vocals and beat") } : {}), ...(beatBusy ? { wait: t(beatBusy === "edit" ? "Changing your beat…" : "Making your beat…") } : {}), ...(singVoice && artistPick ? { singNote: t("Free. Hear it before you make the video") } : {}), error: treatmentFetcher.data?.error || "", ...(beatRow ? { fold: beatRow } : {}) }} />
  </>) : <>
      {mvSourceNode}
      {/* ONE CARD A STEP (review 2027-01-02: the set-up was one card three screens long): what it is, its beat, its words */}
      <section className="mk-card">
      <span className="mk-sub">{t("What kind of song?")}</span>
      <SoundStrip genres={d.genres || []} value={filmGenre} onPick={(k) => { setFilmGenre(k); setTreatment(null); }} go={stripGo} label={t("What kind of song?")} t={t} />
      {langQuiet ? (
        <button type="button" className="mk-fold" onClick={() => setLangOpen(true)}><Ico n="globe" size={20} /><span><b>{t("Sung in")}</b><small lang={mvLang}>{SONG_LANG_NAMES[mvLang] || mvLang}</small></span><em>{t("Change")}</em></button>
      ) : (<>
      {mvLangsNode}
      </>)}
      {/* HOW LONG, NEAR THE TOP (the owner, 2027-01-02: "Slider for the time should be near the top … that way expectations are set before
          digging deep"), with what a song that long is for ("should give a hint on what a song that long is normally used for") */}
      {songRoom && mvLength ? (<>
        <span className="mk-sub">{t("How long?")}</span>
        {/* (the shape and the three engines are the video's: they stand in its part, "Shape and engine", never left out of it) */}
        <div className="mk-len"><LengthSlider {...mvLength} t={t} /></div>
        <p className="mk-len-use" aria-live="polite">{t(MV_LENGTH_USE[mvSeconds] || "")}</p>
      </>) : null}
      </section>
      {/* THE BEAT BEFORE THE WORDS ("beat maker should come before the vocals I would assume"): the operator's creator stands here for a
          song we write too; the style picker everyone else has stays where it was. */}
      {songSource === "write" && (ownOn || !songRoom || d.leanAdmin) ? <>{beatRow}<section className="mk-card" hidden={!!beatRow}><span className="mk-sub">{d.leanAdmin ? t("Your beat") : t("Pick a style")}</span>{mvDeckNode}</section></> : null}
      <section className="mk-card">
      {/* THE LYRICS: ours or theirs — two plain choices where there were three cards ("The three options for music is confusing" ·
          "I'm not sure about what to do on lyrics") */}
      {songSource === "write" ? (<>
        <span className="mk-sub">{t("Your lyrics")}</span>
        <textarea id="fr-idea" className={`fh-idea mk-box${boxLines >= 4 ? " hv-words-box" : ""}`} rows={boxLines >= 4 ? 7 : 3} value={boxText} maxLength={4000} aria-label={t("Your lyrics")} placeholder={t("Type a hook or an idea. Or paste your whole song.")} onChange={(e) => takeBox(e.target.value)} />
        {boxLines >= 4 ? (<>
          <div className="mk-words" role="group" aria-label={t("Your lyrics")}>
            <button type="button" data-words="own" aria-pressed={ownOn} onClick={() => boxOwn(true)}><b>{t("Sing my words")}</b><small>{t("Word for word, as you typed them.")}</small></button>
            <button type="button" data-words="ours" aria-pressed={!ownOn} onClick={() => boxOwn(false)}><b>{t("Write the rest")}</b><small>{t("We build a full song around your words.")}</small></button>
          </div>
          {ownOn ? <p className="hv-place-auto" aria-live="polite">{roomWords.note}</p> : null}
        </>) : <p className="mk-box-hint">{t("No song yet? Type a hook or an idea, then tap Write the rest.")}</p>}
      </>) : null}
      {songSource === "write" ? null : mvParts && songSource === "upload" ? null : <textarea id="fr-idea" className="fh-idea" rows={2} value={topic} maxLength={IDEA_MAX} aria-label={t(songSource === "upload" ? "What happens in the video?" : "What's the song about?")} placeholder={t(songSource === "upload" ? "What happens in the video? One line is enough." : "What's it about? A heartbreak, a night out, a comeback…")} onChange={(e) => setTopic(e.target.value.replace(/[\r\n]+/g, " "))} />}
      {mvVerseNode}
      {songRoom && mvLength ? (<>
        {treatmentFetcher.data?.error && !writing ? <p className="fs-err" role="alert">{treatmentFetcher.data.error}{!d.canFilm ? <> <a className="mk-plan-go" href="/web#plans">{t("See plans")}</a></> : null}</p> : null}
        {/* WHAT IS PICKED AND WHAT IS STILL NEEDED, before the button, and the button locked until it is there — the other rooms' own line
            (the owner, 2027-01-02: "There needs to be the thing that says whats missing before the CTA also preventing the button") */}
        <div className={`hv-picked mk-need${topic.trim() ? "" : " is-missing"}`} aria-label={t("Your song")}>
          <span className="hv-picked-faces" aria-hidden="true">
            {[artistPick, ...castExtra.map((x) => x.img)].filter(Boolean).slice(0, 4).map((img) => <img key={img} src={img} alt="" loading="lazy" />)}
            {!artistPick && !castExtra.length ? <i><Ico n="figure" size={15} /></i> : null}
          </span>
          <span className="hv-picked-tx">{topic.trim() && !ownOn ? <q className="hv-picked-plot">{topic.trim()}</q> : null}{[
            t((d.genres || []).find((g) => g.key === filmGenre)?.label || ""), ownOn ? (SUBGENRES[filmGenre] || []).find((x) => x.key === mvStyle)?.label || "" : "", lengthLabel(mvSeconds),
          ].filter(Boolean).join(" · ")}</span>
          {topic.trim() ? null : <button type="button" className="hv-picked-miss mk-miss" onClick={() => { const e = document.getElementById("fr-idea"); e?.scrollIntoView({ block: "center" }); e?.focus({ preventScroll: true }); }}>{t("Still needed:")} {t(ownOn ? "Paste your lyrics first" : "Type a hook or an idea first")} <Ico n="arrow" size={14} style={{ transform: "rotate(-90deg)" }} /></button>}
        </div>
        <button type="button" className="mk-make" onClick={makeRoomSong} disabled={!!beatBusy} aria-disabled={!topic.trim()}><Ico n={topic.trim() ? (ownOn ? "music" : "wand") : "lock"} size={20} /><span><b>{ownOn ? (beatToSing ? t("Combine vocals and beat") : t("Make my song")) : t("Write the rest")}</b>{beatBusy ? <small>{t(beatBusy === "edit" ? "Changing your beat…" : "Making your beat…")}</small> : topic.trim() ? <small>{ownOn ? t(singVoice && artistPick ? "Free. Hear it before you make the video" : "Free. Hear it right here in a couple of minutes.") : t("Free. You read them and change any word before we sing.")}</small> : null}</span></button>
      </>) : null}
      </section>
  </>) : null;
  /* WHAT KIND OF MUSIC VIDEO — asked first, on a screen of its own; then its room (the owner, 2027-01-01: "tapping music video should prompt
   * what type your trying to make. then it should direct you into that control room"). The type is in the address (?way=), so Back comes
   * back here; a studio session is the sung video with its studio template (mv-set.ts). Not asked again with a video in hand. */
  const mvTypes: MusicType[] | null = studioV2On && room?.kind === "music" && !d.musicPage ? [
    { key: "musicvideo", name: "Cinematic Director", line: "Your artist, new locations, real camera moves. Cut like a big music video.", clip: "/music-page/type-cinematic.mp4?v=3", poster: "/music-page/type-cinematic.jpg?v=3" },
    { key: "studio", name: "Studio", line: "Your artist in the recording booth, singing into the mic. One room, every angle.", clip: "/music-page/type-studio.mp4?v=2", poster: "/music-page/type-studio.jpg?v=2" },
    ...(room.options.some((op) => op.heroId === LYRIC_HERO.id) ? [{ key: LYRIC_HERO.id, name: "Lyric Video", line: "Your song with the words on screen, in time.", clip: "/landing/film-loop-lyricvideo.mp4", poster: "/landing/film-loop-lyricvideo.jpg" }] : []),
  ] : null;
  const mvTypeNow = mvTypes && mvStage ? mvTypes.find((x) => x.key === (studioSession ? "studio" : "musicvideo")) || null : null;
  const pickMvType = (key: string) => {
    if (!room) return;
    if (key === LYRIC_HERO.id) { setFromRoom(room.key); enterFormat(LYRIC_HERO.id); return; }
    const was = mvSet === "studio";
    if ((key === "studio") !== was) { setMvSet(key === "studio" ? "studio" : ""); if (!songJob.song) setTreatment(null); }
    setMvAsk(false);
    navigate({ search: `?room=${room.key}&way=${key}` }, { preventScrollReset: true });
    window.requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  };
  const askMvType = () => { setMvAsk(true); if (room) navigate({ search: `?room=${room.key}` }, { preventScrollReset: true }); };
  const pickMvPlace = (v: string) => { setMvSet(v); if (!songJob.song) setTreatment(null); };
  /** the type screen's way back to a song left in the making (read once the page is up: it is this browser's) */
  const [leftSong, setLeftSong] = useState<RoomSong<SongMade, Treatment> | null>(null);
  useEffect(() => { if (!mvAsk || room?.kind !== "music") return; try { setLeftSong(readRoomSong<SongMade, Treatment>(window.localStorage.getItem(ROOM_SONG_KEY), Date.now())); } catch { /* private mode */ } }, [mvAsk, room?.kind, songJob.song?.id, songJob.busy, writing]);
  const leftLine = leftSong ? { title: leftSong.treatment?.title || leftSong.setup.topic || t("Your song"), line: leftSong.state === "ready" ? t("Your song is ready. Pick up where you left off.") : t("Your song is being made right now."), href: leftSong.where, live: leftSong.state !== "ready", ...(treatment || writing || songJob.busy ? { onOpen: () => { setMvAsk(false); navigate({ search: leftSong.where.slice(leftSong.where.indexOf("?")) }, { preventScrollReset: true }); } } : {}) } : null;
  const mvTypeRow = mvTypeNow ? (
    <div className="mk-typeline"><img src={mvTypeNow.poster} alt="" /><span><em>{t("Video style")}</em><b>{t(mvTypeNow.name)}</b><small>{t(mvTypeNow.line)}</small></span><button type="button" onClick={askMvType}>{t("Change")}</button></div>
  ) : null;
  // (with the two parts it stands in the video's part, under the song: above "Your song" it said nothing about the song)
  const mvTypeLine = mvParts ? null : mvTypeRow;
  /* THE MUSIC VIDEO PAGE (components/film/MusicPage.tsx) — over the Music room's own state; the Lyric Video keeps the old room */
  const lyricPick = room?.kind === "music" && roomHero === LYRIC_HERO.id;
  const musicPageOn = studioV2On && d.musicPage && room?.kind === "music" && !lyricPick;
  /* WHAT THEIR WORDS SAY FILLS THE CARDS (lib/mv-read.ts) — never one they have set by hand, and a word taken out of the box takes out
   * what it had filled. The words themselves go to the writer whole, whatever was caught. */
  const describeVideo = (v: string) => {
    setTopic(v);
    const r = readVideo(v), h = mvByHand.current, f = mvFilled.current;
    if (!h.genre && r.genre && r.genre !== filmGenre && (d.genres || []).some((g) => g.key === r.genre)) { setFilmGenre(r.genre); setTreatment(null); }
    const fill = (k: "lang" | "place" | "sound", set: (x: string) => void) => { const now = r[k] || ""; if (h[k] || now === (f[k] || "")) return; f[k] = now; set(now); setTreatment(null); };
    fill("lang", setMvLangPick); fill("place", setMvSet); fill("sound", setMvSound);
  };
  const musicPage = musicPageOn && room ? (house: HousePage) => (
    <MusicPage house={house} t={t} back={{ href: "/web/film", onBack: leaveRoom }} topic={topic} ideaMax={IDEA_MAX} onTopic={describeVideo}
      words={songSource === "write" ? roomWords : undefined} stars={musicCasting?.stars || [null, null, null]} people={ownOn ? "" : readVideo(topic).people || ""}
      place={mvSet} onPlace={(v) => { mvByHand.current.place = true; setMvSet(v); setTreatment(null); }}
      genres={d.genres || []} genre={filmGenre} onGenre={(k) => { mvByHand.current.genre = true; setFilmGenre(k); setTreatment(null); }}
      styles={mvStylesNode} langs={<div onClickCapture={() => { mvByHand.current.lang = true; }}>{mvLangsNode}</div>} lang={SONG_LANGS[mvLang]?.native || ""}
      beat={mvSound} onBeat={(v) => { mvByHand.current.sound = true; setMvSound(v.replace(/[\r\n]+/g, " ")); setTreatment(null); }}
      ownSong={songSource === "upload"} songSrc={mvSourceNode}
      rows={[
        { key: "sings", title: t("Who sings?"), now: [artistName || t("The star"), ...featured.map((m) => m.name.trim())].filter(Boolean).join(" & "), body: mvVerseNode },
        { key: "lyrics", title: t("Lyrics on screen"), now: t(CAPTION_STYLES.find((c) => c.key === mvLyrics)?.label || ""), body: mvLyricsNode },
        { key: "pace", title: t("How fast should it cut?"), now: t(PACES[mvPace].label), body: mvPaceNode },
        ...(room.options.length > 1 ? [{ key: "type", title: t("Type of video"), now: t(roomPicked?.name || ""), body: (
          <div className="hv-spots">{room.options.map((o) => <button type="button" key={o.key} className={`hv-spot${roomPick === o.key ? " on" : ""}`} aria-pressed={roomPick === o.key} onClick={() => pickRoom(o.key)}>{t(o.name)}</button>)}</div>
        ) }] : []),
      ]}
      startLabel={songSource === "write" ? (seeds && !roomMoved ? t("Open my video") : t("Make my song")) : t("Make my video")}
      free={songSource === "write" ? t("Free. Hear it before you make the video") : t("Free. See every scene before you make the video")}
      missing={!topic.trim() ? { at: "fr-idea", say: t(ownOn ? "Paste your lyrics first" : songSource === "write" ? "Type a hook or an idea first" : "Say what the song is about") } : songSource === "upload" && !filmSongUrl ? { at: "mp-sound", say: t("Choose a song file") } : null}
      onStart={startRoom} />
  ) : undefined;
  const roomRecap = studioV2On ? (<>
    {/* (THE RECAP — the owner, 2026-12-15: "Last thing before the commit button should repeat back… what is selected. Simply… visuals
        for the avatars. But again, slim and simple"): one line — their faces, then what they picked */}
    {roomPicked ? (() => {
      // (the owner, 2026-12-15: "better with a red outline and description for things that are missing preventing video from being generated")
      const missing = [!topic.trim() ? t(room?.kind === "music" ? (songSource === "upload" ? "Say what happens in the video" : "Type a hook or an idea first") : ideaStep === 2 ? "Type what happens (step 02)" : "Type what happens (step 03)") : "", (mvStage ? mvSet === "own:" : placeOwn !== null && !placeOwn.trim()) ? t("Describe your setting, or pick a place") : "", mvStage && songSource === "upload" && !filmSongUrl ? t("Choose a song file") : ""].filter(Boolean);
      return (
      <div className={`hv-picked${missing.length ? " is-missing" : ""}`} aria-label={t("Your film")}>
        <span className="hv-picked-faces" aria-hidden="true">
          {/* (a music video's faces are its artist and features — the line showed "?" with OMAR on the stage, 12-30) */}
          {mvStage ? [artistPick, ...castExtra.map((x) => x.img)].filter(Boolean).slice(0, 4).map((img) => <img key={img} src={img} alt="" loading="lazy" />) : [...pickedStars, ...(pickedMonster ? [pickedMonster] : [])].slice(0, 4).map((r) => <img key={r.id} src={r.img} alt="" loading="lazy" />)}
          {(mvStage ? !artistPick && !castExtra.length : !pickedStars.length && !pickedMonster) ? <i>{mvStage ? <Ico n="figure" size={15} /> : "?"}</i> : null}
        </span>
        <span className="hv-picked-tx">{topic.trim() ? <q className="hv-picked-plot">{topic.trim()}</q> : null}{[
          mvTypeNow ? t(mvTypeNow.name) : t(roomPicked.name),
          mvStage && !studioSession && mvSet ? (mvSet.startsWith("own:") ? t("Your setting") : t(mvPlaceOf(mvSet)?.label || "")) : "",
          roomNarrOn ? (characterVoice(narratorId)?.label || d.voices.find((v) => v.id === narratorId)?.label || "") : "",
          // (a music video's line says its genre, length and shape: it has no story captions — it read "No captions", 12-30)
          ...(mvStage ? [t((d.genres || []).find((g) => g.key === filmGenre)?.label || ""), lengthLabel(mvSeconds), t(ROOM_SHAPES.find((sh) => sh.key === mvAspect)?.name || mvAspect)] : [captions === "off" ? t("No captions") : t(CAPTION_STYLES.find((x) => x.key === captions)?.label || "")]),
          filmPlace.startsWith("own:") ? t("Your setting") : filmPlace ? (() => { const [pk, sk] = filmPlace.split("/"); const b = roomPlaces.find((p) => p.key === pk); const s = sk ? b?.spots?.find((x) => x.key === sk) : null; return b ? `${t(b.label)}${s ? ` · ${t(s.label)}` : ""}` : ""; })() : "",
          roomEngines ? roomEngines.options.filter((o) => o.key === filmEngine).map((o) => `${o.maker} ${o.res}`)[0] || "" : "",
          roomEngineChips ? (() => { const e = d.storyEngineChips.find((x) => x.id === storyEngine) || d.storyEngineChips[0]; return `${e.key === "seedance25" ? "Seedance 2.5" : "Kling 4"} ${e.resolution}`; })() : "",
        ].filter(Boolean).join(" · ")}</span>
      {missing.length ? <span className="hv-picked-miss" role="status">{t("Still needed:")} {missing.join(" · ")}</span> : null}
      </div>
      );
    })() : null}
  </>) : null;
  // (a format's badge — since the ROWS, 2026-11-26, the builder's Genre card's icon, on the genre's own tint)
  const fmtIcon = (key: string, told = false) => {
    // (an anime style's badge is a spark — drawn, where a Story's is the told book: anime-styles.ts, 2026-11-26)
    if (animeStyleOf(key)) return <svg viewBox="0 0 24 24"><path d="M11.5 3.4c.6 3.9 1.7 5 5.6 5.6-3.9.6-5 1.7-5.6 5.6-.6-3.9-1.7-5-5.6-5.6 3.9-.6 5-1.7 5.6-5.6z" /><path d="M18.2 14c.3 1.8.8 2.3 2.6 2.6-1.8.3-2.3.8-2.6 2.6-.3-1.8-.8-2.3-2.6-2.6 1.8-.3 2.3-.8 2.6-2.6z" /></svg>;
    if (told) return <svg viewBox="0 0 24 24"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v15a2 2 0 0 0-2-2H2z" /><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v15a2 2 0 0 1 2-2h8z" /></svg>;
    if (key === "musicvideo" || key === "kidsmusicvideo") return <svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>;
    if (key === "moral") return <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
    if (key === "horror") return <svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7v12l2.5-2 2.5 2 2-2 2 2 2.5-2 2.5 2V9a7 7 0 0 0-7-7z" /><circle cx="9.5" cy="10" r="1" /><circle cx="14.5" cy="10" r="1" /></svg>;
    if (key === "kidstv") return <svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" /><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="9.5" cy="12" r="1" /><circle cx="14.5" cy="12" r="1" /><path d="M9 16c1 1 5 1 6 0" /></svg>;
    return <svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="2.5" /><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 7h5M17 17h5" /></svg>;
  };
  /** A WIDE SCREEN'S ARROWS (FS_SHELF_GO): one click moves a shelf four posters, the way the arrow points (in
   *  a right-to-left page the row runs the other way). It glides — but not for anyone who asks for less motion. */
  const stepShelf = (el: HTMLElement, dir: -1 | 1) => {
    const row = el.closest(".fs-shelf")?.querySelector<HTMLElement>(".fs-fmtgrid");
    if (!row) return;
    const one = row.querySelector<HTMLElement>(".fs-fmt");
    const cs = getComputedStyle(row);
    const step = one ? 4 * (one.offsetWidth + (parseFloat(cs.columnGap) || 12)) : row.clientWidth * 0.8;
    const reduce = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: dir * (cs.direction === "rtl" ? -1 : 1) * step, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className={`fs-wrap${look === "dark" ? " fs-theater" : ""}`} data-theme={look}>
      <style dangerouslySetInnerHTML={{ __html: FS_STYLE }} />
      {/* THE FILM KIT (components/film): the starters under the idea box, the scene board — in both themes; it
          reads the theme from this root's data-theme, and its rules are its own (fk-) */}
      <style dangerouslySetInnerHTML={{ __html: FILM_KIT_CSS }} />
      {/* a wide screen's arrows on a shelf that runs on (FS_SHELF_GO) — only while the shelves are shown */}
      {!entered && <style dangerouslySetInnerHTML={{ __html: FS_SHELF_GO }} />}
      {/* the lobby and the rooms (FILM_ROOMS_CSS: its own palette, light — and dark for a room that runs dark) */}
      {hubs && <style dangerouslySetInnerHTML={{ __html: FILM_ROOMS_CSS }} />}
      {/* THE HOUSE's own sheet (fh-: every rule names the house) — only while a house is open */}
      {house && <style dangerouslySetInnerHTML={{ __html: FILM_HOUSE_CSS }} />}
      {/* …and a GENRE house's own, after it (genre-house-css.ts: every rule names a scene, so Horror never takes one) */}
      {house && genreScene && <style dangerouslySetInnerHTML={{ __html: GENRE_HOUSE_CSS }} />}
      {/* the Lyric Video's card badge and builder, and the Found Footage door (LV_STYLE) — only where they are offered */}
      {(d.lyricVideo || d.foundFootage) && <style dangerouslySetInnerHTML={{ __html: LV_STYLE }} />}
      {/* THE THEATER: this section's DARK theme. Its own stylesheet, mounted only while the dark is chosen
          and only by this page — so the dark (the shell's too) arrives with the Movie Maker and leaves with
          it, and the light theme is the cream page it was. The shell's part is shared (lib/theater-shell.ts)
          and comes first; this page's own rules follow it — one sheet, the rules in the order they had. */}
      {/* (`look`: the member's theme — or, in a builder entered from a dark room, the dark for that visit: film-rooms.ts → builderLook) */}
      {look === "dark" && <style dangerouslySetInnerHTML={{ __html: THEATER_SHELL_CSS + FS_THEATER }} />}
      {/* KEEP IN MY CAST — the one character dialog, opened on a story's own character (its styles ride in FS_STYLE) */}
      <CharacterForge open={!!keep} seed={keep} onClose={() => setKeep(null)} />
      {/* the ID card of the face pointed at (a mouse) or held (a finger) — for every picker on the page */}
      <CastPeek peek={peek} targets={peekTargets} />

      {/* The "Make a movie" hero shows only while picking a format — once a format is chosen, its own
          banner (fs-hero) REPLACES it so there aren't two stacked headers. */}
      {!entered && !hubs && (
      <div className={`fs-head${anim === "in" ? " throw" : ""}`}>
        {/* A reel of real renders, one per format, instead of one clip on a loop. */}
        <HeroReel clips={HERO_REEL.filter((c) => !c.key || heroes.some((h) => h.media === c.key))} onShow={setReelKey} />
        <span className="fs-head-scrim" aria-hidden="true" />
        <div className="fs-head-copy">
          <span className="fs-head-eyebrow"><Ico n="film" size={13} /> {t("Easymode Studio")}</span>
          <b>{t("Make a movie.")} <em>{t("Just describe it.")}</em></b>
          {/* THE GUIDE BOX: the builder's own idea, raised to the top — it says where it would be made, and Start takes it
              there. Nothing is made from here. */}
          <form className="fs-ask" onSubmit={(e) => { e.preventDefault(); startIdea(); }}>
            <input id="fs-ask-in" className="fs-ask-in" type="text" value={topic} maxLength={IDEA_MAX} autoComplete="off" enterKeyHint="go"
              placeholder={t("Got an idea? Type it here")} aria-label={t("What's your movie about?")} aria-describedby="fs-ask-line"
              onChange={(e) => setTopic(e.target.value.replace(/[\r\n]+/g, " "))} />
            <button type="submit" className="fs-ask-go">{t("Start")} <span aria-hidden="true">▶</span></button>
          </form>
          <span id="fs-ask-line" className="fs-ask-line" aria-live="polite">
            {idea && guessName ? (<>
              {t("We'd make this:")}
              <button type="button" className="fs-ask-pick is-way" onClick={showGuess}>{t(guessName)} <span aria-hidden="true">▾</span></button>
              {guessPick ? <button type="button" className="fs-ask-pick" onClick={showGuess}>{t(guessPick)} <span aria-hidden="true">▾</span></button> : null}
            </>) : t("We'll take you to the right place with your idea in it. Nothing is made yet.")}
          </span>
          <div className={`fs-ask-ideas${askUrge ? " is-urge" : ""}`}>
            {starters.map((st, i) => <button type="button" key={st.text} style={{ ["--i" as string]: i }} onClick={() => pickStarter(st)}>{t(st.text)}</button>)}
          </div>
        </div>
        {/* what is playing — and a way straight into making one */}
        {(() => {
          // (a reel clip is keyed by its poster media; the hero it shows off is the one with that media)
          const playing = reelKey ? heroes.find((h) => h.media === reelKey) : null;
          return playing ? (
            <button type="button" className="fs-head-tag" key={reelKey} onClick={() => enterFormat(playing.id)}>
              <i aria-hidden="true" />{t(playing.name)}<em> · {t("made here")}</em>
            </button>
          ) : null;
        })()}
      </div>
      )}

      {/* ───────── Pick a format, cinematic ─────────
          Land on a 2-up grid of poster cards. Tap one → the letterbox sweeps shut and it opens, like a
          title card, into THAT format's builder (no doom-scroll past tiles you aren't using). */}
      {/* A MUSIC VIDEO IN THE MAKING IS KEPT (mv-draft.ts): found in this browser on arrival, offered back
          with one tap. "Not now" only puts the card away — nothing is thrown out. */}
      {/* (…offered in the lobby and in the Music room — it stood on top of every other room and its builder too, 12-30) */}
      {draft && !seeds && !mvTidy && !drawnReady && !lyricOn && (!room || room.kind === "music") && (
        <div className="mm-kept" role="status">
          {draft.seeds.imgs.find(Boolean) ? <img className="mm-kept-pic" src={draft.seeds.imgs.find(Boolean) as string} alt="" /> : null}
          <div className="mm-kept-txt">
            <b>{t("Your music video is still here")}</b>
            <span>{t("{n} scenes drawn", { n: draftScenes(draft) })}{draft.topic ? ` · “${draft.topic}”` : ""}</span>
          </div>
          <button type="button" className="mm-kept-go" onClick={resumeDraft}>{t("Pick it up")}</button>
          <button type="button" className="mm-kept-x" onClick={() => setDraft(null)} aria-label={t("Not now")} title={t("Not now")}>✕</button>
        </div>
      )}
      {/* NEXT EPISODE (film-series.ts): the member's latest story films — one per series — each one tap from
          its next episode: the same format, cast, look and voices, and the writer knows what happened. */}
      {!entered && !room && !hubs && (() => {
        const eps =(d.nextEpisodes || []).filter((c) => heroes.some((h) => h.id === c.heroId));
        return eps.length ? (
          <section className={`fs-eps${anim === "in" ? " throw" : ""}`} aria-labelledby="fs-eps-h">
            <h2 id="fs-eps-h" className="fs-eps-h">{t("Next episode")}</h2>
            <div className="fs-eps-row">
              {eps.map((c) => (
                <button type="button" key={c.from} className="fs-ep-card" onClick={() => startEpisode(c)} aria-label={t("Make episode {n} of “{title}”", { n: c.episode, title: c.title })}>
                  {/* the film's own POSTER when it made one (story-poster.ts) — else its first frame, in the same shape */}
                  <img className="fs-ep-pic" src={c.poster || `/vthumb/${c.video.split("?")[0].split("/").pop()}`} alt="" loading="lazy" decoding="async"
                    onError={(e) => { const el = e.currentTarget; if (c.poster && el.dataset.fell !== "1") { el.dataset.fell = "1"; el.src = `/vthumb/${c.video.split("?")[0].split("/").pop()}`; } else el.style.visibility = "hidden"; }} />
                  <span className="fs-ep-txt">
                    <b>{c.title}</b>
                    <span><Ico n="film" size={12} /> {t("Episode {n}", { n: c.episode })}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null;
      })()}
      {/* A STORY ROOM'S DRAFT, OFFERED (FILM_DRAFT_KEEP): one quiet line above the room — never put back unasked. (In the
          Horror house it is the studio's first thing — FilmHouse's `offer`: above the hall it pushed the house, fitted to
          the screen, 70 px down. The repair of round 11.) */}
      {!entered && !house && draftLine}
      <div className="fs-switch">
        {/* THE LOBBY — a door per room — or THE ROOM behind the door that was tapped (film-rooms.ts, FilmRooms.tsx). The
            light cream theme whatever the app's switch says; Horror's room, and Caught on Cam's, run dark. `framed`: its
            tone is not the page's around it, so it stands as a panel. Start is a tile's own way into the builder. */}
        {!entered && hubs && (room ? (house && mvTypes && mvAsk ? (
          <MusicTypes kept={leftLine} types={mvTypes} onPick={pickMvType} onBack={leaveRoom} t={t} />
        ) : house ? (
          /* THE HOUSE (HorrorHouse.tsx): the room's own props, on the room's own handlers — and what only a house shows:
             every monster of the cast (stock and the member's own) for its far doorway, and the member's films for its shelf */
          <FilmHouse key={room.key} room={room} lockWay={!!wayOf(room) || mvStage} away={anim === "in"} arrive={houseSeen.current !== room.key} topic={topic} ideaMax={IDEA_MAX} onTopic={setTopic}
            pick={roomPick} onPick={pickRoom} starters={roomStarters(room, roomPick, d.day)} cast={roomCast} stillOf={stillOf}
            monsters={d.roster.filter((r) => r.kind === "monster").map(roomFace)} films={d.roomFilms[room.key] || []}
            scene={genreScene} parts={genreScene ? GENRE_PARTS : null} onSpecial={takeSpecial} teller={tellerRow} ideas={houseIdeas}
            onBack={mvTypes ? askMvType : leaveRoom} onStart={startRoom} onCamera={handOffIdea} offer={mvTypeLine ? <>{draftLine}{mvTypeLine}</> : draftLine}
            startLabel={mvStage ? (drawnReady || seeds && !roomMoved && (songSource === "upload" || (wroteSet.current === mvSet && wroteStar.current === (artistPick || ""))) ? t("Back to my scenes") : t("Draw my scenes")) : undefined} startNote={mvStage ? t("Free. See every scene before you make the video") : undefined} tipsAt={mvStage ? (partNow === "video" || (!partNow && songIn) ? (songSource !== "upload" && !songHeld ? "changed" : "video") : songSource === "upload" ? "upload" : songJob.song ? (songIn && !songHeld ? "changed" : "sung") : treatment || writing ? "song" : "start") : undefined}
            partsBar={mvTabs} held={mvHeld || undefined} backLabel={mvTypes ? t("Back") : undefined}
            words={mvStage && songSource === "write" ? roomWords : undefined} page={musicPage} songStep={partNow === "video" && mvTypeRow ? <>{roomSong}{mvTypeRow}</> : roomSong}
            extras={roomExtras} engines={roomEngines} recap={roomRecap} lenStep={mvStage ? (mvParts ? 0 : ideaStep) + (studioSession ? 4 : 5) : roomLenStep}
            v2={studioV2On ? HALL_V2 : null} v2Summary={roomSummaryV2}
            rates={roomRates.length ? Object.fromEntries(roomRates.map((x) => [x.key, x.rate!.perSecond])) : null} ratesFree={roomRates.some((x) => x.rate!.free)}
            samples={roomSamples(room)} length={mvParts ? null : mvLength || roomLength} lengthNote={roomLength && storyHasWork ? t("Your script is written — a new length writes it again.") : roomLength && writing ? `… ${t("Writing your story")}` : undefined} shape={mvShape || roomShape}
            engine={!studioV2On && roomPick === "told" && d.storyMotion && d.storyEngineChips.length > 1 ? <StoryEnginePick value={storyEngine} onPick={setStoryEngine} chips={d.storyEngineChips} tokens={engTokens} t={t} /> : null}
            extrasTop={roomExtrasTop} topSteps={roomTop}
            total={roomTotalSaid} surprise={roomCasting ? { armed: wipeArm === "room:surprise", onTap: surpriseRoom } : null}
            spoken={langOn ? (
            // (THE ROOMS HAD NO WAY TO CHANGE IT — a tester, 12-21: "video urdu select i try to change English but not worked": the menu at
            //  the top is the page's own language; what the films are SPOKEN in is this)
            <LangChips value={storyLang} armed={wipeArm.startsWith("lang:") ? wipeArm.slice(5) : null} onPick={pickStoryLang} label={t("What language should it speak?")} note={t("That starts your script over — tap it again to go ahead.")} />
          ) : null}
            casting={roomCasting || musicCasting} summary={roomSummary} t={t} />
        ) : (
          <FilmRoom key={room.key} room={room} framed={(theme === "dark") !== !!room.dark} away={anim === "in"} topic={topic} ideaMax={IDEA_MAX} onTopic={setTopic}
            pick={roomPick} onPick={pickRoom} starters={roomStarters(room, roomPick, d.day)} cast={roomCast} stillOf={stillOf}
            onBack={leaveRoom} onStart={startRoom} onCamera={handOffIdea} drawn={roomDrawn}
            rates={roomRates.length ? Object.fromEntries(roomRates.map((x) => [x.key, x.rate!.perSecond])) : null} ratesFree={roomRates.some((x) => x.rate!.free)}
            samples={roomSamples(room)} length={roomLength} lengthNote={roomLength && storyHasWork ? t("Your script is written — a new length writes it again.") : roomLength && writing ? `… ${t("Writing your story")}` : undefined} shape={roomShape}
            total={roomTotalSaid} surprise={roomCasting ? { armed: wipeArm === "room:surprise", onTap: surpriseRoom } : null}
            casting={roomCasting || musicCasting} summary={roomSummary} t={t} />
        )) : (
          // THE PREMIERE (the owner, 2026-12-21, of mock-up N: "i like it, run it") — the lobby: the genres as 3D DVD cases, the
          // three Only-on-EasyMode rooms, and Quick clips (the page's own Short, where it is offered)
          <FilmPremiere rooms={rooms} ring={ringDoor} framed={theme === "dark"} stillOf={stillOf} onOpen={openRoom}
            dontKnow={d.dontKnow ? { onOpen: () => navigate("/web/ideas") } : null}
            onMeme={() => navigate("/web/meme")}
            tell={{ rate: filmQuoteAsIs({ way: "narrated", still: !d.storyMotion, scenes: 6, ...(d.storyMotion ? { engine: TELL_ENGINES.hd } : {}) }).rate, onPick: (k) => navigate(`/web/narrated?f=${k}`), onAll: () => navigate("/web/narrated") }}
            shorts={d.quickClips ? {
              busy: shortFetcher.state !== "idle", ok: !!shortFetcher.data?.ok, error: shortFetcher.data?.error || null, jobId: shortFetcher.data?.shortJob || null,
              costOf: (n) => (d.quickFree ? t("Free for you") : t("{n} tokens", { n: quickTokens(n) })),
              submit: (a) => shortFetcher.submit({ intent: "short", shortIdea: a.idea, shortRoom: a.room, shortSeconds: String(a.seconds), shortAspect: a.aspect }, { method: "post" }),
            } : null}
            episodes={(() => {
        const eps =(d.nextEpisodes || []).filter((c) => heroes.some((h) => h.id === c.heroId));
        return eps.length ? (
          <section className={`fs-eps${anim === "in" ? " throw" : ""}`} aria-labelledby="fs-eps-h">
            <h2 id="fs-eps-h" className="fs-eps-h">{t("Create the next episode")}</h2>
            <div className="fs-eps-row">
              {eps.map((c) => (
                <button type="button" key={c.from} className="fs-ep-card" onClick={() => startEpisode(c)} aria-label={t("Make episode {n} of “{title}”", { n: c.episode, title: c.title })}>
                  {/* the film's own POSTER when it made one (story-poster.ts) — else its first frame, in the same shape */}
                  <img className="fs-ep-pic" src={c.poster || `/vthumb/${c.video.split("?")[0].split("/").pop()}`} alt="" loading="lazy" decoding="async"
                    onError={(e) => { const el = e.currentTarget; if (c.poster && el.dataset.fell !== "1") { el.dataset.fell = "1"; el.src = `/vthumb/${c.video.split("?")[0].split("/").pop()}`; } else el.style.visibility = "hidden"; }} />
                  <span className="fs-ep-txt">
                    <b>{c.title}</b>
                    <span><Ico n="film" size={12} /> {t("Episode {n}", { n: c.episode })}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null;
      })()} t={t} />
        ))}
        {/* A SHORT'S PREVIEW (film-shorts.ts — an operator's): the shot read back, free; "Make it" queues the one job */}
        {!entered && hubs && room && shortPicked && shortOpen ? (() => {
          const idea = topic.trim();
          const p = shortPreview({ idea, room: room.key, seconds: SHORT_SECONDS.def, aspect: "9:16" });
          const cost = shortCost(SHORT_SECONDS.def);
          const busy = shortFetcher.state !== "idle";
          const res = shortFetcher.data;
          return (
            <section id="fs-short" className={`fs-short${room.dark || house ? " is-dark" : ""}`} aria-labelledby="fs-short-h">
              <style dangerouslySetInnerHTML={{ __html: SHORT_CSS }} />
              <h2 id="fs-short-h">{t("Your Short")}</h2>
              {idea.length >= 8 ? (
                <dl>
                  <dt>{t("What happens")}</dt><dd>{p.hook}</dd>
                  <dt>{t("Camera")}</dt><dd>{t(p.camera)}</dd>
                  <dt>{t("Sound")}</dt><dd>{t(p.sound)}</dd>
                  <dt>{t("Length")}</dt><dd>{t("{n} seconds", { n: p.seconds })} · {t(p.shape)} · {t("one shot, no cuts")}</dd>
                </dl>
              ) : <p>{t("Say what happens, in a few words.")}</p>}
              <p className="fs-short-cost">{t("One roll ≈ ${d} ({n} s on Kling 3 Omni) — rolled once more only if it speaks or cuts", { d: cost.pro.toFixed(2), n: p.seconds })}</p>
              <div className="fs-short-row">
                <button type="button" onClick={surpriseShort}><span aria-hidden="true">✦</span> {t("Surprise me")}</button>
                <button type="button" onClick={() => setShortOpen(false)}>{t("Change it")}</button>
                <button type="button" className="fs-short-go" disabled={busy || idea.length < 8}
                  onClick={() => shortFetcher.submit({ intent: "short", shortIdea: idea, shortRoom: room.key, shortSeconds: String(SHORT_SECONDS.def), shortAspect: "9:16" }, { method: "post" })}>
                  {busy ? t("Starting…") : res?.ok ? t("Make another") : t("Make it")} <span aria-hidden="true">▶</span>
                </button>
              </div>
              {res?.ok ? <p className="fs-ok" role="status">{t("Rolling! Your Short lands in your Archive in about {n} min.", { n: 5 })} <a href="/web/archive">{t("Open the Archive")}</a></p>
                : res?.error ? <p className="fs-short-err" role="alert">{res.error}</p> : null}
            </section>
          );
        })() : null}
        {!entered && !hubs && (
          <div className={`fs-shelves${anim === "in" ? " throw" : ""}`}>
            {/* THE ROWS (film-heroes.ts → homeRows — 2026-11-26, that evening). The owner, of the ways and their genre posters
                on his phone: "Because this setup is hard to understand narrated/acted being at the top of the selection looks
                odd and easy to misunderstand. I liked when it was rows designated (the genere tiles are what complicated
                things)". So the shelves of 11-24 again: each row DESIGNATED by how what is on it is told — an icon, a name,
                one line — and its tiles a few FORMATS, never a genre. One tap on a tile opens its builder, where the genre
                is the first card. */}
            {rows.map((row) => (
            <section key={row.key} id={`fs-row-${row.key}`} className={`fs-shelf is-${row.key}${ringRow === row.key ? " is-ring" : ""}`} aria-labelledby={`fs-shelf-${row.key}`}>
              {/* the card's ENGRAVING (THE TICKET, in the stylesheet): a layer that covers the card and cuts
                  itself to the card's shape, so the card itself clips nothing — a picture only */}
              <span className="fs-shelf-wm" aria-hidden="true" />
              <header className="fs-shelf-h">
                <span className="fs-shelf-ico" aria-hidden="true"><Ico n={ROW_ICON[row.key]} size={18} /></span>
                <span className="fs-shelf-txt">
                  <h2 className="fs-shelf-name" id={`fs-shelf-${row.key}`}>{t(row.name)}</h2>
                  {/* (and what is only on EasyMode says so — "Those need to be on display", the owner) */}
                  <span>{t(row.line)}{row.only ? <> · <b className="fs-only"><span aria-hidden="true">✦</span> {t("Only on EasyMode")}</b></> : null}</span>
                </span>
              </header>
          <div className={`fs-fmtgrid${anim === "in" ? " throw" : ""}`}>
            {/* one tile per FORMAT: its picture, its tag, its name (✦ where it is only on EasyMode) and its one short line
                under it; a screen reader hears its whole line. A tile of genres opens the one the guide box's idea names, else
                its first (heroOfTile) — and its zoom key is that hero on the tile's rung (posterKey). */}
            {row.tiles.map((w) => {
              const zk = posterKey(tileHero(w), w.rung);
              return (
              <button type="button" key={w.key} data-tile={w.key} className={`fs-fmt fs-tile is-${w.key}${zoomKey === zk ? " zoom" : ""}${guessTile === w.key ? " is-guess" : ""}`}
                aria-label={[t(w.name), t(w.line), w.tag ? t(w.tag) : "", w.only ? t("Only on EasyMode") : ""].filter(Boolean).join(" · ")} onClick={() => openTile(w)}>
                <span className="fs-fmt-cover">
                  {"art" in w.cover
                    ? <LoopCover k={w.key} still={w.cover.art.still} clip={w.cover.art.clip} strip={w.cover.art.strip} />
                    : <LoopCover k={w.cover.media} loop={w.cover.loop} tall={w.cover.tall} />}
                  {w.tag ? <span className="fs-fmt-tag">{t(w.tag)}</span> : null}
                  <span className="fs-fmt-label">{w.only ? <span className="fs-fmt-kick is-only">✦ {t("Only on EasyMode")}</span> : null}<b>{t(w.name)}</b></span>
                </span>
                <span className="fs-fmt-sub">{t(w.short)}</span>
              </button>
              );
            })}
            {/* CAUGHT ON CAM (film-heroes.ts → CAUGHT_ON_CAM): Found Footage's cameras — each opens its own builder on that
                camera (?camera=), the idea in the box going with it. A door, not a hero this page builds; operators only,
                like the builder it opens. */}
            {row.cameras?.map((c) => (
              <a key={c.key} data-cam={c.key} data-tile={`cam:${c.key}`} className={`fs-fmt fs-door${guessTile === `cam:${c.key}` ? " is-guess" : ""}`} href={`${FOUND_FOOTAGE_DOOR.href}?camera=${c.key}`} aria-label={[t(c.name), t(FOUND_FOOTAGE_DOOR.name)].join(" · ")}
                onClick={() => { if (idea) { try { window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(idea, Date.now())); } catch { /* the camera is still the one asked for */ } } }}>
                <span className="fs-fmt-cover">
                  <LoopCover k={`ff-${c.key}`} still={c.still} clip={c.clip} />
                  {/* (no badge on a camera's card — 2026-11-26, the owner's phone photo: it sat on the footage's own time
                      stamp, "16 MON 02:17:48", and the iPhone's "HD 30"; the row's own header already shows the camera) */}
                  <span className="fs-fmt-label"><b>{t(c.name)}</b></span>
                </span>
              </a>
            ))}
          </div>
              {/* A WIDE SCREEN'S ARROWS (FS_SHELF_GO): a mouse's way along a row that runs on past four — shown only where
                  there is a mouse and room for four; nothing a keyboard or a screen reader steps through */}
              {row.tiles.length + (row.cameras?.length || 0) > 4 && (<>
                <span className="fs-shelf-arrow is-back" aria-hidden="true" onClick={(e) => stepShelf(e.currentTarget, -1)}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg></span>
                <span className="fs-shelf-arrow is-on" aria-hidden="true" onClick={(e) => stepShelf(e.currentTarget, 1)}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg></span>
              </>)}
            </section>
            ))}
          </div>
        )}

        {entered && (
          <div className={`fs-stage${anim === "out" ? " out" : ""}${v2Builder ? " fs-v2b" : ""}`}>
            <div className="fs-hero">
              <img className="fs-hero-blur" src={tellName ? `/narrated/${tell!.format}.jpg` : stillOf(hero?.media || template)} alt="" aria-hidden="true" onError={stillFallback} />
              <img className="fs-hero-art" src={tellName ? `/narrated/${tell!.format}.jpg` : stillOf(hero?.media || template)} alt="" onError={stillFallback} />
              <div className="fs-hero-scrim" aria-hidden="true" />
              <button type="button" className="fs-hero-back" onClick={exitFormat}><span aria-hidden="true">‹</span> {t(tellName ? "Narrated" : v2Builder || tmpl?.lipSyncSinger ? "Back" : "Formats")}</button>
              {tellName ? <div className="fs-hero-ttl">{t(tellName)}</div> : lyricOn ? <div className="fs-hero-ttl">{t(LYRIC_HERO.name)}</div> : v2Builder ? <div className="fs-hero-ttl">{t(tmpl?.lipSyncSinger ? "Your music video" : fromRoom === "horror" ? "Your horror film" : "Your film")}</div> : <div className="fs-hero-ttl">{t(heroTitle)}</div>}
              <div className="fs-hero-sub">{tellName ? t(pictures === "still" ? "Narrated Pictures" : "Narrated Video") : lyricOn ? t(LYRIC_HERO.kick) : v2Builder && tmpl?.lipSyncSinger ? [[artistName, ...castNames].filter(Boolean).join(" + "), t((d.genres || []).find((g) => g.key === filmGenre)?.label || ""), lengthLabel(mvSceneCount * mvSceneSec), t(ROOM_SHAPES.find((sh) => sh.key === mvAspect)?.name || mvAspect)].filter(Boolean).join(" · ") : v2Builder ? [(!treatment && castSentOurs().filmCastOurs ? [] : inFilm).map((r) => r.name).join(" + "), t(roomPick === "acted" ? "Acted Film" : roomPick === "still" ? "Narrated Pictures" : "Narrated Video"), t(ROOM_SHAPES.find((sh) => sh.key === filmAspect)?.name || "")].filter(Boolean).join(" · ") : <>{t(hero?.kick || "")}{hero?.meta ? ` · ${t(hero.meta)}` : ""}</>}</div>
            </div>
            {/* (another GENRE is the same builder — the Genre card changes the template, not the format: nothing rises in
                again; another format does) */}
            <div className={`fs-stepsin${tellName ? " is-tell" : ""}${tellWaits ? " is-tell-waits" : ""}`} key={lyricOn ? LYRIC_HERO.id : genreWay || template}>
            {tellWaits ? <div className="mm-tellroom"><WritersRoom t={t} scary={tmpl?.key === "horror"} writing onWrite={makeStoryboard} error={null} facts={tellTrue} /></div> : null}
            {/* THE LYRIC VIDEO has its own builder (LyricVideoBuilder, below); every other format, the builders here */}
            {lyricOn ? <LyricVideoBuilder t={t} /> : (<>

      {/* ───────── Music Video — the card builder (elegant, Studio-style) ─────────
          One topic field + four summary cards you tap to edit, then Generate.
          Replaces the long-scroll form for the sing lanes only. */}
      {tmpl?.lipSyncSinger && (
        <div className={`mm${songStage ? " is-song" : ""}${mvTidy ? " is-tidy" : ""}`}>
          {mvTidy && !seeds && (seedBusy || writing || chainToScenes) ? <div className="mm-catwait"><WritersRoom t={t} writing mode="scenes" skip={mvDress === "keep" ? [1] : undefined} onWrite={makeStoryboard} error={null} /></div> : null}
          {songStage ? <SongStep treatment={writing ? null : treatment} writing={writing || (chainToScenes && !treatment)} job={songJob} genreLabel={t((d.genres || []).find((g) => g.key === filmGenre)?.label || "")} newVoice={singVoice && !!artistPick} using={seedBusy}
            onMake={(change) => { if (treatment) askSong(treatment, change); }} onUse={() => previewScenes()} /> : null}
          {songFirst && !songStage && songJob.song ? <>
            <SongPlayer slim url={songJob.song.url} title={treatment?.title || t("Your song")} sub={songHeld ? t("Your video uses this exact song.") : t("You changed something, so we sing it again when you make the video.")} seconds={songJob.song.seconds} />
          </> : null}
          <div className="mm-topic">
            <label htmlFor="mm-topic-in">{t("What's your video about?")}</label>
            {/* (a box that GROWS with the idea: it was one line, and a phone showed "late night drive through
                the city, two pe…" — the rest of the idea out of sight. Enter is not a new line; an idea is one.) */}
            <textarea id="mm-topic-in" className="mm-topic-grow" rows={1} value={topic} onChange={(e) => setTopic(e.target.value.replace(/[\r\n]+/g, " "))} maxLength={IDEA_MAX}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
              placeholder={t("e.g. grinding from nothing, staying loyal, winning big")} />
            {ideaChanged && seeds && <p className="mm-note mm-idea-kept" role="status">{t("What you've made stays as it is — start over to use the new idea.")}</p>}
          </div>

          <div className="mm-hint"><span aria-hidden="true">✎</span> {t("Tap each step to set it — we've filled in smart defaults, so you can breeze through and just Make it.")}</div>

          {/* A numbered 1→5 step flow, two across — each box goes green as you set it. */}
          <div className="mm-grid">
            {/* 1 · Artist — pick one of your avatars to STAR, or let us cast one */}
            <button type="button" style={{ order: 1 }} className={`mm-card${openCard === "artist" ? " on" : ""}${stepsDone.artist ? " done" : ""}`} onClick={() => tapCard("artist")}>
              <span className="mm-step" aria-hidden="true">{stepsDone.artist ? <Ico n="check" size={13} /> : 1}</span>
              <span className="mm-card-top">
                {artistPick
                  ? <span className="mm-card-face" style={{ backgroundImage: `url(${artistPick})` }} aria-hidden="true" />
                  : <span className="mm-card-ico c5"><Ico n="presenter" size={20} /></span>}
                <span className="mm-card-ttl"><span className="mm-card-kick">{t("The lead")}</span><b>{t("Star")}</b></span>
              </span>
              <span className="mm-val">{artistPick ? <><Ico n="check" size={12} /> {artistName || t("Your avatar")}{castExtra.length > 0 ? t(" + {n} cast", { n: castExtra.length }) : ""}</> : t("We cast one · or pick your avatar")}</span>
              {castExtra.length > 0 && (
                <span className="mm-card-cast" aria-hidden="true">
                  {[{ img: artistPick, name: artistName }, ...castExtra].filter((m) => m.img).slice(0, 6).map((m, k) => (
                    <span key={`${m.img}-${k}`} className={`mm-card-castface${k === 0 ? " lead" : ""}`} style={{ backgroundImage: `url(${avatarFace(m.img || "")})` }} title={m.name} />
                  ))}
                </span>
              )}
            </button>
            {/* 2 · Genre */}
            <button type="button" style={{ order: 3 }} className={`mm-card${openCard === "genre" ? " on" : ""}${stepsDone.genre ? " done" : ""}`} onClick={() => tapCard("genre")}>
              <span className="mm-step" aria-hidden="true">{stepsDone.genre ? <Ico n="check" size={13} /> : 2}</span>
              <span className="mm-card-top"><span className="mm-card-face" style={{ backgroundImage: `url(/genreimg/${filmGenre})` }} aria-hidden="true" /><span className="mm-card-ttl"><span className="mm-card-kick">{t("The beat")}</span><b>{t("Genre")}</b></span></span>
              <span className="mm-val">{t((d.genres || []).find((g) => g.key === filmGenre)?.label || "Rap / Hip-Hop")}</span>
            </button>
            {/* 3 · Song */}
            <button type="button" style={{ order: 5 }} className={`mm-card${openCard === "song" ? " on" : ""}${stepsDone.song ? " done" : ""}`} onClick={() => tapCard("song")}>
              <span className="mm-step" aria-hidden="true">{stepsDone.song ? <Ico n="check" size={13} /> : 3}</span>
              <span className="mm-card-top"><span className="mm-card-ico c2"><Ico n="sound" size={20} /></span><span className="mm-card-ttl"><span className="mm-card-kick">{t("The song")}</span><b>{songSource === "upload" ? t("Your track") : t("Write me one")}</b></span></span>
              <span className="mm-val">{songSource === "upload" ? (filmSongUrl ? <><Ico n="check" size={12} /> {songName || t("Song uploaded")}</> : t("Upload your own track")) : <>{t("We write + produce it ·")} <b className="mm-free">{t("free")}</b></>}</span>
            </button>
            {/* 4 · Props */}
            <button type="button" style={{ order: 7, ...(MV_PROPS_ON ? {} : { display: "none" }) }} className={`mm-card${openCard === "props" ? " on" : ""}${stepsDone.props ? " done" : ""}`} onClick={() => tapCard("props")}>
              <span className="mm-step" aria-hidden="true">{stepsDone.props ? <Ico n="check" size={13} /> : 4}</span>
              <span className="mm-card-top">{filmProps.length > 0 ? <span className="mm-card-face" style={{ backgroundImage: `url(${propThumb(filmProps[0])})` }} aria-hidden="true" /> : <span className="mm-card-ico c3"><Ico n="gem" size={20} /></span>}<span className="mm-card-ttl"><span className="mm-card-kick">{t("The extras")}</span><b>{t("Props")}</b></span></span>
              {filmProps.length > 0 ? (
                <span className="mm-vchips">{filmProps.slice(0, 3).map((k) => { const p = (d.props || []).find((x) => x.key === k); const cp = customProps.find((x) => x.key === k); return <span className="mm-chip" key={k}>{cp ? cp.label : t(p?.name || k)}</span>; })}{filmProps.length > 3 && <span className="mm-chip">+{filmProps.length - 3}</span>}</span>
              ) : <span className="mm-val mm-muted">{t("none yet · tap to add tigers, cars, chains…")}</span>}
            </button>
            {/* 5 · Length */}
            <button type="button" style={{ order: 9 }} className={`mm-card${openCard === "length" ? " on" : ""}${stepsDone.length ? " done" : ""}`} onClick={() => tapCard("length")}>
              <span className="mm-step" aria-hidden="true">{stepsDone.length ? <Ico n="check" size={13} /> : MV_PROPS_ON ? 5 : 4}</span>
              <span className="mm-card-top"><span className="mm-card-ico c4"><Ico n="film" size={20} /></span><span className="mm-card-ttl"><span className="mm-card-kick">{t("The cut")}</span><b>{t("Length")}</b></span></span>
              <span className="mm-val">{mvSceneCount === 1 ? t("{len} · 1 scene", { len: lengthLabel(mvSceneCount * mvSceneSec) }) : t("{len} · {n} scenes", { len: lengthLabel(mvSceneCount * mvSceneSec), n: mvSceneCount })}</span>
            </button>
            {/* 6 · Pace — how fast it is cut. Rap cuts fast, a country ballad lingers; the genre picks, you can overrule. */}
            <button type="button" style={{ order: 11 }} className={`mm-card${openCard === "pace" ? " on" : ""}${stepsDone.pace ? " done" : ""}`} onClick={() => tapCard("pace")}>
              <span className="mm-step" aria-hidden="true">{stepsDone.pace ? <Ico n="check" size={13} /> : MV_PROPS_ON ? 6 : 5}</span>
              <span className="mm-card-top"><span className="mm-card-ico c1"><Ico n="scissors" size={20} /></span><span className="mm-card-ttl"><span className="mm-card-kick">{t("The edit")}</span><b>{t("Pace")}</b></span></span>
              <span className="mm-val">{t(PACES[mvPace].label)} · {pacePick ? t("your pick") : t("set by the genre")}</span>
            </button>

            {/* Each step's options live INSIDE the grid, full-width right after its own card (via CSS
                `order`), so tapping a step opens its options AT the card — never buried down the page. */}
          {openCard === "artist" && (
            <div className="mm-opts mm-opts-grid" style={{ order: 2 }}>
              <div className="mm-opts-h">{t("Who's the star?")}</div>
              <div className="mm-opts-sub">{t("Swipe to pick who stars — your avatars, or make a new one. That exact face performs every scene.")}</div>
              {/* (ONE cast picker — CastFaceRow, FilmRooms.tsx — this star picker and a house's hall alike) */}
              <CastFaceRow t={t} icons={castIcons} hint={peekHint}
                auto={{ label: t("Auto-cast"), title: t("Auto-cast"), on: artistPick === "", onPick: () => setArtistPick("") }}
                create={artistCreate} upload={{ busy: artistPhotoBusy, onFile: uploadArtistPhoto }}
                faces={[...customArtists.map((ca, i) => ({ key: `ca${i}`, img: ca.img, name: ca.name, on: artistPick === ca.img })),
                  ...mvRoster.map((r) => ({ key: r.id, img: r.img, name: r.name, on: artistPick === r.img, extra: peekOn(`star:${r.id}`, r, artistPick === r.img, () => setArtistPick(r.img)) }))]}
                onPick={(f) => setArtistPick(f.img)} />
              {artistMakerFetcher.data?.error && <p className="fs-err">{artistMakerFetcher.data.error}</p>}
              {artistPick && (
                <div className="mm-gender">
                  <span className="mm-gender-lbl">{t("Voice")}</span>
                  <div className="mm-gender-seg">
                    <button type="button" className={`mm-gender-opt${artistGender === "m" ? " on" : ""}`} aria-pressed={artistGender === "m"} onClick={() => setArtistGender("m")}>{t("Male")}</button>
                    <button type="button" className={`mm-gender-opt${artistGender === "f" ? " on" : ""}`} aria-pressed={artistGender === "f"} onClick={() => setArtistGender("f")}>{t("Female")}</button>
                  </div>
                  <span className="mm-gender-hint">{t("Sets the singing voice — check it matches an uploaded face")}</span>
                </div>
              )}
              {artistPick && <div className="mm-artist-wd">{outfitSlider(artistPick, artistName || t("the star"))}</div>}
              {outfitFetcher.data?.error && <p className="fs-err">{outfitFetcher.data.error}</p>}
              {/* The CAST LIBRARY — optional extra people beyond the lead. Pick faces (your avatars or the
                  roster), name them; on the scenes below you choose who's in each shot. */}
              <div className="mm-castlib">
                <div className="mm-castlib-h">{t("The rest of your cast")} <span className="mm-castlib-badge">{t("optional")}</span></div>
                <div className="mm-opts-sub">{t("Add up to 2 co-stars — a love interest, a bandmate, a dancer. (The star + 2 keeps every face sharp; more than that and the AI starts warping them.) Name them, then pick who's in each scene below.")}</div>
                {castExtra.length > 0 && (
                  <div className="mm-castlib-list">
                    {castExtra.map((m) => (
                      <div className="mm-castmem-wrap" key={m.img}>
                        <div className="mm-castmem">
                          <button type="button" className={`mm-castmem-face mm-castmem-faceb${wardrobeOpen === m.img ? " on" : ""}`} style={{ backgroundImage: `url(${avatarFace(m.img)})` }} onClick={() => setWardrobeOpen(wardrobeOpen === m.img ? null : m.img)} title={t("Change outfit")} aria-label={t("Change {name}'s outfit", { name: m.name || t("co-star") })}>
                            <span className="mm-castmem-wd" aria-hidden="true"><Ico n="shirt" size={10} /></span>
                          </button>
                          <input className="mm-castmem-name" value={m.name} onChange={(e) => renameCastMemberMv(m.img, e.target.value)} maxLength={24} aria-label={t("Cast member name")} />
                          {/* WHO sings the verse — shown once "Two voices" (below) is on and there is a choice to make */}
                          {featured.length > 0 && singable.length > 1 && canSingImg(m.img)
                            ? <button type="button" className={`mm-castmem-feat${featPick.includes(m.img) ? " on" : ""}`} aria-pressed={featPick.includes(m.img)} disabled={tooShortToFeature && !featPick.includes(m.img)} onClick={() => toggleFeat(m.img)}
                                title={tooShortToFeature ? t("A verse needs a video of 20 seconds or more") : t("{name} sings a verse of the song in their own voice — like a featured artist", { name: m.name || t("This co-star") })}>
                                <Ico n="mic" size={12} /> {featPick.includes(m.img) ? t("Sings a verse") : t("Give a verse")}
                              </button>
                            : null}
                          <button type="button" className="mm-castmem-del" onClick={() => addCastMemberMv(m.img, m.name)} aria-label={t("Remove from cast")}>✕</button>
                        </div>
                        {wardrobeOpen === m.img && outfitSlider(m.img, m.name || t("co-star"))}
                      </div>
                    ))}
                  </div>
                )}
                {/* TWO VOICES — a plain switch, OFF unless the maker turns it on. Adding co-stars puts them
                    in the video; it never makes them sing. (The owner, 2026-11-22: "multiple presenter clips
                    should not mean automatic feature (two voices song) needs to be toggle".) */}
                {singable.length > 0 && (
                  <button type="button" role="switch" aria-checked={featured.length > 0} className={`mm-twovoice${featured.length > 0 ? " on" : ""}`} disabled={tooShortToFeature && featured.length === 0}
                    onClick={() => setFeatPick(featured.length > 0 ? [] : [singable[0].img])}>
                    <span className="mm-switch" aria-hidden="true" />
                    <span className="mm-twovoice-txt">
                      <b>{t("Two voices")}</b>
                      <span>{featured.length > 0
                        ? t("On — {name} sings one verse in their own voice, while they are on screen. {star} sings the rest.", { name: featured.map((m) => m.name.trim()).join(" & "), star: artistName || t("The star") })
                        : tooShortToFeature
                        ? t("A verse needs a video of 20 seconds or more")
                        : t("Off — {star} sings the whole song. Turn on to give a co-star a verse.", { star: artistName || t("The star") })}</span>
                    </span>
                  </button>
                )}
                <div className="mm-artistpick mm-castpick">
                  {customArtists.map((ca, i) => (
                    <button type="button" key={`cx${i}`} className={`fs-rface${castExtra.some((m) => m.img === ca.img) ? " on" : ""}`} title={ca.name} onClick={() => addCastMemberMv(ca.img, ca.name)}>
                      <span className="fs-rface-img" style={{ backgroundImage: `url(${ca.img})` }} />
                      {castExtra.some((m) => m.img === ca.img) && <span className="fs-rface-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                      <span className="fs-rface-name">{ca.name}</span>
                    </button>
                  ))}
                  {mvRoster.map((r) => (
                    <button type="button" key={`cx-${r.id}`} className={`fs-rface${castExtra.some((m) => m.img === r.img) ? " on" : ""}`} title={r.name} onClick={() => addCastMemberMv(r.img, r.name)}
                      {...peekOn(`co:${r.id}`, r, castExtra.some((m) => m.img === r.img), () => addCastMemberMv(r.img, r.name), castExtra.length >= MAX_COSTARS)}>
                      <span className="fs-rface-img" style={{ backgroundImage: `url(${r.img})` }} />
                      {castExtra.some((m) => m.img === r.img) && <span className="fs-rface-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                      <span className="fs-rface-name">{r.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {openCard === "genre" && (
            <div className="mm-opts mm-opts-grid" style={{ order: 4 }}>
              <div className="mm-opts-h">{t("Pick the genre")}</div>
              <div className="mm-opts-sub">{t("Swipe the genres — sets the song and the whole look. One artist performs it across your scenes.")}</div>
              <div className="mm-genrepick">
                {(d.genres || []).map((gr) => (
                  <button type="button" key={gr.key} className={`mm-gtile${filmGenre === gr.key ? " on" : ""}`} onClick={() => { setFilmGenre(gr.key); setTreatment(null); }} title={t(gr.label)}>
                    <span className="mm-gtile-img" style={{ backgroundImage: `url(/genreimg/${gr.key})` }} />
                    {filmGenre === gr.key && <span className="mm-ptile-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                    <span className="mm-gtile-name">{t(gr.label)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {openCard === "song" && (
            <div className="mm-opts mm-opts-grid" style={{ order: 6 }}>
              <div className="mm-opts-h">{t("Your song")}</div>
              <div className="mm-opts-sub">{t("We write AND produce the whole song, free — and you can swap in your own lyrics on the next step. Only upload if you already have a finished recording (an MP3).")}</div>
              <div className="fs-songsrc-seg">
                <button type="button" className={`fs-songsrc-opt${songSource === "write" ? " on" : ""}`} onClick={() => setSongSource("write")}>{t("We produce it")}<small>{t("free · your lyrics ok")}</small></button>
                <button type="button" className={`fs-songsrc-opt${songSource === "upload" ? " on" : ""}`} onClick={() => setSongSource("upload")}>{t("I have a track")}<small>{t("a finished MP3")}</small></button>
              </div>
              {songSource === "upload" && (
                <div className="fs-songup" style={{ marginTop: 12 }}>
                  <input ref={songInputRef} type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/aac,.mp3,.wav,.m4a,.aac" hidden onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void uploadSong(f); }} />
                  <button type="button" className="fs-songup-btn" onClick={() => songInputRef.current?.click()} disabled={songBusy}>
                    {songBusy ? <>… {t("Uploading")}</> : filmSongUrl ? <><Ico n="check" size={14} /> {songName || t("Song uploaded")}</> : <><Ico n="music" size={14} /> {t("Choose a song file")}</>}
                  </button>
                  {filmSongUrl && <p className="fs-hint">{t("We'll build the whole video around your track — artist, director's shots and lip-sync.")}</p>}
                  {songErrLine}
                </div>
              )}
            </div>
          )}
          {openCard === "props" && (
            <div className="mm-opts mm-opts-grid" style={{ order: 8 }}>
              <div className="mm-opts-h">{t("Pick your props")}</div>
              <div className="mm-opts-sub">{t("Tap to add — we weave them into the scenes, tasteful not cheesy. Up to 6, or make your own.")}</div>
              <input ref={propPhotoRef} type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden onChange={(e) => { uploadPropPhoto(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
              <div className="mm-proppick">
                {/* Make your own — AI from a description, or upload your own photo */}
                <button type="button" className={`mm-ptile mm-ptile-new${propMakerOpen ? " on" : ""}`} onClick={() => setPropMakerOpen((v) => !v)} title={t("Create an AI prop")}>
                  <span className="mm-ptile-img mm-ptile-newimg"><Ico n="wand" size={20} /></span>
                  <span className="mm-ptile-name">{t("Create AI prop")}</span>
                </button>
                <button type="button" className="mm-ptile mm-ptile-new" onClick={() => propPhotoRef.current?.click()} title={t("Add your own photo")}>
                  <span className="mm-ptile-img mm-ptile-newimg">{propPhotoBusy ? <span className="mm-ptile-spin" aria-hidden="true" /> : <Ico n="camera" size={20} />}</span>
                  <span className="mm-ptile-name">{propPhotoBusy ? t("Adding…") : t("Add a photo")}</span>
                </button>
                {/* Custom props the merchant made (their photo / AI prop) */}
                {customProps.map((cp) => (
                  <button type="button" key={cp.key} className={`mm-ptile${filmProps.includes(cp.key) ? " on" : ""}`} onClick={() => toggleProp(cp.key)} title={cp.label}>
                    <span className="mm-ptile-img" style={{ backgroundImage: `url(${cp.img})` }} />
                    {filmProps.includes(cp.key) && <span className="mm-ptile-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                    <span className="mm-ptile-name">{cp.label}</span>
                  </button>
                ))}
                {/* Catalog props — real generated photos, not emoji */}
                {(d.props || []).map((pr) => (
                  <button type="button" key={pr.key} className={`mm-ptile${filmProps.includes(pr.key) ? " on" : ""}`} onClick={() => toggleProp(pr.key)} title={pr.name}>
                    <span className="mm-ptile-img" style={{ backgroundImage: `url(/propimg/${pr.key})` }} />
                    {filmProps.includes(pr.key) && <span className="mm-ptile-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                    <span className="mm-ptile-name">{t(pr.name)}</span>
                  </button>
                ))}
              </div>
              {propMakerOpen && (
                <div className="mm-propmaker">
                  <input value={propDesc} onChange={(e) => setPropDesc(e.target.value)} maxLength={120} placeholder={t("e.g. a vintage gold microphone, a pet wolf, a neon skateboard")}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); makeAiProp(); } }} />
                  <button type="button" onClick={makeAiProp} disabled={!propDesc.trim() || makingProp}>
                    {makingProp ? <>… {t("Making")}</> : <><Ico n="wand" size={13} /> {t("Make it — free")}</>}
                  </button>
                </div>
              )}
              {propMakerFetcher.data?.error && <p className="fs-err">{propMakerFetcher.data.error}</p>}
            </div>
          )}
          {openCard === "length" && (
            <div className="mm-opts mm-opts-grid" style={{ order: 10 }}>
              <div className="mm-opts-h">{t("How long?")}</div>
              <div className="mm-opts-sub">{t("Pick the exact length — your video comes out this long, to the second. How many scenes that is follows from the pace: the faster the cut, the more scenes.")}</div>
              <div className="mm-lenpick" role="group" aria-label={t("Video length")}>
                {MV_SECONDS.filter((s) => s <= MV_MAX_SECONDS).map((s) => {
                  const n = sceneCountFor(s, mvSceneSec);
                  return (
                    <button type="button" key={s} className={`mm-lenopt${mvSeconds === s ? " on" : ""}`} aria-pressed={mvSeconds === s} onClick={() => setMvSeconds(s)}>
                      <b>{lengthLabel(s)}</b>
                      <small>{n === 1 ? t("1 scene") : t("{n} scenes", { n })}</small>
                    </button>
                  );
                })}
              </div>
              <div className="mm-opts-sub mm-lentip">{t("Longer = more scenes to shoot, so it takes a bit longer to render (and will cost a little more once pricing's on).")}</div>
            </div>
          )}
          {openCard === "pace" && (() => {
            // what each pace makes of THIS video: how many scenes its length is, and how many times the
            // picture changes (the pace it is at now is counted from its scenes as they stand)
            const paceShape = (p: Pace): { n: number; cuts: number } => {
              const sec = sceneSecondsFor(p);
              const mine = sec === mvSceneSec && !!seeds;
              const n = mine && seeds ? seeds.treatment.scenes.length : sceneCountFor(mvSeconds, sec);
              const roles = Array.from({ length: n }, (_, i) => (mine && seeds ? sceneKind(seeds.treatment.scenes[i], i, n) : defaultRole(i, n, sec)));
              return { n, cuts: cutCount(roles, sec, p) };
            };
            return (
              <div className="mm-opts mm-opts-grid" style={{ order: 12 }}>
                <div className="mm-opts-h">{t("How fast should it cut?")}</div>
                <div className="mm-opts-sub">{t("The genre sets the pace — rap and pop cut fast, a country ballad lingers. Pick one to overrule it. A faster pace is more scenes in the same length.")}</div>
                <div className="mm-lenpick mm-pacepick" role="group" aria-label={t("Pace")}>
                  {PACE_KEYS.map((p) => {
                    const { n, cuts } = paceShape(p);
                    return (
                      <button type="button" key={p} className={`mm-lenopt${mvPace === p ? " on" : ""}`} aria-pressed={mvPace === p} onClick={() => setPacePick(p)}>
                        <b>{t(PACES[p].label)}</b>
                        <small>{t(PACES[p].blurb)}</small>
                        <small className="mm-pace-n">{n === 1 ? t("1 scene") : t("{n} scenes", { n })} · {cuts === 0 ? t("one shot") : cuts === 1 ? t("1 cut") : t("{n} cuts", { n: cuts })}{GENRE_PACE[filmGenre] === p ? ` · ${t("this genre's own")}` : ""}</small>
                      </button>
                    );
                  })}
                </div>
                {pacePick && <button type="button" className="mm-pace-auto" onClick={() => setPacePick("")}><Ico n="refresh" size={12} /> {t("Let the genre decide")}</button>}
                {seeds && <div className="mm-opts-sub mm-lentip">{t("Slow is made of longer scenes, so switching to or from Slow makes the scenes again. Medium and Fast share the same scenes.")}</div>}
              </div>
            );
          })()}
          </div>{/* /mm-grid — cards + their inline option panels */}

          {/* ONE button does it all (below) — writes the song AND builds the scenes. Here we just show
              the song's title + mood once it's written, as a little header above the filmstrip. */}
          {treatment && (treatment.title || treatment.musicMood) && (
            <div className="mm-preview">
              <div className="fs-treat">
                {treatment.title && <div className="fs-treat-ttl">{treatment.title}</div>}
                {treatment.musicMood && <div className="fs-treat-mood"><Ico n="music" size={12} /> {treatment.musicMood}</div>}
              </div>
            </div>
          )}
          {treatmentFetcher.data?.error && <p className="fs-err">{treatmentFetcher.data.error}</p>}

          {/* The swipeable storyboard filmstrip ONLY (the sideways flow) — autopopulated, re-rollable,
              click-to-edit. The button that builds it lives in the "make & generate" step below. */}
          {mvTidy && !seeds ? null : storyboard(true, undefined, true)}

          {/* FINAL STEP — Make the scenes + Generate, combined in one box. */}
          <div className="mm-gen mm-makegen">
            <div className="mm-makegen-h">{t("Make & generate your video")}</div>
            <div className="mm-aspect" role="group" aria-label={t("Shape")}>
              <span className="mm-aspect-lbl">{t("Shape")}</span>
              <div className="mm-aspect-seg">
                {([["9:16", "Vertical"], ["16:9", "Wide"], ["1:1", "Square"]] as const).map(([a, name]) => (
                  <button type="button" key={a} className={`mm-aspect-opt${mvAspect === a ? " on" : ""}${shapeArm === a ? " arm" : ""}`} aria-pressed={mvAspect === a} onClick={() => pickMvAspect(a)}>{shapeArm === a ? t("Tap again to redraw") : t(name)}<small>{a}</small></button>
                ))}
              </div>
            </div>
            {/* (the scenes are drawn IN a shape: once they exist, another shape draws them all again) */}
            {shapeArm && <p className="mm-note mm-shape-warn" role="status">{t("A new shape draws every scene again, and your scene edits start over.")}</p>}
            {/* the song's own lyrics on screen, timed to the singing as it was sung */}
            <div className="mm-aspect" role="group" aria-label={t("Lyrics on screen")}>
              <span className="mm-aspect-lbl">{t("Lyrics on screen")}</span>
              <div className="mm-aspect-seg">
                {(["off", "bold", "subtitles"] as const).map((k) => (
                  <button type="button" key={k} className={`mm-aspect-opt${mvLyrics === k ? " on" : ""}`} aria-pressed={mvLyrics === k} onClick={() => setMvLyrics(k)}>
                    {k === "bold" ? t("Big words") : k === "subtitles" ? t("Subtitles") : t("Off")}
                    <small>{k === "bold" ? t("in time") : k === "subtitles" ? t("each line") : t("none")}</small>
                  </button>
                ))}
              </div>
            </div>
            {tmpl?.lipSyncSinger && artistPick && artistVoiceId && (
              <label className="mm-voicetog">
                <input type="checkbox" checked={singVoice} onChange={(e) => setSingVoice(e.target.checked)} />
                <span className="mm-voicetog-txt">
                  <b><Ico n="music" size={13} /> {t("Sing in {name}'s own voice", { name: artistName || t("your avatar") })} <span className="mm-beta">{t("beta")}</span></b>
                  <small>{t("Your avatar's own voice sings the song instead of a generic singer. The first video with a voice takes about 8 minutes longer while we learn it — after that, about a minute.")}</small>
                </span>
              </label>
            )}
            {/* ONE BUTTON FOR ONE STEP. Before there is a storyboard the big button MAKES it (it used to be a
                dashed button, a disabled "Make the scenes first ↑" under it, and a note saying so again).
                Once there is one, the big button renders it and "Start over" is the small one. */}
            {seeds ? null : (<>
              {sceneSeedsFetcher.data?.error && <p className="fs-err" role="alert">{sceneSeedsFetcher.data.error}</p>}
              {seedBusy && !mvTidy && seedProgressUI()}
            </>)}
            {/* A SONG THEY HEARD IS SUNG AGAIN when a sung word, a scene or the cut speed changed (review 2027-01-02: the only notice was a
                sub-line on the slim player; the make button and the confirm sheet said nothing). Said where the decision is made, with the way back. */}
            {songFirst && seeds && songJob.song && !songHeld ? (
              <p className="mm-resing" role="status"><Ico n="warning" size={16} /><span>{t("You changed something, so we sing it again when you make the video.")}</span>{songOf && askHeld(songOf.ask) && songOf.captions.length === seeds.treatment.scenes.length ? <button type="button" onClick={() => setSeeds((p) => (p ? { ...p, treatment: { ...p.treatment, scenes: p.treatment.scenes.map((s, j) => ({ ...s, caption: songOf.captions[j] })) } } : p))}>{t("Undo")}</button> : null}</p>
            ) : null}
            <Form method="post" onSubmit={(e) => { if (askSlide(e)) return; sigAtSubmit.current = renderSig; }}>
              <input type="hidden" name="intent" value="film" />
              {filmNonce && <input type="hidden" name="filmNonce" value={filmNonce} />}
              <input type="hidden" name="template" value={template} />
              <input type="hidden" name="filmGenre" value={filmGenre} />
              <input type="hidden" name="filmPace" value={mvPace} />
              {tmpl?.lipSyncSinger && d.engineChoice && <input type="hidden" name="filmEngine" value={filmEngine} />}
              <input type="hidden" name="filmSceneSeconds" value={String(mvSceneSec)} />
              <input type="hidden" name="filmCaptions" value={mvLyrics} />
              {songSource === "upload" && filmSongUrl && <input type="hidden" name="filmSongUrl" value={filmSongUrl} />}
              {songFirst && songHeld && songJob.song ? <input type="hidden" name="filmSongId" value={songJob.song.id} /> : null}
              {MV_PROPS_ON && filmProps.length > 0 && <input type="hidden" name="filmProps" value={JSON.stringify(filmProps)} />}
              {customProps.length > 0 && <input type="hidden" name="filmCustomProps" value={JSON.stringify(customProps)} />}
              {artistPick && <input type="hidden" name="filmHeroUrl" value={artistPick} />}
              {castExtra.length > 0 && <input type="hidden" name="filmCastExtra" value={JSON.stringify(castExtra)} />}
              {tmpl?.lipSyncSinger && seeds && castExtra.length > 0 && <input type="hidden" name="filmCastForScene" value={JSON.stringify(resolveCastMap(seeds.treatment.scenes))} />}
              {tmpl?.lipSyncSinger && ((w) => (Object.keys(w).length > 0 ? <input type="hidden" name="filmOutfits" value={JSON.stringify(w)} /> : null))(mvWorn(seeds?.treatment || treatment))}
              {tmpl?.lipSyncSinger && Object.keys(outfitImgs).length > 0 && <input type="hidden" name="filmOutfitImgs" value={JSON.stringify(outfitImgs)} />}
              {tmpl?.lipSyncSinger && artistName && <input type="hidden" name="filmArtistName" value={artistName} />}
              {tmpl?.lipSyncSinger && castNames.length > 0 && <input type="hidden" name="filmCastNames" value={JSON.stringify(castNames)} />}
              {tmpl?.lipSyncSinger && <input type="hidden" name="filmArtistGender" value={artistGender} />}
              {tmpl?.lipSyncSinger && castGenders.length > 0 && <input type="hidden" name="filmCastGenders" value={JSON.stringify(castGenders)} />}
              {tmpl?.lipSyncSinger && <input type="hidden" name="filmAspect" value={mvAspect} />}
              {tmpl?.lipSyncSinger && singVoice && artistPick && songSource !== "upload" && <input type="hidden" name="filmSingVoice" value="1" />}
              {tmpl?.lipSyncSinger && singVoice && artistVoiceId && <input type="hidden" name="filmArtistVoiceId" value={artistVoiceId} />}
              {tmpl?.lipSyncSinger && singingNow.length > 0 && <input type="hidden" name="filmFeature" value={featureAllJson} />}
              <input type="hidden" name="filmTopic" value={topic} /><input type="hidden" name="filmPlace" value={filmPlace} />
              <input type="hidden" name="filmScenes" value={String(scenes)} />{toldNow !== null ? <input type="hidden" name="filmSeconds" value={String(toldNow)} /> : null}{goreOn ? <input type="hidden" name="filmGore" value="1" /> : null}{narrated && pictures === "still" && !isStoryboard ? <input type="hidden" name="filmPictures" value="still" /> : null}
              {(seeds?.treatment || treatment) && <input type="hidden" name="approvedTreatment" value={JSON.stringify(seeds?.treatment || treatment)} />}
              {seeds && <input type="hidden" name="approvedSceneImgs" value={JSON.stringify(seeds.imgs)} />}
              {/* Generating is GATED on making the scenes first — you must script + preview the
                  storyboard (above) before you can spend tokens on the render. */}
              {madeFailed ? <p className="fs-err" role="alert">{t("It didn't finish — your tokens were refunded.")}</p> : null}
              {seeds ? (alreadySent && !madeFailed ? (
                /* (sent: the way back to the Now-filming screen, not a dead button) */
                <button type="button" className="mm-go is-sent" onClick={() => setMakingOpen(true)}><Ico n={madeNow?.url ? "play" : "check"} size={17} /> {madeNow?.url ? t("Your video is ready") : t("Your video is being made")}</button>
              ) : (
                <button type="submit" className="mm-go" disabled={!canGo || rerollingScene !== null}>
                  {rerollingScene !== null ? <>… {t("Scene {n}", { n: rerollingScene + 1 })}: {t("Drawing…")}</>
                    : generating ? <>… {t("Starting your video")}</>
                    : <><Ico n="film" size={17} /> {cost > 0 ? <>{t("Make my video")} · {t("{n} tokens", { n: cost })}</> : t("Make my video")}</>}
                </button>
              )) : (
                <button type="button" className="mm-go" onClick={makeStoryboard} disabled={writing || seedBusy || chainToScenes || !d.hasPlan}>
                  {writing ? <>… {t("Writing your song")}</>
                    : (seedBusy || chainToScenes) ? <>… {t("Building the scenes")}</>
                    : songFirst && !songJob.song ? <><Ico n="music" size={17} /> {t("Make my song")}</>
                    : <><Ico n="wand" size={17} /> {t("Make the scenes — free")}</>}
                </button>
              )}
            </Form>
            {!seeds && <p className="mm-note mm-note-req"><Ico n="check" size={12} /> {t("Free. See every scene before you make the video")}</p>}
            <div className="mm-eta"><Ico n="hourglass" size={13} /> <b>{filmEta({ lipSyncSinger: true, dialogue: false, scenes: mvSceneCount, sceneSec: mvSceneSec, engine: dialogueEngine })}</b></div>
            <p className="mm-note">{cost > 0 ? <>{costLine} · <span className={affordable ? "fs-bal" : "fs-bal low"}>{t("you have {n}", { n: d.tokens })}</span></> : t("Free right now")}</p>
            {!d.hasPlan && <p className="fs-err">{t("Pick a plan on the Dashboard first — film runs on tokens.")}</p>}
            {d.hasPlan && !affordable && <p className="fs-err">{t("Not enough tokens for this length — shorten it, or top up on the Plans page.")}</p>}
            {actionData?.error && <p className="fs-err">{actionData.error}</p>}
            {/* THE WAYS BACK STAND UNDER THE BUTTON, as quiet links (review 2027-01-02: two buttons as big as it stood right above it) */}
            {seeds ? (mvTidy && fromRoom === "music" ? (
              <div className="mm-tidy2">
                <button type="button" onClick={exitFormat}>{t("Change the set-up")}</button>
                <button type="button" className={redrawArm ? "is-arm" : undefined} onClick={() => { if (!redrawArm) { setRedrawArm(true); window.setTimeout(() => setRedrawArm(false), 3500); return; } setRedrawArm(false); setSeeds(null); previewScenes(); }} disabled={seedBusy}>{redrawArm ? t("Tap again to redraw") : t("Draw every scene again")}</button>
              </div>
            ) : makeBtn()) : null}
            {actionData?.ok && <p className="fs-ok"><Ico n="check" size={14} /> {t("You don't have to wait here. It lands in your Archive when it's ready.")}</p>}
            {makingOpen ? <MakingScreen title={(seeds?.treatment as { title?: string } | undefined)?.title?.trim() || t("Your music video")} ready={madeNow?.url || ""} failed={madeFailed} eta={filmEta({ lipSyncSinger: true, dialogue: false, scenes: mvSceneCount, sceneSec: mvSceneSec, engine: dialogueEngine })} minutes={(() => { const [lo, hi] = sungFilmMinutes(mvSceneCount, { lipSync: true, sceneSec: mvSceneSec }); return (lo + hi) / 2; })()} onBack={() => setMakingOpen(false)} t={t} /> : null}
          </div>
        </div>
      )}

      {/* The classic long-form flow — every format except the Music Video sing lanes. */}
      {!tmpl?.lipSyncSinger && (<>
      {/* Skit only — your product (kept pin-sharp in every scene) */}
      {tmpl?.needsProduct && (
        <div className="fs-card">
          <div className="fs-lbl"><Ico n="camera" size={16} /> {t("Your product")} <span className="fs-free">{t("stays pin-sharp")}</span></div>
          <p className="fs-hint">{t("The real product is the hero of the gag — it's composited into every scene and kept exactly as photographed.")}</p>
          {d.products.length > 0 && (
            <select className="fs-sel" defaultValue="" onChange={(e) => { if (e.target.value !== "") pickCatalog(Number(e.target.value)); }}>
              <option value="">{t("Pick from your store…")}</option>
              {d.products.map((p, i) => <option key={i} value={i}>{p.title}</option>)}
            </select>
          )}
          <div className="fs-prow">
            {prodImage ? <span className="fs-pthumb" style={{ backgroundImage: `url(${prodImage})` }} role="img" aria-label={prodTitle || "product"} /> : <span className="fs-pthumb empty"><Ico n="camera" size={18} /></span>}
            <div className="fs-pfields">
              <input className="fs-in" value={prodTitle} onChange={(e) => setProdTitle(e.target.value)} placeholder={t("Product name")} maxLength={120} />
              <input className="fs-in" value={prodImage} onChange={(e) => { setProdImage(e.target.value); setProdDesc(""); setTreatment(null); }} placeholder={t("or paste a product image URL")} maxLength={2000} />
            </div>
          </div>
        </div>
      )}

      {/* Step 1 — the vibe + length */}
      {/* Describe-first entry — same premium look as the Music Video builder's topic box. */}
      <div className={`mm-topic mm-topic-film${v2Builder && !series && topic.trim() ? " is-said" : ""}`}>
        {/* EDIT STORY: the one line that says what this storyboard is, and what Generate will do */}
        {isStoryboard && narrated && editing && (
          <p className="fs-editline" role="status">
            <Ico n="pencil" size={14} />
            <span>{editing.kept
              ? t("Editing “{title}” — its pictures are kept. Change the words below, then Generate: it lands as a new piece.", { title: editing.title })
              : t("Editing “{title}” — its pictures were not kept, so they will be drawn again.", { title: editing.title })}</span>
          </p>
        )}
        {/* NEXT EPISODE: the one line that says what this is — ✕ makes it an ordinary new film */}
        {isStoryboard && series ? (() => {
          // THE EPISODE BANNER (S10b, 2026-11-25): which episode of what, WHO COMES BACK — their faces as the last one left
          // them, its thing last — and the line it PICKS UP FROM. One calm strip at the top of the builder; nothing in it
          // asks for a tap but the ✕, which makes it an ordinary new film. (A card with neither: the line it always was.)
          const ep = episodeCard.current && episodeCard.current.from === series.from ? episodeCard.current : null;
          const faces = ep ? [...ep.setup.cast.filter((m) => !!m.faceUrl).map((m) => ({ name: m.name, img: m.faceUrl as string, thing: false })), ...ep.setup.returning.map((m) => ({ ...m, thing: false })), ...(ep.thing ? [{ ...ep.thing, thing: true }] : [])].filter((f, k, a) => a.findIndex((x) => x.img === f.img) === k).slice(0, 4) : [];
          const picks = ep?.picksUp || null;
          return (
          <div className={`fs-epline${faces.length || picks ? " fs-epb" : ""}`}>
            <div className="fs-epb-main">
              <label htmlFor="fs-topic-in"><Ico n="film" size={14} /> {t("Episode {n} of “{title}”", { n: series.episode, title: series.title })}</label>
              {(faces.length > 0 || !!picks) && (
                <div className="fs-epb-back">
                  {faces.length > 0 && <span className="fs-epb-faces" aria-hidden="true">{faces.map((f, k) => <span key={f.img} className={`fs-epb-face${f.thing ? " is-thing" : ""}`} style={{ backgroundImage: `url(${f.img})`, ["--i" as string]: k }} title={f.name} />)}</span>}
                  {picks && <span className="fs-epb-picks"><b>{t("Picks up from")}</b> <span className="fs-epb-said"><q>{picks.said}</q>{picks.who ? <span className="fs-epb-who"> — {picks.who}</span> : null}</span></span>}
                </div>
              )}
            </div>
            <button type="button" className={`fs-epline-x${wipeArm === "series:" ? " is-arm" : ""}`} onClick={dropSeries} aria-label={t("Make an ordinary new film instead")} title={t("Make an ordinary new film instead")}><Ico n="x" size={14} /></button>
          </div>
          );
        })() : (
          <label htmlFor="fs-topic-in">{tmpl?.needsProduct ? t("What's the gag?") : narrated ? t("What's your story about?") : tmpl?.sung ? t("What's your song about?") : t("What's your movie about?")}</label>
        )}
        {wipeNote("series:")}
        {/* (PAGE TWO FROM THE ROOM — the owner, 2026-12-15: "the second page now just prompts the original prompt again with an unnecessary
            second CTA"): their idea is quoted back, not asked for again; Back changes it */}
        {v2Builder && !series && topic.trim() ? <p className="fs-v2-said">“{topic.trim()}”</p> : null}
        {/* (THE WRITER'S NUDGE: a story's box asks for who, where and what goes wrong — it no longer promises to
            "surprise you" with a blank; a next episode's may be left empty: it picks up where the last one ended) */}
        <textarea id="fs-topic-in" rows={3} value={topic} onChange={(e) => { setTopic(e.target.value); if (e.target.value.trim()) setNudgeUrge(false); }}
          placeholder={isStoryboard && series ? t("What happens next? (or leave it — we pick up where it ended)") : tmpl?.needsProduct ? t("the joke, the vibe, who's in it… or leave blank and we'll write one") : nudgeable ? t("a sentence or two: who, where, what goes wrong") : t("a theme, a story, a mood… or leave blank and we'll surprise you")} maxLength={IDEA_MAX} />
        {/* the genre's starters, under the box, until there is a script (or the box is asked about again) */}
        {nudgeable && (nudgeUrge || (!treatment && !seeds)) && (
          <StarterNudges starters={dealStarters(template, nudgeSeed, 3, { acted: !narrated })} urge={nudgeUrge} disabled={writing}
            onPick={(text) => { setTopic(text); setNudgeUrge(false); if (window.matchMedia?.("(hover:hover) and (pointer:fine)").matches) document.getElementById("fs-topic-in")?.focus({ preventScroll: true }); }}
            onMore={() => setNudgeSeed((s) => s + 1)} t={t} />
        )}
        {/* …and when the SERVER dealt one (an idea of a word or two), the box holds it now: said once, under it */}
        {!!treatment && !ideaChanged && nudgeFilled.current !== null && topic === nudgeFilled.current && <p className="mm-note mm-idea-kept" role="status">{t("Written from a starter idea — change it and write again to make it yours.")}</p>}
        {ideaChanged && (seeds || treatment) && <p className="mm-note mm-idea-kept" role="status">{isStoryboard && !narrated ? t("Your script stays as it is — Rewrite to use the new idea.") : t("What you've made stays as it is — start over to use the new idea.")}</p>}
        {/* THE LANGUAGE IT IS TOLD IN — हिन्दी and اردو among them (2026-11-24, a tester in Pakistan) */}
        {langOn && (
          <LangChips value={storyLang} armed={wipeArm.startsWith("lang:") ? wipeArm.slice(5) : null} onPick={pickStoryLang} label={t("What language should it speak?")} note={t("That starts your script over — tap it again to go ahead.")} />
        )}
        {!isStoryboard && (
        <div className="fs-len fs-len-topic">
          <span>{t("Scenes")}</span>
          <div className="fs-stepper">
            <button type="button" className={wipeArm === "bump:-1" ? "is-arm" : undefined} onClick={() => orArm("bump:-1", !!treatment, () => bump(-1))} disabled={scenes <= tmpl.minScenes} aria-label={t("Fewer scenes")}>−</button>
            <b>{scenes}</b>
            <button type="button" className={wipeArm === "bump:1" ? "is-arm" : undefined} onClick={() => orArm("bump:1", !!treatment, () => bump(1))} disabled={scenes >= tmpl.maxScenes} aria-label={t("More scenes")}>+</button>
          </div>
          <span className="fs-len-note">{t("≈ {sec}s · {n} AI clips", { sec: scenes * 5, n: scenes })}</span>
        </div>
        )}
        {wipeNote("bump:")}
      </div>
      <div className="mm-hint"><span aria-hidden="true">✎</span> {isStoryboard ? (actedScript ? t("Your script is below — tap any line to change it. Nothing is spent until you Generate.") : t("Tap each step to set it — we've filled in smart defaults, so you can breeze through and just make it.")) : t("Tell us the idea — we write it and film it. Set anything below, or just hit the button.")}</div>

      {/* ───────── The STORY builder — the Music Video's card flow, for the story formats ───────── */}
      {isStoryboard && (() => {
        // HOW LONG (film-length.ts): the slider's stops, from the format's own floor to five minutes — with the length
        // the film HAS among them, wherever that falls (a script taken to twelve lines on the board)
        const lenStops = stopsWith(lenHold(lengthStops(lenWay, { min: narrated ? undefined : tmpl.minScenes, per: lenPer })), scenes);
        // …and the card says what the slider says: "≈ 1:44 · 18 shots". (A shot is 5.8 s, as the films of 2026-11-25
        // ran — the card said 5, and every one ran longer than its card; a told scene 9.5 s, more in a slow voice.)
        const lenLabel = (n: number) => `≈ ${filmClock(lenSecs(n))}`;
        const shapeName = filmAspect === "16:9" ? t("Wide") : filmAspect === "9:16" ? t("Vertical") : t("Square");
        const capName = t(CAPTION_STYLES.find((c) => c.key === captions)?.label || "Off");
        // ONE PLACE TO CAST: what the Cast card and its panel say of a written script's characters
        const castSum = castCardSummary(cast);
        // …and whether the card still asks to be opened: a script has arrived, the step has not been opened since, and somebody has no face
        const castNudge = scripted && !castSeen && !castSum.all;
        // …and in a Horror film, after the stars, the film's thing — "and Howl", "and the woman in the lake" (with its
        // little face once there is one), or "and a monster we pick" — so the card tells the truth at a glance
        const thingLine = thing ? (
          <span className={`mm-cast-thing${thing.img ? " has-face" : ""}`}>
            {thing.img && <span className="mm-cast-thingface" style={{ backgroundImage: `url(${thing.img})` }} aria-hidden="true" />}
            <span className="mm-cast-thingname">{thing.name ? t("and {name}", { name: thingSaid(thing) }) : t("and a monster we pick")}</span>
          </span>
        ) : null;
        const voiceTile = (id: string, label: string, blurb: string) => (
          <div className={`mm-vo${narratorId === id ? " on" : ""}`} key={id}>
            <button type="button" className="mm-vo-pick" aria-pressed={narratorId === id} onClick={() => setNarrPick(id)}><b>{label}</b><small>{blurb}</small></button>
            <button type="button" className="mm-vo-play" onClick={() => playVoice(id)} aria-label={t("Hear {name}", { name: label })} title={t("Hear this voice")}><Ico n="sound" size={15} /></button>
          </div>
        );
        return (
        <div className="mm mm-story">
          <div className="mm-grid">
            {/* GENRE — the FIRST card, where the genre is picked (an anime's style: "The look · Style"). It is a setup step
                now, not a path on the home (the owner: "Genre may be able to be just added at the setup step before seed
                generation"): the card says the genre this builder is in, and its panel holds the genres of its way — a tile
                each, its poster and its word — one tap to change it. Only where there is a genre to pick (genreOn), and then
                the steps after it count on from 2 (stepAt). */}
            {genreOn && hero && (
              <button type="button" ref={genreCardRef} style={{ order: -2 }} className={`mm-card${storyCard === "genre" ? " on" : ""}${storyDone.genre ? " done" : ""}`} aria-expanded={storyCard === "genre"} onClick={() => tapStory("genre")}>
                <span className="mm-step" aria-hidden="true">{storyDone.genre ? <Ico n="check" size={13} /> : 1}</span>
                <span className="mm-card-top"><span className={`mm-card-ico is-genre ${hero.tint}`}>{fmtIcon(hero.tmpl, hero.told === "narrated")}</span><span className="mm-card-ttl"><span className="mm-card-kick">{t(genreWay === "anime" ? "The look" : "The kind")}</span><b>{t(genreWay === "anime" ? "Style" : "Genre")}</b></span></span>
                <span className="mm-val">{t(hero.card)}</span>
              </button>
            )}
            {genreOn && genreSh && storyCard === "genre" && (
              <div className="mm-opts mm-opts-grid" style={{ order: -1 }}>
                <div className="mm-opts-h">{t(genreSh.pick)}</div>
                {/* (one tile per genre of this way, in its order: the genre's own poster — still: nothing plays — and its word;
                    the one this builder is in is pressed. With a script or pictures on the page a tap asks first: pickGenre) */}
                <div className="mm-genres" role="group" aria-label={t(genreWay === "anime" ? "Style" : "Genre")}>
                  {genreSh.heroes.map((h) => (
                    <button type="button" key={h.id} className={`mm-genre${heroId === h.id ? " on" : ""}${wipeArm === `genre:${h.id}` ? " is-arm" : ""}`} aria-pressed={heroId === h.id} aria-label={t(h.name)} onClick={() => pickGenre(h.id)}>
                      <span className="mm-genre-view"><LoopCover k={h.media} loop={false} /></span>
                      {heroId === h.id && <span className="mm-genre-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                      <span className="mm-genre-nm">{t(h.card)}</span>
                    </button>
                  ))}
                </div>
                {wipeArm.startsWith("genre:") && <p className="mm-note mm-shape-warn" role="status">{t(genreWay === "anime" ? "A new style writes it again — tap again to change" : "A new genre writes it again — tap again to change")}</p>}
              </div>
            )}
            {/* 1 · Cast — the ONE place a film is cast. Before a script: who stars, or "we invent them". Once an
                acted film has its script the card is about the SCRIPT'S characters: their faces (a lettered
                disc for anyone not cast yet), their names, and how many have a face. */}
            {/* (…and until the step has been opened once it ASKS — one pulse when it is on screen, one line under
                the faces. It asks; it never opens itself, and Generate never waits on it.) */}
            <button type="button" ref={castCardRef} style={{ order: 1 }} className={`mm-card${storyCard === "cast" ? " on" : ""}${storyDone.cast ? " done" : ""}${castNudge && castLit ? " is-new" : ""}`} onClick={() => tapStory("cast")}>
              <span className="mm-step" aria-hidden="true">{storyDone.cast ? <Ico n="check" size={13} /> : 1 + stepAt}</span>
              {scripted ? (<>
                <span className="mm-card-top">
                  {cast[0]?.faceUrl
                    ? <span className="mm-card-face" style={{ backgroundImage: `url(${cast[0].faceUrl})`, backgroundPosition: "center top" }} aria-hidden="true" />
                    : <span className="mm-card-ico c5"><Ico n="presenter" size={20} /></span>}
                  <span className="mm-card-ttl"><span className="mm-card-kick">{t("The stars")}</span><b>{t("Cast")}</b></span>
                </span>
                <span className="mm-val mm-cast-names">{castSum.names}</span>
                {thingLine}
                <span className="mm-cast-line">
                  <span className="mm-card-cast" aria-hidden="true">
                    {castSum.discs.map((c, k) => (c.img
                      ? <span key={k} className={`mm-card-castface${k === 0 ? " lead" : ""}`} style={{ backgroundImage: `url(${c.img})`, backgroundPosition: "center top", ["--i" as string]: k }} title={c.name} />
                      : <span key={k} className="mm-card-castface is-open" style={{ ["--i" as string]: k }} title={c.name}>{c.letter}</span>))}
                    {castSum.more > 0 && <span className="mm-card-castface is-more" style={{ ["--i" as string]: castSum.discs.length }}>+{castSum.more}</span>}
                  </span>
                  <span className={`mm-cast-count${castSum.all ? " done" : ""}`}>{castSum.all ? <><Ico n="check" size={12} /> {t("Cast")}</> : t("{done}/{total} cast", { done: castSum.done, total: castSum.total })}</span>
                </span>
                {castNudge && <span className="mm-cast-nudge">{t("tap to give them faces (optional)")}</span>}
              </>) : (<>
              <span className="mm-card-top">
                {/* (the next episode of a told story: the characters it invented come BACK, with the faces they
                    had — the card says who, before a word is written. A full-length portrait is shown from the top.) */}
                {pickedStars[0]
                  ? <span className="mm-card-face" style={{ backgroundImage: `url(${pickedStars[0].img})` }} aria-hidden="true" />
                  : seriesOwn[0]
                  ? <span className="mm-card-face" style={{ backgroundImage: `url(${seriesOwn[0].img})`, backgroundPosition: "center top" }} aria-hidden="true" />
                  : <span className="mm-card-ico c5"><Ico n="presenter" size={20} /></span>}
                <span className="mm-card-ttl"><span className="mm-card-kick">{t("The stars")}</span><b>{t("Cast")}</b></span>
              </span>
              {/* (the STARS — in Horror its monster is not one of them: it is named on its own line, after them) */}
              <span className="mm-val">{pickedStars.length ? <><Ico n="check" size={12} /> {pickedStars.map((r) => r.name).join(" + ")}</>
                : seriesOwn.length ? <><Ico n="check" size={12} /> {t("Back: {names}", { names: seriesOwn.map((r) => r.name).join(" + ") })}</>
                : castDrawn ? t("Anime stories draw their own cast, in the style.") : t("We invent them · or pick your own")}</span>
              {pickedStars.length > 1 && (
                <span className="mm-card-cast" aria-hidden="true">
                  {pickedStars.map((r, k) => <span key={r.id} className={`mm-card-castface${k === 0 ? " lead" : ""}`} style={{ backgroundImage: `url(${r.img})` }} title={r.name} />)}
                </span>
              )}
              {!pickedStars.length && seriesOwn.length > 1 && (
                <span className="mm-card-cast" aria-hidden="true">
                  {seriesOwn.map((r, k) => <span key={`${r.name}|${r.img}`} className={`mm-card-castface${k === 0 ? " lead" : ""}`} style={{ backgroundImage: `url(${r.img})`, backgroundPosition: "center top" }} title={r.name} />)}
                </span>
              )}
              {thingLine}
              </>)}
            </button>
            {/* (How it's told is not a step any more: it is the HERO that was picked — film-heroes.ts) */}
            {/* 2 · Length (3 after the Genre card: stepAt — and so on down) */}
            <button type="button" style={{ order: 5 }} className={`mm-card${storyCard === "length" ? " on" : ""}${storyDone.length ? " done" : ""}`} onClick={() => tapStory("length")}>
              <span className="mm-step" aria-hidden="true">{storyDone.length ? <Ico n="check" size={13} /> : 2 + stepAt}</span>
              <span className="mm-card-top"><span className="mm-card-ico c4"><Ico n="film" size={20} /></span><span className="mm-card-ttl"><span className="mm-card-kick">{t("The cut")}</span><b>{t("Length")}</b></span></span>
              <span className="mm-val">{lenLabel(scenes)}{narrated ? ` · ${scenes === 1 ? t("1 scene") : t("{n} scenes", { n: scenes })}` : ""}</span>
              {/* (a told story's rung, said on the card itself — still or moving, and what that comes to) */}
              {narrated && d.storyMotion && (
                <span className={`mm-val mm-val-pics is-${pictures}`}>{t(pictures === "still" ? "Still pictures" : "Moving pictures")}{pictures === "still" && stillCamera !== "gentle" ? <> · {t(STILL_CAMERA_NAMES[stillCamera])}</> : null} · <b>{t("≈ {n} tokens", { n: lenTokens(scenes).toLocaleString("en-US") })}</b></span>
              )}
            </button>
            {/* 3 · Shape */}
            <button type="button" style={{ order: 7 }} className={`mm-card${storyCard === "shape" ? " on" : ""}${storyDone.shape ? " done" : ""}`} onClick={() => tapStory("shape")}>
              <span className="mm-step" aria-hidden="true">{storyDone.shape ? <Ico n="check" size={13} /> : 3 + stepAt}</span>
              <span className="mm-card-top"><span className="mm-card-ico c3"><Ico n="expand" size={20} /></span><span className="mm-card-ttl"><span className="mm-card-kick">{t("The frame")}</span><b>{t("Shape")}</b></span></span>
              <span className="mm-val">{shapeName}</span>
            </button>
            {/* 4 · Captions */}
            <button type="button" style={{ order: 9 }} className={`mm-card${storyCard === "captions" ? " on" : ""}${storyDone.captions ? " done" : ""}`} onClick={() => tapStory("captions")}>
              <span className="mm-step" aria-hidden="true">{storyDone.captions ? <Ico n="check" size={13} /> : 4 + stepAt}</span>
              <span className="mm-card-top"><span className="mm-card-ico c1"><Ico n="article" size={20} /></span><span className="mm-card-ttl"><span className="mm-card-kick">{t("The words")}</span><b>{t("Captions")}</b></span></span>
              <span className="mm-val">{capName}{captions !== "off" ? <> · {t(captions === "bold" ? "big words, in time" : captions === "highlight" ? "the spoken word lights up" : "a line along the bottom")}</> : null}</span>
            </button>
            {/* 5 · Narrator (narrated) or Engine (acted) */}
            <button type="button" style={{ order: 11 }} className={`mm-card${storyCard === "voice" ? " on" : ""}${storyDone.voice ? " done" : ""}`} onClick={() => tapStory("voice")}>
              <span className="mm-step" aria-hidden="true">{storyDone.voice ? <Ico n="check" size={13} /> : 5 + stepAt}</span>
              {narrated
                ? <><span className="mm-card-top"><span className="mm-card-ico c5"><Ico n="headphones" size={20} /></span><span className="mm-card-ttl"><span className="mm-card-kick">{t("The voice")}</span><b>{t("Narrator")}</b></span></span>
                    <span className="mm-val">{narratorName ? t(narratorName) : t("Our pick")}{!narrPick ? <> · {t("our pick for this format")}</> : null}</span></>
                : <><span className="mm-card-top"><span className="mm-card-ico c5"><Ico n="sliders" size={20} /></span><span className="mm-card-ttl"><span className="mm-card-kick">{t("The lens")}</span><b>{t("Engine")}</b></span></span>
                    {d.engineChoice
                      ? <span className="mm-val">{t(filmEngineOption(filmEngine)?.name || "Kling 4")} · {t("≈ {n} tokens / second", { n: String(engineRate(filmEngine)) })}{d.leanAdmin ? <> · {perSecondLabel(filmEngineOption(filmEngine)?.perSecond ?? 0)}</> : null}</span>
                      : <span className="mm-val">{dialogueEngine === "veo" ? t("Veo 3 · premium") : t("Recommended · Kling 3")}</span>}</>}
            </button>
            {/* (The pictures — still or moving — were a sixth card here, "The pictures · Motion", until 2026-11-25: the
                last of six, with no price on it, and the owner never met it. They are chosen in the Length step now,
                under the slider, each with its own estimate: PicturesPick.) */}

            {/* THE CAST STEP'S PANEL — the only cast UI on the page. With no script yet: we cast it, or pick who
                stars. Once an acted film has its script (`scripted`): the script's characters, one row each —
                everything the old "Cast your movie" section below the script did, here (the owner: "we can do
                this in the top"). The picker of before sits behind "Start over with different stars". */}
            {storyCard === "cast" && (
              <div className={`mm-opts mm-opts-grid${scripted ? " mm-castpanel" : ""}`} style={{ order: 2 }}>
                <div className="fs-cast-head">
                  <div className="mm-opts-h">{t("Who's in it?")}</div>
                  {scripted && (
                    <span className={`fs-cast-prog${castSum.all ? " done" : ""}`}>
                      {castSum.all ? <><Ico n="check" size={13} /> {t("Cast locked")}</> : t("{done}/{total} cast", { done: castSum.done, total: castSum.total })}
                    </span>
                  )}
                </div>
                {scripted && (<>
                  <div className="mm-opts-sub">{castSum.all ? t("Every shot now stars the same faces — nobody morphs. Roll camera. 🎬") : t("Give each character a face and a voice once — every shot reuses them. Tap a frame to cast it.")}</div>
                  <div className="fs-cast">
                    {cast.map((c, i) => {
                      const cbusy = castingIndex === i;
                      return (
                        <div className={`fs-actor${c.faceUrl ? " set" : ""}`} key={i}>
                          {c.faceUrl ? (
                            <div className="fs-actor-face">
                              <img src={c.faceUrl} alt={c.name} loading="lazy" />
                              {cbusy && <span className="fs-shot-spin" aria-hidden="true" />}
                              {!cbusy && <span className="fs-actor-badge" aria-hidden="true"><Ico n="check" size={13} /></span>}
                            </div>
                          ) : (
                            <button type="button" className="fs-actor-face fs-actor-cast" disabled={castingIndex !== null} onClick={() => makePortrait(i)} aria-label={t("Cast {name}", { name: c.name })}>
                              <span className="fs-actor-empty"><Ico n="camera" size={22} /><b>{cbusy ? t("Casting…") : t("Cast a face")}</b></span>
                              {cbusy && <span className="fs-shot-spin" aria-hidden="true" />}
                            </button>
                          )}
                          <div className="fs-actor-main">
                            <input className="fs-actor-name fs-actor-name-in" value={c.name} onChange={(e) => setCastName(i, e.target.value)} placeholder={t("Character name")} maxLength={40} disabled={castingIndex !== null} aria-label={t("Character name")} />
                            <textarea className="fs-actor-desc fs-actor-desc-in" value={c.desc} onChange={(e) => setCastDesc(i, e.target.value)} placeholder={tmpl?.cartoon ? t("Describe this cartoon character — look, colors, personality") : t("Describe this character — look, age, vibe")} rows={2} maxLength={400} disabled={castingIndex !== null} aria-label={t("Character description")} />
                            <div className="fs-actor-voice">
                              <select aria-label={t("Voice for {name}", { name: c.name })} value={c.voiceId || ""} disabled={castingIndex !== null} onChange={(e) => setCastVoice(i, e.target.value)}>
                                <option value="">{t("Pick a voice")}</option>
                                {d.myVoices.length > 0 && (
                                  <optgroup label={t("My voices")}>
                                    {d.myVoices.map((v) => <option key={v.voiceId} value={v.voiceId}>{v.label} · {t("your own voice")}</option>)}
                                  </optgroup>
                                )}
                                {/* a cartoon's or a creature's own performed voice — and any character can wear one */}
                                <optgroup label={t("Character voices")}>
                                  {CHARACTER_VOICES.map((v) => <option key={v.id} value={v.id}>{t(v.label)} · {t(v.blurb)}</option>)}
                                </optgroup>
                                <optgroup label={t("People's voices")}>{d.voices.map((v) => <option key={v.id} value={v.id}>{v.label} · {v.blurb}</option>)}</optgroup>
                              </select>
                              <button type="button" className="fs-voice-play" disabled={!c.voiceId} onClick={() => playVoice(c.voiceId)} aria-label={t("Hear this voice")} title={t("Hear this voice")}><Ico n="sound" size={14} /></button>
                            </div>
                            <div className="fs-actor-opts">
                              {c.faceUrl && <button type="button" className="fs-actor-recast" disabled={castingIndex !== null} onClick={() => makePortrait(i)}><Ico n="refresh" size={11} /> {t("Re-cast")}</button>}
                              {cast.length > 1 && <button type="button" className="fs-actor-del" disabled={castingIndex !== null} onClick={() => removeCastMember(i)} title={t("Remove this character")}>✕ {t("Remove")}</button>}
                              {d.roster.length > 0 && (
                                <details className="fs-shot-own fs-actor-roster">
                                  <summary><Ico n="presenter" size={13} /> {t("Pick a presenter")}</summary>
                                  <div className="fs-roster" role="list" aria-label={t("Your presenters")}>
                                    {rosterFor(template).map((r) => (
                                      <button type="button" role="listitem" key={r.id} className={`fs-rface${c.faceUrl === r.img ? " on" : ""}`}
                                        disabled={castingIndex !== null} title={r.name} onClick={() => castPresenter(i, r)}
                                        {...peekOn(`actor${i}:${r.id}`, r, c.faceUrl === r.img, () => castPresenter(i, r), castingIndex !== null)}>
                                        <span className="fs-rface-img" style={{ backgroundImage: `url(${r.img})` }} />
                                        {c.faceUrl === r.img && <span className="fs-rface-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                                        <span className="fs-rface-name">{r.name}</span>
                                      </button>
                                    ))}
                                  </div>
                                  {i === 0 && peekHint}
                                </details>
                              )}
                              <details className="fs-shot-own fs-actor-own">
                                <summary>{t("Use my own photo")}</summary>
                                {d.gallery.length > 0 ? (
                                  <div className="fs-shot-gallery" role="list" aria-label={t("Your images")}>
                                    {d.gallery.map((g) => (
                                      <button type="button" role="listitem" key={g.id} className={`fs-gthumb${c.faceUrl === g.url ? " on" : ""}`}
                                        disabled={castingIndex !== null} title={g.title || t("Use this image")} onClick={() => useCastFace(i, g.url)}>
                                        <img src={g.url} alt={g.title || t("Your image")} loading="lazy" />
                                        {c.faceUrl === g.url && <span className="fs-gthumb-chk" aria-hidden="true"><Ico n="check" size={12} /></span>}
                                      </button>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="fs-gempty">{t("Images you make in Creator show up here to pick from.")}</p>
                                )}
                                <input className="fs-shot-url" type="url" maxLength={2000} defaultValue="" placeholder={t("…or paste an image URL")} onChange={(e) => useCastFace(i, e.target.value)} />
                              </details>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {/* THE FILM'S THING, once the script exists (Horror): the monster picked, as picked — or the threat
                      the writer wrote, by name, with its look, and ONE button that draws it now, free. Its portrait
                      develops in and from then on IS the film's thing (it is sent as the cast's `role: "threat"`
                      entry). Changing WHICH monster rewrites the script, so that is under "Start over" below. */}
                  {thing && (
                    <div className={`mm-thing${thing.img ? " has-face" : ""}${thing.picked ? " is-picked" : ""}`} role="group" aria-label={t("The monster")}>
                      <span className="mm-thing-face">
                        {thing.img
                          ? <img key={thing.img} className="mm-thing-img" src={thing.img} alt={thing.name} />
                          : <span className="mm-thing-dark" aria-hidden="true"><Ico n="eye" size={22} /></span>}
                        {threatDrawing && <span className="fs-shot-spin" aria-hidden="true" />}
                      </span>
                      <span className="mm-thing-main">
                        <span className="mm-thing-kick">{t("The monster")}</span>
                        <b className="mm-thing-name">{thing.name ? thingSaid(thing, true) : t("A monster we pick")}</b>
                        <span className="mm-thing-look">{thing.picked ? t("It never speaks — the story is about it.") : thing.look || t("It is drawn from the script's own words, when it shows.")}</span>
                        {thing.see && (
                          <button type="button" className="mm-thing-see" disabled={threatDrawing} onClick={seeThreat}>
                            <Ico n={thing.img ? "refresh" : "eye"} size={14} /> {threatDrawing ? t("Drawing it…") : thing.img ? t("Another look") : t("See it · free")}
                          </button>
                        )}
                        {!!threatErr && threatErr.toLowerCase() === thing.name.toLowerCase() && !threatDrawing && <span className="mm-thing-err" role="status">{t("It wouldn't draw just now — the film draws it when it's made.")}</span>}
                      </span>
                    </div>
                  )}
                  <button type="button" className="fs-cast-add" onClick={addCastMember} disabled={cast.length >= 8 || castingIndex !== null}>
                    <span aria-hidden="true">＋</span> {tmpl?.cartoon ? t("Add a cartoon character") : t("Add a character")}
                  </button>
                  {/* Lock these voices — ONE switch for the whole cast. Without it the video model voices each line
                      itself (the picked voice is only a hint, and it can drift between shots). */}
                  {cast.some((c) => c.voiceId) && (
                    <label className="fs-lockvoice">
                      <input type="checkbox" checked={lockVoices} onChange={(e) => setLockVoices(e.target.checked)} />
                      <span className="fs-lockvoice-txt">
                        <b><Ico n="mic" size={13} /> {t("Lock these voices")} <span className="fs-lockvoice-beta">{t("beta")}</span></b>
                        <small>{castHasOwnVoice
                          ? t("Your own voice is in this cast, so every character speaks in exactly the voice picked for them — in every shot.")
                          : t("Every character speaks in exactly the voice you picked, in every shot — instead of a voice the video model makes up. The first film with a voice takes a few minutes longer while we learn it.")}</small>
                      </span>
                    </label>
                  )}
                  {portraitFetcher.data?.error && <p className="fs-err">{portraitFetcher.data.error}</p>}
                  {/* (the stars the story was written for: changing them writes a different story, so the picker
                      is one line away — never beside the characters a tap in it would throw away. Not while a
                      face is being cast: the portrait lands by its row NUMBER, so a story started over under it
                      would hand it to somebody else's character.) */}
                  {/* THE OUTFIT SWITCH — one choice for the whole film; it never rewrites the script (state above) */}
                  {outfitOn && (
                    <div className="mm-outfit" role="radiogroup" aria-label={t("Outfits")}>
                      <div className="mm-outfit-h"><Ico n="shirt" size={13} /> <b>{t("Outfits")}</b></div>
                      <div className="mm-outfit-seg">
                        <button type="button" role="radio" aria-checked={outfitNow === "keep"} className={outfitNow === "keep" ? "on" : ""} onClick={() => chooseOutfit("keep")}><Ico n="lock" size={14} /><b>{t("Keep their look")}</b></button>
                        <button type="button" role="radio" aria-checked={outfitNow === "story"} className={outfitNow === "story" ? "on" : ""} onClick={() => chooseOutfit("story")}><Ico n="wand" size={14} /><b>{t("Fit the story")}</b></button>
                      </div>
                      <small>{outfitNow === "keep"
                        ? <>{t("They wear exactly what's in their picture, in every shot.")} <a href="/web/presenters">{t("Make an outfit in Presenters")}</a></>
                        : t("We dress them to fit the story — one outfit each, the same in every shot.")}</small>
                    </div>
                  )}
                  <button type="button" className={`mm-castover${castOver ? " on" : ""}`} aria-expanded={castOver} disabled={castingIndex !== null} onClick={() => { setCastOver((v) => !v); setWipeArm(""); }}>
                    <Ico n="refresh" size={13} /> {t("Start over with different stars")}
                  </button>
                </>)}
                {(!scripted || castOver) && (<>
                {/* (AN ANIME STORY DRAWS ITS OWN CAST, in its style — no faces to pick, one line that says so: `castDrawn`.
                    Its narrator is picked on the Narrator step, as every told story's is.) */}
                <div className="mm-opts-sub">{castDrawn ? t("Anime stories draw their own cast, in the style.") : narrated
                  ? t("Pick up to 3 from your cast and the story is written for them — each one drawn from their own picture in every scene they are in. Pick nobody and we invent the characters.")
                  : t("Pick up to 2 from your cast and the story is written for them — their own face in every shot, and their own voice if they have one. Pick nobody and we invent the characters.")}</div>
                {!castDrawn && (<>
                <div className="mm-artistpick">
                  <button type="button" className={`fs-rface mm-autoface${storyPick.length === 0 ? " on" : ""}${wipeArm === "cast:" ? " is-arm" : ""}`} onClick={() => orArm("cast:", storyPick.length > 0, () => setStoryPick([]))} title={t("We invent the characters")}>
                    <span className="fs-rface-img mm-autoface-img" aria-hidden="true"><Ico n="wand" size={20} /></span>
                    {storyPick.length === 0 && <span className="fs-rface-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                    <span className="fs-rface-name">{t("We cast it")}</span>
                  </button>
                  {starRoster.map((r) => {
                    const on = storyPick.includes(r.id);
                    return (
                      <button type="button" key={r.id} className={`fs-rface${on ? " on" : ""}${wipeArm === `cast:${r.id}` ? " is-arm" : ""}`} title={r.name} aria-pressed={on} disabled={!on && storyPick.length >= maxPick} onClick={() => orArm(`cast:${r.id}`, true, () => toggleStoryPick(r.id))}
                        {...peekOn(`story:${r.id}`, r, on, () => orArm(`cast:${r.id}`, true, () => toggleStoryPick(r.id)), !on && storyPick.length >= maxPick)}>
                        <span className="fs-rface-img" style={{ backgroundImage: `url(${r.img})` }} />
                        {on && <span className="fs-rface-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                        <span className="fs-rface-name">{r.name}</span>
                      </button>
                    );
                  })}
                </div>
                {/* THE MONSTER'S OWN ROW (Horror): "We invent it", or one of the cast's monsters — one at most, a
                    second tap un-picks. Never a star: the two places above are for the two who talk. A pick here
                    with a script on the page rewrites it (the same asking twice as the stars: `orArm`). */}
                {monsterOn && (<>
                  <div className="mm-monster-h"><b>{t("The monster")}</b><small>{t("It never speaks — the story is about it.")}</small></div>
                  <div className="mm-artistpick mm-monsterpick" role="group" aria-label={t("The monster")}>
                    <button type="button" className={`fs-rface mm-autoface${!storyMonster ? " on" : ""}${wipeArm === "cast:monster:" ? " is-arm" : ""}`} aria-pressed={!storyMonster} onClick={() => orArm("cast:monster:", !!storyMonster, () => setStoryMonster(null))} title={t("We invent it")}>
                      <span className="fs-rface-img mm-autoface-img" aria-hidden="true"><Ico n="wand" size={20} /></span>
                      {!storyMonster && <span className="fs-rface-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                      <span className="fs-rface-name">{t("We invent it")}</span>
                    </button>
                    {monsterRoster.map((r) => {
                      const on = storyMonster === r.id;
                      return (
                        <button type="button" key={r.id} className={`fs-rface${on ? " on" : ""}${wipeArm === `cast:monster:${r.id}` ? " is-arm" : ""}`} title={r.name} aria-pressed={on} onClick={() => orArm(`cast:monster:${r.id}`, true, () => pickMonster(r.id))}
                          {...peekOn(`monster:${r.id}`, r, on, () => orArm(`cast:monster:${r.id}`, true, () => pickMonster(r.id)))}>
                          <span className="fs-rface-img" style={{ backgroundImage: `url(${r.img})` }} />
                          {on && <span className="fs-rface-chk" aria-hidden="true"><Ico n="check" size={11} /></span>}
                          <span className="fs-rface-name">{r.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </>)}
                {peekHint}
                {wipeNote("cast:")}
                {/* THE OUTFIT SWITCH — one choice for the whole film; it never rewrites the script (state above) */}
                {outfitOn && (
                  <div className="mm-outfit" role="radiogroup" aria-label={t("Outfits")}>
                    <div className="mm-outfit-h"><Ico n="shirt" size={13} /> <b>{t("Outfits")}</b></div>
                    <div className="mm-outfit-seg">
                      <button type="button" role="radio" aria-checked={outfitNow === "keep"} className={outfitNow === "keep" ? "on" : ""} onClick={() => chooseOutfit("keep")}><Ico n="lock" size={14} /><b>{t("Keep their look")}</b></button>
                      <button type="button" role="radio" aria-checked={outfitNow === "story"} className={outfitNow === "story" ? "on" : ""} onClick={() => chooseOutfit("story")}><Ico n="wand" size={14} /><b>{t("Fit the story")}</b></button>
                    </div>
                    <small>{outfitNow === "keep"
                      ? <>{t("They wear exactly what's in their picture, in every shot.")} <a href="/web/presenters">{t("Make an outfit in Presenters")}</a></>
                      : t("We dress them to fit the story — one outfit each, the same in every shot.")}</small>
                  </div>
                )}
                <a className="mm-pace-auto" href="/web/presenters?forge=1"><Ico n="wand" size={12} /> {t("Create a new character")}</a>
                </>)}
                </>)}
              </div>
            )}
            {storyCard === "length" && (
              <div className="mm-opts mm-opts-grid" style={{ order: 6 }}>
                <div className="mm-opts-h">{t("How long?")}</div>
                <div className="mm-opts-sub">{narrated
                  ? t("Each scene is one picture and two or three spoken sentences — about ten seconds. A slow, spooky narrator takes a little longer.")
                  : t("Each shot is one spoken line on camera, up to about ten seconds. More shots, longer film — and a longer render.")}</div>
                {toldSlider ? <LengthSlider {...toldSlider} free={cost === 0} disabled={writing} t={t} /> : <LengthSlider stops={lenStops} value={lenPending ?? scenes} onChange={pickLen} secondsOf={lenSecs} tokensOf={lenTokens} minutesOf={lenMinutes}
                  unit={narrated ? "scenes" : "shots"} free={cost === 0} disabled={writing} t={t} />}
                {/* a new length under a written script waits here for its answer (pickLen) */}
                {lenPending !== null && (
                  <p className="mm-note mm-shape-warn mm-lenwipe" role="status">
                    <span>{t("This rewrites your script")}</span>
                    <span className="mm-lenwipe-do">
                      <button type="button" className="mm-lenwipe-go" onClick={rewriteAtLen} disabled={writing || seedBusy}>{t("Rewrite")}</button>
                      <button type="button" className="mm-lenwipe-keep" onClick={keepLen}>{t("Keep")}</button>
                    </span>
                  </p>
                )}
                {/* STILL OR MOVING (a told story, where its pictures can move at all): each with its own estimate for
                    the length above; the slider's estimate follows the one picked */}
                {narrated && d.storyMotion && (
                  <PicturesPick value={pictures} onPick={setPictures} media={heroById(heroId)?.media || "shortstory"} tokens={picTokens} t={t} />
                )}
                {/* THE TOGGLE: the engine a moving story is made on — Kling 4 or Seedance 2.5 · premium, each at this story's price
                    (film-engine-costs.ts → storyToggleEngines; STORY_ENGINE_TOGGLE). Where it shows, the operators' list below does not. */}
                {narrated && d.storyMotion && d.storyEngineChips.length > 1 && pictures !== "still" && (
                  <StoryEnginePick value={storyEngine} onPick={setStoryEngine} chips={d.storyEngineChips} tokens={engTokens} t={t} />
                )}
                {/* OPERATORS ONLY: the engine this story's pictures are moved on (film-engine-costs.ts → storyEngineFor) */}
                {!(d.storyEngineChips.length > 1) && narrated && d.storyMotion && d.storyEngines.length > 0 && pictures !== "still" && (
                  <label className="mm-camrow" style={{ display: "block" }}>
                    <div className="mm-pics-h">Admin · motion engine</div>
                    <select value={storyEngine} onChange={(e) => setStoryEngine(e.target.value)} style={{ width: "100%", minHeight: 44 }}>
                      <option value="today">As today · Seedance 1 Pro Fast (from the still alone)</option>
                      {d.storyEngines.map((e) => <option key={e.id} value={e.id}>{e.name} · still + portraits + action · ≈ {e.rate} tokens / second</option>)}
                    </select>
                  </label>
                )}
                {/* THE CAMERA (a story told over its stills — picked Still, or where pictures cannot move at all): how they
                    move, each tile the format's own picture doing it. Optional: Gentle is picked until another is. */}
                {lenStill && (
                  <div className="mm-camrow">
                    <div className="mm-pics-h" aria-hidden="true">{t("The camera")}</div>
                    <CameraPick value={stillCamera} onPick={(k) => setStillCamera(k || "gentle")} pic={posterPicOf(heroById(heroId)?.media || "shortstory")} t={t} />
                  </div>
                )}
              </div>
            )}
            {storyCard === "shape" && (
              <div className="mm-opts mm-opts-grid" style={{ order: 8 }}>
                <div className="mm-opts-h">{t("What shape?")}</div>
                <div className="mm-opts-sub">{t("Wide for YouTube and TV; Vertical for Shorts, Reels and TikTok; Square for a feed.")}</div>
                <div className="mm-lenpick mm-shapepick" role="group" aria-label={t("Shape")}>
                  {([["16:9", "Wide"], ["9:16", "Vertical"], ["1:1", "Square"]] as const).map(([a, name]) => (
                    <button type="button" key={a} className={`mm-lenopt${filmAspect === a ? " on" : ""}${wipeArm === `shape:${a}` ? " is-arm" : ""}`} aria-pressed={filmAspect === a} onClick={() => orArm(`shape:${a}`, filmAspect !== a && (!!seeds || frames.some(Boolean)), () => setFilmAspect(a))}>
                      <span className={`mm-shape s${a.replace(":", "x")}`} aria-hidden="true" />
                      <b>{t(name)}</b>
                      <small>{a}</small>
                    </button>
                  ))}
                </div>
                {wipeArm.startsWith("shape:") && <p className="mm-note mm-shape-warn" role="status">{t("A new shape draws every scene again, and your scene edits start over.")}</p>}
              </div>
            )}
            {storyCard === "captions" && (
              <div className="mm-opts mm-opts-grid" style={{ order: 10 }}>
                <div className="mm-opts-h">{t("Words on screen")}</div>
                <div className="mm-opts-sub">{narrated
                  ? t("Most people watch with the sound off — captions keep them watching. They say exactly what you wrote, in time with the voice.")
                  : t("Put the spoken lines on screen — exactly as you wrote them, in time with each voice.")}</div>
                <div className="mm-cappick" role="group" aria-label={t("Captions")}>
                  {CAPTION_STYLES.map((c) => (
                    <button type="button" key={c.key} className={`mm-cap${captions === c.key ? " on" : ""}`} aria-pressed={captions === c.key} onClick={() => setCapPick(c.key)}>
                      <span className="mm-cap-demo" style={{ backgroundImage: `linear-gradient(180deg,rgba(8,20,15,.15),rgba(8,20,15,.55)),url(${stillOf(template)})` }} aria-hidden="true">
                        {c.key === "bold" && <i className="bold">{t("the door opened")}</i>}
                        {/* the same big words, the last one lit — as it is while that word is being said */}
                        {c.key === "highlight" && (() => { const w = t("the door opened").split(" "); return <i className="bold">{w.slice(0, -1).join(" ")}{w.length > 1 ? " " : ""}<b className="lit">{w[w.length - 1]}</b></i>; })()}
                        {c.key === "subtitles" && <i className="sub">{t("The door opened before his hand came down.")}</i>}
                      </span>
                      <b>{t(c.label)}</b>
                      <small>{t(c.blurb)}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {storyCard === "voice" && narrated && (
              <div className="mm-opts mm-opts-grid" style={{ order: 12 }}>
                <div className="mm-opts-h">{t("Who tells it?")}</div>
                <div className="mm-opts-sub">{t("Tap a voice to pick it, the play button to hear it. A character voice is performed — a hollow whisper for a ghost story, a giggle for a bedtime one.")}</div>
                {/* (story-voice.ts: in Hindi and Urdu a people's voice is read by a native speaker of its own kind) */}
                {langOn && (storyLang === "hi" || storyLang === "ur") && <div className="mm-opts-sub">{t("Told in {lang}, a people's voice is read by a native speaker of the same kind — a man's by a man, a woman's by a woman. Character voices and your own voice speak it themselves.", { lang: CONTENT_LANG_NATIVE[storyLang] })}</div>}
                {d.myVoices.length > 0 && <><div className="mm-vo-h">{t("My voices")}</div><div className="mm-vopick">{d.myVoices.map((v) => voiceTile(v.voiceId, v.label, t("your own voice")))}</div></>}
                <div className="mm-vo-h">{t("Character voices")}</div>
                <div className="mm-vopick">{CHARACTER_VOICES.map((v) => voiceTile(v.id, t(v.label), t(v.blurb)))}</div>
                <div className="mm-vo-h">{t("People's voices")}</div>
                <div className="mm-vopick">{d.voices.map((v) => voiceTile(v.id, v.label, v.blurb))}</div>
                {narrPick && <button type="button" className="mm-pace-auto" onClick={() => setNarrPick("")}><Ico n="refresh" size={12} /> {t("Back to our pick for this format")}</button>}
              </div>
            )}
            {storyCard === "voice" && !narrated && d.engineChoice && (
              <div className="mm-opts mm-opts-grid" style={{ order: 12 }}>
                <div className="mm-opts-h">{t("Which engine?")}</div>
                <div className="mm-opts-sub">{t("Same film, a different AI behind the lens — each priced by the second of film. Each one is tagged in your Archive, so you can run two and compare.")}</div>
                <div className="mm-toldpick" role="group" aria-label={t("Render engine")}>
                  {FILM_ENGINE_OPTIONS.filter((o) => engineOfferedTo(o.key, d.leanAdmin)).map((o) => (
                    <button key={o.key} type="button" className={`mm-told${filmEngine === o.key ? " on" : ""}`} aria-pressed={filmEngine === o.key} onClick={() => pickEngine(o.key)}>
                      <b>{t(o.name)} · {t("≈ {n} tokens / second", { n: String(engineRate(o.key)) })}{/* (what it costs US: an operator's to see, never a member's — 2026-12-22) */}{d.leanAdmin ? <> · {perSecondLabel(o.perSecond)}</> : null}</b><small>{t(o.blurb)}</small>{o.tag ? <em>{t(o.tag === "recommended" ? "best · recommended" : o.tag === "draft" ? "drafts" : "premium")}</em> : null}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {storyCard === "voice" && !narrated && !d.engineChoice && (
              <div className="mm-opts mm-opts-grid" style={{ order: 12 }}>
                <div className="mm-opts-h">{t("Which camera?")}</div>
                <div className="mm-opts-sub">{t("Same film, a different AI behind the lens. Each one is tagged in your Archive, so you can run both and compare.")}</div>
                <div className="mm-toldpick" role="group" aria-label={t("Render engine")}>
                  <button type="button" className={`mm-told${dialogueEngine === "kling3" ? " on" : ""}`} aria-pressed={dialogueEngine === "kling3"} onClick={() => setDialogueEngine("kling3")}>
                    <b>{t("Kling 3")}</b><small>{t("Long single takes with natural lip-sync. What we recommend.")}</small><em>{t("recommended")}</em>
                  </button>
                  {/* (Veo's cost is not verified — film-engine-costs.ts: an operator's until it is) */}
                  {d.unverifiedEngines && <button type="button" className={`mm-told${dialogueEngine === "veo" ? " on" : ""}`} aria-pressed={dialogueEngine === "veo"} onClick={() => setDialogueEngine("veo")}>
                    <b>{t("Veo 3")}</b><small>{t("Short, glossy, cinematic beats.")}</small><em>{t("premium")}</em>
                  </button>}
                </div>
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* A STORY ROOM'S DRAFT, OFFERED (FILM_DRAFT_KEEP): one quiet line above the board's place while no script is there */}
      {entered && !mvTidy && draftLine}{/* (an older video is offered where one is chosen, not on top of the one being made) */}
      {/* Step 2 — write + edit the scene FREE. Dialogue (Test Movie) gets the COMBINED
          conversation flow (one place, chat-style); other templates keep the classic
          treatment preview. */}
      {isStoryboard && narrated ? (
        <div className="fs-card fs-narr">
          <div className="fs-lbl"><span className="fs-n"><Ico n="pencil" size={13} /></span> {t("Your story")} <span className="fs-free">{t("free")}</span></div>
          <p className="fs-hint">{t("We write the story and draw a picture for every scene. Read it, change any line, re-draw any picture — nothing is spent until you Generate.")}</p>
          {makeBtn()}
          {treatmentFetcher.data?.error && <p className="fs-err">{treatmentFetcher.data.error}</p>}
          {treatment && treatment.title && (
            <div className="fs-treat">
              <div className="fs-treat-ttl">{treatment.title}</div>
              {treatment.musicMood && <div className="fs-treat-mood"><Ico n="music" size={12} /> {treatment.musicMood}</div>}
            </div>
          )}
          {storyboard(true, undefined, true)}
        </div>
      ) : isStoryboard && treatment ? (
        <>
          {/* THE SCENE BOARD (components/film/SceneBoard.tsx, 2026-11-25): an acted film's script as a storyboard
              you direct — a sheet for each place with its pencil sketch, the lines as speech bubbles beside the
              cast's faces, the genre's one-tap director's notes. It replaced a wall of text boxes and grey chips;
              the owner: "Scene design also comes across as fucking boring and a chore". Every edit is the one it
              was (film-flow.ts, through mutateScenes), and two are new: a place moved earlier or later, a place
              taken out (the board asks twice). A tap on a face still gives the line to the next of the cast — the
              cast itself is cast in the Cast step only. A scene index is into the FLAT script, a place index into
              `flow`. "Rewrite all" asks first, as it did (orArm). */}
          <SceneBoard
            flow={flow} speakers={speakerNames} faceOf={faceOf} displayName={displayName}
            backdrops={[...backdropsOf(template)]} notes={notesOf(template).map(({ key, label }) => ({ key, label }))}
            sketches={sketchesFor(flow, sketchByWhere)} sketching={sketchFetcher.state !== "idle"}
            seeds={boardSeedList} onZoom={setZoomImg} onRedraw={redrawSeeds} seedsBusy={seedsBusy}
            noting={notingPlace} busy={writing} rewriteArmed={wipeArm === "rewrite"}
            aspect={filmAspect} title={treatment.title}
            totalSeconds={boardFit ? filmSeconds(treatment.scenes).total : treatment.scenes.reduce((a, s) => { const line = parseBeat(s.caption).line; return a + (line ? estimateSpeakSeconds(line) : seenOf(s) ? wordlessSeconds(s) : 0); }, 0)}
            shotSeconds={boardFit ? filmSeconds(treatment.scenes).shots : undefined}
            secondsOf={estimateSpeakSeconds} maxSeconds={CLIP_MAX_SECONDS}
            onLine={(i, text) => mutateScenes((ss) => setLine(ss, i, text, speakerNames))}
            onSpeaker={(i) => mutateScenes((ss) => cycleSpeaker(ss, i, speakerNames))}
            onAddLine={(i) => mutateScenes((ss) => addLine(ss, i, speakerNames))}
            onRemoveLine={(i) => mutateScenes((ss) => removeLine(ss, i))}
            onCloseUp={(i) => mutateScenes((ss) => addCloseUp(ss, i, speakerNames))}
            onAngleShot={(i, text) => mutateScenes((ss) => setAngleShot(ss, i, text))}
            onRemoveAngle={(i) => mutateScenes((ss) => removeAngle(ss, i))}
            onWhere={(li, where) => mutateScenes((ss) => renamed(ss, li, setWhere(ss, li, where)))}
            onMove={(li, dir) => mutateScenes((ss) => movePlace(ss, li, dir))}
            onRemovePlace={(li) => mutateScenes((ss) => removePlace(ss, li))}
            onAddScene={() => mutateScenes((ss) => addScene(ss, speakerNames))}
            castNames={debriefCast} onEditScene={editScene} debriefs={treatment ? flow.map((_, li) => debriefOf(treatment.scenes, li, debriefCast)) : []}
            onNote={noteScene} onRewriteAll={() => orArm("rewrite", true, writeTreatment)} t={t} />
          {/* a scene's real picture, tapped: the page's own big view (the markup storyboard() mounts for the told story's
              stills — that one is not mounted beside an acted board) */}
          {seedsOn && zoomImg && typeof document !== "undefined" && createPortal(
            <div className="mm-lightbox" onClick={() => setZoomImg(null)} role="dialog" aria-label={t("Scene preview")}>
              <img src={zoomImg} alt="" onClick={(e) => e.stopPropagation()} />
              {/* (the cast's own photos under it, named — ACTED_ANCHOR_FACES: the faces to hold the picture to) */}
              {zoomCast.length > 0 && (
                <div className="fs-zoomcast" role="group" aria-label={t("The cast's own photos")} onClick={(e) => e.stopPropagation()}>
                  {zoomCast.map((c) => (
                    <figure key={c.name}><span><img src={c.face} alt="" draggable={false} /></span><figcaption dir="auto">{c.name}</figcaption></figure>
                  ))}
                </div>
              )}
              <button type="button" className="mm-lightbox-x" onClick={() => setZoomImg(null)} aria-label={t("Close")}>✕</button>
            </div>,
            document.body,
          )}
          {wipeArm === "rewrite" && <p className="mm-note mm-shape-warn" role="status">{t("A rewrite replaces every line, your edits too. The cast you picked stays.")}</p>}
          {treatmentFetcher.data?.error && <p className="fs-err fs-boarderr">{treatmentFetcher.data.error}</p>}
          {/* a note that could not be carried out: one calm line, at the foot of the screen wherever the member
              is on the board (put on the page itself, so nothing around the board can hold it in), and the scene
              is as it was */}
          {noteFail && createPortal(<p className="fs-notefail" role="status">{t("Scene {n}: {where}", { n: noteFail.place + 1, where: noteFail.text })}</p>, document.body)}
        </>
      ) : isStoryboard ? (
        <div className="fs-card fs-scenecard">
          {/* THE WRITERS' ROOM (WritersRoom.tsx — the owner 12-17): the film as set up, and the script being written, alive */}
          <WritersRoom t={t} scary={tmpl?.key === "horror"} writing={writing} onWrite={writeTreatment} error={treatmentFetcher.data?.error || null}
            faces={inFilm}
            plot={topic.trim()}
            chips={[
              t(roomPick === "acted" ? "Acted Film" : roomPick === "still" ? "Narrated Pictures" : "Narrated Video"),
              filmPlace.startsWith("own:") ? t("Your setting") : filmPlace ? (() => { const [pk, sk] = filmPlace.split("/"); const b = roomPlaces.find((p) => p.key === pk); const sp = sk ? b?.spots?.find((x) => x.key === sk) : null; return b ? `${t(b.label)}${sp ? ` · ${t(sp.label)}` : ""}` : ""; })() : "",
              t(ROOM_SHAPES.find((sh) => sh.key === filmAspect)?.name || ""),
              d.engineChoice ? t(filmEngineOption(filmEngine)?.name || "Kling 4") : "",
            ]} />
        </div>
      ) : (
        <div className="fs-card">
          {tmpl?.lipSyncSinger && (
            <div className="fs-genrebox">
              <div className="fs-lbl"><Ico n="music" size={16} /> {t("Genre")} <span className="fs-free">{t("sets the song + the look")}</span></div>
              <p className="fs-hint">{t("One artist sings a full ~2-minute song and performs it on camera across your scenes.")}</p>
              <div className="fs-genres">
                {(d.genres || []).map((gr) => (
                  <button type="button" key={gr.key} className={`fs-genre${filmGenre === gr.key ? " on" : ""}`}
                    aria-pressed={filmGenre === gr.key} onClick={() => { setFilmGenre(gr.key); setTreatment(null); }}>
                    {t(gr.label)}
                  </button>
                ))}
              </div>
              <div className="fs-songsrc">
                <span className="fs-songsrc-cap">{t("The song")}</span>
                <div className="fs-songsrc-seg">
                  <button type="button" className={`fs-songsrc-opt${songSource === "write" ? " on" : ""}`} aria-pressed={songSource === "write"} onClick={() => setSongSource("write")}>{t("Write me one")}<small>{t("free")}</small></button>
                  <button type="button" className={`fs-songsrc-opt${songSource === "upload" ? " on" : ""}`} aria-pressed={songSource === "upload"} onClick={() => setSongSource("upload")}>{t("Upload my own")}<small>{t("your track")}</small></button>
                </div>
              </div>
              {songSource === "upload" && (
                <div className="fs-songup">
                  <input ref={songInputRef} type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/aac,.mp3,.wav,.m4a,.aac" hidden onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void uploadSong(f); }} />
                  <button type="button" className="fs-songup-btn" onClick={() => songInputRef.current?.click()} disabled={songBusy}>
                    {songBusy ? <>… {t("Uploading")}</> : filmSongUrl ? <><Ico n="check" size={14} /> {songName || t("Song uploaded")}</> : <><Ico n="music" size={14} /> {t("Choose a song file")}</>}
                  </button>
                  {filmSongUrl && <p className="fs-hint">{t("We'll build the whole video around your track — artist, director's shots and lip-sync.")}</p>}
                  {songErrLine}
                </div>
              )}
              <div className="fs-propsbox" style={MV_PROPS_ON ? undefined : { display: "none" }}>
                <span className="fs-songsrc-cap">{t("Props")} <span className="fs-free" style={{ marginLeft: 4 }}>{t("optional")}</span></span>
                <p className="fs-hint" style={{ margin: "6px 0 0" }}>{t("Extras to weave into the scenes — pick a few.")}</p>
                <div className="fs-genres" style={{ marginTop: 9 }}>
                  {(d.props || []).map((pr) => (
                    <button type="button" key={pr.key} className={`fs-genre${filmProps.includes(pr.key) ? " on" : ""}`}
                      aria-pressed={filmProps.includes(pr.key)} onClick={() => toggleProp(pr.key)}>
                      {t(pr.label)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="fs-lbl"><span className="fs-n">2</span> {tmpl?.lipSyncSinger ? t("Write the song") : t("Write the treatment")} <span className="fs-free">{t("free")}</span></div>
          <p className="fs-hint">{tmpl?.lipSyncSinger ? t("We write the full song + the scenes. Read the lyrics, re-roll — no tokens until you Generate.") : t("We draft every scene + the hook. Read it, tweak the lines, re-roll — no tokens spent until you Generate.")}</p>
          <button type="button" className="fs-write" onClick={writeTreatment} disabled={writing || !productReady}>
            {writing ? <>… {t("Writing")}</> : treatment ? <><Ico n="refresh" size={14} /> {t("Randomize")}</> : <><Ico n="wand" size={14} /> {t("Write the treatment — free")}</>}
          </button>
          {tmpl?.needsProduct && !productReady && <p className="fs-hint">{t("Add your product above first.")}</p>}
          {treatmentFetcher.data?.error && <p className="fs-err">{treatmentFetcher.data.error}</p>}
          {treatment && (
            <div className="fs-treat">
              {treatment.title && <div className="fs-treat-ttl">{treatment.title}</div>}
              <div className="fs-treat-mood"><Ico n="music" size={12} /> {treatment.musicMood}</div>
              <ol className="fs-scenes">
                {treatment.scenes.map((s, i) => (
                  <li key={i} className="fs-scene">
                    <span className="fs-scene-vis">{s.visual}</span>
                    {/* (2026-11-22) in a sung format this line is the LYRIC sung over the scene — the film is cut to it */}
                    <input className="fs-scene-cap" value={s.caption || ""} onChange={(e) => editCaption(i, e.target.value)} placeholder={tmpl?.sung ? t("the line sung in this scene") : t("on-screen line (optional)")} aria-label={tmpl?.sung ? t("the line sung in this scene") : t("on-screen line (optional)")} maxLength={80} />
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      {/* (THE SECOND CAST PLACE IS GONE, 2026-11-25. "Cast your movie" opened here, under the script, for the
          script's characters — the owner: "It looks like there is two cast selection cards per story (Bottom
          one comes across as extra)". Its rows, "Add a character" and "Lock these voices" are in the Cast
          STEP's panel above; what they set still reaches the form below as `cast` and `filmLockVoices`.) */}

      {/* STORYBOARD for the sung / narrated film formats (Kids Music Video, etc.) — the dialogue
          films already have their own per-scene approval, and the product skit doesn't need it. ONE
          collapsed button → grid, right before Generate, so the page stays short. */}
      {!isStoryboard && !tmpl?.needsProduct && (
        <div className="fs-card"><div className="fs-lbl"><Ico n="film" size={16} /> {t("See your scenes")} <span className="fs-free">{t("free")}</span></div>{storyboard()}</div>
      )}

      {/* Step 3 — generate (the only paid step) */}
      <div className="fs-card fs-go-card" data-wait={v2Builder && narrated && !treatment && !treatmentFetcher.data?.error ? "" : undefined}>
        {/* (a story builder's card starts with its button: a "Generate" heading above "Generate Horror Film · Free" said the
            word twice — UI audit 2026-12-02; the other formats keep their "3 · Generate") */}
        {!isStoryboard && <div className="fs-lbl"><span className="fs-n">3</span> {t("Generate")}</div>}
        {/* OPERATORS ONLY, on the Horror hall's slim page two — where the Still/Moving step and its select are not shown:
            the engine this story's pictures are moved on (the same state, the same hidden field) */}
        {v2Builder && narrated && d.storyMotion && d.storyEngines.length > 0 && pictures !== "still" && (
          <label style={{ display: "block", margin: "0 0 10px", fontSize: 12 }}>
            <span style={{ display: "block", fontWeight: 700, marginBottom: 4 }}>Admin · motion engine</span>
            <select value={storyEngine} onChange={(e) => setStoryEngine(e.target.value)} style={{ width: "100%", minHeight: 44 }}>
              <option value="today">As today · Seedance 1 Pro Fast (from the still alone)</option>
              {d.storyEngines.map((e) => <option key={e.id} value={e.id}>{e.name} · still + portraits + action · ≈ {e.rate} tokens / second</option>)}
            </select>
          </label>
        )}
        {/* (THE WRITER'S NUDGE: Generate with nothing written and an empty box would have the writer make one up —
            the box asks instead; with a script or a storyboard on the page, the writer is not called at all) */}
        <Form method="post" onSubmit={(e) => { if (!treatment && !seeds && noIdeaYet()) { e.preventDefault(); return; } if (askSlide(e)) return; sigAtSubmit.current = storySig; }}>
          <input type="hidden" name="intent" value="film" />
          {filmNonce && <input type="hidden" name="filmNonce" value={filmNonce} />}
          <input type="hidden" name="template" value={template} />
          {isStoryboard && <input type="hidden" name="dialogueEngine" value={dialogueEngine} />}
          {isStoryboard && !narrated && d.engineChoice && <input type="hidden" name="filmEngine" value={filmEngine} />}
          {isStoryboard && <input type="hidden" name="filmAspect" value={filmAspect} />}
          {narrated && <input type="hidden" name="filmMode" value="narrated" />}
          {narrated && seeds?.castRef && <input type="hidden" name="filmCastRef" value={seeds.castRef} />}
          {narrated && <input type="hidden" name="filmNarrator" value={narratorId} />}
          {/* (Drama's special, an operator's: who of the cast tells it — the action takes it only from an operator) */}
          {narrated && tell && <input type="hidden" name="filmTellFormat" value={tell.format} />}
          {narrated && tellerFace && <input type="hidden" name="filmTeller" value={tellerFace.name} />}
          {narrated && langOn && <input type="hidden" name="filmLang" value={storyLang} />}
          {isStoryboard && <input type="hidden" name="filmCaptions" value={captions} />}
          {isStoryboard && pickedCast.length > 0 && <input type="hidden" name="filmCast" value={filmCastJson} />}
          {outfitOn && <input type="hidden" name="filmOutfitMode" value={outfitNow} />}
          {isStoryboard && storyGenders.length > 0 && <input type="hidden" name="filmCastGenders" value={JSON.stringify(storyGenders)} />}
          {tmpl?.lipSyncSinger && <input type="hidden" name="filmGenre" value={filmGenre} />}
          {tmpl?.lipSyncSinger && songSource === "upload" && filmSongUrl && <input type="hidden" name="filmSongUrl" value={filmSongUrl} />}
          {MV_PROPS_ON && tmpl?.lipSyncSinger && filmProps.length > 0 && <input type="hidden" name="filmProps" value={JSON.stringify(filmProps)} />}
          <input type="hidden" name="filmTopic" value={topic} /><input type="hidden" name="filmPlace" value={filmPlace} />
          <input type="hidden" name="filmScenes" value={String(scenes)} />{toldNow !== null ? <input type="hidden" name="filmSeconds" value={String(toldNow)} /> : null}{goreOn ? <input type="hidden" name="filmGore" value="1" /> : null}
          {tmpl?.needsProduct && <input type="hidden" name="filmProductTitle" value={prodTitle} />}
          {tmpl?.needsProduct && <input type="hidden" name="filmProductImageUrl" value={prodImage} />}
          {tmpl?.needsProduct && <input type="hidden" name="filmProductDescription" value={prodDesc} />}
          {(seeds?.treatment || treatment) && <input type="hidden" name="approvedTreatment" value={JSON.stringify(seeds?.treatment || treatment)} />}
          {(!isStoryboard || narrated) && seeds && <input type="hidden" name="approvedSceneImgs" value={JSON.stringify(seeds.imgs)} />}
          {isStoryboard && !narrated && frames.some(Boolean) && <input type="hidden" name="approvedFrames" value={JSON.stringify(frames)} />}
          {/* (…and after them, in a Horror film, its THING — the monster picked, or the threat's drawn portrait — as the
              one entry with `role: "threat"`: the engine draws every shot that shows it from that picture) */}
          {isStoryboard && !narrated && (cast.some((c) => c.faceUrl || c.voiceId) || !!thingPost) && <input type="hidden" name="cast" value={JSON.stringify([...cast.map((c) => ({ name: c.name, faceUrl: c.faceUrl, voiceId: c.voiceId, ...(c.faceUrl && c.kind && c.kind !== "person" ? { kind: c.kind, look: c.look || "" } : {}) })), ...(thingPost ? [thingPost] : [])])} />}
          {isStoryboard && !narrated && lockVoices && cast.some((c) => c.voiceId) && <input type="hidden" name="filmLockVoices" value="1" />}
          {isStoryboard && series && <input type="hidden" name="seriesFrom" value={series.from} />}
          {/* (THE BOARD'S REAL SCENE PICTURES — FILM_BOARD_SEEDS: the job that drew them, so the film is shot from exactly
              those; an acted script's only — never a told, sung or lip-synced film's, and nothing at all when it is off) */}
          {seedsOn && seedJob && <input type="hidden" name="seedsFrom" value={seedJob} />}
          {/* (…less the places the member turned down on it with no redraw left — ACTED_ANCHOR_FACES: the film draws those
              fresh, never the picture they said was not them) */}
          {anchorOn && seedJob && refusedNow.length > 0 && <input type="hidden" name="seedsSkip" value={JSON.stringify(refusedNow)} />}
          {isStoryboard && narrated && editing && <input type="hidden" name="editFrom" value={editing.from} />}
          {isStoryboard && narrated && pictures === "still" && <input type="hidden" name="filmPictures" value="still" />}
          {isStoryboard && narrated && (d.storyEngines.length > 0 || d.storyEngineChips.length > 1) && <input type="hidden" name="filmStoryEngine" value={storyEngine} />}
          {/* (…and how its stills move, when its maker picked other than Gentle — a picture's own rides on its scene) */}
          {isStoryboard && lenStill && stillCamera !== "gentle" && <input type="hidden" name="filmStillCamera" value={stillCamera} />}
          {/* (2026-11-25, review of the scene board: while a director's note is being written, Generate waits — sent
              then, the film was made from the script WITHOUT the note just tapped, and the new lines landed a
              moment later on a page that no longer said "sent": a second press made a second render) */}
          {doubtSeed && doubtSeed.show === "seed" && doubtSeed.doubt && !storySent && !generating && (
            <button type="button" className="fs-doubt" onClick={() => seeSheet(doubtAt)}>
              {t("Scene {n} may not look like {names} — Redraw first?", { n: doubtAt + 1, names: doubtSeed.doubt })}
            </button>
          )}
          {/* THE SCRIPT CHECK (script-check.ts — the owner, 2026-12-07: "accuracy buffs"): who speaks and how often, anybody
              not in the cast, the writer's extra people, how long it runs, the seating — said before a token is spent */}
          {isStoryboard && !narrated && (seeds?.treatment || treatment) && (() => {
            const tr = (seeds?.treatment || treatment) as unknown as { scenes: CheckShot[]; cast?: string[]; targetSeconds?: number; faces?: Record<string, string> };
            const items = scriptCheck({ scenes: tr.scenes || [], cast: tr.cast, chosen: filmStars.map((r) => r.name), targetSeconds: tr.targetSeconds, genre: tmpl?.key, env: runEnvNow });
            // (the writer's extra people, with the faces drawn for them at Start — who will be in it, before a token is spent)
            const extras = leanFiguresOf(tr.cast, filmStars.map((r) => ({ name: r.name, id: "chosen" })), template, (tr as { ownThing?: { name?: string } }).ownThing?.name).filter((f) => tr.faces?.[f.id]);
            return items.length ? (
              <ul className="fs-check" aria-label={t("Script check")} style={{ listStyle: "none", margin: "0 0 10px", padding: "10px 12px", borderRadius: 12, border: "1px solid var(--line, #d9e2dc)", display: "grid", gap: 4, fontSize: 13.5 }}>
                {items.map((it, k) => (
                  <li key={k} style={{ display: "flex", gap: 8, alignItems: "baseline", color: it.ok ? "inherit" : "#b3261e", fontWeight: it.ok ? 400 : 600 }}>
                    <span aria-hidden="true">{it.ok ? "✓" : "⚠"}</span><span>{it.text}</span>
                  </li>
                ))}
                {/* THE ROLES (the owner, 2026-12-07: "…require select or choose someone from cast for the role", "Like the
                    'Client'"): each writer role with the actor playing it, and a tap to pick another of our actors */}
                {extras.length > 0 && extras.map((f) => {
                  const by = (tr as { figureStock?: Record<string, string> }).figureStock?.[f.id] || "";
                  const actor = d.roster.find((r) => r.id === by);
                  const pool = d.roster.filter((r) => r.kind === "person" && !r.custom && ELEMENT_CAST_IDS.includes(r.id) && !pickedStars.some((p) => p.id === r.id));
                  return (
                    <li key={f.id} style={{ marginTop: 6, paddingTop: 8, borderTop: "1px solid var(--line, #d9e2dc)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <img src={tr.faces![f.id]} alt="" width={48} height={48} style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover", boxShadow: "0 0 0 2px var(--card, #fff), 0 0 0 4px var(--green, #0C7A46)" }} />
                        <span style={{ flex: 1, lineHeight: 1.3 }}>
                          <b style={{ display: "block", fontSize: 14 }}>{f.name.charAt(0) + f.name.slice(1).toLowerCase()}</b>
                          <span style={{ fontSize: 12.5, opacity: 0.75 }}>{actor ? t("played by {name}", { name: actor.name }) : t("drawn for this film")}</span>
                        </span>
                        <button type="button" onClick={() => setRolePick(rolePick === f.id ? null : f.id)} style={{ border: "1.5px solid var(--green, #0C7A46)", background: rolePick === f.id ? "var(--green, #0C7A46)" : "transparent", color: rolePick === f.id ? "#fff" : "var(--green, #0C7A46)", borderRadius: 999, padding: "6px 14px", font: "700 12.5px Poppins, sans-serif", cursor: "pointer", minHeight: 36 }}>
                          {rolePick === f.id ? t("Close") : t("Change")}
                        </button>
                      </div>
                      {rolePick === f.id && (
                        <div role="listbox" aria-label={t("Who plays {name}", { name: f.name })} style={{ display: "flex", gap: 10, overflowX: "auto", padding: "10px 2px 4px" }}>
                          {pool.map((r) => (
                            <button key={r.id} type="button" role="option" aria-selected={r.id === by} onClick={() => setRole(f.id, r.id)} style={{ flex: "0 0 auto", width: 64, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, background: "none", border: 0, padding: 0, cursor: "pointer", color: "inherit", font: "600 11.5px Poppins, sans-serif" }}>
                              <img src={r.img} alt="" width={52} height={52} style={{ width: 52, height: 52, borderRadius: "50%", objectFit: "cover", boxShadow: r.id === by ? "0 0 0 2px var(--card, #fff), 0 0 0 4px var(--green, #0C7A46)" : "0 0 0 1px var(--line, #d9e2dc)" }} />
                              {r.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null;
          })()}
          <button type="submit" className={`fs-go${storySent ? " is-sent" : ""}`} disabled={!canGo || storySent || notingPlace !== null}>
            {generating ? <>… {t("Starting your film")}</> : storySent ? <><Ico n="check" size={16} /> {t("Rendering — it lands in your Archive")}</> : <><Ico n="film" size={16} /> {cost > 0 ? t("Generate {name} · {cost} Tokens", { name: t(heroTitle), cost }) : t("Generate {name} · Free", { name: t(heroTitle) })}</>}
          </button>
          {/* (a long film — past twenty minutes to make — is said once, calmly, in the estimate's place: about how long,
              and that it is kept for them while they do something else. Its range is on the Length slider.) */}
          <div className={`fs-eta${longRender ? " is-long" : ""}`} aria-live="polite" title={t("A rough estimate — longer films and lip-sync take more time.")}>
            <span aria-hidden="true">⏱</span> {longRender
              ? t("About {time} to render. It waits in your Archive.", { time: waitSaid(renderAbout, t) })
              : <>{t("Est. render time")} <b>{filmEta({ lipSyncSinger: tmpl?.lipSyncSinger, dialogue: isStoryboard, per: lenPer, narrated, moves: d.storyMotion && pictures !== "still", scenes, engine: dialogueEngine, ...(lenOneTake ? { range: [renderLo, renderHi] as [number, number] } : {}) })}</b></>}
          </div>
        </Form>
        <p className="fs-cost">
          {cost > 0
            ? <>{costLine}{" · "}<span className={affordable ? "fs-bal" : "fs-bal low"}>{t("you have {n}", { n: d.tokens })}</span></>
            : t("Free for now — pricing comes later.")}
        </p>
        {!treatment && <p className="fs-hint">{narrated ? t("Tip: write and draw it above first so you see exactly what renders — or Generate straight away and we'll write it, draw it and tell it for you.") : t("Tip: write the treatment above first so you see exactly what renders — but you can Generate straight away and we'll script it for you.")}</p>}
        {!d.hasPlan && <p className="fs-err">{t("Pick a plan on the Dashboard first — film runs on tokens.")}</p>}
        {d.hasPlan && !affordable && <p className="fs-err">{t("Not enough tokens for this length — shorten it, or top up on the Plans page.")}</p>}
        {d.hasPlan && tmpl?.needsProduct && !productReady && <p className="fs-err">{t("Add your product above to generate a skit.")}</p>}
        {actionData?.error && <p className="fs-err">{actionData.error}</p>}
        {/* (the film rolling is the one that was SENT: once another story is on the page — a new script written while
            it renders — the panel goes, rather than putting the new story's title and cast on the film still rolling) */}
        {actionData?.ok && (storySent || alreadySent) && (<>
          <Slate title={slateTitle(seeds?.treatment?.title || treatment?.title || (series ? `${series.title} — ${t("Episode {n}", { n: series.episode })}` : ""), topic, t(hero?.name || "Film"))} format={t(hero?.name || "Film")} scenes={isStoryboard && !narrated && flow.length ? flow.length : scenes} />
          <RenderRoom t={t} scary={fromRoom === "horror"} title={seeds?.treatment?.title || treatment?.title || topic || "film"} sentAt={sentAt.current.at || undefined} minutes={renderAbout} archiveHref="/web/archive" faces={inFilm} />
        </>)}
      </div>
      </>)}
            </>)}
            </div>
          </div>
        )}
      </div>
      <SlideConfirm open={!!slideFor} title={t(tmpl?.lipSyncSinger ? "Make this video?" : "Make this film?")} tokens={cost} have={d.tokens}
        rows={[tmpl?.lipSyncSinger ? { label: t("Your song"), value: (songSource === "upload" ? songName.replace(/\.[a-z0-9]+$/i, "") : ((seeds?.treatment as { title?: string } | undefined)?.title || treatment?.title || "").trim()) || t(heroTitle) } : { label: t("Film"), value: t(heroTitle) }, { label: t("Length"), value: costRuns.clock !== null ? costRuns.clock : t("{n} seconds", { n: costRuns.seconds }) }, ...(tmpl?.lipSyncSinger && d.engineChoice && filmEngineOption(filmEngine) ? [{ label: t("Engine"), value: t(filmEngineOption(filmEngine)!.name) }] : [])]}
        note={tmpl?.lipSyncSinger && songFirst && songJob.song && !songHeld ? `${t("You changed something, so we sing it again when you make the video.")} ${cost > 0 ? t("Nothing is spent until you slide. Tokens come back if it fails.") : t("Nothing is spent. Slide to start it.")}` : undefined}
        onClose={() => setSlideFor(null)} onConfirm={() => { const f = slideFor; setSlideFor(null); if (f) { slid.current = true; f.requestSubmit(); } }} />
    </div>
  );
}

/* ---- HOW LONG A STORY IS (2026-11-25) ----
 * The Length step is a slider up to five minutes (the owner: "The how long can be adjusted to a sexy slider
 * allowing up to 5 minutes with estimated final pricing for generations"). What it says comes from film-length.ts;
 * these are the page's own few words about it. */

/* (A told story's pace when its narrator is a slow, performed voice — NARRATOR_PACE — lives in film-length.ts since
 *  2026-12-09: the Archive's "tell it again" is priced at the same pace.) */

/** The films being queued right now, by shop and the page's key for the press (the action's ONE PRESS, ONE CHARGE). */
const FILM_SENDING = new Set<string>();

/** The slider's stops with the length the film HAS among them — a script taken to twelve lines on the board, a next
 *  episode of eighteen scenes — so the thumb sits on what will be made, never on the stop beside it. A length past
 *  either end is not added (the slider shows the end it is nearest). */
function stopsWith(stops: number[], n: number): number[] {
  if (!stops.length || !Number.isInteger(n) || stops.includes(n) || n < stops[0] || n > stops[stops.length - 1]) return stops;
  return [...stops, n].sort((a, b) => a - b);
}

/** How long a story takes to make, in minutes [from, to]: film-length.ts's renderMinutes — the ONE estimate the
 *  Length slider, "Est. render time" and the long-render line all say. (Veo 3, the premium engine, was never timed:
 *  it is kept the seventh slower than Kling 3 that this page has always said it is — 4 minutes a shot to 3.5.) */
function storyMinutes(way: FilmWay, n: number, o: { moves?: boolean; per?: number; veo?: boolean } = {}): [number, number] {
  const [lo, hi] = renderMinutes(way, n, { moves: o.moves, per: o.per });
  return way === "acted" && o.veo ? [Math.round((lo * 8) / 7), Math.round((hi * 8) / 7)] : [lo, hi];
}

/** Past this many minutes' making, the Generate area says how long, and that the film waits in the Archive. */
const LONG_RENDER_MINUTES = 20;

/** A wait as people say it, to the nearest five minutes: "25 min", "1 h 5 min", "2 h". */
function waitSaid(minutes: number, t: (s: string, p?: Record<string, string | number>) => string): string {
  const m = Math.max(5, Math.round((Number(minutes) || 0) / 5) * 5);
  if (m < 60) return t("{n} min", { n: m });
  return m % 60 ? t("{h} h {m} min", { h: Math.floor(m / 60), m: m % 60 }) : t("{h} h", { h: m / 60 });
}

/** Rough render-time estimate shown beside Generate so the wait is expected. Buckets
 *  by engine: lip-sync Music Video (OmniHuman, ~2 clips at a time — the slow lane),
 *  dialogue films (per-beat Kling/Veo clips), and sung/other (parallel i2v). Returns a
 *  friendly range string; recomputed live from scene count + template + engine. */
function filmEta(opts: { lipSyncSinger?: boolean; dialogue?: boolean; narrated?: boolean; moves?: boolean; per?: number; scenes: number; sceneSec?: number; engine: "veo" | "kling3"; /** an acted film made a take at a time: the slider's own range (oneTakeMinutes) */ range?: [number, number] }): string {
  const n = Math.max(1, opts.scenes || 1);
  let lo: number, hi: number;
  if (opts.narrated) {
    // A TOLD STORY: the very range its Length slider says (storyMinutes, 2026-11-25) — built on the sum the
    // Archive's card counts down from (story-motion.ts → storyTypicalSeconds: a narration, a picture a scene, a clip
    // a scene when they move), with its Full HD cut on top, and never under what that sum alone said
    [lo, hi] = storyMinutes("narrated", n, { moves: opts.moves, per: opts.per });
  } else if (opts.lipSyncSinger) {
    // The scenes are filmed three at a time. MEASURED 2026-11-21: a 30-second video of six five-second
    // scenes took 11 min 46 s start to finish; ten-second scenes about nine minutes a wave of three
    // (film-length.ts → sungFilmMinutes — the range the Archive counts a music video down from too)
    [lo, hi] = sungFilmMinutes(n, { lipSync: true, sceneSec: opts.sceneSec });
  } else if (opts.dialogue) {
    // AN ACTED FILM: the same range as its slider — its shots made one after another, 3 + 3.5 to 8 + 6.2 minutes a shot,
    // as measured 2026-12-02 (film-length.ts → renderMinutes: thirteen-shot films took 49 to 80 minutes)
    [lo, hi] = opts.range || storyMinutes("acted", n, { veo: opts.engine === "veo" });
  } else {
    [lo, hi] = sungFilmMinutes(n); // sung / other (parallel scenes)
  }
  return lo === hi ? `~${lo} min` : `~${lo}–${hi} min`;
}

const FS_STYLE = `
${VOICE_UI_CSS}
${FORGE_CSS}
${SPIN_STAGE_CSS}
${CAST_ID_CSS}
/* ---- the cast ID card in the pickers (CastPeek): a face a finger can hold, and the sheet it opens ---- */
/* holding a face selects no text and raises no callout (iOS) — the card opens instead */
[data-cast-hold],[data-cast-hold] *{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;}
.fs-peek-hint{display:none;margin:4px 2px 0;font-size:11.5px;font-weight:600;line-height:1.35;color:var(--ink3,#7C877F);}
@media(hover:none) and (pointer:coarse){.fs-peek-hint{display:block;}}
/* (10650: over the Helpurr mascot, which floats at 10600 — on a phone it sat on the corner of this sheet's card) */
.fs-peek{position:fixed;inset:0;z-index:10650;display:flex;align-items:flex-end;justify-content:center;padding:16px 16px max(16px,env(safe-area-inset-bottom));background:rgba(20,32,26,.46);font-family:Inter,-apple-system,sans-serif;color:var(--ink,#14201A);-webkit-user-select:none;user-select:none;}
.fs-peek-sheet{box-sizing:border-box;width:100%;max-width:400px;max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain;border:1.5px solid var(--green,#0C7A46);border-radius:20px;background:#FFFDF7;padding:2px 12px 12px;box-shadow:0 24px 60px -18px rgba(20,32,26,.55);animation:fspeekin .2s cubic-bezier(.2,.8,.2,1) both;}
@keyframes fspeekin{from{opacity:0;transform:translateY(18px);}}
@media(min-width:640px){.fs-peek{align-items:center;}}
@media(prefers-reduced-motion:reduce){.fs-peek-sheet{animation:none;}}
.fs-peek-head{display:flex;justify-content:flex-end;margin:0 -8px -2px 0;}
.fs-peek-x{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--ink2,#4A554E);font-size:14px;cursor:pointer;}
.fs-peek-x span{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:1.5px solid var(--line,#E4DFCF);background:#fff;}
/* the card fills the sheet, and says all it has to say: here is where it is inspected */
.fs-peek-sheet .pc-id.mini{width:auto;box-shadow:none;}
.fs-peek-sheet .pc-id.mini .pc-id-about{display:block;-webkit-line-clamp:unset;overflow:visible;}
.fs-peek-pick{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:48px;margin-top:12px;padding:10px 16px;border:0;border-radius:14px;background:var(--green,#0C7A46);color:#fff;font-family:Poppins,sans-serif;font-size:15px;font-weight:800;line-height:1.2;cursor:pointer;}
.fs-peek-pick:disabled{background:#E7EAE3;color:var(--ink2,#4A554E);cursor:default;}
.fs-peek-pick.on:disabled{background:#E3F3EA;color:var(--green,#0C7A46);}
.fs-wrap{max-width:none;margin:0 auto;--fs-gold:#C79A3A;--fs-gold-lt:#E7C879;}
.fs-eta{display:flex;align-items:center;justify-content:center;gap:6px;margin:8px 0 0;font-size:12.5px;font-weight:700;color:var(--ink2,#4A554E);}
.fs-eta b{font-weight:800;color:var(--ink,#14201A);}
/* a long film (2026-11-25, films up to five minutes): the estimate's line says, calmly, about how long and that it
   waits in the Archive — a sentence, so it wraps as one (centred, the clock inline); not a warning: no amber */
.fs-eta.is-long{display:block;max-width:440px;margin-inline:auto;text-align:center;text-wrap:balance;font-weight:600;line-height:1.45;}
/* Cinematic hero — a dark "movie theatre" band with a gold spotlight + underline. */
/* Green hero band — SOFTENED so it sits in the page (light shadow + a crisp inner
   edge + slimmer) instead of a floating slab. Gold rosette, the still bleeds in. */
.fs-head{position:relative;overflow:hidden;border-radius:20px;margin-bottom:16px;min-height:200px;display:flex;align-items:center;box-shadow:0 20px 48px -24px rgba(8,62,39,.55);background:radial-gradient(135% 130% at 8% -25%,#38815C 0%,#265F45 46%,#1C4E33 100%);}
/* A blurred, zoomed copy of the hero still FILLS the band behind everything — the ground the reel's own
   blurred posters lie over once they have loaded (ambient-mode look). */
.fs-head::before{content:"";position:absolute;inset:0;z-index:0;background:url(/landing/film-hero.jpg?v=5) center/cover;filter:blur(30px) brightness(.5) saturate(1.15);transform:scale(1.18);}
/* Desktop: a proper tall hero (a thin 200px strip looked tiny against the full-bleed width). */
@media(min-width:960px){.fs-head{min-height:320px;}.fs-head-copy{padding:44px 54px;max-width:680px;}.fs-head-copy b{font-size:50px;}.fs-head-copy>span{font-size:16.5px;max-width:540px;margin-top:14px;}}
/* THE CLIP IS FLUSH. On a wide screen it stood in this band as a screen of its own — a margin round it, its
   own corners, a ring and a shadow — and the owner, 2026-11-24, with the other sections' headers beside it:
   "the video hero's here are not flush like the others they appear boxed". So it is as the Auto-post's and
   the Archive's headers have their picture: the clip fills the band's far side from the top to the foot and
   out to the edge (the band's own rounded corners are what cut it), and its near edge dissolves into the
   band. Nothing stands round it: no margin, no corners, no ring, no shadow of its own. At every width — on a
   phone too, where it lay under the words from edge to edge. (Read right to left, the words start from
   the right, so the clip keeps the left.) */
/* …AND THE FILM FILLS THE WHOLE BAND (2026-11-26 — the owner, with a phone photo of the new home: "the main hero needs the
   full movies playing in the hero like you drew up"). With the guide box the band is tall enough for a clip across all of
   it; the shade below is a FADE now, so the film plays behind the words too, and whole where they end. */
.fs-head-vid{position:absolute;top:0;right:0;bottom:0;left:0;width:100%;height:100%;object-fit:cover;object-position:center 32%;z-index:1;}
/* The reel: two stacked players that cross-fade. Each carries a blurred copy of its own poster across the
   whole band, behind the clip — so what the clip dissolves into is its own colours, under the band's shade. */
.fs-reel{position:absolute;inset:0;z-index:1;opacity:0;transition:opacity .9s ease;}
.fs-reel.on{opacity:1;}
.fs-reel-amb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(30px) brightness(.5) saturate(1.15);transform:scale(1.18);}
/* what the reel is showing — tap it to make one */
.fs-head-tag{position:absolute;z-index:4;right:16px;bottom:14px;display:inline-flex;align-items:center;gap:7px;min-height:34px;box-sizing:border-box;padding:6px 13px 6px 11px;border:1px solid rgba(255,255,255,.3);border-radius:999px;background:rgba(7,42,27,.58);color:#fff;font:inherit;font-size:12px;font-weight:800;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);animation:fstag .5s ease both;transition:background .14s,border-color .14s,transform .14s;}
.fs-head-tag:hover{background:rgba(7,42,27,.82);border-color:rgba(255,255,255,.65);transform:translateY(-1px);}
.fs-head-tag i{flex:0 0 auto;width:7px;height:7px;border-radius:50%;background:#FF6B5E;box-shadow:0 0 0 3px rgba(255,107,94,.28);}
.fs-head-tag em{font-style:normal;font-weight:700;opacity:.78;}
@keyframes fstag{from{opacity:0;transform:translateY(5px);}}
/* Desktop: a tall band. (The clip's side of it is then close to the clip's own shape, so little of a clip is
   cut: the hero as a whole is 4–5 : 1, and a clip stretched across all of it showed the tops of two heads.) */
@media(min-width:960px){
  .fs-head{min-height:clamp(320px,24vw,420px);}
  .fs-head-tag{right:22px;bottom:20px;}
}
@media(max-width:640px){.fs-head-tag{top:12px;bottom:auto;right:12px;min-height:28px;padding:4px 10px 4px 9px;font-size:11px;}.fs-head-tag em{display:none;}}
[dir=rtl] .fs-head-tag{right:auto;left:16px;}
@media(min-width:960px){[dir=rtl] .fs-head-tag{left:22px;}}
@media(max-width:640px){[dir=rtl] .fs-head-tag{left:12px;}}
@media(prefers-reduced-motion:reduce){.fs-reel{transition:none;}.fs-head-tag{animation:none;}}
/* THE SHADE THE WORDS STAND ON IS THE AD MAKER'S GREEN — the very gradient its hero is painted with
   (web.studio.tsx → .ws-cinehead-bg; a test holds the two together). The owner, 2026-11-24, with the two
   heroes side by side: "Lighten movie maker hero to ad maker green so it matches". It was a near-black green
   laid over the picture at 92%; it is now that lighter green itself, whole where the words are (they keep to
   the band's first 58%, 60% on a phone) and masked away before the clip is whole — so no word stands on a
   busy picture, and nothing dulls the clip itself. */
.fs-head-scrim{position:absolute;inset:0;z-index:2;background:radial-gradient(135% 130% at 8% -25%,#38815C 0%,#265F45 46%,#1C4E33 100%);-webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,.92) 0%,rgba(0,0,0,.84) 44%,rgba(0,0,0,.3) 68%,transparent 88%);mask-image:linear-gradient(90deg,rgba(0,0,0,.92) 0%,rgba(0,0,0,.84) 44%,rgba(0,0,0,.3) 68%,transparent 88%);}
[dir=rtl] .fs-head-scrim{background:radial-gradient(135% 130% at 92% -25%,#38815C 0%,#265F45 46%,#1C4E33 100%);-webkit-mask-image:linear-gradient(270deg,rgba(0,0,0,.92) 0%,rgba(0,0,0,.84) 44%,rgba(0,0,0,.3) 68%,transparent 88%);mask-image:linear-gradient(270deg,rgba(0,0,0,.92) 0%,rgba(0,0,0,.84) 44%,rgba(0,0,0,.3) 68%,transparent 88%);}
/* (a phone: the words run to 60% of the band and the hero's rosette lies under all of them, so the shade is
   whole a little further — no letter stands on a line of the rosette AND on the clip's near edge at once) */
@media(max-width:640px){
  .fs-head-scrim{-webkit-mask-image:linear-gradient(180deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,.68) 28%,rgba(0,0,0,.92) 50%,#000 68%);mask-image:linear-gradient(180deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,.68) 28%,rgba(0,0,0,.92) 50%,#000 68%);}
  [dir=rtl] .fs-head-scrim{-webkit-mask-image:linear-gradient(180deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,.68) 28%,rgba(0,0,0,.92) 50%,#000 68%);mask-image:linear-gradient(180deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,.68) 28%,rgba(0,0,0,.92) 50%,#000 68%);}
}

.fs-head-bg{position:absolute;inset:0;z-index:0;border-radius:18px;overflow:hidden;background:radial-gradient(135% 130% at 8% -25%,#38815C 0%,#265F45 46%,#1C4E33 100%);box-shadow:0 8px 22px rgba(11,20,15,.16),inset 0 0 0 1px rgba(255,255,255,.1);}
.fs-head-rose{position:absolute;background:center/contain no-repeat;mix-blend-mode:screen;pointer-events:none;will-change:transform;}
.fs-head-rose.b{left:-130px;bottom:-170px;width:350px;height:350px;background-image:url(/gstyle-rosette.svg);opacity:.3;animation:fsspinB 115s linear infinite;}
@keyframes fsspinB{to{transform:rotate(-360deg);}}
.fs-head-media{position:absolute;right:0;top:0;bottom:0;width:54%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 44%);mask-image:linear-gradient(90deg,transparent,#000 44%);}
.fs-head-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;animation:fsstill .55s cubic-bezier(.2,.7,.2,1);}
@keyframes fsstill{from{opacity:0;transform:scale(1.06);}to{opacity:1;transform:scale(1);}}
.fs-head-copy{position:relative;z-index:3;flex:1 1 auto;min-width:0;padding:26px 30px;max-width:min(560px,58%);}
/* THE EYEBROW IS THE AD MAKER'S (.ws-cinehead-eyebrow): an icon and the words, small, in its gold. Written as
   .fs-head-copy>.fs-head-eyebrow because the sub-line's rule below (.fs-head-copy>span) also catches this
   span and, being more specific than a bare class, used to win — the eyebrow came out white, 13.5px and a
   block, where the Ad Maker's is gold and 11px. */
.fs-head-copy>.fs-head-eyebrow{display:inline-flex;align-items:center;gap:7px;font-size:11px;font-weight:800;color:#E7C879;text-transform:uppercase;letter-spacing:.08em;margin:0;max-width:none;line-height:1.3;text-shadow:none;}
@media(min-width:960px){.fs-head-copy>.fs-head-eyebrow{font-size:12.5px;}}
.fs-head-copy b{display:block;font-family:Poppins,sans-serif;font-weight:800;font-size:33px;letter-spacing:-.02em;color:#fff;margin-top:11px;line-height:1.04;text-shadow:0 1px 3px rgba(0,0,0,.35),0 2px 18px rgba(0,0,0,.5);text-wrap:balance;}
.fs-head-copy b em{font-style:normal;color:#8FE9BC;}
@keyframes fsFadeUp{from{opacity:0;transform:translateY(7px);}to{opacity:1;transform:translateY(0);}}
.fs-head-copy>span{display:block;font-size:13.5px;color:rgba(255,255,255,.85);margin-top:10px;max-width:400px;line-height:1.5;text-shadow:0 1px 10px rgba(0,0,0,.4);}
.fs-beta{font-size:9.5px;font-weight:800;color:#2A1C00;background:linear-gradient(135deg,var(--fs-gold-lt),var(--fs-gold));border-radius:999px;padding:2px 8px;text-transform:uppercase;letter-spacing:.06em;box-shadow:0 2px 8px rgba(199,154,58,.35);}
.fs-head-cat{position:absolute;z-index:3;right:16px;bottom:-22px;width:98px;height:auto;filter:drop-shadow(0 12px 18px rgba(0,0,0,.48));pointer-events:none;}
/* slim format bar — the collapsed state of the picker so you don't scroll past 7 big cards */
/* Format picker — a COMPACT horizontal strip of small poster tiles you swipe through, so every format
   is visible at a glance with NO vertical doom-scroll of big cards. */
.fs-fmtrow{display:flex;gap:11px;overflow-x:auto;overflow-y:hidden;margin:18px 0 4px;padding:3px 2px 12px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.fs-fmtrow::-webkit-scrollbar{height:6px;}
.fs-fmtrow::-webkit-scrollbar-thumb{background:#D4E3DA;border-radius:3px;}
.fs-fmtrow::-webkit-scrollbar-track{background:transparent;}
.fs-tmpl{flex:1 1 200px;min-width:0;text-align:left;border:1px solid var(--line,#E4DFCF);background:linear-gradient(180deg,#fff,#FCFAF3);border-radius:18px;padding:15px 16px 14px;cursor:pointer;transition:transform .18s cubic-bezier(.2,.7,.2,1),box-shadow .18s,border-color .18s;display:block;box-shadow:0 1px 2px rgba(20,32,26,.04);}
.fs-tmpl:hover{transform:translateY(-4px);box-shadow:0 16px 32px rgba(20,32,26,.14);border-color:var(--green2,#1FA463);}
.fs-tmpl.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 1.5px var(--green,#0C7A46),0 16px 32px rgba(12,122,70,.18);background:linear-gradient(180deg,#fff,#F2FAF5);}
.fs-tmpl.soon{opacity:.5;cursor:default;}
.fs-tmpl.soon:hover{transform:none;box-shadow:0 1px 2px rgba(20,32,26,.04);border-color:var(--line,#E4DFCF);}
.fs-tmpl-ico{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,var(--green,#0C7A46),var(--green2,#1FA463));color:#fff;margin-bottom:10px;box-shadow:0 5px 14px rgba(12,122,70,.3);}
.fs-tmpl.on .fs-tmpl-ico{box-shadow:0 5px 16px rgba(12,122,70,.45);}
.fs-tmpl b{font-family:Poppins,sans-serif;font-weight:800;font-size:15px;color:var(--ink,#14201A);display:block;}
.fs-tmpl-sub{display:block;font-size:12px;color:var(--ink2,#4A554E);margin-top:3px;line-height:1.4;}
/* Format picker v2 — each card is the format's real AI still (cover) + accent identity. */
/* ───────── Cinematic: poster card ZOOMS IN, others thrown away, becomes the builder ─────────
   Tap a card and it scales up (zoom) while its siblings fade + shrink away; then the stage it
   lands on scales in from large and settles — reading as the card becoming the section. Back
   shrinks the stage away and the grid fades back. (No black letterbox blink.) */
.fs-switch{position:relative;}
.fs-fmtgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0 6px;animation:fsgridin .4s ease both;}
/* THE SHELVES — told · acted · sung. Each shelf is a soft tray with its own accent (storybook gold, the
   stage's green, the music video's violet): an icon, a name, one line that says what its posters share,
   and a one-word tag. Entering a format lets the trays fall away so the chosen poster can fly. */
.fs-shelves{display:grid;gap:18px;margin:18px 0 6px;}
.fs-shelf{position:relative;border-radius:22px;padding:14px 14px 14px;border:1px solid var(--line,#E4DFCF);background:linear-gradient(180deg,#FFFEFA,#FBF8F0);transition:background .3s ease,border-color .3s ease;}
.fs-shelf.is-told{--shelf:#A8741B;--shelf-soft:rgba(168,116,27,.1);}
.fs-shelf.is-acted{--shelf:#0C7A46;--shelf-soft:rgba(12,122,70,.09);}
.fs-shelf.is-sung{--shelf:#6B4BC8;--shelf-soft:rgba(107,75,200,.09);}
/* (2026-11-26) Caught on Cam's row has an accent of its own, a camera's red. Held to the others' sums since it is a row
   for good (THE ROWS): its plate's tint at .07 is what keeps the line under its name at 4.7:1 where the engraving runs */
.fs-shelf.is-cam{--shelf:#B83A28;--shelf-soft:rgba(184,58,40,.07);}
.fs-door[data-cam=house] .fs-fmt-cover img,.fs-door[data-cam=house] .fs-fmt-vid{object-position:28% 50%;}
.fs-shelf::before{content:"";position:absolute;left:0;top:18px;bottom:18px;width:4px;border-radius:0 4px 4px 0;background:var(--shelf);opacity:.85;}
.fs-shelf-h{display:flex;align-items:center;gap:11px;margin:0 2px 12px 6px;transition:opacity .25s ease;}
.fs-shelf-ico{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:#fff;background:var(--shelf);box-shadow:0 10px 18px -10px var(--shelf);}
.fs-shelf-txt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;}
.fs-shelf-name{margin:0;font-family:Poppins,sans-serif;font-size:19px;font-weight:800;letter-spacing:-.015em;line-height:1.15;color:var(--ink,#14201A);}
.fs-shelf-txt span{font-size:12.5px;font-weight:600;line-height:1.35;color:var(--ink2,#55605A);}
.fs-shelf-tag{flex:none;font-style:normal;font-family:Poppins,sans-serif;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;color:var(--shelf);background:var(--shelf-soft);border-radius:999px;padding:5px 10px;}
.fs-shelf .fs-fmtgrid{margin:0;}
/* (a wide screen: four to a row, so the four Films stand in one line — three left one alone on a second) */
@media(min-width:980px){.fs-shelf .fs-fmtgrid{grid-template-columns:repeat(4,minmax(0,1fr));}}
.fs-shelves.throw .fs-shelf{background:transparent;border-color:transparent;}
.fs-shelves.throw .fs-shelf::before,.fs-shelves.throw .fs-shelf-h{opacity:0;}
@media(max-width:420px){.fs-shelf{padding:12px 10px 12px;border-radius:18px;}.fs-shelf-name{font-size:17px;}}
@media(prefers-reduced-motion:reduce){.fs-shelf,.fs-shelf-h{transition:none;}}
/* Tablet / desktop: cap the stage width and show 3 columns so posters stay poster-sized
   instead of ballooning to half the screen on a wide monitor. Phones keep the 2-up grid. */
@media (min-width:640px){
  .fs-switch{max-width:none;margin-left:auto;margin-right:auto;}
  .fs-fmtgrid{grid-template-columns:repeat(3,minmax(0,1fr));}
}
@keyframes fsgridin{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
.fs-fmtgrid .fs-fmt{flex:none;width:auto;transform-origin:center;}
.fs-fmtgrid.throw .fs-fmt{opacity:0;transform:scale(.72) translateY(26px);transition:opacity .32s ease,transform .36s ease;pointer-events:none;}
.fs-fmtgrid.throw .fs-fmt.zoom{opacity:1;z-index:6;will-change:transform;transform:scale(1.16);transition:transform .4s cubic-bezier(.34,.62,.2,1),box-shadow .4s ease;box-shadow:0 36px 72px -22px rgba(10,20,15,.6);}
.fs-head.throw{opacity:0;transform:scale(.97);transition:opacity .32s ease,transform .36s ease;pointer-events:none;}
.fs-fmt-sub{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding:9px 11px 12px;font-size:12px;font-weight:700;color:var(--ink,#14201A);line-height:1.34;}
@media(min-width:640px){.fs-fmt-sub{padding:11px 16px 14px;font-size:13.5px;}}
.fs-fmt-sub em{font-style:normal;font-weight:600;color:var(--ink2,#55605A);}
.fs-hero{position:relative;height:150px;border-radius:16px;overflow:hidden;margin:2px 0 10px;background:#20302A;}
@media(min-width:960px){.fs-hero{height:260px;}.fs-hero-art{object-fit:contain;object-position:center;}.fs-hero-ttl{font-size:34px;left:26px;}.fs-hero-sub{left:26px;font-size:14px;}.fs-hero-back{left:26px;}}
.fs-hero-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1;}
@keyframes fsken{from{transform:scale(1.06)}to{transform:scale(1.2)}}
/* Ambient fill: a blurred, zoomed copy of the same still fills the banner behind the (contain) art, so
   the WHOLE scene shows on desktop with no empty bars — matches the main hero. */
.fs-hero-blur{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(28px) brightness(.5) saturate(1.12);transform:scale(1.2);z-index:0;animation:fsken 18s ease-in-out infinite alternate;}
.fs-hero-scrim{position:absolute;inset:0;z-index:2;background:linear-gradient(to top,rgba(8,16,12,.6) 0%,rgba(8,16,12,.06) 54%,rgba(8,16,12,.22) 100%);}
.fs-hero-back{position:absolute;top:19px;left:12px;z-index:4;display:inline-flex;align-items:center;gap:4px;font-family:Poppins,sans-serif;font-size:12.5px;font-weight:700;color:#fff;background:rgba(10,20,15,.46);border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:6px 13px 6px 10px;cursor:pointer;}
.fs-hero-back span{font-size:16px;line-height:1;margin-top:-1px;}
.fs-hero-back:hover{background:rgba(10,20,15,.66);}
.fs-hero-ttl{position:absolute;left:16px;bottom:27px;z-index:3;font-family:Poppins,sans-serif;font-size:25px;font-weight:800;letter-spacing:-.01em;color:#fff;text-shadow:0 2px 16px rgba(0,0,0,.5);}
.fs-hero-sub{position:absolute;left:16px;bottom:14px;z-index:3;font-size:12.5px;font-weight:600;color:rgba(255,255,255,.86);text-shadow:0 1px 8px rgba(0,0,0,.5);}
/* PAGE TWO OF THE SLIDE ROOM (fs-v2b, 2026-12-12): a plain header — Back, the name, one line of what was chosen — in
   place of the hero picture; the four cards the hub answered are gone; nudges go once an idea is written; and Generate
   waits for the script (data-wait), so there is one button. */
.fs-v2b .fs-hero{height:auto;background:none;border-radius:0;overflow:visible;margin:2px 0 8px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;box-shadow:none;}
.fs-v2b .fs-hero-blur,.fs-v2b .fs-hero-art,.fs-v2b .fs-hero-scrim{display:none;}
.mm-topic-film.is-said{display:none !important;}
.fs-v2-said{margin:0;font:600 15px/1.45 Poppins,sans-serif;color:#14201A;}
.mm-topic-film:not(.is-said) .fs-v2-said{display:none;}
.fs-v2b .fs-hero-back{position:static;color:#14201A;background:#fff;border-color:rgba(20,32,26,.16);}
.fs-v2b .fs-hero-ttl{position:static;flex:1 1 auto;font-size:22px;color:#14201A;text-shadow:none;}
.fs-v2b .fs-hero-sub{position:static;flex:1 1 100%;font-size:13px;color:#4A554E;text-shadow:none;}
.fs-v2b .mm-topic:has(textarea:not(:placeholder-shown)) > textarea + div:not(.fs-toldin){display:none;}
.fs-v2b .mm-hint{display:none;}
.fs-v2b .mm-story .mm-card:not([data-keep]){display:none;}
.fs-v2b .fs-go-card[data-wait]{display:none;}
.fs-stage{animation:fsstagein .46s cubic-bezier(.2,.7,.2,1) both;transform-origin:center top;}
@keyframes fsstagein{from{opacity:0;transform:scale(1.12)}to{opacity:1;transform:none}}
.fs-stage.out{animation:fsstageout .3s ease forwards;transform-origin:center top;}
@keyframes fsstageout{from{opacity:1;transform:none}to{opacity:0;transform:scale(.9)}}
.fs-stepsin{animation:fsrise .52s cubic-bezier(.2,.7,.2,1) .04s both;}
@keyframes fsrise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){
  .fs-fmtgrid,.fs-stage,.fs-stepsin{animation:none;}
  .fs-fmtgrid.throw .fs-fmt,.fs-fmtgrid.throw .fs-fmt.zoom{transition:none;opacity:1;transform:none;}
  .fs-stage.out{animation:none;opacity:1;transform:none;}
  .fs-hero-art{animation:none;}
}
.fs-fmt{position:relative;flex:0 0 130px;scroll-snap-align:start;text-align:left;cursor:pointer;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:15px;padding:0;overflow:hidden;transition:transform .16s,box-shadow .16s,border-color .16s;box-shadow:0 1px 2px rgba(20,32,26,.05);}
.fs-fmt:hover{transform:translateY(-3px);box-shadow:0 12px 26px -16px rgba(20,32,26,.28);}
.fs-fmt:hover .fs-fmt-cover img{transform:scale(1.06);}
.fs-fmt.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 2px var(--green,#0C7A46),0 20px 40px -20px rgba(12,122,70,.5);}
.fs-fmt-cover{position:relative;display:block;aspect-ratio:4/5;overflow:hidden;background:#20302A;}
/* Desktop: the format posters go LANDSCAPE (wide, not a tall 4:5 that dominated the screen). */
@media(min-width:640px){.fs-fmt-cover{aspect-ratio:16/9;}}
.fs-fmt-cover img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s cubic-bezier(.2,.7,.2,1);}
.fs-fmt-cover picture{display:contents;}
/* the format's loop, faded in over its still while the card is pointed at (see LoopCover) */
.fs-fmt-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s ease;pointer-events:none;}
.fs-fmt-vid.on{opacity:1;}
/* NARRATED PICTURES' TILE MOVES THE WAY A STILL STORY MOVES (2026-11-26: a shelf of still posters that morning — the owner:
   "Maybe just make it an additional tier on the actual movie maker (would look like more options)" — and since that
   evening one tile of the Stories row: THE TILES, below). It plays no loop: its picture drifts as the story's own default
   camera moves a picture — Gentle, S13b's mmCamGentle (push in, drift, ease back) — slowly, 14 s a way and back again, a
   transform and nothing else (no video, no script). On a touch screen it always moves. Where there is a mouse it moves
   while the tile is pointed at or has the keyboard's focus, as a loop plays — from the move's start, so a row at rest
   stands evenly framed. Nothing moves for anyone who asks for less motion. (Within the cover: at its widest the move
   shifts the picture 5.75% of its width at 115% — 7.5% to spare on each side; at its end 3.2% at 107%, with 3.5% — no
   edge ever shows.) */
.fs-tile.is-still .fs-fmt-cover img{animation:mmCamGentle 14s ease-in-out infinite alternate;}
@media(hover:hover) and (pointer:fine){
  .fs-tile.is-still .fs-fmt-cover img{animation-play-state:paused;}
  .fs-tile.is-still:hover .fs-fmt-cover img,.fs-tile.is-still:focus-visible .fs-fmt-cover img{animation-play-state:running;}
}
@media(prefers-reduced-motion:reduce){.fs-tile.is-still .fs-fmt-cover img{animation:none;}}
/* the covers MOVE now, so the title has to win: a deeper, taller shade under it and a bigger, heavier name */
.fs-fmt-cover::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(6,14,10,.94) 0%,rgba(6,14,10,.62) 24%,rgba(6,14,10,.14) 50%,transparent 68%);}
.fs-fmt-check{position:absolute;z-index:2;top:10px;right:10px;width:23px;height:23px;border-radius:50%;background:var(--green,#0C7A46);display:grid;place-items:center;box-shadow:0 4px 10px -3px rgba(0,0,0,.5);}
.fs-fmt-check svg{width:12px;height:12px;stroke:#fff;stroke-width:3;fill:none;}
.fs-fmt-label{position:absolute;z-index:2;left:9px;right:9px;bottom:9px;}
.fs-fmt-kick{display:block;font-size:10px;font-weight:800;color:#A7F0C8;text-transform:uppercase;letter-spacing:.07em;}
.fs-fmt-label b{display:block;font-family:Poppins,sans-serif;font-size:17px;font-weight:800;letter-spacing:-.02em;color:#fff;line-height:1.08;text-shadow:0 2px 14px rgba(0,0,0,.75),0 1px 2px rgba(0,0,0,.65);}
@media(min-width:640px){.fs-fmt-label{left:16px;right:16px;bottom:14px;}.fs-fmt-label b{font-size:24px;}}
@media(min-width:1100px){.fs-fmt-label b{font-size:28px;}}
.fs-fmt-body{display:block;padding:12px 14px 14px;}
.fs-fmt-desc{display:block;font-size:12.5px;line-height:1.42;color:var(--ink2,#4A554E);}
.fs-fmt-meta{display:inline-flex;align-items:center;gap:5px;margin-top:10px;font-size:11px;font-weight:800;color:var(--green,#0C7A46);background:var(--mint,#EAF6EF);border:1px solid #D4EBDD;border-radius:999px;padding:4px 10px;}
.fs-fmt.soon{opacity:.72;cursor:default;}
.fs-fmt.soon:hover{transform:none;box-shadow:0 1px 2px rgba(20,32,26,.05);}
.fs-fmt.soon:hover .fs-fmt-cover img{transform:none;}
.fs-fmt-soon{position:absolute;z-index:2;inset:0;display:grid;place-items:center;}
.fs-fmt-soon span{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);color:#fff;font-size:11.5px;font-weight:800;border-radius:999px;padding:7px 15px;letter-spacing:.02em;}
.t-mv{background:linear-gradient(135deg,#C2487E,#8E2F5C);}
.t-moral{background:linear-gradient(135deg,#1EA85C,#0C7A46);}
.t-horror{background:linear-gradient(135deg,#5A4B8A,#342A57);}
.t-film{background:linear-gradient(135deg,#3E4C5E,#222C38);}
.t-kids{background:linear-gradient(135deg,#E8A43C,#CE7C18);}
.t-kmv{background:linear-gradient(135deg,#2FA8A0,#167C77);}
.fs-card{background:linear-gradient(180deg,#fff,#FDFCF8);border:1px solid var(--line,#E4DFCF);border-radius:20px;padding:18px 20px;margin:14px 0;box-shadow:0 2px 4px rgba(20,32,26,.03),0 14px 32px rgba(20,32,26,.05);}
.fs-go-card{border-color:transparent;box-shadow:0 0 0 1.5px var(--green,#0C7A46),0 18px 40px rgba(12,122,70,.12);}
/* Dialogue-engine picker (Test Movie only) — a compact segmented control. */
.fs-genrebox{margin:0 0 16px;padding:0 0 15px;border-bottom:1px solid var(--line,#E4DFCF);}
.fs-genres{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0;}
.fs-genre{border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:999px;padding:8px 15px;cursor:pointer;font-family:Poppins,sans-serif;font-weight:800;font-size:13px;color:var(--ink,#14201A);transition:background .15s,border-color .15s,color .15s,transform .1s;}
.fs-genre:hover{border-color:var(--green,#0C7A46);}
.fs-genre.on{background:var(--green,#0C7A46);border-color:var(--green,#0C7A46);color:#fff;}
.fs-propsbox{margin:16px 0 0;padding:14px 0 0;border-top:1px dashed var(--line,#E4DFCF);}
.fs-songsrc{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:14px 0 0;}
.fs-songsrc-cap{font-size:12.5px;font-weight:700;color:var(--ink2,#4A554E);}
.fs-songsrc-seg{display:inline-flex;gap:6px;background:#F3EFE2;border:1px solid var(--line,#E4DFCF);border-radius:12px;padding:4px;}
.fs-songsrc-opt{display:flex;flex-direction:column;align-items:flex-start;gap:1px;border:0;background:transparent;border-radius:9px;padding:7px 14px;cursor:pointer;font-family:Poppins,sans-serif;font-weight:800;font-size:13px;color:var(--ink,#14201A);line-height:1.12;white-space:nowrap;}
.fs-songsrc-opt small{font-weight:600;font-size:10px;color:var(--ink2,#6B756E);}
.fs-songsrc-opt.on{background:#fff;box-shadow:0 1px 3px rgba(20,32,26,.14),inset 0 0 0 1px rgba(12,122,70,.5);color:var(--green,#0C7A46);}
.fs-songsrc-opt.on small{color:var(--green,#0C7A46);opacity:.82;}
.fs-songup{margin:12px 0 0;}
.fs-songup-btn{display:inline-flex;align-items:center;gap:7px;background:linear-gradient(135deg,#fff,var(--mint,#EAF6EF));color:var(--green,#0C7A46);border:1.5px solid var(--green,#0C7A46);border-radius:999px;padding:10px 20px;font-weight:800;font-size:13.5px;cursor:pointer;font-family:inherit;}
.fs-songup-btn:disabled{opacity:.6;cursor:default;}
.fs-engine{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 14px;}
.fs-engine-cap{font-size:12.5px;font-weight:700;color:var(--ink2,#4A554E);}
.fs-engine-note{flex:1 1 100%;font-size:11.5px;color:var(--ink2,#4A554E);margin:4px 0 0;line-height:1.4;}
.fs-engine-seg{display:inline-flex;gap:6px;max-width:100%;background:#F3EFE2;border:1px solid var(--line,#E4DFCF);border-radius:12px;padding:4px;}
.fs-engine-opt{display:flex;flex-direction:column;align-items:flex-start;gap:1px;border:0;background:transparent;border-radius:9px;padding:7px 14px;cursor:pointer;font-family:Poppins,sans-serif;font-weight:800;font-size:13.5px;color:var(--ink,#14201A);line-height:1.12;white-space:nowrap;transition:background .15s,box-shadow .15s,color .15s;}
.fs-engine-opt small{font-weight:600;font-size:10.5px;color:var(--ink2,#6B756E);letter-spacing:.01em;}
.fs-engine-opt.on{background:#fff;box-shadow:0 1px 3px rgba(20,32,26,.14),inset 0 0 0 1px rgba(12,122,70,.5);color:var(--green,#0C7A46);}
.fs-engine-opt.on small{color:var(--green,#0C7A46);opacity:.82;}
.fs-engine-opt:not(.on):hover{background:rgba(255,255,255,.55);}
.fs-lbl{display:flex;align-items:center;gap:9px;font-family:Poppins,sans-serif;font-weight:800;font-size:15px;color:var(--ink,#14201A);margin-bottom:11px;letter-spacing:-.01em;}
.fs-n{display:inline-grid;place-items:center;width:25px;height:25px;border-radius:999px;background:linear-gradient(135deg,var(--green,#0C7A46),var(--green2,#1FA463));color:#fff;font-size:13px;box-shadow:0 3px 9px rgba(12,122,70,.3);}
.fs-free{font-size:10.5px;font-weight:800;color:var(--green,#0C7A46);background:var(--mint,#EAF6EF);border-radius:999px;padding:3px 10px;text-transform:uppercase;letter-spacing:.04em;}
.fs-ta{width:100%;box-sizing:border-box;border:1.5px solid var(--line,#E4DFCF);border-radius:12px;padding:11px 13px;font-size:14px;font-family:inherit;color:var(--ink,#14201A);resize:vertical;line-height:1.45;}
.fs-ta:focus,.fs-in:focus,.fs-sel:focus{outline:none;border-color:var(--green,#0C7A46);box-shadow:0 0 0 3px rgba(12,122,70,.12);}
.fs-sel{width:100%;box-sizing:border-box;border:1.5px solid var(--line,#E4DFCF);border-radius:10px;padding:10px 12px;font-size:13.5px;font-family:inherit;color:var(--ink,#14201A);background:#fff;margin-bottom:10px;}
.fs-prow{display:flex;gap:12px;align-items:stretch;}
.fs-pthumb{flex:0 0 auto;width:66px;height:66px;border-radius:12px;background-size:cover;background-position:center;background-color:var(--mint,#EAF6EF);border:1.5px solid var(--line,#E4DFCF);}
.fs-pthumb.empty{display:grid;place-items:center;color:var(--green,#0C7A46);}
.fs-pfields{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:8px;}
.fs-in{width:100%;box-sizing:border-box;border:1.5px solid var(--line,#E4DFCF);border-radius:10px;padding:9px 12px;font-size:13.5px;font-family:inherit;color:var(--ink,#14201A);}
.fs-len{display:flex;align-items:center;gap:12px;margin-top:12px;flex-wrap:wrap;}
.fs-len>span:first-child{font-weight:700;font-size:13px;color:var(--ink,#14201A);}
.fs-stepper{display:inline-flex;align-items:center;gap:0;border:1.5px solid var(--line,#E4DFCF);border-radius:999px;overflow:hidden;}
.fs-stepper button{width:34px;height:34px;border:0;background:var(--mint,#EAF6EF);color:var(--green,#0C7A46);font-size:19px;font-weight:800;cursor:pointer;line-height:1;}
.fs-stepper button:disabled{opacity:.4;cursor:default;}
.fs-stepper b{min-width:34px;text-align:center;font-size:15px;color:var(--ink,#14201A);}
.fs-len-note{font-size:12px;color:var(--ink2,#4A554E);}
.fs-hint{font-size:12.5px;color:var(--ink2,#4A554E);margin:0 0 10px;line-height:1.45;}
.fs-write{display:inline-flex;align-items:center;gap:7px;background:linear-gradient(135deg,#fff,var(--mint,#EAF6EF));color:var(--green,#0C7A46);border:1.5px solid var(--green,#0C7A46);border-radius:999px;padding:11px 22px;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 5px 14px rgba(12,122,70,.14);transition:transform .14s,box-shadow .14s;}
.fs-write:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 10px 22px rgba(12,122,70,.2);}
.fs-write:disabled{opacity:.6;cursor:default;box-shadow:none;}
.fs-treat{margin-top:14px;border-top:1px dashed var(--line,#E4DFCF);padding-top:12px;}
.fs-treat-ttl{font-family:Poppins,sans-serif;font-weight:800;font-size:16px;color:var(--ink,#14201A);}
.mm.is-song > :not(.sgs){display:none!important;}
.mm.is-tidy>.mm-topic,.mm.is-tidy>.mm-hint,.mm.is-tidy>.mm-grid,.mm.is-tidy>.mm-preview,.mm.is-tidy .mm-makegen .mm-aspect,.mm.is-tidy .mm-makegen .mm-voicetog,.mm.is-tidy .mm-makegen .mm-makegen-h{display:none!important;}
.mm.is-tidy:has(>.mm-catwait)>.mm-gen{display:none!important;}
.mm-tidy2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px;}
.mm-tidy2 button{min-height:48px;padding:8px 10px;border:1.5px solid #C9D3CC;border-radius:14px;background:#fff;color:#14201A;font:600 14.5px/1.25 Poppins,sans-serif;cursor:pointer;}
.mm-tidy2 button:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
.mm-catwait{max-width:860px;margin:0 auto 22px;}
.hv-mv-beatbox{min-height:84px;}
.hv-mv-start{display:block;margin:16px 0 8px;}
.fs-treat-mood{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--ink2,#4A554E);margin:3px 0 10px;}
.fs-scenes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px;counter-reset:sc;}
.fs-scene{counter-increment:sc;position:relative;padding:10px 12px 10px 38px;background:var(--cream,#FBF6E6);border-radius:11px;}
.fs-scene::before{content:counter(sc);position:absolute;left:10px;top:10px;width:20px;height:20px;border-radius:999px;background:var(--green,#0C7A46);color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center;}
.fs-scene-vis{display:block;font-size:13px;color:var(--ink,#14201A);line-height:1.45;}
.fs-scene-cap{display:block;width:100%;box-sizing:border-box;margin-top:7px;border:1.5px solid var(--line,#E4DFCF);border-radius:8px;padding:6px 9px;font-size:12.5px;font-weight:700;color:var(--green,#0C7A46);background:#fff;font-family:inherit;}
.fs-scene-cap:focus{outline:none;border-color:var(--green,#0C7A46);}
.fs-go{position:relative;overflow:hidden;width:100%;display:inline-flex;align-items:center;justify-content:center;gap:9px;background:linear-gradient(135deg,#0C7A46 0%,#12A85E 55%,#1FA463 100%);color:#fff;border:0;border-radius:14px;padding:16px;font-family:Poppins,sans-serif;font-weight:800;font-size:16.5px;letter-spacing:-.01em;cursor:pointer;box-shadow:0 12px 28px rgba(12,122,70,.36),inset 0 1px 0 rgba(255,255,255,.22);transition:transform .15s,box-shadow .15s;}
.fs-go:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 18px 38px rgba(12,122,70,.46),inset 0 1px 0 rgba(255,255,255,.28);}
.fs-go:disabled{opacity:.5;cursor:default;box-shadow:none;}
.fs-go>*{position:relative;z-index:1;}
.fs-go::after{content:"";position:absolute;top:0;left:-65%;width:45%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.4),transparent);transform:skewX(-18deg);animation:fssheen 5s ease-in-out infinite;pointer-events:none;z-index:0;}
.fs-go:disabled::after{display:none;}
@keyframes fssheen{0%,55%{left:-65%}78%,100%{left:125%}}
/* (ACTED_ANCHOR_FACES, round 9) ONE LINE ABOVE GENERATE while the engine doubts a scene's picture and it can still be drawn
   again: quiet amber, a tap shows that picture — never a blocker, Generate under it is as it was */
.fs-doubt{display:block;width:100%;min-height:44px;margin:0 0 10px;border:1px solid #EBD9A8;border-radius:12px;padding:10px 14px;background:#FFF7E3;color:#7A5A12;font:700 13px/1.4 Poppins,sans-serif;text-align:start;cursor:pointer;transition:border-color .14s,background .14s;}
.fs-doubt:hover{border-color:#D9B65A;background:#FFF1CF;}
.fs-doubt:focus-visible{outline:2px solid var(--green,#0C7A46);outline-offset:2px;}
.fs-cost{font-size:12.5px;color:var(--ink2,#4A554E);margin:10px 0 0;text-align:center;}
.fs-bal{font-weight:700;color:var(--green,#0C7A46);}
.fs-bal.low{color:#B3421E;}
.fs-err{font-size:12.5px;color:#B3421E;margin:8px 0 0;font-weight:600;}
.fs-ok{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--green,#0C7A46);font-weight:700;margin:10px 0 0;}
/* THE SLATE — it claps once when a film is sent off (Slate). The stick is hinged at its left end. */
.fs-slate{position:relative;z-index:2;width:min(100%,290px);margin:22px 0 4px;padding-top:21px;font-family:Poppins,sans-serif;}
.fs-slate-stick,.fs-slate-bar{display:block;height:19px;background:repeating-linear-gradient(-55deg,#FAF7EE 0 17px,#14201A 17px 34px);}
.fs-slate-stick{position:absolute;top:0;left:0;right:0;border-radius:5px;box-shadow:0 2px 5px -2px rgba(20,32,26,.55);transform-origin:9px 60%;animation:fsClap .66s cubic-bezier(.45,0,.9,.45) .18s both;}
.fs-slate-board{overflow:hidden;border-radius:5px 5px 12px 12px;background:#14201A;color:#FAF7EE;box-shadow:0 16px 28px -18px rgba(20,32,26,.7);}
.fs-slate-bar{background:repeating-linear-gradient(55deg,#FAF7EE 0 17px,#14201A 17px 34px);}
.fs-slate-prod{padding:10px 14px 8px;border-bottom:1px solid rgba(250,247,238,.22);}
.fs-slate i{display:block;font-style:normal;font-size:8.5px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#9FB0A6;line-height:1.5;}
.fs-slate-prod b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font-size:15.5px;font-weight:800;line-height:1.22;}
.fs-slate-cells{display:grid;grid-template-columns:1fr auto 1fr;}
.fs-slate-cells span{min-width:0;padding:8px 14px 9px;}
.fs-slate-cells span+span{border-left:1px solid rgba(250,247,238,.22);}
.fs-slate-cells b{display:block;font-size:14px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.fs-slate-fmt{padding:5px 14px 7px;border-top:1px solid rgba(250,247,238,.22);font-size:9.5px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#E7C879;}
@keyframes fsClap{0%{transform:rotate(-15deg)}58%{transform:rotate(0deg)}72%{transform:rotate(-2.6deg)}100%{transform:rotate(0deg)}}
@media(prefers-reduced-motion:reduce){.fs-slate-stick{animation:none;}}
.fs-board{display:flex;flex-direction:column;gap:14px;margin-top:8px;}
.fs-shot{display:flex;gap:14px;align-items:flex-start;padding:12px;border:1.5px solid var(--line,#E4DFCF);border-radius:14px;background:var(--cream,#FBF6E6);transition:border-color .15s,box-shadow .15s;}
.fs-shot.set{border-color:var(--green2,#1FA463);background:#fff;box-shadow:0 4px 14px rgba(20,32,26,.06);}
.fs-shot-frame{position:relative;flex:0 0 auto;width:104px;aspect-ratio:9/16;border-radius:11px;overflow:hidden;background:#fff;border:1px solid var(--line,#E4DFCF);display:grid;place-items:center;}
.fs-shot-frame img{width:100%;height:100%;object-fit:cover;display:block;}
.fs-shot-empty{display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--green,#0C7A46);opacity:.5;font-size:10.5px;font-weight:600;text-align:center;padding:0 6px;}
.fs-shot-spin{position:absolute;inset:0;background:rgba(255,255,255,.66);}
.fs-shot-spin::after{content:"";position:absolute;top:50%;left:50%;width:24px;height:24px;margin:-12px 0 0 -12px;border:2.5px solid var(--green,#0C7A46);border-top-color:transparent;border-radius:50%;animation:fsspin .7s linear infinite;}
@keyframes fsspin{to{transform:rotate(360deg);}}
.fs-shot-tag{position:absolute;left:6px;top:6px;display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:800;color:#fff;background:rgba(12,122,70,.88);border-radius:999px;padding:2px 9px;letter-spacing:.02em;}
.fs-shot-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:9px;}
.fs-shot-desc{width:100%;box-sizing:border-box;border:1.5px solid var(--line,#E4DFCF);border-radius:10px;padding:9px 12px;font-size:13px;font-family:inherit;color:var(--ink,#14201A);resize:vertical;line-height:1.5;background:#fff;}
.fs-shot-desc:focus{outline:none;border-color:var(--green,#0C7A46);}
.fs-shot-make{align-self:flex-start;display:inline-flex;align-items:center;gap:7px;background:linear-gradient(135deg,var(--green,#0C7A46),var(--green2,#1FA463));color:#fff;border:0;border-radius:11px;padding:11px 21px;font-weight:800;font-size:13.5px;cursor:pointer;font-family:inherit;box-shadow:0 6px 16px rgba(12,122,70,.26);transition:transform .14s,box-shadow .14s;}
.fs-shot-make:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 10px 22px rgba(12,122,70,.34);}
.fs-shot-make:disabled{opacity:.5;cursor:default;box-shadow:none;}
.fs-shot-refine{display:flex;gap:7px;align-items:stretch;}
.fs-shot-edit{flex:1 1 auto;min-width:0;box-sizing:border-box;border:1.5px solid var(--line,#E4DFCF);border-radius:10px;padding:9px 12px;font-size:12.5px;font-family:inherit;color:var(--ink,#14201A);}
.fs-shot-edit:focus{outline:none;border-color:var(--green,#0C7A46);}
.fs-shot-edit:disabled{opacity:.6;}
.fs-shot-apply{flex:0 0 auto;background:var(--green,#0C7A46);color:#fff;border:0;border-radius:10px;padding:9px 18px;font-weight:800;font-size:12.5px;cursor:pointer;font-family:inherit;}
.fs-shot-apply:disabled{opacity:.45;cursor:default;}
.fs-shot-reroll{align-self:flex-start;display:inline-flex;align-items:center;gap:5px;background:none;border:0;color:var(--ink2,#4A554E);font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;padding:1px 0;}
.fs-shot-reroll:hover:not(:disabled){color:var(--green,#0C7A46);}
.fs-shot-reroll:disabled{opacity:.5;cursor:default;}
.fs-shot-own{margin-top:1px;}
.fs-shot-own summary{font-size:11.5px;color:var(--ink2,#4A554E);cursor:pointer;list-style:none;display:inline-flex;align-items:center;gap:4px;}
.fs-shot-own summary::-webkit-details-marker{display:none;}
.fs-shot-own summary::before{content:"+";font-weight:800;font-size:13px;}
.fs-shot-own[open] summary::before{content:"–";}
.fs-shot-url{width:100%;box-sizing:border-box;margin-top:7px;border:1.5px dashed var(--line,#E4DFCF);border-radius:9px;padding:8px 11px;font-size:12px;font-family:inherit;color:var(--ink,#14201A);}
.fs-shot-url:focus{outline:none;border-color:var(--green,#0C7A46);border-style:solid;}
/* Pick a Creator-made image as this shot's seed frame (the breakthrough path). */
.fs-shot-gallery{display:flex;gap:7px;overflow-x:auto;padding:8px 1px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch;}
.fs-shot-gallery::-webkit-scrollbar{display:none;}
.fs-gthumb{position:relative;flex:0 0 auto;width:52px;aspect-ratio:9/16;border-radius:8px;overflow:hidden;border:1.5px solid var(--line,#E4DFCF);background:#fff;padding:0;cursor:pointer;transition:border-color .12s,box-shadow .12s;}
.fs-gthumb img{width:100%;height:100%;object-fit:cover;display:block;}
.fs-gthumb:hover:not(:disabled){border-color:var(--green,#0C7A46);}
.fs-gthumb.on{border-color:var(--green2,#1FA463);box-shadow:0 0 0 2px rgba(31,164,99,.3);}
.fs-gthumb:disabled{opacity:.5;cursor:default;}
.fs-gthumb-chk{position:absolute;right:3px;top:3px;width:18px;height:18px;border-radius:50%;background:var(--green2,#1FA463);color:#fff;display:grid;place-items:center;box-shadow:0 1px 3px rgba(20,32,26,.3);}
.fs-gempty{font-size:11.5px;color:var(--ink2,#4A554E);opacity:.85;margin:8px 0 0;}
/* The script's cast: one locked actor (face + voice) per character. These rows were a section of their own
   under the script ("Cast your movie") until 2026-11-25; they now live in the Cast STEP's panel
   (.mm-castpanel, further down) — the one place a film is cast. */
.fs-cast-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}
.fs-cast-prog{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:800;color:var(--ink2,#4A554E);background:var(--cream,#FBF6E6);border:1.5px solid var(--line,#E4DFCF);border-radius:999px;padding:4px 12px;letter-spacing:.01em;transition:background .2s,color .2s,border-color .2s;}
.fs-cast-prog.done{color:#fff;background:var(--green,#0C7A46);border-color:var(--green,#0C7A46);}
.fs-cast{display:flex;flex-direction:column;gap:12px;margin-top:10px;}
.fs-actor{display:flex;gap:14px;align-items:flex-start;padding:12px;border:1.5px solid var(--line,#E4DFCF);border-radius:16px;background:var(--cream,#FBF6E6);transition:border-color .18s,box-shadow .18s;}
.fs-actor.set{border-color:var(--green2,#1FA463);background:#fff;box-shadow:0 6px 18px rgba(20,32,26,.07);}
.fs-actor-face{position:relative;flex:0 0 auto;width:98px;aspect-ratio:3/4;border-radius:13px;overflow:hidden;background:#fff;border:1px solid var(--line,#E4DFCF);display:grid;place-items:center;padding:0;}
.fs-actor-face img{width:100%;height:100%;object-fit:cover;display:block;}
.fs-actor-cast{cursor:pointer;border:2px dashed var(--green,#0C7A46);background:rgba(12,122,70,.05);font-family:inherit;transition:background .15s,transform .15s,box-shadow .15s;}
.fs-actor-cast:hover:not(:disabled){background:rgba(12,122,70,.1);transform:translateY(-2px);box-shadow:0 8px 18px rgba(12,122,70,.16);}
.fs-actor-cast:disabled{opacity:.55;cursor:default;}
.fs-actor-empty{display:flex;flex-direction:column;align-items:center;gap:7px;color:var(--green,#0C7A46);font-size:11px;font-weight:800;text-align:center;padding:0 6px;line-height:1.2;}
.fs-actor-badge{position:absolute;right:6px;top:6px;width:22px;height:22px;border-radius:50%;background:var(--green2,#1FA463);color:#fff;display:grid;place-items:center;box-shadow:0 2px 6px rgba(20,32,26,.25);}
.fs-actor-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:8px;}
.fs-actor-name{font-size:15px;color:var(--ink,#14201A);letter-spacing:-.01em;}
.fs-actor-desc{font-size:12px;line-height:1.45;color:var(--ink2,#4A554E);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
/* editable cast (rename / re-describe / add / remove your own characters) */
.fs-actor-name-in{width:100%;box-sizing:border-box;border:1.5px solid transparent;border-radius:8px;background:transparent;font-family:Poppins,sans-serif;font-weight:800;font-size:14.5px;color:var(--ink,#14201A);padding:4px 7px;transition:background .12s,border-color .12s;}
.fs-actor-name-in:hover{background:rgba(12,122,70,.05);}
.fs-actor-name-in:focus{outline:0;background:#fff;border-color:var(--green2,#1EA85C);}
.fs-actor-name-in::placeholder{color:var(--ink3,#9AA39B);font-weight:700;}
.fs-actor-desc-in{width:100%;box-sizing:border-box;border:1.5px solid transparent;border-radius:8px;background:transparent;resize:none;font-family:Poppins,sans-serif;font-size:12px;line-height:1.4;color:var(--ink2,#4A554E);padding:4px 7px;transition:background .12s,border-color .12s;}
.fs-actor-desc-in:hover{background:rgba(12,122,70,.05);}
.fs-actor-desc-in:focus{outline:0;background:#fff;border-color:var(--green2,#1EA85C);}
.fs-actor-desc-in::placeholder{color:var(--ink3,#9AA39B);}
.fs-actor-del{border:0;background:transparent;color:#B0564B;font-weight:800;font-size:11px;cursor:pointer;padding:5px 9px;border-radius:7px;font-family:Poppins,sans-serif;}
.fs-actor-del:hover:not(:disabled){background:#FBECEA;}
.fs-cast-add{display:inline-flex;align-items:center;gap:8px;margin:13px 0 2px;border:1.5px dashed var(--green,#0C7A46);background:rgba(12,122,70,.05);color:var(--green,#0C7A46);border-radius:13px;padding:12px 17px;font-family:Poppins,sans-serif;font-weight:800;font-size:13px;cursor:pointer;transition:background .14s;}
.fs-cast-add:hover:not(:disabled){background:rgba(12,122,70,.1);}
.fs-cast-add:disabled{opacity:.5;cursor:default;}
.fs-lockvoice{display:flex;align-items:flex-start;gap:10px;margin:12px 0 2px;border:1.5px solid var(--line,#E4DFCF);background:#FBFAF5;border-radius:13px;padding:11px 13px;cursor:pointer;}
.fs-lockvoice:has(input:checked){border-color:var(--green,#0C7A46);background:#F0F8F3;}
.fs-lockvoice input{flex:none;width:17px;height:17px;margin-top:2px;accent-color:var(--green,#0C7A46);cursor:pointer;}
.fs-lockvoice-txt{display:flex;flex-direction:column;gap:2px;min-width:0;}
.fs-lockvoice-txt b{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:800;color:var(--ink,#14201A);}
.fs-lockvoice-txt small{font-size:11.5px;color:var(--ink2,#55605A);line-height:1.4;}
.fs-lockvoice-beta{font-size:9px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;color:var(--green,#0C7A46);background:#DEF0E6;border-radius:5px;padding:1px 5px;}
.fs-cast-add span{font-size:17px;line-height:1;font-weight:700;}
.fs-actor-voice{display:flex;gap:7px;align-items:stretch;}
.fs-actor-voice select{flex:1 1 auto;min-width:0;box-sizing:border-box;border:1.5px solid var(--line,#E4DFCF);border-radius:10px;padding:8px 11px;font-size:12.5px;font-family:inherit;color:var(--ink,#14201A);background:#fff;cursor:pointer;}
.fs-actor-voice select:focus{outline:none;border-color:var(--green,#0C7A46);}
.fs-actor-voice select:disabled{opacity:.6;}
.fs-voice-play{flex:0 0 auto;width:38px;display:grid;place-items:center;border:1.5px solid var(--line,#E4DFCF);border-radius:10px;background:#fff;color:var(--green,#0C7A46);cursor:pointer;transition:background .12s,border-color .12s;}
.fs-voice-play:hover:not(:disabled){background:rgba(12,122,70,.08);border-color:var(--green,#0C7A46);}
.fs-voice-play:disabled{opacity:.4;cursor:default;}
.fs-actor-opts{display:flex;gap:14px;align-items:center;flex-wrap:wrap;}
/* An opened picker takes the whole row. As one more item in this row it was only as wide as its own label
   — "Pick a presenter" opened 32 faces in a single 98px column, one and a half showing at a time. */
.fs-actor-opts > details[open]{flex:1 1 100%;min-width:0;}
/* On a phone that row goes UNDER the face, the full width of the card: beside the face there was room for
   two faces across. (The face keeps its place beside the name, the description and the voice.) */
@media(max-width:560px){
  .fs-actor{display:grid;grid-template-columns:98px minmax(0,1fr);gap:8px 14px;align-items:start;}
  .fs-actor-face{grid-row:1 / span 3;}
  .fs-actor-main{display:contents;}
  .fs-actor-opts{grid-column:1 / -1;}
}
.fs-actor-recast{display:inline-flex;align-items:center;gap:4px;background:none;border:0;color:var(--ink2,#4A554E);font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit;padding:0;}
.fs-actor-recast:hover:not(:disabled){color:var(--green,#0C7A46);}
.fs-actor-recast:disabled{opacity:.5;cursor:default;}
.fs-actor-own{margin:0;}
/* ONE PLACE TO CAST (2026-11-25): those rows INSIDE the Cast step's panel. The panel is already a card with
   its own heading, so the rows sit a little closer in; "Start over with different stars" is one quiet line
   under them (the picker it opens writes a different story — it is not laid out beside the characters). */
.mm-castpanel .fs-cast-head{margin-bottom:5px;}
.mm-castpanel .fs-cast-head .mm-opts-h{margin-bottom:0;}
.mm-castpanel .fs-cast{margin-top:0;}
.mm-castover{position:relative;display:flex;align-items:center;gap:7px;width:100%;min-height:44px;margin:14px 0 0;padding:10px 2px 0;border:0;border-top:1px dashed var(--line,#E4DFCF);background:transparent;color:var(--ink2,#4A554E);font-family:Poppins,sans-serif;font-size:12.5px;font-weight:700;text-align:start;cursor:pointer;transition:color .14s;}
.mm-castover svg{flex:none;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-castover::after{content:"+";margin-inline-start:auto;font-weight:800;font-size:15px;line-height:1;}
.mm-castover.on::after{content:"–";}
.mm-castover:hover:not(:disabled),.mm-castover.on{color:var(--green,#0C7A46);}
.mm-castover:disabled{opacity:.5;cursor:default;}
.mm-castover + .mm-opts-sub{margin-top:8px;}
/* (Where there is room the rows stay one under another, the full width of the panel — two side by side were
   tried in the mock, and "Pick a presenter" then opened five faces across instead of thirteen.) */
/* On a phone, inside the panel: the face stands beside the name and the look (a caption beside its picture,
   as it was), and the VOICE takes the full width under them — beside a 98px face the picked voice's name
   was cut off after a dozen letters. Everything typed in is 16px: a smaller field makes an iPhone zoom the
   whole page on the first tap; the look is set in the page's reading face so 16px of it stays quiet, and
   it grows with what is written where the browser can (field-sizing). Every control is 44px to the thumb. */
@media(max-width:560px){
  .mm-castpanel{padding:14px 12px;}
  .mm-castpanel .fs-actor{padding:10px;gap:8px 12px;}
  .mm-castpanel .fs-actor-face{grid-row:1 / span 2;grid-column:1;}
  .mm-castpanel .fs-actor-name-in{grid-row:1;grid-column:2;min-height:44px;font-size:16px;}
  .mm-castpanel .fs-actor-desc-in{grid-row:2;grid-column:2;display:block;min-height:79px;max-height:230px;field-sizing:content;font-family:Inter,system-ui,sans-serif;font-weight:400;font-size:16px;line-height:1.36;}
  .mm-castpanel .fs-actor-voice{grid-row:3;grid-column:1 / -1;}
  .mm-castpanel .fs-actor-voice select{min-height:44px;font-size:16px;}
  .mm-castpanel .fs-voice-play{width:46px;}
  /* (the two ways to bring a face share the first line; "Re-cast" and, at the far end, "Remove" the next —
     four small things in a row broke wherever the row ran out, and left "Use my own photo" alone on a line) */
  .mm-castpanel .fs-actor-opts{grid-row:4;gap:12px 16px;}
  .mm-castpanel .fs-actor-opts > details{order:1;}
  .mm-castpanel .fs-actor-opts > .fs-actor-recast{order:2;}
  .mm-castpanel .fs-actor-opts > .fs-actor-del{order:3;margin-inline-start:auto;}
  .mm-castpanel .fs-shot-url{font-size:16px;}
  .mm-castpanel .fs-cast-add{width:100%;justify-content:center;min-height:46px;box-sizing:border-box;}
  /* (…and the step's one link, "Create a new character", was 31px tall under the faces) */
  .mm-story a.mm-pace-auto{min-height:44px;}
}
@media(prefers-reduced-motion:reduce){.fs-go::after{display:none;}.fs-tmpl,.fs-shot-make,.fs-write,.fs-go,.fs-actor-cast{transition:none;}.fs-head-img,.fs-head-copy b,.fs-head-rose{animation:none;}}
@media(max-width:640px){.fs-head{padding:18px;min-height:114px;}.fs-head-copy{max-width:60%;padding:0;}.fs-head-copy b{font-size:21px;}.fs-head-media{width:52%;}.fs-tmpl{flex:1 1 100%;}.fs-shot{flex-direction:column;}.fs-shot-frame{width:100%;max-width:160px;align-self:center;}}
/* ---- Story flow (location + camera-angle storyboard) ---- */
.fs-flegend{display:flex;flex-wrap:wrap;gap:14px;margin:2px 0 12px;font-size:11.5px;color:var(--ink2,#4A554E);}
.fs-flegend span{display:inline-flex;align-items:center;gap:6px;}
.fs-dot{width:9px;height:9px;border-radius:50%;display:inline-block;}
.fs-dot.seam{background:#12A85E;}
.fs-dot.ang{background:#7F77DD;}
.fs-dot.loc{background:#E3A531;}
/* Cast roster picker (pick a presenter / avatar as a character's face) */
.fs-actor-roster summary{display:inline-flex;align-items:center;gap:5px;}
.fs-roster{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:8px;margin:9px 0 2px;max-height:238px;overflow-y:auto;padding:2px;}
.fs-rface{position:relative;border:1.5px solid var(--line,#E4DFCF);border-radius:12px;background:var(--card,#FDFCF7);padding:5px 5px 6px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;transition:border-color .14s,box-shadow .14s;}
.fs-rface:hover:not(:disabled){border-color:#9CCBB1;box-shadow:0 4px 12px rgba(20,32,26,.12);}
.fs-rface.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 2.5px var(--green,#0C7A46),0 0 20px -2px rgba(18,168,94,.6),0 8px 22px -6px rgba(12,122,70,.5);}
.fs-rface-img{width:100%;aspect-ratio:1/1;border-radius:9px;background:#EAF6EF center/cover no-repeat;}
.fs-rface-name{font-size:10px;font-weight:700;color:var(--ink2,#4A554E);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.1;}
.fs-rface-chk{position:absolute;top:4px;right:4px;width:18px;height:18px;border-radius:50%;background:var(--green,#0C7A46);color:#fff;display:grid;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,.25);}

/* ───────── Music Video — the card builder ───────── */
.mm{margin:2px 0 0;}
.mm-vhead{display:flex;align-items:center;gap:14px;background:linear-gradient(145deg,#0E6B41,#083E27);border-radius:20px;padding:16px 20px;box-shadow:0 16px 40px -22px rgba(8,62,39,.6);}
.mm-vhead-ico{width:46px;height:46px;border-radius:13px;background:rgba(255,255,255,.12);display:grid;place-items:center;flex:none;}
.mm-vhead-ico svg{width:24px;height:24px;stroke:#8FE9BC;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-vhead-copy{min-width:0;}
.mm-vhead-copy b{font-family:Fraunces,Poppins,serif;font-weight:700;font-size:22px;color:#fff;letter-spacing:-.01em;display:block;line-height:1.1;}
.mm-vhead-copy span{font-size:12.5px;color:rgba(255,255,255,.75);}
.mm-back{margin-left:auto;flex:none;font-size:12px;font-weight:800;color:#A7F0C8;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:7px 13px;cursor:pointer;font-family:Poppins,sans-serif;transition:background .14s;}
.mm-back:hover{background:rgba(255,255,255,.18);}
.mm-topic{margin:16px 0 0;background:var(--panel,#FDFBF4);border:1.5px solid var(--line,#E4DFCF);border-radius:18px;padding:16px 18px;box-shadow:0 2px 4px rgba(20,32,26,.03);}
.mm-topic label{font-size:13px;font-weight:800;color:var(--ink,#14201A);display:block;margin-bottom:8px;}
.mm-topic input,.mm-topic textarea{width:100%;border:1.5px solid var(--line,#E4DFCF);border-radius:12px;padding:12px 14px;font-size:14.5px;font-family:Poppins,sans-serif;color:var(--ink,#14201A);background:#fff;box-sizing:border-box;}
.mm-topic textarea{resize:vertical;min-height:62px;line-height:1.45;}
/* the music video's idea: one line that grows to show all of what was typed */
.mm-topic textarea.mm-topic-grow{resize:none;overflow:hidden;field-sizing:content;min-height:0;display:block;}
.mm-topic input:focus,.mm-topic textarea:focus{outline:0;border-color:var(--green,#0C7A46);box-shadow:0 0 0 3px rgba(12,122,70,.12);}
.mm-topic input::placeholder,.mm-topic textarea::placeholder{color:var(--ink3,#9AA39B);}
/* (a phone: the idea box is 16px — below that, iOS zooms the whole page on focus and stays zoomed; UI audit 2026-12-02) */
@media(max-width:640px){.mm-topic input,.mm-topic textarea{font-size:16px;}}
/* a music video kept from last time: one card, one tap to pick it up */
.mm-kept{display:flex;align-items:center;gap:12px;margin:14px 0 2px;padding:10px 12px;border:1.5px solid #B9E0C8;background:#F0F8F3;border-radius:16px;}
.mm-kept-pic{flex:none;width:42px;height:56px;border-radius:9px;object-fit:cover;background:#20302A;}
.mm-kept-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
.mm-kept-txt b{font-family:Poppins,sans-serif;font-size:13.5px;font-weight:800;color:#0A5E37;line-height:1.2;}
.mm-kept-txt span{font-size:11.5px;font-weight:600;color:var(--ink2,#4B5A51);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mm-kept-go{flex:none;min-height:44px;padding:0 16px;border-radius:12px;border:0;background:var(--green,#0C7A46);color:#fff;font-family:Poppins,sans-serif;font-size:13px;font-weight:800;cursor:pointer;}
.mm-kept-go:hover{filter:brightness(1.07);}
.mm-kept-x{flex:none;position:relative;width:30px;height:30px;border-radius:50%;border:1px solid var(--line,#E4DFCF);background:#fff;color:var(--ink2,#55605A);font-size:11px;cursor:pointer;}
.mm-kept-x::after{content:"";position:absolute;inset:-7px;}
/* a story room's draft kept from last time (FILM_DRAFT_KEEP): ONE quiet line — no card, no picture — Restore, or put it away.
   A slim strip of its own cream, so it reads the same on the light page and on the dark (the cream over the dark the
   theater's tickets are): nothing of it waits on the theme. */
.fs-keep{display:flex;align-items:center;gap:4px;margin:8px 0 16px;padding:0;padding-inline-start:14px;border:1px solid var(--line,#E4DFCF);border-radius:14px;background:#FFFDF7;font-family:Poppins,sans-serif;font-size:12.5px;font-weight:600;line-height:1.3;color:var(--ink2,#4B5A51);}
.fs-keep-t{flex:1;min-width:0;display:flex;flex-direction:column;}
.fs-keep-k,.fs-keep-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fs-keep-k{font-size:11px;font-weight:600;}
.fs-keep-n{font-weight:800;color:var(--ink,#14201A);}
/* (in the Horror house the strip is the studio's first thing — the hall keeps its height: the repair of round 11) */
.fh .fh-pane > .fs-keep{margin:0 0 14px;}
.fh .fs-keep .fs-keep-go{padding:0 10px;color:var(--green,#0C7A46);}
.fs-keep-go{flex:none;min-height:44px;padding:0 10px;border:0;background:none;color:var(--green,#0C7A46);font:inherit;font-weight:800;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}
.fs-keep-x{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:none;color:inherit;font-size:12px;cursor:pointer;}
/* NEXT EPISODE (film-series.ts): a small row above the posters — up to three of the member's own story
   films, one tap from their next episode. One line of compact cards, swiped sideways on a phone. */
.fs-eps{margin:16px 0 0;transition:opacity .32s ease;}
.fs-eps.throw{opacity:0;pointer-events:none;}
.fs-eps-h{margin:0 0 8px;font-family:Poppins,sans-serif;font-size:14px;font-weight:800;color:var(--ink,#14201A);}
.fs-eps-row{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 6px;scrollbar-width:none;}
.fs-eps-row::-webkit-scrollbar{display:none;}
.fs-ep-card{flex:0 0 auto;width:min(240px,74vw);min-height:64px;display:flex;align-items:center;gap:10px;padding:8px 12px 8px 8px;border:1.5px solid #B9E0C8;background:#F0F8F3;border-radius:14px;cursor:pointer;text-align:left;font:inherit;color:inherit;scroll-snap-align:start;}
.fs-ep-card:hover{border-color:var(--green,#0C7A46);}
.fs-ep-card:focus-visible{outline:3px solid rgba(12,122,70,.35);outline-offset:2px;}
.fs-ep-pic{flex:none;width:56px;height:70px;border-radius:9px;object-fit:cover;background:#20302A;box-shadow:0 2px 6px rgba(20,32,26,.22);}
.fs-ep-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;}
.fs-ep-txt b{font-family:Poppins,sans-serif;font-size:13px;font-weight:800;color:var(--ink,#14201A);line-height:1.25;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;}
.fs-ep-txt span{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:800;color:#0A5E37;}
/* …and on the setup screen, the one line that says what this is, with an ✕ to make it an ordinary film */
.fs-epline{display:flex;align-items:center;gap:8px;margin-bottom:8px;}
.fs-editline{display:flex;align-items:flex-start;gap:8px;margin:0 0 10px;padding:9px 12px;border-radius:12px;background:#EEF7F1;border:1px solid #CFE6D8;color:#0A5E37;font-size:13px;line-height:1.45;}
.fs-editline svg{flex:none;margin-top:2px;}
.mm-topic .fs-epline label{flex:1;min-width:0;margin:0;display:flex;align-items:center;gap:6px;font-family:Poppins,sans-serif;font-size:13.5px;color:#0A5E37;}
.fs-epline-x{flex:none;position:relative;width:32px;height:32px;display:grid;place-items:center;border-radius:50%;border:1px solid var(--line,#E4DFCF);background:#fff;color:var(--ink2,#55605A);cursor:pointer;}
.fs-epline-x::after{content:"";position:absolute;inset:-6px;}
.fs-epline-x.is-arm{border-color:#D9A53A;box-shadow:0 0 0 2px #EBD9A8;background:#FFF7E3;color:#7A5A12;}
/* THE EPISODE BANNER (S10b): which episode, who comes back, the line it picks up from — one calm strip in the idea card
   (a cream card in both themes: the dark theater keeps it cream). The faces arrive one by one, once; the series' thing
   comes last, in a dark-red ring that breathes twice and is still. Nothing moves for reduced motion. */
.fs-epline.fs-epb{align-items:flex-start;gap:10px;margin-bottom:10px;padding:10px 10px 11px 12px;border-radius:14px;background:linear-gradient(160deg,#F3F9F5,#E8F3EC);border:1px solid #CFE6D8;}
.fs-epb-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;}
.mm-topic .fs-epb .fs-epb-main label{flex:none;align-items:flex-start;line-height:1.35;padding-top:6px;}
.mm-topic .fs-epb .fs-epb-main label svg{flex:none;margin-top:2px;}
/* (the faces and the small "Picks up from" share a row; the line itself takes the whole width under them — squeezed
    beside four faces on a phone it was five words, cut mid-word) */
.fs-epb-back{display:flex;flex-wrap:wrap;align-items:center;column-gap:10px;row-gap:7px;min-width:0;}
.fs-epb-faces{display:flex;flex:none;padding-inline-start:8px;}
.fs-epb-face{width:32px;height:32px;border-radius:50%;background:#20302A center top/cover no-repeat;border:2px solid #fff;margin-inline-start:-8px;box-shadow:0 1px 3px rgba(20,32,26,.2);animation:fsEpbIn .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 110ms + .15s);}
.fs-epb-face.is-thing{border-color:#5E1F1F;filter:saturate(.8) brightness(.94);animation:fsEpbIn .5s cubic-bezier(.2,.8,.2,1) both,fsEpbBreath 2.8s ease-in-out 1.1s 2;animation-delay:calc(var(--i,0) * 110ms + .15s),1.1s;}
.fs-epb-picks{display:contents;}
.fs-epb-picks b{flex:none;font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#0A5E37;}
[dir="rtl"] .fs-epb-picks b{letter-spacing:0;font-size:12px;}
.fs-epb-said{flex:1 1 100%;min-width:0;font-size:13px;line-height:1.42;color:#3E5247;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}
.fs-epb-said q{font-style:italic;color:#14201A;}
.fs-epb-who{color:#55605A;white-space:nowrap;}
@keyframes fsEpbIn{from{opacity:0;transform:scale(.82);}to{opacity:1;transform:none;}}
@keyframes fsEpbBreath{0%,100%{box-shadow:0 1px 3px rgba(20,32,26,.2),0 0 0 0 rgba(150,30,30,0);}50%{box-shadow:0 1px 3px rgba(20,32,26,.2),0 0 0 5px rgba(150,30,30,.16);}}
@media(min-width:960px){.fs-epb-face{width:36px;height:36px;}.fs-epb-said{font-size:13.5px;}}
@media(prefers-reduced-motion:reduce){.fs-epb-face,.fs-epb-face.is-thing{animation:none;}}
/* scene-count row that lives under the describe-first box in the classic (non-MV) builder */
.fs-len-topic{display:flex;align-items:center;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line,#E4DFCF);font-size:13px;font-weight:700;color:var(--ink2,#55605A);flex-wrap:wrap;}
/* THE LANGUAGE A STORY IS TOLD IN — under the idea box: the same pill as the Studio's "Writing in" (one setting) */
.fs-toldin{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12.5px;font-weight:700;color:var(--ink2,#55605A);flex-wrap:wrap;}
/* …its pill stands on the CREAM idea card in both themes (the UI audit of 2026-12-02: the dark shell's pill — cream words
   on a 7% cream fill, made for the dark header — put an invisible "EN" there). Here only: white, in ink, its globe the
   house green (the dark shell's pale gold globe was 1.6:1 on the white — the review of 2026-12-02); the shared picker
   everywhere else is untouched. */
.fs-toldin .lt .lt-btn{position:relative;background:#fff;color:#14201A;}
/* (…and 44px to the finger in both themes, nothing moved: the dark shell gave it this, the light had a 32px pill) */
.fs-toldin .lt .lt-btn::after{content:"";position:absolute;inset:-7px -3px;}
.fs-toldin .lt .lt-btn:hover,.fs-toldin .lt .lt-btn[aria-expanded="true"]{color:#14201A;}
.fs-toldin .lt .lt-btn .lt-caret{color:#4A554E;}
.fs-toldin .lt .lt-btn .lt-glyph{color:#0C7A46;}
.mm-hint{font-size:12.5px;color:var(--ink2,#4A554E);margin:18px 4px 10px;display:flex;align-items:center;gap:7px;}
/* The cards are a horizontal SLIDER (swipe through them like a wheel) — one row, so tapping a card
   opens its options directly beneath the row (adjacent), never buried under the other cards. */
/* A numbered 1-5 step flow, two across — each step turns green once set. An open step's options
   panel is a full-width grid item placed right after its card (via the order property); dense flow
   backfills so the 2-up cards never leave an empty gap next to the open step. */
.mm-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px;grid-auto-flow:row dense;}
.mm-card{position:relative;text-align:left;cursor:pointer;background:#fff;border:1.5px solid var(--line,#E4DFCF);border-radius:18px;padding:15px 16px;box-shadow:0 1px 2px rgba(20,32,26,.04);transition:transform .16s cubic-bezier(.2,.7,.2,1),box-shadow .16s,border-color .16s,background .2s;font-family:Poppins,sans-serif;}
.mm-card-wide{grid-column:1 / -1;}
.mm-pacepick .mm-lenopt{flex:1 1 150px;align-items:flex-start;text-align:left;gap:3px;padding:12px 14px;}
.mm-pacepick .mm-lenopt small{font-size:11.5px;line-height:1.35;}
.mm-pace-n{font-weight:800;color:var(--green,#0C7A46);}
.mm-pace-auto{display:inline-flex;align-items:center;gap:6px;margin-top:10px;border:0;background:transparent;color:var(--green,#0C7A46);font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;padding:6px 2px;}
.mm-pace-auto:hover{text-decoration:underline;}
a.mm-pace-auto{text-decoration:none;}
/* The STORY builder's own pickers (it shares the cards, panels and length tiles with the Music Video). */
.mm-story{margin-top:0;}
.mm-toldpick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:4px;}
.mm-told{display:flex;flex-direction:column;align-items:flex-start;gap:6px;text-align:left;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:14px;padding:14px 15px;cursor:pointer;font-family:Poppins,sans-serif;transition:border-color .14s,background .14s,box-shadow .14s;}
.mm-told b{display:flex;align-items:center;gap:7px;font-size:15px;font-weight:800;color:var(--ink,#14201A);}
.mm-told b svg{stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-told small{font-size:12px;line-height:1.45;color:var(--ink2,#4A554E);}
.mm-told em{font-style:normal;font-size:11px;font-weight:800;color:var(--green,#0C7A46);background:var(--mint,#EAF6EF);border-radius:999px;padding:3px 9px;}
.mm-told.on{border-color:var(--green,#0C7A46);background:#F0F8F3;box-shadow:0 0 0 1px var(--green,#0C7A46);}
.mm-told.on b{color:var(--green,#0C7A46);}
.mm-told:disabled{opacity:.5;cursor:default;}
@media(max-width:520px){.mm-toldpick{grid-template-columns:1fr;}}
.mm-shapepick .mm-lenopt{gap:5px;}
/* STILL OR MOVING (PicturesPick, 2026-11-25 — it was the sixth card, "Motion", and nobody met it): two tiles under
   the Length slider, each a little poster of what it makes with its own estimate under its name. Phone first: side by
   side, the picture over the words; on a wide panel, the picture beside them. The still one creeps in, as a still
   story's picture does; the moving one runs in a strip of film (the slider above is a strip of film too). */
.mm-pics{margin-top:14px;}
.mm-pics-h{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--ink3,#9AA39B);margin:0 0 7px;}
.mm-pics-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
.mm-pic{position:relative;display:flex;flex-direction:column;align-items:stretch;min-width:0;padding:0;text-align:start;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:14px;overflow:hidden;cursor:pointer;font-family:Poppins,sans-serif;color:var(--ink,#14201A);transition:border-color .14s,box-shadow .14s;}
.mm-pic:hover{border-color:var(--green2,#1EA85C);}
.mm-pic.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 1.5px var(--green,#0C7A46),0 12px 26px -18px rgba(12,122,70,.55);}
.mm-pic-view{position:relative;display:block;height:96px;overflow:hidden;background:#14201A;}
.mm-pic-view img,.mm-pic-view video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;}
.mm-pic.is-still .mm-pic-view img{transform-origin:50% 34%;animation:mmPicCreep 7s ease-in-out infinite alternate;}
.mm-pic.is-moving .mm-pic-view img{animation:mmPicLive 4.5s ease-in-out infinite alternate;}
.mm-pic.is-moving .mm-pic-view::before,.mm-pic.is-moving .mm-pic-view::after{content:"";position:absolute;left:0;right:0;z-index:2;height:9px;background-color:#0E1411;background-image:repeating-linear-gradient(90deg,transparent 0 4px,rgba(246,241,228,.92) 4px 9px,transparent 9px 13px);background-size:13px 4px;background-repeat:repeat-x;background-position:0 50%;animation:mmPicRun .8s linear infinite;}
.mm-pic.is-moving .mm-pic-view::before{top:0;}
.mm-pic.is-moving .mm-pic-view::after{bottom:0;}
@keyframes mmPicCreep{from{transform:scale(1);}to{transform:scale(1.15);}}
@keyframes mmPicLive{from{transform:scale(1.12) translate(-3%,1%);}to{transform:scale(1.16) translate(3%,-1.5%);}}
@keyframes mmPicRun{to{background-position:-13px 50%;}}
.mm-pic-tag{position:absolute;z-index:3;inset-inline-start:7px;bottom:7px;font-style:normal;font-family:Poppins,sans-serif;font-size:9.5px;font-weight:800;line-height:1.2;letter-spacing:.06em;text-transform:uppercase;color:#0A5E36;background:#E3F4EA;border:1px solid #BFE3CF;border-radius:999px;padding:3px 8px;box-shadow:0 2px 6px rgba(0,0,0,.25);}
.mm-pic-chk{position:absolute;z-index:3;top:14px;inset-inline-end:8px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--green,#0C7A46);box-shadow:0 0 0 2px #fff;}
.mm-pic-chk svg{stroke:#fff;stroke-width:2.6;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-pic-txt{display:flex;flex-direction:column;gap:2px;padding:9px 11px 11px;min-width:0;}
.mm-pic-txt b{font-size:14px;font-weight:800;line-height:1.2;}
.mm-pic-cost{font-size:13.5px;font-weight:800;line-height:1.25;font-variant-numeric:tabular-nums;color:var(--ink,#14201A);}
.mm-pic.on .mm-pic-txt b,.mm-pic.on .mm-pic-cost{color:var(--green,#0C7A46);}
.mm-pic-txt small{font-family:Inter,sans-serif;font-size:11px;font-weight:600;line-height:1.35;color:var(--ink2,#4A554E);}
@media(min-width:700px){
  .mm-pic{flex-direction:row;}
  .mm-pic-view{flex:0 0 128px;height:auto;min-height:108px;}
  .mm-pic-txt{justify-content:center;padding:12px 14px;}
  .mm-pic-txt b{font-size:15px;}
  .mm-pic-cost{font-size:14.5px;}
  .mm-pic-txt small{font-size:12px;}
}
@media(prefers-reduced-motion:reduce){.mm-pic .mm-pic-view img,.mm-pic .mm-pic-view::before,.mm-pic .mm-pic-view::after{animation:none;}}
[dir=rtl] .mm-pics-h,[dir=rtl] .mm-pic-tag{letter-spacing:0;}
/* THE TOGGLE (StoryEnginePick): two chips in the picture tiles' look — no picture, 44 px and more to the finger */
.mm-eng{margin-top:12px;}
.mm-eng-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
.mm-eng-chip{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:5px;min-width:0;min-height:44px;padding:12px 12px 11px;text-align:start;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:16px;cursor:pointer;font-family:Poppins,sans-serif;color:var(--ink,#14201A);box-shadow:0 1px 0 rgba(20,32,26,.04),0 8px 18px -16px rgba(20,32,26,.45);transition:border-color .15s,box-shadow .15s,background .15s;}
.mm-eng-chip:hover{border-color:var(--green2,#1EA85C);}
.mm-eng-chip.on{border-color:var(--green,#0C7A46);background:linear-gradient(180deg,#fff 0%,#EDF7F1 100%);box-shadow:0 0 0 3px rgba(12,122,70,.15),0 14px 28px -18px rgba(12,122,70,.65);}
.mm-eng-top{display:flex;align-items:center;gap:7px;min-width:0;}
.mm-eng-mark{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:#fff;border:1px solid var(--line,#E4DFCF);box-shadow:0 3px 8px -5px rgba(20,32,26,.35);}
.mm-eng-mark img{display:block;width:18px;height:18px;}
.mm-eng-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
.mm-eng-col{display:grid;grid-template-rows:auto 1fr 1fr;gap:8px;min-width:0;}
.mm-eng-colh{font:700 10.5px/1.2 Poppins,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--ink2,#4A554E);padding:0 2px;}
.mm-eng-col .mm-eng-chip{border:1.5px solid var(--line,#E4DFCF) !important;background:#fff !important;border-radius:14px !important;padding:10px 12px !important;gap:3px !important;box-shadow:0 2px 8px -6px rgba(20,32,26,.3) !important;}
.mm-eng-col .mm-eng-chip.on{border-color:var(--green,#0C7A46) !important;background:#EDF7F1 !important;box-shadow:0 0 0 2px rgba(12,122,70,.18) !important;}
.mm-eng-col .mm-eng-chip b{font-size:13.5px;white-space:normal;line-height:1.15;overflow:visible;text-overflow:clip;}
.mm-eng-col .mm-eng-chip{min-height:104px;justify-content:flex-start;}
.mm-eng-col .mm-eng-chip .mm-eng-top{align-items:flex-start;}
.mm-eng-col .mm-eng-chip .mm-pic-cost{font-size:16px !important;}
.mm-eng-col .mm-eng-chip small{font:600 11.5px/1.2 Poppins,sans-serif;color:var(--ink2,#4A554E);}
.mm-eng-col .mm-eng-chip.on small,.mm-eng-col .mm-eng-chip.on .mm-pic-cost,.mm-eng-col .mm-eng-chip.on b{color:var(--green,#0C7A46);}
.mm-eng-chip .mm-pic-cost{font-size:15px;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.01em;}
.mm-eng-tag{font-style:normal;font-family:Poppins,sans-serif;font-size:9.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;padding:2px 7px;border-radius:999px;color:#F3DFA2;background:linear-gradient(135deg,#14201A,#2E3D34);}
.mm-eng-chip b{min-width:0;font-size:14px;font-weight:800;line-height:1.15;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mm-eng-chip.on b,.mm-eng-chip.on .mm-pic-cost{color:var(--green,#0C7A46);}
.mm-eng-chip small{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-family:Inter,sans-serif;font-size:11px;font-weight:600;line-height:1.35;color:var(--ink2,#4A554E);}
@media(max-width:440px){.mm-eng-chip{padding:11px 10px 10px;}.mm-eng-top{gap:6px;}.mm-eng-mark{width:26px;height:26px;border-radius:8px;}.mm-eng-mark img{width:16px;height:16px;}.mm-eng-chip b{font-size:13px;letter-spacing:-.015em;}}
@media(min-width:700px){.mm-eng-chip{padding:12px 14px;}.mm-eng-chip b{font-size:15px;}.mm-eng-chip small{font-size:12px;}}
/* …and the Length CARD says the rung too: a told story's pictures, and what the story comes to */
.mm-val.mm-val-pics{margin-top:5px;font-size:12px;}
.mm-val-pics b{font-weight:800;color:var(--ink,#14201A);white-space:nowrap;}
.mm-val-pics.is-still b{color:var(--green,#0C7A46);}
@media(min-width:960px){.mm-val.mm-val-pics{margin-top:6px;font-size:13.5px;}}
/* THE CAMERA OF A STILL STORY (CameraPick, 2026-11-26 — the owner: "optional selects for the image similar to other
   providers (shake, slight motion, etch etch)"): small tiles, each the picture ITSELF doing its move — the tile is the
   explanation. Phone first: four a row (the Length step's seven leave the last row's corner empty — where Helpurr
   floats), one row on a wide panel. Each tile's move is its camera's, made larger (a ten-second creep would not show in
   a tile): Gentle pushes in then drifts; the zooms dip to dark between goes, as a cut would; Pan crosses and comes
   back; Handheld sways and tilts on two clocks that never line up; Shake jitters; No move stands still. */
.mm-camrow{margin-top:14px;}
.mm-cams{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;}
@media(min-width:700px){.mm-cams{grid-template-columns:repeat(7,minmax(0,1fr));}.mm-cams.is-scene{grid-template-columns:repeat(8,minmax(0,1fr));}}
.mm-cam{display:flex;flex-direction:column;align-items:stretch;gap:5px;min-width:0;min-height:44px;padding:4px 4px 6px;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:12px;cursor:pointer;font-family:Poppins,sans-serif;color:var(--ink,#14201A);text-align:center;transition:border-color .14s,box-shadow .14s;}
.mm-cam:hover{border-color:var(--green2,#1EA85C);}
.mm-cam.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 1.5px var(--green,#0C7A46),0 10px 20px -16px rgba(12,122,70,.6);}
.mm-cam.is-story{border-style:dashed;}
.mm-cam.is-story.on{border-style:solid;}
.mm-cam-view{position:relative;display:block;height:62px;border-radius:8px;overflow:hidden;background:#14201A;}
.mm-cam-hand{position:absolute;inset:0;}
.mm-cam-hand img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;}
.mm-cam-chk{position:absolute;z-index:2;top:4px;inset-inline-end:4px;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;background:var(--green,#0C7A46);box-shadow:0 0 0 2px #fff;}
.mm-cam-chk svg{stroke:#fff;stroke-width:2.8;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-cam-nm{display:flex;align-items:center;justify-content:center;min-height:2.4em;font-size:10.5px;font-weight:800;line-height:1.2;overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto;}
/* (anywhere, not break-word — review of S13b: the name is the flex box's own text, and a flex item never shrinks below
   its longest word unless that word may break; French "Panoramique" and "Tremblement", German "Handkamera" ran out past
   the tile's border on a phone. A browser that knows the language breaks it at a syllable first.) */
.mm-cam.on .mm-cam-nm{color:var(--green,#0C7A46);}
.mm-cam.is-gentle img{animation:mmCamGentle 9s ease-in-out infinite alternate;}
.mm-cam.is-zoomin img{animation:mmCamIn 3.6s ease-in-out infinite;}
.mm-cam.is-zoomout img{animation:mmCamOut 3.6s ease-in-out infinite;}
.mm-cam.is-pan img{animation:mmCamPan 3.8s ease-in-out infinite alternate;}
.mm-cam.is-handheld .mm-cam-hand{animation:mmCamSway 5.3s ease-in-out infinite;}
.mm-cam.is-handheld img{animation:mmCamTilt 3.7s ease-in-out infinite;}
.mm-cam.is-shake .mm-cam-hand{animation:mmCamJit .5s linear infinite;}
.mm-cam.is-shake img{animation:mmCamTilt 1.3s ease-in-out infinite;}
@keyframes mmCamGentle{0%{transform:scale(1.02);}35%{transform:scale(1.15);}70%{transform:scale(1.15) translateX(-5%);}100%{transform:scale(1.07) translateX(3%);}}
@keyframes mmCamIn{0%{transform:scale(1);opacity:0;}5%{opacity:1;}94%{opacity:1;}100%{transform:scale(1.24);opacity:0;}}
@keyframes mmCamOut{0%{transform:scale(1.24);opacity:0;}5%{opacity:1;}94%{opacity:1;}100%{transform:scale(1);opacity:0;}}
@keyframes mmCamPan{from{transform:scale(1.2) translateX(-6.5%);}to{transform:scale(1.2) translateX(6.5%);}}
@keyframes mmCamSway{0%,100%{transform:translate(0,0);}22%{transform:translate(-2.4%,1.5%);}49%{transform:translate(1.8%,-2%);}76%{transform:translate(2.6%,1.2%);}}
@keyframes mmCamTilt{0%,100%{transform:scale(1.14) rotate(-.8deg);}50%{transform:scale(1.14) rotate(.9deg);}}
@keyframes mmCamJit{0%,100%{transform:translate(0,0);}14%{transform:translate(-2.6%,1.7%);}29%{transform:translate(2%,-1.3%);}43%{transform:translate(-1.3%,-2.2%);}57%{transform:translate(2.8%,1.1%);}71%{transform:translate(-2.2%,.7%);}86%{transform:translate(1.1%,2.4%);}}
@media(prefers-reduced-motion:reduce){.mm-cam img,.mm-cam .mm-cam-hand{animation:none !important;}}
[dir=rtl] .mm-camrow .mm-pics-h{letter-spacing:0;}
/* …and ON A STORYBOARD PICTURE: a small chip, bottom left — the story's camera quietly, a picture's own in green. It
   stands above the re-roll button's corner (a flagged picture's note takes the bottom: the chip goes up under the
   number), and reaches 44 px to the finger. */
.mm-sc-cam{position:absolute;z-index:3;left:7px;bottom:7px;display:inline-flex;align-items:center;gap:3px;max-width:calc(100% - 44px);min-height:24px;padding:3px 8px 3px 6px;border:0;border-radius:12px;background:rgba(10,20,15,.66);color:#fff;font-family:Poppins,sans-serif;font-size:10px;font-weight:800;line-height:1;cursor:pointer;box-shadow:0 4px 12px -6px rgba(0,0,0,.6);transition:background .14s;}.mm-sc-cam::after{content:"";position:absolute;inset:-10px -4px;}
/* (a long name takes a second line, broken at a syllable where the browser knows the page's lang — review of S13b,
   2026-11-26: on a phone's storyboard card the chip has 84 px, about 60 of them for the name, and it cut German
   "Handkamera" and "Keine Bewegung" to "Handka…" and "Keine Be…", French "Sans mouvement" to "Sans mo…": a chip that
   could not be read. No move is now said short — Fixe, Fija, Statisch — and anything longer wraps.) */
.mm-sc-cam span{min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto;line-height:1.1;text-align:start;}
.mm-sc-cam svg{flex:none;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-sc-cam:hover,.mm-sc-cam.open{background:rgba(10,20,15,.86);}
.mm-sc-cam.is-own{background:var(--green,#0C7A46);box-shadow:0 0 0 1.5px rgba(255,255,255,.85),0 4px 12px -6px rgba(0,0,0,.6);}
.mm-sb-flag ~ .mm-sc-cam{bottom:auto;top:33px;}
.mm-cam-drawer .mm-cams{margin-top:2px;}
/* THE GENRE PANEL (2026-11-26 — the genre is a setup step: "Genre may be able to be just added at the setup step before seed
   generation", the owner): a tile per genre of the way, its poster still above its word, the camera tiles' look; the one
   the builder is in is ticked. Phone first: three a row; five on a wide panel. A tile that would throw a script away is
   armed first — the amber every arming on the page wears. */
.mm-genres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:4px;}
@media(min-width:700px){.mm-genres{grid-template-columns:repeat(5,minmax(0,1fr));}}
.mm-genre{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:6px;min-width:0;min-height:44px;padding:4px 4px 7px;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:12px;cursor:pointer;font-family:Poppins,sans-serif;color:var(--ink,#14201A);text-align:center;transition:border-color .14s,box-shadow .14s;}
.mm-genre:hover{border-color:var(--green2,#1EA85C);}
.mm-genre.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 1.5px var(--green,#0C7A46),0 10px 20px -16px rgba(12,122,70,.6);}
.mm-genre-view{position:relative;display:block;aspect-ratio:4/3;border-radius:8px;overflow:hidden;background:#14201A;}
.mm-genre-view picture{display:contents;}
.mm-genre-view img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;}
.mm-genre-chk{position:absolute;z-index:2;top:8px;inset-inline-end:8px;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:var(--green,#0C7A46);box-shadow:0 0 0 2px #fff;}
.mm-genre-chk svg{stroke:#fff;stroke-width:2.8;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-genre-nm{display:block;font-size:12px;font-weight:800;line-height:1.2;overflow-wrap:anywhere;}
.mm-genre.on .mm-genre-nm{color:var(--green,#0C7A46);}
/* (the Genre card's icon is the genre's own badge on its own tint: the badge is drawn at the card icons' size) */
.mm-card-ico.is-genre svg{width:20px;height:20px;}
@media(min-width:960px){.mm-card-ico.is-genre svg{width:24px;height:24px;}}
.mm-shapepick .mm-lenopt b{font-size:14.5px;}
.mm-shape{display:block;border:2px solid currentColor;border-radius:4px;color:var(--ink3,#9AA39B);background:rgba(20,32,26,.04);}
.mm-shape.s16x9{width:44px;height:25px;margin:9px 0;}
.mm-shape.s9x16{width:25px;height:43px;}
.mm-shape.s1x1{width:34px;height:34px;margin:4.5px 0;}
.mm-lenopt.on .mm-shape{color:var(--green,#0C7A46);background:rgba(12,122,70,.1);}
.mm-cappick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:4px;}
/* four styles: one row where there is room, two rows of two on a phone (three across left "Off" by itself) */
@media(max-width:640px){.mm-cappick{grid-template-columns:repeat(2,minmax(0,1fr));}}
.mm-cap{display:flex;flex-direction:column;align-items:center;gap:6px;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:14px;padding:10px 8px 12px;cursor:pointer;font-family:Poppins,sans-serif;transition:border-color .14s,background .14s,box-shadow .14s;}
.mm-cap b{font-size:13.5px;font-weight:800;color:var(--ink,#14201A);}
.mm-cap small{font-size:11px;line-height:1.35;color:var(--ink2,#4A554E);text-align:center;}
.mm-cap.on{border-color:var(--green,#0C7A46);background:#F0F8F3;box-shadow:0 0 0 1px var(--green,#0C7A46);}
.mm-cap.on b{color:var(--green,#0C7A46);}
.mm-cap-demo{position:relative;display:block;width:100%;max-width:132px;aspect-ratio:4 / 5;border-radius:10px;overflow:hidden;background:#12241D center/cover no-repeat;}
.mm-cap-demo i{position:absolute;left:7%;right:7%;text-align:center;font-style:normal;color:#fff;}
.mm-cap-demo .bold{top:54%;font-size:15px;font-weight:900;line-height:1.08;letter-spacing:.01em;text-transform:uppercase;text-shadow:-1.5px -1.5px 0 #000,1.5px -1.5px 0 #000,-1.5px 1.5px 0 #000,1.5px 1.5px 0 #000,0 2.5px 0 #000;}
.mm-cap-demo .bold .lit{color:#FFD84A;font-weight:inherit;}
.mm-cap-demo .sub{bottom:8%;font-size:8.5px;font-weight:600;line-height:1.3;text-shadow:0 1px 2px #000,0 0 3px #000;}
.mm-vo-h{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--ink3,#9AA39B);margin:14px 0 7px;}
.mm-vopick{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;}
.mm-vo{display:flex;align-items:stretch;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:12px;overflow:hidden;transition:border-color .14s,background .14s,box-shadow .14s;}
.mm-vo.on{border-color:var(--green,#0C7A46);background:#F0F8F3;box-shadow:0 0 0 1px var(--green,#0C7A46);}
.mm-vo-pick{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;border:0;background:transparent;padding:10px 12px;min-height:48px;font-family:Poppins,sans-serif;cursor:pointer;}
.mm-vo-pick b{font-size:13.5px;font-weight:800;color:var(--ink,#14201A);}
.mm-vo.on .mm-vo-pick b{color:var(--green,#0C7A46);}
.mm-vo-pick small{font-size:11px;line-height:1.3;color:var(--ink2,#4A554E);}
.mm-vo-play{flex:none;width:46px;border:0;border-left:1.5px solid var(--line,#E4DFCF);background:transparent;color:var(--green,#0C7A46);cursor:pointer;display:grid;place-items:center;}
.mm-vo-play:hover{background:var(--mint,#EAF6EF);}
.mm-vo-play svg{stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}
.fs-narr .mm-preview-btn{width:100%;justify-content:center;padding:13px 16px;font-size:14px;}
.fs-narr .mm-storyboard{margin-top:12px;}
.mm-sc-told .mm-sc-lyr-ico{display:grid;place-items:center;}
.mm-sc-told .mm-sc-lyr-ico svg{stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-sc-told .mm-sc-words{min-height:74px;line-height:1.45;}
@media(max-width:560px){
  .mm-sb-list.is-told{grid-template-columns:1fr;}
  .mm-sb-list.is-told .mm-sc{flex-direction:row;}
  .mm-sb-list.is-told .mm-sc-frame{flex:0 0 36%;width:36%;aspect-ratio:auto !important;min-height:176px;}
  .mm-sb-list.is-told .mm-sc-bd{flex:1;min-width:0;}
  /* (the picture is a third of the card here: a flag that names someone — "Marta is missing" — wraps inside
     it, and stops short of the re-roll button in the same corner row; seen in a mock: it ran under the button) */
  .mm-sb-list.is-told .mm-sb-flag{max-width:calc(100% - 48px);white-space:normal;overflow-wrap:anywhere;text-align:left;line-height:1.15;padding:5px 9px;border-radius:12px;}
}
.mm-card:hover{border-color:var(--green2,#1EA85C);box-shadow:0 10px 26px -18px rgba(20,32,26,.26);}
.mm-card.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 1.5px var(--green,#0C7A46),0 14px 30px -20px rgba(12,122,70,.4);}
/* a step's options open full-width right after its card (the order property places it there), so the
   options always appear AT the card you tapped — never down at the bottom of the grid */
.mm-opts-grid{grid-column:1 / -1;margin:0;}
.mm-card.done{border-color:#7FC9A1 !important;background:linear-gradient(180deg,#EDF8F1,#fff) !important;}
.mm-card.done.on{border-color:#0C7A46 !important;}
/* step badge: the number, then a green check once the step is set */
.mm-step{position:absolute;top:12px;right:12px;width:25px;height:25px;border-radius:50%;background:#EFF1EE;color:var(--ink3,#5F6B63);font-weight:800;font-size:12.5px;display:grid;place-items:center;font-family:Poppins,sans-serif;transition:background .2s,color .2s;}
.mm-card.done .mm-step{background:#0C7A46 !important;color:#fff !important;}
.mm-card.done .mm-step svg{stroke:#fff;stroke-width:2.6;fill:none;stroke-linecap:round;stroke-linejoin:round;}
@media (max-width:300px){.mm-grid{grid-template-columns:1fr;}.mm-card-wide{grid-column:auto;}}
/* Wide desktop: fan the step cards into 3 columns so they don't balloon in the wider studio. */
@media (min-width:960px){.mm-grid{grid-template-columns:repeat(3,minmax(0,1fr));}}
.mm-card-top{display:flex;align-items:center;gap:11px;}
.mm-card-ico{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;box-shadow:0 6px 14px -6px rgba(0,0,0,.35);}
.mm-card-ico svg{stroke:#fff;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-card-ico.c1{background:linear-gradient(135deg,#C2487E,#8E2F5C);}
.mm-card-ico.c2{background:linear-gradient(135deg,#1EA85C,#0C7A46);}
.mm-card-ico.c3{background:linear-gradient(135deg,#E8A43C,#CE7C18);}
.mm-card-ico.c4{background:linear-gradient(135deg,#3E6FB0,#274C86);}
.mm-card-ico.c5{background:linear-gradient(135deg,#7E57C2,#53389E);}
.mm-card-face{width:40px;height:40px;border-radius:12px;flex:none;background:#EAF6EF center/cover no-repeat;box-shadow:0 6px 14px -6px rgba(0,0,0,.35),0 0 0 2px #fff;}
.mm-card-ttl{display:block;min-width:0;}
.mm-card-kick{display:block;font-size:10.5px;font-weight:800;color:var(--ink3,#5F6B63);text-transform:uppercase;letter-spacing:.06em;}
.mm-card-ttl b{display:block;font-size:15.5px;font-weight:800;letter-spacing:-.01em;color:var(--ink,#14201A);line-height:1.15;}
.mm-card-edit{position:absolute;top:13px;right:13px;width:26px;height:26px;border-radius:50%;background:var(--mint,#EAF6EF);color:var(--green,#0C7A46);display:grid;place-items:center;border:1px solid #D4EBDD;}
.mm-card-edit svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-val{display:block;margin:13px 0 0;font-size:13px;color:var(--ink2,#4A554E);line-height:1.4;}
/* Desktop: the step cards get real presence (they looked thin + sparse stretched across the wide view). */
@media(min-width:960px){
  .mm-card{padding:22px 26px;border-radius:20px;}
  .mm-card-top{gap:14px;}
  .mm-card-ico,.mm-card-face{width:50px;height:50px;border-radius:14px;}
  .mm-card-ico svg{width:24px;height:24px;}
  .mm-card-kick{font-size:11.5px;}
  .mm-card-ttl b{font-size:19px;}
  .mm-val{font-size:14.5px;margin-top:15px;}
  .mm-step{width:28px;height:28px;font-size:13.5px;top:16px;right:16px;}
}
.mm-val .mm-free{color:var(--green,#0C7A46);font-weight:800;}
.mm-card-cast{display:flex;margin-top:10px;padding-left:5px;}
.mm-card-castface{width:26px;height:26px;border-radius:50%;background:#20302A;background-size:cover;background-position:center;border:2px solid #fff;margin-left:-7px;box-shadow:0 1px 3px rgba(0,0,0,.14);}
.mm-card-castface.lead{margin-left:0;border-color:var(--green,#0C7A46);}
/* THE CAST CARD ONCE A SCRIPT EXISTS (2026-11-25, one place to cast): the script's characters — a face each,
   or a lettered disc with a dashed edge for one not cast yet (an empty frame waiting for a picture, in the
   Cast step's own violet) — their names, and how many of them have a face. */
.mm-cast-names{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font-weight:700;color:var(--ink,#14201A);}
.mm-cast-line{display:flex;align-items:center;justify-content:space-between;gap:6px 8px;flex-wrap:wrap;margin-top:9px;}
.mm-cast-line .mm-card-cast{margin-top:0;padding-left:0;}
.mm-card-castface.is-open,.mm-card-castface.is-more{display:grid;place-items:center;box-sizing:border-box;font-family:Poppins,sans-serif;font-size:11px;font-weight:800;line-height:1;}
.mm-card-castface.is-open{background:#F3EFFB;border:1.5px dashed #A792D6;color:#6C4FB0;box-shadow:none;}
.mm-card-castface.is-open:first-child{margin-left:0;}
.mm-card-castface.is-more{background:#EFF1EE;color:var(--ink2,#4A554E);font-size:10px;}
.mm-cast-count{flex:none;display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:800;line-height:1;color:var(--ink2,#4A554E);background:var(--cream,#FBF6E6);border:1px solid var(--line,#E4DFCF);border-radius:999px;padding:5px 9px;white-space:nowrap;transition:background .2s,color .2s,border-color .2s;}
.mm-cast-count.done{color:#fff;background:var(--green,#0C7A46);border-color:var(--green,#0C7A46);}
.mm-cast-count svg{stroke:currentColor;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round;}
@media(min-width:960px){.mm-cast-line{margin-top:11px;}.mm-cast-line .mm-card-castface{width:32px;height:32px;font-size:12.5px;}.mm-cast-count{font-size:12px;padding:6px 11px;}}
/* THE CARD ASKS ONCE: a script that has just arrived gives the card a green edge and ONE soft pulse, its discs
   walk on one after another, and a line under them asks to be opened — all of it gone the first time the
   step is. (The pulse waits until the card is on screen — the page adds .is-new only then.) */
.mm-cast-nudge{display:block;margin-top:8px;font-size:11.5px;font-weight:700;line-height:1.3;color:var(--green,#0C7A46);}
.mm-card.is-new{border-color:var(--green2,#1EA85C);animation:mmCastNew 1.7s ease-out .15s 1;}
.mm-card.is-new .mm-card-castface{animation:mmCastOn .46s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 110ms + .2s);}
@keyframes mmCastNew{0%{box-shadow:0 0 0 0 rgba(31,164,99,.5);}65%{box-shadow:0 0 0 13px rgba(31,164,99,0);}100%{box-shadow:0 0 0 0 rgba(31,164,99,0);}}
@keyframes mmCastOn{from{opacity:0;transform:translateY(7px) scale(.7);}to{opacity:1;transform:none;}}
@media(prefers-reduced-motion:reduce){.mm-card.is-new,.mm-card.is-new .mm-card-castface{animation:none;}}
@media(min-width:960px){.mm-cast-nudge{font-size:12.5px;}}
/* (A button centres what it holds: beside a Cast card made taller by a script's characters, the next card's
   title floated in the middle of its height. The story builder's cards start from the top, so the titles
   of a row stand on one line.) */
.mm-story .mm-grid > .mm-card{display:flex;flex-direction:column;justify-content:flex-start;}
/* (…and a story card is its title: the kickers over them — "THE KIND / Genre" … "THE LENS / Engine" — said each title twice,
   below the page's 11px floor. UI audit 2026-12-02, the owner's "Fix all". The music video's cards keep theirs.) */
.mm-story .mm-grid > .mm-card .mm-card-kick{display:none;}
/* (…and on a phone a card's kicker keeps clear of its step number, which sits over the card's top corner: at 390px
   the Captions card's "THE WORDS" ran into its "4" — seen 2026-11-25 — and Spanish, French and German kickers ran
   up to 18px under theirs. The number is a little smaller and nearer the corner, the kicker a half-point smaller,
   so every English one stands on one line clear of it; a longer one FLOWS ROUND it (a float the number's width),
   dropping a word to the next line. Not padding: that made every card wider, and German ran off the phone. The
   number sits by the right edge — in a right-to-left page the icon's side, not the kicker's.) */
@media(max-width:560px){
  .mm-story .mm-grid > .mm-card .mm-step{top:10px;right:10px;width:22px;height:22px;font-size:11.5px;}
  .mm-story .mm-grid > .mm-card .mm-card-ttl{flex:1 1 auto;}
  .mm-story .mm-grid > .mm-card .mm-card-ttl::before{content:"";float:right;width:18px;height:16px;}
  [dir=rtl] .mm-story .mm-grid > .mm-card .mm-card-ttl::before{content:none;}
}
/* (…and the picked face of its Cast panel keeps a whole glow: the strip scrolls sideways, so it clips, and
   the wide green halo was cut off square at the strip's edge. A little room inside the strip, taken back
   outside it, and a halo that fits in that room.) */
.mm-story .mm-artistpick{padding:8px 8px 14px;margin:-6px -6px -4px;}
/* (…and that room is kept when the strip snaps: its tiles snap to the strip's start, and with no scroll padding
   the strip opened scrolled 8px in, the first tile flush with its edge — "We cast it" and "We invent it", both
   ticked by default, had the left of their ring cut off. Measured at 390, review 2026-11-25: scrollLeft 8.) */
.mm-story .mm-artistpick{scroll-padding-inline:8px;}
.mm-story .mm-artistpick .fs-rface.on:not(.is-arm){box-shadow:0 0 0 2.5px var(--green,#0C7A46),0 0 9px -1px rgba(18,168,94,.55),0 5px 9px -5px rgba(12,122,70,.5);}
/* THE MONSTER (2026-11-25 — "Monster should be castable also"): a Horror film's thing, cast in its own row of the
   Cast step under the stars, named on the step's card after them, and — once the script has one — shown in the
   panel with its picture. The one place in the builder allowed a little menace: a faint red breath on the picked
   monster's ring, once; its portrait develops out of the dark, slowly, once. Nothing else of it moves. */
.mm-cast-thing{display:flex;align-items:center;gap:7px;margin-top:7px;min-width:0;font-size:12px;font-weight:700;line-height:1.3;color:#8A2A20;}
.mm-cast-thingname{min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}
.mm-cast-thingface{flex:none;width:24px;height:24px;border-radius:50%;background:#1A1110 center top/cover no-repeat;border:2px solid #fff;box-shadow:0 0 0 1.5px #A3271D,0 0 8px -1px rgba(163,39,29,.55);}
@media(min-width:960px){.mm-cast-thing{font-size:13px;margin-top:9px;}.mm-cast-thingface{width:30px;height:30px;}}
.mm-outfit{margin:14px 0 4px;padding-top:12px;border-top:1px dashed var(--line,#E4DFCF);}
.mm-outfit-h{display:flex;align-items:center;gap:7px;margin-bottom:8px;font-family:Poppins,sans-serif;font-size:13px;color:var(--ink,#14201A);}
.mm-outfit-h svg{flex:none;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-outfit-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;}
/* (in the Music room the page's own button reset had taken the cards' edges off) */
.fh .hv-mv-dress .mm-outfit-seg{max-width:440px;}
.fh .hv-mv-dress .mm-outfit-seg button{border:2px solid var(--line,#E4DFCF);border-radius:14px;background:var(--card,#fff);}
.fh .hv-mv-dress .mm-outfit-seg button.on{border-color:var(--green,#0C7A46);background:color-mix(in srgb,var(--green,#0C7A46) 10%,var(--card,#fff));}
.mm-outfit-seg button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:8px 10px;border:2px solid var(--line,#E4DFCF);border-radius:14px;background:var(--card,#fff);color:var(--ink,#14201A);font-family:Poppins,sans-serif;font-size:13px;cursor:pointer;transition:border-color .14s,background .14s,transform .14s;}
.mm-outfit-seg button svg{flex:none;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;opacity:.75;}
.mm-outfit-seg button.on{border-color:var(--green,#0C7A46);background:color-mix(in srgb,var(--green,#0C7A46) 10%,var(--card,#fff));}
.mm-outfit-seg button.on svg{opacity:1;color:var(--green,#0C7A46);}
.mm-outfit-seg button:active{transform:scale(.98);}
.mm-outfit small{display:block;margin-top:8px;font-size:11.5px;line-height:1.4;color:var(--ink2,#4A554E);}
.mm-outfit small a{color:var(--green,#0C7A46);font-weight:700;text-decoration:underline;text-underline-offset:2px;white-space:nowrap;}
@media (prefers-reduced-motion:reduce){.mm-outfit-seg button{transition:none;}}
.mm-monster-h{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 9px;margin:14px 0 9px;padding-top:12px;border-top:1px dashed var(--line,#E4DFCF);}
.mm-monster-h b{font-family:Poppins,sans-serif;font-size:13px;font-weight:800;color:#7E2219;}
.mm-monster-h small{font-size:11.5px;line-height:1.35;color:var(--ink2,#4A554E);}
.mm-monsterpick .mm-autoface-img{background:radial-gradient(circle at 50% 38%,#3A2220,#120B0A 72%)!important;}
.mm-monsterpick .mm-autoface-img svg{stroke:#E9A79C;}
.mm-story .mm-monsterpick .fs-rface.on:not(.is-arm){border-color:#A3271D;box-shadow:0 0 0 2.5px #A3271D,0 0 9px -1px rgba(190,40,30,.5),0 5px 9px -5px rgba(110,20,14,.5);}
.mm-story .mm-monsterpick .fs-rface.on:not(.is-arm):not(.mm-autoface){animation:mmThingBreath 3.2s ease-in-out .15s 1;}
.mm-monsterpick .fs-rface.on .fs-rface-chk{background:#A3271D;}
@keyframes mmThingBreath{0%,100%{box-shadow:0 0 0 2.5px #A3271D,0 0 9px -1px rgba(190,40,30,.5),0 5px 9px -5px rgba(110,20,14,.5);}45%{box-shadow:0 0 0 2.5px #A3271D,0 0 20px 3px rgba(200,40,28,.42),0 5px 9px -5px rgba(110,20,14,.5);}}
/* …once the script has it: the film's thing in the panel, its picture at a size a face can be seen in */
.mm-thing{display:grid;grid-template-columns:98px minmax(0,1fr);gap:6px 14px;align-items:start;margin:12px 0 0;padding:12px;border:1.5px solid #E5CFC9;border-radius:15px;background:linear-gradient(180deg,#FCF6F3,#F7EEEA);}
.mm-thing-face{position:relative;display:grid;place-items:center;width:98px;aspect-ratio:3/4;border-radius:11px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#2E1C1A,#0B0706 75%);box-shadow:0 0 0 1.5px rgba(163,39,29,.55),0 10px 22px -12px rgba(40,10,6,.7);}
.mm-thing.has-face .mm-thing-face{box-shadow:0 0 0 2px #A3271D,0 0 14px -2px rgba(190,40,30,.45),0 10px 22px -12px rgba(40,10,6,.7);}
.mm-thing-img{display:block;width:100%;height:100%;object-fit:cover;object-position:center top;animation:mmDevelop 2.8s cubic-bezier(.35,.1,.25,1) both;}
@keyframes mmDevelop{0%{opacity:0;filter:brightness(0) contrast(1.6) blur(5px);}30%{opacity:1;filter:brightness(.18) contrast(1.5) blur(3px);}100%{opacity:1;filter:none;}}
@keyframes mmDevelopFade{from{opacity:0;}to{opacity:1;}}
.mm-thing-dark{display:grid;place-items:center;}
.mm-thing-dark svg{stroke:#C98276;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round;opacity:.8;}
.mm-thing-face .fs-shot-spin{background:rgba(10,6,5,.55);}
.mm-thing-main{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0;}
.mm-thing-kick{font-size:10px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#A3271D;}
[dir=rtl] .mm-thing-kick{letter-spacing:0;}
.mm-thing-name{font-family:Poppins,sans-serif;font-size:15px;font-weight:800;line-height:1.25;color:var(--ink,#14201A);overflow-wrap:anywhere;}
.mm-thing-look{font-size:12px;line-height:1.4;color:var(--ink2,#4A554E);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
.mm-thing-see{display:inline-flex;align-items:center;gap:7px;min-height:44px;margin-top:7px;padding:0 17px;border:0;border-radius:999px;background:#1C1210;color:#F7E9E4;font-family:Poppins,sans-serif;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 6px 16px -9px rgba(40,10,6,.9);transition:background .15s;}
.mm-thing-see svg{stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-thing-see:hover:not(:disabled){background:#2C1A17;}
.mm-thing-see:disabled{opacity:.62;cursor:default;}
.mm-thing.has-face .mm-thing-see{background:transparent;color:#7E2219;box-shadow:inset 0 0 0 1.5px #D9B7AF;}
.mm-thing-err{margin-top:6px;font-size:12px;font-weight:600;line-height:1.35;color:#8A2A20;}
@media(max-width:560px){.mm-thing{padding:10px;gap:6px 12px;}.mm-thing-see{width:100%;justify-content:center;}}
@media(min-width:960px){.mm-thing{grid-template-columns:120px minmax(0,1fr);}.mm-thing-face{width:120px;}}
@media(prefers-reduced-motion:reduce){.mm-thing-img{animation:mmDevelopFade .5s ease-out both;}.mm-story .mm-monsterpick .fs-rface.on:not(.is-arm):not(.mm-autoface){animation:none;}}
.mm-muted{color:var(--ink3,#9AA39B);}
.mm-vchips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0;}
.mm-chip{font-size:11.5px;font-weight:800;color:var(--green-d,#0A5E37);background:var(--mint,#EAF6EF);border:1px solid #D4EBDD;border-radius:999px;padding:4px 10px;}
.mm-opts{margin:13px 0 0;background:var(--panel,#FDFBF4);border:1.5px solid var(--green,#0C7A46);border-radius:18px;padding:16px 18px;box-shadow:0 0 0 1px rgba(12,122,70,.12),0 16px 36px -24px rgba(12,122,70,.4);}
.mm-opts-h{font-size:13.5px;font-weight:800;color:var(--ink,#14201A);margin-bottom:4px;}
.mm-opts-sub{font-size:12px;color:var(--ink2,#4A554E);margin-bottom:12px;line-height:1.4;}
.mm-props{display:flex;flex-wrap:wrap;gap:9px;}
.mm-prop{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:999px;padding:8px 14px;font-size:13px;font-weight:800;color:var(--ink,#14201A);cursor:pointer;font-family:Poppins,sans-serif;transition:background .14s,border-color .14s,color .14s;}
.mm-prop:hover{border-color:var(--green,#0C7A46);}
.mm-prop.on{background:var(--green,#0C7A46);border-color:var(--green,#0C7A46);color:#fff;}
/* HORIZONTAL scroll strip — the same premium avatar picker used elsewhere (swipe through faces). */
.mm-artistpick{display:flex;gap:9px;overflow-x:auto;overflow-y:hidden;padding:2px 2px 10px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.mm-artistpick::-webkit-scrollbar{height:6px;}
.mm-artistpick::-webkit-scrollbar-thumb{background:#D4E3DA;border-radius:3px;}
.mm-artistpick::-webkit-scrollbar-track{background:transparent;}
.mm-artistpick .fs-rface{flex:0 0 78px;scroll-snap-align:start;}
/* Desktop: the avatar + cast portrait cards get MUCH bigger so the row reads premium, not a
   cramped strip of tiny faces (owner: "the little stuff makes it look rough"). */
@media(min-width:960px){
  .mm-artistpick{gap:14px;padding-bottom:12px;}
  .mm-artistpick .fs-rface{flex-basis:128px;border-radius:16px;padding:7px 7px 9px;}
  .mm-artistpick .fs-rface-img{border-radius:12px;}
  .mm-artistpick .fs-rface-name{font-size:13px;}
  .mm-wd2-saved{gap:14px;}
  .mm-wd2-look,.mm-wd2-lookname{width:110px;max-width:110px;}
  .mm-wd2-lookimg{width:110px;height:110px;border-radius:18px;}
}
/* The cast LIBRARY — extra named members beyond the lead artist (Stage 2). */
.mm-castlib{margin-top:14px;padding-top:13px;border-top:1px solid var(--line,#E4DFCF);}
.mm-castlib-h{font-size:13px;font-weight:800;color:var(--ink,#14201A);display:flex;align-items:center;gap:7px;margin-bottom:3px;}
.mm-castlib-badge{font-size:10px;font-weight:700;color:var(--ink3,#9AA39B);background:var(--panel,#F3F1EA);border:1px solid var(--line,#E4DFCF);border-radius:999px;padding:1px 8px;}
.mm-castlib-list{display:flex;flex-direction:column;gap:7px;margin:9px 0 4px;}
.mm-castmem{display:flex;align-items:center;gap:9px;background:#fff;border:1px solid var(--line,#E4DFCF);border-radius:11px;padding:6px 8px;}
.mm-castmem-face{width:34px;height:34px;border-radius:50%;background-size:cover;background-position:center;flex:none;}
.mm-castmem-name{flex:1;min-width:0;border:1px solid transparent;border-radius:8px;background:transparent;font-family:Poppins,sans-serif;font-size:13px;font-weight:600;color:var(--ink,#14201A);padding:5px 8px;}
.mm-castmem-name:focus{outline:0;background:#FCFBF7;border-color:var(--green2,#1EA85C);box-shadow:0 0 0 2px rgba(12,122,70,.1);}
.mm-castmem-del{flex:none;width:28px;height:28px;border-radius:8px;border:1px solid var(--line,#E4DFCF);background:#fff;color:var(--ink3,#9AA39B);font-size:12px;cursor:pointer;display:grid;place-items:center;transition:background .14s,color .14s;}
.mm-castmem-del:hover{background:#FBEEEC;color:#B4463A;border-color:#F2D6D1;}
/* A FEATURED VERSE — the co-star sings part of the song in their own voice. */
.mm-twovoice{display:flex;align-items:center;gap:12px;width:100%;margin:10px 0 2px;padding:11px 14px;min-height:56px;border:1px solid var(--line,#E4DFCF);border-radius:14px;background:#fff;color:var(--ink,#14201A);text-align:left;cursor:pointer;font:inherit;transition:border-color .14s,background .14s;}
.mm-twovoice:hover:not(:disabled){border-color:var(--green2,#1EA85C);}
.mm-twovoice.on{border-color:var(--green,#0C7A46);background:#F2FAF5;}
.mm-twovoice:disabled{opacity:.6;cursor:default;}
.mm-twovoice:focus-visible{outline:2px solid var(--green2,#1EA85C);outline-offset:2px;}
.mm-switch{flex:none;position:relative;width:44px;height:26px;border-radius:999px;background:#C8CEC9;transition:background .16s;}
.mm-switch::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(20,32,26,.3);transition:transform .16s;}
.mm-twovoice.on .mm-switch{background:var(--green,#0C7A46);}
.mm-twovoice.on .mm-switch::after{transform:translateX(18px);}
.mm-twovoice-txt{display:grid;gap:2px;min-width:0;}
.mm-twovoice-txt b{font-family:Poppins,sans-serif;font-size:13.5px;font-weight:700;}
.mm-twovoice-txt span{font-size:12.5px;line-height:1.35;color:var(--ink2,#55605A);}
@media (prefers-reduced-motion:reduce){.mm-switch,.mm-switch::after,.mm-twovoice{transition:none;}}
.mm-castmem-feat{flex:none;display:inline-flex;align-items:center;gap:5px;min-height:28px;padding:0 10px;border-radius:999px;border:1px solid var(--line,#E4DFCF);background:#fff;color:var(--ink2,#55605A);font-family:Poppins,sans-serif;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .14s,color .14s,border-color .14s,box-shadow .14s;}
.mm-castmem-feat svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-castmem-feat:hover:not(:disabled){border-color:var(--green2,#1EA85C);color:var(--green-d,#0A5E37);background:#F2FAF5;}
.mm-castmem-feat.on{background:var(--green,#0C7A46);border-color:var(--green,#0C7A46);color:#fff;box-shadow:0 4px 12px -6px rgba(12,122,70,.7);}
.mm-castmem-feat:disabled{opacity:.5;cursor:default;}
.mm-castmem-feat:focus-visible{outline:2px solid var(--green2,#1EA85C);outline-offset:2px;}
.mm-castpick{margin-top:4px;}
/* Wardrobe — folded INTO the avatar picker (no doomscroll): an outfit slider opens under the selected
   avatar; presets + your SAVED generated outfits (each a thumbnail); picking GENERATES + saves it. */
.mm-castmem-wrap{display:flex;flex-direction:column;gap:0;}
.mm-gender{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:11px;}
.mm-gender-lbl{font-size:12px;font-weight:800;color:var(--ink,#14201A);}
.mm-gender-seg{display:inline-flex;gap:5px;background:#F3EFE2;border:1px solid var(--line,#E4DFCF);border-radius:11px;padding:4px;}
.mm-gender-opt{border:0;background:transparent;border-radius:8px;padding:6px 16px;font-size:12.5px;font-weight:700;color:var(--ink2,#55605A);cursor:pointer;font-family:Poppins,sans-serif;transition:background .14s,color .14s;}
.mm-gender-opt.on{background:var(--green,#0C7A46);color:#fff;}
.mm-gender-hint{font-size:11px;font-weight:600;color:var(--ink3,#9AA39B);}
.mm-artist-wd{margin-top:11px;padding-top:11px;border-top:1px dashed var(--line,#E4DFCF);}
.mm-castmem-faceb{position:relative;border:0;cursor:pointer;padding:0;transition:box-shadow .14s;}
.mm-castmem-faceb.on{box-shadow:0 0 0 2px #7A4FC2;}
.mm-castmem-wd{position:absolute;right:-2px;bottom:-2px;width:15px;height:15px;border-radius:50%;background:#7A4FC2;color:#fff;display:grid;place-items:center;border:1.5px solid #fff;}
.mm-castmem-wd svg{stroke:#fff;stroke-width:2.2;fill:none;}
.mm-wd2{display:flex;flex-direction:column;gap:7px;}
.mm-castmem-wrap .mm-wd2{margin:7px 0 3px 4px;}
.mm-wd2-h{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:800;color:var(--ink,#14201A);}
.mm-wd2-h svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-wd2-hint{font-size:11px;font-weight:600;color:var(--ink3,#9AA39B);line-height:1.4;margin:-3px 0 1px;}
/* the wardrobe is locked: said where the look is picked */
.mm-wd2-lock{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;font-size:11px;font-weight:700;color:var(--green,#0C7A46);background:rgba(12,122,70,.08);border-radius:999px;padding:3px 9px;line-height:1.3;}
.mm-wd2-spin{width:24px;height:24px;border:2.5px solid #E0D4F3;border-top-color:#7A4FC2;border-radius:50%;animation:mm-wd2-rot .7s linear infinite;}
@keyframes mm-wd2-rot{to{transform:rotate(360deg);}}
/* Generating tile uses the Archive's rosette-green cook spinner (sized to the 78px look tile). */
.mm-wd2-cook{background:linear-gradient(160deg,#0E8A4F,#0A5F38 55%,#084A2C)!important;border-color:#0C7A46!important;display:grid!important;place-items:center;overflow:hidden;}
.mm-wd2-cook .wb-spin{width:30px;height:30px;}
.mm-wd2-cook .wb-bufwrap::before{width:70px;height:70px;}
.mm-wd2-saved{display:flex;gap:10px;overflow-x:auto;padding:3px 1px 5px;scrollbar-width:thin;}
.mm-wd2-look{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:5px;width:78px;border:0;background:transparent;cursor:pointer;padding:0;}
.mm-wd2-look[disabled]{cursor:default;}
.mm-wd2-lookimg{position:relative;width:78px;height:78px;border-radius:14px;overflow:hidden;background:#F3EEFB;display:grid;place-items:center;border:2px solid var(--line,#E4DFCF);transition:border-color .14s,box-shadow .14s;}
.mm-wd2-look.on .mm-wd2-lookimg{border-color:#7A4FC2;box-shadow:0 0 0 2px #7A4FC2;}
.mm-wd2-lookimg img{width:100%;height:100%;object-fit:cover;}
.mm-wd2-lookchk{position:absolute;top:4px;right:4px;width:20px;height:20px;border-radius:50%;background:#7A4FC2;color:#fff;display:grid;place-items:center;box-shadow:0 1px 3px rgba(0,0,0,.22);}
.mm-wd2-lookchk svg{stroke:#fff;stroke-width:2.6;fill:none;}
.mm-wd2-lookname{font-size:11px;font-weight:700;color:var(--ink2,#55605A);text-align:center;line-height:1.2;max-width:78px;}
.mm-wd2-look.on .mm-wd2-lookname{color:#5B3A99;}
.mm-wd2-look.is-making .mm-wd2-lookname{color:#7A4FC2;}
.mm-wd2-sugs{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}
.mm-wd2-sugl{font-size:10px;font-weight:800;color:var(--ink3,#9AA39B);text-transform:uppercase;letter-spacing:.05em;margin-right:2px;}
.mm-wd2-sug{border:1.5px dashed #D9C9F0;background:#FBF8FF;color:#5B3A99;border-radius:999px;padding:6px 12px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:Poppins,sans-serif;transition:background .14s,border-color .14s;}
.mm-wd2-sug:hover:not(:disabled){background:#F3EEFB;border-color:#7A4FC2;}
.mm-wd2-sug:disabled{opacity:.5;cursor:default;}
.mm-wd2-make{display:flex;gap:7px;align-items:center;}
.mm-wardrobe-input{flex:1;border:1.5px solid var(--line,#E4DFCF);border-radius:10px;padding:10px 12px;font-size:12.5px;font-family:Poppins,sans-serif;color:var(--ink,#14201A);background:#fff;}
.mm-wardrobe-input:focus{outline:0;border-color:#7A4FC2;box-shadow:0 0 0 3px rgba(122,79,194,.12);}
.mm-wd2-gen{flex:none;display:inline-flex;align-items:center;gap:6px;border:0;border-radius:10px;background:#7A4FC2;color:#fff;font-weight:800;font-size:12px;padding:10px 14px;cursor:pointer;font-family:Poppins,sans-serif;}
.mm-wd2-gen:disabled{opacity:.5;cursor:default;}
.mm-wd2-gen svg{stroke:#fff;stroke-width:2;fill:none;}
.mm-autoface-img{display:grid;place-items:center;background:linear-gradient(135deg,#EFEAFB,#DDD3F3)!important;}
.mm-autoface-img svg{stroke:#6C4FB0;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round;}
/* Props picker — real PHOTO tiles (not emoji), plus "Create AI prop" + "Add a photo" makers. */
/* HORIZONTAL scroll strip (swipe sideways through the props), premium mobile feel. */
.mm-proppick{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;padding:2px 2px 10px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.mm-proppick::-webkit-scrollbar{height:6px;}
.mm-proppick::-webkit-scrollbar-thumb{background:#D4E3DA;border-radius:3px;}
.mm-proppick::-webkit-scrollbar-track{background:transparent;}
.mm-proppick .mm-ptile{flex:0 0 88px;scroll-snap-align:start;}
.mm-ptile{position:relative;border:1.5px solid var(--line,#E4DFCF);border-radius:13px;background:var(--card,#FDFCF7);padding:5px 5px 7px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px;font-family:Poppins,sans-serif;transition:border-color .14s,box-shadow .14s,transform .14s;}
.mm-ptile:hover{border-color:var(--green2,#1EA85C);transform:translateY(-2px);}
.mm-ptile.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 2.5px var(--green,#0C7A46),0 0 20px -2px rgba(18,168,94,.6),0 8px 22px -6px rgba(12,122,70,.5);}
.mm-ptile-img{width:100%;aspect-ratio:1/1;border-radius:10px;background:#EFF4F1 center/cover no-repeat;display:grid;place-items:center;}
.mm-ptile-name{font-size:10.5px;font-weight:800;color:var(--ink2,#4A554E);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.15;text-align:center;}
/* selection is shown by the GREEN GLOW on the tile (not a check badge) — owner's call */
.mm-ptile-chk,.fs-rface-chk{display:none !important;}
.mm-ptile-new{border-style:dashed;border-color:#C9D7CE;}
.mm-ptile-new .mm-ptile-name{color:var(--green,#0C7A46);}
.mm-ptile-newimg{background:linear-gradient(135deg,#EAF6EF,#D7ECE0)!important;}
.mm-ptile-newimg svg{stroke:var(--green,#0C7A46);stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-ptile-spin{width:18px;height:18px;border-radius:50%;border:2.5px solid #BFE0CD;border-top-color:var(--green,#0C7A46);animation:mmspin .7s linear infinite;}
@keyframes mmspin{to{transform:rotate(360deg);}}
.mm-propmaker{display:flex;gap:8px;margin:11px 0 0;flex-wrap:wrap;}
.mm-propmaker input{flex:1;min-width:180px;border:1.5px solid var(--line,#E4DFCF);border-radius:11px;padding:11px 13px;font-size:13.5px;font-family:Poppins,sans-serif;color:var(--ink,#14201A);background:#fff;}
.mm-propmaker input:focus{outline:0;border-color:var(--green,#0C7A46);box-shadow:0 0 0 3px rgba(12,122,70,.12);}
.mm-propmaker>button{flex:none;display:inline-flex;align-items:center;gap:6px;border:0;border-radius:11px;background:var(--green,#0C7A46);color:#fff;font-weight:800;font-size:13px;padding:0 16px;cursor:pointer;font-family:Poppins,sans-serif;}
.mm-propmaker>button:disabled{opacity:.5;cursor:default;}
.mm-propmaker>button svg{stroke:#fff;stroke-width:2;fill:none;}
/* Artist "Create / Upload" tiles — dashed, match the prop makers */
.mm-newface{border-style:dashed!important;border-color:#C9D7CE!important;}
.mm-newface .fs-rface-name{color:var(--green,#0C7A46);}
.mm-newface-img{display:grid!important;place-items:center;background:linear-gradient(135deg,#EAF6EF,#D7ECE0)!important;}
.mm-newface-img svg{stroke:var(--green,#0C7A46);stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round;}
/* Genre picker — HORIZONTAL scroll strip of genre cover PICTURES (not text pills). */
.mm-genrepick{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;padding:2px 2px 10px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.mm-genrepick::-webkit-scrollbar{height:6px;}
.mm-genrepick::-webkit-scrollbar-thumb{background:#D4E3DA;border-radius:3px;}
.mm-genrepick::-webkit-scrollbar-track{background:transparent;}
.mm-gtile{position:relative;flex:0 0 118px;scroll-snap-align:start;border:1.5px solid var(--line,#E4DFCF);border-radius:14px;background:var(--card,#FDFCF7);padding:0;cursor:pointer;overflow:hidden;font-family:Poppins,sans-serif;transition:border-color .14s,box-shadow .14s,transform .14s;}
.mm-gtile:hover{border-color:var(--green2,#1EA85C);transform:translateY(-2px);}
.mm-gtile.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 2.5px var(--green,#0C7A46),0 0 20px -2px rgba(18,168,94,.6),0 8px 22px -6px rgba(12,122,70,.5);}
.mm-gtile-img{display:block;width:100%;aspect-ratio:16/10;background:#EFF4F1 center/cover no-repeat;}
.mm-gtile-name{display:block;font-size:11.5px;font-weight:800;color:var(--ink,#14201A);padding:7px 9px 8px;text-align:left;line-height:1.2;white-space:normal;}
.mm-gtile .mm-ptile-chk{top:7px;right:7px;}
.mm-preview{margin:16px 0 0;}
.mm-preview-btn{display:inline-flex;align-items:center;gap:7px;border:1.5px dashed var(--green,#0C7A46);background:#fff;color:var(--green,#0C7A46);border-radius:12px;padding:10px 16px;font-family:Poppins,sans-serif;font-weight:800;font-size:13px;cursor:pointer;transition:background .14s;}
.mm-preview-btn:hover:not(:disabled){background:var(--mint,#EAF6EF);}
.mm-preview-btn:disabled{opacity:.6;cursor:default;}
.mm-preview-btn svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-storyboard{margin:16px 0 0;}
.mm-sb-wait{display:flex;align-items:center;gap:11px;font-size:13px;font-weight:700;color:var(--green-d,#0A5E37);background:rgba(12,122,70,.06);border:1px solid #CDE8D9;border-radius:12px;padding:12px 14px;margin:11px 0 0;line-height:1.35;}
.mm-sb-wait::before{content:"";width:18px;height:18px;border-radius:50%;border:2.5px solid #BFE0CD;border-top-color:var(--green,#0C7A46);animation:mmspin .7s linear infinite;flex:none;}
.is-tell .mm-card[hidden],.is-tell .mm-card .mm-step{display:none}
.is-tell-waits>:not(.mm-tellroom){display:none!important}
.mm-src{margin:0 2px 12px;border-radius:13px;background:#FFF8E3;color:#5E450D;font:600 13px/1.45 Inter,system-ui,sans-serif}.mm-src summary{display:flex;align-items:center;gap:7px;min-height:44px;padding:0 13px;cursor:pointer;font-weight:700}.mm-src ol{margin:0;padding:2px 16px 14px 34px;display:grid;gap:8px;color:#3B3322}.mm-src a{color:#0A5F38;font-weight:700}
.mm-sb-head{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:800;color:var(--green,#0C7A46);margin:14px 2px 10px;line-height:1.3;}
.mm-sb-head svg{stroke:currentColor;stroke-width:2.4;fill:none;flex:none;}
/* THE STORY'S CAST — a row of portraits over the scenes (a told story's storyboard) */
.mm-stars{margin:2px 0 14px;}
.mm-stars-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;margin:0 2px 9px;}
.mm-stars-h b{font-family:Poppins,sans-serif;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--ink,#14201A);}
.mm-stars-h span{font-size:12px;font-weight:600;color:var(--ink2,#4A554E);line-height:1.35;}
.mm-stars-row{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.mm-star{position:relative;flex:0 0 108px;width:108px;min-width:0;display:flex;flex-direction:column;gap:5px;scroll-snap-align:start;}
.mm-star-pic{position:relative;display:block;width:108px;height:144px;padding:0;border:0;border-radius:14px;overflow:hidden;background:#EDE9DF;cursor:zoom-in;font:inherit;color:inherit;box-shadow:0 0 0 1px var(--line,#E4DFCF),0 8px 18px -10px rgba(20,32,26,.35);transition:transform .16s cubic-bezier(.2,.7,.2,1),box-shadow .16s;}
.mm-star-pic img{display:block;width:100%;height:100%;object-fit:cover;object-position:center top;}
.mm-star-nm{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font-family:Poppins,sans-serif;font-size:12.5px;font-weight:800;line-height:1.2;color:var(--ink,#14201A);}
.mm-star-lk{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:11px;font-weight:600;line-height:1.3;color:var(--ink2,#4A554E);}
.mm-star-pic:focus-visible{outline:3px solid var(--green,#0C7A46);outline-offset:2px;}
.mm-star .mm-sb-reroll{top:5px;right:5px;}
/* THE WALK-ON: the cast come on one by one, then the places — the way a film's titles bring on its stars.
   (A character drawn again is a new card, so they walk on again.) */
.mm-stars-row .mm-star{animation:mmStarOn .52s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 120ms);}
@keyframes mmStarOn{from{opacity:0;transform:translateY(16px) scale(.94) rotate(-1.6deg)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.mm-stars-row .mm-star{animation:none;}}
.mm-star.is-place{flex-basis:144px;width:144px;}
.mm-star.is-place .mm-star-pic{width:144px;}
.mm-star.is-place .mm-star-pic img{object-position:center;}
.mm-star-tag{position:absolute;left:6px;bottom:6px;display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:999px;background:rgba(20,32,26,.78);color:#fff;font-family:Poppins,sans-serif;font-size:10px;font-weight:800;letter-spacing:.04em;line-height:1;}
@media(hover:hover){.mm-star-pic:hover{transform:translateY(-3px);box-shadow:0 0 0 1px var(--line,#E4DFCF),0 14px 24px -12px rgba(20,32,26,.45);}}
@media(prefers-reduced-motion:reduce){.mm-star-pic{transition:none;}.mm-star-pic:hover{transform:none;}}
/* Horizontal, swipeable FILMSTRIP — each scene's still + what-happens + words, like a video editor.
   Compact vertically so it never turns the page into a doom-scroll. */
.mm-sb-strip{display:flex;gap:12px;overflow-x:auto;padding:2px 2px 12px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.mm-sb-shot{flex:0 0 auto;width:150px;scroll-snap-align:start;display:flex;flex-direction:column;gap:7px;}
.mm-sb-frame{position:relative;border-radius:13px;overflow:hidden;background:#20302A;aspect-ratio:9/16;box-shadow:0 2px 8px rgba(20,32,26,.16);}
.mm-sb-frame img{width:100%;height:100%;object-fit:cover;display:block;}
/* a SOFT, shimmering placeholder (not a dark "broken"-looking box) while the still is being drawn */
.mm-sb-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#6E8B7C;text-align:center;padding:10px;background:linear-gradient(140deg,#EEF6F1,#DCECE3);overflow:hidden;}
.mm-sb-empty::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 25%,rgba(255,255,255,.65) 50%,transparent 75%);background-size:220% 100%;animation:mmshimmer 1.5s linear infinite;}
@keyframes mmshimmer{to{background-position:-220% 0;}}
.mm-sb-empty svg{stroke:#7FA994;stroke-width:1.8;fill:none;position:relative;}
.mm-sb-empty small{font-size:10px;font-weight:800;color:#5E8070;line-height:1.25;max-width:118px;position:relative;letter-spacing:.01em;}
.mm-sb-num{position:absolute;left:7px;top:7px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:rgba(10,20,15,.66);color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center;}
.mm-sb-desc{display:flex;flex-direction:column;gap:7px;padding:2px 1px 0;}
/* Click-to-edit: the description + words are textareas that read as plain text until you tap them. */
.mm-sb-what,.mm-sb-words{width:100%;display:block;box-sizing:border-box;border:1px solid transparent;border-radius:8px;background:transparent;resize:none;font-family:Poppins,sans-serif;padding:4px 6px;margin:0;cursor:text;transition:background .12s,border-color .12s,box-shadow .12s;}
.mm-sb-what:hover,.mm-sb-words:hover{background:rgba(12,122,70,.06);}
.mm-sb-what:focus,.mm-sb-words:focus{outline:0;background:#fff;border-color:var(--green2,#1EA85C);box-shadow:0 0 0 2px rgba(12,122,70,.1);}
.mm-sb-what::placeholder,.mm-sb-words::placeholder{color:var(--ink3,#9AA39B);font-style:normal;}
.mm-sb-what{font-size:11.5px;line-height:1.4;color:var(--ink2,#4A554E);font-weight:500;}
.mm-sb-words{font-size:11.5px;line-height:1.38;color:var(--green-d,#0A5E37);font-style:italic;font-weight:600;border-left:2.5px solid #BFE0CD!important;border-radius:0 8px 8px 0;background:rgba(12,122,70,.045);}
.mm-sb-words:hover{background:rgba(12,122,70,.09);}
.mm-sb-prop{align-self:flex-start;font-size:10px;font-weight:800;color:var(--green-d,#0A5E37);background:var(--mint,#EAF6EF);border:1px solid #D4EBDD;border-radius:999px;padding:2px 8px;}
.mm-sb-reroll{position:absolute;top:6px;right:6px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(10,20,15,.62);color:#fff;display:grid;place-items:center;cursor:pointer;opacity:.92;transition:background .14s;z-index:3;}
.mm-sb-reroll:hover:not(:disabled){background:var(--green,#0C7A46);}
.mm-sb-reroll:disabled{opacity:.4;cursor:default;}
.mm-sb-reroll svg{stroke:#fff;stroke-width:2;fill:none;}
/* ── Scene PRE-EDITOR: a 2-up GRID of REVIEWABLE cards (big still + editable text); the loading
     state reuses the Archive's rosette-green cook tile (.wb-cookimg/.wb-bufwrap/.wb-spin). ── */
.mm-sb-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:2px 0 4px;grid-auto-flow:row dense;}
@media(min-width:640px){.mm-sb-list{grid-template-columns:repeat(3,minmax(0,1fr));}}
@media(min-width:1120px){.mm-sb-list{grid-template-columns:repeat(4,minmax(0,1fr));}}
@media(min-width:1680px){.mm-sb-list{grid-template-columns:repeat(5,minmax(0,1fr));}}
.mm-sc{display:flex;flex-direction:column;border:1.5px solid var(--line,#E4DFCF);border-radius:14px;background:#fff;overflow:hidden;box-shadow:0 1px 3px rgba(20,32,26,.06);}
.mm-sc.is-perform{border-color:#A6DCC0;}
.mm-sc.is-broll{border-color:#CBC6F2;}
.mm-sc-frame{position:relative;width:100%;aspect-ratio:4/5;background:#20302A;}
.mm-sc-frame img{width:100%;height:100%;object-fit:cover;display:block;}
.mm-sc-load{position:absolute;inset:0;}
.mm-sc .wb-cookimg{position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto;}
.mm-sc .wb-spin{width:52px;height:52px;}
.mm-sb-busy-rose{background:linear-gradient(160deg,#0E8A4F,#0A5F38 55%,#084A2C)!important;display:grid;place-items:center;}
.mm-sc-zoomable{cursor:zoom-in;}
.mm-lightbox{position:fixed;inset:0;z-index:10650;background:rgba(8,16,12,.9);display:flex;align-items:center;justify-content:center;padding:24px;cursor:zoom-out;animation:mmlbin .18s ease;}
@keyframes mmlbin{from{opacity:0}to{opacity:1}}
.mm-lightbox img{max-width:100%;max-height:100%;border-radius:12px;box-shadow:0 20px 60px -10px rgba(0,0,0,.7);}
.mm-lightbox-x{position:fixed;top:18px;right:18px;width:40px;height:40px;border-radius:50%;border:none;background:rgba(255,255,255,.16);color:#fff;font-size:17px;cursor:pointer;display:grid;place-items:center;}
.mm-lightbox-x:hover{background:rgba(255,255,255,.3);}
/* (ACTED_ANCHOR_FACES, round 9) THE CAST'S OWN PHOTOS under a scene's big picture, named: the faces to hold it to, in one
   look. The picture gives up the room they need; each photo is cut to the head (a portrait's top), as large as the screen
   allows. A tap on them leaves the big view open. */
.mm-lightbox:has(> .fs-zoomcast){flex-direction:column;gap:14px;}
.mm-lightbox:has(> .fs-zoomcast) > img{max-height:calc(100% - 168px);}
.fs-zoomcast{display:flex;justify-content:center;gap:14px;max-width:100%;cursor:default;}
.fs-zoomcast figure{margin:0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:7px;}
.fs-zoomcast span{display:block;width:120px;height:120px;border-radius:14px;overflow:hidden;background:#23352B;box-shadow:0 0 0 2px rgba(255,253,247,.85),0 12px 28px -8px rgba(0,0,0,.7);}
.mm-lightbox .fs-zoomcast img{display:block;width:100%;height:100%;max-width:none;max-height:none;border-radius:0;box-shadow:none;object-fit:cover;object-position:50% 0;transform:scale(1.25);transform-origin:50% 15%;}
.fs-zoomcast figcaption{max-width:120px;color:#FFFDF7;font:800 12px/1.2 Poppins,sans-serif;letter-spacing:.06em;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
@media(max-width:480px){.fs-zoomcast span{width:104px;height:104px;}.fs-zoomcast figcaption{max-width:104px;}.mm-lightbox:has(> .fs-zoomcast) > img{max-height:calc(100% - 150px);}}
@media(min-width:900px){.fs-zoomcast span{width:150px;height:150px;}.fs-zoomcast figcaption{max-width:150px;}.mm-lightbox:has(> .fs-zoomcast) > img{max-height:calc(100% - 198px);}}
/* (the big view of a story character's portrait: keep them in your cast) */
.mm-lightbox-keep{position:fixed;left:50%;bottom:max(22px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:inline-flex;align-items:center;gap:8px;min-height:48px;max-width:calc(100vw - 32px);padding:0 22px;border-radius:999px;border:0;background:var(--green,#0C7A46);color:#fff;font-family:Poppins,sans-serif;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;box-shadow:0 12px 30px rgba(0,0,0,.5);}
.mm-lightbox-keep:hover{background:var(--green2,#12A85E);}
.mm-lightbox-keep svg{stroke:currentColor;fill:none;flex:none;}
.mm-sc .wb-bufwrap::before{width:118px;height:118px;}
.mm-sc-x{position:absolute;top:6px;right:6px;z-index:3;width:25px;height:25px;border-radius:50%;border:none;background:rgba(10,20,15,.6);color:#fff;font-size:13px;line-height:1;cursor:pointer;display:grid;place-items:center;transition:background .14s;}
.mm-sc-x:hover:not(:disabled){background:#B4463A;}
.mm-sc-x:disabled{display:none;}
.mm-sc .mm-sb-reroll{top:auto;bottom:6px;right:6px;width:28px;height:28px;}
.mm-sc-bd{display:flex;flex-direction:column;gap:5px;padding:8px 9px 9px;}
.mm-sc-num{font-size:12px;font-weight:800;color:var(--ink,#14201A);}
.mm-sc-type{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,#E4DFCF);background:#F7FAF8;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700;color:var(--ink2,#4A554E);cursor:pointer;transition:background .14s,border-color .14s;}
.mm-sc-type:hover{background:#EEF6F1;border-color:#BFE0CD;}
.mm-sc-type svg{stroke:currentColor;stroke-width:2;fill:none;opacity:.5;}
.mm-sc-dot{width:8px;height:8px;border-radius:50%;flex:none;}
.is-perform .mm-sc-dot{background:#1EA85C;}
.is-broll .mm-sc-dot{background:#7F77DD;}
.mm-sc-what,.mm-sc-words{width:100%;display:block;box-sizing:border-box;border:1px solid transparent;border-radius:7px;background:transparent;resize:none;overflow:hidden;field-sizing:content;min-height:1.5em;font-family:Poppins,sans-serif;padding:3px 5px;margin:0;cursor:text;transition:background .12s,border-color .12s,box-shadow .12s;}
.mm-sc-what:hover,.mm-sc-words:hover{background:rgba(12,122,70,.05);}
.mm-sc-what:focus,.mm-sc-words:focus{outline:0;background:#fff;border-color:var(--green2,#1EA85C);box-shadow:0 0 0 2px rgba(12,122,70,.1);}
.mm-sc-what::placeholder,.mm-sc-words::placeholder{color:var(--ink3,#9AA39B);}
.mm-sc-what{font-size:12.5px;line-height:1.4;color:var(--ink,#14201A);font-weight:500;}
.mm-sc-lyr{display:flex;align-items:flex-start;gap:2px;}
.mm-sc-over .mm-sc-words,.mm-sc-over .mm-sc-lyr-ico{color:var(--ink-2,#5b6a62);font-weight:500;}
.mm-sc-lyr-ico{flex:none;font-size:12px;line-height:1;color:#1EA85C;padding:5px 0 0;}
.mm-sc-words{font-size:12.5px;line-height:1.38;color:var(--green-d,#0A5E37);font-style:italic;font-weight:600;}
.mm-sc-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:2px;}
/* a row of cards is as tall as its tallest: the people and the two edit buttons sit at the BOTTOM of each,
   in line across the row (they floated at different heights, with a blank under the shorter card) */
.mm-sb-list.is-mv .mm-sc-bd{flex:1 1 auto;}
.mm-sb-list.is-mv .mm-sc-chips{margin-top:auto;padding-top:2px;}
/* a phone's card is 170px wide — three name chips stacked three deep. Whoever leads keeps their name; the
   people beside them are their faces (the name is still there for a screen reader, and in the Cast editor) */
@media(max-width:639px){
  .mm-sb-list.is-mv .mm-chip-av:not(.mm-chip-lead){padding:2px;}
  .mm-sb-list.is-mv .mm-chip-av:not(.mm-chip-lead) img{width:20px;height:20px;}
  .mm-sb-list.is-mv .mm-chip-av:not(.mm-chip-lead) .mm-chip-nm{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
}
.mm-sc-chip{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;border-radius:999px;padding:2px 8px 2px 3px;border:1px solid;}
.mm-sc-chip img{width:17px;height:17px;border-radius:50%;object-fit:cover;flex:none;}
.mm-chip-av{background:#EAF2FB;border-color:#D4E4F5;color:#1A4E85;}
.mm-chip-lead{background:#E7EEFA;border-color:#C7D9F0;font-weight:800;box-shadow:inset 0 0 0 1px #C7D9F0;}
/* a featured verse: the co-star who sings this shot, and a cut scene their voice is heard over */
.mm-chip-sings{background:#E4F4EA;border-color:#B9E0C8;color:#0A5E37;box-shadow:inset 0 0 0 1px #B9E0C8;}
.mm-chip-sings svg{stroke:currentColor;stroke-width:2;fill:none;flex:none;}
/* the picture check found something off: a nudge to draw it again, on the still itself */
.mm-sb-flag{position:absolute;left:7px;bottom:7px;display:inline-flex;align-items:center;gap:5px;min-height:24px;padding:0 9px;border-radius:999px;border:0;background:rgba(199,154,58,.95);color:#1A1407;font-family:Poppins,sans-serif;font-size:10.5px;font-weight:800;cursor:pointer;box-shadow:0 4px 12px -5px rgba(0,0,0,.6);}
.mm-sb-flag svg{stroke:currentColor;stroke-width:2.2;fill:none;}
.mm-sb-flag:hover:not(:disabled){background:#E7C879;}
.mm-sb-flag:disabled{opacity:.6;cursor:default;}
.mm-chip-cast{background:#F3EEFB;border-color:#E0D4F3;color:#5B3A99;padding:2px 9px;cursor:pointer;transition:background .14s;}
.mm-chip-cast:hover:not(:disabled){background:#EBE2F7;}
.mm-chip-cast:disabled{opacity:.5;cursor:default;}
.mm-chip-cast svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-sc-castedit{display:flex;flex-direction:column;gap:7px;}
.mm-sc-castpick{display:flex;gap:6px;overflow-x:auto;padding:7px 1px 2px;scrollbar-width:thin;}
.mm-cp-opt{flex:0 0 auto;position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;width:58px;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:10px;padding:5px 3px;font-size:9.5px;font-weight:700;color:var(--ink2,#55605A);cursor:pointer;line-height:1.1;text-align:center;}
.mm-cp-opt.on{border-color:#7A4FC2;box-shadow:0 0 0 1.5px #7A4FC2;color:#5B3A99;}
.mm-cp-img{width:46px;height:46px;border-radius:50%;background:#20302A;background-size:cover;background-position:center;}
.mm-cp-plus{position:absolute;top:3px;right:5px;width:16px;height:16px;line-height:15px;text-align:center;border-radius:50%;background:var(--green,#0C7A46);color:#fff;font-size:11px;font-weight:800;}
.mm-cp-hint{font-size:10.5px;font-weight:600;color:var(--ink3,#9AA39B);line-height:1.35;}
.mm-chip-pr{background:#F0F8F3;border-color:#CFE8DB;color:#0A5E37;padding-left:8px;}
.mm-chip-prop{background:#F0F8F3;border-color:#CFE8DB;color:#0A5E37;padding:2px 9px;cursor:pointer;transition:background .14s;}
.mm-chip-prop:hover:not(:disabled){background:#E4F2EA;}
.mm-chip-prop.empty{background:#F3F1EA;border-color:#E4DFCF;color:#8A8577;}
.mm-chip-prop svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-chip-prop:disabled{opacity:.5;cursor:default;}
/* EDIT A SCENE: three buttons in a row of their own under the people; each opens a DRAWER that spans the
   whole row under the card (a card is 174px wide on a phone — far too narrow to edit inside). */
.mm-sc-acts{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px;}
.mm-sc-act{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:32px;padding:5px 9px;border-radius:9px;border:1px solid;font-family:Poppins,sans-serif;font-size:10.5px;font-weight:700;line-height:1.1;white-space:nowrap;cursor:pointer;transition:background .14s,box-shadow .14s,transform .08s;}
.mm-sc-act svg{stroke:currentColor;stroke-width:2;fill:none;flex:none;}
.mm-sc-act:active:not(:disabled){transform:scale(.97);}
.mm-sc-act:disabled{opacity:.5;cursor:default;}
.mm-sc-act:focus-visible{outline:2px solid #0C7A46;outline-offset:2px;}
.mm-sc-act.is-cast{background:#F3EEFB;border-color:#E0D4F3;color:#5B3A99;}
.mm-sc-act.is-cast:hover:not(:disabled){background:#EBE2F7;}
.mm-sc-act.is-prop{background:#F0F8F3;border-color:#CFE8DB;color:#0A5E37;}
.mm-sc-act.is-prop:hover:not(:disabled){background:#E4F2EA;}
.mm-sc-act.is-prop.empty{background:#F3F1EA;border-color:#E4DFCF;color:#6F6A5C;}
/* the scene has an outfit of its own: a small mark on the Cast button (the outfits live in that editor) */
.mm-sc-act-tag{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:50%;background:var(--green,#0C7A46);color:#fff;margin-left:1px;}
.mm-sc-act-tag svg{stroke:#fff;}
.mm-sc-act.open{box-shadow:0 0 0 2px rgba(12,122,70,.35);}
.mm-sc-act.is-fix{background:#EAF6EF;border-color:#BFE0CD;color:#0A6A3C;}
.mm-sc-fix{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin-top:6px;}
.mm-sc-fix textarea{min-width:0;padding:9px 10px;border:1.5px solid #CFC7B0;border-radius:10px;background:#fff;color:#14201A;font:500 13.5px/1.35 Inter,system-ui,sans-serif;resize:none;}
.mm-sc-fix textarea:focus-visible{outline:2px solid #0C7A46;outline-offset:1px;}
.mm-sc-fix button{min-height:44px;padding:0 14px;border:0;border-radius:10px;background:#0C7A46;color:#fff;font:700 12.5px Poppins,system-ui,sans-serif;cursor:pointer;}
.mm-sc-fix button:disabled{opacity:.5;cursor:default;}
.mm-sc-fix small,.mm-sc-fix .fs-err{grid-column:1/-1;margin:0;font-size:11.5px;color:#4A554E;}
.mm-sc.is-editing{border-color:var(--green,#0C7A46);box-shadow:0 0 0 3px rgba(12,122,70,.14);}
.mm-sc-drawer{grid-column:1/-1;display:flex;flex-direction:column;gap:10px;border:1.5px solid var(--green,#0C7A46);border-radius:14px;background:#FFFDF7;padding:11px 13px 13px;box-shadow:0 8px 22px rgba(20,32,26,.09);animation:mmDrawerIn .18s ease-out;}
@keyframes mmDrawerIn{from{opacity:0;transform:translateY(-6px);}to{opacity:1;transform:none;}}
@media(prefers-reduced-motion:reduce){.mm-sc-drawer{animation:none;}}
.mm-sd-head{display:flex;align-items:center;justify-content:space-between;gap:10px;}
.mm-sd-title{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:800;color:var(--ink,#14201A);}
.mm-sd-num{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--green,#0C7A46);color:#fff;font-size:11.5px;font-weight:800;}
.mm-sd-x{flex:none;width:32px;height:32px;border-radius:50%;border:1.5px solid var(--line,#E4DFCF);background:#fff;color:var(--ink2,#55605A);font-size:13px;cursor:pointer;line-height:1;}
.mm-sd-x:hover{background:#F3F1EA;}
.mm-sc-drawer .mm-sc-propcta{flex-wrap:wrap;}
.mm-sc-drawer .mm-sp-confirm{flex:1 1 190px;max-width:320px;min-height:40px;}
.mm-sc-drawer .mm-sp-cancel{min-height:40px;}
/* PER-SCENE WARDROBE: what each person wears in THIS scene (their look for the video unless changed) */
/* …bundled into the scene's Cast editor, under who is in it */
.mm-sw-label{display:flex;align-items:center;gap:6px;margin-top:4px;padding-top:10px;border-top:1px dashed var(--line,#E4DFCF);font-size:12px;font-weight:800;color:var(--ink,#14201A);}
.mm-sw-label svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-sw-people{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px 18px;}
.mm-sw-new{color:#5B3A99;}
.mm-sw-plus{width:58px;height:58px;border-radius:12px;border:2px dashed #C9B6EA;background:#FAF7FE;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;color:#7A4FC2;box-sizing:border-box;}
.mm-sw-new.on .mm-sw-plus{border-style:solid;border-color:#7A4FC2;background:#F3EEFB;}
.mm-sw-new:disabled{opacity:.5;cursor:default;}
.mm-chip-wear{background:#FBF4E6;border-color:#EBD9B4;color:#7A5A12;padding:2px 9px;cursor:pointer;transition:background .14s;}
.mm-chip-wear:hover:not(:disabled){background:#F6EAD0;}
.mm-chip-wear.on{background:#0C7A46;border-color:#0C7A46;color:#fff;}
.mm-chip-wear:disabled{opacity:.5;cursor:default;}
.mm-chip-wear svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-sc-wear{display:flex;flex-direction:column;gap:10px;}
.mm-sw-row{display:flex;flex-direction:column;gap:6px;}
.mm-sw-name{display:flex;align-items:center;gap:7px;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--ink2,#4B5A51);min-height:22px;}
/* who they are in the scene: whoever leads it is tagged; anyone else can be taken out of it */
.mm-sw-tag{display:inline-flex;align-items:center;gap:4px;font-size:9.5px;font-weight:800;letter-spacing:.03em;text-transform:none;border-radius:999px;padding:2px 7px;background:#E4F4EA;color:#0A5E37;}
.mm-sw-tag svg,.mm-sw-mic svg{stroke:currentColor;stroke-width:2;fill:none;flex:none;}
/* who SINGS the scene: the mic on their own row. Outlined = tap to hand it to them; filled = it is theirs */
.mm-sw-mic{position:relative;display:inline-flex;align-items:center;gap:4px;min-height:22px;padding:0 8px;border-radius:999px;border:1.5px solid var(--line,#E4DFCF);background:#fff;font-family:Poppins,sans-serif;font-size:9.5px;font-weight:800;letter-spacing:.03em;text-transform:none;color:var(--ink2,#55605A);cursor:pointer;transition:border-color .14s,background .14s,color .14s;}
.mm-sw-mic::after{content:"";position:absolute;inset:-11px -2px;}
.mm-sw-mic:hover{border-color:var(--green2,#1EA85C);color:#0A5E37;}
.mm-sw-mic.on{border-color:var(--green,#0C7A46);background:#E4F4EA;color:#0A5E37;}
.mm-sw-rm{flex:none;margin-left:5px;width:22px;height:22px;border-radius:50%;border:1px solid var(--line,#E4DFCF);background:#fff;color:var(--ink2,#55605A);font-size:10px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;position:relative;}
.mm-sw-rm::after{content:"";position:absolute;inset:-11px -9px;}
.mm-sw-rm:hover{background:#FBEDEA;border-color:#E9B8AE;color:#A2321C;}
.mm-sw-add{display:flex;flex-direction:column;gap:5px;padding-top:10px;border-top:1px dashed var(--line,#E4DFCF);}
.mm-sw-looks{display:flex;gap:8px;overflow-x:auto;padding:3px 2px 4px;scrollbar-width:thin;}
.mm-sw-look{flex:0 0 auto;width:64px;min-height:44px;display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:0;padding:0;cursor:pointer;font-family:Poppins,sans-serif;color:var(--ink2,#4B5A51);}
.mm-sw-look img,.mm-sw-cook{width:58px;height:58px;border-radius:12px;object-fit:cover;object-position:top;border:2px solid transparent;background:#EEF1EC;display:block;box-sizing:border-box;}
.mm-sw-cook{display:flex;align-items:center;justify-content:center;}
.mm-sw-look.on img{border-color:#7A4FC2;box-shadow:0 0 0 2px rgba(122,79,194,.2);}
.mm-sw-look span:last-child{font-size:10px;font-weight:700;line-height:1.2;max-width:66px;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.mm-sw-look.on span:last-child{color:#5B3A99;}
.mm-sw-look:focus-visible{outline:2px solid #7A4FC2;outline-offset:2px;border-radius:12px;}
.mm-sw-make{display:flex;gap:6px;align-items:center;}
.mm-sw-make .mm-wardrobe-input{min-width:0;padding:8px 10px;font-size:12px;}
.mm-sw-make .mm-wd2-gen{padding:8px 11px;}
.mm-sc-proppick{display:flex;gap:6px;overflow-x:auto;padding:7px 1px 2px;scrollbar-width:thin;}
.mm-sp-opt{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:3px;width:58px;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:10px;padding:5px 3px;font-size:9.5px;font-weight:700;color:var(--ink2,#55605A);cursor:pointer;line-height:1.1;text-align:center;}
.mm-sp-opt.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 1.5px var(--green,#0C7A46);}
.mm-sp-img{width:46px;height:40px;border-radius:7px;background:#20302A;background-size:cover;background-position:center;}
.mm-sp-new{color:var(--green,#0C7A46);border-style:dashed;}
.mm-sp-newimg{display:grid;place-items:center;background:#F0F8F3!important;color:var(--green,#0C7A46);font-size:22px;font-weight:800;line-height:1;}
.mm-sc-propedit{display:flex;flex-direction:column;gap:7px;}
.mm-sc-propcta{display:flex;gap:7px;align-items:center;}
.mm-sp-confirm{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:none;background:var(--green,#0C7A46);color:#fff;border-radius:9px;padding:9px 12px;font-size:12px;font-weight:800;cursor:pointer;transition:background .14s,opacity .14s;}
.mm-sp-confirm:hover:not(:disabled){background:#0A6B3D;}
.mm-sp-confirm:disabled{opacity:.5;cursor:default;}
.mm-sp-confirm svg{stroke:currentColor;stroke-width:2.5;fill:none;}
.mm-sp-cancel{flex:0 0 auto;border:1.5px solid var(--line,#E4DFCF);background:#fff;color:var(--ink2,#55605A);border-radius:9px;padding:9px 13px;font-size:12px;font-weight:700;cursor:pointer;}
.mm-sp-cancel:hover{background:#F3F1EA;}
.mm-sc-add{width:100%;display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:800;color:var(--green,#0C7A46);background:#fff;border:1.5px dashed #BFE0CD;border-radius:13px;padding:11px;margin-top:3px;cursor:pointer;transition:background .14s;}
.mm-sc-add:hover{background:#F0F8F3;}
/* Loading as a PROCESS: determinate bar + scene N of M + ETA (replaces the all-at-once "sketching"). */
.mm-sb-prog{background:#fff;border:1.5px solid var(--line,#E4DFCF);border-radius:14px;padding:13px 14px;margin:10px 0 4px;box-shadow:0 1px 2px rgba(20,32,26,.04);}
.mm-sb-prog-top{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800;color:var(--ink,#14201A);}
.mm-sb-prog-spin{display:inline-block;width:13px;height:13px;border:2px solid #C7E3D3;border-top-color:var(--green,#0C7A46);border-radius:50%;vertical-align:-2px;margin-right:6px;animation:fsspin .8s linear infinite;}
@keyframes fsspin{to{transform:rotate(360deg)}}
.mm-sb-prog-eta{font-size:12px;font-weight:600;color:var(--ink3,#9AA39B);}
.mm-sb-prog-track{height:7px;background:#EEF3F0;border-radius:5px;margin:10px 0 7px;overflow:hidden;}
.mm-sb-prog-fill{height:100%;background:var(--green,#0C7A46);border-radius:5px;transition:width .4s ease;min-width:4px;}
.mm-sb-prog-step{font-size:12px;color:var(--ink2,#55605A);font-weight:600;}
.mm-sb-busy{position:absolute;inset:0;background:rgba(10,20,15,.55);display:grid;place-items:center;z-index:2;}
.mm-sb-spin{width:28px;height:28px;border-radius:50%;border:3px solid rgba(255,255,255,.3);border-top-color:#fff;animation:mm-sb-rot .8s linear infinite;}
@keyframes mm-sb-rot{to{transform:rotate(360deg)}}
.mm-gen{margin:18px 0 0;background:var(--panel,#FDFBF4);border:1.5px solid transparent;border-radius:20px;padding:18px;box-shadow:0 0 0 1.5px var(--green,#0C7A46),0 22px 48px -26px rgba(12,122,70,.5);}
/* the combined MAKE + GENERATE final step box */
.mm-makegen{display:flex;flex-direction:column;gap:12px;}
.mm-makegen-h{font-size:13px;font-weight:800;color:var(--ink,#14201A);letter-spacing:-.01em;}
.mm-aspect{display:flex;align-items:center;gap:10px;}
.mm-aspect-lbl{font-size:12px;font-weight:800;color:var(--ink2,#55605A);flex:none;}
.mm-aspect-seg{display:flex;gap:6px;flex:1;}
.mm-aspect-opt{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:10px;padding:6px 4px;font-size:12px;font-weight:700;color:var(--ink2,#4A554E);cursor:pointer;transition:border-color .14s,background .14s;}
.mm-aspect-opt small{font-size:9.5px;font-weight:700;color:var(--ink3,#9AA39B);}
.mm-aspect-opt.on{border-color:var(--green,#0C7A46);background:#F0F8F3;color:var(--green,#0C7A46);box-shadow:0 0 0 1px var(--green,#0C7A46);}
.mm-aspect-opt.on small{color:var(--green,#0C7A46);}
/* a shape that would draw the scenes again: asked for once, done on the second tap */
.mm-aspect-opt.arm{border-color:#C79A3A;background:#FFF7E3;color:#7A5A12;box-shadow:0 0 0 1px #C79A3A;text-align:center;line-height:1.2;}
.mm-aspect-opt.arm small{color:#7A5A12;}
.mm-shape-warn{font-size:11.5px;font-weight:600;color:#7A5A12;background:#FFF7E3;border:1px solid #EBD9A8;border-radius:10px;padding:8px 11px;}
/* a tap that would start the story over is ARMED first (amber) and done on the second tap */
.fs-rface.is-arm,.mm-told.is-arm,.mm-lenopt.is-arm,.mm-genre.is-arm{border-color:#D9A53A;box-shadow:0 0 0 2px #EBD9A8;background:#FFF7E3;color:#7A5A12;}
.fs-stepper button.is-arm{background:#FFF1CF;color:#7A5A12;}
.mm-opts .mm-shape-warn,.mm-topic .mm-shape-warn{text-align:left;margin-top:10px;}
.mm-idea-kept{text-align:left;margin-top:7px;font-size:11.5px;font-weight:600;}
/* THE LENGTH SLIDER'S ONE ASK (2026-11-25): a new length under a written script waits here — the amber every arming
   on the page wears, its two answers each a finger's size to tap (44px by an invisible edge; the look stays small) */
.mm-opts .mm-lenwipe{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;padding-block:6px;padding-inline:12px 6px;text-align:start;}
.mm-lenwipe > span:first-child{flex:1 1 150px;min-width:0;font-size:12.5px;font-weight:700;}
.mm-lenwipe-do{display:flex;gap:6px;flex:none;}
.mm-lenwipe-do button{position:relative;min-height:34px;padding:0 14px;border-radius:9px;font:800 13px/1 Poppins,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.mm-lenwipe-do button::after{content:"";position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%);}
.mm-lenwipe-go{border:0;background:var(--green,#0C7A46);color:#fff;}
.mm-lenwipe-go:disabled{opacity:.55;cursor:default;}
.mm-lenwipe-keep{border:1.5px solid #E2C98A;background:#FFFDF7;color:#7A5A12;}
/* THE SCENE BOARD'S NOTES (2026-11-25). The board is its own wall (components/film/SceneBoard.tsx, its look in
   film-kit-style.ts), not a cream card — so what is said under it stands on the PAGE, and carries its own paper
   to read the same on the cream page and the dark one: the "a rewrite replaces every line" warning (amber, as
   everywhere) and a script that could not be written again. */
.fk-board ~ .mm-shape-warn,.fk-board ~ .fs-boarderr{margin:12px 2px 0;text-align:left;}
.fs-boarderr{background:#FFF4EF;border:1px solid #F1C6B6;border-radius:10px;padding:8px 11px;}
/* …and a director's note that could not be carried out: one calm line where it is seen wherever the member has
   scrolled — at the foot of the screen (over a phone's tab bar), for a few seconds; the scene is as it was */
.fs-notefail{position:fixed;z-index:60;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:min(520px,calc(100vw - 32px));margin:0;padding:11px 15px;border-radius:12px;background:#FFF7E3;border:1px solid #EBD9A8;color:#7A5A12;font:600 13px/1.4 Inter,sans-serif;box-shadow:0 14px 30px -14px rgba(20,32,26,.55);animation:fsNoteIn .25s ease both;}
@media(max-width:760px){.fs-notefail{bottom:calc(92px + env(safe-area-inset-bottom,0px));}}
@keyframes fsNoteIn{from{opacity:0;transform:translate(-50%,8px);}to{opacity:1;transform:translate(-50%,0);}}
@media(prefers-reduced-motion:reduce){.fs-notefail{animation:none;}}
.fs-go.is-sent:disabled{opacity:1;background:#E4F4EA;color:#0A5E37;box-shadow:inset 0 0 0 1.5px #B9E0C8;}
.fs-go.is-sent svg{stroke:#0A5E37;}
/* phone: the story editor's small controls get a full-size place to tap — the look stays as it is */
@media(max-width:640px){
.fs-stepper button{width:44px;height:44px;}
.fs-actor-del,.fs-actor-recast,.fs-shot-own summary{position:relative;}
.fs-actor-del::after,.fs-actor-recast::after,.fs-shot-own summary::after{content:"";position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%);}
.fs-hero-back{min-height:40px;}
.fs-hero-back::after{content:"";position:absolute;inset:-4px -6px;}
}
.mm-lenpick{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:4px;}
.mm-lenopt{display:flex;flex-direction:column;align-items:center;gap:2px;border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:12px;padding:12px 6px;cursor:pointer;transition:border-color .14s,background .14s,box-shadow .14s;}
.mm-lenopt b{font-size:18px;font-weight:900;color:var(--ink,#14201A);font-variant-numeric:tabular-nums;}
.mm-lenopt small{font-size:10.5px;font-weight:700;color:var(--ink3,#9AA39B);}
.mm-lenopt.on{border-color:var(--green,#0C7A46);background:#F0F8F3;box-shadow:0 0 0 1px var(--green,#0C7A46);}
.mm-lenopt.on b{color:var(--green,#0C7A46);}
.mm-lenopt.on small{color:var(--green,#0C7A46);}
.mm-lentip{font-size:11px;color:var(--ink3,#9AA39B);margin-top:2px;}
@media(max-width:520px){.mm-lenpick{grid-template-columns:repeat(3,1fr);}}
.mm-voicetog{display:flex;align-items:flex-start;gap:10px;border:1.5px solid var(--line,#E4DFCF);background:#FBFAF5;border-radius:12px;padding:11px 13px;cursor:pointer;margin-top:2px;}
.mm-voicetog:has(input:checked){border-color:var(--green,#0C7A46);background:#F0F8F3;}
.mm-voicetog input{margin-top:2px;width:17px;height:17px;accent-color:var(--green,#0C7A46);flex:none;cursor:pointer;}
.mm-voicetog-txt{display:flex;flex-direction:column;gap:2px;}
.mm-voicetog-txt b{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:800;color:var(--ink,#14201A);}
.mm-voicetog-txt small{font-size:11px;color:var(--ink3,#9AA39B);line-height:1.35;}
.mm-beta{font-size:9px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;color:var(--green,#0C7A46);background:#DEF0E6;border-radius:5px;padding:1px 5px;}
.mm-makegen .mm-preview-btn{width:100%;justify-content:center;padding:13px 16px;font-size:14px;}
.mm-makegen .mm-eta,.mm-makegen .mm-note{margin-top:0;}
.mm-go{position:relative;overflow:hidden;width:100%;display:inline-flex;align-items:center;justify-content:center;gap:10px;background:linear-gradient(135deg,#0C7A46,#15B165 55%,#1EA85C);color:#fff;border:0;border-radius:15px;padding:16px;font-family:Poppins,sans-serif;font-weight:800;font-size:16.5px;letter-spacing:-.01em;cursor:pointer;box-shadow:0 14px 30px -14px rgba(12,122,70,.7),inset 0 1px 0 rgba(255,255,255,.25);}
.mm-go:disabled{filter:grayscale(.55) brightness(.9);opacity:.75;cursor:default;box-shadow:none;}
.mm-go svg{stroke:#fff;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;}
.mm-go::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-18deg);animation:mm-sheen 4.5s ease-in-out infinite;}
.mm-go:disabled::after{display:none;}
/* sent: the button itself says so — calm, not greyed out like something that cannot be done */
.mm-go.is-sent{filter:none;opacity:1;background:#E4F4EA;color:#0A5E37;box-shadow:inset 0 0 0 1.5px #B9E0C8;}
.mm-go.is-sent::after{display:none;}
.mm-resing{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:10px 12px;border-radius:14px;background:#FFF7DF;box-shadow:inset 0 0 0 1.5px #E7C879;color:#5C4306;font:600 13.5px/1.4 Inter,system-ui,sans-serif;}
.mm-resing svg{flex:none;stroke:currentColor;stroke-width:2;fill:none;}
.mm-resing span{flex:1;min-width:0;}
.mm-resing button{flex:none;min-height:44px;padding:0 16px;border:0;border-radius:11px;background:#14201A;color:#FFFDF7;font:700 13px Poppins,sans-serif;cursor:pointer;}
.mm-tidy2 button.is-arm{border-color:#B4463A;color:#A33A1E;}
.mm-sb-busy-tx{position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:700 12.5px Poppins,sans-serif;}
.mm-sb-list.is-mv .mm-sb-flag{min-height:32px;}
.mm-sb-list.is-mv .mm-sb-flag::after{content:"";position:absolute;inset:-6px;}
.mm-sb-list.is-mv .mm-sc-x{width:32px;height:32px;}
.mm-sb-list.is-mv .mm-sc .mm-sb-reroll{width:32px;height:32px;}
.mm-sb-list.is-mv .mm-sc-x::after,.mm-sb-list.is-mv .mm-sc .mm-sb-reroll::after{content:"";position:absolute;inset:-6px;}
.mm-sb-list.is-mv .mm-sc-x.is-arm{width:auto;height:auto;min-height:32px;max-width:calc(100% - 12px);padding:5px 11px;border-radius:16px;background:#B4463A;font:700 11.5px/1.2 Poppins,sans-serif;text-align:center;}
@media(max-width:639px){.mm-sb-list.is-mv .mm-sc-act{min-height:44px;}}
.mm-sc-empty{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:6px;border:0;background:#20302A;color:#FFFDF7;font:700 13px Poppins,sans-serif;cursor:pointer;}
.mm-sc-empty:disabled{color:#8FA097;cursor:default;}
.mm-sc-empty svg{stroke:currentColor;stroke-width:2;fill:none;}
.mm-catwait .wr-time{font:600 13px/1.2 Inter,system-ui,sans-serif;}
/* THE STORYBOARD IN THE ROOM'S OWN SYSTEM (review 2027-01-02): cards on one quiet shadow, green for who sings and what is open, white controls
   with one line round them, nothing to tap under 44 px, the ways back as quiet links under the one green button */
.mm-sb-list.is-mv .mm-sc{border:0;border-radius:16px;box-shadow:0 0 0 1px rgba(20,32,26,.05),0 16px 30px -26px rgba(20,32,26,.6);}
.mm-sb-list.is-mv .mm-sc.is-editing{box-shadow:0 0 0 2px #0C7A46;}
.mm-sb-list.is-mv .is-perform .mm-sc-dot{background:#0C7A46;}.mm-sb-list.is-mv .is-broll .mm-sc-dot{background:#14201A;}
.mm-sb-list.is-mv .mm-sc-type{position:relative;min-height:32px;padding:0 12px;background:#fff;border:0;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font-size:12.5px;}
.mm-sb-list.is-mv .mm-sc-type::after{content:"";position:absolute;inset:-6px 0;}
.mm-sb-list.is-mv .mm-chip-av,.mm-sb-list.is-mv .mm-chip-lead{background:#EAF6EF;border-color:transparent;box-shadow:none;color:#0A5F37;font-size:12.5px;}
.mm-sb-list.is-mv .mm-chip-sings{box-shadow:inset 0 0 0 1.5px #0C7A46;}
.mm-sb-list.is-mv .mm-sc-act,.mm-sb-list.is-mv .mm-sc-act.is-cast,.mm-sb-list.is-mv .mm-sc-act.is-fix{min-height:44px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font-size:13px;}
.mm-sb-list.is-mv .mm-sc-act svg{color:#0C7A46;}
.mm-sb-list.is-mv .mm-sc-act.open{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;color:#0A5F37;}
.mm-sb-list.is-mv .mm-sc-what,.mm-sb-list.is-mv .mm-sc-words{font-size:13.5px;}
.mm-sb-list.is-mv .mm-sc-lyr-ico{display:grid;place-items:center;padding-top:4px;color:#0C7A46;}
.mm-sb-list.is-mv .mm-sc-fix textarea{border:0;border-radius:14px;box-shadow:inset 0 0 0 1.5px #DDD5BF;font-size:16px;}
.mm-sb-list.is-mv .mm-sc-fix button{border-radius:14px;font:700 14.5px Poppins,system-ui,sans-serif;}
.mm-sb-list.is-mv .mm-sc-x{width:32px;height:32px;}.mm-sb-list.is-mv .mm-sc .mm-sb-reroll{width:32px;height:32px;}
.mm-sb-list.is-mv .mm-sc-x::after,.mm-sb-list.is-mv .mm-sc .mm-sb-reroll::after{content:"";position:absolute;inset:-6px;}
.mm-sb-list.is-mv .mm-sb-flag{min-height:32px;font-size:12.5px;}
.mm-sb-list.is-mv + .mm-sc-add{min-height:48px;border:2px dashed #BFB69B;border-radius:14px;background:none;color:#14201A;font:700 14.5px Poppins,system-ui,sans-serif;}
.mm-sb-head.is-mv{font:500 13.5px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}.mm-sb-head.is-mv svg{display:none;}
.mm.is-tidy .mm-gen.mm-makegen{border:0;border-radius:20px;background:#FFFDF7;padding:20px;box-shadow:0 0 0 1px rgba(20,32,26,.05),0 16px 30px -26px rgba(20,32,26,.6);}
.mm.is-tidy .mm-makegen .mm-go{background:#0C7A46;border-radius:14px;min-height:56px;box-shadow:0 10px 22px -14px rgba(12,122,70,.75);}
.mm.is-tidy .mm-makegen .mm-go::after{display:none;}
.mm.is-tidy .mm-makegen .mm-go:disabled:not(.is-sent){box-shadow:none;}
.mm.is-tidy .mm-makegen .mm-eta,.mm.is-tidy .mm-makegen .mm-note:not(.mm-note-req){font:500 13.5px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}
.mm.is-tidy .mm-makegen .mm-tidy2{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 22px;margin:2px 0 0;}
.mm.is-tidy .mm-makegen .mm-tidy2 button,.mm.is-tidy .mm-makegen .mm-preview-btn{width:auto;min-height:44px;padding:0 8px;border:0;border-radius:8px;background:none;box-shadow:none;color:#0C7A46;font:600 14px Poppins,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;}
.mm.is-tidy .mm-makegen .mm-preview-btn{align-self:center;}
.mm.is-tidy .mm-makegen .mm-tidy2 button.is-arm{color:#A33A1E;}
.mm.is-tidy>.sgs-pl.is-slim{margin-inline:0;}
.mm.is-tidy>.mm-catwait~.sgs-pl.is-slim{max-width:860px;margin-inline:auto;}
@media(min-width:1024px){.mm.is-tidy>.sgs-pl.is-slim{display:flex;align-items:center;gap:16px;max-width:640px;}.mm.is-tidy>.sgs-pl.is-slim .sgs-pl-r{flex:1 1 auto;min-width:0;}.mm.is-tidy>.sgs-pl.is-slim .sgs-wave{flex:0 0 200px;margin-top:0;}.mm.is-tidy>.sgs-pl.is-slim .sgs-tm{display:none;}}
@media(max-width:639px){
.mm-sb-list.is-mv .mm-sc-acts{gap:6px;}
.mm-sb-list.is-mv .mm-sc-act{flex:1 1 100%;}
@supports (field-sizing:content){.mm-sb-list.is-mv .mm-sc-what:focus,.mm-sb-list.is-mv .mm-sc-words:focus{font-size:16px;}}
}
@media(max-width:480px){.mm-sc-fix textarea{min-height:114px;}}
.mm-go.is-sent svg{stroke:#0A5E37;}
@keyframes mm-sheen{0%,58%{left:-60%}80%,100%{left:130%}}
.mm-eta{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:12px;font-size:13px;font-weight:700;color:var(--ink2,#4A554E);}
.mm-eta b{color:var(--ink,#14201A);}
.mm-note{text-align:center;font-size:12.5px;color:var(--ink2,#4A554E);margin-top:8px;}
.mm-note-req{display:flex;align-items:center;justify-content:center;gap:7px;text-align:center;font-size:12.5px;font-weight:700;color:var(--green-d,#0A5E37);background:rgba(12,122,70,.07);border:1px solid #CDE8D9;border-radius:11px;padding:10px 13px;margin-top:0;}
.mm-note-req svg{stroke:var(--green,#0C7A46);stroke-width:2;fill:none;flex:none;}
@media (prefers-reduced-motion:reduce){.mm-go::after{animation:none;}.mm-card{transition:none;}}

/* ───────── THE ASK — the guide box at the top (2026-11-26) ─────────
   The builder's own idea, raised to the hero: a white box with Start, the line that says where it would be made (two
   lines reserved, so typing never moves the starters), and three starters. Tap targets reach 44px. */
.fs-ask{display:flex;align-items:center;gap:6px;margin-top:14px;padding:4px;border-radius:15px;background:rgba(255,255,255,.97);box-shadow:0 10px 28px rgba(0,0,0,.25);max-width:520px;}
.fs-ask:focus-within{box-shadow:0 0 0 3px #8FE9BC,0 10px 28px rgba(0,0,0,.25);}
.fs-ask-in{flex:1;min-width:0;height:44px;border:0;background:transparent;padding:0 12px;font:500 16px/1.2 Poppins,system-ui,sans-serif;color:#14201A;outline:none;}
.fs-ask-in::placeholder{color:#6B756F;}
.fs-ask-go{flex:none;min-height:44px;padding:0 18px;border:0;border-radius:11px;background:#0C7A46;color:#fff;font:800 15px/1 Poppins,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:7px;}
.fs-ask-go:hover{background:#0A6A3C;}
.fs-head-copy>.fs-ask-line{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:calc(1.5em * 2);max-width:520px;margin-top:8px;}
.fs-ask-pick{position:relative;min-height:30px;padding:4px 11px;border:0;border-radius:999px;background:#F3D98C;color:#14201A;font:700 12.5px/1 Poppins,system-ui,sans-serif;cursor:pointer;}
.fs-ask-pick.is-way{background:#FDFCF7;color:#0A5E37;}
.fs-ask-pick::after{content:"";position:absolute;inset:-7px -3px;}
.fs-ask-ideas{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;padding-block:4px;max-width:560px;}
.fs-ask-ideas button{position:relative;min-height:36px;padding:6px 13px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:rgba(255,255,255,.12);color:#fff;font:500 12.5px/1.2 Poppins,system-ui,sans-serif;cursor:pointer;}
.fs-ask-ideas button:hover{background:rgba(255,255,255,.2);}
.fs-ask-ideas button::after{content:"";position:absolute;inset:-4px 0;}
.fs-ask-ideas.is-urge button{animation:fk-stir .5s ease calc(var(--i,0) * 70ms) 1 backwards;}
.fs-shelf .fs-fmt.is-guess{box-shadow:0 0 0 3px var(--shelf),0 12px 24px -12px rgba(20,32,26,.4);}
.mm-topic.is-landed{animation:fsLand 1.4s ease 1;}
@keyframes fsLand{0%{box-shadow:0 0 0 0 rgba(18,168,94,.55);}40%{box-shadow:0 0 0 6px rgba(18,168,94,.35);}100%{box-shadow:0 0 0 0 rgba(18,168,94,0);}}
@media(max-width:640px){
  .fs-ask,.fs-head-copy>.fs-ask-line,.fs-ask-ideas{max-width:none;width:calc(100vw - 68px);}
  .fs-ask-ideas{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;}
  .fs-ask-ideas::-webkit-scrollbar{display:none;}
  .fs-ask-ideas button{flex:none;}
}
@media(prefers-reduced-motion:reduce){
  .fs-ask-ideas.is-urge button{animation:none;}
  .mm-topic.is-landed{animation:none;box-shadow:0 0 0 2px rgba(12,122,70,.4);}
}

/* ───────── THE TILES — a row's FORMATS (2026-11-26, that evening: "I liked when it was rows designated") ─────────
   A tile is the page's own poster (.fs-fmt), in its row's colours: its picture; its tag in the corner — the row's colour,
   the Stories' a deeper gold, as the ways' tags were (white reads 5.5:1 on it, 4.1 on the shelf's own); its name on the
   picture, and "✦ Only on EasyMode" over the name where that is so, in the gold that said it on the ways; and its one
   short line under it (.fs-fmt-sub — the rows' rule gives every tile of a row the same height). Narrated Pictures' picture
   drifts (above: it moves the way a still story moves); Narrated Video's is its strip of three, on a phone its middle
   picture. The row a link names (?way=) is ringed in its colour, an outline: nothing of the ticket's shadow is touched. */
.fs-fmt-tag{position:absolute;z-index:2;inset-block-start:8px;inset-inline-start:8px;max-width:calc(100% - 16px);padding:4px 8px;border-radius:999px;background:var(--shelf,#0C7A46);color:#fff;font:800 9.5px/1.2 Poppins,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 10px -4px rgba(0,0,0,.5);}
.fs-shelf.is-told .fs-fmt-tag{background:#8C6014;}
.fs-fmt-kick.is-only{margin-bottom:3px;color:#F3D98C;text-shadow:0 1px 6px rgba(0,0,0,.6);}
.fs-only{font-weight:800;color:var(--shelf);white-space:nowrap;}
.fs-only span{color:inherit;font:inherit;}
/* (Caught on Cam's in the page's deeper red, the monster pick's: 5.2:1 where a line of the row's engraving runs under it,
   which its own red, 4.1, is not) */
.fs-shelf.is-cam .fs-only{color:#A3271D;}
@media(max-width:639px){.fs-fmt-cover .is-strip{position:absolute;inset:0 auto 0 -100%;width:300%;}}
.fs-shelf.is-ring{outline:3px solid var(--shelf);outline-offset:4px;}
[dir=rtl] .fs-fmt-tag,[dir=rtl] .fs-fmt-kick{letter-spacing:0;}
/* (a tile's name is a format's — "Narrated Pictures", "Kids Music Video" — longer than a genre's word: on a wide screen it
   is set at the ways' cards' size, not a poster's) */
@media(min-width:640px){.fs-tile .fs-fmt-label b{font-size:21px;}}

/* ───────── THE ROWS — each shelf is ONE row of its posters, swiped sideways ─────────
   The owner, 2026-11-24, looking at the posters on his phone: "the film section needs sideways scroll for
   options instead of that layout". A shelf was a two-column grid of tall cards — the Films shelf alone was
   two screens of scrolling down. Now a shelf is one row, and the rules above it are left as they were (the
   grid element itself becomes the scroller here; nothing in the markup changed):
     · a phone shows 2.3 posters, a tablet 3.3 — the next one PEEKS past the right edge of the screen, which
       is what says there are more. The shelf's tray runs off that edge with its row; the page itself never
       scrolls sideways, because the tray ends exactly where the page's own gutter does (--fs-gut is the
       shell's .wb-main padding, width for width — a test holds the two together);
     · from 980px four stand across, as before; a fifth would scroll (the row is only un-clipped while it fits);
       (2026-11-25: …and a fifth is there now on two shelves — nine Stories, eleven Films, the genres made movie
       categories — and four whole posters with nothing after them said the row ENDED: five of the Stories and
       seven of the Films were invisible on a laptop. So from 980px a shelf shows four and THREE TENTHS, the
       fifth peeking in at the card's edge as the third does on a phone, and a mouse gets two arrows of its
       own — FS_SHELF_GO, below the page's sheet;)
     · it is the same list of buttons in the same order: Tab reaches every poster and brings it into view;
     · a tapped poster still pops where it stands and the others fall away (enterFormat) — the row keeps
       28px of its own air above and 24 below so the pop is not cut, and a poster that was only PEEKING is
       brought inside the row first (sticky: it cannot fly while it is half off the screen);
     · the line under a name gets a third line on a phone (the card is 15px narrower than it was, and that
       line must never lose its end), and every card keeps the same height. */
.fs-wrap{--fs-gut:0px;}
@media(max-width:979px){.fs-wrap{--fs-gut:clamp(18px,3vw,56px);}}
@media(max-width:760px){.fs-wrap{--fs-gut:16px;}}
.fs-shelves{grid-template-columns:minmax(0,1fr);}
.fs-shelf{--tp:14px;--ps:14px;--pe:14px;--gap:12px;--pw:calc((100% + var(--pe) - 4 * var(--gap)) / 4.3);min-width:0;padding-bottom:0;}
@media(max-width:979px){
  .fs-shelf{--pe:16px;--pw:calc((100% + var(--pe) - 3 * var(--gap)) / 3.3);margin-inline-end:calc(var(--fs-gut) * -1);border-inline-end-width:0;border-start-end-radius:0;border-end-end-radius:0;}
}
/* (the heading keeps its place — its tag stands where the page's gutter is, not against the glass: its box is
   said once, in THE TICKET below, where it becomes the ticket's stub) */
/* (never wider than 190px: on a wide phone a taller card's pop would not fit the air the row keeps for it) */
@media(max-width:639px){.fs-shelf{--pw:min(calc((100% + var(--pe) - 2 * var(--gap)) / 2.3),190px);}}
@media(max-width:420px){.fs-shelf{--tp:10px;}}
.fs-shelf .fs-fmtgrid{display:flex;align-items:flex-start;gap:var(--gap);margin-block:-28px 0;margin-inline:calc(var(--tp) * -1);padding-block:28px 24px;padding-inline:var(--ps) var(--pe);overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scroll-padding-inline:var(--ps) var(--pe);overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;}
.fs-shelf .fs-fmtgrid::-webkit-scrollbar{display:none;}
/* (a mouse cannot swipe: where there is one, the row shows a thin bar of its own when it has more to show.
   The bar has NO TRACK: a track is a square, the row runs to the card's round corner, and left as a browser
   draws it a white corner stands out past the card's — PHOTOGRAPHED, on the dark page and on the cream. Its
   thumb is the shell's deep gold, the gold of the hairline printed inside the card: 3:1 on the cream.) */
@media(hover:hover) and (pointer:fine){.fs-shelf .fs-fmtgrid{scrollbar-width:thin;scrollbar-color:#B08526 transparent;}}
.fs-shelf .fs-fmtgrid .fs-fmt{flex:0 0 var(--pw);min-width:0;}
.fs-shelf .fs-fmt-label b{overflow-wrap:anywhere;}
.fs-shelf .fs-fmt-sub{min-height:calc(1.34em * 2 + 21px);}
@media(min-width:640px){.fs-shelf .fs-fmt-sub{min-height:calc(1.34em * 2 + 25px);}}
@media(max-width:639px){.fs-shelf .fs-fmt-sub{-webkit-line-clamp:3;min-height:calc(1.34em * 3 + 21px);}}
.fs-shelf .fs-fmtgrid.throw .fs-fmt.zoom{position:sticky;left:var(--ps);right:var(--ps);}
@media(min-width:980px){.fs-shelf .fs-fmtgrid:not(:has(> .fs-fmt:nth-child(5))){overflow:visible;}}
/* THE ROW'S END. A small gold rosette stood here, turning — a finial — and it is gone (the owner, 2026-11-24:
   "Those little rosettes on the cards appear slightly out of place"). The room it took is kept, and nothing
   is drawn in it: below 980px it is still an item of the row after its last poster — the row's end margin (a
   browser may drop a scroller's own end padding) — and, scrolled to its end, a row now opens onto the
   card's own engraving (THE TICKET, below). From 980px a row runs on too (2026-11-25), inside a card framed on
   all four sides: its end is one gap and the row's own end padding — a pixel-wide item, so that a browser that
   drops a scroller's end padding still leaves the last poster off the card's edge. */
.fs-shelf .fs-fmtgrid::after{flex:0 0 auto;align-self:center;width:calc(var(--pw) * .86);height:1px;margin-inline:6px 14px;pointer-events:none;}
@media(max-width:979px){.fs-shelf .fs-fmtgrid::after{content:"";}}
@media(min-width:640px){.fs-shelf .fs-fmtgrid::after{width:calc(var(--pw) * .62);}}
@media(min-width:980px){.fs-shelf .fs-fmtgrid::after{content:"";width:1px;margin-inline:0;}}
/* (the Next-episode row is the same kind of row: it runs to the same edge) */
.fs-eps-row{margin-inline-end:calc(var(--fs-gut) * -1);padding-inline-end:16px;scroll-padding-inline-end:16px;}

/* ───────── THE GOLD — the app's rosette, slow and faint, in BOTH themes ─────────
   The owner, 2026-11-24: "I think we still need some gold spinners in there for asthetic". The rosette is
   the app's own spinner (the shell turns two great ones behind every page; the Presenters' hero has one in
   its corner; the Ad Maker's, the Auto-post's and the Archive's have one under their words).
   THIS PAGE HAS ONE IN GOLD: THE HERO'S — AND IT IS THE AD MAKER'S (the owner, 2026-11-24, with the two
   heroes side by side on his phone: "Movie maker hero rosette needs to match the ad hero rosette"). The same
   one, to the number: off the hero's bottom near corner (130px out, 170px down), 350px, at 30%, blended
   as light ("screen"), turning the other way round once in 115 seconds — routes/web.studio.tsx,
   .ws-cinehead-rose.b; a test holds the two together. It is INSIDE the hero: the hero is its own layer and
   cuts it at its own rounded edge, so nothing of a rosette crosses that edge. And it is SEEN: it lies over
   the shade the words stand on and under the words — fine light lines across the words' side of the band,
   as on the Ad Maker's (the words still read where a line passes under them: the hero's test has the sum).
   Read right to left the words' side is the right one, and the rosette goes with them.
   (What it replaces: on a phone only, a gold rosette in the hero's FAR bottom corner, over the clip — the
   corner the shell's own great rosette turns behind, so the two read as one rosette hanging out of the
   card. A format's banner had one in its top far corner that read the same way; a banner is all picture,
   with no panel for one to be engraved on, so it has none now. And there was a small one where every row
   of posters ends, a finial: "Those little rosettes on the cards appear slightly out of place". A shelf
   has the rosette ENGRAVED in its paper instead, in its own colour — THE TICKET, below — and the row's
   end is empty: THE ROWS.)
   It is a picture only (no tap, no name), and stands still for anyone who asks for less motion. */
.fs-head{isolation:isolate;}
.fs-head::after{content:"";position:absolute;z-index:2;left:-130px;bottom:-170px;width:350px;height:350px;background:url(/gstyle-rosette.svg) center/contain no-repeat;opacity:.3;mix-blend-mode:screen;pointer-events:none;will-change:transform;animation:fsspinB 115s linear infinite;}
[dir=rtl] .fs-head::after{left:auto;right:-130px;}
@media(prefers-reduced-motion:reduce){
  .fs-head::after{animation:none;}
  .fs-hero-blur{animation:none;}
}

/* ───────── THE TICKET — a shelf is a ticket: engraved, perforated, edged (BOTH themes) ─────────
   The owner, 2026-11-24, of the small rosette that stood at the end of each row: "Those little rosettes on
   the cards appear slightly out of place, can we do some texture on the cards similar to the login one to
   make it FUCKING POP". The login one is the "Admit one" ticket (components/AuthLobby.tsx): cream paper with
   the rosette engraved in it as a watermark, a dashed perforation between two half-round notches, a gold
   edge. A shelf is a cream card in both themes, so in both it is that kind of ticket:
     1 · THE ENGRAVING. The rosette is IN the paper: one, larger than the card is tall (140% of its height;
         160% on a wide screen, where a card is four posters long), its hub AT the card's top far corner
         and the rest bleeding off that corner — a fan of its long loops across the heading and down behind
         the posters, in the shelf's own colour (storybook gold-brown · the stage's green · the music
         video's violet) at the strength of an engraving, 18% (the ticket's is 16%, and smaller). It is seen
         across the heading, between the posters, in a place a shelf has to spare, and where a row ends (the
         finial's old room is a window onto it). Where there is a mouse it turns, once in four minutes (and
         stands still for anyone who asks for less motion); on a phone it stands still — the reason is with
         its rule. It is drawn in a layer of its own (.fs-shelf-wm) that covers the card
         and cuts ITSELF to the card's shape: the card clips nothing, so its row still runs off the screen
         and a tapped poster still pops across its edge. That layer also carries the STUB's wash — the
         shelf's own tint, whole at the card's top and gone by 60px, as the ticket's stub is tinted.
         (TRIED AND NOT KEPT: a second, smaller rosette off the opposite corner. It lies under the first
         poster — an arc in the card's foot is all of it that shows — and the hub behind the shelf's tag
         instead of at the corner, which made a white disc of the rosette's eye: an object again.)
     2 · THE PERFORATION. The heading is the ticket's stub: a dashed line under it from edge to edge, and a
         half-round notch at each end of that line where the card has an end (below 980px it runs off the
         screen: one notch). A notch is filled with the page's own colour and carries the card's edge round.
     3 · THE HAIRLINE. A fine gold line just inside the card's edge, the way a ticket is printed.
     4 · THE STOCK. The card has a THICKNESS and stands off the page, and what is on it is pressed into it or
         lies on it: see "3D" and THE PRINTS below.
   Nothing here is a control or says a word. The heading's words stand on the cream as they did: where a
   line of the engraving passes under a letter, the ground there is at most a quarter the shelf's colour
   (the wash and the line together) — which leaves a shelf's name 11.5:1 or better (it was 16.5) and the
   line under it 4.7:1 or better (it was 6.4); a test holds the sums. And the tag's plate is solid cream
   under its tint, so no line of the engraving runs behind its letters at all. */
/* 3D ("Hero cards still need textured. 3d style" — the owner, the same evening; and LIGHT is the default, so
   it is judged on cream first, where a cream card has no colour to stand off with: its depth is all edge and
   shadow). A card is a piece of STOCK with a thickness, as the sign-in ticket is: a lit top edge and a
   shaded foot inside it, three steps of darker cream under it (its side, seen from a little above), a tight
   contact shadow and a long soft one. --tk-side is the card's own; --tk-drop is the shadow it casts, which
   the dark page says again in black. All of it is cast only while the shelves stand. */
.fs-shelf{isolation:isolate;--rr:17px;--tk-side:inset 0 1px 0 #fff,inset 0 -1px 0 rgba(126,94,19,.16),0 1px 0 #EDE6D2,0 2px 0 #E1D9C1,0 3px 0 #D3CAB0;--tk-drop:0 4px 5px rgba(20,32,26,.2),0 16px 26px -16px rgba(20,32,26,.3),0 38px 56px -38px rgba(20,32,26,.42);}
@media(max-width:420px){.fs-shelf{--rr:13px;}}
.fs-shelves:not(.throw) .fs-shelf{box-shadow:var(--tk-side),var(--tk-drop);}
[dir=rtl] .fs-shelf::before{left:auto;right:0;border-radius:4px 0 0 4px;}
.fs-shelf-wm{position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;pointer-events:none;background:linear-gradient(180deg,var(--shelf-soft),rgba(255,255,255,0) 60px);transition:opacity .3s ease;}
@keyframes fsWmTurn{from{transform:translate(var(--wx),-50%) rotate(0deg)}to{transform:translate(var(--wx),-50%) rotate(360deg)}}
/* (drawn THROUGH the rosette — a mask — so it takes the shelf's colour; where a browser cannot mask, nothing is
   drawn. PRESSED INTO the stock, not printed on it: the line in the shelf's colour, and the same line again in
   white a pixel down and along — the far lip of a groove, catching the light. It turns only where there is a
   mouse: on a phone two such layers a card, each larger than the card, would be composited on every frame of
   a scroll; standing still they are painted once, with the paper.) */
@supports ((-webkit-mask-image:none) or (mask-image:none)){
  .fs-shelf-wm::before,.fs-shelf-wm::after{content:"";position:absolute;--wx:50%;top:0;right:0;height:140%;aspect-ratio:1;transform:translate(var(--wx),-50%);-webkit-mask:url(/gstyle-rosette.svg) center/contain no-repeat;mask:url(/gstyle-rosette.svg) center/contain no-repeat;}
  .fs-shelf-wm::before{background:var(--shelf);opacity:.18;}
  .fs-shelf-wm::after{z-index:-1;margin:1px -1px 0 0;background:#fff;opacity:.9;}
  [dir=rtl] .fs-shelf-wm::before,[dir=rtl] .fs-shelf-wm::after{--wx:-50%;right:auto;left:0;}
  [dir=rtl] .fs-shelf-wm::after{margin:1px 0 0 1px;}
  @media(min-width:980px){.fs-shelf-wm::before,.fs-shelf-wm::after{height:160%;}}
  @media(hover:hover) and (pointer:fine){.fs-shelf-wm::before,.fs-shelf-wm::after{animation:fsWmTurn 240s linear infinite;}}
}
/* (the stub: the heading's own box runs from the card's one edge to the other — its words keep their place,
   the tag where the page's gutter is — and the perforation is its foot: cut INTO the stock, a line of light
   under the row of holes; and a notch is a bite out of the card, shaded inside its upper lip) */
.fs-shelf-h{position:relative;margin-block:0 12px;margin-inline:calc(var(--tp) * -1);padding-block:0 11px;padding-inline:calc(var(--tp) + 6px) calc(var(--tp) + 2px + var(--fs-gut));border-bottom:2px dashed rgba(107,79,14,.42);box-shadow:0 1px 0 rgba(255,255,255,.95);}
.fs-shelf-h::before,.fs-shelf-h::after{content:"";position:absolute;bottom:-8px;width:10px;height:18px;box-sizing:border-box;background:var(--paper,#F4F1E6);border:1px solid var(--line,#E4DFCF);box-shadow:inset 0 2px 2px -1px rgba(20,32,26,.3);pointer-events:none;}
.fs-shelf-h::before{inset-inline-start:-1px;border-inline-start:0;border-start-end-radius:9px;border-end-end-radius:9px;}
.fs-shelf-h::after{inset-inline-end:-1px;border-inline-end:0;border-start-start-radius:9px;border-end-start-radius:9px;}
@media(max-width:979px){.fs-shelf-h::after{content:none;}}
.fs-shelf-tag{background:linear-gradient(var(--shelf-soft),var(--shelf-soft)),#FFFEFA;}
.fs-shelf::after{content:"";position:absolute;z-index:-1;inset:5px;border:1px solid rgba(176,133,38,.38);border-radius:var(--rr);pointer-events:none;transition:opacity .3s ease;}
@media(max-width:979px){.fs-shelf::after{inset-inline-end:0;border-inline-end:0;border-start-end-radius:0;border-end-end-radius:0;}}
/* (a ticket falls away with its shelf — the page's own rule takes the card, its bar and its stub) */
.fs-shelves.throw .fs-shelf::after,.fs-shelves.throw .fs-shelf-wm{opacity:0;}
/* THE PRINTS. A poster in a shelf is a physical print lying on the card: the same two steps of stock under it
   and a deeper shadow; over its picture a thin lit bevel (light along its top and near side, shade along its
   foot) and a sheen falling across its upper corner; and it LIFTS a little under a pointer or a finger —
   moved and re-shadowed only, so nothing beside it shifts. No blur, no filter: a row of them still scrolls as
   one painted strip. (The poster that flies when a format is entered keeps its own, stronger rules.) */
.fs-shelf .fs-fmt{box-shadow:0 1px 0 #EDE7D6,0 2px 0 #DDD6C0,0 3px 4px rgba(20,32,26,.2),0 12px 18px -12px rgba(20,32,26,.36);}
.fs-shelf .fs-fmt::after{content:"";position:absolute;inset:0;z-index:3;border-radius:inherit;pointer-events:none;background:linear-gradient(118deg,rgba(255,255,255,.2),rgba(255,255,255,.05) 24%,rgba(255,255,255,0) 42%);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 1px 0 0 rgba(255,255,255,.22),inset 0 -1px 0 rgba(20,32,26,.16);}
@media(hover:hover){.fs-shelf .fs-fmt:hover{transform:translateY(-4px);box-shadow:0 1px 0 #EDE7D6,0 2px 0 #DDD6C0,0 7px 9px -2px rgba(20,32,26,.22),0 18px 22px -14px rgba(20,32,26,.44);}}
.fs-shelf .fs-fmt:active{transform:translateY(-2px);box-shadow:0 1px 0 #EDE7D6,0 2px 0 #DDD6C0,0 5px 7px -2px rgba(20,32,26,.22),0 15px 20px -13px rgba(20,32,26,.4);}
@media(prefers-reduced-motion:reduce){
  .fs-shelf-wm::before,.fs-shelf-wm::after{animation:none;}
  .fs-shelf-wm,.fs-shelf::after{transition:none;}
  .fs-shelf .fs-fmt,.fs-shelf .fs-fmt:hover,.fs-shelf .fs-fmt:active{transition:none;transform:none;}
}
`;

/* A WIDE SCREEN'S ARROWS — a shelf that runs on past its fourth poster, said to a mouse (2026-11-25).
 *
 * The genres became movie categories (the owner: "Our genres need to be movie categories (drama, horror,
 * comedy, etch)") and two shelves now hold nine and eleven posters. A phone swipes and a trackpad slides, but a
 * mouse wheel scrolls the PAGE: a laptop with a mouse had the thin gold bar alone to reach the Fantasy Film.
 * So where there is a mouse and room for four, a shelf that runs on has a round arrow at each end, over its
 * pictures' middle: one click moves it four posters. An arrow is there only while the row can go that way.
 *
 * They are for the mouse only, and add nothing anyone else must step through: hidden from a screen reader and
 * out of the Tab order (Tab already walks every poster, and the browser brings each into view), absent on a
 * touch screen and below 980px. The page tells them where the pictures' middle is (--go-y) and which way a
 * row can still go (data-moved, data-end) — FilmStudio's "A WIDE SCREEN'S ARROWS" effect. They sit on the
 * cream card in both themes, so they are cream in both. A click is the only thing that moves a row: never by
 * itself, and with no glide for anyone who asks for less motion. */
const FS_SHELF_GO = `
.fs-shelf-arrow{display:none;}
@media(min-width:980px) and (hover:hover) and (pointer:fine){
  .fs-shelf-arrow{display:grid;place-items:center;position:absolute;z-index:5;top:var(--go-y,50%);width:46px;height:46px;margin-top:-23px;border-radius:50%;cursor:pointer;color:#14201A;background:#FFFEFA;border:1px solid rgba(176,133,38,.55);box-shadow:0 1px 0 #fff inset,0 6px 16px -6px rgba(20,32,26,.45),0 2px 4px rgba(20,32,26,.18);transition:opacity .2s ease,transform .2s ease,background .2s ease;}
  .fs-shelf-arrow svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
  .fs-shelf-arrow.is-back{inset-inline-start:2px;}
  .fs-shelf-arrow.is-on{inset-inline-end:2px;}
  [dir=rtl] .fs-shelf-arrow svg{transform:scaleX(-1);}
  .fs-shelf-arrow:hover{background:#fff;transform:scale(1.07);}
  .fs-shelf-arrow:active{transform:scale(.96);}
  .fs-shelf:not([data-moved]) .fs-shelf-arrow.is-back,.fs-shelf[data-end] .fs-shelf-arrow.is-on,.fs-shelves.throw .fs-shelf-arrow{opacity:0;pointer-events:none;}
}
@media(prefers-reduced-motion:reduce){.fs-shelf-arrow,.fs-shelf-arrow:hover,.fs-shelf-arrow:active{transition:none;transform:none;}}
`;

/* THE THEATER — the Movie Maker as a dark movie theater.
 *
 * The sign-in screens became a cinema's lobby (components/AuthLobby.tsx), and the owner, 2026-11-24:
 *   "I'm really fond of that dark style screen"
 *   "the Admit one light cream card over the dark is extremely attractive bro"
 *   "i typed money theater but really meant to say movie theater - but we can extend it to the film section
 *    and if we like it we move futher. I think we still need some gold spinners in there for asthetic"
 * So the lobby's dark comes inside — to THIS section and no other (not the cast page, not the Archive).
 * Then, the same day: "dark mode toggle in setting but keeep it light" — then, once he had seen the two
 * lights side by side: "Make dark default" — and then, that evening: "Light mode as the default - dark mode
 * as option". So LIGHT IS THE DEFAULT and the dark is a member's choice (lib/theme.ts), and this is the
 * Movie Maker's DARK theme, the option: FilmStudio mounts this stylesheet
 * — and puts .fs-theater on its root — only when useTheme() says "dark". In the light theme the page is the
 * cream page it was; what both themes share (the posters in rows, the page's own gold rosettes) is in the
 * page's stylesheet, FS_STYLE.
 *
 * What he loves is LIGHT CREAM CARDS OVER THE DARK, so nothing a member works in is repainted: the idea box,
 * the step cards and their pickers, the storyboard's scene cards and drawers, the cast stage, Generate, every
 * dialog — each is the cream card it was, with its own ink. This stylesheet paints what is BETWEEN and AROUND
 * them:
 *
 *   THE ROOM     the shell's page and header go dark — a DEEP GREEN, not the first lobby's brown ("maybe we
 *                do a dark green background instead of the brown"): near-black green, a lighter green
 *                where the light falls, the lobby's gold #E7C879 — and a phone's tab bar with them.
 *                (These rules are the SHELL's, so they live where a second dark page can share them:
 *                lib/theater-shell.ts, THEATER_SHELL_CSS — mounted with this sheet, ahead of it.)
 *   THE SCREEN   the hero and a format's banner get a thin gold edge
 *   THE SHELVES  each shelf is the LIGHT theme's own cream card — a ticket: engraved, perforated, see THE
 *                TICKET in the page's stylesheet — laid on the dark the way the sign-in ticket is: a gold
 *                hairline edge, a deep doubled shadow, its notches showing the dark page, and nothing in it
 *                repainted. They were deep green "poster cases" first; he looked and said: "these cards
 *                even in dark should take on the lighter theme overlay like login right? To make it flow".
 *   THE TICKETS  "Next episode" cards are cream tickets with a perforation, under a sign-painted heading
 *   THE GOLD     the shell's own two great rosettes, behind the page, in the gold cut (as in the lobby);
 *                the page's own rosettes and engravings are in both themes, and are not touched here
 *
 * SCOPE. Every rule in THIS sheet starts with .fs-theater (the class this route's root carries in the dark
 * theme only), so it can style nothing else even if it were left on the page. The shell's rules (html,
 * body, .wb …) have no such anchor — they work the way the lobby's do: lib/theater-shell.ts is mounted by
 * this route's component, with this sheet, only in the dark theme, and unmounted with it; web.tsx knows
 * nothing of either. tests/film-theater.test.ts holds all of that.
 *
 * Nothing here changes what a control does, adds a word, or asks for a file other than the rosette. */
const FS_THEATER = `
/* (THE ROOM — the shell's page, its header and a phone's tab bar gone dark — is lib/theater-shell.ts, mounted
   ahead of this sheet in the same <style>. Every rule below is the PAGE's, and starts with .fs-theater.) */

/* (the Horror hub's studio panel shows the page through in the light; in the dark it keeps a plain pale panel, its words being ink) */
.fs-theater .fh.is-v2.hv-look-tile .fh-room{background:#F7F0DE;}

/* ---- THE SCREEN: the hero, and a format's own banner — a thin gold edge. (The hero is the page's own deep
   green band, and the shade its words stand on is the page's own: neither is repainted.) ---- */
.fs-theater .fs-head{box-shadow:0 0 0 1px rgba(231,200,121,.45),0 0 0 6px rgba(231,200,121,.07),0 34px 64px -34px #000,0 0 110px -34px rgba(231,200,121,.3);}
.fs-theater .fs-head-copy b em{color:#E7C879;}
.fs-theater .fs-head-tag{border-color:rgba(231,200,121,.5);}
.fs-theater .fs-head-tag:hover{border-color:#E7C879;}
/* (on a phone that tag is 28 tall: 44 to the finger) */
@media(max-width:640px){.fs-theater .fs-head-tag::after{content:"";position:absolute;inset:-8px -4px;}}
.fs-theater .fs-hero{box-shadow:0 0 0 1px rgba(231,200,121,.45),0 24px 44px -28px #000;}
.fs-theater .fs-hero-back{border-color:rgba(231,200,121,.45);}
.fs-theater .fs-v2b .fs-hero{box-shadow:none;}
.fs-theater .fs-v2b .fs-hero-ttl{color:#F7F0DE;}
.fs-theater .fs-v2b .fs-hero-sub{color:#D8CFBA;}

/* (the page's own rosettes — the one inside the hero, and the one ENGRAVED in every shelf — are in BOTH
   themes: see THE GOLD and THE TICKET in the page's stylesheet. Nothing of them is changed here.) */

/* ---- THE TICKETS: a kept music video, and Next episode ---- */
.fs-theater .mm-kept{box-shadow:0 0 0 1px rgba(231,200,121,.5);}
.fs-theater .fs-eps-h{color:#E7C879;font-size:12px;letter-spacing:.24em;text-transform:uppercase;text-shadow:0 0 14px rgba(231,200,121,.5);}
[dir=rtl] .fs-theater .fs-eps-h{letter-spacing:0;font-size:13.5px;}
.fs-theater .fs-ep-card{border-color:rgba(231,200,121,.7);background:linear-gradient(176deg,#FFFDF7,#F7F0DE);}
.fs-theater .fs-ep-card:hover{border-color:#E7C879;}
/* (the perforation between a ticket's picture and its words) */
.fs-theater .fs-ep-txt{align-self:stretch;justify-content:center;padding-inline-start:10px;border-inline-start:2px dashed rgba(107,79,14,.42);}

/* ---- THE SHELVES: light cards on the dark page, as the sign-in ticket is ----
   They were deep green "poster cases" at first, and the owner, 2026-11-24, with the Films shelf beside the
   sign-in ticket: "Now buddy, these cards even in dark should take on the lighter theme overlay like login
   right? To make it flow". So a shelf here IS the light theme's shelf card, and nothing of it is repainted:
   its cream ground, its ink title and grey line, its coloured bar and tag, its poster cards — and what makes
   it a ticket (THE TICKET, in the page's stylesheet): its engraving, its perforation, its printed hairline.
   It only gets what a cream card needs to sit on a dark page, the way the sign-in ticket has it — a gold
   hairline for an edge (the card's own 1px border in the lobby's gold, the dark showing under it rather than
   the cream) and a deep, doubled shadow.
   The edge is said by a rule of TWO classes, so the page's own rule for a shelf falling away (three) still
   takes it. The shadow is only NAMED here (--tk-drop: a contact shadow, a near one and the ticket's long one,
   in black): the page's own rule casts it, with the card's own thickness, and only while the shelves stand —
   so nothing of a card is left as a poster flies. */
.fs-theater .fs-shelf{border-color:rgba(231,200,121,.6);background-clip:padding-box;--tk-drop:0 4px 6px rgba(0,0,0,.5),0 14px 26px -16px rgba(0,0,0,.55),0 34px 60px -30px #000;}
/* (a notch is a bite out of the card: THIS page's dark fills it, and the card's gold edge goes round it) */
.fs-theater .fs-shelf-h::before,.fs-theater .fs-shelf-h::after{background:#0A1C13;border-color:rgba(231,200,121,.6);}
/* (the poster that flies when a format is entered crosses the dark page: a ring of gold — its own shadow is dark on dark) */
.fs-theater .fs-fmtgrid.throw .fs-fmt.zoom{box-shadow:0 0 0 2px #E7C879,0 24px 40px -20px #000;}

/* ---- THE WORKBENCH: the cream cards are kept; what stands between them reads on the dark ---- */
.fs-theater .mm-hint{color:#D8CFBA;}
/* (the two big sheets get the ticket's gold edge; nothing inside them is touched) */
.fs-theater .mm-topic,.fs-theater .fs-card:not(.fs-go-card){box-shadow:0 0 0 1px rgba(231,200,121,.5),0 22px 40px -28px #000;}
/* the Music Video lays three things straight on the page: the song's title, an error, the storyboard's note */
.fs-theater .mm > .mm-preview .fs-treat{border-top-color:rgba(231,200,121,.3);}
.fs-theater .mm > .mm-preview .fs-treat-ttl{color:#FFFDF7;}
.fs-theater .mm > .mm-preview .fs-treat-mood{color:#D8CFBA;}
.fs-theater .mm > .fs-err{color:#FFB4A6;}
.fs-theater .mm > .mm-storyboard > .mm-sb-head{color:#D8CFBA;}

/* ---- a ring that is seen on the dark (a poster stands on its shelf's cream card: it keeps the shell's green ring) ---- */
.fs-theater .fs-ep-card:focus-visible,.fs-theater .fs-head-tag:focus-visible,.fs-theater .fs-hero-back:focus-visible{outline:2px solid #E7C879;outline-offset:2px;}
/* (less motion: this sheet moves nothing. The room's two rosettes are stopped by the shell and again by
   lib/theater-shell.ts; the page's own rosettes and engravings by the page's stylesheet.) */
`;
