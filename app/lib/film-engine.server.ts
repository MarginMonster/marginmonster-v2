// The long-form FILM engine — EasyMode's premium "serious filmmaker" tier.
//
// A generalization of faceless-video.server.ts: instead of cheap Ken-Burns
// STILLS, each scene is a real AI i2v CLIP (the quality upgrade the owner asked
// for — "high budget, not cheap"). One engine, many TEMPLATES:
//   musicvideo — sung/instrumental track + beat-synced visual scenes   (Film tab)
//   kidstv     — bright preschool cartoon, recurring characters  (Film tab)
//   movie      — Dhar Mann-style NARRATED dramatic short + moral       (Film tab)
//   skit       — funny product skit, real product pin-sharp            (marketing flow)
//   youtube    — long-form narrative                                   (planned)
//
// Consistency is handled per template:
//   • recurring-character templates (kidstv, movie) → a one-time CAST reference
//     image every scene seed is conditioned on (renderStyledSeed) + a cast bible.
//   • product templates (skit) → the real PRODUCT photo takes the image-
//     conditioning slot so it stays pin-sharp, + a product-truth clause.
//   • narrated templates (movie) → a narrator VOICEOVER reads the per-scene
//     narration lines; the VO is the primary audio, music ducked under. (True
//     character DIALOGUE is the planned next upgrade — the scene-audio fork.)
//
// PRICING: the Film-tab templates are METERED by scene count (plan-config:
// estimateFilmTokens) — the SAME pure function quotes and charges. The marketing
// Skit is charged a FLAT TOKEN_COST.video (capped at 3 scenes) in its own route.
// Charged up front; the queue's refundPrepaidOnce returns it on terminal failure.
import fs from "node:fs";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "./stock-characters";
import { stockIdOfFace } from "./take-elements";
import { nameTok } from "./character-prompts";
import path from "node:path";
import crypto from "node:crypto";
import { db } from "../db.server";
import { anthropicText } from "./anthropic.server";
// (2026-12-12) a told story never SAYS its chosen creature's catalogue name
import { castUnnamed, personCalled, threatCalled, threatsToUnname, threatUnnamed, unnameThreat } from "./premise-rules";
// (2026-12-12) a told story is as long as its words: the captions are counted, and sent back once when the story runs short
import { ONE_SCENE_STORY, cutToWords, takeToldFit, toldBand, toldCaptionWords, toldFitAsk, toldOff, toldWords } from "./told-length";
import { trimToldLong } from "./told-length";
import { entryWorn, genericWorn, leadRole, noRealOrgs, roleFor, roleOutfit } from "./story-wardrobe";
import { namesSaid, takeToldCaptions, takeToldMatch, toldMatchAsk, toldMatchOn } from "./told-truth";
import { lookWithoutWear, PORTRAIT_LOOK_ASK, realLook, takePortraitLook, toldCastEntry } from "./story-wardrobe";
import { animateCreate, animatePoll, checkpointJob, download, downloadBuffer, ffprobeDuration, repCreate, repPoll, resolveTextFont, runFfmpeg } from "./ugc-ad-pipeline.server";
import { renderCreativeSeed, renderStyledSeed } from "./image-generation.server";
import { SCENE_PROMPT_MAX, SHEET_PROMPT_MAX, VISUAL_STANDS_ALONE, castSheetPrompt, sceneFromSheetPrompt, sceneInWordsPrompt } from "./film-cast-sheet";
import { musicBedToDisk, singToDisk } from "./music-generation.server";
import { CONTENT_LANGS, normalizeContentLang, voiceLangOpts } from "./content-lang";
import { mirrorRender } from "./object-storage.server";
import { trimTitle } from "./text-trim";
import { dropOrgEndorsementPossessive } from "./ad-claims";
import { MV_MAX_SECONDS, SHOT_NOTES, defaultRole, shotSlot, type SceneSeconds, type ShotRole } from "./mv-pace";
import { MAX_COSTARS, MV_PLACE_RULE, singerOf } from "./mv-cast";
import { FEATURE_MIN_SECONDS, defaultFeaturePlan, featureRoles, heardPlan } from "./mv-feature";
import { lyricLinesOf as ownWordLines, spreadLines } from "./mv-own-song";
import { hardBrief, hitsHard, hookOf, songCraft, soundNoteOf, subgenreOf, type PastSong } from "./mv-songcraft";
import { beatLineSeconds, beatPlan, sheetFor, SUNG_LINE_CYCLE } from "./beat-combine";

/** WHAT THEY TYPED MAY BE THE START OF THE SONG ITSELF (the owner, 2027-01-02: "typing a sentence and we add the rest… an intelligent
 *  writing system that will write unique songs based on what's put in"): a hook or a few bars are kept word for word and the song is
 *  built around them; an idea is what the song is about. */
const THEIR_START = ` WHAT THEY TYPED may be an idea — or the start of the song itself: a hook, a first line, a few bars (where they broke lines, " / " stands). Read it both ways before you write. When it reads as words to be sung, those words ARE in the song, word for word and in their spelling and slang: as the hook when they sound like one, else as its opening lines — and every other line is written to belong with them: same voice, same slang, same attitude, never a more polite one. When it reads as an idea, the song is about it and none of its wording need appear. WHEN IN DOUBT THEY ARE LYRICS: only a sentence that plainly talks ABOUT a song or a person from outside ("a song about…", "make it about my brother", "he bakes bread at 4 AM and…") is an idea; anything said in the singer's own mouth — I, me, we, you, y'all, a boast, a taunt, a line that could be shouted back — is sung as typed. Their words outrank every other rule in this brief, including being different from earlier songs: a hook they typed is THE hook even when an earlier song used it. A greeting or a few loose words ("yo what up") are a voice to write in and a line to open on, never the subject: find the song a person who talks like that would make.`;
import { placeRule } from "./mv-places";
import { STUDIO_COSTARS, mvSetOf, studioMicRule, studioRole, studioShotNote, studioVisualRule } from "./mv-set";
import { FILM_ASKED_RULE } from "./mv-film";
import { GOOGLE_LANGS, SONG_LANGS, songLangOf, SHORT_ENGINE_WORDS, SING_RATE, googleLines, googleSings, paceKey, fullSongLines, lineFit, tempoForLines, tempoTable, lyricAsk, lyricFit, lyricWords, pickLyric, sceneWordRange, withoutStageNotes, sceneWordsFor, songEngineFor, songWordsFor, wordsAsLineCount, wordsAsLines } from "./mv-song";
import { SENSE_RULES, sameCar, sameTime, unnamedExtras } from "./mv-sense";
import { MOTION_GENTLE, MOTION_KEEPS_CAST, MOTION_NEGATIVE, fitFilter, fitScenesToSong, sceneSpans } from "./sung-fit";
import { lyricLinesOf, sceneLineTimes } from "./lyric-sync";
import { ORIGINAL_LYRICS_RULE } from "./lyrics-rules";
import { episodeTitle, seriesPageBrief, seriesWriterBrief, type SeriesBrief } from "./film-series";
import { LINE_WORDS_MAX, LINE_WORDS_SHORT, fitAsk, growAsk, linesTooLong, linesTooShort, saidWords, takeLonger, takeRewrites } from "./dialogue-fit";
import { TOLD_NO_READOUT, TOLD_ONE_VIEW } from "./natural-lines";
import { LOOKS_SCHEMA, looksAsk, readLooks, type MvLook } from "./mv-looks";
import { LEAN_TREATMENT_SCHEMA, ALSO_PEOPLE, OWN_PEOPLE, leanBriefFrom, leanCaption, leanRulesNow, leanShotsKept } from "./lean-brief";
import { keyObjectOf, TOLD_KEY_OBJECT, TOLD_WORDS_HEARD } from "./natural-lines";
import { noInset } from "./story-picture";
import { noReadout } from "./story-picture";
import { ACTED_HORROR_EVENT, ACTED_STORY_CORE, castLinesAsk, takeCastLines, toldOnePlace, TOLD_NO_CAMERA, TOLD_WARDROBE, TOLD_FILMABLE, TOLD_FOLLOWS, BEHAVE_BY_RELATIONSHIP, CLOCKS_DIGITAL, WARDROBE_FIXED, IDEA_PARTS, PREMISE_HOLDS, DIRECTOR_GENIUS, castHeld, FIGURE_PRESENT, FREE_LINES, NO_FLAT_TONE, NOTHING_READ, ONE_ACTION, VIEWER_FOLLOWS, PAYOFF_LANDS, SEEN_PLAINLY, STAGING_FIELD, secondsBudget, talkLikePeople } from "./natural-lines";
import { unflat } from "./lean-scenes";
import { speakerKey, takeSeen, unseenAsk, unseenLines } from "./dialogue-cast";
// (2026-11-24) a told story's places: a scene set at one says so in its own words
import { WHAT_FRIGHTENS, fillPlaceMarks, inheritPlaces, keepGuess, mainMarkOf, noCameraLook, pickedPlaceIn, placeNamed, placesAsk, takePlaces } from "./story-picture";
// PROPS & MOVES (2026-11-26, SPEC-S16): what a told story's characters always have, their moves — and nobody else's character
import { ORIGINAL_CAST, castMoves, dealMarkThings, franchiseIn, markForFormat, markLead, markOf, markWriter, normalizeCastEntry, peelMark, scrubFranchise, setMarkIn, withMark } from "./character-mark";
import { castEntry, sameCharacter } from "./story-picture";
import { HORROR_CLASSIC, HORROR_FAMILIAR, HORROR_GORE, HORROR_SAFETY, HORROR_SCARES, HORROR_SCARES_STILL, IDEA_CHECK, IDEA_CHECK_PLAIN, IDEA_MAX, PREMISE_WINS, PREMISE_WINS_PLAIN, REAL_WORLD, REAL_WORLD_PLAIN, STORY_SAFETY, STORY_SAFETY_PLAIN, chosenThreat, frightens } from "./premise-rules";
import { DRAMA_BRIEF, GENRE_FILMS, backdropsOf, genreLook, genreTemplate, nudgeFor, startLine, worldFor, FANTASY_TODAY } from "./film-genres";
// (2026-11-26) the anime maker: six drawn styles, each a told template of its own
import { ANIME_STYLES, DRAWN_WORLD, animeBrief, animeTemplate } from "./anime-styles";
import { tellerVisual } from "./character-series";
import { planShots, shotInWords, shotListBrief } from "./story-shots";
import { dealFresh, freshBrief, freshKeys, namesToAvoid, usedBefore, type Fresh, type Used } from "./story-variety";
// (2026-11-24) an acted film: every shot is something that HAPPENS, and the camera is dealt, not written
// THE FILM'S GRAMMAR (acted-grammar.ts, 2026-12-01): beats, the button, a horror film's restraint, two to a place
import { MAX_FILM_PEOPLE, capCast, grammarBrief, grammarFor, pairsPart, pairsPlan, tidyBeats } from "./acted-grammar";
// THE FIRST FILM, WATCHED (2026-12-01 — acted-grammar.ts, items 2–6 and 12): what its review adds to an acted brief
import { FIGURE_PLAN, PLAN_SEEN, SOLO_PLAN, grammarOn, noFigure, reviewBrief, soloScene, soloSceneOf, tidyReview, withReview } from "./acted-grammar";
import { FIGURE_EARLY_SHOTS, figureShownEarly, namedFigure } from "./acted-grammar";
import { figureInScript, figureTwo, partsFigure } from "./acted-grammar";
import { ENDS_PLAN, ideaAnimal, namesOnce, ownAnimal } from "./acted-grammar";
import { figureFromStart } from "./acted-grammar";
// A FILM WRITTEN IN PARTS IS TOLD — AND HELD — AS ONE (2026-12-01, the thirteen-shot nurse film): what each scene owns, the
// plan's ending place, and R2–R5 checked on the whole script, whichever way it was written
import { PLAN_FIGURE_SEEN, animalEntry, endsMoved, endsScene, entryName, figureEarlyScene, figureEntryOf, heldAsk, heldFaults, ideaAnimalFeared, planEndsAsk, planEndsAway, planEndsHere, setUpOf, shotAsSaid, takeHeld, threatPlaceFor, threatPlacesIn } from "./acted-grammar";
import { storySize } from "./film-length";
// (the writer lab, round 3: every SCENE of a long film is told its size, the idea's rule and where a line may point; the plan's
//  one-alone scene may share its place with the next; somebody the idea has only as dead is no figure)
import { ideaInThisScene, otherComesIn, planFigureHeld, pointsOnlyHere } from "./acted-grammar";
// THE LIVE LAB, READ AS A VIEWER — ROUND 5 (2026-12-02, acted-grammar.ts; ACTED_SCRIPT_TRUTH=off: none of it): the idea's own figure
// cast from the plan's own words, the opening hold, the inserts the idea is owed, nobody in an insert, every hour agreeing, a line
// that points at what its picture shows, a question asked, a line true to its picture
import { LINE_NEVER_DENIES, clockAtTurn, hoursAgree, insertsOwned, personInserts, planFigureCast, questionsAsked, scriptTruthOn, timesHeld, turnOf } from "./acted-grammar";
import { FIGURE_ONE_NAME, castFigureNamed, figureNameOn, figureRenamed, figureUnglued } from "./acted-grammar";
// (round 6: nobody arrives twice, nothing is said twice — heldFaults' `once`)
import { arriveOnceOn } from "./acted-grammar";
// (round 5's repair: a horror film's wordless shot 1 is its opening hold, in code)
import { openingHold } from "./acted-grammar";
// ROUND 6c (acted-grammar.ts — each behind its own switch): the held checks that are no genre's own for EVERY acted genre
// (ACTED_EVERY_GENRE), the film as long as was asked (ACTED_COUNT_HELD), a place said by its name (ACTED_PLACE_SHORT), an act set
// where its words put the two (ACTED_PLAN_PLACE) — and a WHERE cut whole (film-length.ts → whereCut, ACTED_WHERE_WORDS)
import { everyGenreOn, placeLineShort, planPlaceByWords } from "./acted-grammar";
// ROUND 14 (acted-grammar.ts → bedSaidOnce; ACTED_BED_ONCE=off: every VISUAL as written): the eleventh film, "The Woman Who Wouldn't
// Blink" (2026-12-05), had "the empty bed in bed nine" in seven shots — a bed is said once, in code, with no ask
import { bedSaidOnce } from "./acted-grammar";
// (…and round 6b's free place-by-words fix for every acted genre, not horror's alone — the repair of round 6c; the log says only
//  what each switch checked)
import { absentUnnamedOn, countHeldOn, exitSeenOn, placeByWords, placeWordsOn, positionsHeldOn, propsHeldOn } from "./acted-grammar";
// ROUND 11 (acted-grammar.ts → noteFaults, calledFaults — inside heldFaults' `every`, each behind its own switch): a note the film
// finds is read (ACTED_NOTE_READ), and a line never answers a call nobody made (ACTED_CALL_HEARD) — the log says what was checked
import { callHeardOn, noteReadOn } from "./acted-grammar";
// ROUND 14 (acted-grammar.ts → noteUnread, noteStillUnread — ACTED_NOTE_TOLD): the scene of a long film that BEGINS with a found
// note nobody has read out is told so, last of its rules — its FIRST line reads it. The eleventh film, "The Woman Who Wouldn't
// Blink" (2026-12-05): its note was shown close in the last shot of scene 2, and scene 3, another answer, read it in its third line
import { noteStillUnread, noteUnread } from "./acted-grammar";
// ROUND 13 — 1b: a horror script's stock actor is not written as the joker (castPlain — ACTED_CAST_PLAIN); the roster's own looks
import { castPlain } from "./acted-grammar";
// THE SHOT GATE'S WRITER RULES (acted-grammar.ts → simpleRules, simpleFaults, simpleBrief — each behind its own switch): the twelfth
// film, "The Pillow's Secret" (2026-12-05), asked Kling for 20 events inside takes and got 1 — a hold walks nobody (ACTED_STILL_HOLDS),
// a thing is in its place's first shot (ACTED_PLACED), an arrival is a cut and a going is said (ACTED_ON_A_CUT), the reveal's spot is
// seen empty first (ACTED_REVEAL_SET), no screen or radio carries the news (ACTED_NEWS_SAID) — in the ONE held rewrite; and a horror
// line is two short sentences (ACTED_TWO_SENTENCES)
import { simpleBrief, simpleRules, stillHoldsOn, twoSentencesOn } from "./acted-grammar";
import { AVATARS } from "./avatars";
import { PLACE_WORDS_MAX, whereCut } from "./film-length";
// THE SIXTH FILM'S WORDS (2026-12-01 — acted-grammar.ts): names said whole and never a long one as an address (ACTED_NAME_FORMS),
// the film's length counted as it is cut and held to its slider (ACTED_LENGTH_FIT), and an unseen voice never in a cast member's
// mouth (ACTED_UNSEEN_VOICE)
import { UNSEEN_VOICE, filmSeconds, fitBeatSecs, lengthFitBrief, lengthFitOn, nameFormsOn, shorterAsk, shorterPick, takeShorter, unseenVoiceOn, writtenSeconds } from "./acted-grammar";
import { sceneSize } from "./film-length";
import { AGES_FIT_RELATION, AGE_RULES, CAMERA_IS_DEALT, DONE_STAYS_DONE, HEARD_BEFORE_SAID, LINE_IN_EVERY_SHOT, LINE_IN_EVERY_SHOT_BUT_THE_LAST, ONE_TAKE, SEEN_AT_THE_END, SEEN_WHEN_SEEN, TWO_ALWAYS, ageAsk, ageOf, castAgeProblem, eventIdeas, happensBrief, ownTitle, repairAges, storyThreat, takeAgeFix, titleAsk, wordless, SOME_SHOTS_SILENT, HEARD_BEFORE_SAID_PLAIN, DONE_STAYS_DONE_PLAIN, FIGURE_AT_THE_END, FIGURE_SEEN, figureGenre } from "./acted-staging";
// (2026-11-25) films up to five minutes: one limit for every story format, and a long script written in parts
import { clampShots, filmPlaces, maxShots, minShots, partBrief, planBrief, planSchema, scriptParts, takePlan, type FilmPlan, type FilmWay } from "./film-length";

const RENDERS = () => path.join(process.cwd(), "data", "renders");
/** The comedy sketch room (comedy-room.ts): on unless SKETCH_ROOM=off. */
const SKETCH_ROOM_ON = (): boolean => String(process.env.SKETCH_ROOM ?? "").trim().toLowerCase() !== "off";
// i2v clips routinely run a few minutes on fal/Replicate; give each a generous
// ceiling so a slow-but-successful render is never thrown away (and re-billed).
const CLIP_POLL_MS = 8 * 60_000;
const CLIP_SECONDS = 5; // the default i2v clip length; total video ≈ scenes × this
// A trustworthy MiniMax narrator voice (same pool faceless uses).
const NARRATOR_VOICE = "English_Trustworth_Man";

// Product-fidelity clause (mirrors video-generation's productTruth) — woven into
// the seed + motion prompts for product templates so an i2v model can't melt a
// label or morph the product as the scene animates.
const PRODUCT_TRUTH =
  " The product must stay EXACTLY as in the reference photo — same shape, proportions," +
  " colours, materials, logos and every printed word and number, unchanged and legible." +
  " Never redraw, relabel, recolour or resize it; invent no on-product text of your own.";

// ---- Templates --------------------------------------------------------------
export interface FilmTemplate {
  key: string;
  name: string;
  /** How the treatment writer is briefed. */
  brief: string;
  /** Per-scene visual hint appended to the writer's instruction + the seed/motion prompts. */
  sceneHint: string;
  /** How the PEOPLE in a picture look, where the format has a say. A cast drawn from smiling portraits
   *  smiles: both horror films made on 2026-11-22 opened with someone grinning through a frightened
   *  line (the acted one) or pushing a mop through a haunted theatre beaming (the narrated one). */
  faceMood?: string;
  /** The genre's world is its own, not today's (Fantasy — film-genres.ts → GenreFilm.ownWorld): its writer is
   *  not told "IT IS TODAY'S REAL WORLD … no castle, no cottage" (premise-rules.ts → REAL_WORLD). */
  ownWorld?: boolean;
  /** THE TEMPLATE'S PICTURES ARE DRAWN — an anime style (anime-styles.ts → animeTemplate), never photographed: every
   *  picture of it is told so first (narrated-story.server.ts → `safe`), and its writer is told so after REAL_WORLD
   *  (DRAWN_WORLD). Told only: an acted film is welded to photographs or a 3D cartoon, and is never offered one. */
  drawn?: boolean;
  /** Music mood the track generator falls back to. */
  musicHint: string;
  defaultScenes: number;
  minScenes: number;
  /** The most scenes it has. EVERY ACTED FORMAT's is ACTED_MAX_SHOTS (below) — five minutes — and a format
   *  derived from one of them inherits it; the engines hold a film to it through filmShots(), whatever a
   *  template says here. A sung format keeps its own (a music video is two minutes of song). */
  maxScenes: number;
  /** Burn the per-scene caption line over its clip (lyrics / narration / hook). */
  captions: boolean;
  /** Recurring-character template: the treatment yields a CAST bible and… */
  castBible?: boolean;
  /** …each scene seed is conditioned on a one-time cast reference image. */
  referenceSeed?: boolean;
  /** Enforce wholesome, G-rated content in the treatment + seed/motion prompts. */
  childSafe?: boolean;
  /** Requires a real product (title + photo); scenes are conditioned on the
   *  product photo so it stays pin-sharp (product-fidelity compositing). */
  needsProduct?: boolean;
  /** Narrated template (Dhar Mann short film): a narrator voiceover reads the
   *  per-scene narration lines; VO is the primary audio, music ducked under. */
  narrated?: boolean;
  /** Musical template (music video, kids cartoon): generate a SUNG song from the
   *  scene lyric lines (reuses the Anthem singing engine) and use it as the audio. */
  sung?: boolean;
  /** Dialogue template (Test Movie): the script writes CHARACTER DIALOGUE and each
   *  scene is a Veo clip where the character SPEAKS it, chained last-frame to next.
   *  Routed to a SEPARATE engine (generateTestMovie) — generateFilm never sees it,
   *  so the main pipeline is untouched. */
  dialogue?: boolean;
  /** Render the dialogue pipeline in CARTOON style (kids cartoon) instead of
   *  photoreal — the two-shot master + clip prompts swap to 3D-animated. */
  cartoon?: boolean;
  /** The characters SING their lines (music video) instead of speaking them —
   *  the clip + voice prompts ask for lip-synced singing with a melody. */
  sing?: boolean;
  /** LIP-SYNC MUSIC VIDEO (adult Music Video): a FULL ~2-min genre song (one
   *  coherent minimax track), ONE consistent artist, and OmniHuman lip-syncs the
   *  artist to the song across several settings. Routed to generateMusicVideo —
   *  a dedicated engine; generateFilm never sees it. Picks a GENRE (see GENRES). */
  lipSyncSinger?: boolean;
  /** Whether this template is wired end-to-end on the FILM TAB (route offers
   *  these). Skit lives in the marketing flow instead, so it is false here. */
  live: boolean;
}

/** Music-video GENRES — each maps to the sung-song STYLE (fed to minimax) and a
 *  VISUAL VIBE (fed to the artist + scene seeds). The user picks one per video;
 *  the picker on the Film tab offers these. Keys are stable; labels are shown. */
// `perform` = HOW the artist carries themselves on camera, matched to the genre's EMOTION. Without
// it the motion prompt defaulted to "raps with high energy," which turned a warm country song into
// rap-aggression (snarling, repeated fist-pumps). Drives the hero, the seed expression and the i2v.
export const GENRES: Record<string, { label: string; song: string; look: string; perform: string }> = {
  rap:    { label: "Rap / Hip-Hop", song: "hard-hitting modern hip-hop / rap, punchy 808 bass, crisp trap hi-hats, rhythmic confident rapped vocals with attitude", look: "a real hip-hop music video — the whole crew outside a brick house with a parked car, a mansion pool in daylight, a barbershop, a car meet in a parking lot at dusk, a school basketball gym, a rooftop with friends; sharp streetwear; filmed with pride, never a 'poverty' setting", perform: "raps to camera with confident, charismatic swagger — relaxed rhythmic head nods and easy natural hand gestures to the beat, cool and self-assured" },
  pop:    { label: "Pop / Dance", song: "catchy mainstream pop / dance-pop with an EDM drop, bright synths, four-on-the-floor beat, big sing-along chorus, polished radio vocals", look: "a real pop music video — a supermarket aisle, a laundromat, a diner, a school gym, a rooftop with friends, a plain single-colour built set with dancers; colourful everyday fashion; playful, full of movement", perform: "sings to camera with bright, upbeat, joyful charisma — lively and fun, warm and smiling, light rhythmic movement" },
  rock:   { label: "Rock / Punk / Alt", song: "driving alt-rock / punk, distorted electric guitars, live drums, raw energetic vocals with attitude", look: "a real rock music video — a packed small club, a band in a garage, a warehouse full of fans, a backyard show, an empty swimming pool, a desert road; worn denim and leather outfits; raw and sweaty, real amps and cables", perform: "performs to camera with raw, passionate intensity — powerful and into the music but controlled and natural, not forced" },
  rnb:    { label: "R&B / Soul", song: "smooth soulful R&B, warm bass, laid-back percussion, silky emotive vocals and harmonies", look: "a real R&B music video — a lived-in apartment at night, a late diner booth, a hotel corridor, the back seat of a parked car, a rooftop at dusk, a small jazz lounge; elegant real clothes; warm lamps, close and unhurried", perform: "sings to camera with smooth, soulful, intimate emotion — relaxed, expressive and heartfelt, gentle swaying movement" },
  country:{ label: "Country", song: "heartfelt modern country, acoustic and slide guitar, warm storytelling vocals, catchy singalong chorus", look: "a real country music video — a barn dance, a small-town main street, a tailgate by the river, a porch at dusk, a diner counter, a county fair; worn denim and boots outfits; neighbours of every age", perform: "sings to camera with warm, earnest, heartfelt sincerity — relaxed and genuine, a warm friendly expression and gentle natural movement; NOT aggressive, angry, snarling or hyped-up" },
  // THE WORLD'S GENRES (the owner, 2027-01-01: "Dont forget that we are global. So genres right now may be biased towards USA. Add if
  // we missing big ones"). Their places are where such videos are really shot, lived-in and never glossy ("Needs to feel REAL").
  latin:  { label: "Latin / Reggaeton", song: "modern reggaeton and Latin pop, dembow drums, deep round bass, plucked nylon guitar, a melodic rhythmic lead vocal", look: "a real Latin music video — a San Juan side street with friends and a parked car, a Medellín hillside block, a beach kiosk at night, a family party on a patio, a packed small club; lived-in places, real people, colourful everyday fashion", perform: "performs to camera with easy rhythm and heat — hips and shoulders in the groove, relaxed confident hands, a half smile" },
  afro:   { label: "Afrobeats / Amapiano", song: "sunny modern Afrobeats, syncopated log drums and shakers, talking drum, highlife guitar licks, a melodic call-and-response lead vocal", look: "a real Afrobeats music video — a busy Lagos street and market, a compound party with plastic chairs and a generator, an Accra beach bar, a Johannesburg township yard, a rooftop with the whole crew dancing; bold prints and streetwear, real crowds", perform: "sings to camera with sunny effortless joy — light footwork, loose shoulders, smiling, calling the crew in" },
  kpop:   { label: "K-Pop / J-Pop", song: "polished K-pop, punchy electronic drums, funky bass, bright brass and synth hooks, a stripped pre-chorus and a huge chorus", look: "a real K-pop music video — a bold single-colour built set, a Seoul convenience store at night, an empty subway car, a school corridor, a neon arcade, a wide practice room; coordinated styling, crisp choreography", perform: "performs to camera with sharp precise charisma — clean choreographed moves, quick expressive looks, full of energy" },
  desi:   { label: "Bollywood / Punjabi", song: "joyful modern Bollywood dance, dhol and tabla over a modern kick, harmonium, sitar riff, big strings, an open-voiced lead with a chorus answering", look: "a real Bollywood or Punjabi music video — a wedding courtyard full of family, a Mumbai street with balconies, a Punjab farmyard with tractors, a Lahore rooftop at dusk, a palace courtyard; rich real fabrics, dozens of dancers of every age", perform: "sings to camera with big open-hearted joy — expressive eyes and hands, dancing with the crowd" },
  reggae: { label: "Reggae / Dancehall", song: "roots reggae with a dancehall bounce, one-drop drums, heavy melodic bass, offbeat skank guitar, bubbling organ, a warm lead vocal with harmonies", look: "a real reggae or dancehall music video — a Kingston yard with a wall of speakers, a roadside cookshop, a fishing beach, a hill road with green all around, a street dance at night; sun-worn colour, real neighbours", perform: "sings to camera relaxed and sure — slow head nods, rocking on the beat, an open easy smile" },
  arabic: { label: "Arabic", song: "modern Arabic pop, maqsoum rhythm on darbuka and riq, oud and qanun lines, sweeping strings, a strong ornamented lead vocal", look: "a real Arabic pop music video — a Beirut apartment balcony, a Cairo street café at night, a family wedding hall, an old stone courtyard, a desert road with friends and cars; elegant real clothes, warm lamps", perform: "sings to camera with proud, dramatic feeling — strong eyes, graceful hands, standing tall" },
  electronic: { label: "Electronic / House", song: "house music, four-on-the-floor kick, chunky piano stabs, rolling bass, crisp hats, a filtered build and a big drop, a powerful sung hook", look: "a real dance-music video — a warehouse party in the small hours, a beach at sunrise after the party, a night bus home, a laundromat turned dance floor, a car park rave; sweaty real dancers, practical lights", perform: "sings to camera lost in the music — eyes closing, arms up, moving with the crowd" },
};
export const GENRE_KEYS = Object.keys(GENRES);
export function genreOrDefault(k: string | undefined): string { return (k && GENRES[k]) ? k : "rap"; }

/** Music-video PROPS — "cool shit" the user can drop into their video. Each key maps to a label
 *  (shown in the picker) + a phrase woven into a scene's prompt. Props are DISTRIBUTED across the
 *  scenes (one per scene, round-robin) so they feel intentional, not crammed into every shot. */
export const PROPS: Record<string, { label: string; phrase: string }> = {
  tiger:     { label: "🐯 Tiger", phrase: "a real tiger right beside the artist" },
  lion:      { label: "🦁 Lion", phrase: "a majestic lion in the scene with the artist" },
  horse:     { label: "🐴 Horse", phrase: "a powerful horse the artist stands with" },
  car:       { label: "🏎️ Luxury car", phrase: "a luxury supercar (Lamborghini / Rolls-Royce) the artist poses on" },
  moto:      { label: "🏍️ Motorcycle", phrase: "a sleek motorcycle the artist is on" },
  chains:    { label: "💎 Diamond chains", phrase: "heavy iced-out diamond chains and jewelry on the artist" },
  cash:      { label: "💵 Stacks of cash", phrase: "thick stacks of cash in the artist's hands" },
  champagne: { label: "🥂 Champagne", phrase: "champagne bottles being popped" },
  jet:       { label: "✈️ Private jet", phrase: "a private jet behind the artist" },
  katana:    { label: "🗡️ Katana", phrase: "a gleaming katana sword the artist holds" },
  snake:     { label: "🐍 Snake", phrase: "a large snake draped around the artist" },
  yacht:     { label: "🛥️ Yacht", phrase: "a luxury yacht the artist stands on" },
  fire:      { label: "🔥 Fire", phrase: "dramatic flames framing the artist" },
};
export const PROP_KEYS = Object.keys(PROPS);

/** HOW LONG AN ACTED FILM MAY BE, in shots: five minutes of them (film-length.ts) — for every acted format alike.
 *  It was `maxScenes: 6` written into each template (thirty seconds); the owner, 2026-11-25: "a sexy slider
 *  allowing up to 5 minutes". One constant, so a genre added tomorrow is as long as the rest. */
export const ACTED_MAX_SHOTS = maxShots("acted");

export const FILM_TEMPLATES: Record<string, FilmTemplate> = {
  musicvideo: {
    key: "musicvideo",
    name: "Music Video",
    brief: "a full ~2-minute MUSIC VIDEO — ONE artist actually sings a real genre song on camera (lip-synced) across several vivid settings, like a real DaBaby / Oliver Tree video",
    sceneHint: "a real music-video scene shot on location, full of energy, featuring the SAME artist performing to camera; NO on-screen text, logos or real named people",
    musicHint: "a catchy full-length genre song with clear sung/rapped vocals, real music-video energy",
    // EXACT LENGTH, PICKED IN SECONDS (10s→3:00). Each scene is one generated clip of 10 seconds (a slow
    // video) or 5 (a medium or fast one — see SCENE_SECONDS in mv-pace.ts), so N = seconds ÷ scene length:
    // min 1 (a 10s single-shot video is valid), max 36 (three minutes of five-second scenes — the owner, 2026-12-31:
    // "Music videos can be up to 3 minutes"; it was 24, two minutes). The song is fit
    // to EXACTLY that many seconds, so the finished video lands on the picked length.
    defaultScenes: 3,
    minScenes: 1,
    maxScenes: 36,
    captions: false, // a performance music video, not a lyric/karaoke video
    castBible: true,
    referenceSeed: true,
    sung: true,
    lipSyncSinger: true,
    live: true,
  },
  kidstv: {
    key: "kidstv",
    name: "Kids Cartoon",
    brief: "a bright, wholesome kids cartoon where a small cast of cute characters TALK their way through a simple, happy little story a toddler would love — tell EXACTLY the story the user describes, kept gentle, clear and G-rated",
    sceneHint: "bright glossy 3D-animated cartoon, rounded friendly character designs, big expressive eyes, soft candy colors, simple cheerful backgrounds, wholesome and child-safe (G-rated), like a modern preschool cartoon",
    musicHint: "cheerful bouncy nursery-rhyme sing-along, upbeat and sweet",
    defaultScenes: 4,
    minScenes: 2,
    maxScenes: ACTED_MAX_SHOTS,
    captions: true,
    castBible: true,
    referenceSeed: true,
    childSafe: true,
    dialogue: true,
    cartoon: true,
    live: true,
  },
  kidsmusicvideo: {
    key: "kidsmusicvideo",
    name: "Kids Music Video",
    brief: "a preschool nursery-rhyme SING-ALONG — cute ORIGINAL cartoon characters (never a character from an existing show) sing one simple, catchy, wholesome song with a hook a toddler can sing along to",
    sceneHint: "bright glossy 3D-animated cartoon, rounded friendly character designs, big expressive eyes, soft candy colors, simple cheerful backgrounds, wholesome child-safe (G-rated), like a modern preschool sing-along cartoon",
    musicHint: "cheerful bouncy nursery-rhyme sing-along, upbeat sweet and simple, clear child-friendly vocals with a catchy repeating hook",
    defaultScenes: 4,
    minScenes: 2,
    maxScenes: 8,
    captions: true,
    castBible: true,
    referenceSeed: true,
    childSafe: true,
    sung: true,
    cartoon: true,
    live: true,
  },
  moral: {
    key: "moral",
    name: "Moral Story",
    brief: "a short SCRIPTED MORAL STORY (Dhar Mann style): a relatable everyday situation where a small recurring cast TALK IT OUT in their own spoken dialogue, building to a clear, uplifting life-lesson payoff",
    sceneHint: "a cinematic, emotionally-expressive dramatic scene, photoreal, real-world setting, natural lighting",
    musicHint: "warm, heartfelt, uplifting cinematic score",
    defaultScenes: 4,
    minScenes: 2,
    maxScenes: ACTED_MAX_SHOTS,
    captions: true,
    castBible: true,
    referenceSeed: true,
    dialogue: true,
    live: true,
  },
  horror: {
    key: "horror",
    name: "Horror Story",
    brief: "a short SUSPENSEFUL HORROR STORY: a creepy, atmospheric scene where a small cast speak their own tense dialogue, building dread to a chilling twist; unsettling and spooky, NOT gory or graphically violent",
    sceneHint: "a cinematic horror scene, photorealistic like a frame from a live-action horror film — a real, ordinary, well-kept, lived-in place exactly as people live in it today (clean painted walls, real furniture and belongings, nothing peeling, rotting, cobwebbed or abandoned unless the story says so), lit the way it really is at that hour, with deep shadows that hide more than they show where the light does not reach, shot on 35mm, natural film grain, a restrained cool color grade, practical effects (never CGI, never an illustration); the dread comes from what is IN the place, never from the place looking haunted; unsettling but not graphically gory",
    musicHint: "tense, eerie, suspenseful horror score — low drones, uneasy strings",
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.1. The owner: "There can be grins in horror movies homie". "Nobody smiles, grins or
    //  laughs" was put on EVERY horror place picture — the nervous joke before the scare included. Fear when the moment frightens.)
    faceMood: "Every living person in it looks tense, wary or afraid when the moment frightens them — a nervous grin or a joke between them before that is fine.",
    defaultScenes: 4,
    minScenes: 2,
    maxScenes: ACTED_MAX_SHOTS,
    captions: true,
    castBible: true,
    referenceSeed: true,
    dialogue: true,
    live: true,
  },
  shortfilm: {
    key: "shortfilm",
    name: "Short Film",
    brief: "a short cinematic SCRIPTED STORY on the given theme, with a small recurring cast, a clear beginning-middle-end and a satisfying ending — told by a narrator",
    sceneHint: "a cinematic, filmic dramatic scene, photoreal, strong composition and lighting",
    musicHint: "a cinematic score matched to the story's mood",
    defaultScenes: 8,
    minScenes: 5,
    maxScenes: 24,
    captions: true,
    castBible: true,
    referenceSeed: true,
    narrated: true,
    live: false, // removed from the picker (owner 11-09) — engine def kept for old assets
  },
  // THE SHORT FILM IS DRAMA (film-genres.ts). The owner, 2026-11-25: "Our genres need to be movie categories
  // (drama, horror, comedy, etch)". Its key is what it was — every saved draft, link and finished film holds
  // "testmovie" — and its brief, which was a line of our own praise ("a cinematic SHORT FILM where your cast
  // actually SPEAKS real dialogue … The flagship movie maker."), now says what HAPPENS in a drama.
  testmovie: {
    key: "testmovie",
    name: "Drama Film",
    brief: DRAMA_BRIEF,
    sceneHint: "a cinematic, photorealistic live-action film scene — natural lighting, filmic composition, real-looking people; a clean, uncluttered set with NO readable text, documents, papers, bulletin boards, signage, posters or screens visible",
    musicHint: "subtle cinematic underscore",
    defaultScenes: 2,
    minScenes: 1,
    maxScenes: ACTED_MAX_SHOTS,
    captions: true,
    castBible: true,
    dialogue: true,
    live: true,
  },
  avatardialogue: {
    key: "avatardialogue",
    name: "Dialogue · Actors",
    brief: "the SAME dialogue scene, built a DIFFERENT way: each character is a locked 'actor' (one fixed face + one fixed voice) lip-synced line by line and intercut shot/reverse-shot — rock-solid face + voice consistency, no morphing",
    sceneHint: "a photorealistic cinematic close-up talking-head portrait — natural film lighting, a real-looking person; clean, no text",
    musicHint: "subtle cinematic underscore",
    defaultScenes: 2,
    minScenes: 1,
    maxScenes: 8,
    captions: false,
    castBible: true,
    dialogue: true,
    live: false, // Dialogue·Actors removed from the picker (owner 11-09) — dead-end experiment
  },
  skit: {
    key: "skit",
    name: "Skit",
    brief: "a FUNNY short commercial skit: a tiny cast acts out a comedic bit where the product is the hero of the joke — a quick setup, then a punchline payoff",
    sceneHint: "a funny, characterful cinematic scene that features the product, expressive comedic acting, clear bright lighting, photoreal",
    musicHint: "playful, bouncy, comedic background music",
    defaultScenes: 3,
    minScenes: 1,
    maxScenes: 3,
    captions: true,
    castBible: true,
    needsProduct: true,
    // Removed from the Film picker (owner 11-09). Engine + product path stay ready for a
    // future marketing re-home (its own /web/skit entry); just off the Movie Maker grid.
    live: false,
  },
  // Planned — the engine drives it generically; out of the picker until wired.
  youtube: { key: "youtube", name: "YouTube Video", brief: "a long-form narrative YouTube video with a hook, body and payoff", sceneHint: "a clear, engaging cinematic scene", musicHint: "upbeat background music", defaultScenes: 10, minScenes: 6, maxScenes: 40, captions: true, live: false },
};
// THE NEW MOVIE CATEGORIES (film-genres.ts → GENRE_FILMS): Comedy, Thriller, Action, Romance, Sci-Fi, Fantasy,
// Mystery. Each is the Short Film's template with its own key, name, briefing, look, score and faces — so
// every pipeline that takes a template key (the acted engine, the narrator, the storyboard, the Archive)
// makes it with no code of its own. Its most shots are the Short Film's by construction; its usual and fewest
// are its own where it says them (genreTemplate — four and two, 2026-11-26: a brief built on beats needs room).
for (const g of GENRE_FILMS) FILM_TEMPLATES[g.key] = genreTemplate(FILM_TEMPLATES.testmovie, g);
// THE ANIME STYLES (anime-styles.ts; the owner, 2026-11-26: "also would like to add an Anime maker with different
// styles"): each is its KIN's template — a movie category above, so it exists by now — with the style's own key, name,
// drawn look and score, and `drawn`. Told only: its faces, world, brief and lengths are the kin's.
for (const s of ANIME_STYLES) FILM_TEMPLATES[s.key] = animeTemplate(FILM_TEMPLATES[s.kin], s);

export function filmTemplate(key: string | undefined, /** the idea: a Fantasy whose idea is set TODAY is made in today's world (film-genres.ts → worldFor) */ topic?: string | null): FilmTemplate {
  const t = (key && FILM_TEMPLATES[key]) || FILM_TEMPLATES.musicvideo;
  return topic ? worldFor(t, topic) : t;
}
/** The templates the FILM TAB offers today (end-to-end wired, not marketing-only). */
export const LIVE_FILM_TEMPLATES = Object.values(FILM_TEMPLATES).filter((t) => t.live);

// ---- Treatment (the free, pre-paid script preview) --------------------------
export interface FilmScene {
  visual: string;
  caption?: string;
  /** Test Movie location/angle model: `where` = the location this beat happens in (a
   *  change starts a new scene = new master shot + a deliberate cut, cast carried); `shot`
   *  = the camera angle within that location (a change re-frames the master = a cinematic
   *  cut that holds the room + faces). Absent on both → one continuous location (the
   *  validated seamless behaviour). `tone` = HOW the line is delivered (the emotion), fed
   *  to the render so the voice isn't flat/monotone (e.g. "coldly, with quiet menace").
   *  (2026-11-24: an acted film's WRITER no longer sets `shot` — how each location is framed is dealt by
   *  acted-staging.ts; a `shot` here is an angle the maker added by hand in the storyboard.) */
  where?: string;
  shot?: string;
  tone?: string;
  /** THE FILM'S GRAMMAR (acted-grammar.ts, 2026-12-01) — an ACTED shot nobody speaks in may be a BEAT: "insert" (a thing,
   *  nobody in frame — `thing` names it, the same words each time it is shown; `reads` the few characters on it),
   *  "react" (a silent close-up of `who[0]`), "hold" (the two, held, `secs` long) or "move" (`who[0]` walks or runs
   *  away, the camera behind). `button: "blackout"` on the LAST scene: the lights go out on its last second (a horror
   *  film's or a thriller's only). All optional: absent on every script written before today, which is filmed as it was. */
  /** (…and a SPOKEN shot's planned seed: "two", "single" or "over" — acted-grammar.ts → shotPlanOf) */
  beat?: "insert" | "react" | "hold" | "move" | "two" | "single" | "over";
  who?: string[];
  secs?: number;
  thing?: string;
  reads?: string;
  button?: "blackout";
  /** (2026-12-01, the first film watched — acted-grammar.ts) `feel`: what the one we look at FEELS in this shot, a few
   *  plain words — the face its picture is drawn with (feelingOf; without it, the shot's `tone`). `solo`: this shot is in
   *  a ONE-PERSON place — the one of the two who is there (soloPlaces). Absent on every script written before. */
  feel?: string;
  solo?: string;
  /** A TOLD story's SHOT PLAN (story-shots.ts): how this scene is SEEN — "wide", "walk", "depth", "over",
   *  "close", "low", "two" or "detail". Dealt before the story is written; the picture and its motion follow
   *  it. Absent on every story written before 2026-11-24, and on a scene the maker added by hand. */
  cam?: string;
  /** Music Video pre-editor override: "perform" = the artist sings (lip-synced); "broll" = a cut
   *  scene (props/dancing/scenery, no lip-sync). Absent → the pipeline's SHOTLIST cadence decides. */
  kind?: "perform" | "broll";
  /** Music Video FEATURED VERSE: the NAME of the co-star who sings this scene's lines, in their own
   *  voice (mv-feature.ts). Absent → the artist sings it, as in every video before 2026-11-21. */
  singer?: string;
  /** A TOLD story's MOVE SCENE (SPEC-S16, character-mark.ts): the NAME of the character whose special move this scene
   *  shows — its picture alone is told the move (moveLine). Told stories only; at most two a story
   *  (character-mark.ts → castMoves). Absent on every other scene, and on every story written before 2026-11-26. */
  move?: string;
}
export interface FilmTreatment {
  /** the writer's own prompt for the video model, and the print of the script it was written for (lean-scenes.ts → filmTold) */
  film?: { text: string; of: string };
  /** what the writer saw could go wrong in this film */
  risks?: string[];
  title?: string; scenes: FilmScene[]; musicMood: string; cast?: string[];
  /** A MUSIC VIDEO's cast: what each wears and how they carry themselves, from the song (mv-looks.ts) */
  looks?: MvLook[];
  /** NARRATED's own format (narrated-formats.ts, 2026-12-22), and the looked-up facts a true one was written from */
  tell?: import("./narrated-formats").Tell;
  /** THE STARTER this story was written from, when the maker's own idea was under three words (film-genres.ts
   *  → nudgeFor): one of the genre's starter ideas, word for word — the page shows it, so "we wrote you a
   *  random scene" becomes "we started from THIS; change it". Absent when the maker's idea was used. */
  nudge?: string;
  /** A NARRATED story's places (story-picture.ts → "the story's places"): the one or two places or things it
   *  keeps coming back to, each as "name: look" — every scene whose words name one is drawn from that
   *  place's own design sheet, so it is the same place each time. */
  places?: string[];
  /** A NARRATED story's ONE key object (natural-lines.ts → TOLD_KEY_OBJECT): "name — exact description", told word for word to
   *  every picture that shows it. */
  keyObject?: string;
  /** FRESH EVERY TIME (story-variety.ts): what this story was dealt — the kind of opening and, where its
   *  idea left it open, its angle. Kept so the maker's NEXT story is dealt something else. */
  fresh?: { hook?: string; kind?: string; ending?: string; theme?: string; world?: string; place?: string };
  /** A music video's lyric, counted against what its video needs — set when the sheet had to be rewritten
   *  to fit (film-engine previewFilmTreatment): how many words it has now, how many are wanted, how many
   *  it was written with, the rounds of rewriting, whether it fits, and what went wrong if anything did. */
  lyricFit?: { words: number; want: number; was: number; rounds: number; fits: boolean; note?: string };
  /** An acted film's lines, counted against the shot each is spoken in — set when a line was too long
   *  (dialogue-fit.ts): the spoken words of each long line as written, what each came to, and what went
   *  wrong if anything did. */
  lineFit?: { was: number[]; now: number[]; note?: string };
  /** a lean film's length asked, in seconds (natural-lines.ts → secondsBudget; lean-scenes.ts → stretchToLength) */
  targetSeconds?: number;
  /** a lean film's extra people's portraits, drawn at Start (by figureId — lean-scenes.ts → leanFiguresOf) */
  faces?: Record<string, string>;
  /** …or the stock actor picked to PLAY each of them (by figureId — lean-scenes.ts → stockForLook) */
  figureStock?: Record<string, string>;
  ownThing?: { name: string; look: string };
  /** its people are the idea's own, none of them picked: the pair that stood in the room is not in it */
  ownPeople?: boolean;
  /** An ACTED film's lines by somebody who is not on screen (dialogue-cast.ts): how many there were, how
   *  many were rewritten for one of the two who are, and what went wrong if anything did. */
  castFit?: { unseen: number; fixed: number; note?: string };
  /** A TOLD story: the picked people whose outfit came from asking the writer once more (they had a job and none) — the wardrobe trace's "asked" */
  outfitAsked?: string[];
  /** A cast of two whose stated ages broke what they are to each other (acted-staging.ts → castAgeProblem):
   *  the relation, the ages as written, as they are now, and whether the writer rewrote them or they were put
   *  right here. */
  ageFit?: { relation: string; was: string[]; now: string[]; how: "rewritten" | "repaired" };
  /** AN ACTED FILM WHOSE SHOTS HAPPEN (acted-staging.ts): every scene's VISUAL is the ONE thing that is done
   *  in that shot while its line is spoken — names and an action, no looks, no camera — so each clip is told
   *  it. Absent on every script written before 2026-11-24 (their VISUALs describe a still two-shot, and are
   *  not said to the video engine). */
  events?: boolean;
  /** A LONG FILM'S PLAN (film-length.ts → A LONG SCRIPT IS WRITTEN IN PARTS): what each part it was written in
   *  is — and, for an acted film, the one place that scene is set in — with how many of the script's scenes are
   *  that part's. Absent on a film short enough to be written in one answer. */
  acts?: Array<{ what: string; where?: string; scenes: number }>;
  /** MORE PEOPLE WERE CHOSEN THAN A FILM IS WRITTEN FOR (acted-grammar.ts → capCast: four people and one monster): who
   *  was left out, by name — said, never silent. Absent when everybody chosen is in the film. */
  castSpread?: { dropped: string[] };
  /** A HORROR FILM NOBODY PICKED A MONSTER FOR (acted-grammar.ts → OWN_FIGURE, namedFigure): the name of the story's OWN
   *  figure — one of its "cast" lines after the two — or "none": the film shows no figure at all, and ends on what is
   *  found. Absent on every script written before 2026-12-01, which finds its thing as it always did. */
  figure?: string;
}

const TREATMENT_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    musicMood: { type: "string" },
    cast: { type: "array", items: { type: "string" } },
    places: { type: "array", items: { type: "string" } },
    keyObject: { type: "string" },
    scenes: {
      type: "array",
      items: {
        type: "object",
        properties: { staging: { type: "string" }, visual: { type: "string" }, caption: { type: "string" }, where: { type: "string" }, place: { type: "string" }, shot: { type: "string" }, tone: { type: "string" }, singer: { type: "string" }, move: { type: "string" } },
        required: ["visual"],
      },
    },
  },
  // THE TITLE IS ASKED FOR, NOT HOPED FOR. It was optional, and a writer that left it out had its story
  // named after the maker's idea, cut where eighty characters ran out: "Moral Story — A boastful young
  // rooster named Bram wants the whole…" (a story made on the live site, 2026-11-23; the one before it,
  // from the same button, was "Pip and the Last Apples of Autumn").
  required: ["scenes", "musicMood", "title"],
} as const;
/* …AND AN ACTED FILM WITH THE FILM'S GRAMMAR (acted-grammar.ts) may give a shot its beat fields. The schema above is
 * left as it is (a format with no grammar is asked for exactly what it was); previewFilmTreatment picks between the two. */
const TREATMENT_SCHEMA_PLAIN = TREATMENT_SCHEMA;
const TREATMENT_SCHEMA_GRAMMAR = {
  ...TREATMENT_SCHEMA,
  properties: {
    ...TREATMENT_SCHEMA.properties,
    // (the story's own figure, by name, or "none" — acted-grammar.ts → OWN_FIGURE)
    figure: { type: "string" },
    scenes: {
      type: "array",
      items: {
        type: "object",
        properties: { ...TREATMENT_SCHEMA.properties.scenes.items.properties, beat: { type: "string" }, who: { type: "array", items: { type: "string" } }, secs: { type: "number" }, thing: { type: "string" }, reads: { type: "string" }, button: { type: "string" }, feel: { type: "string" }, solo: { type: "string" } },
        required: ["visual"],
      },
    },
  },
} as const;
/* …and a LEAN film's shots MUST say their seating (natural-lines.ts → STAGING_FIELD). Asked in words and left optional, the
 * writer left it out of every shot of three scripts in a row (2026-12-07 — "11 of 11 shots have no seating", the script check). */
const TREATMENT_SCHEMA_STAGED = {
  ...TREATMENT_SCHEMA_GRAMMAR,
  properties: {
    ...TREATMENT_SCHEMA_GRAMMAR.properties,
    scenes: { ...TREATMENT_SCHEMA_GRAMMAR.properties.scenes, items: { ...TREATMENT_SCHEMA_GRAMMAR.properties.scenes.items, required: ["visual", "staging"] } },
  },
} as const;
/* A TOLD STORY MUST SAY ITS PLACES (an empty list when it has none). Left optional, the writer skipped it
 * for a story that goes back to "the well" in five of its six pictures (a Moral Story made on the live site,
 * 2026-11-24) — and the well was a ring of rubble, then a well with a pulley, then a square one under
 * trees. The two stories before it had listed theirs. Asked for outright, it is always answered. */
// (keyObject REQUIRED of a told story — an empty string when no one thing comes back: optional, it was never given, live 2026-12-14)
const MUSIC_SCHEMA = { ...TREATMENT_SCHEMA, properties: { ...TREATMENT_SCHEMA.properties, looks: LOOKS_SCHEMA }, required: [...TREATMENT_SCHEMA.required, "looks"] } as const;
const NARRATED_SCHEMA = { ...TREATMENT_SCHEMA, required: [...TREATMENT_SCHEMA.required, "places", "keyObject"] } as const;

/* NARRATED stories — one storyteller, illustrated scenes. Each scene is 2-3 spoken sentences (about ten
 * seconds), so the length is the scene count: 4 ≈ 45 s, 6 ≈ a minute, 12 ≈ 2 minutes — and, since 2026-11-25,
 * up to five minutes: 32 (film-length.ts, where the page's numbers and these limits are the same numbers; it
 * was twelve). */
export const NARRATED_MIN_SCENES = minShots("narrated");
export const NARRATED_MAX_SCENES = maxShots("narrated");
export const NARRATED_DEFAULT_SCENES = 1; // (eight seconds — the owner, 2026-12-15: film-length.ts → ONE_SCENE_SECONDS)
export const clampNarrated = (n: number): number => clampShots("narrated", n, { fallback: NARRATED_DEFAULT_SCENES });
/** What the writer is asked for when a story format is NARRATED rather than acted. */
const NARRATED_BRIEF: Record<string, string> = {
  horror: "a short NARRATED HORROR STORY — the kind a scary-story channel tells: one creepy, atmospheric tale in a storyteller's voice, dread building line by line to a chilling twist",
  moral: "a short NARRATED MORAL STORY: a relatable everyday situation told by a storyteller, building to a clear, uplifting life lesson",
  kidstv: "a gentle NARRATED STORY for little ones — a storybook read aloud: a small cast of cute characters, one simple happy adventure, warm and G-rated, with a cosy ending",
  // (told, the Short Film is a Drama Story — film-genres.ts. It read "a short NARRATED STORY on the given theme
  //  — a storyteller's voice, a clear beginning, middle and end, and an ending that lands": any story at all.)
  testmovie: "a short NARRATED DRAMA — a storyteller's voice tells of people who matter to each other: somebody wants something, something real is in the way, and it ends on what they choose and what it costs them; a clear beginning, middle and end, and no speeches",
  // …and every new movie category can be told too, each to its own brief (film-genres.ts → GENRE_FILMS)
  ...Object.fromEntries(GENRE_FILMS.map((g) => [g.key, g.narrated])),
};
// …and every anime style is told as its kin is told, with every picture of it a drawn frame (anime-styles.ts)
for (const s of ANIME_STYLES) NARRATED_BRIEF[s.key] = animeBrief(NARRATED_BRIEF[s.kin], s);
/** The templates that can be told by a narrator (for the page that offers the choice). */
export const NARRATABLE_KEYS: string[] = Object.keys(NARRATED_BRIEF);
/* (HOW a format is told is no longer a default plus a switch: it is the HERO that was picked — one format
 *  told one way, each with its own poster. See film-heroes.ts; the owner, 2026-11-22: "we don't use a toggle
 *  but create a new hero". Made side by side that day, a narrated horror story was 83 s of six pictures
 *  with captions, ready in about two minutes for a few cents; the acted one was 28 s of a single two-shot,
 *  eleven minutes and about $3 of video model.) */
/** Which templates can be told by a narrator instead of acted. */
export const canNarrate = (key: string | undefined): boolean => !!key && Object.prototype.hasOwnProperty.call(NARRATED_BRIEF, key);

function clampScenes(t: FilmTemplate, n: number): number {
  // AN ACTED FORMAT (film-length.ts): the one ceiling every one of them has — five minutes — with the format's own
  // floor (a horror film is a line and then the scare: two) and its own usual length when none was asked for
  if (t.dialogue && !t.lipSyncSinger && !t.sung) return clampShots("acted", n, { min: t.minScenes, fallback: t.defaultScenes });
  return Math.max(t.minScenes, Math.min(t.maxScenes, Math.round(n || t.defaultScenes)));
}

/** A CHECKPOINT AN ENGINE WROTE FOR ITSELF, read back from the job's own row. The worker hands a restarted job
 *  the checkpoints it knows by name (job-queue.server.ts → the `resume` it builds for each engine); what a long
 *  film also needs to be picked up whole — how its finished shots were cut together, which of its pictures were
 *  already drawn — is written with them and read here, so that neither engine waits on that list to be
 *  lengthened. Undefined when there is no job, no such checkpoint, or the row cannot be read (the film then
 *  carries on as one did before there was any). */
export async function ownCheckpoint(jobId: string | undefined, key: string): Promise<string | undefined> {
  if (!jobId) return undefined;
  try {
    const job = await db.job.findUnique({ where: { id: jobId }, select: { payload: true } });
    const v = (JSON.parse(job?.payload || "{}") as Record<string, unknown>)[key];
    return typeof v === "string" && v ? v : undefined;
  } catch { return undefined; }
}

/** THE ONE LIMIT, FOR WHOEVER ASKS (the page's action, both engines): how many shots — or, told by a narrator,
 *  scenes — a film of this format has, from whatever number was asked for. A told story: three to five minutes'
 *  worth (clampNarrated). An acted film: its format's floor to five minutes' worth. A sung format: its template's
 *  own limits, as before (a music video's length in seconds is the caller's to hold as well). */
export function filmShots(template: string | undefined, narrated: boolean, n: unknown): number {
  const t = filmTemplate(template);
  return narrated && canNarrate(t.key) ? clampNarrated(Number(n)) : clampScenes(t, Number(n));
}

/** ALL-CAPS, filter-safe caption text (mirrors faceless captionSafe). */
function captionSafe(s: string): string {
  return (s || "").toUpperCase().replace(/[']/g, "’").replace(/[^\p{L}\p{N} .,!?$%’-]/gu, "").replace(/\s+/g, " ").trim();
}

/** Write (or re-write, on Randomize) the treatment as free Anthropic TEXT — no
 *  token spend, our account. Returns scenes + a music mood (+ a recurring cast
 *  for character-locked templates). The caller shows it for approval/edit; the
 *  approved object rides into generateFilm.resume. */
/** THE LOOK OF A PICKED PERSON WHO HAS NONE — read once off their portrait (story-wardrobe.ts → PORTRAIT_LOOK_ASK), cached by
 *  the portrait for this server, so a story and its next episode ask once. Used ONLY when the stored look is no look
 *  (realLook: empty, or "the brand's own presenter character"); every other look is passed on exactly as it was. The
 *  portrait is the pick's own (faceUrl, a /renders file) or, for a custom avatar, its first portrait on its record — read
 *  from the disk and sent inline. Nothing is written to the avatar: the look rides on the story's cast entry. */
const PORTRAIT_LOOKS = new Map<string, string>();
async function portraitLooks(cast: ReadonlyArray<{ name: string; desc?: string; faceUrl?: string | null; kind?: string }>, shopId: string): Promise<(c: { name: string; desc?: string }) => string> {
  const got = new Map<string, string>();
  for (const c of cast) {
    const desc = String(c?.desc || "");
    if (!c?.name || (c.kind && c.kind !== "person") || (desc.trim() && !PLACEHOLDER_LOOK_TEST.test(desc))) continue;
    const own = realLook(c.name, desc);
    if (own) { got.set(c.name, own); continue; }
    let file = String(c.faceUrl || "").split("?")[0];
    if (!/^\/renders\//.test(file)) {
      try {
        const rec = await db.customAvatar.findFirst({ where: { shopId, name: c.name }, select: { files: true, refFile: true } });
        const files = (() => { try { const a = JSON.parse(rec?.files || "[]"); return Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : []; } catch { return []; } })();
        file = files[0] || rec?.refFile || "";
      } catch { file = ""; }
    }
    const name = path.basename(file);
    if (!name) { got.set(c.name, ""); continue; }
    if (!PORTRAIT_LOOKS.has(name)) {
      let look = "";
      try {
        const disk = path.join(process.cwd(), "data", "renders", name);
        if (fs.existsSync(disk)) {
          const mime = /\.png$/i.test(name) ? "image/png" : /\.webp$/i.test(name) ? "image/webp" : "image/jpeg";
          const { anthropicVision } = await import("./anthropic.server");
          look = takePortraitLook(await anthropicVision(PORTRAIT_LOOK_ASK, [`data:${mime};base64,${fs.readFileSync(disk).toString("base64")}`], { maxTokens: 200, model: "claude-sonnet-4-6" }));
        }
      } catch (e) {
        console.error(`[film] ${c.name}'s portrait could not be read for a look: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
      }
      if (PORTRAIT_LOOKS.size > 300) PORTRAIT_LOOKS.clear();
      PORTRAIT_LOOKS.set(name, look);
      console.log(`[film] ${c.name} had no look — read off the portrait: ${look || "(nothing usable; the name alone)"}`);
    }
    got.set(c.name, PORTRAIT_LOOKS.get(name) || "");
  }
  return (c) => (got.has(c.name) ? got.get(c.name)! : String(c.desc || ""));
}
/** WHAT A PICKED PERSON IS WEARING, read once off the picture they were picked with (12-23): the writer dressed OMAR in a tan jacket and MEI in a
 *  raincoat while the storyboard and the film wore their own pictures' clothes ("Keep their look"). "" when it cannot be read: written as before. */
const WORN_ASK = "Describe ONLY the clothes this person is wearing, in at most 22 words: each garment you can see with its colour and material, then shoes if they show. No accessories you are unsure of, nothing about the person, no other words. Example: a navy blazer over a white open-collar shirt, dark trousers.";
const WORN = new Map<string, string>();
async function wornInPicture(faceUrl: string | null | undefined): Promise<string> {
  const rel = String(faceUrl || "").replace(/^https?:\/\/[^/]+/i, "").split("?")[0];
  // (a soap actor picked for an acted film stands in /soaps — soap-film-cast.ts, 2026-12-29: the first one filmed was written
  //  into a wedding dress while her take was told the crop top and skirt of her picture)
  if (!/^\/(?:renders|avatars|soaps)\/[\w.-]+$/.test(rel)) return "";
  if (WORN.has(rel)) return WORN.get(rel) || "";
  const file = path.basename(rel);
  const dir = rel.startsWith("/soaps/") ? "soaps" : "avatars";
  const disk = rel.startsWith("/renders/") ? path.join(process.cwd(), "data", "renders", file) : [path.join(process.cwd(), "public", dir, file), path.join(process.cwd(), "build", "client", dir, file)].find((p) => fs.existsSync(p)) || "";
  try {
    if (!disk || !fs.existsSync(disk)) return "";
    const mime = /\.png$/i.test(file) ? "image/png" : /\.webp$/i.test(file) ? "image/webp" : "image/jpeg";
    const { anthropicVision } = await import("./anthropic.server");
    const said = String((await anthropicVision(WORN_ASK, [`data:${mime};base64,${fs.readFileSync(disk).toString("base64")}`], { maxTokens: 90 })) || "").replace(/\s+/g, " ").replace(/^["'\s]+|["'\s.]+$/g, "").trim();
    const worn = /^(?:an?|the|\w+)\b/i.test(said) && said.length >= 8 && said.length <= 220 && !/\b(?:cannot|can't|sorry|unable)\b/i.test(said) ? said : "";
    if (WORN.size > 500) WORN.clear();
    WORN.set(rel, worn);
    console.log(`[film] worn in ${file}: ${worn || "(could not be read)"}`);
    return worn;
  } catch (e) { console.error(`[film] the clothes in ${file} could not be read: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return ""; }
}
const PLACEHOLDER_LOOK_TEST = /\bthe brand['’]s own presenter character\b/i;
/* THE LAST SONGS WRITTEN FOR A SHOP — a small file beside its renders (ten at most): what the next song is told it is not.
 * Never throws: with no file the writer is simply told nothing. */
const songLogFile = (shopId: string) => path.join(process.cwd(), "data", "renders", `songlog-${String(shopId || "").replace(/[^a-zA-Z0-9_-]+/g, "").slice(0, 60) || "shop"}.json`);
function readSongLog(shopId: string): PastSong[] {
  try { const a = JSON.parse(fs.readFileSync(songLogFile(shopId), "utf8")); return Array.isArray(a) ? a.filter((x) => x && typeof x === "object").slice(-10) : []; } catch { return []; }
}
function writeSongLog(shopId: string, song: PastSong): void {
  try {
    if (!song.title && !song.hook) return;
    const next = [...readSongLog(shopId), { title: String(song.title || "").slice(0, 80), hook: String(song.hook || "").slice(0, 120), beat: String(song.beat || "").slice(0, 160) }].slice(-10);
    fs.mkdirSync(path.dirname(songLogFile(shopId)), { recursive: true });
    fs.writeFileSync(songLogFile(shopId), JSON.stringify(next));
  } catch { /* a memory aid, never a failure */ }
}

export async function previewFilmTreatment(opts: {
  shopId: string;
  template?: string;
  topic?: string;
  sceneCount?: number;
  /** (a told story TO THE SECOND — the owner, 2026-12-15) the seconds the member picked: each caption's words are its share */
  toldSecs?: number;
  /** Horror: the member's Blood & gore switch (premise-rules.ts → HORROR_GORE / HORROR_CLASSIC) */
  gore?: boolean;
  /** told over still pictures (Narrated Pictures): nothing in a picture can jump, so no jump scare is asked (the owner 12-17) */
  still?: boolean;
  contentLang?: string | null;
  productTitle?: string;
  productDescription?: string;
  /** Music Video genre (rap/pop/rock/rnb/country) — flavours the song + visuals. */
  genre?: string;
  /** The picked avatar's name — the singer uses THIS name instead of an invented one. */
  artistName?: string;
  /** Named co-stars (extra cast) — the writer uses THESE names, not invented ones. */
  castNames?: string[];
  /** The lead's gender + each known co-star's — so the writer never casts a man in a woman's role/dress. */
  artistGender?: "m" | "f";
  castGenders?: Array<{ name: string; gender: "m" | "f" }>;
  /** NARRATED: a storyteller tells the story over illustrated scenes — nobody speaks on camera —
   *  whatever the template's own way of telling it. (The cheap, quick, popular kind of story video.) */
  mode?: "narrated";
  /** …of one of NARRATED's own formats (narrated-formats.ts): a story format's own brief, in the genre's place. (A TRUE format never comes here — story-true.server.ts) */
  tellBrief?: string;
  /** THE OUTFIT SWITCH (acted-staging.ts → dressesCast): "keep" — the writer is told what each picked person wears in their picture, and writes that */
  outfits?: string | null;
  /** The cast the maker PICKED for a story format, before a word was written: each one's name and what
   *  they are. The writer writes FOR them instead of inventing a cast of its own. */
  cast?: Array<{ name: string; /** the film's thing ("threat"), when it is */ role?: string; /** THREE things it is KNOWN FOR (the owner 12-17) — the member's own, else the stock creature's */ knownFor?: string[]; desc?: string; /** their portrait — read for a look when `desc` is none (story-wardrobe.ts → realLook) */ faceUrl?: string | null; /** what it is, when it is not a person */ kind?: string; /** what they always have, and their move, from their card (character-mark.ts → markOf: `{has, move}`, an object or JSON) — a TOLD story's writer is handed it (SPEC-S16) */ mark?: unknown }>;
  /** Music Video: how long each scene is — 10 seconds (the default) or 5. The video runs
   *  sceneCount × this many seconds, and the song is written for THAT length. */
  sceneSeconds?: SceneSeconds;
  /** Music Video FEATURED VERSE: the names of the co-stars (from castNames) who sing a verse of their
   *  own. The writer gives each one a verse and marks its scenes with "singer". */
  featureNames?: string[];
  /** Music Video, A SONG THE MAKER BROUGHT: where its lead vocal sits, scene by scene (median Hz, null where too little is
   *  sung to tell — music-video-pipeline.server.ts → sceneVoiceHz). Given, the plan of who is seen singing what is read
   *  off the song (mv-feature.ts → heardPlan) instead of dealt: its voices are already on it. */
  songHz?: Array<number | null>;
  /** Music Video, THE SONG'S SET-UP (mv-songcraft.ts): the SUBGENRE picked under the beat (a key of SUBGENRES[genre]) and
   *  the maker's own words about the sound. Both steer the words and the production brief the writer hands the singer. */
  songStyle?: string;
  songNote?: string;
  /** Music Video, THE BEAT THEY MADE (beat-combine.ts): its tempo. The song is sung over that very recording, so the words are
   *  written to it — as many lines as it holds in this length. */
  songBeatBpm?: number;
  /** the language it is SUNG in (mv-song.ts → SONG_LANGS); none: the account's */
  songLang?: string;
  /** THE MAKER'S OWN WORDS (mv-own-song.ts): the lyric as they typed it. Laid over the scenes word for word; the writer then
   *  only hears them — it composes the beat and sees the pictures. */
  ownWords?: string;
  /** A MUSIC VIDEO TEMPLATE (mv-set.ts): "studio" = the whole video is the artist recording the song in a studio booth. */
  mvSet?: string;
  /** How hard the song's writer thinks. Unset = medium (low for a long sheet). The storyboard's own Start writes the song
   *  AND draws its pictures in one request, so it asks for "low" (music-video-pipeline previewMusicVideoScenes). */
  songEffort?: "low" | "medium" | "high";
  /** NEXT EPISODE (film-series.ts): this story continues a series — the writer is told the series, the
   *  episode number and a quoted recap of the last episode. Story formats only; ignored for sung ones. */
  series?: SeriesBrief | null;
  /** A CHARACTER'S SHOW (character-series.ts): the line the storyteller ends every episode on. */
  signoff?: string;
  /** …and WHO TELLS IT: the name of the one of the chosen cast whose own voice narrates. The story is then
   *  theirs, told as "I" — a told story only, and only for somebody who is in `cast`. */
  teller?: string;
  /** the monster the idea describes, when the maker locked none of ours */
  ownThing?: { name: string; look: string } | null;
  /** nobody was picked and the idea says who is in it: the story is cast with its own people (own-people.server.ts) */
  ownPeople?: boolean;
  /** A JOB THAT IS WRITING SAYS SO (2026-11-25, films up to five minutes): called when a long film's plan, and each
   *  of its parts, comes back. A five-minute script written inside a job is ten answers or more one after another
   *  — each up to two minutes, and asked again down the rungs — and the worker took a job nobody had touched for 25
   *  minutes to be dead (job-queue.server.ts → reclaimOrphanJobs; five since 2026-11-25, when the worker began to
   *  beat every job it runs itself — job-beat.ts — this is a second voice). Never called for a film written in one answer. */
  beat?: () => unknown;
  /** the film will be made on the lean engine (natural-lines.ts → freeLinesFor): its lines are any natural length
   *  (FREE_LINES in the place of the 15-18 word window) and none is sent back to be made longer */
  freeLines?: boolean;
  /** (with freeLines) the length asked, in seconds — the writer plans its shots to add up to it (natural-lines.ts →
   *  secondsBudget), and it rides on the script to the lean engine (stretchToLength) */
  targetSeconds?: number;
  /** (with freeLines) false: the lean engine will NOT be the one that films this script — its cast has a creature, a cartoon or
   *  a face that engine is not open to for this maker, so today's engine films it (lean-fallback.ts → leanFallbackWhy, the
   *  same prediction the price is made with). Such a script is written and checked as it was before 12-19: the beats and
   *  staging today's engine reads, and the passes that tidy them. Absent: the lean engine films it. */
  leanEngine?: boolean;
}): Promise<FilmTreatment> {
  const tmpl = filmTemplate(opts.template, opts.topic);
  const narrated = opts.mode === "narrated" && !tmpl.lipSyncSinger && !tmpl.sung;
  const signoff = narrated ? String(opts.signoff || "").replace(/["“”]/g, "'").replace(/\s+/g, " ").trim().slice(0, 120) : "";
  // (a music video or a sing-along is never an episode)
  const series = !tmpl.lipSyncSinger && !tmpl.sung && opts.series ? opts.series : null;
  // a music video is never longer than two minutes, however short its scenes
  const sceneSec: SceneSeconds = tmpl.lipSyncSinger && opts.sceneSeconds === 5 ? 5 : 10;
  const scenes = narrated ? clampNarrated(opts.sceneCount ?? NARRATED_DEFAULT_SCENES)
    : tmpl.lipSyncSinger ? Math.min(clampScenes(tmpl, opts.sceneCount ?? tmpl.defaultScenes), Math.floor(MV_MAX_SECONDS / sceneSec))
    : clampScenes(tmpl, opts.sceneCount ?? tmpl.defaultScenes);
  /** (the WHOLE film's shots, under a name the brief's own `scenes` — one scene's shots, in a long film — does not hide:
   *   acted-grammar.ts → grammarBrief, HORROR_RHYTHM_SHOTS) */
  const filmShots = scenes;
  /** how long the finished music video runs */
  const videoSecs = scenes * sceneSec;
  // who the maker cast (story formats only — a music video names its artist its own way)
  // (…each look with nobody else's character in it — SPEC-S16 Decision 5, character-mark.ts → scrubFranchise; the NAME is
  //  left alone: the card refuses one at its door, and renaming here would break the exact-name rules below)
  // (…and, for a TOLD story, WHAT THEY ALWAYS HAVE and their move, from their card — the owner, 2026-11-26: "specific props
  //  … that often show in scenes" — said at the END of the look, so the 220 cut never drops it, and fit for the story: no
  //  weapon in a children's story, no move in a horror one. An ACTED writer never sees a tag: acted props are later
  //  (S16d), and a tag in an acted entry would reach acted pictures unpeeled.)
  const markFmt = { childSafe: !!tmpl.childSafe, horror: tmpl.key === "horror" };
  // (a genre that is not a frightening one is given the shared rules in plain words — no ghost, threat, dark or twist in
  //  their examples: premise-rules.ts → frightens, 2026-11-26, the owner: "assure comedy wouldn't get a twisted turn")
  const plainWords = !frightens(tmpl.key);
  // (…and the picked names are never scrubbed out of ANYTHING — the idea, a look, the writer's answer: a member's own
  //  "Gojo" in the answer's cast and scenes would come back "a sorcerer", match no picked face, and be drawn in no scene.
  //  Review of S16a, 2026-11-26: character-mark.ts → kept)
  const keepNames = (opts.cast || []).map((c) => (c?.name || "").trim().slice(0, 40)).filter(Boolean);
  // A PICKED PERSON WITH NO LOOK (story-wardrobe.ts → realLook: "the brand's own presenter character" is never a look) has
  // one read off their portrait ONCE — portraitLooks, cached for this server by the portrait — and the story carries it on in
  // its cast entry. No portrait, or no answer: their name alone.
  const lookFor = await portraitLooks(opts.cast || [], opts.shopId);
  const { dressesCast, outfitMode } = await import("./acted-staging");
  const wornNow = new Map<string, string>();
  if (!narrated && !tmpl.lipSyncSinger && !tmpl.drawn && !tmpl.cartoon && opts.outfits && !dressesCast(outfitMode(opts.outfits), tmpl.ownWorld))
    await Promise.all((opts.cast || []).filter((c) => c?.name && (!c.kind || c.kind === "person") && c.role !== "threat").map(async (c) => { const w = await wornInPicture(c.faceUrl); if (w) wornNow.set(c.name, w); }));
  const pickedAll = tmpl.lipSyncSinger ? [] : (opts.cast || [])
    .map((c) => {
      const cut = scrubFranchise(lookFor(c).trim().replace(/\s+/g, " "), keepNames).slice(0, 280); // (280: a read look ends with the exact cap — story-wardrobe.ts → PORTRAIT_LOOK_ASK)
      const look = narrated ? scrubFranchise(withMark(cut, markForFormat(markOf(c?.mark), markFmt)), keepNames) : cut;
      // (WHAT A STOCK CREATURE IS — the owner 12-17: "grey is a zombie, who wouldnt be in thier house doing laundry". The writer was
      //  handed only how Grey LOOKS — an ashen man in a checked shirt — and wrote him as a man whose clothes were in the dryer.
      //  A stock creature now also says what it IS and how it behaves: stock-characters.ts → vibe + behaviour.)
      const stock = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((s) => s.id === stockIdOfFace(c?.faceUrl));
      const nature = stock && stock.behaviour ? ` WHAT THIS IS: a ${String(stock.vibe || "creature").toLowerCase()}, not a person — ${stock.behaviour}. Write it doing only what such a thing would do.` : "";
      // (KNOWN FOR — the owner 12-17: "creature has the potential to do X, or X happens typically when creature is around… the writer
      //  can decide if abilities fit the story": three things, the member's own words or the stock creature's; one if it lifts the
      //  story, two at most, none if they do not fit)
      const known = (Array.isArray(c?.knownFor) && c.knownFor.length ? c.knownFor : stock?.knownFor || []).map((k) => String(k || "").replace(/\s+/g, " ").trim().slice(0, 80)).filter(Boolean).slice(0, 3);
      const knownLine = known.length && (c?.kind === "monster" || stock?.kind === "monster" || c?.role === "threat") ? ` KNOWN FOR (things that can happen when it is around — use ONE if it makes this story better, two at most, none if they do not fit; never all of them): ${known.join("; ")}.` : "";
      return { name: (c?.name || "").trim().slice(0, 40), desc: look + nature + knownLine, kind: c?.kind === "monster" || c?.kind === "cartoon" ? c.kind : undefined };
    })
    .filter((c) => c.name);
  // THE FILM'S GRAMMAR (acted-grammar.ts, 2026-12-01): which of its pieces this format gets — none for a kids' format, a
  // sung one or a told story, and none at all with ACTED_GRAMMAR=off.
  const grammar = grammarFor(narrated ? null : tmpl);
  // (THE CAP, SAID OUT LOUD: an acted film is written for four PEOPLE and one monster — the list used to be cut at four
  //  entries of any kind, so a fifth pick, the monster as often as not, vanished without a word. Whoever is left out is
  //  logged and rides back on the treatment: castSpread.)
  const pickedCap = grammar.pairs ? capCast(pickedAll) : { kept: pickedAll.slice(0, 4), dropped: [] as string[] };
  const picked = pickedCap.kept;
  if (pickedCap.dropped.length) console.log(`[film] CAST CAP — a film is written for ${MAX_FILM_PEOPLE} people and one monster; NOT in this film: ${pickedCap.dropped.join(", ")}`);
  // THE TELLER (a character's show): one of the chosen cast, by their own name as it is in `picked`
  const tellerWanted = narrated ? String(opts.teller || "").replace(/\s+/g, " ").trim().toLowerCase() : "";
  const teller = tellerWanted ? picked.find((c) => c.name.toLowerCase() === tellerWanted)?.name || "" : "";
  // THE WRITER IS NEVER HANDED NOTHING (film-genres.ts → nudgeFor). The owner, 2026-11-25: "the "write your
  // dialogue" button generates a random scene and dialogue, atleast need a starter "nudge" couple sentences to
  // hand to the writer". With the idea box empty the writer was told only "Pick a fun, broadly-appealing theme"
  // — and picked its usual one. Now an idea of fewer than three words becomes one of the genre's own starters
  // (a word or two the maker did type picks the starter, or rides along to be worked in; a cast the maker chose
  // is the starter's people — startLine, said right after the theme), and the starter that
  // was dealt goes back on the treatment (`nudge`) so the page can show what the story was written from. Story
  // genres only — a music video names its own theme — and never an episode: a series decides what happens next
  // from its own recap. Every caller that has no approved script comes through here (the page's preview, a
  // one-press acted film, a one-press told story), so this is the one place.
  // (…and the idea as the writer is handed it has nobody else's character in it — SPEC-S16 Decision 5: "Goku fights a
  //  dragon" is told "a martial artist fights a dragon", before a starter is chosen from it, so the word never reaches a
  //  model; the writer is told why, too — ORIGINAL_CAST, below)
  const typedIdea = scrubFranchise((opts.topic || "").trim(), keepNames);
  const nudged = series ? null : nudgeFor(tmpl.key, typedIdea, Math.floor(Math.random() * 0x7fffffff), { acted: !!tmpl.dialogue && !narrated });
  let topic = nudged ? nudged.topic : typedIdea;
  /** how much of the idea the writer is handed — more when the sketch room has added its sketch (comedy-room.ts) */
  let ideaMax = IDEA_MAX;
  if (nudged) console.log(`[film] ${typedIdea ? `the idea was only "${typedIdea.slice(0, 40)}"` : "no idea was given"} — a ${tmpl.key} starter was dealt: "${nudged.nudge.slice(0, 80)}…"`);
  // Lip-sync Music Video: the chosen genre drives the song style, the artist and
  // every setting; folded into the writer prompt so lyrics + visuals match it.
  const genreKey = tmpl.lipSyncSinger ? genreOrDefault(opts.genre) : "";
  // rap and rock hit hard unless the style, the maker's words about the sound or the idea itself ask for something gentler
  const songHard = !!genreKey && hitsHard(genreKey, opts.songStyle, `${opts.songNote || ""} ${opts.topic || ""}`);
  const g = genreKey ? GENRES[genreKey] : null;
  const genreLabel = g ? g.label : "pop";
  const genreLine = g ? `\nGENRE: ${g.label}. The song must sound like authentic ${g.label} — ${g.song}. The artist and EVERY setting must look like a real ${g.label} music video — ${g.look}.` : "";
  // THE LANGUAGE THE WORDS ARE IN: the one asked for (a story told again names its own), else the shop's.
  // Until 2026-11-23 a caller that passed none meant English — three fallbacks did — and the line said
  // only "Write all captions in this language code: es": the title stayed English. What is HEARD and
  // SHOWN follows the language: every caption, lyric and the title. A "visual" stays in English — it is
  // an instruction for the picture, never shown.
  let shopLang: string | null | undefined = opts.contentLang;
  if (shopLang === undefined || shopLang === null || shopLang === "") {
    try { shopLang = (await db.shop.findUnique({ where: { id: opts.shopId }, select: { contentLang: true } }))?.contentLang; } catch { shopLang = null; }
  }
  // (A SONG MAY BE IN ANOTHER LANGUAGE than the account's: reggaeton in Spanish, K-Pop in Korean — mv-song.ts → SONG_LANGS)
  const sungIn = tmpl.lipSyncSinger ? songLangOf(opts.songLang) : "";
  const langCode = sungIn || normalizeContentLang(shopLang);
  const langName = (sungIn && SONG_LANGS[sungIn].name) || CONTENT_LANGS[langCode] || "English";
  // (PEOPLE TALK LIKE PEOPLE — natural-lines.ts — in an ENGLISH film only: the owner, 2026-12-06, "This would be an English
  //  exclusive problem… I can't speak the other languages to reference or spot check". Any other language: as before.)
  const talkEnglish = langCode === "en";
  // (every language — 12-23: English only until now, so an Urdu film was written for the old engine and its old passes ran over it: The Keeper
  //  was added to the last shot of a story that had its own ghost. LEAN_BRIEF_LANGS=en: as before.)
  const freeLines = !!opts.freeLines && (talkEnglish || (process.env.LEAN_BRIEF_LANGS || "").trim().toLowerCase() !== "en");
  // THE SKETCH ROOM (comedy-room.ts — the owner: "almost like a skit maker, there has to be a punchline and funny stuff"): a
  // comedy is FOUND before it is written — sketches pitched, a separate judge picks the funniest, and the writer is handed
  // it as the film's spine. A lean (English) comedy only, never an episode; any trouble: the idea as it was.
  if (freeLines && tmpl.key === "comedy" && !series && SKETCH_ROOM_ON()) {
    try {
      const { pitchAsk, PITCH_SCHEMA, takePitches, judgeAsk, JUDGE_SCHEMA, takeJudge, sketchBrief, SKETCH_MAX } = await import("./comedy-room");
      const castNames = picked.map((c) => c.name).filter(Boolean);
      const pitched = takePitches(JSON.parse(await anthropicText(pitchAsk({ idea: topic, cast: castNames, seconds: Number(opts.targetSeconds) || undefined }), { model: "claude-opus-5", maxTokens: 3000, jsonSchema: { name: "sketch_pitches", schema: PITCH_SCHEMA as unknown as Record<string, unknown> } })), Number(opts.targetSeconds) || undefined);
      const chosen = pitched.length ? takeJudge(pitched, JSON.parse(await anthropicText(judgeAsk(pitched, topic.slice(0, IDEA_MAX)), { model: "claude-opus-5", maxTokens: 800, jsonSchema: { name: "sketch_judge", schema: JUDGE_SCHEMA as unknown as Record<string, unknown> } }))) : null;
      if (chosen) {
        topic = sketchBrief(topic.slice(0, IDEA_MAX), chosen);
        ideaMax = IDEA_MAX + SKETCH_MAX;
        console.log(`[film] sketch room: ${pitched.length} pitched — chose "${chosen.pitch.title}": ${chosen.pitch.game.slice(0, 120)} / punchline: ${chosen.pitch.punchline.slice(0, 120)}`);
      }
    } catch (e) { console.error(`[film] sketch room skipped: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
  }
  const langLine = langCode === "en" ? "" : `\nLANGUAGE: write every caption — the words that are spoken, narrated or sung — and the title in ${langName}. Every spoken line is THOUGHT in that language, the way people at home really say it today: its own everyday words, short forms, endearments and exclamations, never an English line translated, never bookish. Unless the idea says where it is, it happens where people who speak that language live today, and every "where" says so in a word (a street in a town in Pakistan, a flat in Madrid): its houses, shops, streets and clothes are theirs. A place the idea calls crowded or busy is crowded in its "where". Keep every name exactly as given. Each "visual" and the musicMood stay in English: they are instructions for the picture and the music, never shown or said.`;
  /** the same, for an ask that is about the words alone (a re-fit of the lyrics) */
  const langWordsLine = langCode === "en" ? "" : ` The words stay in ${langName}.`;
  // FRESH EVERY TIME (story-variety.ts) — a STORY format is dealt its names, its kind of opening and, where
  // the idea leaves it open, its angle; never what this maker's last stories were dealt. (The owner,
  // 2026-11-24: "some of the stories or character generic names seem to be similar or repetetive".)
  // …and A TOLD STORY IS DEALT ITS SHOT PLAN (story-shots.ts): how each scene is SEEN.
  const storyFormat = !!tmpl.dialogue && !tmpl.lipSyncSinger && !tmpl.sung;
  // A LONG SCRIPT IS WRITTEN IN PARTS (film-length.ts): one answer up to six acted shots or twelve told scenes —
  // a whole film until 2026-11-25 — and a longer one PLANNED first, then written a part at a time, each by the
  // brief below. `partSizes` has one entry for a film short enough to be written as it always was.
  const way: FilmWay = narrated ? "narrated" : "acted";
  // (ONE THINKING CALL WRITES THE WHOLE FILM — the owner, 12-18: "we are not writing novels, i dont understand why it takes so
  //  long for a script"; "it should be faster with active brain solving it". Parts were for a writer that could not hold a
  //  film in its head: a plan, then five calls. The thinking writer holds up to 24 acted shots in one answer.
  //  THINKING_ONE_CALL=off: in parts, as before.)
  const thinkingOn = (process.env.THINKING_WRITER || "").trim().toLowerCase() !== "off";
  const oneCall = thinkingOn && way === "acted" && scenes <= 24 && (process.env.THINKING_ONE_CALL || "").trim().toLowerCase() !== "off";
  const partSizes = storyFormat && !oneCall ? scriptParts(way, scenes) : [scenes];
  const inParts = partSizes.length > 1;
  let usedByMaker: Used = { names: [], openers: [], keys: [] };
  if (storyFormat) {
    try {
      usedByMaker = usedBefore(await db.asset.findMany({ where: { shopId: opts.shopId, type: "VIDEO_AD" }, orderBy: { createdAt: "desc" }, take: 14, select: { bodyJson: true } }));
    } catch { /* a story is written without the list */ }
  }
  // (names that must stay usable: the cast the maker chose, and a series' own people)
  const keptNames = [...picked.map((c) => c.name), ...(series?.characters || []).map((c) => String(c).split(/[,:—–(]/)[0].trim()).filter(Boolean)];
  // (…and the IDEA'S OWN WORDS are never on the never-list — story-variety.ts → namesToAvoid, 2026-12-02: two rendered nurse films had
  //  cast "THE PATIENT IN BED NINE", so every later plan of that idea was told "Never one of these …: THE PATIENT IN BED NINE" beside
  //  FIGURE_PLAN's "its name exactly as the idea calls it", and answered "THE PATIENT IN BED NINE's role, named here as CORDELIA".
  //  ACTED_FIGURE_NAME=off: the list as before, the chosen cast's names only kept off it)
  const avoidNames = namesToAvoid(usedByMaker.names, { keep: keptNames, idea: figureNameOn() ? topic : "" });
  const fresh: Fresh | null = storyFormat ? dealFresh(tmpl.key, Math.random, { ...usedByMaker, names: avoidNames }, keptNames) : null;
  // (AN ACTED HORROR FILM WITH THE GRAMMAR ENDS ON THE IDEA'S OWN QUESTION, answered — acted-grammar.ts → ENDS_WHERE_IT_LIVES,
  //  ENDS_PLAN — so it is dealt no "how it ends": "the rescue is the trap" for an idea with no rescue, "the one telling it is the
  //  danger" for a film with no teller, "the last line turns to whoever is listening" beside a last shot with no line. The
  //  writer lab, round 2. Its kind of horror is still dealt.)
  if (fresh && !narrated && !!tmpl.dialogue && tmpl.key === "horror" && grammar.beats) delete fresh.ending;
  // (…nor, when the maker typed an idea, its KIND of horror: "the figure at the foot of the bed that only one person can see"
  //  was dealt to an idea whose engine verdict was "whose figure — NONE", and "a double" or "a job that pays far too well" to
  //  ideas that are neither — a second premise beside the idea, in a film of 23 seconds. A starter dealt for an empty idea box
  //  is an idea too (nudgeFor, above): it has a premise of its own. The writer lab, round 3.)
  if (fresh && !narrated && !!tmpl.dialogue && tmpl.key === "horror" && grammar.beats && topic.trim()) delete fresh.kind;
  const freshLine = fresh
    ? freshBrief({ template: tmpl.key, fresh, used: { ...usedByMaker, names: avoidNames }, narrated, open: !series, english: langCode === "en", small: !!tmpl.childSafe, language: langName })
    : "";
  // (a story told in parts is planned a part at a time: each opens by showing where we are and ends on somebody —
  //  and a plan is dealt for twenty-four scenes at most)
  let camPlan = narrated ? (inParts ? partSizes.flatMap((n) => planShots(n)) : planShots(scenes)) : [];
  // …and AN ACTED FILM'S SHOTS HAPPEN (acted-staging.ts). The KIND of thing that happens in a shot is shown
  // to its writer by a few examples DEALT for this film — a fixed example comes back as the story.
  const acted = !!tmpl.dialogue && !narrated;
  // (the overfit audit, 2026-12-06 — §4.4: a genre that does not frighten is never dealt the dark ones — plainWords)
  const actIdeas = acted ? eventIdeas(Math.random, 4, !!tmpl.childSafe, plainWords) : [];
  // …AND A NEW GENRE'S OWN LIGHT, with every place (film-genres.ts → genreLook); its WHERE example one of its own places,
  // dealt — every acted film's was "a dim old diner at night". "" and the diner, as before, for every other template.
  const lookWords = acted ? genreLook(tmpl.key, tmpl.sceneHint) : "";
  const whereEx = lookWords ? backdropsOf(tmpl.key)[Math.floor(Math.random() * backdropsOf(tmpl.key).length)].where : "a dim old diner at night, rain on the windows";
  // (the example a cast is described by carries a DEALT name: the one it used to carry, "Pip", came back
  //  as a character's name in story after story)
  const exName = fresh ? (tmpl.childSafe ? fresh.names.small[0] : fresh.names.f[0]) || "Pip" : "Pip";
  const exLook = tmpl.childSafe
    ? "a cheerful 3-year-old boy with curly brown hair, round cheeks, a red-striped shirt and blue overalls"
    : "a wiry night-bus driver in her forties with a shaved head, round glasses, a mustard cardigan and a steel thermos";
  // (a music video's artist and co-stars are the music video's: a story never takes them)
  const artistName = tmpl.lipSyncSinger ? (opts.artistName || "").trim().slice(0, 60) : "";
  const castNames = tmpl.lipSyncSinger ? (opts.castNames || []).map((n) => (n || "").trim()).filter(Boolean).slice(0, 4) : [];
  const coStars = castNames.length
    ? ` Named co-stars who ALSO appear — use THESE EXACT names and NEVER invent other named people: ${castNames.join(", ")}. In every scene where more than the singer appears (a band, friends, a dance, a crowd of known faces), NAME which of them is there IN that scene's visual (e.g. "${castNames[0]} plays guitar beside ${artistName || "the singer"}"), so those scenes feature the real cast — not strangers. Everyone a VISUAL names is DRAWN in that picture: name someone only when they are IN the shot — never as the owner of a thing ("${castNames[0]}'s car"; say "a car").`
    // No co-stars picked = a SOLO artist. The old wording ("you may add ONE unnamed bandmate") still got a
    // NAMED stranger written into the cast and the lyrics ("Treyvon on the beat" in a solo video).
    : " You may put ONE other person in a scene's visual, a bandmate or a dancer — but NEVER give them a name, NEVER list them in \"cast\" and NEVER mention them in the lyrics: \"cast\" has exactly ONE entry, the artist. Anyone else in a picture is said by what they are (\"two friends\", \"a couple dancing\", \"the crowd\"): a first name in a visual is always the artist's, and nobody else is ever called by the artist's name.";
  // (12-30, a live solo video with OMAR: the scene words called him "her" and named two dancers "Omar and Juno" — a second Omar.
  //  The pronouns are said with the gender now, and the solo rule says how everybody else is written.)
  // Each avatar HAS a gender (the tester's bug: a female avatar got written — and sung — as male). State
  // it so the writer never casts a man in a woman's role/clothing (or a dress) or vice versa.
  const genderBits: string[] = [];
  if (artistName && opts.artistGender) genderBits.push(`${artistName} is ${opts.artistGender === "f" ? "FEMALE (a woman: she/her)" : "MALE (a man: he/him)"}`);
  for (const c of (opts.castGenders || [])) if (c && c.name && (c.gender === "m" || c.gender === "f")) genderBits.push(`${c.name} is ${c.gender === "f" ? "FEMALE (a woman: she/her)" : "MALE (a man: he/him)"}`);
  const genderLine = genderBits.length ? `\nCAST GENDERS — honour these EXACTLY: ${genderBits.join("; ")}. NEVER put a man in a woman's role, description or clothing (a dress, "his girlfriend"), nor a woman in a man's — match each person's stated gender in every scene, outfit and pronoun.` : "";
  // Kill "AI slop" names/pets WITHOUT banning atmosphere: the writer kept inventing a dog + NAMED
  // extras nobody asked for, but a crowd at a show or passersby on a street are fine and wanted.
  const noSlop = " Do NOT invent any uninvited NAMED or featured characters, or animals/pets (no dogs, cats) — the only recurring, named people are the cast above. Incidental UNNAMED background people (a crowd at a show, dancers, passersby on a street) are fine and encouraged where the setting calls for them.";
  // A CREATURE THE MAKER CHOSE FOR A HORROR IDEA THAT CALLS ITS THREAT SOMETHING ELSE (premise-rules.ts →
  // chosenThreat): the tester's "a dark shadow standing under the old tree", made with the werewolf chosen, came
  // back with the werewolf standing beside the boy — a grown man by then — in a lit bedroom from the first shot.
  // In an acted film the chosen creature is then the THING, not one of the two who talk.
  // (what each one IS comes from the page when it knows — a guess from the look's first words read "a huge, lean
  //  werewolf that…" as a person, cut at its comma, and the third live preview kept the werewolf in the cast)
  // (…read from the look WITHOUT its tag — character-mark.ts: "a mask with glowing eyes" that a hero always has is not a
  //  creature's face)
  const threatNames = tmpl.key === "horror" ? picked.filter((c) => c.kind === "monster" || (!c.kind && keepGuess(peelMark(c.desc).text).kind === "monster")).map((c) => c.name) : [];
  const actedThreat = acted && threatNames.length > 0;
  // A TOLD STORY NEVER SAYS ITS CHOSEN CREATURE'S CATALOGUE NAME (premise-rules.ts → threatUnnamed, 2026-12-12: "…before The
  // Keeper ever moved"): the writer is told so, and the name is taken out of every caption after the writing. Its VISUALs
  // keep the name — a picture is drawn from it. Not a creature that tells its own story, nor one the idea itself names.
  const toldUnnamed = narrated ? threatsToUnname(threatNames, topic).filter((n) => !teller || n.trim().toLowerCase() !== String(teller).trim().toLowerCase()) : [];
  // …AND NO ACTOR'S NAME AT ALL (premise-rules.ts → castUnnamed, 2026-12-14 — the owner: "The narrator shouldn't be saying the
  // actors names"): every genre, Pictures and Video alike — but a name the maker's own idea uses on purpose, and the teller.
  const toldUnsaid = narrated && storyFormat ? threatsToUnname(picked.map((c) => c.name), typedIdea).filter((n) => !teller || n.trim().toLowerCase() !== String(teller).trim().toLowerCase()) : [];
  const toldPeopleUnsaid = toldUnsaid.filter((n) => !toldUnnamed.includes(n) && !threatNames.includes(n));
  const nameCalled = (n: string): string => { const c = picked.find((x) => x.name === n); return threatNames.includes(n) || c?.kind === "monster" ? threatCalled(c?.desc) : personCalled(c?.desc); };
  // …and in an ACTED film it is told apart from the cast, not as one of it: told "the cast is already chosen:
  // Howl … (a chosen creature that is the threat excepted)", the writer kept Howl in "cast" and invented one boy
  // — the two the film puts in every shot, the werewolf beside the boy again (live preview, 2026-11-24). Now
  // the cast it is given is the chosen PEOPLE only (none: it invents the two, as for any acted film), and the
  // creature comes after, as THE THREAT; whatever "cast" comes back is held to that below.
  const castChosen = actedThreat ? picked.filter((c) => !threatNames.includes(c.name)) : picked;
  // (THE FILM'S GRAMMAR — the PEOPLE an acted film was given, when the grammar lets it have more than two: with three or
  //  four of them the writer is told TWO TO A PLACE — acted-grammar.ts → twoPerPlace. Two or fewer: nothing changes.)
  const grammarPeople = acted && grammar.pairs ? castChosen.filter((c) => c.kind !== "monster").map((c) => c.name) : [];
  const threatBrief = actedThreat
    ? `\nTHE THREAT — chosen by the maker: ${picked.filter((c) => threatNames.includes(c.name)).map((c) => `${c.name}${c.desc ? ` — ${c.desc}` : ""}`).join("; ")}.${chosenThreat(threatNames, true)}`
    : opts.ownThing && acted
      ? `\nTHE THREAT — the idea's own: ${opts.ownThing.name} — ${opts.ownThing.look}. It is drawn once, from these words. Every VISUAL it is in calls it ${opts.ownThing.name}, and says nothing else of how it looks. What it does comes from the idea.`
      : "";
  // ROUND 13 — ACTED_CAST_PLAIN (acted-grammar.ts → castPlain): an ACTED horror film's writer is handed a stock actor's look without
  // the ad persona's smile — JAMAL's "with a big joyful laugh" made him the joker of every nurse script (8 of his 33 lines tagged to
  // smile). Only these words: never the portrait, never another genre or a told story. ACTED_CAST_PLAIN=off: as before.
  // (every stock look on the roster — castPlain only changes a look that holds one)
  // (a told story's writer gets the look WITHOUT its clothes — story-wardrobe.ts → lookWithoutWear: what they wear is the story's)
  const castPlainFor = (desc: string): string => (acted ? castPlain(desc, { horror: tmpl.key === "horror", stock: AVATARS.map((a) => a.desc) }) : narrated ? lookWithoutWear(desc) || desc : desc);
  const pickedLine = castChosen.length
    ? `\nTHE CAST IS ALREADY CHOSEN — write the story for exactly these characters: ${castChosen.map((c) => `${c.name}${c.desc ? ` — ${castPlainFor(c.desc)}` : ""}`).join("; ")}. Return them as "cast": ONE entry each, in this order, EACH STARTING WITH THE CHARACTER'S EXACT NAME followed by that fixed look (e.g. "${castChosen[0].name}, …"). Use these exact names in every scene and never rename them.${acted && castChosen.some((c) => wornNow.has(c.name)) ? ` WHAT THEY WEAR IS CHOSEN TOO — ${castChosen.filter((c) => wornNow.has(c.name)).map((c) => `${c.name}: ${wornNow.get(c.name)}`).join("; ")}. Write exactly these clothes wherever clothes are said, never others.` : ""} THE CHOSEN CAST PLAY THE IDEA'S ROLES: when the idea names its own characters or roles (\"BARNABY\", \"the Duchess\", \"my brother\"), each chosen character plays one of them — in the order the idea brings them in — called only by the chosen name, and the role is fitted to whoever plays it (a Duchess played by a man is a Duke, a sister played by a man is a brother). The idea's own names for those roles are never used. Only a role left over once every chosen character has one is somebody else. A character who is a creature or a cartoon stays exactly that — never turn them into a person.${acted && !castChosen.some((c) => wornNow.has(c.name)) ? " NEVER say what a chosen character WEARS — not in \"cast\", not in any visual: no garment, colour of clothing, uniform or costume on them. Each is dressed once for the whole film, elsewhere; a visual says what they DO." : ""}${narrated ? " That fixed look fixes their FACE, HAIR and BUILD — not their clothes: what each one WEARS in this story ends their entry, by the ONE EXACT OUTFIT rule below, dressed for the job or role the idea gives them." : ""}${narrated ? " Anyone else who is SEEN in more than one scene (a child, a partner, a friend, a parent, a victim) IS added to \"cast\" — up to FOUR more recurring characters: give each a simple first name and add them after the chosen ones, each entry starting with the name followed by one fixed, vivid look (their age said plainly)." : castChosen.length < 2 ? " The story needs a second voice: invent ONE more character with a simple first name, described just as vividly, and add them to \"cast\" after the first." : freeLines ? ` ${ALSO_PEOPLE}` : " Do NOT add any other named character."}${noSlop}${actedThreat ? "" : chosenThreat(threatNames, acted)}`
    : "";
  const castLine = pickedLine ? pickedLine : opts.ownPeople && !tmpl.sing ? `\n${OWN_PEOPLE}${noSlop}` : tmpl.castBible
    ? (tmpl.sing && !tmpl.childSafe
      ? (artistName
        ? `\nThe artist is named "${artistName}" — use THIS EXACT name everywhere; do NOT give them a stage name, alias, rap name or ANY other name. Return "cast" as an array of vivid FIXED visual descriptions, EACH STARTING WITH THE PERSON'S EXACT NAME: the FIRST entry is ${artistName} (e.g. "${artistName}, a singer with long dark wavy hair and a black leather jacket")${castNames.length ? `, then ONE entry for EACH co-star, in this order and with these EXACT names — ${castNames.map((n) => `"${n}"`).join(", ")} (e.g. "${castNames[0]}, …")` : ""}. Every scene's VISUAL and caption must use ONLY these exact names — NEVER a made-up or stage name.${coStars} Every scene's VISUAL features this SAME performer.${noSlop}`
        : `\nFirst invent the ARTIST and return it as "cast": an array whose FIRST entry is ONE vivid, FIXED visual description of the singer to reuse in every scene (e.g. "Mia, a 25-year-old singer with long dark wavy hair, a black leather jacket and silver hoop earrings").${coStars} Every scene's VISUAL must feature this SAME performer, described the same way.${noSlop}`)
      // AN ACTED SCENE IS TWO PEOPLE (dialogue-cast.ts): the film is shot as a two-shot, so the cast the
      // writer invents for one is exactly two, each with ONE word for a name — "Grandpa Joe" was read as
      // "Joe" by the shot builder and matched nobody's portrait, and a third character had no mouth at all.
      : tmpl.dialogue && !narrated
      ? `\nFirst invent the TWO characters who carry this scene and return them as "cast": exactly two entries, each ONE vivid, FIXED visual description to reuse in every shot, starting with the character's name — a simple ONE-WORD first name (e.g. "${exName}, ${exLook}"; never a title or two words such as "Grandpa Joe" or "Mr. Alvarez"). Every shot's VISUAL has these same two in it, called by these exact names — their looks are said HERE, once, and never repeated in a VISUAL.${noSlop}`
      : `\nFirst invent a small RECURRING CAST (2-3 characters) and return it as "cast": an array where each entry is ONE vivid, FIXED visual description to reuse in every scene (e.g. "${exName}, ${exLook}"). Every scene's VISUAL must feature these same named characters, described the same way.${noSlop}`)
    : "";
  // PROPS & MOVES (SPEC-S16, character-mark.ts). The owner, 2026-11-26: "Anime characters would have specific clothing's -
  // specific props … Or goku and his signature moves yanno? … (props) that often show in scenes" · "Specific swords or
  // styles". A TOLD story's characters each have ONE thing they always have — every lead of a fantasy, sci-fi, thriller,
  // action or anime story, and anybody else's where it fits — and maybe a move of their own, written at the END of their
  // cast entry as a tag; every VISUAL they are in names the thing, and the one or two scenes that show the move say so
  // ("move"). Said right after the cast (and the threat), in the whole story, its plan and each part. Its examples are
  // DEALT, like the cast's example name: a fixed example comes back as the story. A cast the maker chose brings only what
  // its cards give it. Told only: acted props are later (S16d).
  // …AND AN INVENTED THING OR MOVE IS AN ANIME STORY'S ONLY (2026-11-26). The tester, of the first stories told after this
  // shipped: "drama voice doesn't match screen movement" — and the owner: "the paths deliver output, but now inaccurately,
  // like a step back". The writer had been asked to give characters things "where it fits the story" in EVERY genre, and it
  // did: a Thanksgiving drama's brother "found his own watch and gripped it tight", a bedtime horror's father always carried
  // "a battery lantern torch", a comedy's footman had a special move — none of it in the member's idea, and every one of
  // them said in each picture's words. A photoreal story is the member's idea, told: nothing is added to its people. A
  // character the MAKER chose still brings what their own card gives them, in every format (the owner, 2026-11-26: "don't
  // restrict props") — then the writer is told only to keep that.
  const inventMarks = !!tmpl.drawn;
  const chosenMarked = castChosen.some((c) => !!peelMark(c.desc).mark);
  const markBrief = narrated && storyFormat && (inventMarks || chosenMarked) ? `\n${markWriter({ drawn: !!tmpl.drawn, childSafe: !!tmpl.childSafe, horror: tmpl.key === "horror", lead: markLead(tmpl.key, !!tmpl.drawn), chosen: castChosen.length > 0, invent: inventMarks, name: exName, things: dealMarkThings(Math.random, { weapons: !tmpl.childSafe && tmpl.key !== "horror" }) })}` : "";
  const prodLine = tmpl.needsProduct && opts.productTitle
    ? `\nTHE PRODUCT being advertised: "${opts.productTitle.slice(0, 80)}"${opts.productDescription ? ` — ${opts.productDescription.slice(0, 300)}` : ""}. Make it the HERO of the gag — the funny payoff features or revolves around this exact product. Say ONLY what is true of it; invent no claims, specs, prices or reviews.`
    : "";
  // Narrated templates want each caption to BE the narrator's spoken line for
  // that beat (a flowing voiceover); others want a short on-screen hook.
  // EXACT-LENGTH short cuts (10s / 20s): the video is cut to exactly scenes×10 seconds, and the music
  // engine sings roughly ONE lyric line every 5 seconds then stops (measured on music-1.5: 2 lines → 11s,
  // 4 → 20s, 6 → 26s, 8 → 34s). A full verse-chorus song written for a 10-second video just gets chopped
  // off mid-verse, so the short cuts get a hook sized to their length instead.
  // (All of this goes by the video's length in SECONDS — a 20-second video is a short cut whether it is
  // two ten-second scenes or four five-second ones.)
  const shortCut = videoSecs <= 20;
  // THE SONG IS WRITTEN TO THE LENGTH ITS ENGINE WILL SING IT AT (mv-song.ts — measured, and shared with
  // the render so the song that is written is the song the engine it is given to can sing):
  //  · the FULL-LENGTH engine (a minute and up) arranges a whole song at a line every 4-5 seconds: about
  //    videoSecs ÷ 4.2 lines — a little LONGER than the video, so it is trimmed with a fade rather than
  //    repeated;
  //  · the SHORT engine sings the sheet once at the genre's pace (rap and rock about 3.2 words a second,
  //    pop 2.2, country 2.0) and stops: about that many words for every second of video, up to what the
  //    engine takes. (It used to be given "a line a scene" — six lines for 30 seconds — and had sung them
  //    all by 15–17 s: the first live videos of five-second scenes repeated their first half.)
  const fullSong = songEngineFor(videoSecs) === "full";
  // WHO SINGS IT decides the count (mv-song.ts): Google's engine holds the length it is told, so its songs are counted in lines and
  // words of their own, and their tempo is the song's — never moved to fit
  const googleSong = !!genreKey && googleSings(genreKey) && GOOGLE_LANGS.includes(langCode);
  const rateKey = paceKey(genreKey, langCode);
  const fullLines = googleSong ? googleLines(videoSecs) : fullSongLines(videoSecs);
  // THEIR OWN BEAT (beat-combine.ts): sung alone to it the singer takes a whole bar or two a line whatever is asked, so the COUNT
  // comes from the beat — on a 140 bpm beat a 20-second song holds five lines, not the eight the engine's own beat would
  // (a sung line takes longer than a rapped one: beat-combine.ts beatPlan)
  const beatRap = genreKey === "rap";
  // (sung, it is what the song HOLDS — about a line every six seconds — and not one more because there is a scene for it; a scene
  //  with no line of its own takes half a neighbour's, and the singer is handed the halves joined: beat-combine.ts beatPlan, sheetFor)
  const beatFit = tmpl.lipSyncSinger && opts.songBeatBpm && opts.songBeatBpm > 40 ? beatPlan(videoSecs, opts.songBeatBpm, beatRap, scenes) : null;
  const onBeat = beatFit ? beatFit.lines : 0;
  // (…and a line no longer than the singer gets through in a line's time: beatPlan, said to the writer in words too)
  const beatSyl = beatFit ? beatFit.syllables : 0, beatWords = Math.max(3, Math.round(beatSyl / 1.4));
  const songWords = onBeat ? onBeat * beatWords : songWordsFor(rateKey, videoSecs);
  const sceneWords = onBeat ? Math.max(3, Math.round((onBeat * beatWords) / Math.max(1, scenes))) : sceneWordsFor(rateKey, sceneSec, videoSecs);
  // how much lyric falls in one scene — on the short engine a RANGE with both ends, said as lines too
  // (mv-song.ts sceneWordRange: "about 11 words" got 13-14, "about 11, never more than 13" got 7-9)
  const sceneRange = onBeat ? { lo: Math.max(2, sceneWords - 1), hi: sceneWords + 2 } : sceneWordRange(rateKey, sceneSec, videoSecs);
  const perScene = fullSong
    ? (sceneSec === 5 ? "1 line — half a line where the tempo is slow, 2 where it is fast" : "1-3 lines, by the tempo")
    : `between ${sceneRange.lo} and ${sceneRange.hi} words (${wordsAsLineCount(sceneWords)})`;
  const songShape = onBeat
    ? `This video runs ${videoSecs} seconds and THE BEAT IS ALREADY MADE: ${Math.round(opts.songBeatBpm!)} bpm, and the song is sung over that very recording. THE COUNT (measured on this singer, on a beat like it): a line takes about ${(beatRap ? beatLineSeconds(opts.songBeatBpm!) : SUNG_LINE_CYCLE).toFixed(1)} seconds, so the song is EXACTLY ${onBeat} short lyric lines in TOTAL — ${beatWords - 1} to ${beatWords + 1} words each and NEVER MORE THAN ${beatSyl} SYLLABLES in a line, about ${songWords} words — spread over the ${scenes} scenes (${perScene} per scene). Every scene sings something: with fewer lines than scenes, a line is broken at its breath across two neighbouring scenes, each part its own caption. COUNT the lines before you answer: one more and it is cut off by the end of the video. COUNT THE SYLLABLES of each line too: this singer gets through ${beatSyl} in a line's time and no more, so a longer line takes two lines' time and the LAST line of the song is never heard. Short is not thin: the best lines here are four or five words that land. A line they typed stays exactly as typed; when it is longer than ${beatSyl} syllables it counts as TWO of your ${onBeat} lines. ${onBeat <= 4 ? "It is a short cut: one hook, said so it lands, with no verse to set it up." : "A short verse and a hook that comes back — WRITE THE HOOK OUT each time it is sung."} Give the tempo in musicMood as ${Math.round(opts.songBeatBpm!)} bpm.`
    : fullSong && googleSong
    ? `This video runs ${videoSecs} seconds and the song must END with it. THE COUNT (measured on this singer): about ${fullLines} short lyric lines in TOTAL — one either way at most, whatever the tempo — spread over the ${scenes} scenes (${perScene} per scene). Every scene sings something: with fewer lines than scenes, a long line is broken at its breath across two neighbouring scenes, each part its own caption, and a part of four words or fewer counts as HALF a line. COUNT them before you answer: more and the last lines are cut off by the end of the video, fewer and the singer runs out early. Verses carry the story forward and a hook comes back two or three times — WRITE THE HOOK LINES OUT again every time they are sung. Keep every line short (10 words or fewer).`
    : fullSong
    ? `This video runs ${videoSecs} seconds and the song must END with it. THE COUNT (measured on this singer): a sung line takes about two bars — or ONE bar when the tempo is under 80 bpm — and the first word comes about four seconds in. For ${videoSecs} seconds that is: ${tempoTable(videoSecs)} (a half-time trap or drill beat counts at 0.7 of its written tempo). Choose the tempo that suits THIS song, take ITS count, and write exactly that many short lyric lines in TOTAL — one either way at most — spread over the ${scenes} scenes (${perScene} per scene). Every scene sings something: at a slow tempo there are fewer lines than scenes, so a long line is broken at its breath across two neighbouring scenes — each part is its own caption, and a part of four words or fewer counts as HALF a line. COUNT your lines against your tempo before you answer, and give that tempo in bpm in musicMood. More lines than the count and the last lines are cut off by the end of the video; fewer and the singer runs out early. (About ${fullLines} lines is the middle of the road.) Verses carry the story forward and a hook comes back two or three times — WRITE THE HOOK LINES OUT again every time they are sung. Keep every line short (10 words or fewer).`
    : `This video runs ${videoSecs} seconds. In this genre the music engine sings about ${SING_RATE[rateKey] || 2.2} words a second and STOPS when the words run out, so the lyrics must be the right LENGTH: about ${songWords} words in TOTAL (${wordsAsLines(songWords)}), spread evenly — ${perScene} in every scene. Count them. Too few and the song ends before the video does; and never more than ${Math.min(SHORT_ENGINE_WORDS + 3, Math.round(songWords * 1.12))} words or 570 characters (the engine takes no more). ${shortCut ? "It is a short cut: one hook, with no verse to set it up." : "A short verse, a hook that comes back, a second short verse, the hook again — WRITE THE HOOK OUT each time it is sung."}`;
  const captionShape = fullSong
    ? `• CAPTION — the SHORT lyric line${sceneSec === 5 ? "" : "s"} sung in THIS scene (${perScene}), separated by " / ". Read in order, all ${scenes} captions joined ARE the complete ${genreLabel} song, with the chorus written out each time it returns. EVERY scene has one — the song plays on through a cut scene — and a caption is ONLY words to be sung: never a note about the scene ("instrumental", "no chorus here", "dance break"). Authentic to ${genreLabel}.\n`
    // (both ends of the range are said: fewer and the song runs out before the video, more and each
    //  scene's words are sung a scene late — both seen on live featured tests)
    : `• CAPTION — the lyric sung in THIS scene: ${perScene}, its lines separated by " / ". COUNT the words of every caption — fewer than ${sceneRange.lo} and the song runs out before the video ends, more than ${sceneRange.hi} and they cannot be sung while the scene is on screen. EVERY scene has one — a cut scene too: the song does not stop for it. Read in order, all ${scenes} captions joined ARE the complete ${genreLabel} ${shortCut ? "hook" : "song"}. Authentic to ${genreLabel}.\n`;
  // THE MAKER'S OWN WORDS, laid over the scenes before anything is asked (mv-own-song.ts): nothing below may change one
  const ownLines = tmpl.lipSyncSinger ? ownWordLines(opts.ownWords) : [];
  const ownCaps = ownLines.length ? spreadLines(ownLines, scenes) : null;
  const ownAsk = ownCaps
    ? `THE WORDS OF THIS SONG ARE ALREADY WRITTEN — by the artist, and they are final. Whatever is said above about writing lyrics is done; what is left for you is the song's TITLE (from their own hook), its "musicMood" — a beat made for exactly these words — and what we SEE while each part of them is sung.\nTHE WORDS, scene by scene:\n${ownCaps.map((c, i) => `  ${i + 1}. ${c}`).join("\n")}`
    : "";
  // WHAT EACH SCENE IS FILMED AS. A music video is a few performances intercut with cut scenes, and which
  // is which is decided by the shot list — so the writer is told, scene by scene, and writes a scene that
  // fits its shot (see SHOT_NOTES).
  // A FEATURED VERSE (mv-feature.ts): co-stars the maker asked to SING part of the song, in their own
  // voice. Only a picked co-star can be featured, and only in a video long enough to share. With one,
  // the roles are dealt so there is a second performance for them to be seen singing.
  const castList = castNames.slice(0, MAX_COSTARS);
  const askedFeat = tmpl.lipSyncSinger && videoSecs >= FEATURE_MIN_SECONDS
    ? castList.filter((n) => (opts.featureNames || []).some((f) => singerOf({ singer: f }, [n]) === 0))
    : [];
  // A SONG THE MAKER BROUGHT (the owner, 2026-12-31: "it would need to judge voices for the parts to make sure they are sang
  // properly" — and "a certain song could have the same singer trying different octaves and tones also"): what is heard never
  // decides there IS a second singer — the maker does, by picking a feature. It only says WHERE that feature is seen singing
  // (mv-feature.ts → heardPlan): on the stretches a clear step away from the artist's voice. No clear step, and the feature
  // is dealt the plan a song of ours gets; the maker switches who sings a scene on the storyboard. Nothing is re-voiced.
  const brought = !!tmpl.lipSyncSinger && Array.isArray(opts.songHz) && askedFeat.length > 0;
  // (a STUDIO SESSION — mv-set.ts — is the artist at the microphone: its own cadence and its own shot list)
  const studioSet = !!tmpl.lipSyncSinger && mvSetOf(opts.mvSet) === "studio";
  const cadenceFor = (n: number): ShotRole[] => Array.from({ length: n }, (_, i) => (studioSet ? studioRole(i, n) : defaultRole(i, n, sceneSec)));
  const heardFor = (n: number) => heardPlan(featureRoles(cadenceFor(n)), (opts.songHz || []).slice(0, n), {
    artist: opts.artistGender, feature: castList.indexOf(askedFeat[0]),
    featureGender: (opts.castGenders || []).find((c) => c && singerOf({ singer: c.name }, [askedFeat[0]]) === 0)?.gender,
  });
  const heard = brought ? heardFor(scenes) : null;
  const featured = heard?.split ? askedFeat.slice(0, 1) : askedFeat;
  const rolesFor = (n: number): ShotRole[] => {
    const h = heard?.split ? heardFor(n) : null;
    if (h?.split) return h.roles;
    const cadence = cadenceFor(n);
    return featured.length ? featureRoles(cadence) : cadence;
  };
  const roles = rolesFor(scenes);
  // WHO SINGS EACH SCENE is dealt BEFORE the song is written (mv-feature.ts defaultFeaturePlan) and the
  // writer is told it scene by scene, in the shot list. It used to be left to the writer ("give them two
  // or three scenes in a row…") and re-dealt by rule when its marks could not be filmed — which left the
  // PICTURES behind: a sheet came back with the co-star's performance written into the last cut scene
  // ("KEIKO sings to camera alone…") and the artist singing in the scene that was dealt to her
  // (2026-11-22). One plan, said before and used after.
  const featPlan: number[] = heard?.split ? heard.singers : featured.length ? defaultFeaturePlan(roles, sceneSec, featured.map((n) => castList.indexOf(n))) : [];
  // (a co-star's verse is a PERFORMANCE of theirs and nothing else — they are heard only while they are
  //  seen singing: mv-feature.ts voiceWindows)
  const shotLine = (i: number): string => {
    const who = roles[i] === "perform" && featPlan[i] >= 0 ? castList[featPlan[i]] : "";
    return who
      ? `  ${i + 1}. PERFORMANCE — ${who}'S VERSE: ${who} sings straight to camera, ALONE in the shot (the artist is not in it); "singer": "${who}"`
      : `  ${i + 1}. ${studioSet ? studioShotNote(roles[i], i) : SHOT_NOTES[shotSlot(roles[i], i)]}`;
  };
  const shotPlan = tmpl.lipSyncSinger ? Array.from({ length: scenes }, (_, i) => shotLine(i)).join("\n") : "";
  const hasCoStars = castNames.length > 0;
  const featNames = featured.join(" and ");
  const featLine = featured.length
    ? `A FEATURED VERSE — ${featNames} ${featured.length === 1 ? "sings" : "each sing"} part of this song, like a featured artist on a real record. The scene marked "…'S VERSE" in the shot list IS that verse: set "singer" to their exact name in it and in no other scene. Its lyric lines are THEIR words, in their own voice: their side of the story, answering the artist — a complete thought that starts and ends inside that one scene, because they are heard only while they are on screen. It gets the SAME count as any other scene (${perScene}) and not a line more: a verse that runs on is still being sung after the picture has cut away, and is finished in the artist's voice. Every other scene is the artist's — leave "singer" out of it. End the title with "(feat. ${featNames})".\n`
    : "";
  // WHAT A STORY'S PLACES ARE, and how a scene says which one it is set at — the two halves of what a told story's
  // writer is asked about its places (below), apart so that a long story's PLANNER can be asked the first and each
  // of its parts told the second (film-length.ts → planBrief).
  const PLACES_ARE = `the ONE or TWO places or things this story keeps coming back to — a house, a boat, a shop, a street, a car — each written as "name: look": a short plain name ("the ferry", "the lighthouse", "the bakery"), a colon, then ONE fixed description of 15-30 words — its shape, colours and materials, and two or three details that make it THIS one and no other (e.g. "the ferry: an old low black wooden river ferry with a small square wheelhouse at its stern, one iron lantern hook at its bow and a worn plank deck with a low rail"). Only what at least TWO pictures are set at, in or on; never a person or an animal; no weather or time of day in it; an empty list when the story has no such place.`;
  const PLACE_FIELD = `Every VISUAL set there calls it by that exact name ("on the ferry", "at the door of the lighthouse"). And every scene also has a third field, PLACE: the name of the one of them that picture is set at, in or on — exactly as it is written in "places" — or "" when it is set somewhere else.`;
  // (the last words of ONE_TAKE, acted-staging.ts — true of a film written in one answer, and not said to one
  //  scene of a long film: whether the film comes back to a place is its plan's)
  const NEVER_BACK = " For the same reason the film never comes BACK to a place it has left.";
  /** THE BRIEF — for a whole film (`part` null: the brief exactly as it was before a film could be long), for the
   *  PLAN of a long one ("plan"), or for ONE PART of it: `scenes` shots, seen as `camPlan` says, standing where
   *  `part` says in the plan. (Not indented, on purpose: every line down to `return prompt` is the brief as it has
   *  been written, failure by failure — it reads the same in a blame, and merges with a change to any one line.) */
  type PartOf = { plan: FilmPlan; index: number; /** the lines already written, part by part */ said: string[][]; seenAs?: string; /** (the scene that ENDS a long horror film, with the grammar's beats — acted-grammar.ts → endsScene) the place the threat lives in, when this scene is set there, and what the scenes before it set up */ threat?: string; setUp?: string[]; /** (a scene of a long horror film with the grammar's beats that does NOT end it — acted-grammar.ts → pointsOnlyHere) the place the threat lives in, when this scene is set somewhere else; the writer lab, round 3 */ away?: string };
  // (a long HORROR film with the grammar whose plan cast NOBODY to fear — nobody picked a monster, and its cast has no entry
  //  after the two: OWN_FIGURE's "none". The scene that ends it is told its ending without a figure — acted-grammar.ts →
  //  grammarBrief's part.none, reviewBrief's none, endsScene — the writer lab, round 1, 2026-12-01)
  // (THE PLAN'S FIGURE, read by ONE rule wherever a long film's scenes are told it or held to it: the entry after the two — an
  //  ANIMAL only when the idea fears it and the plan's own ending shows it, as FIGURE_PLAN asks: acted-grammar.ts → figureEntryOf.
  //  The repair pass, 2026-12-01: "the same huge black dog watching them" was cast third, and every scene was told "no creature".)
  const planFigureEntry = (plan: FilmPlan): string => figureEntryOf(plan.cast, castChosen.map((c) => c.name), { ending: plan.parts[plan.parts.length - 1]?.what, idea: topic });
  const noFigureIn = (p: PartOf): boolean => acted && tmpl.key === "horror" && grammar.restraint && grammar.beats && !actedThreat && !planFigureEntry(p.plan);
  const promptAsWritten = (scenes: number, camPlan: ReturnType<typeof planShots>, part: PartOf | "plan" | null): string => {
  const one = part && part !== "plan" ? part : null;
  // (a whole film opens and ends in the one answer; of a long film's parts only the first opens it, only the last ends it)
  const opens = !one || one.index === 0;
  const ends = !one || one.index === one.plan.parts.length - 1;
  // THE LAST SONGS WRITTEN FOR THIS SHOP (mv-songcraft.ts recentLine): named to the writer so the next is not one of them
  const pastSongs: PastSong[] = tmpl.lipSyncSinger ? readSongLog(opts.shopId) : [];
  const captionWritten = tmpl.lipSyncSinger
    ? `\nWrite a ${genreLabel} SONG for ONE artist${featured.length ? `, with a featured verse by ${featNames}` : ""}, plus ${scenes} VIDEO SCENE${scenes === 1 ? "" : "S"} of ${sceneSec} seconds each.\n${songCraft({ genreLabel, style: subgenreOf(genreKey, opts.songStyle), note: soundNoteOf(opts.songNote), recent: pastSongs, featured: featured.length, seconds: videoSecs, hard: songHard })}${ownAsk || songShape}${ownAsk ? "" : THEIR_START} Return EXACTLY ${scenes} scene${scenes === 1 ? "" : "s"}. Each scene has TWO fields${featured.length ? ` (and "singer" where it is not the artist)` : ""}:\n` +
      // (ONE moment: "OMAR steps out of the car … all walking toward the entrance" was drawn as OMAR
      //  twice — once getting out, once walking — on the first live storyboard, 2026-11-21)
      (mvSetOf(opts.mvSet) === "studio" ? studioVisualRule() : `• VISUAL — what we SEE in that scene, in at most 40 words: a REAL place where a ${genreLabel} video is truly shot (${tmpl.sceneHint}) and what is happening in it. ${MV_PLACE_RULE} ONE moment — a single frame of film, never a sequence of actions (not "steps out of the car and walks in"). A different location in every scene for visual variety — but ONE WORLD: the same time of day and the same kind of light in every scene (a night video never cuts to daylight), said in each VISUAL; ${FILM_ASKED_RULE}; NO on-screen text, logos or real named people, and no make or brand of anything UNLESS the maker's own words name it (then keep it, by name) — otherwise "an old cream sedan", never the car's name. SOMEONE YOU INVENT (an aunt, a friend in the car) gets their age, build and hair in EVERY VISUAL they are in, in the same words each time: each picture is drawn knowing nothing of the others.\n`) +
      placeRule(opts.mvSet) +
      (ownCaps ? `• CAPTION — that scene's words, copied from the list above exactly as they stand.\n` : captionShape) +
      `THE SHOT LIST — scene by scene, this is what each one is filmed as; write each VISUAL to fit its line:\n${shotPlan}\n` +
      featLine +
      (featured.length
        ? `WHO DOES WHAT — the ARTIST sings the song; ${featNames} sing${featured.length === 1 ? "s" : ""} ONLY in ${featured.length === 1 ? "their" : "their own"} verse. Nobody else ever sings. In the artist's PERFORMANCES the co-stars are in the shot WITH the artist: beside or just behind them, dancing or moving to the music — never singing, never the centre of the shot. In a CUT SCENE nobody sings to camera.\n`
        : `WHO DOES WHAT — only the ARTIST ever sings.${hasCoStars ? ` In every PERFORMANCE the co-stars are in the shot WITH the artist: beside or just behind them, dancing or moving to the music — never singing, never the centre of the shot.` : ""} In a CUT SCENE nobody sings to camera.\n`) +
      `WHAT THEY ASKED FOR IS IN IT — every particular of the idea is on screen, exactly as they said it, however unusual: other people it names ("six girls in balaclavas", a choir, a gang of grandmothers) are IN at least every second VISUAL, with their number and their look written out each time ("six women in black balaclavas"); a thing, a creature, a place or a costume it names is seen the same way. Never swap it for something more usual, never leave it out. The other people never sing.\n` +
      (mvSetOf(opts.mvSet) === "studio" ? studioMicRule(featured.length > 0) + (hasCoStars ? STUDIO_COSTARS : "") : `MICROPHONES — most music videos have none: the song is mimed. Do NOT put a microphone or mic stand in a VISUAL unless that scene is a live stage show or a recording booth — and then ONLY the artist has one.\n`) +
      // (a song about a night drive had its dance scene written in a moving convertible, and the cast
      //  was drawn — and animated — on their feet in it: the owner's "walking in place in car", 2026-11-22)
      SENSE_RULES +
      looksAsk([(opts.artistName || "").trim(), ...castList]) +
      `RENDER-SAFE — these scenes become AI video and some things glitch badly when animated. UNLESS the theme above explicitly calls for it, AVOID: fire, flames, bonfires, sparks or embers; riding in the BED of a moving truck or any fast open-air wind (the wind + flames warp into a mess); extreme tight face-filling close-ups; and exaggerated or extreme facial emotions (screaming, sobbing, snarling). Prefer steady medium and wide shots, grounded settings, gentle believable motion, and natural, genuine expressions.\n`
    : narrated
    ? `\nWrite it as a NARRATED STORY: a storyteller's voice tells it over illustrated scenes — nobody speaks on camera. Return EXACTLY ${scenes} scenes. Each scene has TWO fields:\n` +
      `• VISUAL — the ONE picture we see while that part is told, in at most 45 words: a single vivid, specific moment (${tmpl.sceneHint}) — who is in it, where, doing what, the light and the mood. Call every character who is IN the picture by their NAME exactly as in "cast" (never just "he", "she", "the creature" or "the clerk"); a picture nobody is in names nobody. WHOEVER A CAPTION IS ABOUT — the one who acts, speaks or feels in it — is IN that scene's VISUAL doing exactly what the caption says, their FACE toward the camera: never seen from behind, never only a back or a shoulder, never somebody else doing it ("Priya froze mid-bite" → Priya, her fork stopped halfway to her mouth, frozen, seen from the front). A GATHERING STAYS GATHERED: while the story's people are together in one place (a family at a dinner table, a class, a train car), no scene shows that place emptied — a scene about two of them is seen close (CLOSE, TOGETHER, or OVER THE SHOULDER of one of the others), so the rest are simply out of the frame; and what the place holds at that time (the dishes on the table, the candles, the rain on the windows) is said again in every VISUAL there, in the same few words. Whoever a VISUAL names is DRAWN in it — so a place or thing that belongs to somebody who is NOT in the picture is called by what it is ("the blue house on the corner"), never by their name ("NAME's house"). Anything that is seen in more than one picture (a kite, a car, a house, a toy) is described with the SAME few words every time, so it is drawn the same. A different moment every scene. It is ONE moment only — a picture cannot show two times: never "then", "until", "later" or a before-and-after in a VISUAL (three stories made on 2026-11-22: a scene written as two moments was drawn as two panels). A picture has the story's cast and at most ONE other person — never an extra "unnamed" figure beside two of the cast (the picture model then leaves one of the cast out). When a door or a window is in the picture, say which SIDE of it each person is on ("inside, at the locked front door"; "outside on the porch") — a picture model left to guess put a little brother on the porch while his sister locked him out. Whoever looks OUT through a window or a door is INSIDE, and the VISUAL says the word ("inside at the window, the girl peers out at …") — "peers out" alone got a girl drawn standing out on the porch beside the ghost she was peering at. Something OUTSIDE at a window or a door — a face at the glass, a hand on the door — is seen from INSIDE the room, through the glass ("from inside the dark living room, the ghost's face at the window glass"): a camera outside looking at a window drew the ghost's face behind the glass, in the room with the children. What the CAPTION over a picture says is SEEN at that moment is IN that VISUAL ("they saw her standing on the porch" → she is on the porch, through the glass): an empty porch under "they saw her" reads as a mistake. And nothing in it is WRITTEN: no sign with words, label, notice, number or name on a door — say what a thing looks like, never what it says.\n` +
      `• CAPTION — the NARRATOR'S words for that scene, written to be READ ALOUD: ${toldCaptionWords(scenes, opts.toldSecs)}. Plain, vivid, concrete storytelling — no "NAME:" labels, no stage directions, no headings. ${opens ? "The FIRST scene opens with a hook that makes a viewer stay. " : ""}Each scene picks up exactly where the last one left off.${!ends ? "" : ` The LAST scene lands the ending${tmpl.key === "moral" ? " and says the lesson in one clear closing line" : tmpl.key === "horror" ? " on the chilling twist — the last line should make the skin crawl — a twist that leaves every fact of the idea TRUE: it adds what was not known, it never reveals that something the idea said was false (a mother the idea says is away stays away) — and a viewer who has heard only this story understands it at once: it turns on something the story already showed or said, never on an event it never told (\"who called the house phone first\", when no call was ever made)" : ""}.`}\n` +
      // (natural-lines.ts — "any clocks should be digital… tell this to the writer": a told story's pictures too)
      // (…AND A ROLE IS DRESSED FOR — natural-lines.ts → TOLD_WARDROBE, 2026-12-14: it was said only to a storyteller template's
      //  writer, never here; a Horror, Drama or Comedy STORY is written in this branch, and Daniel stayed in his flannel as the porter)
      // (…AND A SHORT STORY STAYS IN ONE PLACE — natural-lines.ts → toldOnePlace, 2026-12-14)
      (scenes <= 4 && !one ? `${toldOnePlace(scenes)}\n` : "") +
      // (A ONE-SCENE STORY — eight seconds, the owner's shortest length, 2026-12-15: a whole story in one moment)
      (scenes === 1 && !one ? `${Number(opts.toldSecs) > 0 ? ONE_SCENE_STORY.replace("about eight seconds long", `${Math.round(Number(opts.toldSecs))} seconds long`) : ONE_SCENE_STORY}\n` : "") +
      `${TOLD_NO_CAMERA}\n` +
      `${TOLD_NO_READOUT}\n` +
      `${TOLD_ONE_VIEW}\n` +
      `${TOLD_WARDROBE}\n` +
      `${TOLD_FILMABLE}\n` +
      // (…ONE KEY OBJECT, one description; and written words are heard, never read — natural-lines.ts, live 2026-12-14)
      `${TOLD_KEY_OBJECT}\n` + `${TOLD_WORDS_HEARD}\n` +
      `${CLOCKS_DIGITAL}\n` + `${WARDROBE_FIXED}\n` + `${IDEA_PARTS}\n` + `${PREMISE_HOLDS}\n` +
      (one ? `Read in order, the captions carry this part of the story on, in the one voice that tells all of it.\n` : `Read in order, the captions are the whole story, start to finish, in one voice.\n`) +
      // THE STAR TELLS IT (character-series.ts): a show told in its star's own voice is told BY them. The
      // first live episode, 2026-11-24, was a werewolf's growl saying "But Howl did not lunge. It pointed…"
      // — its own star, in the third person. A picture is still drawn from its words, so VISUALs keep the name.
      // …and with NO teller the storyteller stands outside the story. A Horror Story was written as "I" — a
      // cleaning woman's night — and told in the storyteller's voice, a man's (live, 2026-11-24: "that clip
      // is told in the creature voice - but from the womens perspective").
      (teller ? "" : `THE STORYTELLER is outside the story — a narrator, the kind a documentary has: every CAPTION is in the third person (${toldPeopleUnsaid.length ? "the characters by their part in the story" : "the characters by their names"}, "she", "he", "they"), never "I", "me", "my" or "we"; what a character says is reported, not spoken as them.\n`) +
      (teller ? `THE TELLER: ${teller} tells this story THEMSELVES — it is ${teller}'s own voice we hear, start to finish. Every CAPTION is ${teller} speaking in the first person ("I", "me", "my"): it happened to ${teller}, and ${teller} is telling us about it. The captions never say "${teller}" and never call ${teller} "he", "she", "it" or "they". The VISUALS do not change: every VISUAL still calls ${teller} by NAME and never says "I", "me" or "my" — a picture is drawn from its words, and "I" is nobody.\n` : "") +
      (toldUnnamed.length ? `${threatUnnamed(toldUnnamed)}\n` : "") +
      (toldPeopleUnsaid.length ? `${castUnnamed(toldPeopleUnsaid)}\n` : "") +
      // (a character's show ends every episode on the same line — the storyteller's very last words)
      (signoff && ends ? `THE SIGN-OFF: the last scene's CAPTION ends with exactly these words, after its own last sentence, changed in no way: "${signoff}"\n` : "") +
      // THE STORY'S PLACES (story-picture.ts): the first Horror Story made in one press had a ferry that was
      // a rowing boat, then a ship, then a ferry — each picture drew "the ferry" from the word. A place the
      // story comes back to is described ONCE, here, and drawn from one design sheet of it.
      (one
        // (a part of a long story: its places were chosen by its plan — film-length.ts)
        ? `THE STORY'S PLACES are already chosen${one.plan.places.length ? ` — ${one.plan.places.join("; ")}` : ": it has none that it comes back to"}. Return "places" exactly as they are here. ${PLACE_FIELD}\n`
        : `Also return "places": ${PLACES_ARE} ${PLACE_FIELD}\n`)
    : tmpl.dialogue
    // AN ACTED FILM'S SHOTS HAPPEN (acted-staging.ts). The owner, 2026-11-24, of a Horror Film made on the live
    // site: "aside from them on screen there is no actual things occurring, it's just them speaking". That is
    // what this brief asked for: VISUAL was "a TWO-SHOT framing BOTH characters … they STAY put … a still,
    // tense TALKING beat", and SHOT was 'EXACTLY "wide two-shot" for EVERY beat'. Now a shot's VISUAL is the
    // one thing that is DONE in it, and how the two are placed and filmed is dealt, location by location, by
    // the film itself (film-dialogue → dealStagings) — the writer does not choose it.
    ? `\nWrite it as a SHORT FILM SCENE with CHARACTER DIALOGUE. Return EXACTLY ${scenes} consecutive SHOTS. Each shot has ${freeLines ? "FIVE" : "FOUR"} fields:\n` +
      `• VISUAL — ${happensBrief(actIdeas)}\n` +
      `• CAPTION — formatted EXACTLY as "NAME: what they say", ONE speaker per shot. ${freeLines ? FREE_LINES : "Each line fills MOST of the ~10-second shot WITHOUT overrunning it: a two-sentence beat of about 15-18 words (~7-9 seconds of speech). This is a HARD window — NEVER a short one-liner (a line that doesn't fill the shot leaves dead air, which makes the AI voice stall or repeat words), and NEVER more than 18 words, because a longer line overruns the 10-second clip and gets cut off at the end. Count the words and stay inside 15-18."} The speaker ALTERNATES shot to shot, building a real back-and-forth with a clear turn at the end; use the cast's names, and make each line a genuine REPLY to the one before it (never a non-sequitur). ${freeLines ? "ONLY the people in the cast speak: the NAME before the colon is always one of the cast's names, the same words every time — the film's third person, when the cast has one, as its own rule says. Anyone the cast does not name — a passer-by, a voice off — is never heard. " : "ONLY the two people in the shot ever speak: the NAME before the colon is always one of their two names, the same single word every time. Anyone else the story needs — a shopkeeper, a parent, a stranger — is talked ABOUT or stands silent in the background, and is never heard; when what they say or do matters, one of the two reports it (\"He says he can't thank us enough!\"). "}${tmpl.key === "horror" ? (ends ? LINE_IN_EVERY_SHOT_BUT_THE_LAST : LINE_IN_EVERY_SHOT) : SOME_SHOTS_SILENT}\n` +
      // (THE FILM IS METERED IN SECONDS — natural-lines.ts → secondsBudget: "meter by second not by shots", the owner, 2026-12-06)
      (freeLines && Number(opts.targetSeconds) > 0 ? `${secondsBudget(Number(opts.targetSeconds))}\n` : "") +
      `• WHERE — the LOCATION this beat happens in, as a short vivid label (e.g. "${whereEx}"). EVERY shot has one, and while the place stays the same it is the SAME words, letter for letter — other words are read as another place. A WHERE is a REAL place as people really keep it, named by its ordinary, specific clutter (a family basement: mismatched plastic holiday bins, an old bike, the water heater, a laundry rack) — never a tidy film set of identical boxes. (12-17: "the basement is obviously ai")${lookWords ? ` Every WHERE says this film's light and time of day in its own words — ${lookWords}.` : ""}\n` +
      // (THE SEATING — natural-lines.ts → STAGING_FIELD, on the lean engine only: the owner, "the seating may help")
      (freeLines ? `${STAGING_FIELD}\n` : "") +
      `• TONE — HOW this exact line is delivered: a short emotional direction for the voice (e.g. "coldly, with quiet menace", "voice rising in anger", "quietly, barely holding it together"). It must MATCH the words so the read is never flat or monotone.${` ${NO_FLAT_TONE}`}\n` +
      // (PEOPLE TALK LIKE PEOPLE — natural-lines.ts: the owner, 2026-12-06, "robot language… no slang… perfect English sentences")
      `${talkLikePeople({ child: !!tmpl.childSafe })}\n` +
      // (natural-lines.ts — the owner, 2026-12-06: the client "wouldn't run in like his best friend and grab him"; and "it never
      //  actually makes it to the 'funny' part": the payoff, said to the part that ends the film, never to horror's)
      `${BEHAVE_BY_RELATIONSHIP}\n` +
      // (natural-lines.ts — the owner, 2026-12-06: "any clocks should be digital… tell this to the writer")
      `${CLOCKS_DIGITAL}\n` + `${WARDROBE_FIXED}\n` + `${IDEA_PARTS}\n` + `${PREMISE_HOLDS}\n` +
      (ends && tmpl.key !== "horror" ? `${PAYOFF_LANDS}\n` : "") +
      // (natural-lines.ts → ONE_ACTION: the review of "Found In Translation Chaos" — a punchline played over hands)
      `${ONE_ACTION}\n` +
      // (natural-lines.ts — the two reviews of "Fluent In Trouble", 2026-12-07: a note's words drawn as scribble and a punchline
      //  on an unreadable screen; stakes never said, a line said to nobody in the shot, the joke's target's face never seen)
      `${NOTHING_READ}\n` +
      `${VIEWER_FOLLOWS}\n` +
      `${CAMERA_IS_DEALT}\n` +
      // (one scene of a long film: which places the film is set in, and whether it comes back to one, is its PLAN's)
      `${one ? ONE_TAKE.replace(NEVER_BACK, "") : ONE_TAKE}\n` +
      `${TWO_ALWAYS}\n` +
      // (a sound comes FIRST, in the shot whose line answers it; heard from out of sight, it is made by nothing
      //  on screen; and what is said about it is what is heard — the owner's knocking film, 2026-11-24)
      `${plainWords ? HEARD_BEFORE_SAID_PLAIN : HEARD_BEFORE_SAID}\n` +
      // (what is DONE to a place stays done, said in so many words — the owner, 2026-11-25, of the tent films: "the writer
      //  may need to be more deliberate on what it's telling the ai to do … they never actually zipped the tent doors up";
      //  the film draws what a VISUAL says was done, and keeps it: acted-staging.ts, place-state.ts)
      `${plainWords ? DONE_STAYS_DONE_PLAIN : DONE_STAYS_DONE}\n` +
      // (…and so is its place: a scene of a long film is told where it is set — film-length.ts → partBrief)
      // (THE OVERFIT AUDIT, 2026-12-06 — §4.4, the owner: "millions of films made with all realms of generations and requests":
      //  "the move happens BEFORE the last shot" is horror's — its LAST SHOT is the reveal, in the place before it. A comedy may end
      //  on the walk out of the door; every other genre is told the move only.)
      (one ? "" : `Keep the WHOLE conversation in ONE location unless the story genuinely moves the SAME characters somewhere else — only then start a NEW "where" (a real scene change; everyone is present in the new place). Prefer one flowing location over cutting between places — but when the IDEA moves them ("he ran to his parents' room"), that IS such a move: the shots that come after it are in the new place${tmpl.key === "horror" ? " — and the move happens BEFORE the last shot, never in it: the last shot is in the same place as the shot before it (THE LAST SHOT, below)" : ""}.\n`) +
      // (a horror film ends on something SEEN — said last, so it is read as the exception to the line above)
      // (…the FILM does: only the scene that ends a long one is told how it ends)
      (tmpl.key === "horror" ? `${SEEN_WHEN_SEEN}\n${ends ? `${SEEN_AT_THE_END}\n` : ""}` : "") +
      // (…and EVERY OTHER ACTED GENRE has the Horror Film's machinery for ONE person, its FIGURE — glimpsed where the two
      //  see them, and the film may end on them: acted-staging.ts → FIGURE_SEEN, FIGURE_AT_THE_END. It replaces the
      //  thriller's and mystery's SEEN_FROM_THE_FIRST of the same morning: anybody ELSE seen is still there from a place's
      //  first shot. The owner, 2026-11-26: "a clone of the best section we have with genre changing prompt suggestions".)
      // (horror's figure is seen far off and small, on purpose; every other genre's is IN THE ROOM — natural-lines.ts → FIGURE_PRESENT)
      (figureGenre(tmpl.key) ? `${tmpl.key === "horror" ? FIGURE_SEEN : FIGURE_PRESENT}\n${ends ? `${FIGURE_AT_THE_END}\n` : ""}${tmpl.key !== "horror" ? `${SEEN_PLAINLY}\n` : ""}` : "") +
      // (natural-lines.ts → ACTED_HORROR_EVENT: the owner 12-17 of "Barefoot on the Gravel" — the werewolf just stood there)
      (tmpl.key === "horror" ? `${ACTED_HORROR_EVENT}\n` : "") +
      `${ACTED_STORY_CORE}\n`
    : tmpl.sung
    ? `\nReturn EXACTLY ${scenes} scenes. Each scene = a VISUAL (${tmpl.sceneHint}, featuring the artist/cast performing) and a CAPTION that is the SUNG LYRIC LINE for that beat — one short, catchy, singable line (<=10 words) that rhymes and flows with the others. Read in order the captions ARE the song's lyrics: give the whole thing a clear, repeating, sing-along HOOK${tmpl.childSafe ? " a toddler can sing along to" : ""}, like a real ${tmpl.childSafe ? "preschool nursery sing-along" : "pop song"}.\n${VISUAL_STANDS_ALONE}\n`
    : tmpl.narrated
    ? `\nReturn EXACTLY ${scenes} scenes. Each scene = a VISUAL (${tmpl.sceneHint}) and a CAPTION that is the NARRATOR'S spoken line for that beat — ONE natural sentence, <=14 words, moving the story forward; read in order the captions are a continuous, emotive voiceover that tells the whole story and lands the ending.\n${TOLD_FOLLOWS}\n${TOLD_WARDROBE}\n${VISUAL_STANDS_ALONE}\n`
    : `\nReturn EXACTLY ${scenes} scenes. Each scene = a VISUAL (${tmpl.sceneHint}) and a short CAPTION (one punchy on-screen line, <=8 words; the hook or the joke's line for that beat).\n${VISUAL_STANDS_ALONE}\n`;
  // THE FILM'S GRAMMAR (acted-grammar.ts → grammarBrief, 2026-12-01): the acted brief above, as written, and then what the
  // grammar changes in it — the four beats, a horror film's restraint, the button offered to the ending, two to a place
  // when more than two people were chosen. Made on the finished words, so the brief's own source stays as it was written;
  // a format with no grammar (and every film with ACTED_GRAMMAR=off) gets `captionWritten` back untouched.
  // (…and ONE SCENE of a long film is told its own rhythm, not the whole film's counts — acted-grammar.ts → horrorRhythmScene)
  const captionLine = acted && grammar.on
    ? grammarBrief(captionWritten, { horror: tmpl.key === "horror", ends, beats: grammar.beats, restraint: grammar.restraint, button: grammar.button, people: grammarPeople, shots: filmShots, part: one ? { opens, ends, shots: scenes, ...(ends && noFigureIn(one) ? { none: true } : {}) } : null })
    : captionWritten;
  // (THE SHOT GATE'S WRITER RULES, said — acted-grammar.ts → simpleBrief: the hold's example moves nobody (ACTED_STILL_HOLDS — the
  //  twelfth film's opening hold walked the two in, its fifth walked them out) and a horror line is two short sentences, the breath
  //  between them the only silence Kling gives (ACTED_TWO_SENTENCES). Both =off: the caption block exactly as grammarBrief made it)
  const captionSaid = acted && grammar.on ? simpleBrief(captionLine, { stillHolds: grammar.beats && stillHoldsOn(), twoSentences: twoSentencesOn(), horror: tmpl.key === "horror" }) : captionLine;
  // CHILDREN STAY CHILDREN (premise-rules.ts). Both lines below used to end "recast any … as an adult" — and the
  // tester's two children, and his boy, came back grown-ups.
  const safetyLine = tmpl.childSafe
    ? `SAFETY: this is for very young children — keep it 100% wholesome and G-rated: happy, gentle and safe. NOTHING scary, sad, violent, adult or unsafe; no real named people or brands; invent no claims.`
    : tmpl.key === "horror"
    ? `${HORROR_SAFETY} ${opts.gore ? HORROR_GORE : HORROR_CLASSIC} ${HORROR_FAMILIAR} ${opts.still ? HORROR_SCARES_STILL : HORROR_SCARES}`
    : plainWords ? STORY_SAFETY_PLAIN : STORY_SAFETY;
  // The template brief says "a full ~2-minute MUSIC VIDEO … across several vivid settings" — say what a
  // short cut actually is, so the brief doesn't fight the hook-sized lyric budget above.
  const brief = tmpl.lipSyncSinger && shortCut
    ? `a SHORT ${videoSecs}-second MUSIC VIDEO cut — ONE artist actually sings a real genre hook on camera (lip-synced) ${scenes === 1 ? "in one vivid setting" : `across ${scenes} vivid settings`}`
    : narrated && opts.tellBrief ? opts.tellBrief
    : narrated ? (tmpl.key === "fantasy" && !tmpl.ownWorld ? FANTASY_TODAY.narrated : NARRATED_BRIEF[tmpl.key] || NARRATED_BRIEF.testmovie)
    : tmpl.brief;
  // (the idea, as its writer is handed it — a whole film's below, and a long film's PLAN; a dealt starter with it)
  const ideaLine = topic
      ? `${series ? "WHAT HAPPENS IN THIS EPISODE" : "THEME / what it's about"}: "${topic.slice(0, ideaMax)}". Tell EXACTLY this — stay faithful to what is described${tmpl.lipSyncSinger ? " (what it says about the SOUND is the beat's, what it says HAPPENS is the story's — see below)" : ""} and build the story around it; do NOT swap in a different premise or pad it with extra characters, settings or events the user did not ask for.\n${nudged ? startLine(nudged, castChosen.some((c) => !threatNames.includes(c.name)), threatNames.length > 0) : ""}${storyFormat ? `${plainWords ? PREMISE_WINS_PLAIN : PREMISE_WINS}\n` : ""}`
      : series ? `Decide what happens next in this episode.\n` : `Pick a fun, broadly-appealing theme.\n`;
  const prompt =
    // (WHO THE WRITER IS — natural-lines.ts → DIRECTOR_GENIUS: "writer needs to believe its an artistic director genius", the
    //  owner, 2026-12-06; every English story film, acted or told — never a song or an ad)
    (storyFormat && !tmpl.lipSyncSinger ? `${DIRECTOR_GENIUS}\n` : "") +
    `Write ${brief}.\n` +
    // NEXT EPISODE: the series, the recap (fenced, quoted) and the rules of a next episode (film-series.ts)
    (series ? seriesWriterBrief(series) : "") +
    ideaLine +
    // EVERY CHARACTER IS OUR OWN (SPEC-S16, character-mark.ts): a famous character, show or move the idea names or
    // describes is only a hint at the kind of hero — the owner named some as examples of props and moves, 2026-11-26
    (storyFormat ? `${ORIGINAL_CAST}\n` : "") +
    // a sung piece: the words are ours, whatever song the theme names
    (tmpl.lipSyncSinger || tmpl.sung ? `${ORIGINAL_LYRICS_RULE}\n` : "") +
    genreLine +
    castLine +
    threatBrief +
    // WHAT THEY ALWAYS HAVE, and their moves (character-mark.ts → markWriter): a told story only
    markBrief +
    // PEOPLE WHO ARE RELATED ARE THE RIGHT AGES FOR IT (acted-staging.ts): each one's age said plainly, and fitting
    // what they are to each other — the owner, of a live film: "they are "sisters" but one of them is 130 and the
    // other looks 30". (Checked below, after the writing.) Story formats only: a music video casts its own way.
    (storyFormat ? `\n${AGES_FIT_RELATION}` : "") +
    genderLine +
    prodLine +
    captionSaid +
    // HOW EACH SCENE IS SEEN (story-shots.ts), and what keeps this story unlike the last (story-variety.ts)
    shotListBrief(camPlan) +
    freshLine +
    // WHAT FRIGHTENS (story-picture.ts): a horror story's own creature is nearly human, slightly wrong, half seen
    (tmpl.key === "horror" ? `${WHAT_FRIGHTENS}\n` : "") +
    // TODAY'S REAL WORLD (premise-rules.ts): never a fairytale cottage for "a house" — not in a children's format
    // (…nor in a genre whose world is its own: said to a Fantasy, "no castle, no lone stone cottage, no cabin"
    //  forbids the genre — film-genres.ts → ownWorld, 2026-11-25)
    // (…and right after it, A DRAWN STORY — an anime style, whatever its world — is told what that rule means for it:
    //  "look like a photograph of a real place" is a real place's shapes and materials, said in words; the picture is
    //  drawn, and no VISUAL asks for a photograph — anime-styles.ts → DRAWN_WORLD, 2026-11-26)
    (storyFormat && !tmpl.childSafe && !tmpl.ownWorld ? `${plainWords ? REAL_WORLD_PLAIN : REAL_WORLD}\n` : "") +
    (tmpl.drawn ? `${DRAWN_WORLD}\n` : "") +
    `Also give musicMood (a short phrase for the backing track) and a short title.${langLine}\n` +
    safetyLine +
    // (the idea checked last of all — premise-rules.ts → IDEA_CHECK)
    (storyFormat && topic ? `\n${plainWords ? IDEA_CHECK_PLAIN : IDEA_CHECK}` : "");
  if (!part) return prompt;
  // A LONG FILM (film-length.ts → A LONG SCRIPT IS WRITTEN IN PARTS). Its PLAN is asked for with everything a whole
  // film's writer is told about the idea, the cast and the world — the idea is kept, and checked, THERE — and what
  // a plan is in place of what a script is.
  if (part === "plan") {
    // (how this format's last part ends, in the words its own brief ends a film with)
    const ending = narrated
      ? (tmpl.key === "moral" ? "and says the lesson in one clear closing line" : tmpl.key === "horror" ? "on the chilling twist — one that leaves every fact of the idea TRUE and turns on something the story already told" : "")
      : (tmpl.key === "horror" ? (grammar.beats
        // (with the grammar: the ending's place is where the THREAT lives — "where they already are" sent the nurse film's
        //  last scene back to the nurses' station: acted-grammar.ts → planEndsHere)
        ? "on what the two SEE: the thing the film has circled, found in the place the idea's threat lives, with no line said over it"
        : "on what the two SEE: the thing the film has circled, found where they already are, with no line said over it") : tmpl.key === "moral" ? "on its lesson, landed plainly by what one of the two does or says" : "");
    return (
      `Write the PLAN of ${brief}.\n` +
      (series ? seriesWriterBrief(series) : "") +
      ideaLine +
      // (every character our own, and what they always have — the plan chooses the cast every part is handed: SPEC-S16)
      (storyFormat ? `${ORIGINAL_CAST}\n` : "") +
      castLine +
      threatBrief +
      markBrief +
      `\n${AGES_FIT_RELATION}` +
      genderLine +
      // (an acted film with the grammar's beats: a scene is so many SHOTS, some of them silent — and a horror film's comes back
      //  at the END to where the threat lives: acted-grammar.ts → planEndsHere; any other plan, its brief word for word)
      // (…and when the plan is told ONE SCENE MAY HAVE ONE OF THE TWO ALONE — reviewFor's twoOnly — its "never two scenes in a row in
      //  one place" says the one exception: the scene after the alone one may share its place — SOLO_PLAN, the writer lab, round 3)
      planEndsHere(planBrief(way, { sizes: partSizes, ending, placesAsk: narrated ? PLACES_ARE : undefined, ...(lookWords ? { placeExample: whereEx } : {}) }), !narrated && grammar.beats ? { scenes: partSizes.length, places: filmPlaces(partSizes.length), threat: tmpl.key === "horror", solo: grammarPeople.length <= 2 && !actedThreat && !picked.some((c) => c.kind === "monster" || c.kind === "cartoon") } : null) +
      // (an acted genre's FIGURE is chosen with the cast, by the plan — acted-staging.ts → FIGURE_SEEN)
      (!narrated && figureGenre(tmpl.key) ? `${tmpl.key === "horror" ? FIGURE_SEEN : FIGURE_PRESENT}\n` : "") +
      (lookWords ? `Every place in "places" says this film's light and time of day in its own words — ${lookWords}.\n` : "") +
      freshLine +
      (tmpl.key === "horror" ? `${WHAT_FRIGHTENS}\n` : "") +
      // (a genre whose world is its own is never told today's real world — not in its plan either: film-genres.ts → ownWorld)
      // (…and a drawn story's plan is told it is drawn, as its whole is: DRAWN_WORLD)
      (!tmpl.childSafe && !tmpl.ownWorld ? `${plainWords ? REAL_WORLD_PLAIN : REAL_WORLD}\n` : "") +
      (tmpl.drawn ? `${DRAWN_WORLD}\n` : "") +
      `Also give musicMood (a short phrase for the backing track) and a short title.${langLine}\n` +
      safetyLine +
      (topic ? `\n${plainWords ? IDEA_CHECK_PLAIN : IDEA_CHECK}` : "")
    );
  }
  // ONE PART OF IT: where it stands in the plan, the cast the plan chose, and then the brief every film is written
  // by — its shots, its lines, its world. The idea is not handed over to be told again from the top (that is the
  // plan's), nor checked here: a part tells its own line of the plan.
  const chosen = one!.plan.cast.join("; ");
  // (an acted film's plan may cast its own THREAT beside the two — WHAT FRIGHTENS asks a threat the idea names for a
  //  "cast" entry, and the film draws its one picture from it: acted-staging.ts → storyThreat. Handed on as one of
  //  "THE TWO", every part would be told to put it in every shot: the werewolf beside the boy from the first shot,
  //  2026-11-24. So it is said apart.)
  // (…and in every other acted genre, its FIGURE — acted-staging.ts → FIGURE_SEEN: the third entry, after the two, said
  //  apart the same way; never a horror film's, whose thing is read as it always was)
  const figurePlan = !narrated && figureGenre(tmpl.key) && one!.plan.cast.length > 2;
  // (…and a HORROR film nobody picked a monster for, with the grammar: its figure is the entry FIGURE_PLAN told the plan to
  //  put after the two — read as the treatment's own figure is (acted-grammar.ts → figureEntryOf). storyThreat knows a
  //  threat only by a figure word, and "the old patient in bed nine" is none: she was handed to every scene as one of THE
  //  TWO, "every shot's VISUAL has these same two in it" — the thirteen-shot nurse film, 2026-12-01.)
  const ownThing = !narrated && tmpl.key === "horror" && grammar.restraint && !actedThreat && one!.plan.cast.length > 2 ? planFigureEntry(one!.plan) : "";
  const thing = !narrated && one!.plan.cast.length > 2 ? (figurePlan ? { entry: one!.plan.cast[2] } : ownThing ? { entry: ownThing } : storyThreat({ cast: one!.plan.cast })) : null;
  const two = thing ? one!.plan.cast.filter((e) => e !== thing.entry).join("; ") : chosen;
  const partCast = narrated
    ? `\nTHE CAST of the whole story is already chosen — ${chosen}. Return them as "cast" exactly as they are here. Call each of them by that exact name in every VISUAL they are in, never rename them, and give nobody else a name.${noSlop}${chosenThreat(threatNames, false)}`
    : `\nTHE TWO who carry the whole film are already chosen — ${two}. Return them as "cast" exactly as they are here.${thing ? figurePlan ? ` After them "cast" has the film's own figure, also exactly as it is here: ${thing.entry} — they are NOT one of the two, they never speak, and they are in a VISUAL only where the rules below put them.` : ` After them "cast" has the film's own threat, also exactly as it is here: ${thing.entry} — it is NOT one of the two, it never speaks, and it is in a VISUAL only where the rules below put it.` : ""} Every shot's VISUAL has these same two in it, called by these exact names — their looks are said HERE, once, and never repeated in a VISUAL.${noSlop}`;
  // (a creature the maker chose as an acted film's threat is SEEN in the film's last shot — premise-rules.ts →
  //  chosenThreat — so only the scene that ends the film is told so; before it, it is heard and glimpsed)
  const partThreat = !actedThreat ? "" : ends ? threatBrief
    : `\nTHE THREAT — chosen by the maker: ${picked.filter((c) => threatNames.includes(c.name)).map((c) => `${c.name}${c.desc ? ` — ${c.desc}` : ""}`).join("; ")}. It is NOT one of the two, it has no "cast" entry, and it is NOT SEEN in this scene: it is only heard, or glimpsed far off, the way the idea says.`;
  return (
    `Write ONE ${narrated ? "PART" : "SCENE"} of ${brief}.\n` +
    partBrief(way, { plan: one!.plan, index: one!.index, shots: scenes, idea: topic.slice(0, ideaMax), said: one!.said, seenAs: one!.seenAs, ...(acted && grammar.beats ? { shown: true } : {}) }) +
    // (every part is told the cast is our own, and — told — what they always have: the plan's cast carries its tags, and
    //  each part's VISUALs name the thing and mark its move scenes: SPEC-S16)
    (storyFormat ? `${ORIGINAL_CAST}\n` : "") +
    partCast +
    partThreat +
    markBrief +
    genderLine +
    captionSaid +
    shotListBrief(camPlan) +
    // (a told story's first part is dealt its opening, as a whole story is — story-variety.ts)
    (narrated && opens ? freshLine : "") +
    (tmpl.key === "horror" ? `${WHAT_FRIGHTENS}\n` : "") +
    // (…nor in any of its parts: a Fantasy told "no castle" in scene 4 of 9 is the genre forbidden halfway through)
    // (…and every part of a drawn story is told it is drawn: DRAWN_WORLD)
    (!tmpl.childSafe && !tmpl.ownWorld ? `${plainWords ? REAL_WORLD_PLAIN : REAL_WORLD}\n` : "") +
    (tmpl.drawn ? `${DRAWN_WORLD}\n` : "") +
    `Also give musicMood (a short phrase for the backing track) and a short title.${langLine}\n` +
    safetyLine
  );
  };
  // (…and A LONG FILM with more than two people chosen: its PLAN is told two to a place, and each SCENE that its "two"
  //  are two of the people — acted-grammar.ts → pairsPlan, pairsPart. Anything else: the brief exactly as written.)
  /* …AND WHAT THE REVIEW OF THE FIRST FILM MADE ON THE GRAMMAR ADDS (2026-12-01 — acted-grammar.ts → reviewBrief, items 2–6
   * and 12; film-length.ts → storySize): put into the finished brief before its "Also give musicMood" line, so the brief's
   * own source stays word for word. EVERY acted film (a kids' one too): the story's size for its length, and that names
   * are rarely spoken. A film with the grammar's beats: followed with the sound off, each shot's feeling, what is read is
   * on a digital display — and, with exactly two people, that one of them may go somewhere alone (a film written in one
   * answer marks the shots "solo"; a long film's PLAN marks the scene "NAME ALONE:", and that scene is told so). A horror
   * film nobody picked a monster for: its figure is the idea's own, or there is none. ACTED_GRAMMAR=off: nothing is added. */
  const reviewFor = (part: PartOf | "plan" | null): string => {
    if (!acted || !grammarOn()) return "";
    const horrorFilm = tmpl.key === "horror";
    // (…and nobody goes off alone in a film with a creature or a character chosen: the engine makes no one-person place
    //  there — film-dialogue.server.ts → soloBy, `!castHasCreature` — so a writer told it may write one would have its
    //  "alone" scene filmed with the other standing in the room, the very fault the rule is there to end. Review, 2026-12-01.)
    // (12-17: a creature film may send one of the two somewhere alone too — the basement, the attic)
    const twoOnly = grammarPeople.length <= 2 && !picked.some((c) => c.kind === "cartoon");
    // (EVERY SCENE OF A LONG FILM is told its size too — the whole film's length, which of its shots it is, and what that part of
    //  a story this size does: film-length.ts → sceneSize. Until the writer lab, round 3, only its PLAN was: the scene that ends a
    //  75-second film was never told its last shot lands the punch line.)
    const sizeOfScene = (p: PartOf, small?: boolean): string => sceneSize(filmShots, { index: p.index, parts: p.plan.parts.length, from: partSizes.slice(0, p.index).reduce((a, b) => a + b, 0), size: partSizes[p.index] || 0, small });
    // (A FILM FOR SMALL CHILDREN is told its size, as below — in words with no "scare"; no longer that names are rarely spoken: §3.8 below)
    // (THE SIXTH FILM, 2026-12-01 — every acted film's names are said WHOLE, a long one never as an address: acted-grammar.ts →
    //  NAMES_SPOKEN_WHOLE, `nameForms`; ACTED_NAME_FORMS=off, NAMES_SPOKEN as before)
    const nameForms = nameFormsOn();
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.8, the owner: "millions of films … all realms of generations and requests": "names are
    //  rarely spoken" fixed the voice engine garbling names in live-action films — a kids' cartoon is where toddlers learn who
    //  is who by HEARING the names. A film for small children is told its size only.)
    if (tmpl.childSafe) return reviewBrief({ size: part === "plan" || !part ? storySize(filmShots, { small: true, long: part === "plan" }) : sizeOfScene(part, true), names: false, nameForms });
    // (…and a film with the beats is told THE CLOCK — each kind of shot's real seconds and the total to land within 5%:
    //  acted-grammar.ts → lengthFitBrief, ACTED_LENGTH_FIT — and that a voice nobody sees is never a cast member's own line:
    //  UNSEEN_VOICE, ACTED_UNSEEN_VOICE)
    const clock = (p: PartOf | null): string => (grammar.beats && lengthFitOn() ? lengthFitBrief(p ? { shots: filmShots, from: partSizes.slice(0, p.index).reduce((a, b) => a + b, 0), size: partSizes[p.index] || 0 } : { shots: filmShots }) : "");
    const unseenVoice = grammar.beats && unseenVoiceOn() ? UNSEEN_VOICE : "";
    const ownFigure = grammar.restraint && !actedThreat;
    // (THE IDEA'S OWN ANIMAL — the dog that will not go near the door: in the film, one animal, never a "cast" entry —
    //  acted-grammar.ts → ideaAnimal, ownAnimal; the writer lab, round 2)
    const animal = grammar.beats ? ownAnimal(ideaAnimal(topic)) : "";
    // (ROUND 5 — acted-grammar.ts → insertsOwned, hoursAgree, LINE_NEVER_DENIES: the inserts the idea is owed — its time on a clock,
    //  its found thing close — every hour agreeing with the idea's, and a line never saying the opposite of its picture. Each scene
    //  of a long film, and a film written in one answer; never the plan. ACTED_SCRIPT_TRUTH=off: nothing.)
    //  (…a HORROR film's only — round 5's repair: a thriller, a comedy, a drama were told its rules too)
    //  (ROUND 14 — a scene is handed the lines of the scenes before it, `said`: a note one of them already shows in an insert is not
    //   "found in this scene" again — the eleventh film's scene 3. insertsOwned's `said`; ACTED_NOTE_TOLD=off: as before)
    const truthSaid = (p: PartOf | null): string[] => (horrorFilm && grammar.beats && scriptTruthOn() ? [insertsOwned({ idea: topic, shots: filmShots, ...(p ? { what: p.plan.parts[p.index]?.what, part: true, said: p.said } : {}) }), hoursAgree(topic), LINE_NEVER_DENIES] : []);
    if (part === "plan") return reviewBrief({ size: storySize(filmShots, { long: true }), also: [grammar.beats ? PLAN_SEEN : "", grammar.beats && twoOnly ? SOLO_PLAN : "", ownFigure ? FIGURE_PLAN : "", ownFigure && figureNameOn() ? FIGURE_ONE_NAME : "", horrorFilm && grammar.beats && ownFigure ? PLAN_FIGURE_SEEN : "", horrorFilm && grammar.beats ? ENDS_PLAN : "",
      // (THE PLAN IS TOLD WHAT THE SCENES ARE — natural-lines.ts. "Found In Translation Chaos", 2026-12-06: its scenes were told
      //  SEEN_PLAINLY, but its PLAN wrote "the client's silhouette appears through the glass, far off", and the scenes followed
      //  the plan. The arc, the people seen plainly, the distance strangers keep and the clocks are decided here first.)
      WARDROBE_FIXED, IDEA_PARTS, PREMISE_HOLDS, !horrorFilm ? SEEN_PLAINLY : "", BEHAVE_BY_RELATIONSHIP, !horrorFilm ? PAYOFF_LANDS : "", CLOCKS_DIGITAL] });
    if (part) {
      const two = part.plan.cast.slice(0, 2).map((e) => (e.split(/[,:—–(]/)[0] || "").trim());
      const alone = grammar.beats && twoOnly ? soloSceneOf(part.plan.parts[part.index]?.what, two) : "";
      // WHAT EACH SCENE OWNS (acted-grammar.ts — 2026-12-01, the thirteen-shot nurse film): the FIRST scene holds the film's
      // first third — it is told what a whole film is told of it (SOUND_OFF's facts seen early: `opens`) and, in a horror film
      // with a figure of its own, that the EARLY LOOK is its to give (figureEarlyScene); the LAST scene is told its ending in
      // plain words — where the threat lives, its two last shots, what the film set up (endsScene).
      const lastScene = part.plan.parts.length - 1;
      const figureEntry = horrorFilm && grammar.beats && ownFigure ? planFigureEntry(part.plan) : "";
      // (…only a figure the idea SHOWS from the start — never a caller who is only heard, nor somebody dead: figureFromStart.
      //  The writer lab, round 1: a radio host's caller was told to be SEEN in shots 2 to 3.)
      const early = figureEntry && part.index === 0 && filmShots >= FIGURE_EARLY_SHOTS && figureFromStart(topic, entryName(figureEntry), figureEntry) ? figureEarlyScene({ name: entryName(figureEntry), upTo: Math.min(partSizes[0] || 0, Math.max(2, Math.ceil(filmShots / 3))) }) : "";
      const none = ownFigure && !figureEntry;
      const ending = horrorFilm && grammar.beats && part.index === lastScene ? endsScene({ threat: part.threat, here: part.plan.parts[lastScene]?.where, figure: entryName(figureEntry), none, setUp: part.setUp }) : "";
      // (THE WRITER LAB, ROUND 3 — what every scene is told besides: THE IDEA IS THE STORY, in this scene too (its plan was told it,
      //  and no scene was); in a horror film, a scene that does not end it points only at what is in its own place (the ending
      //  scene was the only one told — and "That's her corner" was said at the station); and the scene right after the alone one,
      //  in the same place, opens on the other coming in — SOLO_PLAN's second shape: acted-grammar.ts → ideaInThisScene,
      //  pointsOnlyHere, otherComesIn)
      const prev = part.index > 0 ? part.plan.parts[part.index - 1] : null;
      const wasAlone = prev && grammar.beats && twoOnly ? soloSceneOf(prev.what, two) : "";
      const sameAsPrev = !!prev && (prev.where || "").trim().toLowerCase() === (part.plan.parts[part.index]?.where || "").trim().toLowerCase();
      const comesIn = wasAlone && !alone && sameAsPrev ? otherComesIn(wasAlone, two.find((n) => n !== wasAlone)) : "";
      const points = horrorFilm && grammar.beats && part.index !== lastScene ? pointsOnlyHere(part.away) : "";
      // (…and an animal that IS the figure — the plan cast it, as FIGURE_PLAN asks — is not told it is "never a cast entry")
      const animalSaid = figureEntry && animalEntry(figureEntry) ? "" : animal;
      return reviewBrief({ size: sizeOfScene(part), beats: grammar.beats, part: true, opens: part.index === 0, horror: horrorFilm, ends: part.index === lastScene, names: true, nameForms, ...(none && part.index === lastScene ? { none: true } : {}), also: [ideaInThisScene(plainWords), alone ? soloScene(alone, two.find((n) => n !== alone)) : "", comesIn, early, points, ending, animalSaid, clock(part), unseenVoice, ...truthSaid(part)] });
    }
    // (a film written in one answer is told its length too: below six shots it is told what a SHORT film can carry —
    //  acted-grammar.ts → reviewBrief's `shots`, the writer lab, round 1)
    // (…and a horror film whose idea FEARS its animal is told to make it the figure, with a "cast" entry (OWN_FIGURE) — never also
    //  that it is "never a cast entry": acted-grammar.ts → ideaAnimalFeared, the repair pass)
    return reviewBrief({ size: storySize(filmShots), beats: grammar.beats, solo: twoOnly, horror: horrorFilm, ownFigure, names: true, nameForms, shots: filmShots, also: [horrorFilm && ownFigure && ideaAnimalFeared(topic) ? "" : animal, clock(null), unseenVoice, ...truthSaid(null)] });
  };
  const promptFor = (scenes: number, camPlan: ReturnType<typeof planShots>, part: PartOf | "plan" | null): string => withReview(promptPaired(scenes, camPlan, part), reviewFor(part));
  const promptPaired = (scenes: number, camPlan: ReturnType<typeof planShots>, part: PartOf | "plan" | null): string => {
    const written = promptAsWritten(scenes, camPlan, part);
    if (!part || grammarPeople.length <= 2) return written;
    return part === "plan" ? pairsPlan(written, grammarPeople) : pairsPart(written, { people: grammarPeople, entries: part.plan.cast, tail: noSlop });
  };
  // (an acted film with the grammar may be given its beat fields: TREATMENT_SCHEMA_GRAMMAR — any other, what it was)
  // eslint-disable-next-line @typescript-eslint/no-shadow
  // (…and a lean film's must say every shot's seating — TREATMENT_SCHEMA_STAGED)
  const TREATMENT_SCHEMA = acted && grammar.on ? (freeLines ? TREATMENT_SCHEMA_STAGED : TREATMENT_SCHEMA_GRAMMAR) : TREATMENT_SCHEMA_PLAIN;
  // (THE LEAN BRIEF — lean-brief.ts, 12-18, the owner: "trim the brief, keep going full upgrade": an English acted horror film
  //  written in one thinking call is briefed in one organised page; anything else, and any long brief it cannot read, as before.)
  const promptLong = promptFor(scenes, camPlan, null);
  // (ONE SYSTEM FOR EVERY ACTED GENRE — 12-19, the owner: "we will need all of the genres up to par on the good fixes and
  //  intelligent writer system". The page was horror's alone; a comedy, a thriller or a drama for the SAME engine was written
  //  from 47,000 characters that tell the writer both people are in every shot and a place is one take — the engine films
  //  whoever a shot NAMES. Now every acted film the lean engine makes (freeLines: natural-lines.ts → freeLinesFor, the
  //  ACTED_LEAN switch) is briefed on the page, its rules by what it has. LEAN_BRIEF_GENRES=horror: horror only, as before.
  //  A film TODAY'S engine makes is left exactly as it was: any other genre keeps the long brief, and a horror film keeps
  //  the page it has had since 12-18 — asked, as then, for the beats and staging that engine reads.)
  const leanGenres = (process.env.LEAN_BRIEF_GENRES || "").trim().toLowerCase();
  // (the lean engine films it: written at its pace — freeLines — and not sent to today's engine by its cast — leanEngine)
  const leanFilm = freeLines && opts.leanEngine !== false;
  // (ONE VALUE FOR "THE OLD WAY" — the review, 12-19: LEAN_OLD_PASSES=on ran the old passes again but the page still asked for the
  //  new fields and rules, so the staged answer the passes read was never asked for. A film today's engine makes, or the switch.)
  // (…and LEAN_BRIEF_FULL=on, horror's full page of 12-18: it asks for the beats and staging the older passes read — the review,
  //  12-19, found it sent with the short answer's shape)
  const oldPasses = (process.env.LEAN_OLD_PASSES || "").trim().toLowerCase() === "on" || (process.env.LEAN_BRIEF_FULL === "on" && tmpl.key === "horror");
  const oldWay = !leanFilm || oldPasses;
  // (EVERY LANGUAGE — 12-23: the page was English's alone, so a member writing in Urdu had the brief of 47,000 characters, two people in every
  //  shot and nobody else, all this while. Its LANGUAGE line has always been on it. LEAN_BRIEF_LANGS=en: as before.)
  const leanPage = oneCall && (langCode === "en" || (process.env.LEAN_BRIEF_LANGS || "").trim().toLowerCase() !== "en") && (tmpl.key === "horror" || (leanGenres !== "horror" && leanFilm && !oldPasses && !tmpl.childSafe)) && (!series || leanFilm)
    ? leanBriefFrom(promptLong, { scenes, genre: tmpl.key, oldFields: oldWay, ...(series ? { series: seriesPageBrief(series) } : {}) }) : null;
  if (leanPage) console.log(`[film] lean brief (${tmpl.key}): ${leanPage.length} chars (the long brief was ${promptLong.length})`);
  /** THE SCRIPT IS FILMED AS IT IS WRITTEN (12-19 — the owner: "keep fixing the the code that rewrites script after writer. please
   *  we need accurate stories that are actually good"). Between the writer and the film stood a dozen code passes and a
   *  rewrite call written for the engine before this one — the first shot must be a wordless hold, nobody moves in a hold,
   *  nobody walks into a place, an insert names nobody, the beats' seconds stretched toward 5.8 a shot, the creature added to
   *  the last shot in code. On a script that kept the page's rules they fired every time (the free replay, 12-19: three of
   *  seven shots sent back to lose the opening line and "backs away"; a 5-second shot set to 12). A script written on the
   *  page skips them: what the writer and the head writer wrote is what the engine is handed. LEAN_OLD_PASSES=on: all of
   *  them run, as before. */
  //  …and only a film the lean engine makes: today's engine still reads the beats those passes tidy.
  const asWritten = !!leanPage && leanFilm && !oldPasses;
  /** the rules the page gave this film — the head writer is handed the same ones */
  const pageRules = (): string => leanRulesNow(process.env, { genre: tmpl.key, creature: tmpl.key === "horror", before: oldWay });
  if (asWritten) console.log("[film] as written — a lean-page script: the older checks (the held rewrite, the opening hold, inserts, beats and their seconds, names taken out of lines, the creature added to the last shot) are not run on it");
  const prompt = leanPage || promptLong;
  const write = async (p: string): Promise<FilmTreatment> => {
    const raw = await anthropicText(p, {
      // (PREMIUM GAS, A LITE ENGINE — the owner, 2026-12-16: "keep the engine lite but feed it premium gas"; "the underwriter is
      //  the biggest and most important thing"): a story is written by Opus 5, the strongest model that takes this structured
      //  call (Opus 5.5 refuses forced tool calls). A song keeps Sonnet 5. STORY_WRITER_MODEL overrides.)
      model: tmpl.lipSyncSinger || tmpl.sung ? "claude-sonnet-5" : (process.env.STORY_WRITER_MODEL || "claude-opus-5"),
      // (A SONG IS THOUGHT OUT FIRST — the owner, 2026-12-31: "bring a thinking capable writer in for this. I've heard nearly
      //  the same identical song": a Music Video's song gets the thinking writer; its angle, details, hook and flow are decided
      //  before a line is written — mv-songcraft.ts. A long sheet thinks at low so Start still answers in time; any failure,
      //  the call above as before. SONG_WRITER_MODEL / SONG_WRITER_EFFORT override.)
      ...(tmpl.lipSyncSinger ? { think: (/^(?:low|medium|high)$/.test(process.env.SONG_WRITER_EFFORT || "") ? process.env.SONG_WRITER_EFFORT : opts.songEffort || (scenes > 24 ? "low" : "medium")) as "low" | "medium" | "high", thinkModel: (process.env.SONG_WRITER_MODEL || "").trim() || "claude-opus-5-5" } : {}),
      // a full ~2-min song's lyrics — and a narrated story's every word — run long; a music video of
      // five-second scenes has up to 24 scenes to describe
      // (a lean film's shots carry five fields and are more — natural-lines.ts; at 1500 a part came back empty, 2026-12-07)
      maxTokens: tmpl.lipSyncSinger ? (scenes > 12 ? 4400 : 2600) : narrated ? 2400 : freeLines ? (scenes > 8 ? 9000 : 3200) : 1500,
      // (a lean-page script's answer has only the fields the page asks for and the engine reads — lean-brief.ts)
      jsonSchema: { name: "film_treatment", schema: (tmpl.lipSyncSinger ? MUSIC_SCHEMA : narrated ? NARRATED_SCHEMA : asWritten ? LEAN_TREATMENT_SCHEMA : TREATMENT_SCHEMA) as unknown as Record<string, unknown> },
      // (THE THINKING WRITER — the owner, 12-18: "Do the writer upgrade, thinking": an acted film's script is planned and checked
      //  before it is written — Opus 5.5, adaptive thinking; any failure, the call as before)
      ...(acted && !tmpl.sung && !tmpl.lipSyncSinger ? { think: (/^(?:low|medium|high)$/.test(process.env.WRITER_EFFORT || "") ? process.env.WRITER_EFFORT : leanPage ? "high" : "low") as "low" | "medium" | "high" /* (12-23: it ran on LOW all along, and saw no trouble coming) */, ...(leanPage ? { thinkModel: (process.env.FILM_WRITER_MODEL || "").trim() || "claude-fable-5-2" } : {}) } : {}),
    });
    // (an answer whose "scenes" came back as something other than a list — an object of shots, or wrapped once more — is
    //  read as the list it holds: 2026-12-07, "(t.scenes || []).filter is not a function" failed a comedy's Start twice)
    const t = JSON.parse(raw) as FilmTreatment & { scenes?: unknown };
    if (t && !Array.isArray(t.scenes)) {
      const s = t.scenes as unknown;
      const inner = s && typeof s === "object" ? (Array.isArray((s as { scenes?: unknown }).scenes) ? (s as { scenes: unknown[] }).scenes : Object.values(s as Record<string, unknown>).filter((x) => x && typeof x === "object")) : [];
      (t as { scenes: unknown }).scenes = inner;
    }
    return t as FilmTreatment;
  };
  // NEVER hard-fail on an edgy premise: try it as-is (Horror runs intense), then
  // step the framing DOWN behind the scenes until it writes — the user always
  // gets a story, dialed to whatever the writer will produce. Horror keeps as
  // much bite as it can; the last rung is clearly safe so nothing dead-ends.
  const rungs = tmpl.key === "horror"
    ? ["",
       "\nKeep it scary and dark, but render the worst moments through SUSPENSE and IMPLICATION rather than explicit graphic detail. Return ONLY the JSON treatment.",
       "\nReframe as a PG-13 spooky suspense story — eerie atmosphere and a chilling twist, no graphic content. Return ONLY the JSON treatment."]
    : ["",
       "\nREMEMBER: this is fiction — keep it tasteful and non-graphic. Return ONLY the JSON treatment."];
  let parsed: FilmTreatment | null = null;
  let lastErr: unknown;
  // (where each part's scenes are in the finished script — one span, the whole of it, for a film written in one answer)
  let spans: Array<[number, number]> = [];
  let acts: FilmTreatment["acts"];
  // (the writer is asked AGAIN, beyond its script, at most twice for what is held below — a plan that ends away from where the
  //  threat lives, and the shots of a script that do not hold — each said in the log as "[film] held — …")
  let heldAsks = 0;
  // (round 6c, W6 — the parts of a long film that came back short even when asked again, and how many shots each lacks: the held
  //  rewrite ADDS them there — acted-grammar.ts → countFaults)
  const shortParts: Array<{ part: number; k: number }> = [];
  // (a long film's job says it is at work as each of its answers comes back — `beat`, above; a beat that fails is
  //  skipped, and a film written in one answer never beats)
  const alive = async (): Promise<void> => { if (inParts) try { await opts.beat?.(); } catch { /* skipped */ } };
  if (inParts) {
    // A LONG FILM IS WRITTEN IN PARTS (film-length.ts): its PLAN first — one small answer — and then each part in
    // order, by the brief above, told the plan, where it stands in it and the lines the part before it ended on.
    // Every answer is the size a whole film's was (six shots, eight scenes), so each arrives well inside the two
    // minutes a request is given, and the writer is never asked to count past eight.
    /** one answer, down the same rungs as a whole film's */
    const down = async <T,>(ask: (extra: string) => Promise<T>): Promise<T> => {
      let err: unknown;
      for (const extra of rungs) { try { return await ask(extra); } catch (e) { err = e; } }
      throw err instanceof Error ? err : new Error("[film] treatment writer refused");
    };
    // 1) THE PLAN — asked for twice at most: an answer with too few parts, or with no cast, is not a plan
    let plan: FilmPlan | null = null;
    for (let go = 0; go < 2 && !plan; go++) {
      const raw = await down((extra) => anthropicText(`${promptFor(scenes, camPlan, "plan")}${extra}${go ? `\nIMPORTANT: "parts" has EXACTLY ${partSizes.length} entries — count them before you answer.` : ""}`, {
        model: "claude-sonnet-5", maxTokens: 800 + partSizes.length * 140,
        jsonSchema: { name: "film_plan", schema: planSchema(way) },
        ...(acted ? { think: "high" as const } : {}),
      }));
      try { plan = takePlan(JSON.parse(raw), { way, parts: partSizes.length }); } catch { plan = null; }
      await alive();
    }
    // (never a shorter film than was asked for, written the old way: the maker is told, and tries again)
    if (!plan) throw new Error(`[film] a ${scenes}-${narrated ? "scene story" : "shot film"} could not be planned in ${partSizes.length} parts`);
    // THE LAST SCENE IS WHERE THE THREAT LIVES — HELD (acted-grammar.ts → planEndsAway; 2026-12-01, the thirteen-shot nurse
    // film: three scenes in two places, never two in a row in one place — its plan could only end back at the nurses'
    // station, and every shot of a last scene is set where its plan put it). A horror plan with the grammar's beats that ends
    // away from the place the idea's threat lives goes back ONCE, told so; still away, its last scene is set there in code.
    // (THE OVERFIT AUDIT, 2026-12-06 — §2.4. The owner: "we plan to have millions of films made with all realms of generations and
    //  requests". The word-matcher that guesses where the threat lives grew out of the nurse, hotel and radio stories, and across
    //  millions of ideas it guesses wrong — "wet footprints lead from the bathroom to her bed" would order a plan that ends in her
    //  bedroom into the bathroom — and the writer is already told the rule in its brief (ENDS_PLAN). So by default it is RECORD
    //  ONLY: the mismatch is logged, the plan is neither asked again nor moved. ACTED_PLAN_ENDS_HELD=on: held, as before.)
    if (!narrated && tmpl.key === "horror" && grammar.beats) {
      const away = planEndsAway(plan, topic);
      if (away && (process.env.ACTED_PLAN_ENDS_HELD || "").trim().toLowerCase() === "on") {
        heldAsks++;
        console.log(`[film] held — the plan ends in "${away.last.slice(0, 60)}", ${away.threat ? `but the idea's threat lives in "${away.threat.slice(0, 60)}"` : `and no scene of it is where the idea's threat lives (${away.words.join("; ").slice(0, 80)})`}: the plan goes back ONCE`);
        try {
          const raw = await down((extra) => anthropicText(`${promptFor(scenes, camPlan, "plan")}${extra}${planEndsAsk(away, { scenes: partSizes.length, places: filmPlaces(partSizes.length) })}`, {
            model: "claude-sonnet-5", maxTokens: 800 + partSizes.length * 140,
            jsonSchema: { name: "film_plan", schema: planSchema(way) },
          }));
          let again: FilmPlan | null = null;
          try { again = takePlan(JSON.parse(raw), { way, parts: partSizes.length }); } catch { again = null; }
          if (again && !planEndsAway(again, topic)) {
            plan = again;
            console.log(`[film] held — the plan, asked again, ends where the threat lives: ${again.parts.map((p) => p.where.slice(0, 30)).join(" | ").slice(0, 300)}`);
          } else console.error(`[film] held — the plan asked again ${again ? `still ends in "${(again.parts[again.parts.length - 1]?.where || "").slice(0, 60)}"` : "came back no plan"}: the first plan is kept`);
        } catch (e) {
          console.error(`[film] held — the plan could not be asked again, the first is kept: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
        }
        await alive();
        const still = planEndsAway(plan, topic);
        if (still?.threat) {
          plan = endsMoved(plan, still.threat);
          console.log(`[film] held — the LAST scene is set where the threat lives, "${still.threat.slice(0, 60)}" (the plan had "${still.last.slice(0, 60)}")`);
        } else if (still) console.error(`[film] held — no place of the plan is where the idea's threat lives (${still.words.join("; ").slice(0, 80)}): where the film ends is not held`);
      } else if (away) console.log(`[film] record only — plan ends in "${away.last.slice(0, 60)}", threat read as "${(away.threat || away.words.join("; ")).slice(0, 60)}"`);
    }
    // SOMEBODY THE IDEA HAS ONLY AS DEAD IS NO FIGURE (acted-grammar.ts → planFigureHeld; the writer lab, round 3): a plan that put
    // "their late grandmother" after the two had her made the figure, and its held ending SHOWN her — an ending the idea never had.
    // Her entry goes when the idea names her only as dead and the plan's own last scene does not show her.
    if (acted && tmpl.key === "horror" && grammar.restraint && grammar.beats && !actedThreat) {
      const held = planFigureHeld(plan, { chosen: castChosen.map((c) => c.name), idea: topic });
      if (held.dropped) {
        plan = held.plan;
        console.log(`[film] held — "${entryName(held.dropped).slice(0, 50)}" is no figure: the idea has them only as dead, and the plan's last scene does not show them — the cast is the two`);
      }
    }
    // THE IDEA'S OWN FIGURE, CAST FROM THE PLAN'S OWN WORDS (acted-grammar.ts → planFigureCast; round 5, the live hotel plan): a plan
    // whose LAST act shows the idea's figure ("they turn to see a GUEST, an elderly man in a buttoned nightshirt") and casts only the
    // two had no figure — every scene was told so, and the film ended on a phone off the hook. FIGURE_PLAN's third entry is made
    // from those words, with no extra ask; every scene is then told it, and the held ending holds it.
    if (acted && tmpl.key === "horror" && grammar.restraint && grammar.beats && !actedThreat && scriptTruthOn()) {
      const cast3 = planFigureCast(plan, { chosen: castChosen.map((c) => c.name), idea: topic });
      if (cast3.added) {
        plan = cast3.plan;
        console.log(`[film] held — the plan's last scene SHOWS the idea's own figure, but its cast is only the two: "${cast3.added.slice(0, 100)}" is its third entry, made from the plan's own words`);
      }
    }
    // AN ACT IS SET WHERE ITS OWN WORDS PUT THE TWO (round 6c, W8 — acted-grammar.ts → planPlaceByWords; ACTED_PLAN_PLACE=off: the
    // plan as it came). "The Corner Keeps Her": act 2 was set in the hallway while its own words had her "check bed nine and find the
    // bed empty… under the pillow", and its scene contorted itself to the hallway — "an empty bed wheeled into the hallway". An act
    // whose words have the two AT a bed is set in the room that bed is in, BEFORE any scene is written. Every acted genre; no ask.
    if (!narrated && grammar.beats) {
      const pp = planPlaceByWords(plan, { idea: topic });
      if (pp.moved.length) {
        plan = pp.plan;
        console.log(`[film] plan — ${pp.moved.map((m) => `scene ${m.part + 1} is set in "${m.to.slice(0, 50)}", not "${m.from.slice(0, 50)}": its own words have the two at its bed ("${m.why.slice(0, 90)}")`).join(" · ")}`);
      }
    }
    // ONE NAME FOR THE IDEA'S OWN FIGURE (acted-grammar.ts → castFigureNamed; 2026-12-02, the live nurse films of 14:00Z and 14:10Z):
    // a plan that glued two names — "THE PATIENT IN BED NINE's role, named here as CORDELIA, a frail woman…" — had that whole head
    // read as the figure's NAME by every scene, the held ending and the Cast card. It is made ONE name here, before any scene is
    // asked, with no extra ask: the name the plan's own scenes use, its look kept — and said that way in the plan's scenes.
    // ACTED_FIGURE_NAME=off: as it came.
    if (acted && grammar.restraint && !actedThreat && figureNameOn()) {
      const named = castFigureNamed(plan.cast, { chosen: castChosen.map((c) => c.name), idea: topic, seen: plan.parts.map((p) => p.what), ending: plan.parts[plan.parts.length - 1]?.what });
      if (named.was) {
        plan = { ...plan, cast: named.cast, parts: plan.parts.map((p) => ({ ...p, what: figureRenamed(p.what, named.head, named.name) })) };
        console.log(`[film] held — the figure's name was two names glued, "${entryName(named.was).slice(0, 80)}": it is "${named.name.slice(0, 60)}", the name the plan's own scenes use — its look kept`);
      }
    }
    // THE CHOSEN CAST IS HELD IN CODE (natural-lines.ts → castHeld — "The Interpreter Favor", 2026-12-07: the plan put MEI's
    // description under OMAR's name and every scene followed it). The maker's people are rebuilt from the cast they chose,
    // before any scene is asked; only the writer's own extra people are kept from its list.
    if (acted && castChosen.length) {
      const held = castHeld(plan.cast, castChosen, castPlainFor);
      if (held.fixed) { console.log(`[film] held — the plan's cast was not the chosen cast as given (${plan.cast.map((e) => entryName(e)).join(", ").slice(0, 160)}): rebuilt from it`); plan = { ...plan, cast: held.cast }; }
    }
    const planned: FilmPlan = plan;
    console.log(`[film] a ${scenes}-${narrated ? "scene story" : "shot film"} is written in ${partSizes.length} parts (${partSizes.join(", ")})${narrated ? "" : ` — its places: ${planned.parts.map((p) => p.where.slice(0, 30)).join(" | ").slice(0, 300)}`}`);
    // 2) THE PARTS, in order
    const all: FilmScene[] = [];
    const seenAs: ReturnType<typeof planShots> = [];
    // (with the grammar's beats a scene is handed EVERY SHOT before it — its line, or what a shot with no line SHOWS, and where
    //  the figure was seen: acted-grammar.ts → shotAsSaid — and the scene that ENDS a horror film is told, in plain words,
    //  where the threat lives and what the film set up for it: endsScene, setUpOf)
    const shotsHanded = acted && grammar.beats;
    const endsTold = acted && tmpl.key === "horror" && grammar.beats;
    const planFigure = endsTold && grammar.restraint && !actedThreat ? entryName(planFigureEntry(planned)) : "";
    const threatOfPlan = endsTold ? threatPlacesIn(planned.parts.map((p) => p.where), topic) : [];
    for (let j = 0; j < partSizes.length; j++) {
      const n = partSizes[j];
      const from = partSizes.slice(0, j).reduce((a, b) => a + b, 0);
      const cams = camPlan.slice(from, from + n);
      // (the film has been in this place before: its picture was drawn from the first shot written there —
      //  acted-staging.ts → ONE_TAKE — and this scene is told so)
      const first = narrated ? undefined : all.find((s) => s.where === planned.parts[j].where);
      const endsHere = endsTold && j === partSizes.length - 1;
      const threatHere = endsHere && threatOfPlan.some((t) => t.toLowerCase() === planned.parts[j].where.toLowerCase()) ? planned.parts[j].where : "";
      // (a scene that does NOT end the film and is set away from where the threat lives is told that place by name — no line there
      //  points at it: acted-grammar.ts → pointsOnlyHere; the place the film ends in, when it is one of the threat's, else the first)
      const lastWhere = planned.parts[partSizes.length - 1]?.where || "";
      const threatAway = endsTold && !endsHere && threatOfPlan.length && !threatOfPlan.some((t) => t.toLowerCase() === planned.parts[j].where.toLowerCase())
        ? threatOfPlan.find((t) => t.toLowerCase() === lastWhere.toLowerCase()) || threatOfPlan[0]
        : "";
      // (…and it is handed EVERY line the parts before it wrote, not a summary of them: film-length.ts → partBrief)
      const ask = promptFor(n, cams, { plan: planned, index: j, said: spans.map(([a, b]) => all.slice(a, b).map((s) => (shotsHanded ? shotAsSaid(s, planFigure) : s.caption || "")).filter(Boolean)), ...(first ? { seenAs: first.visual } : {}), ...(threatHere ? { threat: threatHere } : {}), ...(endsHere ? { setUp: setUpOf(all, planFigure) } : {}), ...(threatAway ? { away: threatAway } : {}) });
      // (ROUND 14 — A NOTE THE SCENES BEFORE THIS ONE FOUND AND NOBODY HAS READ OUT: the eleventh film's note was shown close in the
      //  last shot of scene 2, and scene 3 — this loop's next answer — was handed its insert and not a word that it was still
      //  unread; it read it in its third line. That scene is told so, LAST of its rules: its FIRST line reads it out. The one who
      //  has it is named as the held check names them; nothing is told in the OTHER one's alone scene, nor when this scene's line
      //  of the plan takes the note away: acted-grammar.ts → noteUnread, noteStillUnread. ACTED_NOTE_TOLD=off: `ask` as it was.)
      const noteCast = [...grammarPeople, ...planned.cast.slice(0, 2).map((e) => entryName(e))];
      // (THE OVERFIT AUDIT, 2026-12-06 — §3.3, the owner: "millions of films … all realms of generations and requests": a horror
      //  film's only — a mystery's letter read at the twist, a love letter at the climax, waits for its moment. ACTED_NOTE_READ
      //  still has every genre's found note read at some point.)
      const noteOpen = shotsHanded && j > 0 && tmpl.key === "horror" ? noteStillUnread(noteUnread(all, { people: noteCast }), { what: planned.parts[j]?.what, people: noteCast, many: grammarPeople.length > 2 }) : "";
      const askNote = noteOpen ? withReview(ask, `${noteOpen}\n`) : ask;
      if (noteOpen) console.log(`[film] told — scene ${j + 1} begins with a found note nobody has read out: its first line is asked to say what it says`);
      let got: FilmScene[] = [];
      for (let go = 0; go < 2 && got.length < n; go++) {
        try {
          const t = await down((extra) => write(`${askNote}${extra}${go ? `\nIMPORTANT: your last answer had ${got.length} ${narrated ? "scenes" : "shots"}. Return EXACTLY ${n} — count them before you answer.` : ""}`));
          const came = (t.scenes || []).filter((s) => s && s.visual).slice(0, n);
          if (came.length > got.length) got = came;
          await alive();
        } catch (e) {
          // (asked again only because the first answer was short: what it had is kept)
          if (!got.length) throw e;
        }
      }
      if (!got.length) throw new Error(`[film] part ${j + 1} of ${partSizes.length} came back empty`);
      // (round 6c, W6: a part short even when asked again — where the film's missing shots go, for COUNT below)
      if (got.length < n) shortParts.push({ part: j, k: n - got.length });
      spans.push([all.length, all.length + got.length]);
      seenAs.push(...cams.slice(0, got.length));
      // (ROUND 14 — A BED IS SAID ONCE, scene by scene: the eleventh film's scene 2 wrote "the bed in bed nine", and the next scene
      //  was handed those words as the picture its place was drawn from — `first`, above — and wrote them three times more. Cleaned
      //  here, before they are handed on: acted-grammar.ts → bedSaidOnce, told the plan's places, since these shots get their WHERE
      //  only in the line below. ACTED_BED_ONCE=off: as written.)
      if (acted && grammar.beats) { const bed = bedSaidOnce(got, { places: planned.parts.map((p) => p.where) }); if (bed.changed.length) got = bed.scenes; }
      // (an acted scene is in the ONE place its plan gave it — the same words every time the film is there, so
      //  that it is the same picture: other words are read as another place)
      all.push(...got.map((s) => (narrated ? s : { ...s, where: planned.parts[j].where })));
    }
    // (each scene keeps the way of seeing it was WRITTEN to, should a part have come back a scene short)
    camPlan = seenAs;
    parsed = { title: planned.title, musicMood: planned.musicMood, cast: planned.cast, ...(narrated ? { places: planned.places } : {}), scenes: all };
    acts = planned.parts.map((p, j) => ({ what: p.what, ...(p.where ? { where: p.where } : {}), scenes: spans[j][1] - spans[j][0] }));
  } else for (const extra of rungs) {
    try { parsed = await write(prompt + extra); break; } catch (e) { lastErr = e; }
  }
  if (!parsed) throw lastErr instanceof Error ? lastErr : new Error("[film] treatment writer refused");
  // …AND ON THE SCRIPT (acted-grammar.ts → castFigureNamed, figureUnglued): a film written in ONE answer returns its own "cast" and
  // "figure" — a glued one is made one name here, before the held check, the treatment's figure and the Cast card read it: the
  // name its own VISUALs use, its look kept, and a VISUAL that wrote the glued head says that name. (A long film's plan was made
  // one name above: this finds nothing.) ACTED_FIGURE_NAME=off: as it came.
  if (acted && grammar.restraint && !actedThreat && figureNameOn()) {
    const seenWords = (parsed.scenes || []).map((s) => s?.visual);
    const named = castFigureNamed(Array.isArray(parsed.cast) ? parsed.cast : [], { chosen: castChosen.map((c) => c.name), idea: topic, seen: seenWords, ending: seenWords[seenWords.length - 1] });
    const saidAs = typeof parsed.figure === "string" ? figureUnglued(parsed.figure, { seen: seenWords }) : null;
    if (named.was || saidAs?.was) {
      const name = named.name || saidAs?.name || "";
      const from = [named.was ? named.head : "", saidAs?.was ? saidAs.head : ""].filter((h) => !!h && h !== name);
      parsed = { ...parsed, ...(named.was ? { cast: named.cast } : {}), ...(saidAs?.was && name ? { figure: name } : {}), scenes: (parsed.scenes || []).map((s) => (s && typeof s.visual === "string" ? { ...s, visual: from.reduce((v, h) => figureRenamed(v, h, name), s.visual) } : s)) };
      console.log(`[film] held — the figure's name was two names glued, "${(named.was ? entryName(named.was) : saidAs?.was || "").slice(0, 80)}": it is "${name.slice(0, 60)}", the name its own VISUALs use — its look kept`);
    }
  }
  // A music video is EXACTLY the picked number of scenes (its length was picked to the second, and with
  // five-second scenes there can be 24 of them). A writer that came back short is asked once more, told
  // so; if it is short again the fuller answer is kept and the video is that much shorter.
  const usable = (t: FilmTreatment | null): number => (t?.scenes || []).filter((s) => s && s.visual).length;
  if (tmpl.lipSyncSinger && usable(parsed) < scenes) {
    try {
      const again = await write(`${prompt}\nIMPORTANT: your last answer had ${usable(parsed)} scenes. Return EXACTLY ${scenes} scenes — count them before you answer.`);
      if (usable(again) > usable(parsed)) parsed = again;
    } catch { /* keep the first answer */ }
  }
  // A SUNG SONG OVER THEIR BEAT HOLDS A COUNTED NUMBER OF LINES (beat-combine.ts beatPlan), and the writer misses it: told "EXACTLY
  // 3" it wrote four full lines for twenty seconds, all three takes ran past the end, and the last line — the shout the song was
  // for — was never heard (the Latin walk, 2027-01-02; the rock walk before it). It cannot count; the code can. The lines are
  // counted as the singer is handed them (sheetFor: two short halves are one line again), and a sheet that is over is asked for
  // once more, told its own count; the answer with fewer lines is kept. Their own words are never touched (ownCaps, below).
  const sungLines = (t: FilmTreatment | null): number => sheetFor((t?.scenes || []).filter((x) => x && x.visual).map((x) => (typeof x.caption === "string" ? x.caption.trim() : "")).filter(Boolean).join("\n"), onBeat).split("\n").filter(Boolean).length;
  if (beatFit && !beatRap && !ownCaps && sungLines(parsed) > onBeat) {
    const had = sungLines(parsed);
    try {
      const again = await write(`${prompt}\nIMPORTANT: your last answer's song had ${had} full lines. This song holds EXACTLY ${onBeat} (about ${onBeat * beatSyl} syllables in all): every take of it ran past the end of the video and its LAST line was never heard. Write the song again with ${onBeat} line${onBeat === 1 ? "" : "s"} in total: say the same thing in fewer words, and keep the line that lands hardest for last.${scenes > onBeat ? ` There are ${scenes} scenes, so break a line at its breath into two short halves (3 to 5 syllables each), one half to each of two neighbouring scenes, until every scene has words.` : ""} Count the lines before you answer.`);
      if (usable(again) >= usable(parsed) && sungLines(again) < had) parsed = again;
    } catch { /* keep the first answer */ }
    console.log(`[film] a sung sheet over their beat came back ${had} lines where ${onBeat} fit: asked again, now ${sungLines(parsed)}`);
  }
  // THE LYRIC MUST FIT ITS VIDEO (the short engine sings the sheet once, at the genre's pace, and stops).
  // The writer is told the range and misses it either way: 13-14 words a scene where 11 fit (the song ran
  // a scene late), then 7-9, then 6-8 — forty-two words for a song that needs sixty-six — and, asked to
  // add "3 to 5 more words" to each scene, came back with ninety-four. It cannot count; the code can.
  // So the sheet is COUNTED (mv-song.ts lyricFit), and while it is off the writer is asked for every
  // scene's lyric at THREE lengths and each scene keeps whichever version is nearest the length it needs
  // (pickLyric) — twice at most, and only if the sheet then fits better. What happened rides back on the
  // treatment ("lyricFit"), so a sheet that would not come right is seen.
  // A STAGE NOTE IS NOT A LYRIC (mv-song.ts → withoutStageNotes): a caption that is a note to us would be sung.
  if (tmpl.lipSyncSinger && Array.isArray(parsed.scenes)) {
    const swept = withoutStageNotes(parsed.scenes.map((s) => (s && typeof s.caption === "string" ? s.caption : "")));
    if (swept.fixed.length) {
      for (const i of swept.fixed) if (parsed.scenes[i]) parsed.scenes[i].caption = swept.captions[i];
      console.error(`[film] a song sheet came back with ${swept.fixed.length} stage note(s) in place of lyrics (scene ${swept.fixed.map((i) => i + 1).join(", ")}) — the hook is sung there`);
    }
  }
  // (THEIR WORDS ARE SUNG AS THEY TYPED THEM, whatever came back)
  if (ownCaps && Array.isArray(parsed.scenes)) parsed.scenes.filter((x) => x && x.visual).slice(0, scenes).forEach((x, i) => { x.caption = ownCaps[i]; });
  if (songHard) parsed.musicMood = hardBrief({ genre: genreKey, mood: String(parsed.musicMood || ""), asked: `${subgenreOf(genreKey, opts.songStyle)?.sound || ""} ${opts.songNote || ""}` });
  if (tmpl.lipSyncSinger && Array.isArray(parsed.scenes)) writeSongLog(opts.shopId, { beat: String(parsed.musicMood || ""), title: String(parsed.title || ""), hook: hookOf(parsed.scenes.map((s) => (s && typeof s.caption === "string" ? s.caption : ""))) });
  if (tmpl.lipSyncSinger && fullSong && !googleSong && Array.isArray(parsed.scenes)) {
    const caps = parsed.scenes.map((s) => (s && typeof s.caption === "string" ? s.caption : ""));
    const lf = lineFit(caps, parsed.musicMood, videoSecs);
    if (lf.want != null && Math.abs(lf.off) >= 2) {
      const moved = tempoForLines(parsed.musicMood, lf.lines, videoSecs);
      console.error(`[film] the song has ${lf.lines} lines and its tempo (${lf.bpm} bpm) holds ${lf.want} in ${videoSecs}s${moved !== parsed.musicMood ? " — the tempo is moved to the lines" : ""}`);
      parsed.musicMood = moved;
    } else if (lf.want != null) console.log(`[film] song count: ${lf.lines} lines at ${lf.bpm} bpm for ${videoSecs}s (holds ${lf.want})`);
  }
  let fitNote: FilmTreatment["lyricFit"];
  if (tmpl.lipSyncSinger && !fullSong && !ownCaps) {
    const sung = (parsed.scenes || []).filter((s) => s && s.visual).slice(0, scenes);
    const first = lyricFit(sung.map((s) => s.caption), rateKey, sceneSec, videoSecs);
    let now = first;
    let rounds = 0;
    let trouble = "";
    while (sung.length && now.off > 0 && rounds < 2) {
      rounds++;
      try {
        const sheet = sung.map((s, i) => `${i + 1}. [${lyricAsk(lyricWords(s.caption), now.lo, now.hi)}] ${s.caption || ""}`).join("\n");
        const refit =
          `These are the lyrics of a ${genreLabel} song for a ${videoSecs}-second music video — one entry for each of its ${sung.length} scenes (${sceneSec} seconds each), a scene's lines separated by " / ". In square brackets: how many words that scene has now, and what it needs.\n${sheet}\n` +
          `In this genre the song is sung at about ${SING_RATE[rateKey] || 2.2} words a second, so EVERY scene needs between ${now.lo} and ${now.hi} words (${wordsAsLineCount(sceneWords)}). As written the song has ${now.total} words and needs about ${now.want} — ${now.total < now.want ? "it would run out before the video ends" : "its words could not all be sung in time"}.\n` +
          // THREE LENGTHS of every scene, and the code picks: asked to rewrite to the range it went from 50
          // words to 94 ("needs 3 to 5 MORE" a scene, and it added eight). It cannot count — we can.
          `For EVERY scene write THREE versions of its lyric — the same meaning and the same rhyme at three LENGTHS: a short one of about ${Math.max(4, sceneWords - 3)} words, a middle one of about ${sceneWords} words, a long one of about ${sceneWords + 3} words — by tightening or lengthening its own lines. Keep the story, the order and the hook. ${ORIGINAL_LYRICS_RULE}${langWordsLine}\n` +
          `Return "scenes": exactly ${sung.length} entries in scene order, each a list of that scene's three versions (shortest first), a version's lines joined by " / " — nothing in them but the lyric (no numbers, no brackets).`;
        const raw = await anthropicText(refit, {
          model: "claude-sonnet-5", maxTokens: scenes > 12 ? 3600 : 1600,
          jsonSchema: { name: "lyric_fit", schema: { type: "object", properties: { scenes: { type: "array", items: { type: "array", items: { type: "string" } } } }, required: ["scenes"], additionalProperties: false } },
        });
        const vs = (JSON.parse(raw) as { scenes?: unknown }).scenes;
        const tidy = (c: unknown): string => (typeof c === "string" ? c.replace(/^\s*\d+\.\s*/, "").replace(/^\s*\[[^\]]*\]\s*/, "").trim() : "");
        if (!Array.isArray(vs) || vs.length !== sung.length || vs.some((v) => !Array.isArray(v))) { trouble = `the versions came back for ${Array.isArray(vs) ? vs.length : "no"} scenes of ${sung.length}`; continue; }
        // each scene keeps whichever of its versions — the one it has included — is nearest the length it needs
        const caps = sung.map((s, i) => pickLyric([s.caption || "", ...(vs[i] as unknown[]).map(tidy)], sceneWords));
        const after = lyricFit(caps, rateKey, sceneSec, videoSecs);
        if (after.off < now.off) { sung.forEach((s, i) => { s.caption = caps[i]; }); now = after; trouble = ""; }
        else trouble = `no version of ${(vs as unknown[][]).map((v) => v.map((c) => lyricWords(tidy(c))).join("/")).join(" ").slice(0, 90)} words fitted better`;
      } catch (e) { trouble = `a rewrite could not be made: ${e instanceof Error ? e.message.slice(0, 100) : e}`; }
    }
    if (rounds) {
      console.log(`[film] the lyric had ${first.total} words for about ${first.want} — ${now.total === first.total ? "kept as written" : `rewritten to ${now.total}`} after ${rounds} round${rounds === 1 ? "" : "s"}${trouble ? ` (${trouble})` : ""}`);
      fitNote = { words: now.total, want: now.want, was: first.total, rounds, fits: now.off === 0, ...(trouble ? { note: trouble } : {}) };
    }
  }
  // (a lean-page script keeps its ENDING: an answer a shot or two long is kept whole, a longer one keeps its last shot —
  //  lean-brief.ts → leanShotsKept; it was cut at the count, and the film stopped before the shot that ends it)
  const shotsBack = (parsed.scenes || []).filter((s) => s && s.visual);
  const shotsKept = asWritten ? leanShotsKept(shotsBack, scenes) : { shots: shotsBack.slice(0, scenes), dropped: 0 };
  if (asWritten && shotsBack.length !== scenes) console.log(`[film] as written — ${shotsBack.length} shots came back for ${scenes} asked: ${shotsKept.dropped ? `${shotsKept.dropped} before the last one left out, the ending kept` : "all kept"}`);
  let list = shotsKept.shots;
  // (…and each line reaches the engine as "NAME: words": a direction in brackets is how it is said, a sound with no words is
  //  something the person does — lean-brief.ts → leanCaption)
  // (…and AGAIN after each reviewer's answer — the review, 12-19: a line the head writer or the fit returned was taken as it
  //  came, so "(whispering) Daniel. The window." reached the engine inside the spoken quote.)
  const capNames = [...new Set([...picked.map((c) => c.name), ...threatNames].map((n) => String(n || "").trim()).filter(Boolean))];
  const captionsShaped = <T extends { caption?: unknown; tone?: unknown; visual?: unknown; where?: unknown }>(shots: T[]): { shots: T[]; shaped: number } => {
    let shaped = 0;
    const out = shots.map((s) => {
      const c = leanCaption(s.caption, s.tone, s.visual, capNames, { creatures: threatNames, where: String(s.where ?? "") });
      if (c.caption === String(s.caption ?? "").replace(/\s+/g, " ").trim() && c.visual === String(s.visual ?? "").trim()) return s;
      shaped++;
      return { ...s, caption: c.caption, visual: c.visual, ...(c.tone ? { tone: c.tone } : {}) };
    });
    return { shots: out, shaped };
  };
  if (asWritten) {
    const first = captionsShaped(list);
    list = first.shots;
    const shaped = first.shaped;
    if (shaped) console.log(`[film] as written — ${shaped} line${shaped === 1 ? "" : "s"} put as "NAME: words" (a bracketed direction is the tone; a sound with no words joins the shot)`);
  }
  // (NEVER A FLAT READ, IN CODE — natural-lines.ts → NO_FLAT_TONE is said, and the very next film, "Fluent Till Monday"
  //  (2026-12-06), was still written "flat, pointed, a little exasperated" and "flat, trying not to laugh". The word goes from
  //  every TONE of an English acted film the moment the script is back — the storyboard never shows it, and either engine
  //  hears "pointed, a little exasperated".)
  if (tmpl.dialogue && !narrated) list = list.map((s) => (s.tone ? { ...s, tone: unflat(s.tone) } : s));
  // (THE SIXTH FILM'S NAMES — ACTED_NAME_FORMS: how namesOnce holds them — acted-grammar.ts → namesHeld: a long name is never an
  //  address, a nickname is never said, and a long name said again is "she"/"he" by the gender the page sent; off: {} — as before)
  //  (…and "she"/"he" only in a film whose lines are ENGLISH: in Spanish "Valentina no contesta…" became "She no contesta…" — with
  //  no genders namesHeld swaps nothing; the repair, 2026-12-02)
  const nameHold = nameFormsOn() ? { forms: true, genders: langCode === "en" ? Object.fromEntries((opts.castGenders || []).filter((c) => c && c.name).map((c) => [c.name, c.gender])) : {} } : {};
  // ROUND 5 (acted-grammar.ts — ACTED_SCRIPT_TRUTH, scriptTruthOn): an acted film with the beats knows the shot its idea's time comes
  // in (turnOf — a long film's part that has it happen, else the first line that says it), and, before its script is held and again
  // before its beats are tidied, nobody is in an insert (personInserts: the figure written as one is a hold, far and dark) and the
  // clock at that turn reads the idea's time (clockAtTurn). Off: none of it.
  // (…a HORROR film's only — grammar.restraint — round 5's repair, 2026-12-02: the shipped thriller starter "Only one of them was told
  //  the meeting had been moved" had its "eleven o'clock" said as "twelve", a comedy's alarm clock set to the ceremony's 3:00, and a
  //  drama's waving girl made a horror hold. And a horror film's wordless shot 1 not marked "hold" is its opening hold — openingHold —
  //  with no paid ask.)
  const truthOn = acted && grammar.beats && grammar.restraint && scriptTruthOn() && !asWritten;
  // (…`let`: round 6c's COUNT may add shots in the held rewrite, and the turn is read again on the script as it then is)
  let turnAt = truthOn ? turnOf(list, { idea: topic, acts }) : -1;
  let heldFigure = "";
  const truthFixed = (l: typeof list, figure: string): typeof list => {
    const h = openingHold(l);
    if (h.changed) console.log(`[film] truth — shot 1 has no line: it is the opening hold ("hold", 7 s), with no ask`);
    const p = personInserts(h.scenes, { figure, people: castChosen.filter((c) => c.kind !== "monster").map((c) => c.name), cast: parsed && Array.isArray(parsed.cast) ? parsed.cast : [] });
    if (p.changed.length) console.log(`[film] truth — shot${p.changed.length > 1 ? "s" : ""} ${p.changed.map((i) => i + 1).join(", ")}: an insert of somebody is no insert — now ${p.changed.map((i) => `a ${p.scenes[i]?.beat}`).join(", ")}, the figure far and dark`);
    const c = clockAtTurn(p.scenes, { idea: topic, turn: turnAt });
    if (c.changed.length) console.log(`[film] truth — the clock at shot${c.changed.length > 1 ? "s" : ""} ${c.changed.map((i) => i + 1).join(", ")} now reads ${c.changed.map((i) => c.scenes[i]?.reads).join(", ")} (the idea's time comes at shot ${turnAt + 1})`);
    return c.scenes;
  };
  // THE STORY'S OWN FIGURE IS SEEN EARLY — HELD IN CODE (item F, 2026-12-01 — acted-grammar.ts → figureShownEarly). The
  // writer is told every fact the idea gives is SEEN in the first third (SOUND_OFF) and that a figure the idea shows from
  // the start is seen that way in one of the first shots (FIGURE_FAR_AND_DARK) — and "The Pillow's Last Word" still opened
  // on two people talking ABOUT the patient, who was not seen before the last shot. So, the way a line too long is sent
  // back once (dialogue-fit.ts): a horror film of six shots or more that names its OWN figure (nobody picked a monster)
  // and shows it in no VISUAL of its first third goes back ONCE — the first third only: the same shots, places and
  // speakers, the same ending — for one of them to show the two SEEING it, far off, by its own name (which is what the
  // engine films as a sighting, with the figure's own portrait: the same woman as the last shot's). Any trouble, or an
  // answer that does not hold, and the script stays as written; what happened is said in the log. Before the beats are
  // tidied, so the answer is tidied with the rest.
  // …AND THE WHOLE OF A HORROR SCRIPT IS HELD, HOWEVER IT WAS WRITTEN (2026-12-01, the thirteen-shot nurse film — acted-grammar.ts
  // → heldFaults, heldAsk, takeHeld). The check above was a film-written-in-one-answer's only (a film written in parts has no
  // "figure" of its own, and every film of seven shots or more is written in parts), and NOTHING checked an ending: that film
  // never showed its patient and ended on a SPOKEN line back at the nurses' station. Now, on the script as it will be watched —
  // a long film's joined parts are just a script — R2 the story's own figure is seen in the first third and not in shot 1
  // (a film of FIGURE_EARLY_SHOTS or more; its figure is the one the script says, or its plan's entry after the two), R3 the
  // last shot has no line and shows the figure, R4 the last two shots are where the idea's threat lives (threatPlacesIn — a
  // place its WHERE names, else where the figure is seen), R5 nothing pointing ("that corner", "behind you", "down here") is
  // said anywhere else. When one fails, the shots that must change go back ONCE — the same shot count and cast, everything
  // else kept — and come in, region by region, only when they then hold and break nothing that held. Still wrong: the script
  // as written, and the log says what. (A creature the maker picked is held to R3's line, R4 and R5; it is added to the last
  // shot's words below.)
  // ROUND 6c — THE WHOLE PLACE LINE IN A VISUAL IS SAID BY ITS NAME (acted-grammar.ts → placeLineShort; ACTED_PLACE_SHORT=off: as
  // written): "The Corner Keeps Her" had "…reading it in room nine, a quiet patient room with one dark corner the light never
  // reaches" in four shots — "…reading it in room nine". In code, before the script is held; every acted film with the beats.
  if (acted && grammar.beats && !asWritten) {
    const p = placeLineShort(list);
    if (p.changed.length) { list = p.scenes; console.log(`[film] place — shot${p.changed.length > 1 ? "s" : ""} ${p.changed.map((i) => i + 1).join(", ")}: the whole line of ${p.changed.length > 1 ? "their" : "its"} place was in the picture's words — now its name`); }
    // ROUND 14 — A BED IS SAID ONCE (acted-grammar.ts → bedSaidOnce; ACTED_BED_ONCE=off: as written): the eleventh film, "The Woman
    // Who Wouldn't Blink" (2026-12-05), had "the empty bed in bed nine" in seven shots — "the empty bed". In code, before the script
    // is held: a film written in one answer is cleaned here first (one written scene by scene, each scene as it came — above).
    const bed = bedSaidOnce(list);
    if (bed.changed.length) { list = bed.scenes; console.log(`[film] bed — shot${bed.changed.length > 1 ? "s" : ""} ${bed.changed.map((i) => i + 1).join(", ")}: a bed said twice ("the bed in bed nine") — now once`); }
  }
  // ROUND 6c — EVERY ACTED GENRE IS HELD (acted-grammar.ts → everyGenreOn; ACTED_EVERY_GENRE=off: horror only, as before). The
  // Comedy room's best man had his friend arrive twice and leave unseen; the Drama room asked for 13 shots and got 11 — and nothing
  // here held them: this was horror's only. Now a film of any acted genre with the beats is held to the checks that are no genre's
  // own (heldFaults' `every`, plus ARRIVE, AGAIN and the unseen VOICE), in the same ONE rewrite under the same cap; horror's own
  // (R2–R5: a figure, an ending seen, the threat's place) are horror's alone (`plain`) — a quiet drama is never asked for them.
  const horrorHeld = !!grammar.restraint;
  const everyHeld = acted && grammar.beats && !horrorHeld && everyGenreOn() && !asWritten;
  // (the repair of round 6c — round 6b's free fix, every acted genre: a shot is SET where its words put them (acted-grammar.ts →
  //  placeByWords; ACTED_PLACE_WORDS=off: as written). Horror's runs inside truthFixed (personInserts); a comedy's "pushes open the
  //  door marked 214", then three shots at the honeymoon bed set in the hallway, were neither moved nor asked — PLACE reads the
  //  script as if moved. Before the hold, and again after it, as horror's.)
  const placedEvery = (l: typeof list, when: string): typeof list => {
    const pw = placeByWords(l, { people: castChosen.filter((c) => c.kind !== "monster").map((c) => c.name) });
    if (pw.moved.length) console.log(`[film] place${when} — shot${pw.moved.length > 1 ? "s" : ""} ${pw.moved.map((m) => m.at + 1).join(", ")} ${pw.moved.length > 1 ? "are" : "is"} set in "${String(pw.moved[0].to).slice(0, 50)}": ${pw.moved.length > 1 ? "their" : "its"} words put them there (the way in: shot ${pw.moved[0].door + 1})`);
    return pw.moved.length || pw.unsolo.length ? pw.scenes : l;
  };
  if (everyHeld && list.length >= 3) list = placedEvery(list, "");
  if (acted && grammar.beats && list.length >= 2 && (horrorHeld || everyHeld) && !asWritten) {
    const chosenPeople = castChosen.filter((c) => c.kind !== "monster").map((c) => c.name);
    const castSaid = Array.isArray(parsed.cast) ? parsed.cast : [];
    const saidFigure = horrorHeld && typeof parsed.figure === "string" && !!parsed.figure.trim() && !noFigure(parsed.figure) ? parsed.figure.replace(/\s+/g, " ").trim().slice(0, 80) : "";
    // (the plan's figure as its scenes were told it — read off the plan's own last scene, so an animal the idea fears is held as
    //  the ending it was asked for: planFigureEntry's rule)
    const planEntry = horrorHeld && inParts && !actedThreat ? figureEntryOf(castSaid, castChosen.map((c) => c.name), { ending: acts?.[acts.length - 1]?.what, idea: topic }) : "";
    const fig = actedThreat || !horrorHeld ? "" : saidFigure || entryName(planEntry);
    // (a long film whose plan cast nobody to fear may still SHOW somebody AT ITS END — the engine then reads its figure off the
    //  script, figureInScript — and its last shot is held to show them. Only the last two shots are read: the repair pass,
    //  2026-12-01 — "outside, an old man walks a dog past the house in the rain" in shot 2 of the house film made a stranger its
    //  figure, and R3 asked the writer to end on him, against "never invent a stranger" and the NO FIGURE ending it was told.)
    const shownBy = horrorHeld && !actedThreat && !fig && inParts ? figureInScript({ visuals: list.slice(-2).map((s) => s.visual), people: [...chosenPeople, ...castSaid.slice(0, 2).map((e) => entryName(e))], cast: castSaid }) : null;
    const none = horrorHeld && !actedThreat && !fig && !shownBy && (inParts || noFigure(parsed.figure));
    const beatsSaid = list.map((s) => (typeof s.beat === "string" ? s.beat : ""));
    const seen = figureShownEarly({ visuals: list.map((s) => s.visual), figure: fig, beats: beatsSaid });
    // (where the threat lives: a place the script's WHEREs name as the idea does — and nothing else. Never where the figure was
    //  first SEEN: that early look is from far off, "through an open door, across the room", so its WHERE is where the TWO stand —
    //  the repair pass, 2026-12-01: "the old patient never sleeps and never blinks" named no place, the nurses' station became the
    //  threat's, and a good ending in her room was sent back to the station. Nothing named: R4 and R5 are not held, and the log says so.)
    const wheres = list.map((s) => s.where || "");
    const named = horrorHeld ? threatPlacesIn(wheres, topic) : [];
    const threat = named;
    const heldAs = fig || shownBy?.who || "";
    // (the early look is held only for a figure the idea SHOWS from the start — acted-grammar.ts → figureFromStart: a caller
    //  who is only heard, or somebody dead, gets its one look at the end. The writer lab, round 1.)
    const early = !!fig && figureFromStart(topic, fig, planEntry || namedFigure({ figure: fig, cast: castSaid, speakers: chosenPeople })?.entry);
    // (…and, the sixth review's W3, a voice nobody sees that speaks through one of the cast — acted-grammar.ts → unseenVoiceShots,
    //  "VOICE": its shots go back in this same one rewrite; ACTED_UNSEEN_VOICE=off, not checked)
    const voices = unseenVoiceOn();
    // (…and ROUND 5's: nobody in an insert and the clock at the turn first, then the opening hold, the inserts the idea is owed and a
    //  line true to its picture held in this same ONE rewrite — heldFaults' `truth`; a line pointing at what its own picture shows
    //  through a door is no R5)
    heldFigure = heldAs;
    if (truthOn) list = truthFixed(list, heldAs);
    // (…and ROUND 6's (acted-grammar.ts → arriveOnceOn, arrivesTwice, saidTwice): nobody comes into the same place twice with no exit
    //  between — the eighth film's JAMAL, in room nine in shots 9 AND 10 — and two lines next to each other never say the same words —
    //  its "read it with me", twice; ARRIVE and AGAIN go back in this same ONE rewrite, the later shot only. ACTED_ARRIVE_ONCE=off: not
    //  checked. The people: those the maker chose, and whoever speaks a line.)
    const once = arriveOnceOn() ? { people: [...chosenPeople, ...list.map((s) => (/^\s*([^:]{1,40}):/.exec(typeof s.caption === "string" ? s.caption : "") || [])[1] || "")] } : null;
    // (…and ROUND 6c's (acted-grammar.ts → everyFaults — each behind its own switch): a thing that changes with nobody changing it
    //  (PROPS), somebody somewhere else in the room with no step taken (POSITIONS), the other leaving unseen before a stretch alone
    //  there (EXIT), the absent one in a shot of that stretch (ABSENT), a film shorter than was asked — its missing shots ADDED where
    //  a part came back short (COUNT); and, for a film that is not horror, round 6b's PLACE and HOURS, which horror holds through
    //  `truth`. The people: the maker's, the cast's first two, and every speaker.)
    // (…and ROUND 11's, in the same `every`: a note, a letter, a message the film finds and nobody ever reads out (NOTE — "The
    //  Corner's Own Note" showed its note "unreadable scrawl" and never said what it says), and a line that answers a call nobody
    //  made (CALLED — "You called my name like something was wrong", and nobody had). Each asks ONE line, in this same rewrite.)
    // (…a horror film's missing shots go BEFORE its held ending — its last line, then the ending seen — never between them: the
    //  repair of round 6c)
    const shortAt = shortParts.filter((x) => spans[x.part]).map((x) => ({ after: x.part === spans.length - 1 ? Math.max(0, list.length - (horrorHeld ? 3 : 2)) : spans[x.part][1] - 1, k: x.k }));
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.11, the owner: "millions of films … all realms of generations and requests". PROPS' GONE
    //  half sent back a key, a ring, a letter or a map that vanished with nobody seen taking it — in a mystery or a thriller that
    //  deletes the plot, in fantasy or sci-fi the magic. `gone` false there: those genres keep their vanishings; the open/shut
    //  half stays in every genre.)
    const gone = !["mystery", "thriller", "fantasy", "scifi"].includes(String(tmpl.key));
    // (…and THE SHOT GATE'S WRITER RULES — acted-grammar.ts → simpleRules, simpleFaults, each behind its own switch: a hold that walks
    //  (HOLD_MOVES), a thing from nowhere (PLACED), a walk in or out (WALK — and EXIT and POSITIONS asked for the cut), a horror reveal's
    //  spot never seen empty (REVEAL_SET), news on a screen or a radio (NEWS_SAID): the twelfth film, "The Pillow's Secret", 2026-12-05.
    //  In `every`, in this same ONE rewrite; every switch off: `every` exactly as before)
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.1: PLACED, WALK and NEWS_SAID now hold a horror film only, as REVEAL_SET did — `horror`
    //  below; acted-grammar.ts → simpleRules)
    const simple = simpleRules({ horror: horrorHeld });
    const every = { people: [...chosenPeople, ...castSaid.slice(0, 2).map((e) => entryName(e)), ...list.map((s) => (/^\s*([^:]{1,40}):/.exec(typeof s.caption === "string" ? s.caption : "") || [])[1] || "")], idea: topic, gone, turn: truthOn ? turnAt : turnOf(list, { idea: topic, acts }), want: scenes, at: shortAt, ...(simple ? { simple } : {}) };
    // (…`every` only with ACTED_EVERY_GENRE on — the repair of round 6c: off, a horror film is held as before, too)
    // (THE OVERFIT AUDIT, 2026-12-06 — section 2's note: `every` now carries horror's OWN checks too — REVEAL_SET, and PLACED, WALK
    //  and NEWS_SAID now horror-only (§3.1) — so ACTED_EVERY_GENRE=off silently stripped them from horror. It is the switch for the
    //  OTHER genres: a horror film keeps `every` whatever it says.)
    const everyOn = everyGenreOn() || horrorHeld;
    const check = (s: typeof list): ReturnType<typeof heldFaults> => heldFaults({ scenes: s, figure: heldAs, early, shows: !actedThreat, threat, region: inParts ? partSizes[0] : undefined, ...(voices ? { voices } : {}), ...(truthOn ? { truth: { idea: topic, turn: turnAt } } : {}), ...(once ? { once } : {}), ...(everyOn ? { every } : {}), ...(horrorHeld ? {} : { plain: true }) });
    const faults = check(list);
    // (a film that is not horror is called what it is in the ask — "a 13-shot comedy short film" — never "horror"; a movie category's
    //  own word (film-genres.ts → GENRE_FILMS), "drama" for the Drama Film, "moral" for the Moral Story — any other: "a short film")
    const genreWord = String(tmpl.name || tmpl.key || "").replace(/\s+(?:film|story)$/i, "").trim().toLowerCase();
    const genre = horrorHeld ? undefined : tmpl.key === "testmovie" ? "drama" : tmpl.key === "moral" || GENRE_FILMS.some((g) => g.key === tmpl.key) ? genreWord : "";
    // (…and the log claims only what was checked: each round 6c check behind its own switch)
    const checked = [once ? "no arrival twice, nothing said twice" : "", voices ? "no unseen voice in a mouth" : "", placeWordsOn() ? "every shot where its words put them" : "", propsHeldOn() ? "every thing as it was left" : "", positionsHeldOn() ? "everybody where they were" : "", exitSeenOn() ? "every exit seen" : "", absentUnnamedOn() ? "nobody absent in the picture" : "", noteReadOn() ? "every found note read" : "", callHeardOn() ? "no call nobody made" : "", countHeldOn() ? `${list.length} shots of ${scenes}` : "", simple?.stillHolds ? "every hold still" : "", simple?.placed ? "every thing in its place's first shot" : "", simple?.cut ? "nobody walked in or out" : "", simple?.newsSaid ? "no news on a screen" : ""].filter(Boolean).join(", ");
    if (!faults.length) console.log(horrorHeld ? `[film] held — ${heldAs ? `${heldAs.slice(0, 50)} is seen${early && list.length >= FIGURE_EARLY_SHOTS ? " early and" : ""} at the end` : "the ending is seen, not said"}${threat.length ? `, which is where the threat lives ("${String(list[list.length - 1]?.where || "").slice(0, 50)}")` : " (nothing says where the threat lives: its place is not checked)"}: nothing asked` : `[film] held — the ${genre || "acted"} film's script holds (${checked || "nothing is checked"}): nothing asked`);
    else if (heldAsks >= 2) console.error(`[film] held — ${faults.map((f) => `${f.rule} ${f.why}`).join(" · ").slice(0, 400)} — NOT asked (two asks already spent): the script stays as written`);
    else {
      heldAsks++;
      // (WHO THE TWO ARE: the people the maker chose, else the film's speakers — the speakers of the first third alone gave
      //  "VALENTINA and the second" where only one of them speaks there. The ask names the first two; every line that comes
      //  back is held to all of them. Review, 2026-12-01 — acted-grammar.ts → figureTwo.)
      const { two, speakers: lineBy } = figureTwo({ chosen: castChosen.filter((c) => c.kind !== "monster").map((c) => c.name), captions: list.map((s) => s.caption), third: seen.third });
      const place = faults.some((f) => f.rule === "R4") ? threatPlaceFor(list, threat) : "";
      const entry = fig ? planEntry || namedFigure({ figure: fig, cast: castSaid, speakers: lineBy })?.entry || "" : "";
      const asked = heldAsk({ idea: topic, figure: heldAs, entry, two, scenes: list, faults, place, none, threat, ...(genre === undefined ? {} : { genre }) });
      // (round 6c — COUNT: the answer may carry "added", the new shots, each after the shot it was told)
      const counted = faults.some((f) => f.rule === "COUNT");
      const shotItem = { type: "object", properties: { shot: { type: "number" }, visual: { type: "string" }, caption: { type: "string" }, beat: { type: "string" }, secs: { type: "number" }, thing: { type: "string" }, reads: { type: "string" }, who: { type: "array", items: { type: "string" } }, feel: { type: "string" }, tone: { type: "string" } }, required: ["shot", "visual", "caption"], additionalProperties: false };
      const addedItem = { type: "object", properties: { after: { type: "number" }, visual: { type: "string" }, caption: { type: "string" }, beat: { type: "string" }, secs: { type: "number" }, thing: { type: "string" }, reads: { type: "string" }, who: { type: "array", items: { type: "string" } }, feel: { type: "string" }, tone: { type: "string" } }, required: ["after", "visual", "caption"], additionalProperties: false };
      console.log(`[film] held — ${faults.map((f) => `${f.rule} ${f.why}`).join(" · ").slice(0, 500)} — shots ${asked.shots.map((i) => i + 1).join(", ")} go back ONCE${place ? ` (the ending to "${place.slice(0, 50)}")` : ""}${counted ? ` (and ${faults.filter((f) => f.rule === "COUNT").flatMap((f) => f.add || []).reduce((t, a) => t + a.k, 0)} shots are ADDED)` : ""}`);
      try {
        const raw = await anthropicText(`${asked.ask}${langWordsLine}`, {
          model: "claude-sonnet-5", maxTokens: 3000,
          jsonSchema: { name: "held_rewrite", schema: { type: "object", properties: { scenes: { type: "array", items: shotItem }, ...(counted ? { added: { type: "array", items: addedItem } } : {}) }, required: ["scenes"], additionalProperties: false } },
        });
        const answer = JSON.parse(raw) as { scenes?: unknown; added?: unknown };
        const took = takeHeld(list, answer.scenes, { faults, speakers: lineBy, place, check, ...(counted ? { added: answer.added } : {}) });
        if (took.fixed.length) { list = took.scenes; console.log(`[film] held — the rewrite was taken: ${took.fixed.join(", ")} now hold${list.length ? ` (the last shot: ${String(list[list.length - 1]?.visual || "").slice(0, 140)})` : ""}`); }
        // (COUNT's shots went in: each part's span and each act's count grow where they went, and the turn is read again)
        if (took.fixed.includes("COUNT") && took.inserted?.length) {
          for (const ins of took.inserted.slice().sort((x, y) => y.after - x.after)) spans = spans.map(([a, b]): [number, number] => (ins.after < a ? [a + ins.k, b + ins.k] : ins.after < b ? [a, b + ins.k] : [a, b]));
          if (acts && acts.length === spans.length) acts = acts.map((x, j) => ({ ...x, scenes: spans[j][1] - spans[j][0] }));
          if (truthOn) turnAt = turnOf(list, { idea: topic, acts });
          console.log(`[film] held — COUNT: ${took.inserted.map((x) => `${x.k} shot${x.k > 1 ? "s" : ""} added after shot ${x.after + 1}`).join(", ")} — the film is ${list.length} shots, as asked`);
        }
        if (took.still.length) console.error(`[film] held — STILL WRONG, ${took.fixed.length ? "that part of " : ""}the script stays as written for ${took.still.join(", ")}: ${(took.why || "the rewrite did not put it right").slice(0, 300)}`);
      } catch (e) {
        console.error(`[film] held — a rewrite could not be made, the script stays as written: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      }
    }
  }
  // WHO SINGS EACH SCENE (a featured verse): the plan the writer was given (featPlan above) — the same
  // rule, dealt again for the scenes that actually came back, so it is the plan even if the writer
  // returned a scene short. The writer's own "singer" marks are not what decides it: when they differed
  // from the plan, the scenes had been WRITTEN to one and were filmed to the other.
  const outRoles = tmpl.lipSyncSinger ? rolesFor(list.length) : [];
  const featIdx = featured.map((n) => castList.indexOf(n));
  const heardOut = heard?.split ? heardFor(list.length) : null;
  const singers: number[] = heardOut?.split ? heardOut.singers : featured.length ? defaultFeaturePlan(outRoles, sceneSec, featIdx) : list.map(() => -1);
  // FTC backstop (captions are burned on screen): strip an endorsement
  // possessive from a third-party trademark the writer may have slipped in.
  // (a told story's writer marks which of the story's places each scene is set at — read here, before the
  //  scenes are tidied, and folded into the scene's own words at the end: story-picture.ts → placeNamed)
  const saidPlaces = list.map((s) => (typeof (s as { place?: unknown }).place === "string" ? String((s as { place?: unknown }).place) : ""));
  list = list.map((s, i) => ({
    visual: s.visual,
    // (AN ACTED SHOT NOBODY SPEAKS IN has no caption at all — acted-staging.ts → wordless. A horror film's
    //  last shot is written without a line; and a writer that marks one as "(silence)" or "—" instead of
    //  leaving it empty must not have that spoken, or drawn as a caption.)
    caption: s.caption && !(acted && wordless(s.caption)) ? dropOrgEndorsementPossessive(s.caption) : undefined,
    // (a lean-page WHERE is "Name: the few things in it" and the place is DRAWN from it: cut at 120 it lost the window the story needs)
    where: typeof s.where === "string" && s.where.trim() ? whereCut(s.where.trim(), asWritten ? PLACE_WORDS_MAX : 120) : undefined,
    // (an ACTED film's writer no longer chooses the camera — acted-staging.ts. Whatever it put here is not
    //  kept, so every beat of a place stays ONE continuous take, as when it was told 'EXACTLY "wide two-shot"';
    //  an angle the maker adds by hand in the storyboard is theirs, and is kept as it always was.)
    shot: !acted && typeof s.shot === "string" && s.shot.trim() ? s.shot.trim().slice(0, 60) : undefined,
    tone: typeof s.tone === "string" && s.tone.trim() ? s.tone.trim().slice(0, 100) : undefined,
    // A music-video scene carries what it was WRITTEN as (performance or cut scene): the role then
    // travels with the scene when the maker reorders or removes scenes, instead of being re-dealt by
    // position — which turned a scene written as a performance into a cut scene.
    ...(tmpl.lipSyncSinger ? { kind: outRoles[i] } : {}),
    ...(featured.length && singers[i] >= 0 ? { singer: castList[singers[i]] } : {}),
    // (a TOLD story's move scene, as the writer marked it — kept only for somebody whose entry has a move, two at most,
    //  once the cast is read below: character-mark.ts → castMoves)
    ...(narrated && typeof s.move === "string" && s.move.trim() ? { move: s.move.replace(/\s+/g, " ").trim().slice(0, 40) } : {}),
    // (THE FILM'S GRAMMAR: an acted shot's beat fields as the writer marked them — held to what is filmed just below)
    ...(acted && grammar.on ? { beat: s.beat, who: s.who, secs: s.secs, thing: s.thing, reads: s.reads, button: s.button } : {}),
    // (…and what the review of the first film added: the shot's feeling, and who is alone in a one-person place — tidyReview)
    ...(acted && grammar.beats ? { feel: s.feel, solo: s.solo } : {}),
    // (…and WHERE ITS PEOPLE ARE — natural-lines.ts → STAGING_FIELD. Asked for, required, written — and dropped right here:
    //  "The Italian Hour", 2026-12-07, came back 12 of 12 shots with no seating although the writer had been made to give it)
    ...(acted && typeof (s as { staging?: unknown }).staging === "string" && String((s as { staging?: unknown }).staging).trim() ? { staging: String((s as { staging?: unknown }).staging).replace(/\s+/g, " ").trim().slice(0, 240) } : {}),
  }));
  // THE WRITER'S BEATS, HELD TO WHAT IS FILMED (acted-grammar.ts → tidyBeats): only a shot nobody speaks in is a beat, an
  // insert has its thing and shows nothing gory, the first shot may only be a hold, the last is never a beat, one move a
  // film, and only the last shot of a horror film or a thriller may carry the button. A format without beats loses them all.
  if (acted && grammar.on) {
    // (ROUND 6c: on the script as the hold left it — a rewrite may have pasted its place's whole line into a picture's words
    //  again: placeLineShort, as before the hold)
    if (grammar.beats && !asWritten) {
      const p = placeLineShort(list);
      if (p.changed.length) { list = p.scenes; console.log(`[film] place — shot${p.changed.length > 1 ? "s" : ""} ${p.changed.map((i) => i + 1).join(", ")} (as rewritten): the whole line of ${p.changed.length > 1 ? "their" : "its"} place was in the picture's words — now its name`); }
      // (ROUND 14: …and a bed said twice again by the rewrite — bedSaidOnce, as before the hold)
      const bed = bedSaidOnce(list);
      if (bed.changed.length) { list = bed.scenes; console.log(`[film] bed — shot${bed.changed.length > 1 ? "s" : ""} ${bed.changed.map((i) => i + 1).join(", ")} (as rewritten): a bed said twice ("the bed in bed nine") — now once`); }
    }
    // (the repair of round 6c: …and set where its words put them, on the script as the hold left it — as horror's truthFixed does)
    if (everyHeld && list.length >= 3) list = placedEvery(list, " (as rewritten)");
    // (ROUND 5: on the script as the hold left it — a rewrite may have written an insert of somebody, or a clock with no reading)
    if (truthOn) list = truthFixed(list, heldFigure);
    const held = tidyBeats(list, { beats: grammar.beats, button: grammar.button, names: [...castChosen.map((c) => c.name), ...(Array.isArray(parsed.cast) ? parsed.cast.map((e) => String(e || "").split(/[,:—–(]/)[0] || "") : [])] });
    // (a lean-page script: whatever the beats' tidy did to a shot's WORDS or its SECONDS is undone — an insert that names
    //  somebody keeps its name, a silent shot the seconds the writer gave it)
    list = asWritten ? held.scenes.map((x, i) => ({ ...x, visual: list[i].visual, ...(list[i].secs !== undefined ? { secs: list[i].secs } : {}) })) : held.scenes;
    // ("solo" is one of the film's own names or it goes; "feel" a few plain words — acted-grammar.ts → tidyReview)
    if (grammar.beats) {
      list = tidyReview(list, [...castChosen.map((c) => c.name), ...(Array.isArray(parsed.cast) ? parsed.cast.map((e) => String(e || "").split(/[,:—–(]/)[0] || "") : [])]);
      // (…and a NAME IS SPOKEN ONCE, held in code — acted-grammar.ts → namesOnce: the writer is told and still wrote
      //  "Jamal! Jamal, get in here", and a spoken name is where the voice engine garbles)
      if (!asWritten) {
        const once = namesOnce(list, [...castChosen.map((c) => c.name), ...(Array.isArray(parsed.cast) ? parsed.cast.map((e) => String(e || "").split(/[,:—–(]/)[0] || "") : [])], nameHold);
        if (once.cut) { list = once.scenes; console.log(`[film] names — ${once.cut} spoken name${once.cut === 1 ? "" : "s"} ${"forms" in nameHold ? "taken out of the lines (a long name or a nickname said as an address; a shorter name's addresses after its first, or as a line's last word)" : "after the first taken out of the lines"}`); }
        // (the sixth film: a long name said again where the sentence needs it is "she"/"her" — acted-grammar.ts → namesHeld)
        if (once.swapped) { list = once.scenes; console.log(`[film] names — ${once.swapped} later use${once.swapped === 1 ? "" : "s"} of a long name said as she/her or he/him`); }
      }
      const alone = list.map((s, i) => (s.solo ? `${i + 1}:${s.solo}` : "")).filter(Boolean);
      if (alone.length) console.log(`[film] solo place — the writer has one of the two alone in shots ${alone.join(" ")}`);
    }
    const marked = list.map((s, i) => (s.beat ? `${i + 1}:${s.beat}` : "")).filter(Boolean);
    if (marked.length || held.notes.length || list[list.length - 1]?.button) console.log(`[film] grammar — beats ${marked.join(" ") || "none"}${list[list.length - 1]?.button ? " · ends on a blackout" : ""}${held.notes.length ? ` · ${held.notes.join("; ").slice(0, 300)}` : ""}`);
  }
  if (list.length < 1) throw new Error("[film] treatment came back empty");
  // A SPOKEN LINE FITS ITS SHOT (dialogue-fit.ts). The writer is told 15-18 words a line and cannot count:
  // a kids' cartoon set to "≈ 20s · 4 shots" came back with lines of 26-30 words, every shot ran its full
  // ten seconds, and the film was 40 seconds (2026-11-23). The lines are counted; the ones over the limit
  // go back ONCE, each asked for at THREE lengths, and the code picks the one that fits (asked simply for
  // "14 to 18 words" again, the live site got 25, 29 and 26). Any trouble at all and the lines stay as they
  // were written. What happened rides back on the treatment ("lineFit").
  // ONLY THE TWO ON SCREEN SPEAK (dialogue-cast.ts). The writer is told so above and still closed a film on
  // a third character's line — and the grandfather was seen saying the fruit seller's thanks (a film made
  // on the live site, 2026-11-23). A line by anyone who is not one of the two in its place goes back ONCE
  // to be rewritten for one of them; any trouble and the lines stay as they were written. What happened
  // rides back on the treatment ("castFit").
  // A LONG FILM'S LINES ARE CHECKED A PART AT A TIME — each of the two asks below is then the size a whole film's
  // was (both hand every line back, and fifty would not fit the answer), and "the two in its place" are one
  // scene's two. A film written in one answer is one part: the two asks exactly as they were. (The checks are
  // not indented under the function, on purpose: they are as they were written, and read the same in a blame.)
  const script = list;
  if (!spans.length) spans = [[0, script.length]];
  /** one part's lines, checked — and what happened to them */
  const checkPart = async ([from, to]: [number, number]): Promise<{ list: typeof script; castNote: FilmTreatment["castFit"]; lineNote: FilmTreatment["lineFit"] }> => {
  let list = script.slice(from, to);
  let castNote: FilmTreatment["castFit"];
  if (tmpl.dialogue && !narrated) {
    const written = list.map((s) => s.caption || "");
    const wheres = list.map((s) => s.where || "");
    // (A LEAN FILM'S THIRD PERSON IS ON SCREEN — played by one of our actors, an element with Kling's own voice: their own
    //  line is theirs to say, never rewritten into a relay. "The Italian Lifeline", 2026-12-07: the client's reveal came out
    //  of Omar's and Mei's mouths. Only a speaker the script's cast does not name goes back.)
    const castKeys = new Set(freeLines && Array.isArray(parsed?.cast) ? parsed!.cast.map((c) => speakerKey(String(c).split(",")[0])).filter(Boolean) : []);
    const unseen = asWritten ? [] : unseenLines(written, wheres).filter((i) => !castKeys.has(speakerKey((/^\s*([^:]{1,40}):/.exec(written[i]) || [])[1])));
    if (unseen.length) {
      try {
        const raw = await anthropicText(unseenAsk(written, wheres), {
          model: "claude-sonnet-5", maxTokens: 1500,
          jsonSchema: { name: "dialogue_cast", schema: { type: "object", properties: { lines: { type: "array", items: { type: "string" } } }, required: ["lines"], additionalProperties: false } },
        });
        const next = takeSeen(written, (JSON.parse(raw) as { lines?: unknown }).lines, wheres);
        const took = unseen.filter((i) => next[i] !== written[i]);
        console.log(`[film] ${unseen.length} line${unseen.length === 1 ? "" : "s"} spoken by somebody who is not on screen — ${took.length} rewritten for one of the two who are`);
        list = list.map((s, i) => (unseen.includes(i) && next[i] && next[i] !== written[i] ? { ...s, caption: next[i] } : s));
        castNote = { unseen: unseen.length, fixed: took.length, ...(took.length < unseen.length ? { note: `${unseen.length - took.length} of ${unseen.length} had no usable rewrite` } : {}) };
      } catch (e) {
        const why = e instanceof Error ? e.message.slice(0, 140) : String(e);
        console.error(`[film] the lines by somebody off screen could not be rewritten, kept as written: ${why}`);
        castNote = { unseen: unseen.length, fixed: 0, note: `a rewrite could not be made: ${why}` };
      }
    }
  }
  let lineNote: FilmTreatment["lineFit"];
  if (tmpl.dialogue && !narrated) {
    const written = list.map((s) => s.caption || "");
    const long = linesTooLong(written);
    if (long.length) {
      try {
        const raw = await anthropicText(fitAsk(written, long), {
          model: "claude-sonnet-5", maxTokens: 1500,
          jsonSchema: { name: "dialogue_fit", schema: { type: "object", properties: { lines: { type: "array", items: { type: "array", items: { type: "string" } } } }, required: ["lines"], additionalProperties: false } },
        });
        const next = takeRewrites(written, long, (JSON.parse(raw) as { lines?: unknown }).lines);
        const took = long.filter((i) => next[i] !== written[i]);
        console.log(`[film] ${long.length} line${long.length === 1 ? "" : "s"} over ${LINE_WORDS_MAX} words (${long.map((i) => saidWords(written[i])).join(", ")}) — ${took.length} rewritten shorter (${took.map((i) => saidWords(next[i])).join(", ") || "none taken"})`);
        list = list.map((s, i) => (next[i] && next[i] !== written[i] ? { ...s, caption: next[i] } : s));
        lineNote = { was: long.map((i) => saidWords(written[i])), now: long.map((i) => saidWords(next[i])), ...(took.length < long.length ? { note: `${long.length - took.length} of ${long.length} had no usable shorter version` } : {}) };
      } catch (e) {
        const why = e instanceof Error ? e.message.slice(0, 140) : String(e);
        console.error(`[film] the long lines could not be rewritten, kept as written: ${why}`);
        lineNote = { was: long.map((i) => saidWords(written[i])), now: long.map((i) => saidWords(written[i])), note: `a rewrite could not be made: ${why}` };
      }
    }
  }
  // …AND A LINE TOO SHORT FOR ITS SHOT, in a NEW GENRE (dialogue-fit.ts → linesTooShort): no take is shorter than five
  // seconds, and a short line leaves the slack the engine pads with silence or looped words. Sent back once at three
  // LONGER lengths; any trouble and the lines stay as written. (Drama, Horror, Moral and Kids are left as tuned.)
  // (not on the lean engine — natural-lines.ts: there a shot runs as long as its line, and "Wait." is a line)
  if (tmpl.dialogue && !narrated && !freeLines && GENRE_FILMS.some((g) => g.key === tmpl.key)) {
    const written = list.map((s) => s.caption || "");
    const short = linesTooShort(written);
    if (short.length) {
      try {
        const raw = await anthropicText(growAsk(written, short, list.map((s) => s.visual || "")), {
          model: "claude-sonnet-5", maxTokens: 1500,
          jsonSchema: { name: "dialogue_grow", schema: { type: "object", properties: { lines: { type: "array", items: { type: "array", items: { type: "string" } } } }, required: ["lines"], additionalProperties: false } },
        });
        const next = takeLonger(written, short, (JSON.parse(raw) as { lines?: unknown }).lines);
        const took = short.filter((i) => next[i] !== written[i]);
        console.log(`[film] ${short.length} line${short.length === 1 ? "" : "s"} under ${LINE_WORDS_SHORT} words (${short.map((i) => saidWords(written[i])).join(", ")}) — ${took.length} rewritten longer (${took.map((i) => saidWords(next[i])).join(", ") || "none taken"})`);
        list = list.map((s, i) => (next[i] && next[i] !== written[i] ? { ...s, caption: next[i] } : s));
        lineNote = { was: [...(lineNote?.was || []), ...short.map((i) => saidWords(written[i]))], now: [...(lineNote?.now || []), ...short.map((i) => saidWords(next[i]))], ...(lineNote?.note ? { note: lineNote.note } : took.length < short.length ? { note: `${short.length - took.length} of ${short.length} short lines had no usable longer version` } : {}) };
      } catch (e) {
        console.error(`[film] the short lines could not be rewritten, kept as written: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      }
    }
  }
  return { list, castNote, lineNote };
  };
  // (the parts of a long film are checked THREE AT A TIME: each check is one answer of its own, and nine of them
  //  one after another kept the maker waiting minutes longer for a script — while each part's two asks stay in
  //  their order. A film written in one answer is one part, checked exactly as before.)
  const done: Array<Awaited<ReturnType<typeof checkPart>>> = new Array(spans.length);
  let nextPart = 0;
  await Promise.all(Array.from({ length: Math.min(3, spans.length) }, async () => {
    while (nextPart < spans.length) { const k = nextPart++; done[k] = await checkPart(spans[k]); await alive(); }
  }));
  list = done.flatMap((d) => d.list);
  // THE FILM RUNS WHAT ITS SLIDER SAID (the sixth film, 2026-12-01: "13 shots ≈ 1:15" ran 83.1 s — acted-grammar.ts → filmSeconds,
  // the ONE sum the page's estimate and the engine's beats are). On the script as it now stands, every shot counted the way it is
  // cut: (1) the beats' seconds are written in as they will be filmed — taken back first when the script runs long (fitBeatSecs);
  // (2) still more than 8% over once they are at their least, the longest lines go back ONCE, each asked for at three shorter
  // lengths, and the code takes the versions that land it (shorterPick, shorterAsk, takeShorter) — then the beats are fitted again.
  // Any trouble: the lines as written. An acted film with the beats; ACTED_LENGTH_FIT=off: nothing here.
  if (acted && grammar.beats && lengthFitOn() && tmpl.dialogue && !narrated && list.length && !asWritten) {
    const asWritten = writtenSeconds(list);
    const beatsFit = fitBeatSecs(list);
    if (beatsFit.changed.length) list = beatsFit.scenes;
    let now = filmSeconds(list);
    console.log(`[film] length — written ${asWritten} s for ${now.target} s; ${beatsFit.changed.length ? `the beats' seconds set as they will be filmed (shots ${beatsFit.changed.map((i) => i + 1).join(", ")}): ` : ""}${now.total} s as it will be cut`);
    if (now.total > now.target * 1.08) {
      const captions = list.map((s) => s.caption || "");
      const pick = shorterPick(captions, now.total - now.target);
      if (pick.length) {
        try {
          const raw = await anthropicText(shorterAsk(captions, pick, { total: now.total, target: now.target }), {
            model: "claude-sonnet-5", maxTokens: 2000,
            jsonSchema: { name: "dialogue_shorter", schema: { type: "object", properties: { lines: { type: "array", items: { type: "array", items: { type: "string" } } } }, required: ["lines"], additionalProperties: false } },
          });
          const took = takeShorter(captions, pick, (JSON.parse(raw) as { lines?: unknown }).lines, { over: now.total - now.target });
          if (took.took.length) {
            list = fitBeatSecs(list.map((s, i) => (took.took.includes(i) ? { ...s, caption: took.captions[i] } : s))).scenes;
            const was = now.total;
            now = filmSeconds(list);
            console.log(`[film] length — ${was} s is over ${now.target} s by more than 8%: lines ${took.took.map((i) => i + 1).join(", ")} went back ONCE and came in shorter (${took.took.map((i) => saidWords(captions[i])).join(", ")} → ${took.took.map((i) => saidWords(took.captions[i])).join(", ")} words): ${now.total} s`);
          } else console.error(`[film] length — ${now.total} s is over ${now.target} s by more than 8%: lines ${pick.map((i) => i + 1).join(", ")} went back ONCE and no usable shorter version came: kept as written`);
        } catch (e) {
          console.error(`[film] length — ${now.total} s is over ${now.target} s by more than 8%: shorter lines could not be asked for, kept as written: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
        }
      }
    }
  }
  // (…and the sixth film's names, held once more on the lines as they now are: a line rewritten since — for the one on screen,
  //  to fit its shot, shorter — may have a long name as an address again. ACTED_NAME_FORMS=off: nothing here.)
  if (acted && grammar.beats && "forms" in nameHold && !asWritten) {
    const again = namesOnce(list, [...castChosen.map((c) => c.name), ...(Array.isArray(parsed.cast) ? parsed.cast.map((e) => String(e || "").split(/[,:—–(]/)[0] || "") : [])], nameHold);
    if (again.cut || again.swapped) { list = again.scenes; console.log(`[film] names — on the lines as rewritten: ${again.cut} more address${again.cut === 1 ? "" : "es"} taken out${again.swapped ? `, ${again.swapped} said as she/her or he/him` : ""}`); }
  }
  // ROUND 5, ON THE LINES AS THEY NOW STAND (acted-grammar.ts → timesHeld, questionsAsked): every hour a line says agrees with the
  // idea's time and the story's order — the bed's NINE is never "nine o'clock", nothing is "three a.m." before the 2:30 clock — and a
  // question said flat ends in "?". In code, the words around them kept; ACTED_SCRIPT_TRUTH=off: nothing.
  if (truthOn) {
    const times = timesHeld(list, { idea: topic, turn: turnAt });
    if (times.changed.length) { list = times.scenes; console.log(`[film] truth — ${times.changed.map((c) => `shot ${c.at + 1}: "${c.was.slice(0, 70)}" → "${c.now.slice(0, 70)}"`).join(" · ").slice(0, 500)}`); }
    // (an English film's lines: the asking words are English ones)
    const asked: number[] = [];
    if (langCode === "en") list = list.map((s, i) => { const q = s.caption ? questionsAsked(s.caption) : s.caption; if (q && q !== s.caption) { asked.push(i); return { ...s, caption: q }; } return s; });
    if (asked.length) console.log(`[film] truth — a question said flat now ends in "?": shot${asked.length > 1 ? "s" : ""} ${asked.map((i) => i + 1).join(", ")}`);
  }
  const castNotes = done.map((d) => d.castNote).filter((n): n is NonNullable<FilmTreatment["castFit"]> => !!n);
  const lineNotes = done.map((d) => d.lineNote).filter((n): n is NonNullable<FilmTreatment["lineFit"]> => !!n);
  // (what happened to the whole script: every part's count, and the last thing that went wrong)
  const castNote: FilmTreatment["castFit"] = castNotes.length
    ? { unseen: castNotes.reduce((n, c) => n + c.unseen, 0), fixed: castNotes.reduce((n, c) => n + c.fixed, 0), ...(castNotes.some((c) => c.note) ? { note: castNotes.filter((c) => c.note).map((c) => c.note).pop() } : {}) }
    : undefined;
  const lineNote: FilmTreatment["lineFit"] = lineNotes.length
    ? { was: lineNotes.flatMap((l) => l.was), now: lineNotes.flatMap((l) => l.now), ...(lineNotes.some((l) => l.note) ? { note: lineNotes.filter((l) => l.note).map((l) => l.note).pop() } : {}) }
    : undefined;
  // A TOLD STORY'S CAST AS IT LEAVES THE WRITER (SPEC-S16, character-mark.ts → normalizeCastEntry): nobody else's character
  // in it, each entry one line, what they always have moved to the END as its tag — its parts capped, fit for the story (no
  // weapon in a children's story, no move in a horror one) — a comma after the name, and 400 characters at most with the
  // tag whole.
  // AN EMPTY CAST IS A FAULT (2026-12-14, live bd93e975: "cast": [] — no outfit for anybody, the porter drawn in his portrait's
  // plaid). A picked character the writer returned no entry for is asked for ONCE more, those lines only (natural-lines.ts →
  // castLinesAsk); what still comes back without them is their own look, so the cast is never empty — and a role's working
  // clothes are then the picture's (story-wardrobe.ts → roleOutfit).
  if (narrated && castChosen.length) {
    const have = (Array.isArray(parsed.cast) ? parsed.cast : []).filter((e): e is string => typeof e === "string" && !!e.trim());
    const missing = castChosen.filter((c) => !have.some((e) => sameCharacter(entryName(e), c.name)));
    if (missing.length) {
      const lookOf = (c: (typeof castChosen)[number]): string => castPlainFor(peelMark(c.desc || "").text) || c.name;
      let got: string[] = [];
      try {
        const raw = await anthropicText(castLinesAsk({ people: missing.map((c) => ({ name: c.name, look: lookOf(c) })), idea: topic, visuals: list.map((s) => s.visual) }), {
          model: "claude-sonnet-5", maxTokens: 700,
          jsonSchema: { name: "story_cast", schema: { type: "object", properties: { cast: { type: "array", items: { type: "string" } } }, required: ["cast"], additionalProperties: false } },
        });
        got = takeCastLines(JSON.parse(raw), missing.map((c) => c.name));
      } catch (e) {
        console.error(`[film] the cast lines could not be asked for again: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      }
      console.log(`[film] the writer returned no cast entry for ${missing.map((c) => c.name).join(", ")} — asked again: ${got.length} of ${missing.length} came back`);
      parsed.cast = [...have, ...missing.map((c) => got.find((e) => sameCharacter(entryName(e), c.name)) || `${c.name}, ${lookOf(c)}`)];
    }
  }
  // A PICKED PERSON WITH A JOB AND NO OUTFIT IS ASKED ONCE MORE (live 2026-12-14, the Mystery: the village postman's entry came
  // back with no "wearing", and he was drawn in his portrait's plaid). Their job from the story's own words (story-wardrobe.ts →
  // roleFor; the idea's lead role when only one person is picked); those entries only, asked once (natural-lines.ts →
  // castLinesAsk with jobs). An answer with no outfit leaves them to the job table, then the portrait. On the treatment:
  // "outfitAsked" — whose outfit came from this ask — so the wardrobe trace can say so.
  const outfitAsked: string[] = [];
  if (narrated && castChosen.length && Array.isArray(parsed.cast)) {
    const entries = (parsed.cast as unknown[]).filter((e): e is string => typeof e === "string");
    const texts = [topic, ...entries, ...list.map((s) => s.visual), ...list.map((s) => s.caption || "")];
    const persons = castChosen.filter((c) => (c.kind || "person") === "person");
    // (the idea's lead role goes to the lead when the words tie no job to anybody — story-wardrobe.ts → leadRole)
    const lead = persons.some((c) => roleFor(c.name, texts)) ? null : leadRole(topic, persons.map((c) => c.name), list.map((s) => s.visual));
    const bare = persons
      .map((c) => ({ c, entry: entries.find((e) => sameCharacter(entryName(e), c.name)) || "" }))
      .filter(({ entry }) => !!entry && !entryWorn(castEntry(entry).look))
      .map(({ c, entry }) => ({ c, entry, job: roleFor(c.name, texts)?.role || (lead && sameCharacter(lead.name, c.name) ? lead.role : "") || (persons.length === 1 ? roleOutfit(topic)?.role || "" : "") }))
      .filter(({ job }) => !!job);
    if (bare.length) {
      try {
        const raw = await anthropicText(castLinesAsk({ people: bare.map(({ c, entry }) => ({ name: c.name, look: castEntry(entry).look || c.name })), idea: topic, visuals: list.map((s) => s.visual), jobs: bare.map((b) => b.job) }), {
          model: "claude-sonnet-5", maxTokens: 600,
          jsonSchema: { name: "story_cast", schema: { type: "object", properties: { cast: { type: "array", items: { type: "string" } } }, required: ["cast"], additionalProperties: false } },
        });
        const got = takeCastLines(JSON.parse(raw), bare.map((b) => b.c.name)).filter((e) => !!entryWorn(castEntry(e).look));
        parsed.cast = (parsed.cast as unknown[]).filter((e): e is string => typeof e === "string").map((e) => { const now = got.find((g) => sameCharacter(entryName(g), entryName(e))); if (now) outfitAsked.push(entryName(e)); return now || e; });
        console.log(`[film] no outfit for ${bare.map((b) => `${b.c.name} (${b.job})`).join(", ")} — asked again: ${outfitAsked.length} of ${bare.length} came back dressed`);
      } catch (e) {
        console.error(`[film] the outfits could not be asked for again — the job table dresses them: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      }
    }
  }
  const castIp = narrated && Array.isArray(parsed.cast) ? parsed.cast.map((e) => (typeof e === "string" ? franchiseIn(e, keepNames) : null)).find(Boolean) || null : null;
  // (…and outside a drawn story nobody leaves the writer with a thing or a move it invented — whatever it wrote: the chosen
  //  characters' own are set back below, from their cards — `inventMarks`, above)
  const cast = Array.isArray(parsed.cast) ? parsed.cast.filter((c) => typeof c === "string" && c.trim()).slice(0, 5).map((e) => (narrated ? normalizeCastEntry(inventMarks ? e : setMarkIn(e, null), markFmt, 400, keepNames) : e)) : undefined;
  // (an acted film's chosen people as they were chosen — natural-lines.ts → castHeld; the writer's own extras after them)
  if (cast && acted && !narrated && castChosen.length) cast.splice(0, cast.length, ...castHeld(cast, castChosen, castPlainFor).cast.slice(0, 5));
  // (what each one always has, as written — the ages' second ask below returns whole entries, and one that comes back
  //  without its tag gets it back: character-mark.ts)
  const marksWritten = narrated && cast ? cast.map((e) => castEntry(e)).filter((c) => !!c.name && !!c.mark) : [];
  // AN ACTED FILM'S CHOSEN THREAT IS NEVER ONE OF ITS CAST, whatever the writer returned (premise-rules.ts →
  // chosenThreat): the film puts its cast in every shot, so a werewolf left in "cast" stands beside the boy
  // from the first shot. Taken out here; it is seen where the shots' own words put it.
  if (actedThreat && cast) {
    const named = (e: string) => (e.split(/[,—:–(]/)[0] || "").trim().toLowerCase();
    const kept = cast.filter((e) => !threatNames.some((n) => named(e) === n.trim().toLowerCase()));
    if (kept.length !== cast.length) {
      console.log(`[film] the chosen threat (${threatNames.join(", ")}) was in the cast — taken out: the film's two are ${kept.map((e) => named(e)).join(" and ") || "nobody"}`);
      cast.splice(0, cast.length, ...kept);
    }
  }
  // …AND IT IS SEEN AT THE END: the fourth live preview's last shot was the two running into the parents' room —
  // the werewolf the maker chose was never in the film at all. A last shot whose words do not name it has it
  // added the way THE LAST SHOT shows a thing (acted-staging.ts → SEEN_AT_THE_END): in the dark behind them, only
  // its face in the light. The reveal then draws it from its own picture (film-dialogue → the chosen creature).
  if (actedThreat && list.length && !asWritten) {
    const lastAt = list.length - 1;
    const said = String(list[lastAt].visual || "");
    if (!threatNames.some((n) => said.toLowerCase().includes(n.trim().toLowerCase()))) {
      list[lastAt] = { ...list[lastAt], visual: `${said.replace(/[\s.;,]+$/, "")}; in the dark behind them, ${threatNames[0]} is there — a tall shape, only its face in the light` };
      console.log(`[film] the chosen threat (${threatNames[0]}) was not in the last shot — it is found there now`);
    }
  }
  // THE TITLE, MADE SURE OF (acted-staging.ts → ownTitle). The schema's "required" is not enforced on a forced
  // tool call: a Horror Film made on the live site, 2026-11-24, came back with no title of its own and was
  // called after its idea ("Two sisters clearing out their late mother's house at…") — the one made from the
  // same idea before it was "The Knock She Kept". A missing title, or the idea handed back as one, is asked for
  // once more on its own (a story format only — a song names itself its own way); still none, and the idea
  // stands in as before.
  parsed.title = ownTitle(parsed.title, topic) || undefined;
  if (!parsed.title && storyFormat && list.length) {
    try {
      const raw = await anthropicText(titleAsk({ idea: topic, scenes: list, language: langName }), {
        model: "claude-sonnet-5", maxTokens: 120,
        jsonSchema: { name: "film_title", schema: { type: "object", properties: { title: { type: "string" } }, required: ["title"], additionalProperties: false } },
      });
      parsed.title = ownTitle((JSON.parse(raw) as { title?: unknown }).title, topic) || undefined;
      console.log(`[film] the writer gave the story no title of its own — asked again: ${parsed.title ? `"${parsed.title}"` : "still none, the idea stands in"}`);
    } catch (e) {
      console.error(`[film] the title could not be asked for — the idea stands in: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    }
  }
  let outTitle = (parsed.title || topic || tmpl.name).slice(0, 80);
  // NAME ENFORCEMENT (robust). The writer keeps inventing stage names (Kai Monroe, Wyatt, Vex, Dalla…)
  // despite being told the EXACT names. So read the name it ACTUALLY used for each cast slot (the leading
  // token of that cast description) and HARD-SUBSTITUTE it with the provided name across the whole
  // treatment — the only thing that reliably kills "AI slop" names + lets the per-scene cast match.
  // (a chosen creature that is an acted film's THREAT has no cast entry — premise-rules.ts → chosenThreat — so it
  //  is not one of the names the cast is held to: matched by place, the boy in the first entry was renamed after it)
  const castPicked = castChosen;
  if (cast && cast.length && (artistName || castNames.length || castPicked.length)) {
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const subs: Array<{ from: string; to: string }> = [];
    cast.forEach((desc, i) => {
      const want = castPicked.length ? castPicked[i]?.name : i === 0 ? artistName : castNames[i - 1];
      if (!want) return;
      const used = (desc.split(/[,—:–(-]/)[0] || "").trim();
      // Only treat the leading token as a name to swap if it LOOKS like one (1-3 capitalised words) and differs.
      if (used && used !== want && used.length <= 40 && /^\p{Lu}[\p{L}.'-]*(?:\s+\p{Lu}[\p{L}.'-]*){0,2}$/u.test(used)) subs.push({ from: used, to: want });
    });
    if (subs.length) {
      const apply = (txt?: string): string => { let o = txt || ""; for (const s of subs) o = o.replace(new RegExp(`\\b${esc(s.from)}\\b`, "g"), s.to); return o; };
      list = list.map((s) => ({ ...s, visual: apply(s.visual), caption: s.caption ? apply(s.caption) : undefined }));
      for (let i = 0; i < cast.length; i++) cast[i] = apply(cast[i]);
      outTitle = apply(outTitle);
    }
  }
  // PEOPLE WHO ARE RELATED ARE THE RIGHT AGES FOR IT (acted-staging.ts → castAgeProblem) — told above, and
  // CHECKED here, on the cast as it now stands: a cast of two whom the idea, the lines or the cast make related
  // (sisters, a mother and her daughter…) and whose stated ages break it is asked for once more; when that does
  // not put it right, only one of them's AGE WORDS are said again where the relation puts them (repairAges).
  // Never filmed as written: the pictures are drawn from these words (the owner: "they are "sisters" but one of
  // them is 130 and the other looks 30" — the cast had read "in her fifties" and "in her thirties").
  // Only a cast the WRITER invented: people the maker picked are drawn from their own photos (film-dialogue
  // keeps the written look of anybody with a cast photo out of every prompt), and their ages are the maker's.
  let ageNote: FilmTreatment["ageFit"];
  // (…and with the idea's own figure cast third — round 5's planFigureCast adds THE GUEST with no extra ask — the check holds the TWO:
  //  two sisters written "in her fifties" and "in her twenties" were drawn as written once the cast had three. Round 5's repair;
  //  a horror film with the switch on only — off, a cast of three is not checked, as before)
  if (storyFormat && !castPicked.length && cast && (cast.length === 2 || (truthOn && cast.length > 2))) {
    const two = cast.slice(0, 2);
    const spoken = list.map((s) => s.caption || "");
    const problem = castAgeProblem({ idea: topic, cast: two, lines: spoken });
    if (problem) {
      let fixed: string[] | null = null;
      try {
        const raw = await anthropicText(ageAsk(two, problem), {
          model: "claude-sonnet-5", maxTokens: 600,
          jsonSchema: { name: "cast_ages", schema: { type: "object", properties: { cast: { type: "array", items: { type: "string" } } }, required: ["cast"], additionalProperties: false } },
        });
        fixed = takeAgeFix(two, (JSON.parse(raw) as { cast?: unknown }).cast, { idea: topic, lines: spoken });
      } catch (e) {
        console.error(`[film] the cast's ages could not be asked for again — put right here: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      }
      const how: "rewritten" | "repaired" = fixed ? "rewritten" : "repaired";
      const now = fixed || repairAges(two, problem);
      for (let i = 0; i < two.length; i++) cast[i] = now[i];
      ageNote = { relation: problem.relation, was: problem.ages.map((a) => a.said), now: now.map((e) => ageOf(e)?.said || ""), how };
      console.log(`[film] the cast are ${AGE_RULES[problem.relation].says} but were written "${problem.ages[0].said}" and "${problem.ages[1].said}" — ${how}: "${ageNote.now.join('" and "')}"`);
    }
  }
  // ONE CAR, the same in every scene it is in (mv-sense.ts sameCar): each picture is drawn from its own
  // scene's words, and "the Mustang convertible" two scenes after "a black 1969 Mustang convertible" was
  // drawn red.
  if (tmpl.lipSyncSinger) {
    const carried = sameCar(list.map((s) => s.visual));
    list = list.map((s, i) => ({ ...s, visual: carried[i] || s.visual }));
    // …and ONE TIME OF DAY, said in every scene (mv-sense.ts sameTime): a scene whose words left it out
    // was drawn at sunset in a night video
    const timed = sameTime(list.map((s) => s.visual));
    list = list.map((s, i) => ({ ...s, visual: timed[i] || s.visual }));
    // …and NOBODY BUT THE CAST HAS A NAME (mv-sense.ts unnamedExtras): "Dasha and Kian dancing" in a solo video is "two friends dancing"
    const plain = unnamedExtras(list.map((s) => s.visual), [artistName, ...castNames, ...castPicked.map((c) => c?.name)]);
    list = list.map((s, i) => ({ ...s, visual: plain[i] || s.visual }));
  }
  // THE STAR TELLS IT: the words are "I", the pictures are still drawn from a NAME (character-series.ts)
  if (teller) list = list.map((s) => ({ ...s, visual: tellerVisual(s.visual, teller) }));
  // THE SHOT PLAN: each scene keeps how it is seen — the picture and its motion are made to it
  // (…or the way its own words say it is seen, when the writer wrote it as another line of the plan: the sofa
  //  scene "Wide shot of the living room…" was tagged "over the shoulder" and drawn with a dark figure looming
  //  in front — story-shots.ts → shotInWords)
  if (camPlan.length) list = list.map((s, i) => { const cam = shotInWords(s.visual) ?? camPlan[i]; return cam ? { ...s, cam } : s; });
  // an episode is called "<Series> — Episode <N>" (the writer's short episode name may follow a colon)
  // (the WRITER'S OWN title only: with none, an episode is just "<Series> — Episode <N>". It used to borrow
  //  the idea box or the format's name — an episode made from an empty idea box was "… Episode 2: Short Film")
  if (series) outTitle = episodeTitle(series.title, series.episode, parsed.title ? outTitle : "");
  // A TOLD STORY'S PLACES (story-picture.ts): two at most, each "name: look", as the writer gave them
  const listed = narrated && Array.isArray(parsed.places)
    ? parsed.places.filter((p): p is string => typeof p === "string").map((p) => p.replace(/\s+/g, " ").trim().slice(0, 400)).filter((p) => p.length > 12).slice(0, 2)
    : [];
  // …and THE SERIES' OWN PLACES are kept whether or not this episode's writer listed them: a place of the
  // series that these scenes name is listed under its own name and words, so it is drawn from its own sheet
  // (story-picture.ts → inheritPlaces: an episode 2 named "the clock tower" five times and listed nothing)
  let places = narrated ? inheritPlaces(listed, series?.places || [], list.map((s) => s.visual)) : [];
  let placeMarks = saidPlaces;
  // THE WRITER LISTED NO PLACE: it is asked again, about nothing else (story-picture.ts → placesAsk). One
  // short question, only then; a story it cannot be answered for is drawn from its words, as before.
  if (narrated && !places.length && list.length >= 3 && process.env.STORY_PLACES !== "off") {
    try {
      const raw = await anthropicText(placesAsk(list.map((s) => s.visual)), {
        model: "claude-sonnet-5", maxTokens: 600,
        jsonSchema: { name: "story_places", schema: { type: "object", properties: { places: { type: "array", items: { type: "string" } }, scenes: { type: "array", items: { type: "string" } } }, required: ["places", "scenes"], additionalProperties: false } },
      });
      const asked = takePlaces(JSON.parse(raw), list.length);
      console.log(`[film] the writer listed no place — asked again: ${asked.places.length ? asked.places.map((p) => p.split(":")[0]).join(", ") : "none shared by two pictures"}`);
      if (asked.places.length) { places = asked.places; placeMarks = asked.marks; }
    } catch (e) {
      console.error(`[film] the places could not be asked for, the story is drawn from its words: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    }
  }
  // …and a scene set at one of them says so in its own words ("At the ferry: …") when they did not already
  // (…and a scene given no place is where the scenes beside it are — story-picture.ts → fillPlaceMarks)
  // (…and nobody in a told VISUAL looks at the camera — story-picture.ts → noCameraLook, 2026-12-14)
  if (narrated) list = list.map((s) => ({ ...s, visual: noCameraLook(s.visual) }));
  // (…and no second view inside one picture — "CLOSE ON INSET:", "INSERT:", "CUT TO" — its words kept as part of the one picture:
  //  story-picture.ts → noInset, live 2026-12-14)
  if (narrated) list = list.map((s) => ({ ...s, visual: noInset(s.visual) }));
  // (…and no real organisation's name in a told VISUAL — story-wardrobe.ts → noRealOrgs, live 2026-12-14)
  if (narrated) list = list.map((s) => ({ ...s, visual: genericWorn(noRealOrgs(s.visual)) }));
  // (…and no exact time or number for a picture to draw: story-picture.ts → noReadout — unless the idea itself says it)
  if (narrated) list = list.map((s) => ({ ...s, visual: noReadout(s.visual) === s.visual || [...(s.visual || "").matchAll(/\d{1,2}[:.]\d{2}|\d{2,}/g)].some((m) => typedIdea.includes(m[0])) ? s.visual : noReadout(s.visual) }));
  //  (…and when the maker PICKED the place, a scene still without one is at the story's main place — story-picture.ts → mainMarkOf)
  // THE STORY'S ONE KEY OBJECT (natural-lines.ts → keyObjectOf), no real organisation in it
  const keyObj = narrated ? keyObjectOf(noRealOrgs((parsed as { keyObject?: unknown }).keyObject as string)) : null;
  const keyObject = keyObj ? `${keyObj.name} — ${keyObj.look}` : "";
  if (narrated) console.log(`[film] the story's key object: ${keyObject || "(none given)"}`);
  if (places.length) { const marks = fillPlaceMarks(placeMarks, pickedPlaceIn(typedIdea) ? mainMarkOf(placeMarks, places) : ""); list = list.map((s, i) => ({ ...s, visual: placeNamed(s.visual, marks[i], places) })); }
  // PROPS & MOVES, AS THE STORY LEAVES ITS WRITER (SPEC-S16, character-mark.ts) — a told story only:
  //  · a face the MAKER chose has exactly what its card gave it, and nothing the writer added: its reference is its own
  //    photo, which shows nothing new, and a thing said only in words is drawn differently in every picture (the places
  //    proved it — story-picture.ts);
  //  · a scene's "move" is kept only for somebody whose entry has a move, and on two scenes at most (castMoves);
  //  · nobody else's character in anything said or drawn — every VISUAL and caption, the title and the places, as the cast
  //    above — with one line in the log when anything was taken out.
  if (narrated) {
    // (an entry the ages' second ask returned is made whole again — one line, its tag at the end — and has back the tag it
    //  was written with when it came back without one)
    if (cast) {
      for (let i = 0; i < cast.length; i++) {
        cast[i] = normalizeCastEntry(inventMarks ? cast[i] : setMarkIn(cast[i], null), markFmt, 400, keepNames);
        const was = castEntry(cast[i]).mark ? null : marksWritten.find((c) => sameCharacter(c.name, castEntry(cast[i]).name));
        if (was) cast[i] = setMarkIn(cast[i], was.mark);
      }
    }
    // (A PICKED PERSON IS DESCRIBED BY THEIR OWN LOOK — never the writer's invention; the writer gives only the outfit:
    //  story-wardrobe.ts → toldCastEntry. A creature's entry is its card's words already, and its clothes are part of it.)
    if (cast && castChosen.length) {
      for (let i = 0; i < cast.length; i++) {
        const own = castChosen.find((c) => sameCharacter(c.name, castEntry(cast[i]).name));
        if (own && own.desc && own.kind !== "monster" && (own.kind || keepGuess(peelMark(own.desc).text).kind) === "person") cast[i] = toldCastEntry(own.name, peelMark(own.desc).text, peelMark(cast[i]).text);
      }
    }
    if (cast && castChosen.length) {
      for (let i = 0; i < cast.length; i++) {
        const own = castChosen.find((c) => sameCharacter(c.name, castEntry(cast[i]).name));
        if (own) cast[i] = setMarkIn(cast[i], markForFormat(peelMark(own.desc).mark, markFmt));
      }
    }
    const movers = (cast || []).map((e) => castEntry(e)).filter((c) => !!c.name && !!c.mark?.move).map((c) => c.name);
    const moves = castMoves(list, movers);
    list = list.map((s, i) => { const t: FilmScene = { ...s }; if (moves[i]) t.move = moves[i]; else delete t.move; return t; });
    const ip = castIp || [outTitle, ...places, ...list.flatMap((s) => [s.visual, s.caption || ""])].map((t) => franchiseIn(t, keepNames)).find(Boolean) || null;
    if (ip) {
      console.log(`[film] an existing character's name was taken out: "${ip.word}" → "${ip.as}"`);
      list = list.map((s) => ({ ...s, visual: scrubFranchise(s.visual, keepNames), ...(s.caption ? { caption: scrubFranchise(s.caption, keepNames) } : {}) }));
      outTitle = scrubFranchise(outTitle, keepNames);
      places = places.map((p) => scrubFranchise(p, keepNames));
    }
  }
  // A TOLD STORY IS AS LONG AS ITS WORDS (told-length.ts, 2026-12-12: 57 seconds chosen, 43.9 made — 19 words a scene where
  // the Length's 9.5 s a scene is 26). Counted here: a story more than a tenth off has its short (or long) captions sent
  // back ONCE; a rewrite is taken only when it is nearer. Any trouble and they stay as written. TOLD_LENGTH_FIT=off: not asked.
  if (narrated && storyFormat && process.env.TOLD_LENGTH_FIT !== "off") {
    const written = list.map((s) => s.caption || "");
    const off = toldOff(written, opts.toldSecs);
    if (off.at.length) {
      try {
        const raw = await anthropicText(toldFitAsk(written, off.at, { short: off.short, keepEnd: signoff, secs: opts.toldSecs }), {
          model: "claude-sonnet-5", maxTokens: Math.min(6000, 600 + 90 * written.length),
          jsonSchema: { name: "told_fit", schema: { type: "object", properties: { lines: { type: "array", items: { type: "string" } } }, required: ["lines"], additionalProperties: false } },
        });
        const next = takeToldFit(written, off.at, (JSON.parse(raw) as { lines?: unknown }).lines, { keepEnd: signoff, secs: opts.toldSecs });
        const took = off.at.filter((i) => next[i] !== written[i]);
        list = list.map((s, i) => (next[i] && next[i] !== written[i] ? { ...s, caption: next[i] } : s));
        console.log(`[film] told length — ${off.words} words for ${written.length} scenes (wanted about ${off.want}): ${off.at.length} caption${off.at.length === 1 ? "" : "s"} too ${off.short ? "short" : "long"}, ${took.length} rewritten — now ${toldOff(next).words} words`);
      } catch (e) {
        console.error(`[film] told length — ${off.words} words for ${written.length} scenes (wanted about ${off.want}); the captions could not be rewritten, kept as written: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      }
    } else if (off.words && Math.abs(off.words - off.want) > off.want * 0.1) console.log(`[film] told length — ${off.words} words for ${written.length} scenes (wanted about ${off.want}); no caption is outside its range`);
    // (…and a caption STILL well over its length after that is cut to it — told-length.ts → cutToWords; the film's length
    //  is its words read aloud, and a member who picked 10 seconds got 22)
    const most = Math.round(toldBand(list.length, opts.toldSecs).high * 1.1);
    list = list.map((s, i) => {
      const c = s.caption || "";
      if (toldWords(c) <= most) return s;
      const cut = cutToWords(c, most);
      console.log(`[film] told length — scene ${i + 1}: ${toldWords(c)} words cut to ${toldWords(cut)} (at most ${most})`);
      return { ...s, caption: cut };
    });
  }
  // EACH VISUAL SHOWS ITS CAPTION (told-truth.ts → toldMatchAsk, 2026-12-14 "Bed Fourteen"): once the captions are settled,
  // every VISUAL goes back beside its caption ONCE, and one that would not show it is rewritten. Any trouble: kept as written.
  // (…and, in the same call, a CAPTION that still says an actor's name is rewritten without it — takeToldCaptions)
  const nameSaid = toldUnsaid.length > 0 && list.some((s) => namesSaid(s.caption, toldUnsaid).length > 0);
  if (narrated && storyFormat && (toldMatchOn(process.env) || nameSaid) && list.length) {
    try {
      const raw = await anthropicText(toldMatchAsk(list, nameSaid ? toldUnsaid : []), {
        model: "claude-sonnet-5", maxTokens: Math.min(8000, 600 + 260 * list.length),
        jsonSchema: { name: "told_match", schema: { type: "object", properties: { scenes: { type: "array", items: { type: "object", properties: { fits: { type: "boolean" }, visual: { type: "string" }, ...(nameSaid ? { caption: { type: "string" } } : {}) }, required: nameSaid ? ["fits", "visual", "caption"] : ["fits", "visual"], additionalProperties: false } } }, required: ["scenes"], additionalProperties: false } },
      });
      const answer = (JSON.parse(raw) as { scenes?: unknown }).scenes;
      const next = toldMatchOn(process.env) ? takeToldMatch(list, answer, picked.map((c) => c.name).filter(Boolean)) : list.map((s) => s.visual);
      if (nameSaid) {
        const said = takeToldCaptions(list, answer, toldUnsaid, nameCalled, unnameThreat);
        const fixed = said.map((c, i) => (c !== (list[i].caption || "") ? i + 1 : 0)).filter(Boolean);
        list = list.map((s, i) => (said[i] !== (s.caption || "") ? { ...s, caption: said[i] } : s));
        console.log(`[film] the actors' names were taken out of the narration (scene${fixed.length > 1 ? "s" : ""} ${fixed.join(", ")})`);
      }
      const changed = next.map((v, i) => (v !== list[i].visual ? i + 1 : 0)).filter(Boolean);
      list = list.map((s, i) => (next[i] !== s.visual ? { ...s, visual: next[i] } : s));
      console.log(`[film] told pictures — ${changed.length ? `scene${changed.length > 1 ? "s" : ""} ${changed.join(", ")} rewritten to show ${changed.length > 1 ? "their captions" : "its caption"}` : "every VISUAL shows its caption"}`);
    } catch (e) {
      // (the names still come out: in code)
      if (nameSaid) list = list.map((s) => (s.caption ? { ...s, caption: toldUnsaid.reduce((c, n) => unnameThreat(c, n, nameCalled(n)), s.caption) } : s));
      console.error(`[film] told pictures — the VISUALs could not be checked against their captions, kept as written: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    }
  }
  // …AND THE CHOSEN CREATURE'S NAME IS IN NO CAPTION (premise-rules.ts → unnameThreat): told so, a writer still said it —
  // so it is taken out in code, by what the creature's own description says it is. The VISUALs are left alone.
  if (toldUnnamed.length) {
    const before = list.map((s) => s.caption || "");
    for (const n of toldUnnamed) { const as = threatCalled(picked.find((c) => c.name === n)?.desc); list = list.map((s) => (s.caption ? { ...s, caption: unnameThreat(s.caption, n, as) } : s)); }
    const changed = list.map((s, i) => ((s.caption || "") !== before[i] ? i + 1 : 0)).filter(Boolean);
    if (changed.length) console.log(`[film] the chosen creature's name was taken out of the narration (scene${changed.length > 1 ? "s" : ""} ${changed.join(", ")}): ${toldUnnamed.join(", ")}`);
  }
  // …AND STILL TOO LONG IS CUT, last (told-length.ts → trimToldLong): the seconds a member is quoted and charged are the
  // Length's, so after every caption pass a story more than a tenth long loses whole sentences in code. TOLD_LENGTH_FIT=off: not cut.
  if (narrated && storyFormat && process.env.TOLD_LENGTH_FIT !== "off") {
    const said = list.map((s) => s.caption || "");
    const cut = trimToldLong(said, opts.toldSecs);
    const trimmed = cut.map((c, i) => (c !== said[i].replace(/\s+/g, " ").trim() ? i + 1 : 0)).filter(Boolean);
    if (trimmed.length) { list = list.map((s, i) => (cut[i] && cut[i] !== said[i].replace(/\s+/g, " ").trim() ? { ...s, caption: cut[i] } : s)); console.log(`[film] told length — still ${toldOff(said).words} words (wanted about ${toldOff(said).want}): scene${trimmed.length > 1 ? "s" : ""} ${trimmed.join(", ")} cut to ${toldOff(cut).words}`); }
  }
  // (what it was dealt, so the maker's next story is dealt something else)
  const dealt = fresh ? { hook: fresh.hook, ...Object.fromEntries(freshKeys(series ? null : fresh).map((k) => k.split(":"))) } : null;
  // (an acted film written here says so: its scenes' VISUALs are things that HAPPEN, and each clip is told its own)
  // (…and the starter it was written from, when the maker gave no idea of their own — film-genres.ts → nudgeFor)
  // (…and a long film says how it was planned: `acts` — film-length.ts)
  // WHOSE FIGURE IT IS (acted-grammar.ts → OWN_FIGURE / FIGURE_PLAN): a horror film nobody picked a monster for says which
  // "cast" line is the story's own figure — or "none". A film written in one answer says it itself ("figure"); a long
  // film's plan was told to put it third in "cast", or to have nobody there.
  const saidFigure = typeof parsed.figure === "string" ? parsed.figure.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  // (never one of the PEOPLE the maker chose: with three or four of them picked, the plan's third "cast" entry is a person
  //  — taken as the figure, that actor was the film's thing, drawn in the dark at its end. Review, 2026-12-01.)
  const headOf = (e: unknown): string => (String(e || "").split(/[,:—–(]/)[0] || "").trim();
  // (two people or fewer chosen: the entry after the two; more: the first entry that is none of them — and never an animal: the
  //  dog that will not go near the basement door is a witness, not the thing drawn in the dark at the end. The one rule the
  //  scenes of a long film and its held ending read the figure by — acted-grammar.ts → figureEntryOf, 2026-12-01.)
  // (…an animal only when the idea fears it and the last shot SHOWS it: figureEntryOf's `ending` — the repair pass, 2026-12-01)
  const thirdName = headOf(figureEntryOf(cast || [], castChosen.map((c) => c.name), { ending: list[list.length - 1]?.visual, idea: topic }));
  // (THE ENDING IS NOT LOST — item G of the fifth film's review, 2026-12-01: a film written in PARTS whose plan named no third
  //  entry was given "none" — and the engine filmed an unseen ending under a last VISUAL of "A tall figure in a stained,
  //  torn housecoat stands facing the corner". It is "none" only when no VISUAL — the last first — shows anybody besides
  //  the people; else nothing is said, and the engine reads the figure off the script as it does for a film written in one
  //  answer that names none — acted-grammar.ts → figureInScript, partsFigure.)
  const shownInParts = acted && grammar.restraint && !actedThreat && inParts && !saidFigure && !thirdName
    ? figureInScript({ visuals: list.map((s) => s.visual), people: [...castChosen.map((c) => c.name), ...(cast || []).slice(0, 2).map(headOf)], cast: cast || [] })
    : null;
  const figureSaid = !(acted && grammar.restraint && !actedThreat) ? "" : saidFigure ? (noFigure(saidFigure) ? "none" : saidFigure) : inParts ? partsFigure(thirdName, shownInParts) : "";
  if (shownInParts) console.log(`[film] whose figure — the plan named no third entry, but shot ${shownInParts.at + 1}'s VISUAL shows "${shownInParts.who.slice(0, 60)}": NOT "none" — the engine reads the figure off the script, as for a film written in one answer`);
  if (figureSaid) console.log(`[film] whose figure — ${figureSaid === "none" ? "NONE: the idea has nobody to fear, the film ends on what is found" : `the story's own: ${figureSaid}`}`);
  // THE HEAD WRITER'S PASS (head-writer.ts — the owner: "makes no actual sense", "It's not even funny"): one more read of the
  // whole script against the idea, and the lines that fail it rewritten. A lean (English) film only; any trouble: as written.
  // (ONE WORDING A PLACE BEFORE THE HEAD WRITER READS IT — the review, 12-19: given one place in two wordings, the head writer
  //  made them the same by copying one, and the things only the other had — the big front window the creature stands outside —
  //  were gone before the merge at the end could join them. A lean script only.)
  // (…and the places found here ARE the places filmed: the later merges keep each of them as it is, and only a WHERE a later
  //  pass changed joins one — the review, 12-19, places-5: merged twice, the bedroom became the living room)
  let placesSettled: Set<string> | undefined;
  if (asWritten) { const { oneRoomOneName } = await import("./film-length"); const r = oneRoomOneName(list as Array<{ where?: string }>, process.env, { byName: true }); if (r.merged.length) { list = r.scenes as typeof list; console.log(`[film] one room, one name (before the head writer) — ${r.merged.join("; ")}`); } placesSettled = new Set((list as Array<{ where?: string }>).map((s) => String(s.where || "").trim()).filter(Boolean)); }
  let headNote: { problems: string[]; changed: number } | undefined;
  if (freeLines && list.length) {
    // ONE WRITER (the owner, 12-23: "WHY THE FUCK IS THERE TWO WRITERS … THATS FUCKED US TIME AND TIMEM AGAIN"): a script written on the page is filmed as its
    // writer left it — no head writer, no cold read, no beat check. It reads itself back before it answers (lean-brief.ts). ONE_WRITER=off: as before.
    const oneWriter = asWritten && (process.env.ONE_WRITER || "").trim().toLowerCase() !== "off";
    if (oneWriter) console.log("[film] one writer: the script is filmed as written");
    else try {
      const { headWriterAsk, takeHeadWriter, HEAD_WRITER_SCHEMA } = await import("./head-writer");
      // (THE CHOSEN CREATURE IS CAST TOO — 12-17: the head writer was handed only the writer's own list, which leaves an acted film's
      //  threat out; it called Grey "a third figure who is not in THE CAST", and its fix turned him into "the child-shaped thing")
      const headCast = [...(cast || []).map(String), ...picked.filter((p) => !(cast || []).some((c) => nameTok(String(c)) === nameTok(p.name))).map((p) => `${p.name} — ${p.desc}`)];
      const raw = await anthropicText(headWriterAsk({ idea: topic || "", genre: tmpl.name || tmpl.key, cast: headCast, scenes: list, seconds: Number(opts.targetSeconds) || undefined, rules: acted ? (leanPage ? pageRules() : ACTED_STORY_CORE) : undefined, lean: asWritten, creature: tmpl.key === "horror" }), {
        model: "claude-opus-5", maxTokens: 4000, think: "medium",
        jsonSchema: { name: "head_writer", schema: HEAD_WRITER_SCHEMA as unknown as Record<string, unknown> },
      });
      const took = takeHeadWriter(list, JSON.parse(raw), headCast, { lean: asWritten, creatures: threatNames });
      list = asWritten ? captionsShaped(took.scenes).shots : took.scenes;
      headNote = { problems: took.problems, changed: took.changed }; void headNote;
      console.log(`[film] head writer: ${took.changed} shot(s) rewritten — ${took.problems.join("; ").slice(0, 400) || "no problems found"}`);
      // THE COLD READ (head-writer.ts): the script as rewritten, read by someone who never saw the idea; where they were lost
      // (or, in a comedy, saw no joke), one more head-writer pass is handed their misreading. Any trouble: as it stands.
      try {
        const { coldReadAsk, coldReadNote, COLD_READ_SCHEMA, beatCheckAsk, beatCheckNote, BEAT_CHECK_SCHEMA } = await import("./head-writer");
        const genreName = tmpl.name || tmpl.key;
        // (the owner 12-17: "BEAT THE WRITERS ASSES TILL THE FUCKING GET IT" — read, fix, read AGAIN: up to two rounds, until a
        //  viewer finds nothing lost and nothing contradicting itself)
        // (12-17: a third read checks the last fix — the fix passes are told to change only what the notes name)
        // (12-18, the owner: "Cut review from three to two" — the thinking writers need fewer passes; REVIEW_ROUNDS overrides)
        for (let round = 1; round <= Math.max(1, Number(process.env.REVIEW_ROUNDS) || 1); round++) {
        const read = await anthropicText(coldReadAsk({ genre: genreName, scenes: list }), { model: "claude-opus-5", maxTokens: 1200, jsonSchema: { name: "cold_read", schema: COLD_READ_SCHEMA as unknown as Record<string, unknown> } });
        const blind = coldReadNote(JSON.parse(read), genreName, asWritten);
        // (…and THE BEAT CHECK: the idea held against the script — every beat it names is on screen)
        let beats = "";
        if (topic && topic.trim().length > 20) {
          try { beats = beatCheckNote(JSON.parse(await anthropicText(beatCheckAsk({ idea: topic, scenes: list }), { model: "claude-opus-5", maxTokens: 800, jsonSchema: { name: "beat_check", schema: BEAT_CHECK_SCHEMA as unknown as Record<string, unknown> } })), asWritten); } catch { /* as it stands */ }
          console.log(`[film] beat check ${round}: ${beats ? beats.slice(0, 300) : "every beat on screen"}`);
        }
        // (THE ROOM CHECK — head-writer.ts → roomCheckNote: no talk from another room, no cutting back to a place)
        let rooms = "";
        try { const { roomCheckNote } = await import("./head-writer"); const { oneRoomOneName } = await import("./film-length"); rooms = roomCheckNote(oneRoomOneName(list as Array<{ visual?: string; caption?: string; where?: string; beat?: string }>, process.env, { byName: asWritten, fixed: placesSettled }).scenes, process.env, asWritten && threatNames.length > 1 ? headCast.filter((c) => !threatNames.some((t) => nameTok(String(c)) === nameTok(t))) : headCast, { lean: asWritten }); if (rooms) console.log(`[film] room check ${round}: ${rooms.slice(0, 600)}`); } catch { /* none */ }
        const note = [blind, beats, rooms].filter(Boolean).join("\n");
        console.log(`[film] cold read ${round}: ${note ? note.replace(/\s+/g, " ").slice(0, 400) : "followed it"}`);
        if (!note) break;
        {
          const raw2 = await anthropicText(headWriterAsk({ idea: topic || "", genre: genreName, cast: headCast, scenes: list, seconds: Number(opts.targetSeconds) || undefined, coldRead: note, rules: acted ? (leanPage ? pageRules() : ACTED_STORY_CORE) : undefined, lean: asWritten, creature: tmpl.key === "horror" }), {
            model: "claude-opus-5", maxTokens: 4000, think: "medium",
            jsonSchema: { name: "head_writer", schema: HEAD_WRITER_SCHEMA as unknown as Record<string, unknown> },
          });
          const again = takeHeadWriter(list, JSON.parse(raw2), headCast, { lean: asWritten, creatures: threatNames });
          list = asWritten ? captionsShaped(again.scenes).shots : again.scenes;
          console.log(`[film] head writer after the cold read: ${again.changed} shot(s) rewritten — ${again.problems.join("; ").slice(0, 300)}`);
        }
        }
      } catch (e) { console.error(`[film] cold read skipped: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
    } catch (e) { console.error(`[film] head writer pass skipped: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
    // THE LINE CHECK (head-writer.ts → lineFitAsk — round 33, 12-18): after every pass that reorders shots, each line is held to
    // the picture it plays over and moved to the shot it fits. LINE_FIT=off: skipped. Any trouble: as it stands.
    // (OFF by default — its first live run moved two good lines a shot EARLY; the "misplaced lines" it was built for were a misreading
    //  of the draft on my side. LINE_FIT=on: run it.)
    if ((process.env.LINE_FIT || "").trim().toLowerCase() === "on") {
      try {
        const { lineFitAsk, takeLineFit, LINE_FIT_SCHEMA } = await import("./head-writer");
        const fitRaw = await anthropicText(lineFitAsk(list), { model: "claude-opus-5", maxTokens: 1200, jsonSchema: { name: "line_fit", schema: LINE_FIT_SCHEMA as unknown as Record<string, unknown> }, think: "medium" });
        const fitted = takeLineFit(list, JSON.parse(fitRaw));
        list = fitted.scenes;
        console.log(`[film] line check: ${fitted.moved.length ? fitted.moved.join("; ").slice(0, 400) : "every line on its shot"}`);
      } catch (e) { console.error(`[film] line check skipped: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
    }
    // THE FIT (head-writer.ts → fitAsk — the owner: "Hitting the correct length needs fixed"): the script's real run, measured
    // as the price measures it (lean-scenes.ts → leanRunSeconds); over the length asked by more than 10% (and 4 s), the head
    // writer cuts it to fit. Any trouble: as it stands.
    const asked = Number(opts.targetSeconds) || 0;
    if (asked > 0) {
      try {
        const { leanRunSeconds } = await import("./lean-scenes");
        // (…measured as the engine that films it times it — the review, 12-19: a script for today's engine, measured with the
        //  whole-shot engine's 3-second floor, ran "68 s" and was sent to be cut)
        const runEnv = leanFilm ? process.env : { ...process.env, LEAN_WHOLE_SHOT: "off" };
        const runs = leanRunSeconds(list as Array<{ caption?: string; beat?: string; secs?: unknown }>, asked, tmpl.key, runEnv);
        if (runs > asked * 1.1 && runs - asked >= 4) {
          const { fitAsk, takeFit, FIT_SCHEMA } = await import("./head-writer");
          // (the fit reads seconds the way the ENGINE that films it does — the review, 12-19: a lean film not written on the page
          //  had every shorter line taken, though no shot got shorter)
          const raw3 = await anthropicText(fitAsk({ idea: topic || "", genre: tmpl.name || tmpl.key, scenes: list, runs, target: asked, lean: !!leanFilm }), {
            model: "claude-opus-5", maxTokens: 2500,
            jsonSchema: { name: "fit", schema: FIT_SCHEMA as unknown as Record<string, unknown> },
          });
          const fit = takeFit(list, JSON.parse(raw3), { lean: !!leanFilm });
          list = asWritten ? captionsShaped(fit.scenes).shots : fit.scenes;
          console.log(`[film] the fit: ran ${runs} s of ${asked} asked — ${fit.dropped} shot(s) dropped, ${fit.shortened} line(s) shortened → ${leanRunSeconds(list as Array<{ caption?: string; beat?: string; secs?: unknown }>, asked, tmpl.key, runEnv)} s`);
        }
      } catch (e) { console.error(`[film] the fit skipped: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
    }
  }
  // (ONE ROOM, ONE NAME — film-length.ts → oneRoomOneName: a corner of the basement is the basement, drawn once)
  { const { oneRoomOneName } = await import("./film-length"); const r = oneRoomOneName(list as Array<{ where?: string }>, process.env, { byName: asWritten, fixed: placesSettled }); if (r.merged.length) { list = r.scenes as typeof list; console.log(`[film] one room, one name — ${r.merged.join("; ")}`); } }
  // (NO TALKING FROM ANOTHER ROOM — head-writer.ts → presentOnlyLines: a line from someone the place never shows is dropped)
  if (acted) { try { const { presentOnlyLines } = await import("./head-writer"); const r = presentOnlyLines(list as Array<{ visual?: string; caption?: string; where?: string }>); if (r.dropped.length) { list = r.scenes as typeof list; console.log(`[film] no talking from another room — dropped ${r.dropped.join("; ")}`); } } catch { /* as written */ } }
  // (THE UNNAMED CREATURE, NAMED — head-writer.ts → nameTheUnnamed: round 10's Lullaby was only "a pale shape" and never drawn)
  if (acted) { try { const { nameTheUnnamed } = await import("./head-writer"); const names = asWritten ? (threatNames.length === 1 ? threatNames : []) : [...(cast || []).map(String), ...picked.map((p) => p.name)]; const before = list.map((s) => String((s as { visual?: string }).visual || "")).join("|"); const named = names.length ? nameTheUnnamed(list as Array<{ visual?: string }>, names, process.env, { lean: asWritten }) : (list as Array<{ visual?: string }>); if (named.map((s) => String(s.visual || "")).join("|") !== before) { list = named as typeof list; console.log("[film] named the unnamed — a cast member the script only called a shape/figure now has their name in those shots"); } } catch { /* as written */ } }
  // (the seconds asked ride on the script — the lean engine holds the film to them: lean-scenes.ts → stretchToLength)
  // (the writer's own words to the engine, and what it saw coming — lean-brief.ts → "film", "risks"; kept while the script is the one they were written for)
  const saidRisks = asWritten && Array.isArray((parsed as { risks?: unknown }).risks) ? ((parsed as { risks: unknown[] }).risks).map((x) => String(x).replace(/\s+/g, " ").trim().slice(0, 240)).filter(Boolean).slice(0, 6) : [];
  const toldFilm = asWritten ? (await import("./lean-scenes")).filmIn((parsed as { film?: unknown }).film, list as Array<{ visual?: string; caption?: string }>) : null;
  if (asWritten) console.log(`[film] the writer's plan: ${String((parsed as { plan?: unknown }).plan || "").replace(/\s+/g, " ").slice(0, 900)}`);
  if (asWritten) console.log(`[film] the writer saw coming: ${saidRisks.join(" | ").slice(0, 700) || "nothing"}; its own prompt ${toldFilm ? `kept (${toldFilm.text.length} characters)` : "NOT kept: it left out a line, or is the wrong length"}`);
  return { title: outTitle, scenes: list, ...(nudged ? { nudge: nudged.nudge } : {}), ...(toldFilm ? { film: toldFilm } : {}), ...(saidRisks.length ? { risks: saidRisks } : {}), ...(figureSaid ? { figure: figureSaid } : {}), ...(outfitAsked.length ? { outfitAsked } : {}), ...(pickedCap.dropped.length ? { castSpread: { dropped: pickedCap.dropped } } : {}), ...(freeLines && Number(opts.targetSeconds) > 0 ? { targetSeconds: Math.round(Number(opts.targetSeconds)) } : {}), ...(acts ? { acts } : {}), ...(ageNote ? { ageFit: ageNote } : {}), ...(keyObject ? { keyObject } : {}), musicMood: parsed.musicMood || tmpl.musicHint, ...(tmpl.lipSyncSinger ? { looks: readLooks((parsed as { looks?: unknown }).looks, [(opts.artistName || "").trim(), ...(opts.castNames || []).slice(0, MAX_COSTARS)]) } : {}), ...(acted ? { events: true } : {}), ...(dealt ? { fresh: dealt } : {}), ...(places.length ? { places } : {}), cast, ...(lineNote ? { lineFit: lineNote } : {}), ...(castNote ? { castFit: castNote } : {}), ...(fitNote ? { lyricFit: fitNote } : {}) };
}

// ---- Assembly ---------------------------------------------------------------
/** Concatenate the per-scene clips into one 720x1280 video, lay audio under it
 *  (a narrator VO as the primary track with music ducked beneath, or music
 *  alone), and burn each scene's caption over its own clip window. Degrade
 *  ladder: full → drop captions → drop music → silent — every rung a complete,
 *  independently-valid graph, so a drawtext/mix hiccup falls back instead of
 *  killing a paid render. */
async function assembleFilm(opts: {
  clips: string[]; captions: (string | undefined)[]; musicPath: string | null; musicIsSung?: boolean; voPath?: string | null; fontFile: string; outPath: string; jobId?: string;
}): Promise<void> {
  const beat = async () => { if (opts.jobId) await checkpointJob(opts.jobId, { ckBeat: Date.now() }); };
  const N = opts.clips.length;
  if (!N) throw new Error("[film] no clips to assemble");

  // Per-clip real durations → caption windows + the total runtime.
  const durs = opts.clips.map((c) => { const d = ffprobeDuration(c); return d > 0.3 ? d : CLIP_SECONDS; });
  const total = durs.reduce((a, b) => a + b, 0);
  const starts: number[] = [];
  durs.reduce((acc, d, i) => { starts[i] = acc; return acc + d; }, 0);
  const hasVo = !!opts.voPath && fs.existsSync(opts.voPath);
  const hasMusic = !!opts.musicPath && fs.existsSync(opts.musicPath);
  const font = opts.fontFile.replace(/\\/g, "/").replace(/:/g, "\\:");
  const fadeAt = Math.max(0, total - 1.5).toFixed(2);

  const buildArgs = (useCaptions: boolean, useVo: boolean, useMusic: boolean): string[] => {
    const a: string[] = ["-y"];
    // (ONE DECODING THREAD A CLIP — 2026-11-25: a Kids Music Video is up to eight Full-HD clips in this one ffmpeg; at a
    //  16-core host's thread counts, measured on TEST stand-ins, 469 MB with every decoder sized to the cores, 319 MB
    //  with one thread each, in the same time — the clips are played one after another anyway)
    opts.clips.forEach((c) => a.push("-threads", "1", "-i", c));
    const voOn = useVo && hasVo;
    const musicOn = useMusic && hasMusic;
    let idx = N;
    let voIdx = -1, musicIdx = -1;
    if (voOn) { voIdx = idx++; a.push("-i", opts.voPath!); }
    if (musicOn) { musicIdx = idx++; a.push("-stream_loop", "-1", "-i", opts.musicPath!); }

    const f: string[] = [];
    const labels: string[] = [];
    opts.clips.forEach((_, i) => {
      f.push(`[${i}:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1,fps=30[c${i}]`);
      labels.push(`[c${i}]`);
    });
    f.push(`${labels.join("")}concat=n=${N}:v=1:a=0[vcat]`);

    let vLabel = "[vcat]";
    if (useCaptions) {
      const draws: string[] = [];
      opts.captions.forEach((cap, i) => {
        if (i >= opts.clips.length) return; // a dropped scene left fewer clips than captions — skip the orphan line
        const text = captionSafe(cap || "");
        if (!text) return;
        // Word-wrap so a long narration/lyric line never runs off both frame
        // edges (the old single-line sizing overflowed on anything long).
        const MAXCH = 22, FS = 40, LINE_H = 52;
        const lines: string[] = [];
        let cur = "";
        for (const w of text.split(" ")) {
          if (cur && (cur.length + 1 + w.length) > MAXCH) { lines.push(cur); cur = w; }
          else cur = cur ? `${cur} ${w}` : w;
        }
        if (cur) lines.push(cur);
        const t0 = starts[i].toFixed(2);
        const t1 = (starts[i] + durs[i]).toFixed(2);
        // Stack the wrapped lines, bottom-anchored above the lower third.
        lines.forEach((ln, li) => {
          const y = `h-300-${(lines.length - 1 - li) * LINE_H}`;
          draws.push(
            `drawtext=expansion=none:fontfile='${font}':text='${ln}':fontsize=${FS}:fontcolor=white:` +
            `borderw=7:bordercolor=black:x=(w-text_w)/2:y=${y}:enable='gte(t,${t0})*lt(t,${t1})'`
          );
        });
      });
      if (draws.length) { f.push(`[vcat]${draws.join(",")}[vf]`); vLabel = "[vf]"; }
    }

    const graph = [...f];
    let aMap: string | null = null;
    if (voOn && musicOn) {
      graph.push(`[${voIdx}:a]atrim=0:${total.toFixed(2)},volume=1.0[vo]`);
      graph.push(`[${musicIdx}:a]atrim=0:${total.toFixed(2)},volume=0.20,afade=t=out:st=${fadeAt}:d=1.5[bg]`);
      graph.push(`[vo][bg]amix=inputs=2:duration=first:dropout_transition=0[aout]`);
      aMap = "[aout]";
    } else if (voOn) {
      graph.push(`[${voIdx}:a]atrim=0:${total.toFixed(2)},volume=1.0[aout]`);
      aMap = "[aout]";
    } else if (musicOn) {
      // A sung song IS the track (vocals + music) → play it loud; an instrumental
      // bed sits quieter under the visuals.
      const mvol = opts.musicIsSung ? "0.95" : "0.7";
      graph.push(`[${musicIdx}:a]atrim=0:${total.toFixed(2)},volume=${mvol},afade=t=out:st=${fadeAt}:d=1.5[aout]`);
      aMap = "[aout]";
    }

    a.push("-filter_complex", graph.join(";"), "-map", vLabel);
    if (aMap) a.push("-map", aMap);
    a.push(
      "-t", total.toFixed(2),
      "-threads", "2", "-filter_complex_threads", "2",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
      opts.outPath,
    );
    return a;
  };

  const produced = (): boolean => { try { return fs.existsSync(opts.outPath) && ffprobeDuration(opts.outPath) > 1; } catch { return false; } };
  // Narrated → protect the VO (it's the story): drop captions, then music, but
  // keep VO until the last silent rung. Non-narrated → the music path.
  const rungs: Array<[cap: boolean, vo: boolean, mus: boolean]> = hasVo
    ? [[true, true, true], [false, true, true], [false, true, false], [false, false, false]]
    : [[true, false, true], [false, false, true], [false, false, false]];
  await beat();
  let lastErr = "";
  for (const [cap, vo, mus] of rungs) {
    const run = await runFfmpeg(buildArgs(cap, vo, mus));
    if (run.status === 0 && produced()) return;
    lastErr = (run.stderr || "").slice(-240);
    await beat();
  }
  throw new Error(`[film] ffmpeg failed after ${rungs.length} rungs: ${lastErr}`);
}

/** Turn a still (disk path) into a short static clip — the per-scene fallback so
 *  one failed i2v render still fills its beat instead of dropping a paid scene. */
async function stillToClip(stillPath: string, outPath: string): Promise<boolean> {
  try {
    const r = await runFfmpeg([
      "-y", "-loop", "1", "-t", String(CLIP_SECONDS), "-i", stillPath,
      "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1,fps=30",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", outPath,
    ]);
    return r.status === 0 && fs.existsSync(outPath) && ffprobeDuration(outPath) > 1;
  } catch { return false; }
}

/** FREE pre-seed PREVIEW for the generateFilm engine (sung / narrated formats — Kids Music Video and
 *  the story genres): render each scene's SEED still (cast-locked, same as the render) WITHOUT the
 *  video, so the owner checks accuracy + fixes a bad scene before paying. Mirrors generateFilm's seed
 *  phase (one cast sheet → per-scene renderStyledSeed) — keep in sync. Returns the stills + treatment
 *  + the cast ref (so a single scene can be re-rolled against the same cast). */
/** ONE SCENE'S STILL for the story engine (film-cast-sheet.ts):
 *   · a film with a product → drawn from the product photo, with the prompt it always had;
 *   · a film with a cast sheet → drawn FROM the sheet, and told the sheet is its cast;
 *   · neither (the sheet could not be made) → the cast in words, in full.
 *  Each falls back to a picture from words alone, so a scene is never left bare. */
async function sceneSeed(o: { tmpl: FilmTemplate; safe: string; visual: string; where?: string; cast: string[]; castSheet?: string; productRef?: string; productPrompt: string }): Promise<string | null> {
  if (o.productRef) return (await renderStyledSeed(o.productPrompt, o.productRef, "9:16")) || (await renderCreativeSeed(o.productPrompt, "9:16"));
  const inWords = sceneInWordsPrompt({ safe: o.safe, visual: o.visual, where: o.where, cast: o.cast, style: o.tmpl.sceneHint });
  if (o.castSheet) return (await renderStyledSeed(sceneFromSheetPrompt({ safe: o.safe, visual: o.visual, where: o.where, cast: o.cast, style: o.tmpl.sceneHint }), o.castSheet, "9:16", SCENE_PROMPT_MAX)) || (await renderCreativeSeed(inWords, "9:16", SCENE_PROMPT_MAX));
  return renderCreativeSeed(inWords, "9:16", SCENE_PROMPT_MAX);
}

export async function previewFilmSceneSeeds(opts: {
  shopId: string; template?: string; topic?: string; sceneCount?: number; treatment?: FilmTreatment;
  product?: { title?: string; imageUrl?: string; description?: string };
}): Promise<{ treatment: FilmTreatment; sceneImgs: (string | null)[]; castRef: string | null }> {
  const tmpl = filmTemplate(opts.template);
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const abs = (u: string | null | undefined): string | null => (u ? (u.startsWith("http") ? u : `${base}${u}`) : null);

  let treatment: FilmTreatment = opts.treatment && opts.treatment.scenes?.length
    ? opts.treatment
    : await previewFilmTreatment({ shopId: opts.shopId, template: tmpl.key, topic: opts.topic, sceneCount: opts.sceneCount, productTitle: opts.product?.title, productDescription: opts.product?.description });
  treatment.scenes = treatment.scenes.slice(0, clampScenes(tmpl, opts.sceneCount ?? treatment.scenes.length));

  const castBible = treatment.cast && treatment.cast.length ? `Recurring cast, keep EVERY character identical in every scene: ${treatment.cast.join("; ")}.` : "";
  const safePhrase = tmpl.childSafe ? "Wholesome, child-safe, G-rated, bright and friendly. " : "";
  const product = opts.product && opts.product.imageUrl ? opts.product : undefined;
  const productAbs = product?.imageUrl ? abs(product.imageUrl) : undefined;
  const productLine = productAbs && product ? ` The scene features this exact product: ${(product.title || "the product").slice(0, 80)}.${PRODUCT_TRUTH}` : "";

  // One cast sheet, conditioned per scene (character-locked templates without a product) — same seed
  // path the render uses, so the previewed stills match what will render.
  let castRefAbs: string | undefined;
  if (tmpl.referenceSeed && castBible && !productAbs) {
    const castRef = await renderCreativeSeed(castSheetPrompt({ safe: safePhrase, cast: treatment.cast || [], style: tmpl.sceneHint }), "9:16", SHEET_PROMPT_MAX).catch(() => null);
    if (castRef) castRefAbs = abs(castRef) || undefined;
  }
  const refAbs = productAbs || castRefAbs;

  const N = treatment.scenes.length;
  const sceneImgs: (string | null)[] = new Array(N).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < N) {
      const i = next++;
      const scene = treatment.scenes[i];
      const seedPrompt = `${safePhrase}${scene.visual}. ${castBible}${productLine} ${tmpl.sceneHint}. Richly detailed, high quality.`;
      let seedUrl: string | null = null;
      for (let a = 0; a < 2 && !seedUrl; a++) {
        try { seedUrl = await sceneSeed({ tmpl, safe: safePhrase, visual: scene.visual, where: scene.where, cast: treatment.cast || [], castSheet: productAbs ? undefined : castRefAbs, productRef: productAbs || undefined, productPrompt: seedPrompt }); } catch { /* retry once */ }
      }
      sceneImgs[i] = abs(seedUrl);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, N) }, () => worker()));

  return { treatment, sceneImgs, castRef: castRefAbs || null };
}

/** Re-roll ONE generateFilm scene seed (reusing the cast ref so characters stay consistent) — the
 *  story-engine counterpart of rerollMusicVideoScene. */
export async function rerollFilmSceneSeed(opts: {
  template?: string; sceneVisual: string; castRef?: string;
  /** the film's cast in the writer's words, and where this scene is — so a re-rolled scene is told who is
   *  who and where, exactly as a first-drawn one is (film-cast-sheet.ts) */
  cast?: string[]; where?: string;
}): Promise<string | null> {
  const tmpl = filmTemplate(opts.template);
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const abs = (u: string | null | undefined): string | null => (u ? (u.startsWith("http") ? u : `${base}${u}`) : null);
  const safePhrase = tmpl.childSafe ? "Wholesome, child-safe, G-rated, bright and friendly. " : "";
  const refAbs = opts.castRef ? abs(opts.castRef) : null;
  const seedPrompt = `${safePhrase}${opts.sceneVisual}. ${tmpl.sceneHint}. Richly detailed, high quality.`;
  let seedUrl: string | null = null;
  for (let a = 0; a < 2 && !seedUrl; a++) {
    try { seedUrl = refAbs ? ((await renderStyledSeed(sceneFromSheetPrompt({ safe: safePhrase, visual: opts.sceneVisual, where: opts.where, cast: opts.cast, style: tmpl.sceneHint }), refAbs, "9:16", SCENE_PROMPT_MAX)) || (await renderCreativeSeed(seedPrompt, "9:16"))) : await renderCreativeSeed(seedPrompt, "9:16"); } catch { /* retry once */ }
  }
  return abs(seedUrl);
}

// ---- The engine -------------------------------------------------------------
export async function generateFilm(opts: {
  shopId: string;
  template?: string;
  topic?: string;
  /** Merchant-approved treatment from the free preview — rendered VERBATIM. */
  treatment?: FilmTreatment;
  sceneCount?: number;
  /** Product templates (skit): the real product to keep pin-sharp in every scene. */
  product?: { title?: string; imageUrl?: string; description?: string };
  section?: string;
  jobId?: string;
  /** Owner PREVIEWED + approved these per-scene seed stills — render them, don't re-seed (no surprise). */
  approvedSceneImgs?: (string | null)[];
  resume?: { ckTreatment?: string; ckCastRef?: string; ckClips?: string[]; ckMusic?: string; ckVo?: string };
}): Promise<string> {
  const tmpl = filmTemplate(opts.template, opts.topic);
  const jobId = opts.jobId;
  const resume = opts.resume || {};
  const ckpt = async (patch: Record<string, unknown>) => { if (jobId) await checkpointJob(jobId, patch); };
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");

  // 1) TREATMENT — the merchant-approved one wins; else the checkpoint; else write one.
  let treatment: FilmTreatment;
  if (resume.ckTreatment) treatment = JSON.parse(resume.ckTreatment);
  else if (opts.treatment && opts.treatment.scenes?.length) treatment = opts.treatment;
  else treatment = await previewFilmTreatment({ shopId: opts.shopId, template: tmpl.key, topic: opts.topic, sceneCount: opts.sceneCount, productTitle: opts.product?.title, productDescription: opts.product?.description });
  treatment.scenes = treatment.scenes.slice(0, clampScenes(tmpl, opts.sceneCount ?? treatment.scenes.length));
  await ckpt({ ckTreatment: JSON.stringify(treatment) });

  const castBible = treatment.cast && treatment.cast.length ? `Recurring cast, keep EVERY character identical in every scene: ${treatment.cast.join("; ")}.` : "";
  const safePhrase = tmpl.childSafe ? "Wholesome, child-safe, G-rated, bright and friendly. " : "";

  // PRODUCT (skit): the real product photo takes the image-conditioning slot.
  const product = opts.product && opts.product.imageUrl ? opts.product : undefined;
  const productAbs = product?.imageUrl ? (product.imageUrl.startsWith("http") ? product.imageUrl : `${base}${product.imageUrl}`) : undefined;
  const productLine = productAbs && product ? ` The scene features this exact product: ${(product.title || "the product").slice(0, 80)}.${PRODUCT_TRUTH}` : "";

  // CAST REFERENCE (character-locked templates WITHOUT a product): render ONE
  // cast sheet up front and condition every scene on it. Checkpointed; fail-open.
  let castRefAbs: string | undefined;
  if (tmpl.referenceSeed && castBible && !productAbs) {
    let castRef: string | null = resume.ckCastRef && resume.ckCastRef.trim() ? resume.ckCastRef : null;
    if (!castRef) {
      // The reference must be in the TEMPLATE'S style (photoreal for stories,
      // 3D-cartoon for kids) — the old "character-design sheet" wording made
      // nano-banana draw a flat illustration, so scenes built on it came out
      // cartoonish while the text-fallback scenes came out photoreal → one video,
      // two clashing looks. Lead with the scene style and lock it.
      try { castRef = await renderCreativeSeed(castSheetPrompt({ safe: safePhrase, cast: treatment.cast || [], style: tmpl.sceneHint }), "9:16", SHEET_PROMPT_MAX); }
      catch { castRef = null; }
      if (castRef) await ckpt({ ckCastRef: castRef });
    }
    if (castRef) castRefAbs = castRef.startsWith("http") ? castRef : `${base}${castRef}`;
  }

  // 2) PER-SCENE CLIPS — seed still → i2v clip (default engine), rendered in
  //    BOUNDED PARALLEL. THE BIG SPEED WIN: sequential i2v made a 6-scene film
  //    take 30-45 min (six clips one after another). Each scene is independent
  //    (it shares the cast/product reference computed above), so they fan out —
  //    a film now renders in roughly one wave's time instead of the sum. The
  //    per-clip fallback (static seed-clip → neutral frame) is unchanged; a scene
  //    that can't produce even a neutral frame throws → terminal fail → refund.
  //    Checkpointed once at the end: a worker restart re-renders, which is cheap
  //    now that a whole render is minutes, not the stale per-clip bank.
  const refAbs = productAbs || castRefAbs; // product fidelity wins the conditioning slot
  const CLIP_CONCURRENCY = 4; // bounded so we don't trip the provider's rate limit
  const clips: string[] = (resume.ckClips || []).filter((p) => p && fs.existsSync(p));

  const renderScene = async (i: number): Promise<string> => {
    const scene = treatment.scenes[i];
    const outPath = path.join(RENDERS(), `film-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp4`);
    const seedPrompt = `${safePhrase}${scene.visual}. ${castBible}${productLine} ${tmpl.sceneHint}. Richly detailed, high quality.`;

    // An owner-approved storyboard still wins (render EXACTLY what was previewed); else seed fresh.
    let seedUrl: string | null = opts.approvedSceneImgs?.[i] ?? null;
    for (let a = 0; a < 2 && !seedUrl; a++) {
      try {
        seedUrl = await sceneSeed({ tmpl, safe: safePhrase, visual: scene.visual, where: scene.where, cast: treatment.cast || [], castSheet: productAbs ? undefined : castRefAbs, productRef: productAbs || undefined, productPrompt: seedPrompt });
      } catch { /* retry once */ }
    }
    const seedAbs = seedUrl ? (seedUrl.startsWith("http") ? seedUrl : `${base}${seedUrl}`) : undefined;

    let made = false;
    if (seedAbs) {
      // (sung-fit.ts MOTION_KEEPS_CAST: a duckling that "leaps into a puddle" sank into it and was gone)
      const motion = `${safePhrase}${MOTION_KEEPS_CAST}${tmpl.childSafe ? MOTION_GENTLE : ""}${scene.visual}. ${castBible}${productLine} ${tmpl.sceneHint}. Smooth, confident cinematic camera motion, vertical 9:16. Add no text, caption, logo or watermark of your own.`;
      for (let a = 0; a < 2 && !made; a++) {
        try {
          const created = await animateCreate(undefined, { startImage: seedAbs, prompt: motion, negativePrompt: MOTION_NEGATIVE, durationSec: CLIP_SECONDS });
          const clipUrl = await animatePoll(created.id, CLIP_POLL_MS, `film-clip-${i}`);
          await download(clipUrl, outPath);
          made = fs.existsSync(outPath) && ffprobeDuration(outPath) > 1;
        } catch { if (a < 1) await new Promise((r) => setTimeout(r, 1500)); }
      }
      if (!made && seedUrl) {
        const stillDisk = path.join(RENDERS(), path.basename(seedUrl.split("?")[0]));
        if (fs.existsSync(stillDisk)) made = await stillToClip(stillDisk, outPath);
      }
    }
    if (!made) {
      const neutral = path.join(RENDERS(), `bg-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.jpg`);
      try {
        const c = await runFfmpeg(["-y", "-f", "lavfi", "-i", "color=c=0x14201A:s=720x1280", "-frames:v", "1", neutral]);
        if (c.status === 0 && fs.existsSync(neutral)) made = await stillToClip(neutral, outPath);
      } catch { /* fall through */ }
    }
    if (!made) throw new Error(`[film] scene ${i + 1} could not render`);
    await ckpt({ ckBeat: Date.now() }); // heartbeat so a multi-clip render can't near the reaper
    return outPath;
  };

  if (clips.length < treatment.scenes.length) {
    // Keep any resumed clips by scene index; fan the rest out, bounded.
    const results: (string | undefined)[] = treatment.scenes.map((_, i) => clips[i]);
    const todo: number[] = [];
    for (let i = 0; i < treatment.scenes.length; i++) if (!results[i]) todo.push(i);
    let next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const idx = todo[next++];
        // Resilient: a single scene that can't render (a refused horror seed, a
        // rate-limit, a provider hiccup) is DROPPED, not fatal — the film
        // assembles from the scenes that DID make it. Only an all-scenes-failed
        // render throws (→ refund). One bad clip no longer sinks the whole video.
        try { results[idx] = await renderScene(idx); }
        catch (e) { console.error(`[film] scene ${idx + 1} failed — dropping it:`, e instanceof Error ? e.message.slice(0, 160) : e); }
      }
    };
    await Promise.all(Array.from({ length: Math.min(CLIP_CONCURRENCY, todo.length) }, () => worker()));
    clips.length = 0;
    for (let i = 0; i < treatment.scenes.length; i++) { const c = results[i]; if (c) clips.push(c); }
    await ckpt({ ckClips: clips });
  }
  if (!clips.length) throw new Error("[film] no scenes rendered");

  // 3) AUDIO TRACK. Sung templates (music video, kids cartoon) get a real SUNG
  //    song from the scene lyric lines (the Anthem singing engine); everything
  //    else gets an instrumental bed. Best-effort — ships silent rather than fail.
  let musicPath: string | null = resume.ckMusic && fs.existsSync(resume.ckMusic) ? resume.ckMusic : null;
  let musicIsSung = !!(tmpl.sung && musicPath); // a resumed sung track
  if (!musicPath && tmpl.sung) {
    const lyrics = treatment.scenes.map((s) => (s.caption || "").trim()).filter(Boolean).join("\n");
    if (lyrics) {
      try { musicPath = await singToDisk(lyrics, `${treatment.musicMood || tmpl.musicHint}, clear vocals`); musicIsSung = true; await ckpt({ ckMusic: musicPath }); }
      catch (e) { console.error("[film] singing failed (falling back to instrumental):", (e as Error).message); }
    }
  }
  if (!musicPath) {
    try { musicPath = await musicBedToDisk(`${treatment.musicMood || tmpl.musicHint}, instrumental, loopable`); await ckpt({ ckMusic: musicPath }); }
    catch (e) { console.error("[film] music failed (continuing silent):", (e as Error).message); musicPath = null; }
  }

  // 3b) NARRATOR VOICEOVER (narrated templates — Dhar Mann). One MiniMax read of
  //     the per-scene narration lines; it becomes the primary audio, music ducked
  //     under. Best-effort: ships music-only on failure. (True character dialogue
  //     is the planned next upgrade — the scene-audio engine fork.)
  let voPath: string | null = resume.ckVo && fs.existsSync(resume.ckVo) ? resume.ckVo : null;
  if (tmpl.narrated && !voPath) {
    const narration = treatment.scenes.map((s) => (s.caption || "").trim()).filter(Boolean).join(" ").slice(0, 2500);
    if (narration) {
      try {
        let voUrl = "";
        // (the narrator reads the language the story was written in: the shop's)
        const voLang = voiceLangOpts((await db.shop.findUnique({ where: { id: opts.shopId }, select: { contentLang: true } }))?.contentLang);
        try { voUrl = await repPoll(await repCreate("minimax/speech-02-hd", { text: narration, voice_id: NARRATOR_VOICE, ...voLang }), 3 * 60_000, "film-vo"); }
        catch { voUrl = await repPoll(await repCreate("minimax/speech-02-turbo", { text: narration, voice_id: NARRATOR_VOICE, ...voLang }), 3 * 60_000, "film-vo"); }
        const buf = await downloadBuffer(voUrl);
        if (buf.length > 8_000) {
          const voName = `filmvo-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp3`;
          const vp = path.join(RENDERS(), voName);
          fs.writeFileSync(vp, buf);
          try { await mirrorRender(voName, buf); } catch { /* non-fatal */ }
          voPath = vp;
          await ckpt({ ckVo: voPath });
        }
      } catch (e) { console.error("[film] narrator VO failed (continuing music-only):", (e as Error).message); voPath = null; }
    }
  }

  // 4) ASSEMBLE → one 720x1280 MP4.
  let fontFile = path.join(process.cwd(), "public", "fonts", "Poppins-Bold.ttf");
  // (the resolver only fails for words Poppins cannot draw — Chinese with no font fetched: the film is
  //  then cut without its words. Drawing them with Poppins made every caption a row of boxes.)
  let wordsDrawable = true;
  try { fontFile = await resolveTextFont(treatment.scenes.map((s) => s.caption || "").join(" ")); }
  catch (e) { wordsDrawable = false; console.error(`[film] no font for these words — cut without captions: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  const outName = `film-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp4`;
  const outPath = path.join(RENDERS(), outName);
  // A SUNG FILM FOLLOWS ITS SONG (sung-fit.ts): the song is listened to and every scene is on screen
  // exactly while its own line is sung — a clip cut short for a quick line, slowed a little or held
  // for a slow one — so the words on a scene are the words being sung, and the song never loops.
  // Anything that goes wrong here leaves the film as it always was: five seconds a scene.
  let filmClips = clips;
  if (tmpl.sung && musicIsSung && musicPath && clips.length === treatment.scenes.length) {
    try {
      const { hearSong } = await import("./film-captions.server");
      const heard = await hearSong({ songPath: musicPath, lyricLines: lyricLinesOf(treatment.scenes), jobId });
      const fit = fitScenesToSong(sceneSpans(clips.length, sceneLineTimes(treatment.scenes, heard)), ffprobeDuration(musicPath), CLIP_SECONDS);
      if (!fit) console.log("[film] the song could not be followed line by line — scenes keep their own length");
      else {
        const fitted: string[] = [];
        for (let i = 0; i < clips.length; i++) {
          const out = clips[i].replace(/\.mp4$/i, "") + "-fit.mp4";
          const run = await runFfmpeg(["-y", "-i", clips[i], "-vf", fitFilter(fit[i]), "-t", fit[i].dur.toFixed(2), "-an", "-threads", "2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", out]);
          if (run.status !== 0 || !fs.existsSync(out) || Math.abs(ffprobeDuration(out) - fit[i].dur) > 0.4) throw new Error(`scene ${i + 1} could not be fitted: ${(run.stderr || "").slice(-160)}`);
          fitted.push(out);
        }
        filmClips = fitted;
        console.log(`[film] scenes fitted to the song: ${fit.map((f) => `${f.dur}s${f.slow > 1 ? ` (slowed ${f.slow}x${f.hold ? `, held ${f.hold}s` : ""})` : ""}`).join(" · ")}`);
      }
    } catch (e) {
      console.error("[film] could not fit the scenes to the song (keeping five seconds a scene):", e instanceof Error ? e.message.slice(0, 200) : e);
      filmClips = clips;
      // (a fit that stopped half-way leaves nothing behind)
      for (const c of clips) { try { const half = c.replace(/\.mp4$/i, "") + "-fit.mp4"; if (fs.existsSync(half)) fs.unlinkSync(half); } catch { /* best effort */ } }
    }
  }
  await assembleFilm({
    clips: filmClips,
    captions: tmpl.captions && wordsDrawable ? treatment.scenes.map((s) => s.caption) : treatment.scenes.map(() => undefined),
    musicPath, musicIsSung, voPath, fontFile, outPath, jobId,
  });
  for (const f of filmClips) { if (!clips.includes(f)) { try { fs.unlinkSync(f); } catch { /* best effort */ } } }
  // ONE LOUDNESS: a sung film plays where the music videos do. (Two kids' songs made within the hour came
  // out at -14.5 and -10.8 LUFS — the song engine's own level, passed straight through.) Never costs the film.
  if (musicIsSung) { try { const { levelFilm } = await import("./film-loudness.server"); await levelFilm(outPath, -14); } catch { /* left as it was */ } }
  const outBuf = fs.readFileSync(outPath);
  try { await mirrorRender(outName, outBuf); } catch { /* non-fatal */ }
  const storedUrl = `/renders/${outName}`;

  // 5) PERSIST — a VIDEO_AD asset tagged for the Creator gallery.
  const asset = await db.asset.create({
    data: {
      shopId: opts.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      title: `${tmpl.name} — ${trimTitle(treatment.title || opts.topic || product?.title || "", 60)}`,
      bodyJson: JSON.stringify({ style: "FILM", videoUrl: storedUrl, prompt: opts.topic || "", treatment }),
      metaJson: JSON.stringify({ kind: "film", template: tmpl.key, section: opts.section || "creator", scenes: clips.length, aspect: "vertical", ...(product ? { product: product.title } : {}) }),
    },
  });
  return asset.id;
}
