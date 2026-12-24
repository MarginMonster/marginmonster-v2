// TEST MOVIE — the dialogue experiment, kept SEPARATE from the main Film engine
// (film-engine.server.ts generateFilm is untouched) so the working pipeline is
// never at risk. Owner's spec: characters that actually SPEAK plot dialogue +
// scenes that FLOW, instead of a narrator talking over disconnected clips.
//
// Design (tuned from owner feedback on real renders):
//   1. ONE SPEAKER PER CLIP — each Veo clip is a TWO-SHOT (both characters in
//      frame) where ONE character speaks a full 1-2 sentence beat and the other
//      listens/reacts; the speaker ALTERNATES clip to clip. Veo's single-voice
//      output is clean, but it DISTORTS when asked to voice two characters inside
//      one clip — so we keep it to one voice per clip and pin that voice.
//   2. SEAMLESS CUTS — clip N>0 is seeded DIRECTLY from clip N-1's ACTUAL last
//      frame (the owner's "use the last frame" idea), so positions carry over
//      exactly instead of teleporting. Safe now because it's a two-shot: the next
//      speaker is already in frame, so Veo voices them without wrong-speaker
//      gibberish. Clip 0 seeds from the cast reference.
//   3. NO ON-SCREEN TEXT — Veo hallucinates garbled "captions"/documents, so both
//      the seed and Veo prompts hard-ban text and we keep the set clean; trailing
//      silence is trimmed so clips end on the last word (no dead-air pause).
//   4. STAGED, AND SOMETHING HAPPENS (2026-11-24 — acted-staging.ts). Each location's
//      master is drawn in a STAGING dealt for it (a natural distance, a medium shot with
//      the room around them — both faces still readable, still ONE picture per place),
//      and each clip is told how the two move in that staging and the one thing its
//      scene says is DONE while the line is spoken. ACTED_STAGING=off: as before.
//
// Sequential by necessity (each clip seeds from the last) — the price of flow.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { db } from "../db.server";
import { persistRemote, renderCreativeSeed, renderDrawnCastPortrait, renderDrawnShot, renderStyledSeed, renderStyledSeedMulti, renderSceneSeedChained, renderSideBySideTwoShot, repRun } from "./image-generation.server";
import { AVATAR_VOICES, isPersonalVoice, voicesForCharacter } from "./avatar-voice-catalog";
import { characterVoice, isCharacterVoice } from "./character-voices";
import { chainClipVoice } from "./character-voice.server";
import { ensureVoiceModel, revoiceClip, revoiceClipFromSample } from "./singing-voice.server";
import { castSampleByFace, castVoicesOn } from "./cast-voice-sample";
import { checkpointJob, download, ffprobeDuration, repCreate, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";
import { joinWhole, pictureFrames, streamSeconds } from "./film-join.server";
import { filmFinishFor, finishFilm, guardTakeCut, pauseCutJumps, roomToneArgsFor } from "./film-finish.server";
import { falEnabled, falVideoPoll, falVideoSubmit } from "./fal-video.server";
import { ANIME_DIALOGUE_ENGINE, TRIAL_DIALOGUE_ENGINES, trialEngineOf } from "./fal-video-body";
import { clampKlingPrompt, clipRules, fitClipPrompt } from "./clip-prompt";
import { interiorCutFromWords, isNoopTrim, parseSilences, planClipTrim, planFromWords, planShift, SILENCE_FILTER, type TimedWord } from "./clip-trim";
import { createWhisperx, wordsFromWhisperx } from "./faceless-video.server";
import { letterboxCrop, parseCropdetect } from "./letterbox";
// (ROUND 14 · S4 — THIN BLACK BARS ARE BARS TOO: the second, pure-black pass of removeLetterbox — letterbox.ts → thinBarsCrop; ACTED_THIN_BARS)
import { THIN_BARS_LIMIT, thinBarsCrop, thinBarsOn } from "./letterbox";
import { coveredIfBanded } from "./full-frame.server";
import { mirrorRender } from "./object-storage.server";
import { filmShots, filmTemplate, ownCheckpoint, previewFilmTreatment, type FilmTreatment } from "./film-engine.server";
import { genreLook } from "./film-genres";
import { episodeTitle, seriesMeta, type SeriesBrief } from "./film-series";
// PART 2 IS THE SAME FILM, CONTINUED (S10b, 2026-11-25 — film-series.ts: what an acted film records, and what Part N uses)
import { carriedPlaceFor, carriedThreat, carryRecord, castWithCarry, opensWhereItEnded } from "./film-series";
import { clipSecondsFor } from "./speech-meter";
import { captionStyleOf } from "./narrated-core";
import { MIXED_CAST_LOCK, nameTok } from "./character-prompts";
import { normalizeContentLang } from "./content-lang";
import { heroName } from "./film-heroes";
import { makeCastPoster } from "./story-poster.server";
import { castForWriter } from "./dialogue-cast";
import { trimTitle } from "./text-trim";
import { parseStoryCast, storyCastPrompt } from "./story-picture";
import { EVENT_MAX, EVENT_MAX_LAST, FILM_FPS, HEARD_NOT_DRAWN, NOBODY_SPEAKS, SILENT_SHOT_SECONDS, clipEvent, clipHearsFirst, clipMoves, clipSilent, dealStagings, faceNote, heardIn, heardSeconds, heardTalk, isActedStaging, joinCheck, kinLooks, nightSetting, openAirPlace, revealPicture, sceneEvent, seenBefore, silentRules, stagedRules, twoOnScreen, wordless, type ActedStaging, type SeamKind } from "./acted-staging";
import { WEAR_READ, withLegs, withoutChosenLegs } from "./lean-scenes";
// THE SIGHTING, AND THE FILM'S THING (2026-11-25 — acted-staging.ts → sightingOf, storyThreat; dialogue-cast.ts → castThreat)
import { couldBeThing, figureIn, sightingOf, sightingPicture, storyThreat, threatFromWords, threatPortrait, type Sighting, type ThingRef } from "./acted-staging";
// …AND EVERY ACTED GENRE'S FIGURE, on the same machinery in plain words (2026-11-26 — acted-staging.ts → FIGURE_GENRES)
import { figureGenre, figurePortrait, storyFigure as storyFigureIn } from "./acted-staging";
// THE FILM'S GRAMMAR (2026-12-01 — acted-grammar.ts): inserts, silent close-ups, the long hold, the move, the button, two to a place
import { reactPicture, beatOf, beatSeconds, fillBeats, roomToneArgs, beatWho, buttonArgs, buttonOf, grammarFor, grammarOn, insertHasHand, insertPicture, insertRules, movePicture, moveRules, moveRuns, nobodySeen, nobodySeenAsk, oneFigureAsk, shotPlanOf, pairsByPlace, reactRules, thingKey, type Beat } from "./acted-grammar";
import { seenOnly } from "./lean-scenes.ts";
import { castThreat } from "./dialogue-cast";
// THE PLACE REMEMBERS WHAT WAS DONE TO IT — a zipped tent stays zipped (2026-11-25, stream S12: place-state.ts)
import { applyChange, changeEndLine, changesState, clipEndsOnChange, clothPlace, placeChangeIn, placeStateAt, shutCloth, shutEditAsk, shutTillOpened, stateApart, stateLine, stateNow, type PlaceChange, type PlaceState } from "./place-state";
import { HEADWEAR_ASK, LOOK_HEAD_CLAUSE, hasHeadwear, headwearEditAsk, headwearFrom, withHeadwear } from "./cast-headwear";
import { changePicture, deedEndLine, deedOf, deedPicture, madeOfNote } from "./acted-staging";
import { uprightNote } from "./acted-staging";
// NOBODY SITS ON NOTHING · STILL LIPS · THE SOUND LINE (2026-12-01 — the first film watched: items 1, 8 and 9)
import { postureNote, storyIsLow } from "./acted-staging";
import { storyOnGround } from "./acted-staging";
import { STILL_LIPS, floorPoseAsk, floorPoseSeen, mouthBusy, soundRule, unspoken } from "./acted-grammar";
// THE SAME REVIEW, items 2–6 and 10–12: the feeling of a line · whose figure · a one-person place · what is read ·
// the listener is alive · one voice per person (acted-grammar.ts)
import { LIGHTS_OUT_GRADE, lightsOutShots, FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT, aliveRules, digitalRead, feelingOf, heldClip, heldFace, namedFigure, noFigure, soloPlacePicture, soloPlaces, voiceSentence } from "./acted-grammar";
import { listenerBusy } from "./acted-grammar"; // (the overfit audit, 2026-12-06 — §4.5: the listener's eyes on their own work)
import { KEEP_TWO, actedRealism } from "./acted-staging";
// (the film's thing as it was always found, drawn and revealed — under other names, so that the story's OWN figure can
//  stand in front of them where the film is made, with every line that calls them left word for word: WHOSE FIGURE IT IS)
import { faceNote as faceNoteOf, filmSoloPicture as filmSoloPictureOf } from "./acted-staging";
import { filmOverShoulderPicture as filmOverShoulderPictureOf } from "./acted-staging";
import { HEAD_CROP, STOCK_PORTRAIT, hairHeld, lookSaysYes, reactPicture as reactPictureOf, sameHairAsk, sameTopAsk, shoulderWears, storyRestyles, wearsExactly } from "./acted-grammar";
import { FACE_IN_WORDS_ASK, SAME_ROOM, faceHeld, insertRestsAsk } from "./acted-grammar";
import { shotPlanOf as shotPlanOfIn } from "./acted-grammar";
// THE FOURTH FILM'S REVIEW, A–F (acted-grammar.ts): alone in a room the other then walks into · a cut-in is that actor ·
// the calm face · no dissolve between two angles · the prompt in budget
import { calmFaceAsk, calmFacePicture, cutInLine, cutInVerdict, deliverLine, sameRoomAsk, seamOf, soloRunLine, soloRunOf, soloRunPicture, talkOnce, type SoloRun } from "./acted-grammar";
// …ITS REPAIR, AND THE FIFTH FILM'S REVIEW, G–K (acted-grammar.ts): the calm face keeps the beard · the absent one is not
// named · what is said is done, in fewer words · the voice stays said · the dog is in the picture · the place is where
// they have arrived · down the stairs upright
import { SAID_IS_DONE, SAID_IS_DONE_FRAME, alsoInPlace, calmSameAsk, faceBeside, fitSpoken, placeShotOf, soloMarkedPlan, soloRunKept, stairsNote, withoutAbsent } from "./acted-grammar";
// THE SIXTH FILM (acted-grammar.ts → identityReadsOn): who they are is READ off one picture at a time and compared in code
import { OVER_WHO, agreedRead, identityAsk, identityDiffs, identityLine, identityPairAsk, identityPairDiffs, identityReadsOn, identityWords, parseIdentityRead, type IdentityRead } from "./acted-grammar";
// THE SIXTH FILM, ITEMS 4 AND 5 (acted-grammar.ts → continuityOn): a fresh picture starts from the place AS THE FILM LEFT
// IT (the reveal above all), and a thing an insert showed is the same thing every time it is drawn again
import { continuityOn, motifOf, namesThing, placeStillAt, placeStillsKept, readsOf, revealFromNow, sameThingNote, thingSeenAgain, withThingRef, type PlaceStill, type ShownThing } from "./acted-grammar";
import { insertHeads } from "./acted-grammar";
import { REVEAL_PICTURE_MAX } from "./acted-staging";
import { revealPicture as revealPictureOf, storyThreat as storyThreatOf, threatFromWords as threatFromWordsOf, threatPortrait as threatPortraitOf } from "./acted-staging";
import { genderOfDescription } from "./avatar-voice-catalog";
import { animeStyleOf, drawnLead } from "./anime-styles";
import { actLead, clearAir, pushInOf, drawnOverShoulderPicture, filmOverShoulderPicture, filmSoloPicture } from "./acted-staging";
import { SOLO_ANGLES, SOLO_LOOK, SOLO_LOOK_TIGHT, TODAY_WARDROBE_FALLBACK, WORLD_WARDROBE_FALLBACK, dressedLook, dressesCast, drawnSoloPicture, drawnTalk, drawnTwoShotPicture, outfitMode, parseWorldWardrobe, soloShot, soloTalk, worldWardrobeAsk } from "./acted-staging";
import { PORTRAIT_ASPECT, STORY_LADDER, castEntry, fitStoryPrompt, storyPictureInput } from "./story-picture";
// EVERYBODY IN EVERY PICTURE IS CLOTHED — the one look (2026-11-25, stream S8: clothed.server.ts → keepClothed)
import { clothedEditOn, keepClothed } from "./clothed.server";
// THE SEVENTH FILM'S PICTURES (acted-picture.ts): a later place drawn from the first place's two · the try kept when none
// passes · the head cut where its face is · who they are and how they stand said FIRST, inside the moment's budget
import { CARRY_THING, FACE_BOX_ASK, MOMENT_CLOSE, edgeTrimCrop, edgeTrimOn, MOMENT_STAGED, STANDS_SHORT, STOCK_HEADS, bestPlaceTry, carryTwoPicture, factsFirstOn, factsShort, headCropFor, headFitOn, keepTwoPicture, parseFaceBox, placeCarryOn, placeMoment, placeTryLine, postureShort, stockHeadKey, type FaceBox, type PlaceTry } from "./acted-picture";
// THE SEVENTH FILM'S SOUND, REVEAL, PROPS AND FACES (acted-picture.ts): only the written line is heard · the reveal seen from
// behind the two · a held thing keeps its look in its place · a frightened face never grins
import { heldProps, noGrinFor, noGrinOn, parsePropLook, propLookAsk, propLookOn, propNote } from "./acted-picture";
import { feelsFear } from "./acted-grammar";
import { gateMixFilter, levelsOf, namesVoicedSound, revealSpot, revealTowardOn, revealTowardPicture, revealTowardRefs, strayTailCut, towardClipNotes, voiceGate, voiceGateOn } from "./acted-picture";
// (the repair of the same round, 2026-12-02 — acted-picture.ts: the gate only where the take talked on; its edges as written;
//  the story's other people kept whole in a place's facts-first moment; a carried place drawn on the two-shot's own ladder)
import { gateCanMatch, namesSound, splitWhoElse, talksOn } from "./acted-picture";
import { STORY_LAST_MODEL, STORY_MODEL } from "./story-picture";
import { REVEAL_REACT, REVEAL_STAY, revealPart } from "./acted-staging";
import { TAIL_KEEP } from "./clip-trim";
import { withThreadCap } from "./ffmpeg-threads";
import { separateSong } from "./singing-voice.server";
import { thingBound } from "./acted-staging";
import { dressedInWater } from "./story-picture";
// THE EIGHTH FILM'S PICTURES — ROUND 6 (acted-picture.ts, acted-staging.ts): whose face it is, read and logged only · who is
// seen in the frame a take hands on · the sighted one stays put · the hair read close · the figure's portrait on nothing ·
// the sighting keeps its place · each top said one way
import { FACES_BOX_ASK, FACE_SAME_ASK, FACE_TOWARD_BOX_ASK, FIGURE_BOX_ASK, HAIR_CROP_ASK, bothSeen, bustCropOf, faceCropOf, faceSameFilter, faceSameLine, faceSameOn, figureCropOf, figurePlainOn, hairCropDiffs, hairCropOn, hairCropWanted, isFigureRow, keepTwoOn, onPlainBackdrop, pairSides, parseFaceSame, parseFaceTowardBox, parseFacesBox, parseFigureBox, parseHairCrop, parseWhoSeen, sightHoldOn, sightPlaceOn, speakerSeenOn, whoSeenAsk, type WhoSeen } from "./acted-picture";
import { figureGoes, figureHeldUntil, figureKept, figureRoomOf, figureStays, seenThroughDoor, withoutFigure } from "./acted-staging";
import { figureDoes, revealSaidNear } from "./acted-staging"; // (the overfit audit, 2026-12-06 — §4.5)
// (the repair of round 6: each top said one way in a photographed film only; the reveal turned away in its CLIP too)
import { plainSleevesOn } from "./acted-staging";
import { revealFacing, revealFacingOn, type CropRead } from "./acted-picture";
// (…and the writer's half of the round, called here — acted-grammar.ts: whose close-up it is (2), whose words restyle whose
//  hair (4), the stretch alone from its own first moment (6), the script's own figure (7))
import { heldOwnWords, namedFigureOn, reactSubjectOn, restyleScopeOn, soloRunOwn, subjectFirst } from "./acted-grammar";
// (ROUND 6c: a WHERE cut whole, never mid-word — E1, film-length.ts → whereCut; a sighting whose take lost somebody is taken once
//  more, with no end frame, and the better take kept — W7, acted-grammar.ts → sightRetakeOn, sightRetakePick, frameWhole)
import { whereCut } from "./film-length";
import { sightRetakeOn, sightRetakePick } from "./acted-grammar";
// ROUND 11 (acted-grammar.ts): a place's picture is told the clock its insert shows, and that it is the place's only clock
// (placeClockNote — ACTED_CLOCK_SAME); a horror or thriller poster is billed with the film's calm heads (posterCalmFor,
// posterCalmCast — ACTED_POSTER_CALM)
import { placeClockNote, posterCalmCast, posterCalmFor } from "./acted-grammar";
// (…and the poster bills its first POSTER_CAST_MAX — story-poster.ts: the calm heads are looked for only for them)
import { POSTER_CAST_MAX } from "./story-poster";
// ROUND 13 (story-poster.ts → posterHeadFrame): a calm head is framed as a portrait before the poster bills it — its face where a
// portrait's face is, above the words
import { posterHeadFrame } from "./story-poster";
// THE BOARD'S SEEDS (film-seeds.ts — FILM_BOARD_SEEDS): a board's seed job runs THESE steps up to each place's picture and
// stops (`seedsOnly`); a film made from that board takes its pictures and checks each against its script (placeFor, below)
import { OWN_RENDER, drawnAsPrint, enginePlaceWheres, filmBoardSeedsOn, placeKeyOf, placePrint, seedHash, seedPrintsOf, type SeedPrint } from "./film-seeds";
// (round 9 — the cast's own faces in every place's picture: acted-picture.ts M; each place's verdict: film-seeds.ts → PlaceCheck)
import { ANCHOR_FAR_MIN, ANCHOR_HEAD_MIN, STANDS_ANCHOR, anchorFacesOn, anchorMoving, anchorRefs, biggestTry, headShares, headsTooSmall } from "./acted-picture";
import { placeChecksOf, type PlaceCheck } from "./film-seeds";
// ROUND 12 — THE NINTH FILM (acted-grammar.ts, its block "ROUND 12"): the sighting lies in its bed and both look at it
// (sightAsk, FIGURE_BUST_CROP, sightEyesMode — ACTED_SIGHT_POSE, ACTED_SIGHT_EYES; acted-staging.ts → sightEyesTalk,
// sightingBehindPicture, pronounOf; acted-picture.ts → DOOR_SIDE_ASK); alone, she acts inward (soloInward, arrivalOut,
// inwardFixture — ACTED_SOLO_INWARD, ACTED_SOLO_FACES); the two's picture stands where the stretch stands (runStands, RUN_STANDS —
// ACTED_RUN_POSTURE); the opening hold is fitted and alive (openHoldNotes — ACTED_OPEN_HOLD, ACTED_OPEN_CALM)
import { FIGURE_BUST_CROP, RUN_STANDS, arrivalOut, inwardFixture, openHoldNotes, runStands, sightAsk, sightEyesMode, soloFacesOn, soloInward, soloInwardOn } from "./acted-grammar";
import { pronounOf, sightEyesTalk, sightingBehindPicture, smilesIn } from "./acted-staging";
import { DOOR_SIDE_ASK, parseDoorSide } from "./acted-picture";
// (ROUND 12's REPAIR — a posed sighting is read for whether she can be seen (sightSeenOn, sightSeenAsk, parseSightSeen —
// ACTED_SIGHT_SEEN); the reveal in that place never calls her "already standing" (sightPose → revealPicture `awayPosed`))
import { sightPoseOn, sightSeenOn } from "./acted-grammar";
import { sightPose } from "./acted-staging";
import { parseSightSeen, sightSeenAsk } from "./acted-picture";
// ROUND 13 — THE TENTH FILM (acted-grammar.ts, its block "ROUND 13"): a horror line, one positive face (horrorFace, horrorTone,
// faceEyes — ACTED_HORROR_FACE); alone, the hands said where they are and a call said toward the way out (soloCall —
// ACTED_SOLO_HANDS, ACTED_SOLO_CALL); the sighting's eyes land on her (sightGazeOn; acted-staging.ts → sightGazeAt, sightEyesTalk
// `gaze`, drawnTalk `listen`; acted-picture.ts → sightGazeAsk — ACTED_SIGHT_GAZE); a voice after the line in the speaker's own
// pitch is gated (acted-picture.ts → voiceAfterLineRun, STRAY_VOICE — ACTED_STRAY_VOICE)
import { faceEyes, horrorFace, horrorFaceOn, horrorTone, sightGazeOn, soloCall } from "./acted-grammar";
import { sightGazeAt } from "./acted-staging";
// (ROUND 13'S REPAIR — the two reviews: only a LIGHT line is said dry and tired, its still capped — horrorLight, horrorStill — and
//  only where horrorFace itself would say it (never loud — saidLoud); a call alone is never also given horrorFace — callsOut; the
//  sighted one placed once in its clip — sightDoorAt)
import { callsOut, horrorLight, horrorStill, saidLoud } from "./acted-grammar";
import { sightDoorAt } from "./acted-staging";
import { STRAY_VOICE, sightGazeAsk, strayVoiceOn, voiceAfterLineRun } from "./acted-picture";
// ROUND 14 — THE ELEVENTH FILM ("The Woman Who Wouldn't Blink", 2026-12-05 — acted-picture.ts): a spoken two-shot's last frame is
// looked at before it is handed on (handOnSeenOn, handOnRead — ACTED_HANDON_SEEN); the reveal from behind is drawn from a picture
// that shows them both, and its still is read once (revealBacksOn, revealBacksAsk, parseRevealBacks, revealBacksAgain,
// revealBacksKeep, revealBacksSaid — ACTED_REVEAL_BACKS); what a read decided is kept on its shot (shotLookOf, shotLookWith — `look`)
import { handOnRead, handOnSeenOn, parseRevealBacks, revealBacksAgain, revealBacksAsk, revealBacksKeep, revealBacksOn, revealBacksSaid, shotLookOf, shotLookWith, womanAndMan, type CastSex } from "./acted-picture";
// ROUND 14 · S2 — THE SIGHTING WHEN ITS DOOR IS STRAIGHT AHEAD OF THE TWO (the eleventh film's shot 3: the door read MIDDLE, both
// heads drawn twisted round to the lens, the line played to us — ACTED_SIGHT_AHEAD). Its still turns the two to the door, the
// speaker in profile (acted-grammar.ts → sightAheadOn, sightAsk `ahead`; acted-staging.ts → sightAheadFor); it is read once and
// drawn once more at most (acted-picture.ts → sightAheadAsk, sightAheadAgain, sightAheadKeep, sightAheadSaid); the speaker's calm
// head rides along where the draw takes a third picture (sightAheadFaceOn, prOfSex); the kept still is held apart like round
// 12's from-behind picture, and its clip says what it read (sightAheadTold; acted-staging.ts → sightAheadRules)
import { sightAheadOn } from "./acted-grammar";
import { sightAheadFor, sightAheadRules } from "./acted-staging";
import { prOfSex, sightAheadAgain, sightAheadAsk, sightAheadFaceOn, sightAheadKeep, sightAheadSaid, sightAheadTold } from "./acted-picture";
// (THE CALIBRATION OF S2's READ, 2026-12-05: the question asks for the fault itself — is anybody LOOKING BACK AT THE CAMERA — so
//  its answer is read the other way round: parseSightAhead, YES → not turned to the door)
import { parseSightAhead } from "./acted-picture";
// ROUND 14 · S3 — THE TAKE ITSELF (the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05). A held horror line's single is
// looked at for a grin — its seed still first, then the trimmed take, a sheet of its frames — and taken ONCE more with the firm
// face (acted-picture.ts → takeLookFor, takeLookSheets, TAKE_LOOK_ASK, parseTakeLook, takeLookNext, takeLookKeep; acted-grammar.ts
// → firmDeliver — ACTED_TAKE_LOOK); a horror line keeps a held second after its last word (clip-trim.ts → TAIL_KEEP_HELD,
// LEAD_PAD_HELD — ACTED_BREATH); a horror film's voice sentence says the voice, not a mood (acted-grammar.ts → voicePlain —
// ACTED_VOICE_PLAIN). (ACTED_STILL_LEVEL and ACTED_SOLO_STEPS live inside horrorStill and soloInward: no line here names them.)
import { TAKE_LOOK_ASK, parseTakeLook, stillLookAgain, stillLookKeep, stillLookSaid, takeLookFor, takeLookKeep, takeLookMode, takeLookNext, takeLookRead, takeLookRetakes, takeLookSaid, takeLookSheetFilter, takeLookSheets, takeLookTile } from "./acted-picture";
import { firmDeliver, voicePlain, voicePlainOn } from "./acted-grammar";
import { LEAD_PAD_HELD, TAIL_KEEP_HELD, breathOn } from "./clip-trim";
// ROUND 14 · S4 — SMALL THINGS (the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05). The stretch alone is told its
// clothes and looked at for them (acted-grammar.ts → soloWears, soloWearSaid — ACTED_SOLO_WEAR); thin black bars are bars too
// (letterbox.ts, above — ACTED_THIN_BARS); and what the reviews of S2 and S3 asked for, each behind the switch of its piece.
import { soloWearOn, soloWearSaid, soloWears } from "./acted-grammar";
// (…the firm face opens with "is frightened" only where the line's feeling IS fear — acted-grammar.ts → firmAfraid, horrorFaceFirm
//  `afraid`. The second take's own call is pinned word for word (tests/acted-round14-take-look.test.ts), so the shot wraps the
//  delivery under the same name, as it wraps filmSoloPicture: `firmDeliverOf` is the pure one.)
import { firmAfraid } from "./acted-grammar";
// (…a horror line's look is held only where its LAST written word was heard — acted-picture.ts → lineEndHeard; and the one line
//  that says what the trim did with the look is given the real reason beside it — clip-trim.ts → breathWhy. ACTED_BREATH.)
import { lineEndHeard } from "./acted-picture";
import { breathWhy } from "./clip-trim";
// (…and an ahead sighting's third picture — the speaker's calm head — is passed only where the ask sent says whose it is: an ask
//  that gave the clause up to fit goes without it — acted-staging.ts → sightThirdSaid. ACTED_SIGHT_AHEAD / _FACE.)
import { sightThirdSaid } from "./acted-staging";
// ROUND 14 · THE REPAIR (the whole round read as one program, before it was committed): a take's frames are asked within its
// PICTURE's length, never its container's (acted-picture.ts → takeLookWithin — ACTED_TAKE_LOOK). What else the repair changed
// stands where it acts, each under the switch of its piece, marked "THE REPAIR".
import { takeLookWithin } from "./acted-picture";
// ROUND 15 · FALSE DEEDS: a deed word used as a NOUN ("under the humming fluorescent lights") is not a deed — deedOf reads the
// switch itself (acted-staging.ts → deedNounsOn, ACTED_DEED_NOUNS); these say, on the log and the shot's record, what it turned away.
import { deedNounOf, deedNounsOn } from "./acted-staging";
// ROUND 15 · S2 — THE TAKE LOOK READS FRAMES, NOT SHEETS (the twelfth film, "The Pillow's Secret", 2026-12-05: six small faces to
// a sheet passed shot 4's grin and shot 7's smile, and shot 10 — the solo stretch — was never looked at). Each sampled time of a
// take is ONE whole frame at 1280 px, read on Haiku (lookAt) with the calibrated still ask, and so is a seed still; the stretch's
// spoken shots are looked at as singles (acted-picture.ts → takeFramesOn, TAKE_FRAME_ASK, TAKE_FRAME_CUT, takeFramesSaid,
// takeFramesStretch — ACTED_TAKE_FRAMES). The pinned reads of round 14 are left word for word; each says where it now reaches.
import { TAKE_FRAME_ASK, TAKE_FRAME_CUT, TAKE_FRAMES_DRY, takeFramesOn, takeFramesSaid, takeFramesStretch, takeLookTimes } from "./acted-picture";
// (ROUND 15 · S2 — THE REPAIR, the review of S2: a solo stretch shot taken again keeps what its one alone was told — takeFramesAlone)
import { takeFramesAlone } from "./acted-picture";
// ROUND 15 · S3 — THE PLACE'S PICTURE IS LOOKED AT FOR A SMILE (the twelfth film, "The Pillow's Secret", 2026-12-05: its board
// drew the corridor with VALENTINA grinning, and with both grinning, and nothing looked). Each try of a place's picture of the
// two that passed the looks before it is read whole at 1280 px on Haiku (lookAt) with the calibrated still ask; a smile before
// the last try is drawn again; a smile is never traded for a stranger after the tries (acted-picture.ts → placeSmileOn,
// placeSmileFor, PLACE_SMILE_ASK, PLACE_SMILE_TILE, PLACE_NO_SMILE, placeSmileSaid, placeSmileBack — ACTED_PLACE_SMILE); never
// where the place's own words put a smile in it (acted-staging.ts → smileSaid).
import { PLACE_NO_SMILE, PLACE_SMILE_ASK, PLACE_SMILE_TILE, placeSmileBack, placeSmileBackSaid, placeSmileFor, placeSmileOn, placeSmileSaid } from "./acted-picture";
import { smileSaid } from "./acted-staging";
// (…and what it read of the KEPT picture goes on the place's verdict — "yes", "no" or "unread", and how many tries a smile sent
//  back: for an admin's eyes, never the board's badge — film-seeds.ts → PlaceCheck.smile, placeSmileWord)
import { placeSmileWord } from "./film-seeds";
// ROUND 15 · S4 — A PLACE COME BACK TO IS AS THE STORY LEFT IT (the twelfth film, "The Pillow's Secret", 2026-12-05: shot 12 cut
// back to the board's room-nine picture — the old patient in her bed — one shot after VALENTINA had found that bed empty). The
// first shot back is drawn as the story left the place when its words AND its pixels say the figure is gone, and every fallback
// in that visit hands back that picture, never the place's first (acted-staging.ts → figureGoneSince; acted-picture.ts →
// returnStateOn, returnStateFire, returnStatePicture, returnStateKeep, returnStateSaid, figureByLook — ACTED_RETURN_STATE).
import { RETURN_BED_EMPTY, figureByLook, returnStateFire, returnStateKeep, returnStateOn, returnStatePicture, returnStateSaid } from "./acted-picture";
import { figureGoneSince, figureNamedIn } from "./acted-staging";
import { arrivesIn } from "./acted-grammar";
// ROUND 15 · S5 — THE SHOT AFTER A WORDLESS HOLD STARTS WHERE THE HOLD ENDED (the twelfth film, "The Pillow's Secret", 2026-12-05:
// shot 1's take walked the two to the bed and ended with VALENTINA's back to us — and shot 2 opened back at the door, on a picture
// from before the take). A hold whose last frame lost a face hands on a REAL frame of its own take, from its last 1.5 s, read as
// showing both — the take cut there; only then the same instant drawn again, both faces turned in (acted-picture.ts →
// holdHandOnOn, holdBackTimes, holdBackWhyNot, holdPresentAsk, holdPresentRead, holdFacesAsk, holdHandedOn, holdSaid — ACTED_HOLD_HANDON).
import { HOLD_LAST_AT, holdBackTimes, holdBackWhyNot, holdFacesAsk, holdHandOnOn, holdHandedOn, holdPresentAsk, holdPresentRead, holdSaid } from "./acted-picture";
// THE SHOT GATE (the twelfth film, "The Pillow's Secret", 2026-12-05: its shot 12 opened on the board's room-nine picture with the
// patient back in the bed VALENTINA had found empty, shot 2 opened back at the door shot 1 walked away from, shot 5 stood frozen,
// strangers walked through 6 and 9, and 3, 4, 7 and 10 grinned — nothing held a still, an end frame or a take against what the shot
// was ALLOWED to show). Every start still (G1), end frame (G2) and finished take (G3) is now held against the film's continuity
// sheet, and the take the film keeps is audited (G4) (shot-gate.server.ts → makeShotGate; shot-gate.ts → shotGateMode, stillKindOf —
// SHOT_GATE: on unless "off"; "record": read and recorded, nothing changed). The gate owns the retakes when it is on: the take look's
// own retake is read and recorded only (takeLookNextOf, shadowed in the shot as takeLookNext). Off: nothing of it runs.
import { makeShotGate, type ShotGateDeps } from "./shot-gate.server";
import { shotGateMode, stillKindOf } from "./shot-gate";
import { takeLookNext as takeLookNextOf } from "./acted-picture";
// (…and the board's place picture has a CLOSED BACKGROUND — the same film: all four of its strangers stood in a corridor or a
//  doorway running away behind the two, none of the shots framed against a wall had one: acted-grammar.ts → closedBackFor,
//  ACTED_CLOSED_BACK — said with the place's notes where `airSaid` is set)
import { closedBackFor } from "./acted-grammar";
// (THE OVERFIT AUDIT's review, 2026-12-06 — §3.2: a horror place dealt "walk" keeps only "nobody else"; the owner: "millions of
//  films … all realms" — where airSaid is set)
import { closedBackWalk } from "./acted-grammar";
// (THE OVERFIT AUDIT's review, 2026-12-06 — §4.5: a Fantasy or Sci-Fi picture whose words name a glow is never told "nothing glows";
//  the owner: "millions of films … all realms" — every place picture and insert, as the clip already was)
import { glowAllowed } from "./acted-staging";
// ROUND 15 · S6 — HORROR LINES WITH SILENCE IN THEM (the twelfth film, "The Pillow's Secret", 2026-12-05: every line said at 4.2–4.7
// words a second, and shot 12's "barely a whisper, dread rising" spoken in full voice). A horror line on Kling 3 is told to begin
// right away and say it LOW and SLOW — or to WHISPER it, where its writer's tone says so — with a silent breath between its
// sentences; it is given the seconds that takes, and its trim keeps that breath (acted-slow.ts → slowLinesOn, slowAsk, slowFits,
// slowTakeSeconds, slowHeardSeconds, slowTalk, slowFitPick, slowRegister, slowSaid, slowPaceSaid — ACTED_SLOW_LINES,
// ACTED_HUSHED_LINES; clip-trim.ts → slowPauseCut, paceOf — ACTED_SLOW_PAUSE). The pinned calls — the take's seconds, both fits,
// the three trims — are left word for word: the shot wraps the pure ones under their own names, as it wraps firmDeliver.
import { slowAsk, slowFitPick, slowFits, slowHeardSeconds, slowLinesOn, slowPaceSaid, slowRegister, slowSaid, slowTakeSeconds, slowTalk } from "./acted-slow";
import { paceOf, slowPauseCut, slowPauseOn } from "./clip-trim";
const firmDeliverOf = firmDeliver;
// (ROUND 15 · S6 — the pure ones, under the names the shot's own wrappers take: acted-slow.ts)
const meterSecondsOf = clipSecondsFor;
const heardSecondsOf = heardSeconds;
const fitSpokenOf = fitSpoken;
const trimClipOf = trimClip;
// OUR ACTORS, HANDED TO KLING AS ELEMENTS (2026-12-06 — take-elements.ts, take-elements.server.ts; ACTED_ELEMENTS,
// ACTED_ELEMENT_VOICES). The owner: "Build actors into the engine, fix it properly … Keep in mind we already have a cast section
// and 3D picture model of each avatar with voice also." Kling was handed the still and the words, never the actor, and inside a
// take the face drifted off the still (the thirteenth film's shot 6: Facenet 0.52–0.76 against VALENTINA's portrait). Handed her
// pictures as @Element1 on the bench it held (0.39–0.45), at the same price. Each take of a photographed acted film now asks
// fal's Omni reference endpoint FIRST with the stock actors it shows — named outside the spoken line, the one person of a
// one-person shot, never anyone seen from behind — with their pictures and their bound voice (never over a voice the maker
// chose), and anything wrong makes it exactly as today (klingDialogueClip). The film's cast reaches the take through a context its takes are asked in: the
// pinned take calls are left word for word and reach the film's own wrapper under the module function's name (generateTestMovie).
import { takeCastOf } from "./take-elements";
import { elementsTake, takeCastRun, withTakeCast } from "./take-elements.server";
import { horrorEventTake } from "./acted-event-take.server";
import { creatureActsIn } from "./acted-event-take";
const dialogueClipOf = dialogueClip;

const RENDERS = () => path.join(process.cwd(), "data", "renders");
/** WHERE A STOCK PORTRAIT'S HEAD IS (acted-picture.ts → FACE_BOX_ASK), read once per process for a portrait that is not
 *  measured — null: it could not be read (the fixed cut; read again next time). */
const faceBoxCache = new Map<string, FaceBox>();
/** WHAT A PORTRAIT'S FACE IS (acted-grammar.ts → identityAsk), by the portrait's address ("#head": its head crop) — read
 *  once per process: a stock portrait never changes. A portrait that could not be read is not kept (read again next time). */
const identityHeldCache = new Map<string, IdentityRead>();
/** the reads are asked of the model the look against the portrait is asked of (characterIsIn) — the model they were tried on */
const IDENTITY_READ_MODEL = "claude-sonnet-4-6";
const VEO_POLL_MS = 10 * 60_000;
// FULL Veo-3 (not the "fast" tier) for the Test Movie: better multi-speaker
// dialogue, lip-sync and VOICE consistency. Film is free during build, so we
// trade cost/time for quality here. fal veo3.1 → Replicate google/veo-3 fallback.
const FAL_VEO = "fal-ai/veo3.1/image-to-video";
const REP_VEO = "google/veo-3";

/** Parse a caption into ordered { speaker, line } turns. A shot is normally ONE
 *  speaker ("NAME: the line"), but this stays robust if the writer runs extra
 *  turns together ("MARA: ...I know it.ELI: Careful...") — the editable field is a
 *  single-line <input> that strips newlines, so we split on the speaker LABELS (a
 *  capitalized name + colon), not on newlines. The caller takes the first speaker
 *  and joins the lines, so a clip always voices a single character. */
export function splitExchange(caption: string): Array<{ speaker: string; line: string }> {
  const c = (caption || "").replace(/\s+/g, " ").trim();
  if (!c) return [{ speaker: "", line: "" }];
  // A speaker label = one capitalized word (any script) + colon. Single-word +
  // uppercase-start avoids matching dialogue clauses (which have spaces/no colon).
  const re = /(\p{Lu}[\p{L}'’-]{1,20})(?: \p{Lu}\.?)?:/gu;
  const marks: Array<{ name: string; idx: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(c)) !== null) marks.push({ name: m[1], idx: m.index, end: re.lastIndex });
  if (!marks.length) return [{ speaker: "", line: c }];
  const turns: Array<{ speaker: string; line: string }> = [];
  for (let k = 0; k < marks.length; k++) {
    const line = c.slice(marks[k].end, k + 1 < marks.length ? marks[k + 1].idx : c.length).trim();
    if (line) turns.push({ speaker: marks[k].name.trim(), line });
  }
  return turns.length ? turns : [{ speaker: "", line: c }];
}

/* A JOB THAT IS WORKING SAYS SO — AT EVERY REAL STEP, NEVER ON A TIMER (2026-11-25, films up to five minutes).
 * The worker's reaper took a job nobody had touched for 25 minutes to be dead, handed it back to the line, and
 * another run then starts it again beside the first (job-queue.server.ts → reclaimOrphanJobs; what "touches" a job
 * is any checkpoint it writes). A six-shot film checkpoints after every shot, three minutes apart. But one shot can
 * honestly take longer than that ceiling: each host a take is tried on is waited for up to ten minutes, and there
 * are four hosts and three tries. In a film of six shots that was rare; in one of fifty-two it is an ordinary
 * Tuesday. So the film says it is alive whenever something REAL has just happened inside a shot — a host gave up,
 * a try failed, the take came back — and the longest it is ever silent is one wait on one host. A film that is
 * truly dead says nothing (its process is gone), and so does one stuck on an answer that never comes: both are
 * still taken back, as they must be. `alive` is that word; it never costs a shot.
 * (Since 2026-11-25 the worker itself also writes the row of every job it runs once a minute — job-beat.ts — so
 *  the reaper's ceiling is five minutes; a dead film is taken back five minutes after its process is gone, and one
 *  stuck on an answer that never comes once its lane's hold has run out — the worker's beat ending with it — and its
 *  row has then gone twenty-five minutes unwritten, as before: job-beat.ts → OVERRAN_STUCK_MS.) */
const say = async (alive?: () => unknown): Promise<void> => { try { await alive?.(); } catch { /* a beat that fails is skipped */ } };

/** A Veo clip where the characters SPEAK an exchange (audio on). FULL Veo-3:
 *  fal veo3.1 → Replicate google/veo-3 fallback. Returns the clip URL. */
async function veoDialogueClip(seedAbs: string, prompt: string, stage: string, aspect: "9:16" | "16:9" | "1:1" = "9:16", alive?: () => unknown): Promise<string> {
  if (falEnabled()) {
    try {
      // fal Veo inherits the start image's aspect, so the seed shape carries the frame.
      const rid = await falVideoSubmit(FAL_VEO, { startImage: seedAbs, prompt, generateAudio: true });
      return await falVideoPoll(FAL_VEO, rid, VEO_POLL_MS);
    } catch (e) {
      console.error(`[testmovie] fal veo failed, trying Replicate: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
      await say(alive);
    }
  }
  const id = await repCreate(REP_VEO, { prompt, image: seedAbs, aspect_ratio: aspect, generate_audio: true });
  return await repPoll(id, VEO_POLL_MS, stage);
}

// Kling 3 Omni — the CHEAPER native-dialogue renderer, wired as a SWAPPABLE engine so
// the merchant can run the IDENTICAL pipeline (same seed, chain, re-anchor, tone prompt,
// assembly) on a different model and A/B the quality-per-dollar. 10s holds lip-sync
// better than 15s. Replicate kwaivgi/kling-v3-omni (pro) → fal kling-video/v3/pro fallback.
const FAL_KLING3 = "fal-ai/kling-video/v3/pro/image-to-video";
const REP_KLING3 = "kwaivgi/kling-v3-omni-video";
const KLING_DUR = 10;
// The SAME Kling 3 Omni model on fal, where it is called "O3". Read off the providers' own pages
// 2026-11-18, per second of video with audio: Replicate pro $0.28 · fal O3 pro $0.14 · fal O3 standard
// (720p) $0.112. Replicate is 95% of what an acted film costs us, so the host is the biggest money lever
// in Movie Maker — and it is the owner's call by ear, not a silent swap (see filmKlingHost).
const FAL_KLING3_OMNI = "fal-ai/kling-video/o3/pro/image-to-video";
const FAL_KLING3_OMNI_STD = "fal-ai/kling-video/o3/standard/image-to-video";
/** Where a Kling 3 Omni dialogue shot is rendered. */
export type KlingHost = "replicate" | "fal" | "fal-std";
export const KLING_HOST_LABEL: Record<KlingHost, string> = {
  replicate: "Replicate · Kling 3 Omni pro ($0.28/s)",
  fal: "fal · Kling 3 Omni pro ($0.14/s)",
  "fal-std": "fal · Kling 3 Omni standard ($0.112/s)",
};
/** The host acted films render on: fal "standard" — the same Kling 3 Omni, 720p (films are cut at 720p
 *  anyway), $0.112/s, 60% under Replicate. The owner picked it by ear on 2026-11-19 from one shot rendered
 *  on all three hosts ("C sounded the best"), and a whole film re-made on it then spoke every scripted word
 *  with no extras, kept each voice where it belongs (girl 222–246 Hz, old man 111 Hz), levelled the same
 *  and cut a little smoother than Replicate's (SSIM 0.967 / 0.924 against 0.947 / 0.910).
 *  FILM_KLING_HOST=replicate (or fal, for fal's pro tier) moves every film back; whichever host leads, the
 *  others stay behind it as the fallback. */
/*  …and fal's PRO tier since 2026-11-25: the same Kling 3 Omni at 1080p for $0.14/s (standard is 720p) — the owner,
 *  of the films' "rough" look: "yes obviously upgrade the best image possible". FILM_KLING_HOST=fal-std moves every
 *  film back to the standard tier he picked by ear; standard is still the pro tier's first fallback. */
export function filmKlingHost(): KlingHost {
  const v = (process.env.FILM_KLING_HOST || "").trim().toLowerCase();
  return v === "replicate" ? "replicate" : v === "fal-std" ? "fal-std" : "fal";
}

/** A Kling 3 Omni dialogue clip (native lip-synced audio) — byte-for-byte the same role
 *  as veoDialogueClip, only the renderer differs. Returns the clip URL.
 *
 *  The host comes from filmKlingHost() (fal standard since the owner's pick). History: fal's Kling 3 Pro
 *  — a DIFFERENT model — was once listed first and refused every shot (the prompt was over its 2,500-
 *  character cap), so every approved film really came from Replicate's Kling 3 Omni; the same Omni model
 *  on fal ("O3") was then A/B'd by ear before it was allowed to lead. On Replicate `mode` stays pinned to
 *  the default the approved films used, so a provider-side default change can't alter the look. */
/*  THE FRAME A SHOT ENDS ON (`endImage`, 2026-11-25 — stream S12, place-state.ts): a shot whose scene shuts a door ends on
 *  the picture of it shut. Kling 3 Omni takes one on both hosts — fal's O3 `end_image_url` (fal-video-body.ts) and
 *  Replicate's `end_image` ("Last frame image. Requires start_image.", read from its input schema the same day); fal's
 *  Kling 3 Pro, the last resort, is not sent one (a different model: the shot is made as it was). */
async function klingDialogueClip(seedAbs: string, rawPrompt: string, stage: string, durationSec = KLING_DUR, host: KlingHost = filmKlingHost(), alive?: () => unknown, endImage?: string): Promise<string> {
  // (A SHOT NOBODY SPEAKS IN may be shorter or longer than a line's take — a 3-second insert, a 12-second hold: THE
  //  FILM'S GRAMMAR, acted-grammar.ts. Read off the prompt, as every kind of shot is, so a re-roll asks for the same
  //  length; this engine makes any whole second from 3 to 15. A spoken shot is 5 to 10, as it always was — and with
  //  ACTED_GRAMMAR=off so is a wordless one.)
  const quiet = grammarOn() && clipSilent(rawPrompt);
  const dur = quiet ? Math.max(3, Math.min(12, Math.round(durationSec) || 5)) : Math.max(5, Math.min(KLING_DUR, Math.round(durationSec) || KLING_DUR));
  const prompt = clampKlingPrompt(rawPrompt);
  const viaReplicate = async () => {
    const id = await repCreate(REP_KLING3, { prompt, start_image: seedAbs, ...(endImage ? { end_image: endImage } : {}), generate_audio: true, duration: dur, mode: "pro" });
    return await repPoll(id, VEO_POLL_MS, stage);
  };
  const viaFal = async (model: string) => {
    const rid = await falVideoSubmit(model, { startImage: seedAbs, prompt, generateAudio: true, durationSec: dur, ...(endImage ? { endImage } : {}) });
    return await falVideoPoll(model, rid, VEO_POLL_MS);
  };
  // OUR ACTORS AS ELEMENTS, FIRST (2026-12-06 — take-elements.server.ts → elementsTake). In an acted film's take, the stock actors
  // its prompt names are handed to fal's Omni reference endpoint for this host (pro or standard; Replicate has none) with their
  // pictures and their bound voice, from the same still, to the same end frame, for the same seconds. Nobody to hand over, the
  // switch off, refused, failed or timed out: nothing comes back, and the take is made below by today's hosts in today's order.
  const withCast = await elementsTake({ host, seed: seedAbs, prompt, dur, endImage, stage, alive, wait: VEO_POLL_MS }); if (withCast) return withCast;
  // The picked host first; then the SAME model elsewhere, cheapest first; fal's Kling 3 Pro (a different
  // model) only as the last resort, as before. A refused or failed render is not billed, so a fallback
  // never pays twice for one shot.
  const order: Array<{ name: string; fal: boolean; run: () => Promise<string> }> = host === "replicate"
    ? [
        { name: "replicate kling 3 omni", fal: false, run: viaReplicate },
        { name: "fal kling 3 omni", fal: true, run: () => viaFal(FAL_KLING3_OMNI) },
        { name: "fal kling 3 pro", fal: true, run: () => viaFal(FAL_KLING3) },
      ]
    : host === "fal-std"
    ? [
        { name: "fal kling 3 omni standard", fal: true, run: () => viaFal(FAL_KLING3_OMNI_STD) },
        // the same model's pro tier on fal is still half of Replicate's price
        { name: "fal kling 3 omni", fal: true, run: () => viaFal(FAL_KLING3_OMNI) },
        { name: "replicate kling 3 omni", fal: false, run: viaReplicate },
        { name: "fal kling 3 pro", fal: true, run: () => viaFal(FAL_KLING3) },
      ]
    : [
        { name: "fal kling 3 omni", fal: true, run: () => viaFal(FAL_KLING3_OMNI) },
        // (the same model's standard tier on fal next — 720p, but the same film, and the cheapest)
        { name: "fal kling 3 omni standard", fal: true, run: () => viaFal(FAL_KLING3_OMNI_STD) },
        { name: "replicate kling 3 omni", fal: false, run: viaReplicate },
        { name: "fal kling 3 pro", fal: true, run: () => viaFal(FAL_KLING3) },
      ];
  let lastErr: unknown = new Error("[testmovie] no Kling host is configured");
  for (const step of order) {
    if (step.fal && !falEnabled()) continue;
    if (endImage && step.name === "fal kling 3 pro") console.log(`[testmovie] ${stage}: fal kling 3 pro takes no end frame — this take ends where the engine ends it`);
    try { return await step.run(); }
    catch (e) {
      lastErr = e;
      console.error(`[testmovie] ${step.name} failed (${stage}): ${e instanceof Error ? e.message.slice(0, 360) : e}`);
      // (a host gave up — after as long as ten minutes: the film is still at work, and says so)
      await say(alive);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

/** Route a dialogue clip to the chosen engine — the ONE line that differs between the
 *  identical Veo and Kling pipelines. */
async function dialogueClip(engine: string, seedAbs: string, prompt: string, stage: string, durationSec?: number, aspect?: "9:16" | "16:9" | "1:1", host?: KlingHost, alive?: () => unknown, endImage?: string): Promise<string> {
  // (the frame a shot ends on — Kling only: S12, klingDialogueClip)
  if (endImage && engine !== "kling3") console.log(`[testmovie] ${stage}: Veo takes no end frame — the take ends where the engine ends it`);
  // Only Kling takes a per-clip length; Veo keeps its native clip. Kling inherits the seed's
  // aspect (the seed is rendered at the chosen ratio); Veo-Replicate takes it explicitly.
  // RETRY the whole render a few times: each clip already falls back fal→Replicate, but when
  // BOTH hiccup on the same beat (a transient provider blip) the clip throws — and that single
  // failure used to nuke a multi-minute film that had already rendered every other beat. A
  // couple of fresh attempts clears a transient blip; a truly broken beat still surfaces.
  // (A CHEAPER ENGINE ON TRIAL — fal-video-body.ts → TRIAL_DIALOGUE_ENGINES: the same picture, the same words, cut to
  //  the engine's own prompt length. A shot it refuses is made on Kling, so the film still finishes; the log says so.)
  const trial = TRIAL_DIALOGUE_ENGINES[trialEngineOf(engine.replace(/^trial:/, ""))];
  if (engine.startsWith("trial:") && trial && falEnabled()) {
    try {
      const rid = await falVideoSubmit(trial.model, { startImage: seedAbs, prompt: clampKlingPrompt(prompt, trial.promptMax), generateAudio: true, durationSec, aspect, ...(endImage ? { endImage } : {}) });
      const url = await falVideoPoll(trial.model, rid, VEO_POLL_MS);
      console.log(`[testmovie] ${stage}: made on ${trial.name}`);
      return url;
    } catch (e) {
      console.error(`[testmovie] ${stage}: ${trial.name} failed — this shot is made on Kling: ${e instanceof Error ? e.message.slice(0, 240) : e}`);
      await say(alive);
    }
  }
  if (engine.startsWith("trial:")) engine = "kling3";
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return engine === "kling3"
        ? await klingDialogueClip(seedAbs, prompt, stage, durationSec, host, alive, endImage)
        : await veoDialogueClip(seedAbs, prompt, stage, aspect, alive);
    } catch (e) {
      lastErr = e;
      console.error(`[testmovie] clip ${stage} attempt ${attempt + 1}/3 failed: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
      await say(alive);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`[testmovie] clip ${stage} failed after retries`);
}

/** Render ONE dialogue clip end-to-end (render + download + head/tail + interior-pause trims)
 *  → a local file path. The render loop does this inline; the SECTION EDITOR's regenerate
 *  reuses it to re-roll a single shot from its stored seed + prompt. `last` = the film's final
 *  shot, which keeps a beat of quiet after its line exactly as in the first render.
 *  WHAT KIND OF SHOT IT WAS is read off the prompt it was made from (acted-staging.ts), so a re-rolled
 *  shot is trimmed exactly as its first take was: one nobody speaks in is kept whole (clipSilent), one that
 *  opens on a sound keeps its head (clipHearsFirst), one in which something is done keeps its pause
 *  (clipMoves). Its length is the stored one (`durSec`): a wordless shot's SILENT_SHOT_SECONDS, a sound
 *  shot's heardSeconds — never re-measured from a line it does not have.
 *  …and a shot that CHANGED its place (S12, place-state.ts) is rolled again ending on the picture of the change it was
 *  made with (`opts.endImage` — the piece's shot.end), and keeps its tail as its first take did (clipEndsOnChange).
 *  (A re-rolled shot is not told its line — this export is not handed it — so it is neither ended with its line nor gated:
 *  ACTED_VOICE_GATE's two steps are the first render's only. The gap is known: a stray can come back on a re-roll.) */
export async function renderDialogueClipTo(engine: "veo" | "kling3", seedAbs: string, prompt: string, durSec: number, aspect: "9:16" | "16:9" | "1:1", stage: string, chained = false, host?: KlingHost, opts: { last?: boolean; endImage?: string } = {}): Promise<string> {
  const clipUrl = await dialogueClip(engine, seedAbs, prompt, stage, durSec, aspect, host, undefined, opts.endImage);
  const rawPath = path.join(RENDERS(), `tm-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp4`);
  await download(clipUrl, rawPath);
  if (!(fs.existsSync(rawPath) && ffprobeDuration(rawPath) > 1)) throw new Error("[regen] clip did not download");
  return trimClip(rawPath, { chained, last: !!opts.last, moves: clipMoves(prompt), silent: clipSilent(prompt), keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt) });
}

/** What a rendered take SAYS, word by word with times — heard by whisperx (it hears the language too), so
 *  the trims below cut on the line itself rather than guessing from silence. Null when it can't be heard
 *  in time (the trims then fall back to silence, exactly as before); a third of a cent a take. */
async function heardWords(clipPath: string): Promise<TimedWord[] | null> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  if (!base || !process.env.REPLICATE_API_TOKEN) return null;
  try {
    const words = wordsFromWhisperx(await repPoll(await createWhisperx(`${base}/renders/${path.basename(clipPath)}`, null), 45_000, "clip-words"));
    return words.length >= 2 ? words : null;
  } catch (e) {
    console.error(`[testmovie] words not heard — trimming on silence: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
    return null;
  }
}

/** ROUND 13 — A VOICE AFTER THE LINE (acted-picture.ts → voiceAfterLine; ACTED_STRAY_VOICE): the tenth film's shot 8 said "What?"
 *  in her own voice 1.1 s after its line, and the word timer wrote no word for it — so the take was never gated. Read on the take's
 *  own 16 kHz sound — for every spoken take, the last and one that keeps its tail too: is a voice in the speaker's own pitch heard
 *  after the line can end? Then `talked.voice` is set (gateAt then takes out a stray as short as STRAY_VOICE.floor). Never throws;
 *  the switch off: false, nothing read. */
function voiceRanOn(pcmOf: () => Buffer | null, words: TimedWord[], line: string, talked: { on: boolean; voice?: boolean }): boolean {
  if (!strayVoiceOn()) return false;
  try {
    // (the repair — the render review: the take is decoded ONCE, here and for strayTailCut — trimClip's `pcmOf`)
    const pcm = pcmOf();
    if (!pcm) return false;
    const heard = (words as Array<TimedWord & { word?: string }>).map((w) => ({ word: String(w.word || ""), start: w.start, end: w.end }));
    const run = voiceAfterLineRun({ words: heard, line, pcm });
    if (!run) return false;
    talked.voice = true;
    console.log(`[testmovie] a take's voice runs on after its line, no word written for it — ${run.start.toFixed(2)}–${run.end.toFixed(2)} s at ${Math.round(run.lo)}–${Math.round(run.hi)} Hz (the line at ${Math.round(run.lineHz)} Hz): its vocal will be gated to the written line`);
    return true;
  } catch { return false; }
}

/** ROUND 14 · S3 — A HORROR LINE IS GIVEN A SECOND OF HELD LOOK (ACTED_BREATH; clip-trim.ts → TAIL_KEEP_HELD, LEAD_PAD_HELD). The
 *  eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05, came out 58 s where 75 were asked: every spoken take was cut 0.12 s
 *  before its first word and 0.45 s after its last. The film asks the trim to hold the look of this take — said on the one
 *  thing of the shot its trim is already handed, `talked` (the lines that call trimClip are pinned word for word by the tests of
 *  rounds 2, 6c and 9, and are left as they are): `breath` goes IN here; trimClip answers `held` when the take was trimmed so. */
const holdBreath = (talked: { on: boolean; breath?: boolean }): void => { talked.breath = true; };
/** A raw take → the clip that goes in the film: dead air off both ends, then the one long mid-line pause
 *  taken down to a beat — both decided on the heard words where they come back. */
async function trimClip(rawPath: string, opts: { chained: boolean; last: boolean; /** something is DONE in this shot (acted-staging.ts → clipMoves) */ moves?: boolean; /** nobody speaks in this shot (acted-staging.ts → clipSilent) */ silent?: boolean; /** the shot OPENS ON A SOUND (acted-staging.ts → clipHearsFirst) */ keepHead?: boolean; /** the shot ENDS ON A CHANGE of its place (place-state.ts → clipEndsOnChange) */ keepTail?: boolean; /** the WRITTEN line(s) of the shot — the take ends with them (acted-picture.ts → strayTailCut) */ line?: string; /** the shot's own words name a sound that is not a voice (acted-picture.ts → namesSound): its tail is cut on heard words only */ sounds?: boolean; /** SET here when the take talked on after its line (acted-picture.ts → talksOn): only such a take has its vocal gated (gateAt) — `voice`: SET when only its sound said so (ROUND 13, voiceRanOn) — `breath`: handed IN by a horror film (ROUND 14, holdBreath — ACTED_BREATH): a take that did not talk on keeps a held second after its line; `held`: SET here when it was trimmed so */ talked?: { on: boolean; voice?: boolean; breath?: boolean; held?: boolean } }): Promise<string> {
  // A SHOT NOBODY SPEAKS IN IS KEPT WHOLE. Every trim below looks for where the SPEECH starts and stops: the
  // listen (there are no words to hear), the lead-in before "the first word" (cut, or played fast), the tail
  // after "the last word", the hold after a last line, the pause in the middle of a line. With no line, the
  // first sound in the take would pass for its first word — and the quiet before the thing moves, which is
  // the shot, would be cut away.
  if (opts.silent) return rawPath;
  const words = await heardWords(rawPath);
  // THE TAKE ENDS WITH ITS LINE (acted-picture.ts → strayTailCut — the seventh film's shot 3 talked on for 1.2 s after its
  // line, words nobody wrote): where the take plainly goes on talking after its written line, it is ended a breath after
  // the line, so no mouth moves to words that are not there. Never a take that ends on a change of its place, nor the
  // film's last shot (it holds a beat). ACTED_VOICE_GATE=off: the tail is found as before.
  let endCap: number | undefined;
  // (the take's sound at 16 kHz, decoded once when first asked for — by voiceRanOn and strayTailCut both: the render review of
  //  round 13. null — the decode failed)
  let pcmGot: Buffer | null | undefined;
  const pcmOf = (): Buffer | null => {
    if (pcmGot !== undefined) return pcmGot;
    try {
      const r = spawnSync("ffmpeg", withThreadCap(["-v", "error", "-i", rawPath, "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"]), { maxBuffer: 1 << 27, timeout: 60_000 });
      pcmGot = r.status === 0 && r.stdout ? r.stdout : null;
    } catch { pcmGot = null; }
    return pcmGot;
  };
  // (…and whether it talked on at all, the last shot and a shot that keeps its tail too: only such a take has its vocal
  //  gated later — gateAt; a take with nothing after its line keeps its own breaths, and is not split for nothing)
  // (ROUND 13 — …or, with no word written for it, its own SOUND says a voice in the speaker's pitch ran on after the line: the tenth
  //  film's "What?" — voiceRanOn, below. Never ended early for it: only gated. ACTED_STRAY_VOICE=off: the words alone, as before.)
  if (voiceGateOn() && opts.line && words && opts.talked) opts.talked.on = talksOn((words as Array<TimedWord & { word?: string }>).map((w) => ({ word: String(w.word || ""), start: w.start, end: w.end })), opts.line) || voiceRanOn(pcmOf, words, opts.line, opts.talked);
  if (voiceGateOn() && opts.line && words && !opts.keepTail && !opts.last) {
    try {
      const pcm = pcmOf();
      const levels = pcm ? levelsOf(pcm) : [];
      const heard = (words as Array<TimedWord & { word?: string }>).map((w) => ({ word: String(w.word || ""), start: w.start, end: w.end }));
      const cut = levels.length ? strayTailCut({ words: heard, line: opts.line, levels, dur: ffprobeDuration(rawPath), sound: !!opts.sounds }) : null;
      if (cut != null) { endCap = cut + TAIL_KEEP; console.log(`[testmovie] a take talked on after its line — it ends at ${endCap.toFixed(2)} s, a breath after the line (the line's last word heard at ${cut.toFixed(2)} s)`); }
    } catch { /* the tail is found as before */ }
  }
  // ROUND 14 · S3 — A HORROR LINE IS GIVEN A SECOND OF HELD LOOK (ACTED_BREATH — holdBreath, above; clip-trim.ts). Only a take the
  // film asked it of (`talked.breath`: a horror film's spoken take), only one that was HEARD not to talk on after its line — its
  // words came back, the line was matched, and neither the words nor the sound ran on (`talked.on`, set just above; a take
  // that did is ended a breath after its line and gated, as before) — and never the film's last shot, which holds its own
  // beat. The look that is already in the take is kept: no frame is frozen or repeated. Not asked, or the switch off: nothing
  // here is set and the take is trimmed as before.
  // (ROUND 14 · S4 — the review of S3: `talked.on` false is ALSO what a take answers whose line's ending was never heard as written
  //  — talksOn is null there: a last word the timer spelled its own way, words that are not this line — and "did not talk on" was
  //  taken from it: the take was held a second past a last word nobody timed. Only where the line's LAST written word was heard
  //  (acted-picture.ts → lineEndHeard, the stray-voice code's own test): else the film's ask is taken back here, and the shot's
  //  line says why — `unheard`. The pinned line below is left as it is.)
  if (opts.talked?.breath === true && !opts.talked.on && voiceGateOn() && opts.line && words && !lineEndHeard((words as Array<TimedWord & { word?: string }>).map((w) => ({ word: String(w.word || ""), start: w.start, end: w.end })), opts.line)) {
    opts.talked.breath = false;
    Object.assign(opts.talked, { unheard: true });
  }
  const held = opts.talked?.breath === true && !opts.talked.on && !opts.last && voiceGateOn() && !!opts.line && !!words && endCap == null;
  if (held && opts.talked) opts.talked.held = true;
  // ROUND 15 · S6 — A SLOW HORROR LINE'S PACE, AS HEARD (clip-trim.ts → paceOf; the twelfth film's lines ran at 4.2–4.7 words a
  // second): `slow` is handed in only for a horror line the film told to say it low and slow (ACTED_SLOW_LINES — the shot's own
  // trimClip, which wraps this one). Its heard words, their span, their rate and its longest pause go back on `talked`, for the
  // shot's one line and its record. Not handed in: nothing here.
  if (opts.talked && "slow" in opts.talked && opts.talked.slow === true && words) Object.assign(opts.talked, { pace: paceOf(words) });
  // (a shot that OPENS ON A SOUND keeps everything before its first word: that is where the sound is. Cut,
  //  the knock is gone; played fast, three slow knocks become three quick ones — the owner's "knocking fast")
  const t = await trimTrailingSilence(rawPath, { ...opts, words, ...(endCap != null ? { endCap } : {}), ...(held ? { held: true } : {}) });
  // (a shot that ENDS ON A CHANGE of its place — the door zipped shut, its last frame the picture of it shut — keeps its
  //  tail, and its middle too: the change is done in the seconds after the line, and the next shot grows out of its last
  //  frame. Cut on the line, the door was still open — S12, place-state.ts)
  if (opts.keepTail) return t.path;
  // A shot in which something HAPPENS keeps its mid-line pause. Taking a pause out of the middle of a take
  // cannot be seen while two people stand still — which is what every shot was when that cut was written;
  // with a door being pulled open, or the two of them walking, it would make them jump.
  if (opts.moves) return t.path;
  const moved = words ? words.map((w) => ({ start: w.start - t.shift, end: w.end - t.shift })).filter((w) => w.end > 0 && (endCap == null || w.start < endCap - t.shift)) : null;
  // (ROUND 15 · S6 — …and a slow line keeps the silent breath between its sentences it was told to leave: a pause up to
  //  SLOW_PAUSE_MOST stays whole, a longer one is cut to SLOW_PAUSE_KEEP — never the 0.34 s below (clip-trim.ts → slowPauseCut).
  //  ACTED_SLOW_PAUSE=off, or not a slow line: cut as before.)
  if (opts.talked && "slow" in opts.talked && opts.talked.slow === true && slowPauseOn()) return collapseInteriorPause(t.path, moved, slowPauseCut);
  return collapseInteriorPause(t.path, moved);
}

/** ONLY THE WRITTEN LINE IS HEARD (acted-picture.ts → voiceGate; the seventh film's "Let it out, the Keralipa." — nobody wrote
 *  it). The take's sound is split as the cast-voice step splits it (the vocal, and everything else); the vocal's words are
 *  heard (whisperx) and matched to `line`, and the vocal is kept only where that line is spoken — silenced, with short fades,
 *  before and after it — then laid back over everything else, the picture stream-copied, the clip exactly as long. `line` ""
 *  = a shot nobody speaks in: its vocal goes entirely. Returns a NEW clip (`tmg-…`), or the clip as it was when there is
 *  nothing stray in it, the line's words were not heard, or anything fails (the take keeps its sound, as before). */
async function gateClipVoice(clipPath: string, line: string, base: string, tag: string, /** the least stray worth a gate (ROUND 13: a take flagged by its sound alone — voiceRanOn — STRAY_VOICE.floor: the tenth film's syllable was 0.25 s) */ floor = 0.2): Promise<string> {
  if (!base || !process.env.REPLICATE_API_TOKEN) return clipPath;
  const id = `${Date.now()}-${crypto.randomBytes(5).toString("hex")}`;
  const src = path.join(RENDERS(), `vgsrc-${id}.mp3`);
  const said = path.join(RENDERS(), `vgsaid-${id}.mp3`);
  const rest = path.join(RENDERS(), `vgrest-${id}.mp3`);
  try {
    const ex = await runFfmpeg(["-y", "-i", clipPath, "-vn", "-c:a", "libmp3lame", "-q:a", "2", src]);
    if (ex.status !== 0 || !fs.existsSync(src) || fs.statSync(src).size < 2_000) return clipPath;
    const { vocals, music } = await separateSong(`${base}/renders/${path.basename(src)}`);
    await Promise.all([download(vocals, said), download(music, rest)]);
    if (!fs.existsSync(said) || !fs.existsSync(rest)) return clipPath;
    const pcm = spawnSync("ffmpeg", withThreadCap(["-v", "error", "-i", said, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"]), { maxBuffer: 1 << 27, timeout: 60_000 });
    const levels = pcm.status === 0 && pcm.stdout ? levelsOf(pcm.stdout) : [];
    if (!levels.length) return clipPath;
    // (the vocal's own words — a shot nobody speaks in needs none: all of its vocal goes)
    const words = line ? wordsFromWhisperx(await repPoll(await createWhisperx(vocals, null), 45_000, "gate-words")) : [];
    const seconds = ffprobeDuration(clipPath);
    const gate = voiceGate({ words, line, levels, dur: seconds });
    if (!gate) { console.log(`[testmovie] ${tag}: the line's words were not heard in its vocal — the vocal is kept whole`); return clipPath; }
    if (gate.stray < floor) return clipPath;
    const out = path.join(RENDERS(), `tmg-${id}.mp4`);
    // (the two parts pulled back onto the picture's time — the split hands them back 25 ms late, the limiter adds 5 — and
    //  freed of the split's steady offset: acted-picture.ts → gateMixFilter)
    const mux = await runFfmpeg(["-y", "-i", clipPath, "-i", said, "-i", rest, "-filter_complex",
      gateMixFilter(gate.spans),
      "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", seconds.toFixed(3), "-movflags", "+faststart", out]);
    if (mux.status !== 0 || !fs.existsSync(out) || !(Math.abs(ffprobeDuration(out) - seconds) < 0.12)) return clipPath;
    console.log(`[testmovie] ${tag}: only the written line is heard — ${gate.why}; ${gate.stray.toFixed(1)} s of voice nobody wrote taken out`);
    return out;
  } catch (e) {
    console.error(`[testmovie] ${tag}: the vocal was not gated — the take keeps its sound: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    return clipPath;
  } finally {
    for (const f of [src, said, rest]) { try { fs.rmSync(f, { force: true }); } catch { /* temp file */ } }
  }
}

/** THE BUTTON'S BLACKOUT on a film's last clip (acted-grammar.ts → buttonArgs): the picture drops to black over two
 *  frames for its last 0.9 s and the sound is cut with it — the clip exactly as long as it was. Returns a NEW path, or
 *  the same one when the clip is too short, is already blacked out, or the pass fails (the film then ends as before). */
export async function blackoutEnd(clipPath: string): Promise<string> {
  if (/-btn\.mp4$/i.test(clipPath)) return clipPath;
  const dur = ffprobeDuration(clipPath);
  const out = clipPath.replace(/\.mp4$/i, "-btn.mp4");
  const args = buttonArgs({ input: clipPath, output: out, seconds: dur, encode: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"] });
  if (!args) return clipPath;
  const r = await runFfmpeg(args);
  return r.status === 0 && fs.existsSync(out) && Math.abs(ffprobeDuration(out) - dur) < 0.25 ? out : clipPath;
}

/** An image model asked for a "cinematic" frame sometimes returns it with black bars baked in, and a
 *  film seeded from that frame carries the bars through every shot. If `relUrl` (a /renders still) is
 *  letterboxed, crop to the picture and scale back to the frame's own size — a slight zoom, no bars.
 *  Returns the same URL when there is nothing to fix or anything goes wrong. */
async function removeLetterbox(relUrl: string | null): Promise<string | null> {
  if (!relUrl) return relUrl;
  try {
    const local = relUrl.startsWith("/renders/") ? path.join(RENDERS(), path.basename(relUrl)) : "";
    if (!local || !fs.existsSync(local)) return relUrl;
    const probe = await runFfmpeg(["-loop", "1", "-i", local, "-frames:v", "3", "-vf", "cropdetect=limit=24:round=2:reset=0", "-f", "null", "-"]);
    const found = parseCropdetect(probe.stderr || "");
    const crop = found ? letterboxCrop(found.frame, found.crop) : null;
    // ROUND 14 · S4 — THIN BLACK BARS ARE BARS TOO (ACTED_THIN_BARS — letterbox.ts → thinBarsCrop). The eleventh film ("The Woman
    // Who Wouldn't Blink", 2026-12-05): both of its place pictures came back with PURE black along the top and the bottom — 24
    // and 22 px of 1,536, under what the rule above takes (2 % each) — and every picture grown from them carried a 14–16 px bar
    // the other shots did not have: the top edge popped at six cuts. ONLY where the first rule found nothing to cut: a second
    // pass that counts pure black alone (the first, at limit=24, eats a dark room unevenly — it is not loosened), and bars that
    // are thin, on both edges and equal are cut and the picture scaled back exactly as below. No such bars, or the cut fails:
    // on to the band rule, as before. Off: no second pass.
    if ((!found || !crop) && thinBarsOn()) {
      const pure = await runFfmpeg(["-loop", "1", "-i", local, "-frames:v", "3", "-vf", `cropdetect=limit=${THIN_BARS_LIMIT}:round=2:reset=0`, "-f", "null", "-"]);
      const thinFound = parseCropdetect(pure.stderr || "");
      const thin = thinFound ? thinBarsCrop(thinFound.frame, thinFound.crop) : null;
      if (thinFound && thin) {
        const { w: W, h: H } = thinFound.frame;
        const name = `img-${Date.now()}-${crypto.randomBytes(9).toString("hex")}.jpg`;
        const out = path.join(RENDERS(), name);
        const vf = `crop=${thin.w}:${thin.h}:${thin.x}:${thin.y},scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1`;
        const r = await runFfmpeg(["-y", "-i", local, "-vf", vf, "-frames:v", "1", "-q:v", "2", out]);
        if (r.status === 0 && fs.existsSync(out) && fs.statSync(out).size >= 5_000) {
          try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
          // (each bar's own height — "22px" for room nine's 22 and 22; "8/10px" where the two differ)
          const top = thin.y, bottom = H - thin.h - thin.y;
          console.log(`[testmovie] seed frame came back with thin black bars (${top === bottom ? top : `${top}/${bottom}`}px top+bottom) — cropped out`);
          return `/renders/${name}`;
        }
      }
    }
    // (…and a band of ANY colour, or a doubled strip, that cutting off leaves a right picture: cut to its content and
    //  covered — full-frame.ts, 2026-11-26, the told story's bakery on an empty cream band)
    if (!found || !crop) return (await coveredIfBanded(relUrl)) || relUrl;
    const { w: W, h: H } = found.frame;
    const name = `img-${Date.now()}-${crypto.randomBytes(9).toString("hex")}.jpg`;
    const out = path.join(RENDERS(), name);
    const vf = `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y},scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1`;
    const r = await runFfmpeg(["-y", "-i", local, "-vf", vf, "-frames:v", "1", "-q:v", "2", out]);
    if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 5_000) return relUrl;
    try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
    console.log(`[testmovie] seed frame came back with black bars (${found.frame.h - crop.h}px top+bottom, ${found.frame.w - crop.w}px sides) — cropped out`);
    return `/renders/${name}`;
  } catch { return relUrl; }
}

/** Grab the ACTUAL last frame of a rendered clip as a clean still (served from
 *  /renders). Used as the continuity REFERENCE for the next scene's seed — so the
 *  room and everyone's FINAL positions carry forward (the owner's "reuse the last
 *  frame" idea) — without feeding the blurry frame straight into Veo (which, on a
 *  speaker switch, made the audio gibberish). Returns a relative /renders URL. */
export async function extractLastFrame(videoPath: string): Promise<string | null> {
  try {
    const name = `tmf-${Date.now()}-${crypto.randomBytes(5).toString("hex")}.jpg`;
    const out = path.join(RENDERS(), name);
    const r = await runFfmpeg(["-y", "-sseof", "-0.2", "-i", videoPath, "-frames:v", "1", "-q:v", "2", out]);
    if (r.status === 0 && fs.existsSync(out)) return `/renders/${name}`;
  } catch { /* fall through — chain falls back to the scene's own seed still */ }
  return null;
}

/** THE ROOM WITH ITS LIGHT GONE (acted-grammar.ts → lightsOutShots): the shot's starting picture, darkened. null when it cannot
 *  be made (the shot then starts from the lit picture, as before). */
async function lightsOutPicture(seedAbs: string, base: string): Promise<string | null> {
  try {
    const rel = seedAbs.startsWith(`${base}/renders/`) ? seedAbs.slice(base.length) : seedAbs.startsWith("/renders/") ? seedAbs : "";
    let local = rel ? path.join(RENDERS(), path.basename(rel)) : "";
    if (!local || !fs.existsSync(local)) { local = path.join(RENDERS(), `lo-src-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.jpg`); await download(seedAbs, local); }
    const name = `dark-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.jpg`;
    const out = path.join(RENDERS(), name);
    const r = await runFfmpeg(["-y", "-i", local, "-vf", LIGHTS_OUT_GRADE, "-frames:v", "1", "-q:v", "2", out]);
    if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 3_000) return null;
    try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
    return `/renders/${name}`;
  } catch { return null; }
}

/** A SINGLE'S FAR EDGE CUT OFF (acted-picture.ts → edgeTrimCrop): the speaker stood on `side`; the other edge goes, and the
 *  picture is scaled back to its own size. null when it cannot be made (the single is then drawn again, as before). */
async function trimFarEdge(relUrl: string, side: "left" | "right"): Promise<string | null> {
  try {
    const local = relUrl.startsWith("/renders/") ? path.join(RENDERS(), path.basename(relUrl)) : "";
    if (!local || !fs.existsSync(local)) return null;
    const probe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", local], { encoding: "utf8", timeout: 20_000 });
    const [w, h] = String(probe.stdout || "").trim().split("x").map(Number);
    const name = `edge-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.jpg`;
    const out = path.join(RENDERS(), name);
    const r = await runFfmpeg(["-y", "-i", local, "-vf", edgeTrimCrop(side, w > 0 && h > 0 ? { w, h } : null), "-frames:v", "1", "-q:v", "2", out]);
    if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 5_000) return null;
    try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
    return `/renders/${name}`;
  } catch { return null; }
}

/** A picture's width ÷ height, or 0 when it cannot be read. (An episode opens on the last one's last frame only when that
 *  frame is this film's own shape: the video model takes the shape of the picture it starts from — S10b.) */
function frameShape(localPath: string): number {
  try {
    const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", localPath], { encoding: "utf8", timeout: 20_000 });
    const [w, h] = String(r.stdout || "").trim().split("x").map(Number);
    return w > 0 && h > 0 ? w / h : 0;
  } catch { return 0; }
}

/** Crop one half (left or right panel) out of the two-panel shot/reverse image → a
 *  single over-the-shoulder seed for that speaker. Persists to /renders (+ S3 mirror)
 *  so Veo can fetch it. Returns the relative URL, or null. */
async function cropPanelSeed(panelRelUrl: string, side: "left" | "right"): Promise<string | null> {
  try {
    const local = panelRelUrl.startsWith("/renders/") ? path.join(RENDERS(), path.basename(panelRelUrl)) : "";
    if (!local || !fs.existsSync(local)) return null;
    const name = `panel-${side}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.jpg`;
    const out = path.join(RENDERS(), name);
    const x = side === "left" ? "0" : "iw/2";
    const r = await runFfmpeg(["-y", "-i", local, "-vf", `crop=iw/2:ih:${x}:0`, "-frames:v", "1", "-q:v", "2", out]);
    if (r.status === 0 && fs.existsSync(out)) {
      try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
      return `/renders/${name}`;
    }
  } catch { /* fall through — caller uses the chain seed instead */ }
  return null;
}

/** Take the dead air off a rendered clip: the pause before the line starts and the hold after it
 *  ends (see clip-trim.ts for the rules and why). `chained` = this clip was seeded from the previous
 *  clip's last frame — its first frames are what makes that cut invisible, so its lead-in is played
 *  FAST rather than cut off; a clip that opens on a new picture just has the lead-in cut. `last` = the
 *  film's final shot: it keeps a full beat after its line, holding its last frame if the take ran out
 *  first. `keepHead` = the shot OPENS ON A SOUND (acted-staging.ts → clipHearsFirst): everything before its
 *  first word is kept, at its own speed — only the dead tail goes. Re-encodes for frame-accurate edits.
 *  Returns a NEW path, or the original if nothing changes. */
async function trimTrailingSilence(inPath: string, opts: { chained?: boolean; last?: boolean; words?: TimedWord[] | null; keepHead?: boolean; keepTail?: boolean; /** end the take here at the latest (trimClip → strayTailCut) */ endCap?: number; /** ROUND 14 — a horror line's held look (trimClip, ACTED_BREATH): TAIL_KEEP_HELD after the last word, LEAD_PAD_HELD before the first */ held?: boolean } = {}): Promise<{ path: string; shift: number }> {
  const ENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"];
  const usable = (p: string) => { try { return fs.existsSync(p) && ffprobeDuration(p) > 0.8; } catch { return false; } };
  let result = inPath;
  let holdEnd = 0;
  // how far the line moved earlier in the clip (the cut head, or what the sped-up lead-in saved)
  let shift = 0;
  try {
    const dur = ffprobeDuration(inPath);
    if (!(dur > 2)) return { path: inPath, shift: 0 };
    const probe = await runFfmpeg(["-i", inPath, "-af", SILENCE_FILTER, "-f", "null", "-"]);
    const err = probe.stderr || "";
    const measured = parseSilences(err);
    // (ROUND 14 · S3 — ACTED_BREATH: a held horror line's own tail and pad — clip-trim.ts → planClipTrim `tailKeep`, `leadPad`;
    //  not held: nothing more is handed over, and the plan is made exactly as before)
    const how = { chained: !!opts.chained, last: !!opts.last, ...(opts.held ? { tailKeep: TAIL_KEEP_HELD, leadPad: LEAD_PAD_HELD } : {}) };
    // the heard words decide where the line is, when the measured quiet backs them up; else silence alone
    const heardPlan = (opts.words && planFromWords(opts.words, measured, dur, how)) || planClipTrim(measured, dur, how);
    // (…and a take that talked on after its line ends a breath after it — trimClip → strayTailCut; never one that keeps its tail)
    const planned = opts.endCap != null && !opts.keepTail && opts.endCap < heardPlan.endAt - 0.2 ? { ...heardPlan, endAt: Math.max(opts.endCap, (heardPlan.retime ? heardPlan.retime.leadEnd : heardPlan.cutHead) + 0.8) } : heardPlan;
    // (a shot that opens on a sound: nothing before the line is cut or sped up — the sound is there)
    const headed = opts.keepHead ? { ...planned, cutHead: 0, retime: null } : planned;
    // (…and a shot that ends on a change of its place: nothing after the line is cut — that is where it is done, S12)
    const plan = opts.keepTail ? { ...headed, endAt: dur } : headed;
    holdEnd = plan.holdEnd;
    if (isNoopTrim(plan, dur)) return { path: inPath, shift: 0 };
    const out = inPath.replace(/\.mp4$/i, "-trim.mp4");
    let done = false;
    if (plan.retime) {
      // keep the opening frames, play the rest of the lead-in fast, then the line at normal speed
      const { hold, leadEnd, speed } = plan.retime;
      const fps = Number((err.match(/,\s*(\d+(?:\.\d+)?)\s*fps/) || [])[1]) || 24;
      const tempo = speed > 2 ? `atempo=2.0,atempo=${(speed / 2).toFixed(3)}` : `atempo=${speed.toFixed(3)}`;
      const a = hold.toFixed(3), b = leadEnd.toFixed(3), e = plan.endAt.toFixed(3);
      const fc = [
        `[0:v]trim=0:${a},setpts=PTS-STARTPTS[v0]`,
        `[0:v]trim=${a}:${b},setpts=(PTS-STARTPTS)/${speed.toFixed(3)}[v1]`,
        `[0:v]trim=${b}:${e},setpts=PTS-STARTPTS[v2]`,
        `[0:a]atrim=0:${a},asetpts=PTS-STARTPTS[a0]`,
        `[0:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,${tempo}[a1]`,
        `[0:a]atrim=${b}:${e},asetpts=PTS-STARTPTS[a2]`,
        `[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[vc][a]`,
        `[vc]fps=${fps}[v]`,
      ].join(";");
      const r = await runFfmpeg(["-y", "-i", inPath, "-filter_complex", fc, "-map", "[v]", "-map", "[a]", ...ENC, out]);
      done = r.status === 0 && usable(out);
      if (done) shift = planShift(plan);
      // couldn't re-time it: still never cut the head of a continuing clip — fall through to the tail only
    }
    const startAt = plan.cutHead;
    if (!done && (startAt > 0.15 || plan.endAt < dur - 0.2)) {
      const args = ["-y", "-i", inPath];
      if (startAt > 0.15) args.push("-ss", startAt.toFixed(2));
      args.push("-t", Math.max(0.8, plan.endAt - startAt).toFixed(2), ...ENC, out);
      const r = await runFfmpeg(args);
      done = r.status === 0 && usable(out);
      if (done) shift = startAt > 0.15 ? startAt : 0;
    }
    if (done) result = out;
  } catch { /* keep the original clip */ }
  // The film's last shot: hold its final frame so the film doesn't stop on the last syllable. (A player
  // freezes on the last frame anyway — what this buys is the beat of quiet after the line.)
  if (holdEnd > 0.15) {
    try {
      const d = ffprobeDuration(result);
      const held = result.replace(/\.mp4$/i, "-hold.mp4");
      const h = holdEnd.toFixed(2);
      // (ROUND 16 · THE END FADES, ACTED_END_FADE on unless "off": "Fluent by Monday" (2026-12-06) ended on a frozen frame and
      //  a hard cut to silence. The picture now goes to black over the held beat — starting while the take still moves — and
      //  its sound fades with it. The owner: "get videos buttoned up".)
      const fade = (process.env.ACTED_END_FADE || "").trim().toLowerCase() !== "off";
      const endFadeAt = Math.max(0, d - 0.4).toFixed(2), endFadeLong = (holdEnd + 0.4).toFixed(2);
      const fc = fade
        ? `[0:v]tpad=stop_mode=clone:stop_duration=${h},fade=t=out:st=${endFadeAt}:d=${endFadeLong}[v];[0:a]afade=t=out:st=${endFadeAt}:d=${endFadeLong},apad=pad_dur=${h}[a]`
        : `[0:v]tpad=stop_mode=clone:stop_duration=${h}[v];[0:a]afade=t=out:st=${Math.max(0, d - 0.12).toFixed(2)}:d=0.12,apad=pad_dur=${h}[a]`;
      const r = await runFfmpeg(["-y", "-i", result, "-filter_complex", fc, "-map", "[v]", "-map", "[a]", ...ENC, held]);
      if (r.status === 0 && usable(held) && ffprobeDuration(held) > d + 0.1) result = held;
    } catch { /* the film just ends where the take does */ }
  }
  return { path: result, shift };
}

/** Collapse ONE long pause in the MIDDLE of a clip (dead air between words where the
 *  speaker just stands there) — the head/tail trim above never touches interior gaps, which
 *  is what reads as "a somewhat long awkward pause". Detects the longest fully-interior
 *  silence with silencedetect and excises most of it (keeping a short natural beat), cutting
 *  BOTH video and audio at the same points so lip-sync holds. The clip's LAST frame is
 *  unchanged (the span removed is in the middle), so the seamless chain is unaffected.
 *  Conservative on purpose: one clearly-long (>1s) interior pause per clip, and only if the
 *  result stays valid. Returns a NEW path, or the original if there's nothing to do.
 *  `words` = the line's heard words on THIS clip's timeline: the pause is then the longest gap between
 *  two words (a breath or a click inside it no longer splits it into two "short" pauses). */
async function collapseInteriorPause(inPath: string, words?: TimedWord[] | null, /** ROUND 15 · S6 — a slow horror line's own cut (clip-trim.ts → slowPauseCut, ACTED_SLOW_PAUSE): the cut found, as that line keeps it — null, the pause stays whole. Unset: as before */ shape?: (c: { keep1: number; start2: number }) => { keep1: number; start2: number } | null): Promise<string> {
  try {
    const dur = ffprobeDuration(inPath);
    if (!(dur > 3)) return inPath; // too short for a mid-clip pause to matter
    let cut = words && words.length >= 2
      ? interiorCutFromWords(words, parseSilences((await runFfmpeg(["-i", inPath, "-af", SILENCE_FILTER, "-f", "null", "-"])).stderr || ""), dur)
      : null;
    if (!cut) {
      const probe = await runFfmpeg(["-i", inPath, "-af", "silencedetect=noise=-33dB:d=0.7", "-f", "null", "-"]);
      const err = probe.stderr || "";
      // silencedetect prints "silence_end: <end> | silence_duration: <len>" for each COMPLETE
      // silence run; start = end - len. (A run with no end ran to EOF = trailing — not here.)
      const runs = [...err.matchAll(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)]
        .map((m) => { const end = parseFloat(m[1]); const len = parseFloat(m[2]); return { start: end - len, end, len }; })
        // interior only: clear of the head and tail (those are trimTrailingSilence's job)
        .filter((r) => r.len > 1.0 && r.start > 0.8 && r.end < dur - 0.8)
        .sort((a, b) => b.len - a.len);
      if (runs.length) cut = { keep1: +(runs[0].start + 0.22).toFixed(2), start2: +runs[0].end.toFixed(2) }; // a short natural beat of the pause stays
    }
    // (ROUND 15 · S6 — a slow line's breath between its sentences: kept whole up to SLOW_PAUSE_MOST, else cut to SLOW_PAUSE_KEEP)
    if (cut && shape) cut = shape(cut);
    if (!cut) return inPath;
    const { keep1, start2 } = cut;
    // Both kept halves must be substantial, and the excised span worth cutting.
    if (keep1 < 0.6 || dur - start2 < 0.6 || start2 - keep1 < 0.5) return inPath;
    if (await pauseCutJumps(inPath, keep1, start2)) return inPath;
    const out = inPath.replace(/\.mp4$/i, "-nogap.mp4");
    const fc = [
      `[0:v]trim=0:${keep1},setpts=PTS-STARTPTS[v0]`,
      `[0:a]atrim=0:${keep1},asetpts=PTS-STARTPTS[a0]`,
      `[0:v]trim=start=${start2},setpts=PTS-STARTPTS[v1]`,
      `[0:a]atrim=start=${start2},asetpts=PTS-STARTPTS[a1]`,
      `[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]`,
    ].join(";");
    const r = await runFfmpeg(["-y", "-i", inPath, "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out]);
    if (r.status === 0 && fs.existsSync(out) && ffprobeDuration(out) > 1) return out;
  } catch { /* keep the original clip */ }
  return inPath;
}

/** Join the shots into the film, KEEPING their dialogue audio (unlike the main engine, which strips clip audio
 *  for a narrator/music bed) — acted-staging.ts → THE JOIN, which says how and why; film-join.server.ts runs it.
 *  Every clip is made exactly as long as its PICTURE (pictureFrames), its sound cut or padded to match, a clip with no sound given silence; the
 *  shots are joined with dissolves of whole frames, and a STRAIGHT CUT (`hardSeams`: a cut to ANOTHER PLACE, and
 *  a horror film's last shot drawn into its place's own picture — the owner's knocking film reached it through a
 *  half-second double exposure of two rooms) is a join; a REFRAME (`softSeams`: a new angle in the same place)
 *  dissolves longer than a shot that continues the last. THE FINISHED FILE IS MEASURED (joinCheck): its picture
 *  and its sound the same length, and the length the shots add up to. Not whole → joined again the plain way
 *  (every seam a straight join); still not → it THROWS: the job fails, and a film whose picture ends before its
 *  sound — knock4, the reveal gone, 5 s of its sound over the last frame of the shot before — is never shipped.
 *  Returns the film's length in frames. */
export async function assembleTestMovie(clips: string[], outPath: string, jobId?: string, softSeams?: Set<number>, aspect: "9:16" | "16:9" | "1:1" = "9:16", hardSeams?: Set<number>): Promise<number> {
  const N = clips.length;
  if (!N) throw new Error("[testmovie] no clips");
  const beat = async () => { if (jobId) await checkpointJob(jobId, { ckBeat: Date.now() }); };
  // Trim the bottom ~10% before scaling — a safety net against Veo's stochastic
  // hallucinated subtitles/captions, which sit along the bottom edge (the prompt ban
  // reduces but doesn't fully stop them). Heads stay (crop is anchored at the top);
  // only lower-chest/background is lost, which also tightens the faces slightly.
  // (FULL HD, and a finer encode: 720p at veryfast/CRF 21 until the owner, 2026-11-25, of the night-time films'
  //  "rough" look: "yes obviously upgrade the best image possible" — the clips themselves are 1080p now, fal's pro tier)
  const [W, H] = aspect === "16:9" ? [1920, 1080] : aspect === "1:1" ? [1080, 1080] : [1080, 1920];
  const SCALE = `crop=iw:ih*0.90:0:0,scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=30`;
  const ENCODE = ["-threads", "2", "-filter_complex_threads", "2", "-c:v", "libx264", "-preset", "fast", "-tune", "film", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"];

  // each shot as long as its PICTURE (its sound cut or padded to it); how each is joined to the one before: a shot
  // that continues the last (seeded from its real last frame) dissolves in 5 frames — near-identical frames, so it
  // is all but invisible; a new angle in the same place in 10; another place, or the reveal, is a straight cut
  // (2026-11-24: a dissolve between two rooms read as a ghost)
  const seams: SeamKind[] = clips.map((_, i) => (hardSeams?.has(i) ? "hard" : softSeams?.has(i) ? "reframe" : "soft"));
  await beat();
  return joinWhole({ clips, outPath, prep: SCALE, seams, length: "picture", encode: ENCODE, label: "[testmovie]", beat });
}

// Shared prompt fragments for the dialogue seed frames + Veo clips. Module-scope
// so the web "preview frame" action renders a WYSIWYG storyboard frame with the
// SAME prompt the render uses.
const NO_TEXT = "Absolutely NO on-screen text of any kind: no subtitles, no captions, no karaoke text, no titles, no lower-thirds, and no readable writing on any paper, document, folder, bulletin board, whiteboard, sign, poster or screen anywhere in the frame. Do NOT display the spoken dialogue as text, and keep the BOTTOM edge of the frame completely clean and text-free. Every surface is blank.";
const HOLD_STILL = "The characters STAY in their positions — no standing up, sitting down, walking or crossing the room, only natural small gestures, head turns and talking. Keep every character's face, hair, hairstyle, clothing and wardrobe EXACTLY the same the whole time — no morphing, melting or changing of anyone's appearance.";
// Keep both faces in the shot (continuity) WITHOUT forcing them into the same
// space — "two-shot in the room" overrode scenes that place the characters apart
// (one inside, one outside a window), collapsing them onto the same side. Honour
// the scene's own staging instead.
const STAGING = "Frame it as a TWO-SHOT that keeps BOTH characters visible in the shot, but place each one EXACTLY where the scene describes: if they are apart — one indoors and one outdoors, on opposite sides of a window, door, wall or other barrier, or separated by glass — KEEP that separation with the barrier clearly between them; never merge them into the same space or onto the same side.";

/** Build + render ONE scene's photo seed (the storyboard frame). Shared by the
 *  render loop and the web "preview frame" action so the preview is WYSIWYG.
 *  Returns a relative /renders URL, or null on failure (caller decides fallback). */
export async function renderSceneFrame(opts: { /** an EMPTY place picture: the place's own words, whole (up to 1,600 characters), no staging line */ emptyPlace?: boolean; sceneVisual: string; sceneHint: string; castText?: string; styleRefUrl?: string | null; castRefUrls?: (string | null | undefined)[]; roomRefUrl?: string | null; aspect?: "9:16" | "16:9" | "1:1"; /** the cast pictures include a cartoon character or a monster: lock them as what they are, not as people */ creatureCast?: boolean }): Promise<string | null> {
  const ar = opts.aspect || "9:16";
  // (AN EMPTY PLACE — lean-scenes.server.ts, 12-19: its picture was asked for with "Frame it as a TWO-SHOT that keeps BOTH
  //  characters visible" and cut at 500 characters, so the place's own realism words never arrived. `emptyPlace`: the place's
  //  words, whole, and nothing about people.)
  const framed = opts.emptyPlace
    ? `${opts.sceneVisual}${opts.sceneHint ? ` ${opts.sceneHint}.` : ""}`.replace(/\s+/g, " ").trim()
    : `${opts.sceneVisual}. ${opts.sceneHint}. ${STAGING} ${opts.castText || ""} ${NO_TEXT}`.replace(/\s+/g, " ").trim();
  const draw = async (): Promise<string | null> => {
    const castRefs = (opts.castRefUrls || []).filter((u): u is string => !!u);
    // CONTINUITY path first: when we have the PREVIOUS shot's frame AND the locked
    // cast faces, chain them — the prior frame anchors the room/lighting/angle while
    // the faces lock identity. Without this the room was reinvented every shot and the
    // clips cut between unrelated sets (the "four different rooms" bug).
    if (opts.roomRefUrl && castRefs.length) {
      const chained = await renderSceneSeedChained(framed, opts.roomRefUrl, castRefs, ar);
      if (chained) return chained;
    }
    // CAST path: when the shot's actors are locked (but no prior frame to chain from,
    // e.g. the opening shot), compose from their faces so identity holds shot-to-shot.
    if (castRefs.length) {
      const multi = await renderStyledSeedMulti(framed, castRefs, ar, opts.creatureCast ? MIXED_CAST_LOCK : undefined);
      if (multi) return multi;
    }
    return opts.styleRefUrl
      ? ((await renderStyledSeed(framed, opts.styleRefUrl, ar)) || (await renderCreativeSeed(framed, ar)))
      : await renderCreativeSeed(framed, ar, ...(opts.emptyPlace ? [1600] : []));
  };
  let url: string | null = null;
  try { url = await draw(); } catch { return null; }
  if (!url) return null;
  // EVERYBODY IN IT IS CLOTHED — THE STORYBOARD'S PREVIEW FRAME TOO (the clothed stream's review, 2026-11-25): a frame
  // the maker approves is that shot's seed AS IT IS (approvedFrames → seedAbs), past the master and its look, so it is
  // looked at here, and dressed by one edit if it must be. A look that cannot be made keeps the picture.
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  return keepClothed({ url, ref: (u) => (u.startsWith("http") ? u : `${base}${u}`), edit: (u, bare) => clothedEditOn(u, bare, ar), log: (l) => console.log(`[storyboard] a preview frame: ${l}`) });
}

/** Template-resolving wrapper for the web action (which has the template key, not
 *  the sceneHint). */
export async function previewFilmSceneFrame(opts: { template?: string; sceneVisual: string; castText?: string; styleRefUrl?: string | null; castRefUrls?: (string | null | undefined)[]; creatureCast?: boolean }): Promise<string | null> {
  const tmpl = filmTemplate(opts.template);
  // In the storyboard, styleRefUrl IS the previous shot's frame — use it as the ROOM
  // anchor so each new shot is "same room, new angle, same characters" (owner's fix for
  // clips that cut between unrelated sets). renderSceneFrame only chains when BOTH a
  // room ref and cast faces are present; otherwise it falls back to the old behaviour.
  return renderSceneFrame({ sceneVisual: opts.sceneVisual, sceneHint: tmpl.sceneHint, castText: opts.castText, styleRefUrl: opts.styleRefUrl, roomRefUrl: opts.styleRefUrl, castRefUrls: opts.castRefUrls, creatureCast: opts.creatureCast });
}

/** Cast an actor: a clean, reusable casting PORTRAIT of one character, locked once
 *  and reused as the face reference for every shot they appear in. This is the
 *  "cast member" primitive — the same move as a Runway Reference / Kling Element. */
export async function renderActorPortrait(description: string, style?: "cartoon" | "realistic"): Promise<string | null> {
  const desc = (description || "").trim().slice(0, 400);
  // Cartoon templates (Kids Cartoon / Kids TV) cast CARTOON characters, not realistic people — so the
  // portrait is rendered in the same bright glossy 3D-animated style the scenes use.
  const prompt = style === "cartoon"
    ? `A bright, glossy 3D-animated CARTOON character portrait of ${desc}. Rounded friendly character design, big expressive eyes, soft candy colors, wholesome child-safe (G-rated) preschool-cartoon look; ONE character only, centered, simple plain background, no readable text.`
    : `A clean, photorealistic 3/4 casting-portrait headshot of ${desc}. One person only, natural soft studio lighting, plain neutral background, sharp focus on the face, looking just off camera, cinematic, photoreal. No readable text.`;
  const url = await renderCreativeSeed(prompt, "9:16");
  if (!url) return null;
  // EVERYBODY IN IT IS CLOTHED (2026-11-25, stream S8 — clothed.server.ts → keepClothed): the face a member casts is the
  // reference of every shot they are in, "wearing what they wear in that photo" (renderSideBySideTwoShot). A headshot
  // with nothing said about clothes is looked at, and dressed by one edit if it must be; still bare, the edited one is
  // shown — it is a free preview the member sees and can cast again. A look that cannot be made keeps the picture.
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  return keepClothed({ url, ref: (u) => (u.startsWith("http") ? u : `${base}${u}`), edit: (u, bare) => clothedEditOn(u, bare, "9:16"), log: (l) => console.log(`[cast] the actor's portrait: ${l}`) });
}

/** …AND SOMEBODY WHO IS NO PERSON: the idea's own monster, or an animal who is one of its characters (own-people.server.ts) — whole, alone, once:
 *  every shot they are in is made from this one picture. */
export async function renderOtherPortrait(look: string, what: "creature" | "animal"): Promise<string | null> {
  const desc = (look || "").trim().slice(0, 300);
  return renderCreativeSeed(what === "creature"
    ? `Photoreal film still, full body, head to feet in frame: ${desc}. Alone, facing the camera, plain dark grey background, soft light so every detail is seen. Real and frightening like a live-action horror film, never a cartoon. No blood, no wounds. No text.`
    : `Photoreal, full body in frame: ${desc}. Alone, turned a little to the camera, plain light grey background, soft light, real fur, skin and eyes, never a cartoon. No people. No text.`, "9:16", 700);
}

/** The cast members whose name appears in a scene (speaker always counts). Used to
 *  condition each shot's seed frame on the right locked faces. */
function actorsInScene(cast: Array<{ name: string; faceUrl?: string | null; voiceId?: string | null }>, scene: { visual?: string; caption?: string }): Array<{ name: string; faceUrl?: string | null; voiceId?: string | null }> {
  const hay = `${scene.visual || ""} ${scene.caption || ""}`.toLowerCase();
  return cast.filter((c) => { const key = nameTok(c.name); return key && hay.includes(key); });
}

export async function generateTestMovie(opts: {
  shopId: string;
  template?: string;
  topic?: string;
  treatment?: FilmTreatment;
  sceneCount?: number;
  section?: string;
  jobId?: string;
  resume?: { ckTreatment?: string; ckCastRef?: string; ckClips?: string[]; ckLastStill?: string; ckPanels?: string; ckSideShot?: string; ckMasters?: string; ckCastLooks?: string; /** THE BOARD'S SEEDS (film-seeds.ts): each place's print as the board drew it — a film made from a board checks its places against these (placeFor) */ ckSeedPrints?: string; /** …and the faces the story invented, as the board's first place showed them (/renders addresses) */ ckFirstFaces?: string; /** what each finished shot was (below → ShotKept) — read from the job's own row when the worker does not hand it over */ ckShots?: string; /** each picture of a change done to a place (below — S12) — read from the job's own row when the worker does not hand it over */ ckChanges?: string; /** the film's thing's portrait, and each sighting's picture (below) — read from the job's own row when the worker does not hand them over */ ckThreat?: string; ckSightings?: string };
  /** THE BOARD'S SEEDS (film-seeds.ts — the DRAW_FILM_SEEDS job): run this film's own steps up to each place's picture, in
   *  the film's order, and stop there — no clip, no voice, no piece. Returns "". */
  seedsOnly?: boolean;
  /** …a REDRAW: only these places (engine place keys) are drawn; the others came from the board it redraws */
  seedsRedraw?: string[];
  /** Per-scene APPROVED storyboard frames (relative /renders URLs), index-aligned
   *  with the treatment's scenes. A present entry overrides the auto-seed/chain for
   *  that scene so it lands exactly as the merchant staged it. */
  approvedFrames?: (string | null)[];
  /** Cast the merchant locked in the UI: each character's name + face reference +
   *  pinned voice id. Every shot's auto-seed is composed from the faces of the cast
   *  present in it (locked identity), and the speaker's voice timbre is pinned into
   *  the Veo prompt so the voice stays consistent across shots. */
  cast?: Array<{ name: string; faceUrl?: string | null; voiceId?: string | null; kind?: "person" | "cartoon" | "monster"; look?: string; /** THE FILM'S THING (dialogue-cast.ts → castThreat): the member's chosen monster, or the portrait they had drawn of the story's own threat — one entry at most; an old payload has none */ role?: "threat" }>;
  castGenders?: Array<{ name: string; gender: "m" | "f" }>;
  /** Which renderer runs the dialogue clips — the ONE thing that differs between the
   *  otherwise-identical engine pipelines. "kling3" (default, cheaper) or "veo" (premium,
   *  native audio). Recorded on the asset so the Archive shows which model made the film. */
  dialogueEngine?: "veo" | "kling3";
  /** A cheaper engine ON TRIAL (an operator's film only — fal-video-body.ts → TRIAL_DIALOGUE_ENGINES); "" = none. */
  trialEngine?: string;
  /** THE ENGINE STEP'S PICK (film-engine-choice.ts): "kling4" / "kling4flash" — the lean path (lean-scenes.server.ts); any
   *  other — this engine. Unset: ACTED_LEAN decides. */
  filmEngine?: string;
  /** Output aspect ratio: "9:16" vertical (Shorts/TikTok, default), "16:9" landscape
   *  (YouTube/TV/film — horizontal room for groups + cinematic blocking), or "1:1". */
  aspect?: "9:16" | "16:9" | "1:1";
  /** LOCK THE CAST'S VOICES (opt-in beta): every character speaks in EXACTLY the voice the merchant gave
   *  them, in every shot. The video model acts each line in a voice of its own (the cast voice was only a
   *  text hint, and it drifted shot to shot); with this on, each one-speaker clip is re-voiced with that
   *  character's trained voice model — same performance, same lip-sync, their voice. A character on the
   *  merchant's OWN cloned voice is re-voiced regardless of this flag (that is why they picked it). */
  lockVoices?: boolean;
  /** CAPTIONS: put the spoken lines on screen ("bold" big words in time, or "subtitles" along the
   *  bottom) — exactly as written, timed to each voice. Unset / "off" = none. */
  captions?: string;
  /** THE OUTFIT SWITCH (acted-staging.ts, 2026-11-29): "keep" — every chosen actor wears exactly what their picture
   *  wears; "story" — each is dressed once for this story and wears that in every shot. Unsaid: a genre whose world is
   *  its own dresses them, any other keeps. */
  outfits?: string | null;
  /** NEXT EPISODE (film-series.ts): the series this film continues — told to the writer when the script
   *  is written here, and stored on the asset as meta.series. */
  series?: SeriesBrief | null;
}): Promise<string> {
  const tmpl = filmTemplate(opts.template, opts.topic); // "testmovie"
  // Style/mode switches so the ONE dialogue pipeline serves photoreal talking films
  // (Short Film / Moral / Horror), cartoon talking films (Kids Cartoon) and
  // sung films (Music Video, Kids Music Video). Everything else is identical.
  // AN ACTED ANIME (2026-11-28 — the owner: "take the exact same backend pipelines for the acted films, and made an anime
  // section (acted anime characters) … Essentially just styling changes"): a `drawn` template, ACTED. It is made as a
  // cartoon film is — designs held, none of a photograph's rules — in its own style's words, and each of our actors in
  // it is redrawn once as a character of that style (below).
  const drawn = !!tmpl.drawn;
  const cartoon = !!tmpl.cartoon || drawn;
  const sing = !!tmpl.sing;
  // THE OUTFIT SWITCH — read HERE, once, and every picture of the film obeys it (acted-staging.ts)
  const dressFor = dressesCast(outfitMode(opts.outfits), tmpl.ownWorld);
  const twoStyle: "photoreal" | "cartoon" | "anime" = drawn ? "anime" : cartoon ? "cartoon" : "photoreal";
  // Output aspect: 9:16 vertical (default, validated), 16:9 landscape (YouTube/TV/film —
  // room for groups + cinematic blocking), or 1:1. Threaded to EVERY seed render + the
  // clip render + the assembly crop so the whole film is natively that shape (not cropped).
  const aspect: "9:16" | "16:9" | "1:1" = opts.aspect === "16:9" || opts.aspect === "1:1" ? opts.aspect : "9:16";
  const [AW, AH] = aspect === "16:9" ? [1920, 1080] : aspect === "1:1" ? [1080, 1080] : [1080, 1920];
  // (…and a DRAWN film is made on the cheaper engine without being asked: ANIME_DIALOGUE_ENGINE; Veo, when picked, stays Veo)
  const trialKey = trialEngineOf(opts.trialEngine) || (drawn && opts.dialogueEngine !== "veo" && process.env.ANIME_ENGINE !== "kling" ? ANIME_DIALOGUE_ENGINE : "");
  const dialogueEngine: string = trialKey ? `trial:${trialKey}` : opts.dialogueEngine === "veo" ? "veo" : "kling3";
  if (trialKey) console.log(`[testmovie] ENGINE${opts.trialEngine ? " TRIAL" : " (drawn film)"}: ${TRIAL_DIALOGUE_ENGINES[trialKey].name}`);
  const jobId = opts.jobId;
  const resume = opts.resume || {};
  const approvedFrames = opts.approvedFrames || [];
  const ckpt = async (patch: Record<string, unknown>) => { if (jobId) await checkpointJob(jobId, patch); };
  // (the film says it is at work — at a real step, never on a timer: see `say`, above)
  const alive = () => ckpt({ ckBeat: Date.now() });
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const abs = (u: string | null | undefined): string | undefined => (u ? (u.startsWith("http") ? u : `${base}${u}`) : undefined);
  // THE BOARD'S SEEDS (film-seeds.ts — FILM_BOARD_SEEDS). `fromBoard`: this run is a board's seed job (`seedsOnly`), or a
  // film that took a board's seeds when it started (their prints ride in `ckSeedPrints` — still checked after a restart,
  // whatever the switch says by then). Neither — every film not made from a board — and nothing below changes.
  const fromBoard = (!!opts.seedsOnly && filmBoardSeedsOn()) || !!resume.ckSeedPrints;
  /** a seed job told to stop (a newer board, or its film has started): asked before each paid step, never in a film */
  const seedsStopped = async (): Promise<boolean> => {
    if (!opts.seedsOnly || !jobId) return false;
    try {
      const row = await db.job.findUnique({ where: { id: jobId }, select: { payload: true } });
      if ((JSON.parse(row?.payload || "{}") as Record<string, unknown>).seedsStop) { console.log(`[seeds] ${jobId}: told to stop — nothing more is drawn`); return true; }
    } catch { /* not readable: carry on */ }
    return false;
  };

  // 1) SCRIPT — dialogue beats (caption = "NAME: line"). Approved words win.
  // (a board's seeds are drawn from the script on the page, never one written here: with none, nothing is drawn)
  if (opts.seedsOnly && !resume.ckTreatment && !opts.treatment?.scenes?.length) { await ckpt({ seedsNone: "no-script" }); return ""; }
  let treatment: FilmTreatment;
  if (resume.ckTreatment) treatment = JSON.parse(resume.ckTreatment);
  else if (opts.treatment && opts.treatment.scenes?.length) treatment = opts.treatment;
  // (written here = made in one press: the writer is told who the maker CAST, so the script is for them —
  //  untold, it invented two people of its own and the picked cast matched nobody: dialogue-cast.ts)
  // (a five-minute script is written here in ten answers or more, the job saying it is at work as each comes back)
  else treatment = await previewFilmTreatment({ shopId: opts.shopId, template: tmpl.key, topic: opts.topic, sceneCount: opts.sceneCount, beat: alive, ...(castForWriter(opts.cast).length ? { cast: castForWriter(opts.cast) } : {}), ...(opts.castGenders?.length ? { castGenders: opts.castGenders } : {}), series: opts.series });
  // an episode is called "<Series> — Episode <N>", however its script was written (film-series.ts)
  if (opts.series) treatment.title = episodeTitle(opts.series.title, opts.series.episode, treatment.title);
  // (THE ONE LIMIT — film-length.ts, through film-engine's filmShots: as many shots as the page could ask for and
  //  the writer could write, up to five minutes of them. It was each template's own `maxScenes`: six.)
  const want = filmShots(tmpl.key, false, opts.sceneCount ?? treatment.scenes.length);
  treatment.scenes = treatment.scenes.slice(0, want);
  await ckpt({ ckTreatment: JSON.stringify(treatment) });
  // (a seed job stopped before it began draws nothing — critique 5a: not the wardrobe, not the anime drawings, not the figure)
  if (await seedsStopped()) return "";

  // Locked cast (faces + voices) the merchant cast in the UI — drives per-shot
  // identity conditioning and the Veo voice pin.
  // (…and AN EPISODE'S CARRIED PEOPLE — S10b, film-series.ts → castWithCarry. Every character of the last episode that
  //  this one names is cast with the face — and voice — it had there, as if the maker had picked it: the faces that film
  //  INVENTED too, cut from its first master, which used to be thrown away, so an episode 2 drew new people under the
  //  same names. A face the maker gave that name stays theirs; a character the writer brings in new is drawn new.)
  const carry = opts.series?.carry || null;
  // (a carried face of ours no longer on our disk is not handed on: the picture model would fetch nothing and the place
  //  would not draw — that character is drawn new, as one the writer brought in; its voice still comes)
  const carriedCast = (carry?.cast || []).map((c) => (c.faceUrl && c.faceUrl.startsWith("/renders/") && !fs.existsSync(path.join(RENDERS(), path.basename(c.faceUrl))) ? { ...c, faceUrl: null } : c));
  const castActors = castWithCarry((opts.cast || []).filter((c) => c && c.name && c.name.trim()), carriedCast, { labels: treatment.scenes.map((s) => (wordless(s.caption) ? "" : splitExchange(s.caption || "").find((t) => t.speaker)?.speaker || "")), castLines: treatment.cast });
  // THE BOARD IS DRAWN WITH THE STORY'S OWN PEOPLE (the owner, 12-23: "THE FUCKING SCENE SEEDS BEING SHOWN TO THE CUSTOMER ARE NOT BEING USED IN THE
  // FUILMS"): somebody the story invented has a portrait since Start (treatment.faces); the board drew a stranger of its own instead, so the film could not
  // open on its pictures. The seed job only — a film casts them itself.
  if (opts.seedsOnly && treatment.faces) {
    const { figureId } = await import("./lean-scenes");
    for (const c of castActors as Array<{ name: string; faceUrl?: string | null; drawnFor?: boolean }>) { const own = c.faceUrl ? "" : String(treatment.faces[figureId(c.name)] || ""); if (/^\/(?:renders|cast-elements)\/[\w./-]+$/.test(own)) { c.faceUrl = own; c.drawnFor = true; } }
  }
  // AN ACTOR OF OURS KEEPS ONE VOICE (2026-11-28 — the owner, of a Thriller with OMAR and MEI: "We need to make sure actor
  // voices carry over"). A chosen face with no voice of its own was voiced by the video model, anew in every shot. Each is
  // given ONE catalog voice of their gender for the whole film — never the other's — and its shots are re-voiced with it,
  // as a voice the maker picked is (castVoiceOf).
  const autoVoiced = new Set<string>();
  for (const c of castActors as Array<{ name: string; faceUrl?: string | null; voiceId?: string | null }>) {
    if (!c.faceUrl || c.voiceId) continue;
    const g = (opts.castGenders || []).find((x) => nameTok(x.name) === nameTok(c.name))?.gender;
    if (g !== "m" && g !== "f") continue;
    const pick = voicesForCharacter(g, "adult").find((v) => !autoVoiced.has(v) && !castActors.some((o) => o.voiceId === v));
    if (pick) { c.voiceId = pick; autoVoiced.add(pick); }
  }
  if (autoVoiced.size) console.log(`[testmovie] our actors' voices for this film: ${[...autoVoiced].join(", ")}`);
  // OUR ACTORS AS KLING ELEMENTS (2026-12-06 — take-elements.ts → takeCastOf; the take: klingDialogueClip). Who of this film's
  // cast is handed to Kling with their pictures and voice: each cast by a stock PORTRAIT that has element pictures
  // (public/cast-elements/<id>/), in a photographed film that is not sung — never a shop's own presenter, a monster or creature,
  // the film's thing, a drawn or cartoon film. None (or ACTED_ELEMENTS=off): null, and every take is asked exactly as before.
  // ONE run for the whole film, so two failed asks in a row stop it for the rest of the film.
  // (…a voice the maker gave a character stays THEIRS — their own clone, a catalog voice they locked, a creature's: castVoiceOf's
  //  own rule, below, re-voices their singles into it, so their element never carries the stock voice — one character, one voice.
  //  An actor of ours with no voice of the maker's — their designed ttv- voice, the one picked for them here (autoVoiced) — is
  //  re-voiced into their own stock sample, which is what the bound voice is made from.)
  const voiceIsTheirs = (v: string | null | undefined): boolean => !!v && (isCharacterVoice(v) || (!v.startsWith("ttv-") && !autoVoiced.has(v) && (!!opts.lockVoices || isPersonalVoice(v))));
  // (…and the shot's record says what came of each take — lookNote "elements"; and over the shoulder, the listener whose back is
  //  to us is never handed over — shotBacks, set where the over-the-shoulder is cut)
  const shotBacks = new Map<number, string>();
  const takeCast = takeCastRun(takeCastOf({ cast: castActors.map((c) => ({ ...c, ownVoice: voiceIsTheirs(c.voiceId) })), drawn, cartoon, sing, aspect }), { note: (k, said) => lookNote(k, "elements", said), leaveOut: (k) => (shotBacks.has(k) ? [shotBacks.get(k)!] : []) });
  if (takeCast) console.log(`[testmovie] our actors go to Kling as elements, each take with whoever it names: ${takeCast.cast.map((c) => `${c.name} (${c.id})${c.ownVoice ? " — a voice of the maker's: pictures only" : ""}`).join(", ")}`);
  // (every take of this film is asked inside it: the three pinned take calls below reach this wrapper under the module
  //  function's name, as the shot's trims and fits reach theirs — and so will any take added beside them)
  const dialogueClip: typeof dialogueClipOf = (...a) => withTakeCast(takeCast, () => dialogueClipOf(...a));
  // THE LEAN SCENE ENGINE (2026-12-06 — lean-scenes.ts, lean-scenes.server.ts; ACTED_LEAN: "admin" by default, "on", "off"). The
  // owner, of bench clips made as ONE Kling call per scene: "Fix our shit. Run it through Kling 4." A photographed acted film of
  // stock and invented people is made as one Kling 4 call per scene from the board's place pictures, and returns here; anything
  // else, or anything that goes wrong in it (logged), and the film is made below exactly as today.
  { const lean = await (await import("./lean-scenes.server")).leanFilm({ shopId: opts.shopId, jobId, section: opts.section, topic: opts.topic, template: tmpl, treatment, cast: castActors.map((c) => ({ ...c, ownVoice: voiceIsTheirs(c.voiceId) })), posterCast: opts.cast, photoreal: !drawn && !cartoon && !sing, engine: dialogueEngine, chosen: opts.filmEngine, aspect, captions: opts.captions, series: opts.series, seedsOnly: opts.seedsOnly, resume, ckpt }); if (lean) return lean; }
  // THE FILM'S PEOPLE, BY NAME — never its thing (the monster row's review, 2026-11-25): a drawn threat posted as a cast
  // entry named "the woman in the lake" made heardIn read "the", "in", "woman" and "lake" as people's names, and "a voice
  // calls their names softly from the water" came out SEEN. Every list of names the staging reads is the people's.
  // (…and never a FACELESS row that IS the script's own figure — round 6, fix 7: the eighth film's page posted "THE PATIENT
  //  IN BED NINE, an old woman…" as a cast row "PATIENT" with no photo and no line; read as one of the film's people, her
  //  own cast line was then taken for a speaker's, and the film drew no portrait of her at all. A row with no photo, no
  //  line, whose name is the script's figure's, is that figure. ACTED_NAMED_FIGURE=old: every row, as before.)
  const spokenNames = treatment.scenes.flatMap((s) => (wordless(s.caption) ? [] : splitExchange(s.caption || "").map((t) => t.speaker))).filter(Boolean);
  const figureRow = (c: { name: string; faceUrl?: string | null }): boolean => namedFigureOn() && isFigureRow(c, { figure: treatment.figure, speakers: spokenNames });
  const peopleNames = castActors.filter((c) => c.role !== "threat" && !figureRow(c)).map((c) => c.name);
  for (const c of castActors) if (c.role !== "threat" && figureRow(c)) console.log(`[testmovie] cast row "${c.name}" has no photo and no line, and is the script's own figure (${String(treatment.figure).slice(0, 60)}) — not one of the film's people`);
  // The script writer invents a look for every name without seeing who the merchant cast. For a
  // character who HAS a cast photo that written look is wrong by construction, so it is kept out of
  // every prompt: the photo is the look. What the photo actually shows is READ once per film, in words
  // ("a girl of about ten with shoulder-length wavy dark-blonde hair, a grey shirt over a blue tee"),
  // so that everything that works from a description — who is standing on which side, is the cast in
  // the frame at all — works from a TRUE one.
  const nameKey = nameTok;
  /** A cast member who is not a person — a cartoon character or a monster. */
  const isCreature = (c: { kind?: string } | undefined | null): boolean => !!c && (c.kind === "cartoon" || c.kind === "monster");
  const creatureNamed = (n: string): boolean => isCreature(castActors.find((c) => !!c.faceUrl && nameTok(c.name) === nameTok(n)));
  const castHasCreature = castActors.some((c) => !!c.faceUrl && isCreature(c));
  const castLooks: Record<string, string> = {};
  try { const r = resume.ckCastLooks ? JSON.parse(resume.ckCastLooks) : null; if (r && typeof r === "object") Object.assign(castLooks, r); } catch { /* ignore */ }
  // OUR ACTORS, DRAWN: in an acted anime each chosen person's photo is redrawn ONCE as a character of the film's style, and
  // that drawing is their picture from here on — bound and checked as a character's is. Kept with the looks ("@drawn:"),
  // so a film picked up after a restart has the same drawings. A drawing that cannot be made keeps the photo.
  // DRESSED FOR THE STORY (THE OUTFIT SWITCH, 2026-11-29 — and, since 2026-11-28, a genre whose world is its own): what
  // each chosen actor wears is asked ONCE per film, of the story itself — the clothes of its world, old or today's —
  // and kept with the looks ("@worn:"), so a film picked up after a restart wears what it was wearing. With the switch
  // on "keep", nobody is asked anything: each wears what their picture wears.
  const wornBy: Record<string, string> = {};
  {
    const dressable = dressFor ? castActors.filter((c) => !!c.faceUrl && !(c as { drawnFor?: boolean }).drawnFor && !isCreature(c) && c.role !== "threat" && !!nameKey(c.name)) : [];
    for (const c of dressable) { const w = castLooks[`@worn:${nameKey(c.name)}`]; if (w) wornBy[nameKey(c.name)] = w; }
    // THE WRITER ALREADY DRESSED THEM (12-23: the script said a tan jacket and a yellow raincoat, a second AI call chose a navy blazer and a white sweater,
    // and the storyboard, the film and its prompt each wore something else). What the script says they wear is what they wear, everywhere.
    if (!resume.ckCastLooks) for (const c of dressable) {
      const k = nameKey(c.name), said = String((treatment.cast || []).find((x) => nameKey(String(x).split(/[,:—–(]/)[0]) === k) || "").match(/\b(?:wearing|dressed in)\s+([^.;]{6,220})/i);
      if (said && !wornBy[k]) { wornBy[k] = said[1].replace(/\s+/g, " ").trim(); castLooks[`@worn:${k}`] = wornBy[k]; console.log(`[testmovie] ${c.name.trim()} wears what the script says: ${wornBy[k]}`); }
    }
    if (dressable.length && !Object.keys(wornBy).length && !resume.ckCastLooks) {
      const today = !tmpl.ownWorld;
      let worn: Record<string, string> = {};
      try {
        const { anthropicText } = await import("./anthropic.server");
        const names = dressable.map((c) => c.name.trim());
        // (each top said one way — round 6, fix 9 — in a PHOTOGRAPHED film only: the repair of round 6. An anime's or a kids
        //  cartoon's dressed cast, and a sung film's, wear the answer's words as before. ACTED_PLAIN_SLEEVES=off: none.)
        worn = parseWorldWardrobe(await anthropicText(worldWardrobeAsk({ names, title: treatment.title, logline: opts.topic, cast: treatment.cast, scenes: treatment.scenes, today }), { maxTokens: 260 }), names, today, plainSleevesOn() && !cartoon && !sing);
      } catch (e) {
        console.error(`[testmovie] the story's wardrobe could not be asked — plain clothes of its world: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
      }
      const plainOnes = today ? TODAY_WARDROBE_FALLBACK : WORLD_WARDROBE_FALLBACK;
      dressable.forEach((c, i) => { const k = nameKey(c.name); wornBy[k] = worn[k] || plainOnes[i % plainOnes.length]; castLooks[`@worn:${k}`] = wornBy[k]; });
      console.log(`[testmovie] dressed for the story (${today ? "today" : "its own world"}) — ${dressable.map((c) => `${c.name.trim()}: ${wornBy[nameKey(c.name)]}`).join(" | ").slice(0, 400)}`);
    } else if (!dressFor) console.log(`[testmovie] outfits kept — each chosen actor wears what their picture wears`);
  }
  /** their hair, in words read off the photo — said to the drawing ("" when it cannot be read: the drawing is asked as before) */
  const hairInWords = async (photo: string): Promise<string> => {
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const v = String((await anthropicVision("Describe ONLY this person's hair and facial hair, in at most 16 words: its length, whether it is straight, wavy or curly, its colour, how it is parted or swept, and any beard or moustache. No other words.", [photo], { maxTokens: 50 })) || "").replace(/\s+/g, " ").trim();
      return v.length >= 8 && v.length <= 160 ? v : "";
    } catch { return ""; }
  };
  /** WHO they are, in words read off the photo — what a character of the style is DESIGNED from (acted-staging.ts →
   *  drawnCastDesign: "We need distinctive styles not drawn people"). "" when it cannot be read: drawn from the photo, as before. */
  const whoInWords = async (photo: string): Promise<string> => {
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const v = String((await anthropicVision("Describe this person for a character designer, in ONE sentence of at most 45 words, no name: man or woman, apparent age, build, skin tone, hair (length, straight / wavy / curly, colour, how it is parted or swept), any beard or moustache, any glasses, and what they wear (each garment and its colour). Nothing about the background, the pose or the smile.", [photo], { maxTokens: 110 })) || "").replace(/^\s*#+[^\n]*\n/, "").replace(/[*_`#]+/g, "").replace(/^\s*(?:character description|description)\s*:?\s*/i, "").replace(/\s+/g, " ").trim();
      return v.length >= 40 && v.length <= 400 ? v : "";
    } catch { return ""; }
  };
  const drawnHairIsTheirs = async (photo: string, drawing: string | undefined): Promise<boolean> => {
    if (!drawing) return true;
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const v = await anthropicVision("Image 1 is a photo of a person. Image 2 is a drawing made of that person. Is the HAIR in the drawing the same as in the photo — the same length, the same texture (straight stays straight, wavy stays wavy, curly stays curly) and the same colour — and are the skin tone, any glasses and any facial hair the same? Ignore the drawing style and the clothes. Answer YES or NO and nothing else.", [photo, drawing], { maxTokens: 4 });
      return !/^\s*no\b/i.test(v || "");
    } catch { return true; }
  };
  // (a seed job told to stop meanwhile: the paid drawings of our actors are not begun — critique 5a)
  if (drawn && (await seedsStopped())) return "";
  if (drawn) {
    for (const c of castActors) {
      const k = nameKey(c.name);
      if (!k || !c.faceUrl || isCreature(c) || c.role === "threat") continue;
      let img = castLooks[`@drawn:${k}`] || "";
      if (!img) {
        const photo = abs(c.faceUrl);
        const hair = photo ? await hairInWords(photo) : "";
        const who = photo ? await whoInWords(photo) : "";
        if (who) console.log(`[testmovie] ${c.name.trim()} designed from words — ${who.slice(0, 160)}`);
        try { img = (photo && (await renderDrawnCastPortrait({ photoUrl: photo, lead: drawnLead(tmpl.key), look: tmpl.sceneHint, hair, who, wear: wornBy[k] }))) || ""; } catch { img = ""; }
        // (LOOKED AT against the photo — Mei's straight hair was drawn wavy in "The Hour She Named": one redraw, the
        //  second kept either way; a look that cannot be taken never costs the portrait)
        if (img && photo && !(await drawnHairIsTheirs(photo, abs(img)))) {
          console.log(`[testmovie] ${c.name.trim()}'s drawing does not have their hair — drawn again`);
          let again = "";
          try { again = (await renderDrawnCastPortrait({ photoUrl: photo, lead: drawnLead(tmpl.key), look: tmpl.sceneHint, hair, who, wear: wornBy[k] })) || ""; } catch { again = ""; }
          if (again) img = again;
        }
        console.log(`[testmovie] ${c.name.trim()} drawn in the film's style: ${img ? "yes" : "NO — their photo is used"}`);
        if (img) { castLooks[`@drawn:${k}`] = img; delete castLooks[k]; }
      }
      if (img) { c.faceUrl = img; c.kind = "cartoon"; c.look = ""; }
    }
  }
  await Promise.all(castActors.filter((c) => !!c.faceUrl).map(async (c) => {
    const k = nameKey(c.name);
    const faceAbs = abs(c.faceUrl);
    if (!k || !faceAbs || castLooks[k]) return;
    // a cartoon character or a monster: what it was DESIGNED as is its look (no reading needed)
    if (isCreature(c) && (c.look || "").trim().length > 12) { castLooks[k] = (c.look || "").replace(/\s+/g, " ").trim().slice(0, 220); return; }
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const v = await anthropicVision(
        isCreature(c)
          ? "Describe this character's visible look in ONE short phrase for a film's casting sheet: what kind of creature or cartoon character it is, its fur or skin and colours, its eyes, anything it wears. Begin with 'a' or 'an'. No name, nothing about the picture itself. Example: a huge upright werewolf with shaggy dark-grey fur, glowing yellow eyes and bared fangs, in the torn remains of a red plaid shirt"
          : "Describe this person's visible look in ONE short phrase for a film's casting sheet: apparent age range, hair colour, hair length and style, any facial hair or glasses, " + (process.env.ACTED_HEADWEAR_READ === "off" ? "" : `${LOOK_HEAD_CLAUSE}, `) + "and what they are wearing" + (process.env.ACTED_WHOLE_LOOK === "off" ? "" : WEAR_READ) + ". Begin with 'a' or 'an'. No name, no guess at who they are, nothing about the photo itself. Example: a man in his forties with short grey hair and a trimmed beard, wearing a navy " + (process.env.ACTED_WHOLE_LOOK === "off" ? "blazer over a white shirt" : "wool blazer over a white open-collar cotton shirt"),
        [faceAbs], { maxTokens: process.env.ACTED_WHOLE_LOOK === "off" ? 90 : 130 }
      );
      let look = (v || "").replace(/\s+/g, " ").replace(/^["'\s]+|["'.\s]+$/g, "").slice(0, process.env.ACTED_WHOLE_LOOK === "off" ? 220 : 300);
      // (A CAP IS PART OF THE ACTOR WE CAST — cast-headwear.ts, Room Nine 2026-12-20: Daniel's read said "dark brown hair… a
      //  plaid shirt" and four board pictures drew him bare-headed. When the read names nothing on the head, one short question
      //  asks what the photo shows there, said FIRST in what they wear. ACTED_HEADWEAR_READ=off: the read as it came.)
      if (!isCreature(c) && look.length > 12 && process.env.ACTED_HEADWEAR_READ !== "off" && !hasHeadwear(look)) {
        const hw = headwearFrom(await anthropicVision(HEADWEAR_ASK, [faceAbs], { maxTokens: 40 }).catch(() => ""));
        if (hw) { look = withHeadwear(look, hw).slice(0, 320); console.log(`[testmovie] ${c.name.trim()}: on their head in the photo — ${hw}`); }
      }
      // (ONE WHOLE OUTFIT — lean-scenes.ts → withLegs: a read that names nothing for the legs gets one plain choice here, before the
      //  board is drawn, so the board and every take dress them the same. ACTED_WHOLE_LOOK=off: the read as it came.)
      if (!isCreature(c) && look.length > 12) look = withLegs(look).slice(0, 360);
      if (look.length > 12) castLooks[k] = look;
    } catch (e) {
      console.error(`[testmovie] couldn't read ${c.name}'s cast photo — their side is assumed, not checked: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    }
  }));
  // DRESSED FOR THE STORY'S WORLD (acted-staging.ts, 2026-11-28): in a genre whose world is its own — Fantasy — a chosen
  // actor keeps the photo's face and is dressed for the world. Asked ONCE per film, of the story itself, and kept with
  // the looks (a film picked up after a restart wears what it was wearing).
  // (…what the story dresses them in — asked above, THE OUTFIT SWITCH — is said with their look from here on: in the
  //  master of every place, in the check that they are in it, in who stands on which side. A drawn character already
  //  wears it: their look was read off their drawing.)
  if (Object.keys(wornBy).length && !resume.ckCastLooks) {
    for (const c of castActors) {
      const k = nameKey(c.name);
      if (!c.faceUrl || isCreature(c) || c.role === "threat" || !castLooks[k] || !wornBy[k]) continue;
      castLooks[k] = dressedLook(castLooks[k], wornBy[k]).slice(0, 320);
    }
  }
  if (Object.keys(castLooks).length) {
    await ckpt({ ckCastLooks: JSON.stringify(castLooks) });
    console.log(`[testmovie] cast looks — ${Object.entries(castLooks).map(([k, v]) => `${k}: ${v}`).join(" | ").slice(0, 400)}`);
  }
  const actorOfEntry = (entry: string) => {
    const head = ((entry || "").split(/[,:—–]/)[0] || "").toLowerCase().split(/\s+/).filter(Boolean);
    return castActors.find((c) => !!c.faceUrl && head.includes(nameKey(c.name)));
  };
  // RELATED PEOPLE LOOK IT (acted-staging.ts → kinLooks). The third live film of the sisters' idea drew them
  // fifteen to twenty years apart — about forty with dark hair, about sixty with grey hair in a bun — each one
  // drawn from her own words alone. So when the writer invented both of the two, and the idea, the cast or the
  // lines make them related, every picture is told whose sister (brother, mother…) each one is and her age as a
  // number — sisters, brothers, twins and cousins the SAME age — with no grey hair on a sister under sixty, and
  // the picture of the two of them says it in so many words (kinNote). Only the pictures: the cast stays as
  // written. Anybody with a cast photo is drawn from the photo, and then nothing here is changed.
  const kin = (treatment.cast || []).some((e) => !!actorOfEntry(e)) ? null : kinLooks({ idea: opts.topic, cast: treatment.cast, lines: treatment.scenes.map((s) => s.caption || "") });
  if (kin) console.log(`[testmovie] the two are ${kin.relation}: drawn as "${kin.entries.join('" and "')}"`);
  const pictureEntry = (entry: string): string => { const k = kin && entry ? (treatment.cast || []).indexOf(entry) : -1; return kin && k >= 0 && k < 2 ? kin.entries[k] : entry; };
  const castNote = (entry: string) => { const a = actorOfEntry(entry); return a ? `${a.name.trim()}, ${castLooks[nameKey(a.name)] || "exactly as in their reference photo"}` : pictureEntry(entry); };
  const castBible = treatment.cast && treatment.cast.length ? `The recurring cast (keep them identical in every shot): ${treatment.cast.map(castNote).join("; ")}.${kin?.note ? ` ${kin.note}` : ""}` : "";

  // 2) CAST REFERENCE still (photoreal) — establishes the characters' look; the
  //    first scene seeds from it, then the chain carries continuity.
  let castRefAbs = abs(resume.ckCastRef);
  // (a board's seed job never draws it: only a film that is not two to a place ever uses it, and that film has no seeds)
  if (!castRefAbs && castBible && !opts.seedsOnly) {
    try {
      const ref = await renderCreativeSeed(`${tmpl.sceneHint}. A ${drawn ? "hand-drawn 2D anime" : cartoon ? "bright, glossy 3D-animated cartoon" : "photorealistic cinematic"} group shot of the characters together in the scene, clear faces. ${castBible}`, aspect);
      if (ref) { await ckpt({ ckCastRef: ref }); castRefAbs = abs(ref); }
    } catch { /* fall through to text seeds */ }
  }

  // 2b) SIDE-BY-SIDE TWO-SHOT (the owner's "side by side thing"). Render ONE wide
  //     master where BOTH characters are fully in frame at once — seated across the
  //     table, filmed from the side — and seed EVERY clip from it. This REPLACES the
  //     over-the-shoulder shot/reverse panels: their blurred foreground head was
  //     generated independently of the reverse angle and so mismatched it (the owner's
  //     "back of the head has hair, then he's bald on the cut" continuity bug). With
  //     both people always fully framed there is nothing to mismatch, and because both
  //     faces are born from one generation the two people + the room are identical by
  //     construction and never drift. Gated on exactly two recurring speakers; anything
  //     else falls back to the existing chain untouched.
  //     (2026-11-24: HOW the two are placed in a master — how far apart, where the camera
  //     is — is its location's STAGING, dealt below: acted-staging.ts. One master per
  //     location is still the seed of every clip there, and both faces are still in it.)
  const firstName = nameTok;
  // WHO SPEAKS (acted-staging.ts → twoOnScreen). A SHOT NOBODY SPEAKS IN — a horror film's last shot has no
  // line; a maker can empty one in the storyboard — names nobody (null), so it does not change who the two
  // are: a film whose only wordless shot is the last is the two-hander it would be without it. And when the
  // other one's only shot IS the silent one (a two-shot horror film: a line, then the scare), the second
  // person is the other name on the cast list, when that list is exactly two. A film with no wordless shot
  // is read exactly as it always was.
  // (12-17: "DANIEL" and "Daniel" are ONE person — the review wrote some names in capitals, the film counted four speakers,
  //  went two-to-a-place and drew Mei in the basement Daniel went down to alone: each name is said the way the cast says it)
  const castSpell = new Map<string, string>();
  for (const c of castActors) if (c.name) castSpell.set(c.name.trim().toLowerCase(), c.name.trim());
  for (const sc of treatment.scenes) if (sc.caption) for (const [k, name] of castSpell) sc.caption = sc.caption.replace(new RegExp(`(^|[/\\n]\\s*)${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s*:)`, "gi"), (_m, pre: string, colon: string) => `${pre}${name}${colon}`);
  const leads = treatment.scenes.map((s) => {
    if (wordless(s.caption)) return null;
    const who = splitExchange(s.caption || "").find((t) => t.speaker)?.speaker || "";
    const k = who.trim().toLowerCase();
    if (!castSpell.has(k) && k) castSpell.set(k, who.trim());
    return k ? castSpell.get(k)! : "";
  });
  // (the film's THING is never one of the two who talk — dialogue-cast.ts → castThreat)
  const allSpeakers = twoOnScreen(leads, treatment.cast, castActors.filter((c) => c.role !== "threat").map((c) => c.name));
  // (`let`, since 2026-12-01: with three or four people the two are a PLACE's two — TWO TO A PLACE, below; a film of two
  //  people is the same two in every shot, exactly as it was)
  let isTwoHander = allSpeakers.length === 2;
  let [spkA, spkB] = allSpeakers;
  // THE FILM'S GRAMMAR (acted-grammar.ts): which of its pieces this format gets — none with ACTED_GRAMMAR=off, none for a
  // kids' format. Its beats are photographed films' only, and need an engine that takes a length — so EVERY beat is
  // filmed on Kling, whatever the film's own engine is (`beatEngine`, at the take): the writer is never told the engine
  // and writes beats for a Veo film too, and Veo, or an engine on trial, would run a 3-second insert at its own length.
  const grammar = grammarFor(tmpl);
  const beatsOn = grammar.beats && process.env.ACTED_STAGING !== "off";
  /** (every one of the film's people is one of "the two who talk" somewhere — none of them is its FIGURE: pair mode, below) */
  const storyFigure: typeof storyFigureIn = (o) => storyFigureIn(pairMode ? { ...o, speakers: allSpeakers } : o);
  let pairMode = false;
  // A character's look in words: the TRUE one read off their cast photo when they have one, else the
  // script writer's. (The writer's look for a cast presenter is an invention and matches nobody.)
  const bibleFor = (n: string) => {
    const actor = castActors.find((c) => !!c.faceUrl && firstName(c.name) === firstName(n));
    if (actor) return `${actor.name.trim()}, ${castLooks[firstName(actor.name)] || (isCreature(actor) ? "the character in their reference picture" : "the person in their reference photo")}`;
    return pictureEntry((treatment.cast || []).find((c) => firstName(n) && c.toLowerCase().includes(firstName(n))) || "") || `${n}, a person`;
  };
  // WHO ELSE A SCENE'S WORDS NAME, AS THE STORY DESCRIBED THEM. The two who talk are bound to the picture by name and
  // look; anybody else the words name was drawn from those words alone — the woman the lake story had written as "a
  // pale woman in a soaked grey dress, her smile far too wide" came out of the water as a swimmer in a swimsuit, small
  // at the edge of the frame ("She Walks Out Smiling", 2026-11-25). Their own "cast" line goes with the words.
  const othersIn = (text: string | undefined): string[] => {
    const words = String(text || "").toLowerCase();
    if (!words) return [];
    return (treatment.cast || []).map((e) => String(e || "").replace(/\s+/g, " ").trim()).filter((e) => {
      const nm = (e.split(/[,—–(:]/)[0] || "").trim().toLowerCase();
      if (!nm || [spkA, spkB].some((s) => !!s && firstName(s) === firstName(nm))) return false;
      const bare = nm.replace(/^(?:the|a|an)\s+/, "");
      return !!bare && new RegExp(`\\b${bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(words);
    }).map((e) => e.slice(0, 220));
  };
  const withLooks = (visual: string | undefined): string | undefined => {
    const others = othersIn(visual);
    return visual && others.length ? `${visual} (Who else is in it, as the story describes them: ${others.join("; ")}.)` : visual;
  };
  // THE FACES THE FILM FIRST SHOWED. A character the STORY invented has no cast photo, so every NEW location drew
  // them again from their words alone — and "Tunde" was a Black man in the tent and a white man in the same shirt on
  // the shore ("She Walks Out Smiling", 2026-11-25). Once the film's first master is drawn, each of the two is cut
  // out of it (their own half of the frame) and that cut-out is their face for every master and re-angle after it.
  const firstFaces: Record<string, string> = {};
  const faceFor = (n: string) => { const k = firstName(n); return abs(castActors.find((c) => { const nm = (c.name || "").toLowerCase(); return firstName(c.name) === k || (!!k && nm.split(/[\s,]/).includes(k)); })?.faceUrl) || firstFaces[k]; };
  const cutFirstFaces = async (m: { url: string; aOnLeft: boolean }): Promise<void> => {
    if (Object.keys(firstFaces).length || !spkA || !spkB) return;
    const local = m.url.startsWith("/renders/") ? path.join(RENDERS(), path.basename(m.url)) : "";
    if (!local || !fs.existsSync(local)) return;
    const stamp = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
    for (const [who, left] of [[spkA, m.aOnLeft], [spkB, !m.aOnLeft]] as Array<[string, boolean]>) {
      const k = firstName(who);
      if (!k || castActors.some((c) => !!c.faceUrl && firstName(c.name) === k)) continue; // a cast photo wins
      const name = `face-${stamp}-${left ? "l" : "r"}.jpg`;
      const r = await runFfmpeg(["-y", "-i", local, "-vf", left ? "crop=iw/2:ih:0:0" : "crop=iw/2:ih:iw/2:0", "-frames:v", "1", "-q:v", "2", path.join(RENDERS(), name)]);
      if (r.status === 0 && fs.existsSync(path.join(RENDERS(), name))) firstFaces[k] = abs(`/renders/${name}`) || "";
    }
    if (Object.keys(firstFaces).length) console.log(`[testmovie] the two as the film first showed them — cut from its first master: ${Object.keys(firstFaces).join(", ")}`);
    // (A BOARD'S SEED JOB keeps them — as /renders addresses (critique 20) — so the film made from its board, and a redraw of
    //  its first place, show the faces its seeds show: film-seeds.ts → SEED_KEYS)
    if (opts.seedsOnly && Object.keys(firstFaces).length) await ckpt({ ckFirstFaces: JSON.stringify(Object.fromEntries(Object.entries(firstFaces).map(([k, v]) => [k, base && v.startsWith(base) ? v.slice(base.length) : v]))) });
  };
  // THE FACES A BOARD'S SEEDS SHOWED (film-seeds.ts): a film made from a board — or a redraw of one — has its first place's
  // picture already, so nothing above ever cuts them; they come with the seeds, each one still a file of ours on this disk.
  // (Read here, from what the worker hands over — never through keptOnJob, which is not there yet: critique 1.)
  if (fromBoard && resume.ckFirstFaces) {
    try {
      const r = JSON.parse(resume.ckFirstFaces) as Record<string, unknown>;
      for (const [k, v] of Object.entries(r && typeof r === "object" ? r : {})) if (typeof v === "string" && OWN_RENDER.test(v) && fs.existsSync(path.join(RENDERS(), path.basename(v)))) firstFaces[k] = abs(v) || "";
      if (Object.keys(firstFaces).length) console.log(`[testmovie] the two as the board's seeds showed them: ${Object.keys(firstFaces).join(", ")}`);
    } catch { /* cut again from the first place, as any film */ }
  }
  const cleanSetting = (s: string) => (((s || "").split(/[.;]/)[0] || "")
    .replace(/\b(two[- ]?shot|wide shot|close[- ]?up|medium shot|over[- ]the[- ]shoulder|establishing|shot)\b/gi, "")
    .replace(/^\s*(across|of)\s+/i, "a ").replace(/\s+/g, " ").trim().slice(0, 130) || "a cinematic interior");

  // LOCATION MASTERS. Each distinct LOCATION (scene.where, else the opening visual) gets ONE
  // side-by-side master two-shot, built once + cached. Within a location every clip seeds
  // from (or chains off) its master, so the room + faces are identical; a NEW location builds
  // a NEW master (the deliberate scene-change cut, cast carried via the same faces); a NEW
  // camera angle in the SAME location re-frames that master (a cinematic cut that holds room
  // + faces). A flat treatment (no scene.where) collapses to a SINGLE location = the
  // validated seamless behaviour, byte-for-byte. Two-handers only; else the chain fallback.
  /** Is a cast member who looks like `look` (read off their photo) one of the two people in the
   *  two-shot? Judged on what a viewer would notice — hair colour / length / style and clothing — not on
   *  pose or lighting. One image, one question: the form of check this pipeline's other gates use.
   *  Can't be checked (no description, no key, a blip) → true: the check may ask for a redraw, never
   *  block a film. */
  const castIsIn = async (twoShotAbs: string | undefined, look: string, creature = false): Promise<boolean> => {
    if (!twoShotAbs || !look) return true;
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const v = await anthropicVision(
        creature
          ? `Two characters are in this image. Is ONE of them ${look}? Judge by what kind of creature it is, its fur or skin and colours, and what it wears — a human being is NOT it; ignore pose, camera angle, lighting and expression. Answer YES or NO and nothing else.`
          : `Two people are in this image. Is ONE of them ${withoutChosenLegs(look)}? Judge by hair colour, hair length and style, and clothing; ignore pose, camera angle, lighting and expression. Answer YES or NO and nothing else.`,
        [twoShotAbs], { maxTokens: 4 }
      );
      return !/^\s*no\b/i.test(v || "");
    } catch (e) {
      console.error(`[testmovie] cast check skipped: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      return true;
    }
  };
  /** A CHARACTER — a cartoon, a monster — is checked against its OWN PICTURE, not against a description of
   *  it: "a marigold-yellow cartoon puppy in a red bandana" also fits an orange fox-eared dog in a bandana,
   *  and that is who one scene of a Kids Cartoon had (the same puppy, round and floppy-eared, in the scene
   *  before it — 2026-11-22). The question is the narrated stories' own (story-picture.ts): write down the
   *  kind of creature, its colours, its ears and its markings for both, compare, then answer. On the real
   *  reader it passed a werewolf as himself and refused him as a puppy. Can't be checked → true, as above. */
  const characterIsIn = async (twoShotAbs: string | undefined, picture: string | undefined): Promise<boolean> => {
    if (!twoShotAbs || !picture) return true;
    try {
      const { anthropicVision } = await import("./anthropic.server");
      // (round 6 — ACTED_FACE_SAME: its answer writes some 200 words before its verdict, and at 400 tokens one cut off before
      //  it passed in silence — the eighth film's shot 12 may be one; now room for it, and an answer that cannot be read is
      //  SAID. It still passes, as every look here does when it cannot be made.)
      // (…a PHOTOGRAPHED film only — the repair of round 6: this is also every kids cartoon's and anime's character check, and
      //  a whole answer there can redraw a place a cut-off one passed. Cartoons, anime and sung films keep 400, as before.)
      const roomy = faceSameOn() && !cartoon && !sing;
      const raw = String((await anthropicVision(storyCastPrompt(1), [twoShotAbs, picture], { maxTokens: roomy ? 1024 : 400, model: "claude-sonnet-4-6" })) || "");
      const said = parseStoryCast(raw, 1);
      if (!said && roomy) console.log(`[testmovie] character check — the answer could not be read (${raw.length} characters${raw ? `, ending "${raw.replace(/\s+/g, " ").slice(-80)}"` : ""}) — passed: LOOK at this picture`);
      return said ? said[0] : true;
    } catch (e) {
      console.error(`[testmovie] character check skipped: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      return true;
    }
  };
  /** BOTH FACES ARE SEEN (2026-11-29). "Dryer Number Seven" stood Valentina with her back to the camera for the whole
   *  film, and "Ten Years On a Rooftop" crouched Mei in the foreground facing away: every staging asks for both faces,
   *  and nothing looked. One image, one question, as every gate here; can't be checked → true (it may ask for a redraw,
   *  never block a film). */
  const bothFacesSeen = async (twoShotAbs: string | undefined): Promise<boolean> => {
    if (!twoShotAbs) return true;
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const v = await anthropicVision("Two characters are in this image. Can we see the FACE of BOTH of them — the eyes and the mouth of each one? Answer NO if either of them is seen from behind, has the back of the head or only a sliver of cheek toward us, or is cut off by the edge of the frame so that the face is not whole. Answer YES or NO and nothing else.", [twoShotAbs], { maxTokens: 4 });
      return !/^\s*no\b/i.test(v || "");
    } catch (e) {
      console.error(`[testmovie] faces check skipped: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      return true;
    }
  };
  /** A SINGLE IS ONE PERSON (2026-11-29): Mei's close-up had Omar's head and shoulder down its edge. Can't be looked at → true. */
  const onlyOneSeen = async (picAbs: string | undefined): Promise<boolean> => {
    if (!picAbs) return true;
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const v = await anthropicVision("Is exactly ONE person's FACE seen in this image, clearly? Answer NO if a second person's face is seen at all (their eyes or their mouth, even in profile at an edge of the frame), or if nobody's face is clearly seen. A second person seen only from behind — a shoulder, a back, the back of a head — is fine: answer YES. Answer YES or NO and nothing else.", [picAbs], { maxTokens: 4 });
      return !/^\s*no\b/i.test(v || "");
    } catch { return true; }
  };
  type Master = { url: string; aOnLeft: boolean; a: string; b: string; /** how the two are staged in this picture (acted-staging.ts) — absent where nothing fitted, and on every master drawn before 2026-11-24 */ staging?: string; /** kept with neither try finding BOTH of the two as their photos (ACTED_PLACE_CARRY — masterFor): no later place is drawn from it */ strangers?: boolean; /** ROUND 9 (ACTED_ANCHOR_FACES): kept with faces too small to recognise — no later place is drawn from it */ small?: boolean; /** ROUND 9 (ACTED_ANCHOR_FACES): the place this picture was carried from — a redraw of that place on the board brings this one along */ from?: string };
  const masters: Record<string, Master> = {};
  try { const r = resume.ckMasters ? JSON.parse(resume.ckMasters) : null; if (r && typeof r === "object") Object.assign(masters, r); } catch { /* ignore */ }
  /** THE STAGING each location is dealt (acted-staging.ts) — filled in below, once the film's locations are
   *  known; read here when a location's master is drawn. A location with none is drawn as it always was. */
  const stagingAt = new Map<string, ActedStaging | null>();
  const stagingOf = (m: Master | undefined): ActedStaging | null => (m && isActedStaging(m.staging) ? m.staging : null);
  /** THE FILM'S THING (acted-staging.ts → storyThreat; dialogue-cast.ts → castThreat) — its ONE picture, found or drawn
   *  below, before the first shot; null: the film has none (or it would not draw). */
  /** (`cut`: the portrait was cut to the figure by the figure-box read — ROUND 12's repair: only then is its top 30% the head
   *  and shoulders, FIGURE_BUST_CROP; an uncut portrait, or a creature's own recipe, is handed over whole) */
  type Threat = { name: string; img: string; from: "cast" | "story"; look: string; entry: string; creature: boolean; cut?: boolean };
  let threat: Threat | null = null;
  // (`thingIn`: this place's first scene has the thing in view — its picture rides along, bound by name: thingBound)
  let uprightNow = "";
  /** (…and what ELSE the place has in it, which its picture's own shot does not name: the animal a later shot there shows,
   *  and how whoever is on its stairs holds themself — items H and K of the fifth film's review; set by the caller) */
  let placeAlsoNow = "";
  /** (…and what a LATER shot there opens, said shut in its first picture — place-state.ts → shutTillOpened; set by the caller) */
  let shutNow = "";
  /** (…and the KEPT picture of that place, with ONLY that shut — one picture edit: told in the moment's words, the picture still
   *  stood Room Nine's bathroom door open on a lit bathroom, 2026-12-20. "" when there is nothing to shut or the edit did not
   *  come: the picture as drawn. ACTED_SHUT_EDIT=off: never edited.) */
  const shutEdit = async (pic: string, place: string): Promise<string> => {
    const picAbs = abs(pic);
    if (!shutNow || !picAbs || process.env.ACTED_SHUT_EDIT === "off") return "";
    const { renderFigureInto } = await import("./image-generation.server");
    const out = await renderFigureInto({ roomUrl: picAbs, figureUrl: "", ask: shutEditAsk(shutNow), aspect }).catch(() => null);
    console.log(`[testmovie] "${place.slice(0, 40)}" — ${out ? "its kept picture edited" : "the edit did not come: kept as drawn"} — ${shutNow.slice(0, 160)}`);
    return out || "";
  };
  /** (…and THE CAP IN THEIR PHOTO — cast-headwear.ts → headwearEditAsk: each person in the kept picture whose look names a cap
   *  or hat gets ONE edit with their own photo as picture 2, so it is the one Kling's pictures of them have in every take.
   *  "" when nobody's was edited. ACTED_CAP_EDIT=off: never edited.) */
  const capEdit = async (pic: string, place: string, who: ReadonlyArray<readonly [string, "left" | "right" | ""]>): Promise<string> => {
    if (process.env.ACTED_CAP_EDIT === "off") return "";
    let cur = pic;
    for (const [name, side] of who) {
      const c = castActors.find((x) => !!x.faceUrl && firstName(x.name) === firstName(name));
      const photo = c && !isCreature(c) && c.role !== "threat" ? abs(c.faceUrl) : undefined;
      const ask = photo ? headwearEditAsk({ look: castLooks[firstName(name)], side }) : "";
      const curAbs = abs(cur);
      if (!ask || !photo || !curAbs) continue;
      const { renderFigureInto } = await import("./image-generation.server");
      const out = await renderFigureInto({ roomUrl: curAbs, figureUrl: photo, ask, aspect }).catch(() => null);
      console.log(`[testmovie] "${place.slice(0, 40)}" — ${name.trim()}'s ${out ? "cap made the one in their photo" : "cap edit did not come: kept as drawn"}`);
      if (out) cur = out;
    }
    return cur === pic ? "" : cur;
  };
  /* NOBODY SITS ON NOTHING (2026-12-01 — acted-staging.ts; acted-grammar.ts → floorPoseAsk). "Nine, She Never Sleeps": one
   * nurse squatted on a corridor floor beside the standing other in every corridor shot — the corridor had been dealt TWO
   * LEVELS, with nothing in it to sit on. So (a) TWO LEVELS is dealt only where the place's or the scene's own words name
   * a seat (dealStagings → upright, below); (b) every place's picture is told how its people are held up (postureNote);
   * and (c) the picture is LOOKED at — somebody squatting, crouching, kneeling or sitting on the floor when the story's
   * words put nobody low sends it back, and the redraw stands both up (TWO LEVELS becomes NEAR AND FAR). Set by the
   * caller for the place about to be drawn: its first scene's words, and whether the look is made. A photographed film
   * with the grammar only; never a creature in the cast (a werewolf crouches). ACTED_GRAMMAR=off: none of it. */
  const postureOn = grammar.on && !cartoon;
  // THE SAME CLOTHES IN A CUT-IN, THE SAME HAIR IN EVERY PLACE (items 13 and 14 — acted-grammar.ts → wearsExactly, hairHeld;
  // "The Stare in Bed Nine", 2026-12-01: pale green scrubs in every wide and a navy top in both of his singles; loose waves
  // at the nurses' station and a tight ponytail in room nine). A photographed film with the grammar; `ACTED_HOLD=off`: none
  // of it. Each photographed person's hair and face details are read off their photo ONCE per film and kept with the looks ("@face:"), so a
  // film picked up after a restart says the same words; a story whose own words tie hair back or cover it holds nothing.
  const holdOn = grammar.beats && !cartoon && !castHasCreature && process.env.ACTED_HOLD !== "off";
  /** THE HEAD OF A STOCK PORTRAIT, for a cut-in (a single, over a shoulder, a silent close-up). A stock actor's portrait
   *  is the head AND the chest in their own clothes (JAMAL: a navy sweater) — and as a cut-in's second reference its
   *  clothes won over the film's, twice running ("STILL another top"). The top 58% of the picture, its middle 76%, is the
   *  hair, the face and the beard and almost no garment: that is what a cut-in is shown. Cut once per person per film;
   *  anything that is not a stock portrait (an upload is framed as its maker framed it), or a cut that fails, is the
   *  portrait as it is. */
  const faceCuts: Record<string, string> = {};
  /** where a stock portrait's head is — ONE read, kept for the process (acted-picture.ts → FACE_BOX_ASK); null: not read */
  const faceBoxOf = async (src: string): Promise<FaceBox | null> => {
    const known = faceBoxCache.get(src);
    if (known) return known;
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const box = parseFaceBox(String((await anthropicVision(FACE_BOX_ASK, [src], { maxTokens: 40, model: IDENTITY_READ_MODEL })) || ""));
      if (box) faceBoxCache.set(src, box);
      return box;
    } catch { return null; }
  };
  /* ROUND 6 (acted-picture.ts I–L): the reads and cuts the eighth film's fixes make. */
  /** a picture as ffmpeg reads it: a /renders file of ours from the disk, else its web address ("" when neither) */
  const localOf = (u: string | null | undefined): string => {
    const s = String(u || "").split(/[?#]/)[0];
    const m = /\/renders\/([^/]+)$/.exec(s);
    if (m) { const p = path.join(RENDERS(), m[1]); if (fs.existsSync(p)) return p; }
    return /^https?:\/\//.test(s) ? String(u) : "";
  };
  /** ONE picture made by ffmpeg from one or two (a cut, a side-by-side) — kept with the renders; its /renders address, ""
   *  when it cannot be made (whatever asked for it then does without) */
  const ffPicture = async (inputs: Array<string | null | undefined>, filter: string, complex: boolean, stem: string): Promise<string> => {
    try {
      const ins = inputs.map(localOf);
      if (!ins.length || ins.some((x) => !x)) return "";
      const name = `${stem}-${Date.now()}-${crypto.randomBytes(5).toString("hex")}.jpg`;
      const out = path.join(RENDERS(), name);
      const r = await runFfmpeg(["-y", ...ins.flatMap((x) => ["-i", x]), complex ? "-filter_complex" : "-vf", filter, "-frames:v", "1", "-q:v", "2", out]);
      if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 2_000) return "";
      try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
      return `/renders/${name}`;
    } catch { return ""; }
  };
  /** ROUND 14 · S3 — SIX FRAMES OF A TAKE ON ONE SHEET (acted-picture.ts → takeLookSheets, takeLookSheetFilter; ACTED_TAKE_LOOK): the
   *  take is opened once per frame, sought to it, each frame cut to its face and the six laid three across, two down. The
   *  eleventh film's shot 11 grinned for 0.3 s in the middle of its take — nothing had ever looked at a take but its last
   *  frame. Kept with the renders; its /renders address, "" when it cannot be made (the read then does without: no verdict). */
  const takeSheet = async (clipPath: string, times: number[], over: boolean): Promise<string> => {
    try {
      if (!times.length || !clipPath || !fs.existsSync(clipPath)) return "";
      const name = `look-${Date.now()}-${crypto.randomBytes(5).toString("hex")}.jpg`;
      const out = path.join(RENDERS(), name);
      const r = await runFfmpeg(["-y", ...times.flatMap((t) => ["-ss", t.toFixed(2), "-i", clipPath]), "-filter_complex", takeLookSheetFilter(over), "-map", "[sheet]", "-frames:v", "1", "-q:v", "3", out]);
      if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 2_000) return "";
      try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
      return `/renders/${name}`;
    } catch { return ""; }
  };
  /** ROUND 15 · S2 — ONE FRAME OF A TAKE, WHOLE (acted-picture.ts → TAKE_FRAME_CUT; ACTED_TAKE_FRAMES): the take sought to `t`, the
   *  frame scaled to 1280 px wide with nothing cut away — the picture the smile read was calibrated on. The twelfth film ("The
   *  Pillow's Secret", 2026-12-05): six small faces to a sheet were read leniently, and shot 4's grin and shot 7's smile passed.
   *  Kept with the renders; its /renders address, "" when it cannot be made (that frame then has no read: no verdict). */
  const takeFrame = async (clipPath: string, t: number): Promise<string> => {
    try {
      if (!clipPath || !fs.existsSync(clipPath) || !(t >= 0)) return "";
      const name = `look-${Date.now()}-${crypto.randomBytes(5).toString("hex")}.jpg`;
      const out = path.join(RENDERS(), name);
      const r = await runFfmpeg(["-y", "-ss", t.toFixed(2), "-i", clipPath, "-vf", TAKE_FRAME_CUT, "-frames:v", "1", "-q:v", "3", out]);
      if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 2_000) return "";
      try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
      return `/renders/${name}`;
    } catch { return ""; }
  };
  /** ROUND 15 · S5 — ONE REAL FRAME OF A HOLD'S TAKE, AS IT WOULD BE HANDED ON (acted-picture.ts → holdBackTimes; ACTED_HOLD_HANDON):
   *  the take sought to `t`, the frame whole and at its own size — as extractLastFrame cuts a take's last frame. The twelfth film
   *  ("The Pillow's Secret", 2026-12-05): shot 1's last frame had VALENTINA's back to us, and shot 2 rewound to a picture from
   *  before the take. Kept with the renders; its /renders address, "" when it cannot be made (that frame then has no read). */
  const holdFrame = async (clipPath: string, t: number): Promise<string> => {
    try {
      if (!clipPath || !fs.existsSync(clipPath) || !(t >= 0)) return "";
      const name = `tmf-${Date.now()}-${crypto.randomBytes(5).toString("hex")}.jpg`;
      const out = path.join(RENDERS(), name);
      const r = await runFfmpeg(["-y", "-ss", t.toFixed(2), "-i", clipPath, "-frames:v", "1", "-q:v", "2", out]);
      if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 2_000) return "";
      try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }
      return `/renders/${name}`;
    } catch { return ""; }
  };
  /** …and the take CUT to its first `end` seconds, re-encoded as a trim is (frame-accurate) — the new clip's path; "" when it
   *  cannot be made or does not come out about that long (the take is then left whole). */
  const holdCut = async (clipPath: string, end: number): Promise<string> => {
    try {
      if (!clipPath || !fs.existsSync(clipPath) || !(end > 1)) return "";
      const out = clipPath.replace(/\.mp4$/i, "") + `-held${crypto.randomBytes(3).toString("hex")}.mp4`;
      const r = await runFfmpeg(["-y", "-i", clipPath, "-t", end.toFixed(2), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out]);
      if (r.status !== 0 || !fs.existsSync(out)) return "";
      const d = ffprobeDuration(out);
      return d > 0.8 && Math.abs(d - end) < 0.4 ? out : "";
    } catch { return ""; }
  };
  /** one picture, one read, on the reads' model, with room for `maxTokens` — its raw answer ("" when it cannot be made) */
  const readWith = async (picAbs: string | undefined, ask: string, maxTokens: number): Promise<string> => {
    if (!picAbs) return "";
    try { const { anthropicVision } = await import("./anthropic.server"); return String((await anthropicVision(ask, [picAbs], { maxTokens, model: IDENTITY_READ_MODEL })) || ""); }
    catch (e) { console.error(`[testmovie] a read could not be made: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return ""; }
  };
  /** WHERE EACH OF THE TWO HEADS IS in a picture (FACES_BOX_ASK) — one read per picture, shared by the face read and the
   *  hair read close */
  const facesBoxes = new Map<string, Promise<ReturnType<typeof parseFacesBox>>>();
  const facesBoxOfPic = (picRel: string): Promise<ReturnType<typeof parseFacesBox>> => {
    let p = facesBoxes.get(picRel);
    if (!p) { p = readWith(abs(picRel), FACES_BOX_ASK, 80).then(parseFacesBox); facesBoxes.set(picRel, p); }
    return p;
  };
  /** THE HAIR READ CLOSE, per picture and side ("<picture>|left"): its cut-out and the read of it — made once (hairClose) */
  const hairCrops = new Map<string, Promise<{ crop: string | null; cut: string; seen: CropRead | null }>>();
  const faceCutFor = async (n: string | null | undefined): Promise<string | undefined> => {
    const src = n ? faceFor(n) : undefined;
    if (!src || !holdOn || !n) return src;
    const k = firstName(n);
    if (faceCuts[k]) return faceCuts[k];
    if (!STOCK_PORTRAIT.test(src)) return src;
    try {
      // (THE HEAD, CUT WHERE ITS FACE IS — the seventh film, acted-picture.ts → headCropFor: the fixed fractions cut OMAR's
      //  and RAJ's beards at the mouth and showed JAMAL's sweater. A measured stock portrait is cut as measured; any other by
      //  one read of where its head is; no read: the fixed cut. ACTED_HEAD_FIT=off: the fixed cut, as before.)
      const fit = headFitOn() ? headCropFor(src, STOCK_HEADS[stockHeadKey(src)] ? null : await faceBoxOf(src)) : null;
      const name = `facecut-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.jpg`;
      const r = await runFfmpeg(["-y", "-i", src, "-vf", fit ? fit.crop : HEAD_CROP, "-frames:v", "1", "-q:v", "2", path.join(RENDERS(), name)]);
      const made = r.status === 0 && fs.existsSync(path.join(RENDERS(), name)) ? abs(`/renders/${name}`) : undefined;
      if (made) { faceCuts[k] = made; console.log(`[testmovie] ${n}'s cut-ins are shown the HEAD of the portrait only (no garment of the portrait's)${fit ? ` — cut ${fit.from === "measured" ? "where this portrait's face was measured" : fit.from === "read" ? "where a read of the portrait put its head" : "at the fixed fractions (its head could not be read)"}: ${fit.crop}` : ""}`); }
    } catch { /* the portrait as it is */ }
    return faceCuts[k] || src;
  };
  /** THE CALM FACE (item C, 2026-12-01 — acted-grammar.ts → calmFacePicture). Every stock portrait is a big toothy smile,
   *  and a cut-in's second reference is that portrait's head: JAMAL's single for a line marked "playful, masking his own
   *  unease" was the portrait's own wide laugh. So ONCE per stock actor per film the head is edited to the same person
   *  with the mouth closed and the eyes at rest, LOOKED at (the mouth shut; the same person as the portrait), drawn once
   *  more if not, and kept in the film's checkpoint (ckCalmFaces — "" for one that would not come, so a restarted film
   *  neither draws it twice nor tries again). Cut-ins — the single, over the shoulder, the silent close-up, the solo
   *  stretch's picture — are shown THAT; one that will not come: the head as it is, as before. About 4 cents an actor.
   *  Not a stock portrait, or ACTED_HOLD=off: the portrait as before. */
  const calmFaces: Record<string, string> = {};
  let calmRead = false;
  const readCalm = async (): Promise<void> => {
    if (calmRead) return;
    calmRead = true;
    try { const r = JSON.parse((await keptOnJob("ckCalmFaces")) ?? "null"); if (r && typeof r === "object") for (const [key, v] of Object.entries(r as Record<string, unknown>)) if (typeof v === "string" && (!v || onDisk(v))) calmFaces[key] = v; } catch { /* made again */ }
  };
  /** (ROUND 11's repair — the poster's) a calm head this film ALREADY made, read from its checkpoint when no cut-in asked for one
   *  yet; NEVER one drawn: undefined for one never made, or one that would not come */
  const calmFaceKept = async (n: string): Promise<string | undefined> => {
    await readCalm();
    const v = calmFaces[firstName(n)];
    return v ? abs(v) : undefined;
  };
  const calmFaceFor = async (n: string | null | undefined): Promise<string | undefined> => {
    const head = await faceCutFor(n);
    const src = n ? faceFor(n) : undefined;
    if (!head || !n || !src || !holdOn || head === src || !STOCK_PORTRAIT.test(src)) return head;
    const k = firstName(n);
    await readCalm();
    if (k in calmFaces) return calmFaces[k] ? abs(calmFaces[k]) : head;
    let made = "";
    for (let attempt = 0; attempt < 2 && !made; attempt++) {
      let pic: string | null = null;
      try { pic = await renderDrawnShot({ prompt: calmFacePicture(n.trim()), sceneUrl: head, designUrls: [], aspect: "1:1" }); } catch (e) { console.error(`[testmovie] ${n.trim()}'s calm face did not come: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
      if (!pic) continue;
      const calm = lookSaysYes(await lookAt(abs(pic), calmFaceAsk));
      const theirs = calm ? await characterIsIn(abs(pic), src) : false;
      // (…and the same hair, beard, moustache, stubble and glasses as the head it was edited from — the look above calls two
      //  faces the same person on hair colour, skin tone and age alone: a calm face with his moustache gone passed it, and
      //  would have been shown to every cut-in of the film. Repair, 2026-12-01 — acted-grammar.ts → calmSameAsk.)
      // (…asked as two-image YES/NO it refused a faithful edit four times of four — the sixth film: with the reads on, each
      //  picture is read by itself and the facts compared — calmHeld, below)
      const same = theirs ? (readsOn ? await calmHeld(abs(pic), head, src, n.trim()) : lookSaysYes(await lookTwo(abs(pic), head, calmSameAsk))) : false;
      console.log(`[testmovie] the calm face of ${n.trim()} — try ${attempt + 1}: ${!calm ? "still smiling or showing teeth" : !theirs ? "calm, but not clearly the same person as the portrait" : !same ? "calm, but the hair, beard, moustache or glasses changed" : "the mouth closed, the same person, the same hair and beard: KEPT for every cut-in of this film"}${calm && theirs && same ? "" : attempt ? " — NOT kept: cut-ins are shown the portrait's head, as before" : " — drawn again"}`);
      if (calm && theirs && same) made = pic;
    }
    calmFaces[k] = made;
    await ckpt({ ckCalmFaces: JSON.stringify(calmFaces) });
    return made ? abs(made) : head;
  };
  const hairBy: Record<string, string> = {};
  /** hair and face details, in words read off the photo ("" when it cannot be read: nothing is said, as before) */
  const faceInWords = async (photo: string): Promise<string> => {
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const v = String((await anthropicVision(FACE_IN_WORDS_ASK, [photo], { maxTokens: 90 })) || "").replace(/[*_`#]+/g, "").replace(/\s+/g, " ").trim();
      return v.length >= 8 && v.length <= 260 ? v : "";
    } catch { return ""; }
  };
  // WHOSE WORDS RESTYLE WHOSE HAIR (round 6, fix 4 — acted-grammar.ts → heldOwnWords): the eighth film's PATIENT's cast line,
  // "thin white hair pinned back", switched the same-hair hold off for VALENTINA and JAMAL, and VALENTINA wore a ponytail in
  // every shot. The story's words asked are the held people's OWN — their cast lines, and the sentences that name them or
  // name nobody of the cast; never another's line, nor the places' WHERE. Worked out once; both askers below take them.
  // ACTED_RESTYLE_SCOPE=off: every word of the script, exactly as before.
  const heldPeople = holdOn ? castActors.filter((c) => !!c.faceUrl && !isCreature(c) && c.role !== "threat" && (!c.kind || c.kind === "person") && !!nameKey(c.name)) : [];
  const restyleWords = heldOwnWords({ held: heldPeople.map((c) => c.name), topic: opts.topic, cast: treatment.cast, scenes: treatment.scenes, figure: treatment.figure });
  {
    const held = heldPeople;
    const restyled = held.length > 0 && storyRestyles(...restyleWords);
    if (restyled) console.log(`[testmovie] the same hair in every place — NOT held: the story's own words tie hair back, cut it or cover it`);
    else if (held.length) {
      let read = false;
      for (const c of held) {
        const k = nameKey(c.name);
        let h = castLooks[`@face:${k}`] || "";
        const photo = abs(c.faceUrl);
        // (FACE DETAILS HOLD — item 17, "his mustache is gone in one scene": hair, beard AND moustache, glasses, any mark)
        if (!h && photo) { h = await faceInWords(photo); if (h) { castLooks[`@face:${k}`] = h; read = true; } }
        if (h) hairBy[k] = h;
      }
      if (read) await ckpt({ ckCastLooks: JSON.stringify(castLooks) });
      console.log(`[testmovie] the same hair in every place — ${held.map((c) => `${c.name.trim()}: ${hairBy[nameKey(c.name)] || "(could not be read off the photo — not said)"}`).join(" | ").slice(0, 400)}`);
    }
  }
  /** what a place's picture is told of the hair of the people in it ("" when nothing is held) */
  const hairNoteFor = (...names: string[]): string => hairHeld(names.filter(Boolean).map((n) => ({ name: n.trim(), hair: hairBy[nameKey(n)] })));
  /** One question of TWO images, in the order given — "" when it cannot be asked (a look that cannot be made never costs a shot). */
  const lookTwo = async (firstAbs: string | undefined, secondAbs: string | undefined, question: string, model?: string): Promise<string> => {
    if (!firstAbs || !secondAbs) return "";
    try { const { anthropicVision } = await import("./anthropic.server"); return String((await anthropicVision(question, [firstAbs, secondAbs], { maxTokens: 4, ...(model ? { model } : {}) })) || ""); } catch { return ""; }
  };
  // WHO THEY ARE, READ ONE PICTURE AT A TIME (the sixth film, "The Quiet of Bed Nine", 2026-12-01 — acted-grammar.ts →
  // identityAsk, identityDiffs). The two-image questions asked of the everyday model said NO to pictures that were right:
  // the calm face (calmSameAsk) was refused four times of four, so the portraits' grins came back; and both of JAMAL's
  // cut-ins were dropped on the top question (sameTopAsk) — drawn again the way the engine draws them, both wore the
  // place's own scrubs. Nothing put a place's first picture beside the portrait: VALENTINA (long loose waves) wore a
  // ponytail at the nurses' station. So each picture is asked BY ITSELF a few questions with fixed answers — moustache,
  // beard, glasses, hair length, worn loose or tied, colour — the portrait once per process (read twice: only what both
  // reads agree on is held), and the answers are compared in code. A read that cannot be made compares nothing and passes,
  // as every look here does. A photographed film with the hold (holdOn); `ACTED_IDENTITY_READS=off`: none of it.
  const readsOn = holdOn && identityReadsOn();
  /** (the story's own words restyle somebody's hair: hair is not compared — the same words hairHeld obeys) */
  // (…the held people's OWN words — round 6, fix 4: restyleWords, above)
  const readsHair = !storyRestyles(...restyleWords);
  /** one picture, one read — its raw answer ("" when it cannot be made) */
  const readOf = async (picAbs: string | undefined, ask: string): Promise<string> => {
    if (!picAbs) return "";
    try { const { anthropicVision } = await import("./anthropic.server"); return String((await anthropicVision(ask, [picAbs], { maxTokens: 160, model: IDENTITY_READ_MODEL })) || ""); }
    catch (e) { console.error(`[testmovie] a read of who is in a picture could not be made: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return ""; }
  };
  /** A PORTRAIT's facts (`key`: its address, "#head" for its head crop) — read twice, only what both agree on is held, kept
   *  for the process; null when it could not be read (read again the next time it is wanted). BOTH reads must come back: one
   *  alone (the other call failed) is never held, nor kept — one stray answer kept for the process would hold a clean-shaven
   *  OMAR against every picture of him until a restart (the repair, 2026-12-02); this film compares that face on nothing. */
  const heldRead = async (picAbs: string | undefined, key: string): Promise<IdentityRead | null> => {
    if (!picAbs || !key) return null;
    const known = identityHeldCache.get(key);
    if (known) return known;
    const [x, y] = await Promise.all([readOf(picAbs, identityAsk()), readOf(picAbs, identityAsk())]);
    const readA = parseIdentityRead(x), readB = parseIdentityRead(y);
    const held = readA && readB ? agreedRead(readA, readB) : null;
    if (!(readA && readB) && (readA || readB)) console.log(`[testmovie] a portrait was read only once (the other read did not come back) — not held: compared on nothing this time`);
    if (held) identityHeldCache.set(key, held);
    return held;
  };
  /** A PICTURE's facts, one entry per side asked ("" one person; "LEFT", "RIGHT" the two of a place) — asked ONCE more when
   *  nothing in the answer can be read; still nothing: nulls (compared on nothing — it passes) */
  const seenReads = async (picAbs: string | undefined, ask: string, sides: ReadonlyArray<"LEFT" | "RIGHT" | "">): Promise<Array<IdentityRead | null>> => {
    let reads: Array<IdentityRead | null> = sides.map(() => null);
    for (let t = 0; t < 2 && picAbs && reads.every((r) => !r); t++) { const raw = await readOf(picAbs, ask); reads = sides.map((s) => parseIdentityRead(raw, s)); }
    return reads;
  };
  /** whose face is held to a portrait: a photographed PERSON of the cast — never a creature, the threat, an upload of a
   *  character, or a face the story invented (firstFaces) */
  const portraitOf = (n: string | null | undefined): string | undefined => {
    if (!readsOn || !n) return undefined;
    const c = castActors.find((x) => !!x.faceUrl && firstName(x.name) === firstName(n));
    return c && !isCreature(c) && c.role !== "threat" && (!c.kind || c.kind === "person") ? abs(c.faceUrl) : undefined;
  };
  const portraitRead = async (n: string | null | undefined): Promise<IdentityRead | null> => { const p = portraitOf(n); return p ? heldRead(p, p) : null; };
  /** THE CALM FACE beside the head it was edited from (calmFaceFor): the head's facts against the edit's, on the CLOSE rule
   *  (a beard or moustache there in one and NONE in the other) and on hair colour — the same photo, the same light. */
  const calmHeld = async (picAbs: string | undefined, headAbs: string, src: string, name: string): Promise<boolean> => {
    const held = await heldRead(headAbs, `${src}#head`);
    const [seen] = await seenReads(picAbs, identityAsk(), [""]);
    const diffs = identityDiffs(held, seen, { close: true, colour: true });
    console.log(`[testmovie] the calm face of ${name}, read beside the head it was edited from — head: ${identityLine(held)} | edit: ${identityLine(seen)}${!held || !seen ? " — could not be compared: passed" : diffs.length ? ` — NOT the same: ${diffs.join(", ")}` : " — the same"}`);
    return !diffs.length;
  };
  /** WHOSE FACE IT IS — READ AND LOGGED ONLY (round 6, fix 1 — acted-picture.ts I; ACTED_FACE_SAME=off: not read). The face
   *  in `picRel` (where `crop` says, else where one read of the face turned to us puts it) cut out and put beside `who`'s
   *  CALM head, and asked the strict question. Its answer is WRITTEN IN THE LOG and nothing else: on new faces no rule on it
   *  told a stranger from the right face (proofs6/report-face-gate), so it never draws again and never chooses a try. */
  const faceSameLogged = async (picRel: string | null | undefined, who: string | null | undefined, what: string, crop?: string | null, /** ROUND 9 (3a): where the answer is WRITTEN DOWN as well as logged — the place's verdict, for an admin's eyes (film-seeds.ts → PlaceCheck.faceSame); never a decision, never the board's badge */ noted?: (said: "same" | "not" | "unread") => void): Promise<void> => {
    if (!faceSameOn() || !holdOn || !picRel || !who || !portraitOf(who)) return;
    try {
      // (the calm head when the film has ALREADY made it, else the portrait's head — a read that decides nothing never pays
      //  for a calm-face drawing: the repair of round 6. The log says which head it was.)
      const head = firstName(who) in calmFaces ? await calmFaceFor(who) : await faceCutFor(who);
      if (!head) return;
      const calm = !!calmFaces[firstName(who)];
      const cut = crop !== undefined ? crop : faceCropOf(parseFaceTowardBox(await readWith(abs(picRel), FACE_TOWARD_BOX_ASK, 60)));
      if (!cut) { noted?.("unread"); console.log(`[testmovie] face read — the ${what}: where ${who.trim()}'s face is could not be read — not compared (LOG ONLY)`); return; }
      const pair = await ffPicture([picRel, head], faceSameFilter(cut), true, "facesame");
      if (!pair) { noted?.("unread"); console.log(`[testmovie] face read — the ${what}: the side-by-side could not be made — not compared (LOG ONLY)`); return; }
      const read = parseFaceSame(await readWith(abs(pair), FACE_SAME_ASK, 1024));
      noted?.(read ? (read.same ? "same" : "not") : "unread");
      console.log(`[testmovie] ${faceSameLine(read, { who: who.trim(), what, calm })} — ${pair}`);
    } catch (e) { noted?.("unread"); console.error(`[testmovie] face read — the ${what}: not made (${e instanceof Error ? e.message.slice(0, 120) : e})`); }
  };
  /** ROUND 9 (3a — film-seeds.ts → PlaceCheck): EACH PLACE'S VERDICT, WRITTEN ON THE JOB ROW (ckPlaceChecks) — how many tries,
   *  how the picture was kept, how big its faces are, whether it was carried, what the log-only face read said — so it can
   *  be read through the app (an admin's board state), never only in Render's log. The verdicts already on the row (a
   *  restart; a board's, taken by its film) are read once and kept. Changes no picture. */
  const placeChecks: Record<string, PlaceCheck> = {};
  let placeChecksRead = false;
  const notePlace = async (key: string, check: PlaceCheck): Promise<void> => {
    try {
      if (!placeChecksRead) { placeChecksRead = true; Object.assign(placeChecks, placeChecksOf((await keptOnJob("ckPlaceChecks")) ?? "{}")); }
      placeChecks[key] = check;
      await ckpt({ ckPlaceChecks: JSON.stringify(placeChecks) });
    } catch (e) { console.error(`[testmovie] the place's verdict was not written: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  };
  /** a PHOTOGRAPHED person of the cast — a portrait that is a person's, never a creature, the threat or a character (the
   *  same rule as portraitOf, whatever the reads' switch says) */
  const photographedPerson = (n: string | null | undefined): boolean => {
    const c = n ? castActors.find((x) => !!x.faceUrl && firstName(x.name) === firstName(n)) : undefined;
    return !!c && !isCreature(c) && c.role !== "threat" && (!c.kind || c.kind === "person");
  };
  /** …and STILL LIPS and THE SOUND LINE (items 8 and 9 of the same review, below): a spoken or wordless acted film with the grammar */
  const quietOn = grammar.on && !cartoon && !sing;
  let postureScene = "";
  let postureGate = false;
  /** THE PLACES A PLACE'S PICTURE MAY TAKE AFTER — the hair it is held to (firstPlace), the two it is carried from
   *  (carryFrom), the clothes a one-person place wears (soloMasterFor → before): every other place that has a picture, as
   *  always. With a board's seeds (fromBoard) every place may have its picture before the film begins, so only the places
   *  BEFORE it in the film's order count — a seed drawn again never takes after a later place (critique 18). A film drawn
   *  shot by shot has pictures only of earlier places: the same answer. */
  const placesBefore = (locKey: string): string[] => (fromBoard ? locOrder.slice(0, Math.max(0, locOrder.indexOf(locKey))) : locOrder.filter((k) => k !== locKey));
  /** (ROUND 11 — what the picture of the place `locKey` is told of its clock: acted-grammar.ts → placeClockNote; "" none) */
  // (THE OVERFIT AUDIT's review, 2026-12-06 — §3.5, the place half; the owner: "millions of films … all realms": a world of its own
  //  is told its clock as its insert is drawn — never a red-LED clock in a Fantasy tavern; `digital: !tmpl.ownWorld`)
  const clockOf = (locKey: string): string => placeClockNote(treatment.scenes, { places: treatment.scenes.map((_, j) => locKeyAt(j)), at: locKey, digital: !tmpl.ownWorld });
  const masterFor = async (locKey: string, where: string, roomRef?: string, action?: string, thingIn?: boolean): Promise<Master | undefined> => {
    if (!isTwoHander) return undefined;
    // (A PLACE WHERE ONE OF THE TWO IS ALONE has a ONE-person picture — soloMasterFor, below; one that will not come, or
    //  comes with somebody else in it, leaves the place the two's, as it always was)
    // (…and a place this film ALREADY drew with the two — a film picked up after a restart whose one-person picture had not
    //  come — stays the two's: half its shots are made, and a one-person picture now would change the place mid-scene)
    if (soloBy[locKey] && masters[locKey]?.url && !soloMasters[locKey]?.url) {
      console.log(`[testmovie] solo place "${locKey.slice(0, 40)}": this film already drew it with the two — it stays the two's`);
      delete soloBy[locKey];
    }
    if (soloBy[locKey]) {
      const solo = await soloMasterFor(locKey, where, shutNow ? [action, shutNow].filter(Boolean).join(" ") : action);
      if (solo) return solo;
      // (…a seed job that left it because it was told to stop does not go on to draw the two there instead)
      if (opts.seedsOnly && (await seedsStopped())) return undefined;
      console.error(`[testmovie] solo place "${locKey.slice(0, 40)}": its one-person picture did not come — the place is drawn with the two, as before`);
      delete soloBy[locKey];
    }
    if (masters[locKey]?.url) return masters[locKey];
    // (AN EPISODE: a place it shares with the last one is drawn FROM that one's picture, as its room — the same tent —
    //  and the place it opens in, from the last frame: roomFor, below. A frame the maker approved wins, as it always has.)
    roomRef = roomRef || roomFor(locKey);
    // (the place's picture STANDS UP: a low pose of its first moment is the clip's to act — uprightNote, set by the caller)
    if (action && uprightNow) action = `${action} ${uprightNow}`;
    if (action && placeAlsoNow) action = `${action} ${placeAlsoNow}`;
    // ROUND 11 — THE PLACE'S CLOCK IS ITS INSERT'S CLOCK (acted-grammar.ts → placeClockNote; ACTED_CLOCK_SAME=off: ""). The 12-02
    // board drew the station with a round analog wall clock at about 3:40, while its insert is "a digital clock mounted above the
    // nurses station" reading 2:30: a place with a clock insert is told THAT clock, in the insert's words and with its reading, and
    // no other. Said after the facts at the head of the moment (placeMoment), where a long scene never cuts it off — with
    // ACTED_FACTS_FIRST on (the moment as it was, with it off: tests/acted-identity-reads.test.ts).
    const clockSaid = postureOn && factsFirstOn() ? clockOf(locKey) : "";
    if (clockSaid) console.log(`[testmovie] "${locKey.slice(0, 40)}" — its picture is told its clock: ${clockSaid.slice(0, 200)}`);
    // (FACTS FIRST — acted-picture.ts → placeMoment: the scene's own words, and each note said after them, kept apart)
    const sceneSaid = action || "";
    // (THE SHOT GATE · CLOSED_BACK — the twelfth film's four strangers all stood in a corridor or a doorway running away behind the
    //  two: the place's picture is told a near wall, a window or a shut door behind them, a corridor framed across — never "nobody
    //  else" where its words put somebody there; none in the open air. ACTED_CLOSED_BACK=off: clearAir's words alone, as before)
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.2. The owner: "we plan to have millions of films made with all realms of generations and
    //  requests". Strangers in the corridor read as GHOSTS only in the twelfth nurse film; everywhere else people in the background
    //  and depth are normal — a café or an office came out empty, and a hallway walk-and-talk contradicted its own walking staging.
    //  So the closed background is a horror film's only, and never where the place was dealt "walk".)
    // (…but a HORROR walk keeps its "nobody else" — the review of §3.2: the twelfth film's walker behind shot 6 stood in exactly
    //  a walk's picture, "Valentina and Jamal walk together down the corridor", and the gate's COUNT only records. The wall /
    //  corridor-across half stays off a walk: its staging has the way they came stretch away behind them. acted-grammar.ts →
    //  closedBackWalk; any other genre: nothing.)
    const backSaid = tmpl.key === "horror" ? closedBackFor(where, process.env, { scene: action || "", others: thingIn }) : "";
    const airSaid = [clearAir(where, action, opts.topic), stagingAt.get(locKey) === "walk" ? closedBackWalk(backSaid) : backSaid].filter(Boolean).join(" ");
    // (what the story's things are made of is said beside the place's picture too: madeOf — and, in a photographed
    //  film, that the air is clear unless the story's own words name smoke, steam or fog: clearAir)
    action = [action, madeOf, clearAir(where, action, opts.topic)].filter(Boolean).join(" ") || undefined;
    // (THE SAME HAIR IN EVERY PLACE: each one's hair, as read off their photo, is said beside every place's picture — and a
    //  LATER place's picture is looked at against the film's FIRST: `firstPlace`, below)
    const hairSaid = hairNoteFor(spkA, spkB);
    if (hairSaid) action = [action, hairSaid].filter(Boolean).join(" ");
    const firstPlace = hairSaid ? placesBefore(locKey).map((k) => masters[k]).find((m) => !!m?.url) : undefined;
    // The master two-shot is the WHOLE film's seed — nano-banana occasionally returns null,
    // which hard-killed the render with "no seed frame". Retry a few times before giving up.
    // …and a master that doesn't LOOK like the people who were cast is the wrong film from its first
    // frame (owner: "the avatar is not Madalynn"). So each try is checked against the cast photos and
    // re-drawn if a cast member isn't recognisably there; the last try is kept either way, so a picky
    // check can never stop a film.
    const faceA = faceFor(spkA), faceB = faceFor(spkB);
    const nameOf = (sp: string) => (castActors.find((c) => firstName(c.name) === firstName(sp))?.name || sp || "").trim() || sp;
    // THE STAGING this location was dealt (acted-staging.ts): how far apart the two are, where the camera is.
    // A new way of asking must never cost a film its seed — so when the staged tries drew NOTHING, the last
    // try asks for the picture the way it always was asked for; and the master remembers what it was drawn as.
    const dealt = stagingAt.get(locKey) || undefined;
    let url: string | null = null;
    let drawnAs: ActedStaging | undefined;
    let castOk = true;
    // (the moment as the place's picture is told it — each try adds how its people are held up: postureNote)
    const placeAction = [action, shutNow].filter(Boolean).join(" ") || undefined;
    // (ROUND 12 — runStandsPlace, below the stretch's plan: this place's two stand where its solo stretch stands — drawn as if a try
    //  had already come back with somebody low: a dealt "levels" is "depth", and its posture sentence is RUN_STANDS)
    const runStandsHere = !!runStandsPlace && locKey === runStandsPlace;
    let floored = runStandsHere;
    // HELD TO THEIR PORTRAITS (the sixth film — readsOn): every try that passed the looks below is READ — both people in one
    // look — and put beside their portraits' facts. Hair worn loose against tied, hair cut, a beard or a moustache gone,
    // glasses: drawn ONCE more with the portrait's facts spelled out at the head of its moment (`idSay` — the hair line
    // said at the END of the moment is past what the picture model is given of it: renderSideBySideTwoShot keeps its first
    // 560 characters); still not as the photos — the better of the two is kept and the log says "[film] held". Only when
    // BOTH of the two are photographed people whose portraits could be read (each read tells only which side is less like
    // whom). Every place's picture, the first one too; the look at a later place beside the FIRST (sameHairAsk) is then
    // not asked — the portrait is the one reference, and the first place may itself be the one that was wrong.
    const idHeld = readsOn && !creatureNamed(spkA) && !creatureNamed(spkB) ? await Promise.all([portraitRead(spkA), portraitRead(spkB)]) : [null, null];
    const idOn = !!idHeld[0] && !!idHeld[1];
    /** THE HAIR, READ CLOSE (round 6, fix 4 — acted-picture.ts K; ACTED_HAIR_CROP=off: not read). The eighth film's station
     *  picture was read "hair LOOSE" for VALENTINA's ponytail: in a wide frame her head is a seventh of its height and a
     *  low ponytail hangs like loose hair. Where hair is compared, a portrait reads LOOSE (medium or long) and the pair read
     *  found nothing wrong with it, that one is cut out — head and shoulders, by one read of where both heads are — and
     *  read alone; held loose and read tied or gathered is "hair worn", as if the pair read had found it (the redraw is told
     *  so, the try is scored so). Which side is whom is the pair read's own answer; when it cannot tell, nothing is read. */
    const hairClose = async (picRel: string, left: IdentityRead | null, right: IdentityRead | null, d: { a: string[]; b: string[] }): Promise<void> => {
      if (!hairCropOn() || !readsHair || !idOn || !picRel) return;
      const sides = pairSides(left, right, idHeld[0], idHeld[1], { hair: readsHair });
      if (!sides) return;
      for (const [held, diffs, sp, aSide] of [[idHeld[0], d.a, spkA, true], [idHeld[1], d.b, spkB, false]] as Array<[IdentityRead | null, string[], string, boolean]>) {
        if (!hairCropWanted(held) || diffs.includes("hair worn")) continue;
        const side: "left" | "right" = aSide === (sides === "a-left") ? "left" : "right";
        // (one cut-out and one read per picture and side — a try's score reads the try again, never its cut-out: the repair of round 6)
        const memoKey = `${picRel}|${side}`;
        let made = hairCrops.get(memoKey);
        if (!made) {
          made = (async () => {
            const crop = bustCropOf(await facesBoxOfPic(picRel), side);
            const cut = crop ? await ffPicture([picRel], crop, false, "haircrop") : "";
            return { crop, cut, seen: cut ? parseHairCrop(await readWith(abs(cut), HAIR_CROP_ASK, 160)) : null };
          })();
          hairCrops.set(memoKey, made);
        }
        const { crop, cut, seen } = await made;
        if (!cut) { console.log(`[testmovie] the hair, read close — ${nameOf(sp)} (${side}): ${crop ? "the cut-out could not be made" : "where the heads are could not be read"} — not read`); continue; }
        const more = hairCropDiffs(held, seen).includes("hair worn");
        console.log(`[testmovie] the hair, read close — ${nameOf(sp)} (${side}, ${cut}): ${seen ? `${identityLine(seen)}${seen.gathered ? ` · gathered ${seen.gathered}` : ""}` : "(could not be read)"} — ${more ? "NOT worn as in the photo (tied or gathered): counted as the pair read's own difference" : "as the photo"}`);
        if (more) diffs.push("hair worn");
      }
    };
    let idSay = "";
    let idFirst: { url: string; drawnAs: ActedStaging | undefined; misses: number } | null = null;
    /** (its address again, as a plain string — the type checker cannot follow `url` back through idFirst) */
    let idFirstUrl = "";
    let idDone = false;
    /** (ROUND 15 · S3 — ACTED_PLACE_SMILE: the differences the portraits' read found in the picture KEPT NOT as their photos —
     *  what a try sent back only for a smile is weighed against after the tries: placeSmileBack. Read only there.) */
    let keptMisses: number | null = null;
    // FACTS FIRST (the seventh film — acted-picture.ts → placeMoment). The portraits' facts were said only to a REDRAW, and
    // the hair line and the posture note at the END of the moment — past the 560 characters (240 for the close two-shot) the
    // picture model is given of it. With the grammar on a photographed film: who the two are (their portraits' read facts,
    // short) and how they stand (the posture, short) FIRST, on the first draw; the scene's own words after them, cut at a
    // sentence or a clause when they must be; the notes after it only as far as they fit. ACTED_FACTS_FIRST=off: as before.
    const factsOn = postureOn && factsFirstOn();
    // (…and where the story's own words DO restyle the hair, nothing is said of how it is worn — round 6, fix 4: the hair line
    //  said "never tied back" without asking. ACTED_RESTYLE_SCOPE=off: as before.)
    const factsSaid = factsOn && idOn ? factsShort(restyleScopeOn() ? [{ name: nameOf(spkA), held: idHeld[0], restyled: !readsHair }, { name: nameOf(spkB), held: idHeld[1], restyled: !readsHair }] : [{ name: nameOf(spkA), held: idHeld[0] }, { name: nameOf(spkB), held: idHeld[1] }]) : "";
    // (…and the story's description of ANYBODY ELSE in it — withLooks — is said as a whole item after them, never cut at a
    //  clause with its bracket left open: acted-picture.ts → splitWhoElse. Repair, 2026-12-02: "the patient in bed nine." and
    //  nothing of the frail woman in her eighties, while 85 of the 560 characters went unused.)
    const sceneParts = splitWhoElse(sceneSaid);
    // THE TWO AS THE FILM FIRST SHOWED THEM (the seventh film — acted-picture.ts → carryTwoPicture). Room nine's picture of
    // the two failed the look against the photos three times and the last try was kept: from there to the end VALENTINA was
    // a ponytailed stranger and JAMAL another man, and every later shot in the room was cut from it. A LATER place's picture
    // is now drawn with the film's FIRST place's picture — the right faces in the right clothes, already looked at — as the
    // reference of who the two are and what they wear (reference 1), each one's own head after it (2, 3; the thing, 4), told
    // that these are the same two in the same clothes, now here — and nothing of that first room. The same two of the same
    // film, photographed people with portraits; a place with a staging (the words are a staged picture's); never a place
    // drawn from a room the maker approved or an episode carried (its room is its first reference). The tries are looked at
    // exactly as before. ACTED_PLACE_CARRY=off: every place drawn as before.
    // (`placeCarry` — not the film's continuity switch, `carryOn`, further down: this one is the place's own)
    const placeCarry = postureOn && placeCarryOn() && !castHasCreature && !creatureNamed(spkA) && !creatureNamed(spkB) && !!faceA && !!faceB;
    // ROUND 9 — THE CAST'S OWN FACES IN EVERY PLACE'S PICTURE (acted-picture.ts M; the ninth film's board drew strangers for
    // VALENTINA and JAMAL, head to toe in a dark corridor, and room nine was drawn from them). Two PHOTOGRAPHED people of the
    // cast, with the grammar; never a creature, a cartoon or a drawn film. M1: asked for from the waist up, each try that
    // passed the looks MEASURED (too small → drawn again; all too small → the biggest kept, marked `small`, never carried
    // from); M2: the photos first (renderSideBySideTwoShot → photoLead); M3: a carried place shown the photos' own heads.
    // ACTED_ANCHOR_FACES=off: every place's picture asked, referenced, tried and kept exactly as before.
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.2, the owner: "millions of films … all realms of generations and requests": never a
    //  place whose moment is a fight, a dance, a chase, a run, a climb or a jump — waist-up with big heads is two people standing
    //  still; acted-picture.ts → anchorMoving. Such a place is drawn as it was before the anchor.)
    const anchorOn = postureOn && anchorFacesOn() && !anchorMoving(sceneSaid) && !castHasCreature && !creatureNamed(spkA) && !creatureNamed(spkB) && photographedPerson(spkA) && photographedPerson(spkB) && !!faceA && !!faceB;
    if (postureOn && anchorFacesOn() && anchorMoving(sceneSaid)) console.log(`[testmovie] "${locKey.slice(0, 40)}" — its moment moves the whole body (a fight, a dance, a chase, a run, a climb or a jump): not drawn waist-up for big heads`);
    const pairKeys = [firstName(spkA), firstName(spkB)].sort().join("|");
    // (…and a place kept with faces too small to recognise is never what a later place is drawn from — round 9, M1)
    const carryFrom: Master | undefined = placeCarry && !roomRef
      ? placesBefore(locKey).map((k) => masters[k]).find((m) => !!m?.url && !m.strangers && [m.a, m.b].sort().join("|") === pairKeys && !m.small)
      : undefined;
    if (carryFrom) console.log(`[testmovie] "${locKey.slice(0, 40)}" — drawn with the film's first place's picture as the reference of the two (the same faces, the same clothes, now here)`);
    /** (round 9, 3a/3d: WHICH place it is carried from — written with the picture when the kept try was drawn from it) */
    const carryKey = carryFrom ? placesBefore(locKey).find((k) => masters[k] === carryFrom) || "" : "";
    const carriedUrls = new Set<string>();
    /** a picture drawn from `refs` on the place two-shot's OWN ladder (removeLetterbox; the one clothed look) — null: none
     *  would come. (Repair, 2026-12-02: it was the story's ladder, whose second rung — Seedream — cuts the ask to 3,853 of its
     *  7,717 characters and lost what reference 1 is NOT, who is who and the night; renderSideBySideTwoShot never used it.) */
    const drawOnLadder = async (prompt: string, refs: string[], what: string): Promise<string | null> => {
      for (const model of [STORY_MODEL, STORY_LAST_MODEL]) {
        try {
          const made = await removeLetterbox(await persistRemote(await repRun(model, storyPictureInput(model, { prompt, refs, aspect }), 180_000), "jpg"));
          const pic = made ? await clothedOrDropped(made, aspect) : null;
          if (pic) return pic;
        } catch (e) { console.error(`[testmovie] ${what} on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
      }
      return null;
    };
    /** the two heads a carried picture is shown — each one's CALM head where it came (calmFaceFor: no portrait's grin in a
     *  frightened place), else the head (no garment of the portrait's — faceCutFor) */
    const carryHeads = async (): Promise<string[] | null> => {
      const [hA, hB] = [await calmFaceFor(spkA), await calmFaceFor(spkB)];
      // (ROUND 9 — M3: …and after them each one's OWN PHOTO's head — pixel-true, free, it cannot drift: the FACES. The ninth
      //  film's room nine was shown only generated images of the two — the first place's picture and the calm edits)
      // (…but a calm head that did not come IS the photo's head — calmFaceFor hands it back: then the photos alone, never the
      //  same head twice and never told it is the face AT REST, the portrait's grin in a frightened place — repair of round 9,
      //  review-render; acted-picture.ts → anchorRefs(false): [place, photo A, photo B, thing?])
      if (anchorOn) {
        // (THE OVERFIT AUDIT, 2026-12-06 — §3.9. The owner: "There can be grins in horror movies homie" / "millions of films … all
        //  realms of generations and requests". The face AT REST came from the frightened nurse film; in a comedy or a romance the
        //  second place's warm or exasperated moment came out blank. A held (horror) film only: every other genre takes the
        //  photos for who they are, and "this moment's own expression" — carryDraw's `bare`.)
        const [fA, fB] = [await faceCutFor(spkA), await faceCutFor(spkB)];
        if (!hA || !hB || !fA || !fB) return null;
        return grammar.restraint && hA !== fA && hB !== fB ? [hA, hB, fA, fB] : [fA, fB];
      }
      return hA && hB ? [hA, hB] : null;
    };
    /** THIS place's picture, drawn from the first place's (above) — in the staging and with the moment any try has */
    const carryDraw = async (from: Master, staging: ActedStaging, act: string | undefined, setting: string): Promise<string | null> => {
      const heads = await carryHeads();
      const fromAbs = abs(from.url);
      if (!heads || !fromAbs) return null;
      const thingRef = thingIn && threat ? abs(threat.img) || threat.img : "";
      // (the moment as renderSideBySideTwoShot gives a staged picture it: dressed where it is in water, its first 560 characters)
      const moment = dressedInWater(act || "").replace(/\s+/g, " ").trim().slice(0, MOMENT_STAGED);
      // (the calm heads did not come: the photos are 2 and 3, the thing 4 — carryHeads)
      const bare = anchorOn && heads.length === 2;
      const prompt = carryTwoPicture({
        staging, setting, nameA: nameOf(spkA), nameB: nameOf(spkB), sideA: sideForMaster(from)(spkA), sideB: sideForMaster(from)(spkB),
        // (THE OVERFIT AUDIT, 2026-12-06 — §4.1, the owner: "There can be grins in horror movies homie": a place whose own words
        //  smile is drawn without the genre's face mood — smileSaid; the renderSideBySideTwoShot ask below, the same)
        lookA: castLooks[firstName(spkA)], lookB: castLooks[firstName(spkB)], act: moment, mood: smileSaid(sceneSaid) ? "" : tmpl.faceMood, look: genreLook(tmpl.key, tmpl.sceneHint), comp, ownWorld: tmpl.ownWorld,
        // (THE OVERFIT AUDIT's review, 2026-12-06 — §4.5, the owner: "millions of films … all realms": a Fantasy or Sci-Fi place
        //  whose words name a glow is never told "nothing glows" — glowAllowed; the same for every picture of a place below)
        glow: glowAllowed(tmpl.key, where, sceneSaid),
        thingNote: thingRef && threat ? thingBound({ name: threat.name, refNo: anchorOn ? anchorRefs(!bare).thing : CARRY_THING, look: threat.look, ...(plain ? { plain: true } : {}) }) : "",
        ...(anchorOn ? { anchor: true } : {}),
        ...(bare ? { noCalm: true } : {}),
      });
      return prompt ? drawOnLadder(prompt, [fromAbs, ...heads, ...(thingRef ? [thingRef] : [])], "a later place's picture, drawn from the first place's") : null;
    };
    /** every try, as it is scored when none passes (bestPlaceTry, after the tries) */
    const placeTries: Array<PlaceTry & { drawnAs: ActedStaging | undefined }> = [];
    // (a picture KEPT with the reads finding it NOT as their photos — "[film] held", below — is marked as a place kept with
    //  strangers is: no later place is drawn from it (carryFrom), nor the reveal's two (firstTwo). Repair, 2026-12-02: a
    //  first place kept with a ponytail for loose hair was the reference every later place was told to copy the hair of.)
    let heldWrong = false;
    // (ROUND 9 — M1: every try that passed every other look, with how big its faces are; whether one was big enough — or its
    //  size could not be read, which passes; and how the place's picture was kept, for its verdict — 3a)
    const sized: Array<{ url: string; drawnAs: ActedStaging | undefined; share: number | null; heldWrong: boolean }> = [];
    let sizeOk = false;
    let keptHow: PlaceCheck["kept"] = "passed";
    /** (the last try, kept with a LIKENESS look it failed — the hair or face not as the first place: "KEPT (the last try)") */
    let lastLookUrl = "";
    /** (…and the last try kept with somebody on the floor — the posture look: written in the verdict for an admin's eyes as
     *  `floor`, never as "last": a posture is no doubt about whose faces they are — repair of round 9, both reviews) */
    let floorUrl = "";
    // ROUND 15 · S3 — THE PLACE'S PICTURE, LOOKED AT FOR A SMILE (acted-picture.ts → placeSmileFor; ACTED_PLACE_SMILE). The twelfth
    // film ("The Pillow's Secret", 2026-12-05): its board's corridor came back with VALENTINA grinning, then with both. A horror
    // film with the beats, photographed, no creature, the film's thing not in this place's first moment, and no smile in the
    // place's own words (smileSaid: "A little girl in a nightgown grins from the doorway" is the script's smile). `smileReads`:
    // what each try read (the verdict's `smile` — the KEPT picture's); `grinBack`: the first try sent back for a smile (after the
    // tries: never traded for a stranger); `grinsSent`: how many were. With the switch off smileLook is false: none is set.
    // (tmpl.key, not `horror` — declared later in the film; masterFor serves the first place and every later one alike)
    const smileLook = placeSmileFor({ on: placeSmileOn(), horror: tmpl.key === "horror", beats: grammar.beats, photographed: !drawn && !cartoon, creature: castHasCreature || creatureNamed(spkA) || creatureNamed(spkB), thingInView: !!thingIn && !!threat, smilesHere: smileSaid(sceneSaid) });
    const smileReads = new Map<string, boolean | null>();
    let grinBack: { n: number; url: string; drawnAs: ActedStaging | undefined } | null = null;
    let grinsSent = 0;
    // (a DRAWN film gets a fourth try: its opening picture stood Mei with her back to us after two looks — "The Hour She Named")
    for (let attempt = 0; attempt < (drawn ? 4 : 3); attempt++) {
      // (THE BOARD'S SEEDS: a seed job told to stop — its film has started, and waited its while for this place — leaves the
      //  place at its next try; the film draws it, and it is never drawn twice. Never in a film: only a seed job asks.)
      if (opts.seedsOnly && attempt > 0 && (await seedsStopped())) return undefined;
      // (a picture that came back with somebody on the floor is drawn again with both on their feet: `floored`)
      // (its type said: whether this try is drawn from the first place's picture turns on it — the checker cannot follow it round)
      const staging: ActedStaging | undefined = attempt === 2 && !url ? undefined : floored && dealt === "levels" ? "depth" : dealt;
      const postureSaid: string = postureOn && !castHasCreature ? postureNote({ staging, where, scene: postureScene, stand: floored }) : "";
      // (ROUND 12: …said as RUN_STANDS where the stretch stands — postureShort hands it on as it is)
      const posture: string = runStandsHere && postureSaid ? RUN_STANDS : postureSaid;
      // (FACTS FIRST, above: the redraw's own words for what was wrong, then both short, then how they stand — then the scene)
      const action: string | undefined = factsOn
        ? placeMoment({ head: [idSay, factsSaid, postureShort(posture, anchorOn), sceneParts.whoElse, clockSaid, shutNow], scene: sceneParts.scene, notes: [madeOf, airSaid, hairSaid], budget: staging ? MOMENT_STAGED : MOMENT_CLOSE }) || undefined
        : [idSay, placeAction, posture].filter(Boolean).join(" ") || undefined;
      const tryUrl: string | null = carryFrom && staging
        ? await carryDraw(carryFrom, staging, action, nightSetting(cleanSetting(where), opts.topic, action))
        : await removeLetterbox(await renderSideBySideTwoShot({ roomRefUrl: roomRef, faceA, faceB, descA: bibleFor(spkA), descB: bibleFor(spkB), nameA: nameOf(spkA), nameB: nameOf(spkB), ...(anchorOn ? { photoLead: true } : {}), lookA: faceA ? castLooks[firstName(spkA)] : undefined, lookB: faceB ? castLooks[firstName(spkB)] : undefined, glow: glowAllowed(tmpl.key, where, sceneSaid), genreLook: genreLook(tmpl.key, tmpl.sceneHint), creatureA: creatureNamed(spkA), creatureB: creatureNamed(spkB), staging, action, mood: smileSaid(sceneSaid) ? "" : tmpl.faceMood, setting: nightSetting(cleanSetting(where), opts.topic, action), style: twoStyle, ...(drawn ? { drawnLook: tmpl.sceneHint } : {}), aspect, thing: thingIn && threat ? { url: abs(threat.img) || threat.img, name: threat.name, look: threat.look, ...(plain ? { plain: true } : {}) } : null, ownWorld: tmpl.ownWorld, dressed: dressFor }));
      // (a picture came back, or did not — either way the film is at work, and says so: see `say`)
      await say(alive);
      if (!tryUrl) continue;
      if (carryFrom && staging) carriedUrls.add(tryUrl);
      // (kept by reference: a look below that SENDS IT BACK marks it — bestPlaceTry keeps a try no look sent back first)
      const tried: PlaceTry & { drawnAs: ActedStaging | undefined } = { n: attempt + 1, url: tryUrl, seen: 0, misses: null, drawnAs: staging };
      placeTries.push(tried);
      url = tryUrl;
      drawnAs = staging;
      castOk = true;
      for (const sp of [spkA, spkB]) {
        if (!faceFor(sp)) continue;
        // a person by their look in words (the check every approved film was made with); a character by its picture —
        // and a person the STORY invented (no look in words) by the face the film first showed (cutFirstFaces): in "She
        // Smiles From the Shallows" the short-haired redhead came back at the lake with a long auburn ponytail, and the
        // black bob as long brown hair under a beanie, while the words-only check had nothing to compare them with
        const firstSeen = !castLooks[firstName(sp)] && !!firstFaces[firstName(sp)];
        const there = creatureNamed(sp) || firstSeen ? await characterIsIn(abs(tryUrl), faceFor(sp)) : await castIsIn(abs(tryUrl), castLooks[firstName(sp)] || "", false);
        if (!there) castOk = false;
      }
      // (…and both of their faces are toward us: looked at on the first two tries — the last is kept either way)
      const facesOk = !castOk || attempt >= (drawn ? 3 : 2) || (castHasCreature && !drawn) ? true : await bothFacesSeen(abs(tryUrl));
      // THE POSTURE GATE: nobody squats, crouches, kneels or sits on the floor unless the story's own words say so. Looked
      // at on every try that passed the two looks above — the last one too, so the log says what the film was made from.
      if (castOk && facesOk && postureGate) {
        const onFloor = floorPoseSeen(await lookAt(abs(tryUrl), floorPoseAsk));
        const lastTry = attempt >= (drawn ? 3 : 2);
        console.log(`[testmovie] posture gate — ${locKey.slice(0, 40)} (${staging || "as it always was"}), try ${attempt + 1}: ${onFloor ? `somebody is on the floor and the story did not say so — ${lastTry ? "KEPT (the last try): LOOK at this place's picture" : "redrawing with both on their feet"}` : "nobody on the floor"}`);
        if (onFloor && !lastTry) { floored = true; tried.rejected = true; continue; }
        if (onFloor) floorUrl = tryUrl;
      }
      // THE SAME HAIR AND FACE AS THE FILM'S FIRST PLACE (item 14): a later place's picture that passed the looks above is
      // put beside the first place's — the same hair, worn the same way, the same people at the same age — and drawn again
      // when the look says no; the last try is kept either way, and the log says so.
      if (castOk && facesOk && firstPlace?.url && !idOn) {
        const sameHair = lookSaysYes(await lookTwo(abs(tryUrl), abs(firstPlace.url), sameHairAsk([spkA, spkB])));
        const lastTry = attempt >= (drawn ? 3 : 2);
        console.log(`[testmovie] the same hair in every place — ${locKey.slice(0, 40)}, try ${attempt + 1}: ${sameHair ? "both as the film first showed them" : `somebody's hair or face is NOT as in the film's first place — ${lastTry ? "KEPT (the last try): LOOK at this place's picture" : "redrawing"}`}`);
        if (!sameHair && !lastTry) { tried.rejected = true; continue; }
        if (!sameHair) lastLookUrl = tryUrl;
      }
      // ROUND 9 — M1: THE FACES, MEASURED (acted-picture.ts → headShares, ANCHOR_HEAD_MIN, ANCHOR_FAR_MIN). A try that passed the
      // looks above is measured by the read of where both heads are (facesBoxOfPic — the read the hair read close and the
      // face read make of the same picture anyway): the NEARER head under 17% of the picture's shorter side, or the farther
      // under 12%, is drawn again — the ninth film's corridor (11–15%) held strangers, the eighth film's station (17–21%) the
      // right faces. (Repair of round 9, review-render: the line was the SMALLER head at 17% — the eighth station's far head
      // read 17%, and the one a staging puts a few steps back is drawn at 13–16%; and the size was read AFTER the reads
      // against the portraits below, so a try sent back for it had paid for those first: it is read before them now.) Every
      // try too small: the biggest is kept (after the tries). A size that cannot be read passes, as every look does — but on
      // the last try, when an earlier try WAS measured, an unread one does not win over it: it joins them, and the biggest
      // MEASURED is kept (marked small — the board says so).
      let sizedNow: (typeof sized)[number] | null = null;
      if (castOk && facesOk && anchorOn) {
        const { small: share, big } = headShares(await facesBoxOfPic(tryUrl), aspect);
        const lastTry = attempt >= (drawn ? 3 : 2);
        const tooSmall = headsTooSmall(share, big);
        const unreadLast = share === null && lastTry && sized.length > 0;
        if (tooSmall || unreadLast) { sizedNow = { url: tryUrl, drawnAs: staging, share, heldWrong: false }; sized.push(sizedNow); }
        else sizeOk = true;
        const pc = (v: number | null) => `${Math.round((v ?? 0) * 100)}%`;
        console.log(`[testmovie] the faces' size — ${locKey.slice(0, 40)}, try ${attempt + 1}: ${share === null ? (unreadLast ? "could not be read — the last try: an earlier try's measured faces are not passed over for it" : "could not be read — passed") : `the nearer head is ${pc(big)} and the farther ${pc(share)} of the picture's shorter side (at least ${pc(ANCHOR_HEAD_MIN)} and ${pc(ANCHOR_FAR_MIN)}) — ${!tooSmall ? "large enough" : lastTry ? "too small to recognise a face, and this was the last try" : "too small to recognise a face — drawn again"}`}`);
        if (tooSmall && !lastTry) continue;
      }
      // ROUND 15 · S3 — THE PLACE'S PICTURE, LOOKED AT FOR A SMILE (acted-picture.ts → PLACE_SMILE_ASK, PLACE_SMILE_TILE, placeSmileSaid;
      // ACTED_PLACE_SMILE — smileLook, above). The twelfth film ("The Pillow's Secret", 2026-12-05): the board's corridor came back
      // grinning, twice in five draws, and nothing looked. A try that passed the looks above is cut WHOLE, 1280 px wide, and read
      // by lookAt (Haiku, four tokens — the model the ask was calibrated on, 31 of 31 stills) — before the read against the
      // portraits, so a try sent back for a smile has not paid for it. YES before the last try: marked `grin` (never `rejected`),
      // remembered (grinBack — after the tries a smile is never traded for a stranger), and drawn again, told PLACE_NO_SMILE first
      // in its moment when nothing else is said there (beside the portraits' words it cuts the clock's note). YES on the last
      // try: kept, as every look keeps its last. NO, or no clear answer: passed. One line per read; the kept one's on the verdict.
      if (castOk && facesOk && smileLook) {
        const lastTry = attempt >= (drawn ? 3 : 2);
        const tile = await ffPicture([tryUrl], PLACE_SMILE_TILE, false, "smile");
        const grin = tile ? parseTakeLook(await lookAt(abs(tile), PLACE_SMILE_ASK)) : null;
        smileReads.set(tryUrl, grin);
        const untold = grin === true && !lastTry && !!idSay && idSay !== PLACE_NO_SMILE;
        console.log(`[testmovie] the place's picture, looked at for a smile — ${locKey.slice(0, 40)} (${staging || "as it always was"}), try ${attempt + 1}: ${placeSmileSaid(grin, { last: lastTry, untold })}${tile ? ` — ${tile}` : ""}`);
        if (grin === true) tried.grin = true;
        if (grin === true && !lastTry) {
          grinsSent++;
          if (!grinBack) grinBack = { n: attempt + 1, url: tryUrl, drawnAs: staging };
          if (!idSay) idSay = PLACE_NO_SMILE;
          continue;
        }
      }
      // HELD TO THEIR PORTRAITS (above — readsOn): read, compared, drawn once more; the better of the two kept
      if (castOk && facesOk && idOn && !idDone) {
        const lastTry = attempt >= (drawn ? 3 : 2);
        const [left, right] = await seenReads(abs(tryUrl), identityPairAsk(), ["LEFT", "RIGHT"]);
        const d = identityPairDiffs(left, right, idHeld[0], idHeld[1], { hair: readsHair });
        if (left || right) await hairClose(tryUrl, left, right, d);
        const misses = d.a.length + d.b.length;
        const what = `${nameOf(spkA)} ${d.a.join(", ") || "as the photo"}; ${nameOf(spkB)} ${d.b.join(", ") || "as the photo"}${d.sure ? "" : " (which of the two could not be told)"}`;
        if (!left && !right) console.log(`[testmovie] held to the portraits — ${locKey.slice(0, 40)}, try ${attempt + 1}: the picture could not be read — passed`);
        else if (!misses) console.log(`[testmovie] held to the portraits — ${locKey.slice(0, 40)}, try ${attempt + 1}: both as their photos (left: ${identityLine(left)} | right: ${identityLine(right)})`);
        else if (!idFirst && !lastTry) {
          idFirst = { url: tryUrl, drawnAs, misses };
          idFirstUrl = tryUrl;
          const told: string = [d.a.length ? identityWords(nameOf(spkA), idHeld[0], d.a) : "", d.b.length ? identityWords(nameOf(spkB), idHeld[1], d.b) : ""].filter(Boolean).join(" ");
          idSay = told;
          // (ROUND 15 · S3 — ACTED_PLACE_SMILE: a place a smile sent back keeps its no-smile words through this redraw ONLY when the
          //  portraits give it none of theirs — the two together cut the clock's note at the head of the moment: never cut)
          if (grinsSent && !told) idSay = PLACE_NO_SMILE;
          console.log(`[testmovie] held to the portraits — ${locKey.slice(0, 40)}, try ${attempt + 1}: NOT as their photos (${what}; left: ${identityLine(left)} | right: ${identityLine(right)}) — drawn again, told: ${idSay || "(nothing more to say)"}`);
          continue;
        } else {
          // (still not as the photos, or the last try: the one with FEWER differences is kept — the redraw when they tie)
          const first: { url: string; drawnAs: ActedStaging | undefined; misses: number } | null = idFirst;
          const keepFirst: boolean = !!first && first.misses < misses;
          if (keepFirst && first) { url = idFirstUrl; drawnAs = first.drawnAs; }
          heldWrong = true;
          console.log(`[film] held — ${locKey.slice(0, 40)}, try ${attempt + 1}: STILL not as their photos (${what}) — ${keepFirst ? "the first picture is KEPT (fewer differences)" : "this picture is KEPT"}: LOOK at this place's picture${placeCarry ? " — no later place is drawn from it" : ""}`);
          // (ROUND 15 · S3 — ACTED_PLACE_SMILE: the kept one's differences, which a try sent back only for a smile is weighed against)
          if (smileLook) keptMisses = keepFirst && first ? first.misses : misses;
        }
        idDone = true;
      }
      // (the last try, measured too small, was read against the portraits just now: what they found goes with it)
      if (sizedNow) sizedNow.heldWrong = heldWrong;
      if (castOk && facesOk) break;
      if (!facesOk) { tried.rejected = true; console.log(`[testmovie] master two-shot try ${attempt + 1}: somebody's face is turned away from the camera — redrawing`); continue; }
      console.log(`[testmovie] master two-shot try ${attempt + 1}: a cast member doesn't match their photo — redrawing`);
    }
    // (the picture drawn again for the portraits' sake did not come, or did not pass the looks above: the first — which
    //  passed every look but that one — is kept, and the log says so)
    if (idFirst && !idDone) {
      url = idFirst.url; drawnAs = idFirst.drawnAs; castOk = true;
      heldWrong = true;
      console.log(`[film] held — ${locKey.slice(0, 40)}: the picture drawn again for the portraits did not come or did not pass — the first is KEPT, NOT as their photos: LOOK at this place's picture${placeCarry ? " — no later place is drawn from it" : ""}`);
      // (ROUND 15 · S3 — ACTED_PLACE_SMILE: …and its differences, for placeSmileBack below)
      if (smileLook) keptMisses = idFirst.misses;
    }
    // ROUND 9 — M1: EVERY TRY'S FACES TOO SMALL (no try was large enough; some passed every other look): the one with the
    // BIGGEST faces is kept — never the last because it came last, and never a try another look sent back — and the place
    // is marked `small` (below): no later place is drawn from it, and the board says it may not look like them.
    let smallKept = false;
    if (anchorOn && !sizeOk && sized.length) {
      const big = biggestTry(sized)!;
      url = big.url; drawnAs = big.drawnAs; castOk = true; heldWrong = big.heldWrong;
      smallKept = true;
      console.log(`[film] held — ${locKey.slice(0, 40)}: every try's faces too small to recognise (${sized.map((s) => (s.share === null ? "unread" : `${Math.round(s.share * 100)}%`)).join(", ")}) — the biggest is KEPT: LOOK at this place's picture — no later place is drawn from it`);
    }
    // ROUND 15 · S3 — A SMILE IS NEVER TRADED FOR A STRANGER (acted-picture.ts → placeSmileBack, placeSmileBackSaid; the skeptic of
    // round 15, important 1 — ACTED_PLACE_SMILE: grinBack stays null with the switch off). The looks in the loop never compare
    // FACES — the cast look reads clothes in words, the portraits' read hair and beards — so once a right-faced grin was sent
    // back, a serious stranger with the right hair could pass and be kept "passed" (the twelfth film's fourth corridor draw:
    // another JAMAL). When the try sent back ONLY for a smile is not the picture kept, both are looked at against each one's
    // photo (characterIsIn — what bestPlaceTry ranks by): the smiling try is KEPT when more of the two are seen in it — or, the
    // picture kept having failed a likeness look, as many, and the portraits' read finds it with no difference, cannot read
    // it, or finds fewer than in the picture kept. A tie keeps the picture kept. Not when no try passed the look in words with
    // the carry on: every try, the smiling one among them, is weighed just below (bestPlaceTry — likeness first, the smile
    // only on a full tie). One line either way.
    const grinTry: { n: number; url: string; drawnAs: ActedStaging | undefined } | null = grinBack;
    if (url && grinTry && url !== grinTry.url && !(!castOk && placeCarry && placeTries.length)) {
      let why = !castOk ? "not as their looks in words" : heldWrong ? "NOT as their photos" : smallKept ? "with every try's faces too small" : url === lastLookUrl ? "with hair not as the film's first place" : "";
      if (!why && anchorOn) { const s = headShares(await facesBoxOfPic(url), aspect); if (headsTooSmall(s.small, s.big)) why = "with its faces too small"; }
      const seenOf = async (u: string): Promise<number> => (await Promise.all([spkA, spkB].map((sp) => characterIsIn(abs(u), faceFor(sp))))).filter(Boolean).length;
      const keptSeen = await seenOf(url);
      const backSeen = await seenOf(grinTry.url);
      // (the portraits' read of the smiling try — only where it decides: the picture kept failed a likeness look, as many seen —
      //  read as a try's score reads, the hair read close included, so the two counts are counted alike; nothing read: null)
      let backMisses: number | null | undefined;
      if (why && backSeen === keptSeen) {
        backMisses = null;
        if (idOn) {
          const [left, right] = await seenReads(abs(grinTry.url), identityPairAsk(), ["LEFT", "RIGHT"]);
          const d = identityPairDiffs(left, right, idHeld[0], idHeld[1], { hair: readsHair });
          if (!left && !right) backMisses = null;
          else { await hairClose(grinTry.url, left, right, d); backMisses = d.a.length + d.b.length; }
        }
      }
      const swapped = placeSmileBack({ keptSeen, backSeen, why, backMisses, keptMisses });
      const said = placeSmileBackSaid({ back: grinTry.n, kept: placeTries.find((t) => t.url === url)?.n ?? null, why, keptSeen, backSeen, backMisses, keptMisses, swapped });
      if (swapped) { url = grinTry.url; drawnAs = grinTry.drawnAs; castOk = true; heldWrong = false; smallKept = false; }
      if (swapped || why) console.log(`[film] held — ${locKey.slice(0, 40)}: ${said}`);
      else console.log(`[testmovie] the place's picture, looked at for a smile — ${locKey.slice(0, 40)}: ${said}`);
    }
    if (!url) return undefined;
    // (round 9, 3a: no try passed the look in words — the closest is kept with the carry on, the last without)
    if (!castOk) keptHow = placeCarry && placeTries.length ? "closest" : "last";
    // NEVER KEPT SILENTLY (the seventh film — acted-picture.ts → bestPlaceTry, keepTwoPicture). Every try failed the look
    // and the last was kept: room nine's strangers. Each try is now looked at against BOTH portraits (characterIsIn — a story
    // dresses people for the part, so clothes do not count there) and read beside the portraits' facts; the try that finds
    // the most of the two as their photos, then reads closest, is kept. None has both: in a LATER place, the two are put
    // into this place from the first place's picture — copied, faces, hair and clothes; only the place and how they stand
    // drawn anew — and that picture is looked at the same way. Whatever is kept, the log says so plainly, and a place still
    // not both as their photos is marked: no later place is ever drawn from it. ACTED_PLACE_CARRY=off: the last, as before.
    let strangers = false;
    if (!castOk && placeCarry && placeTries.length) {
      const scoreTry = async (t: PlaceTry): Promise<void> => {
        const found = await Promise.all([spkA, spkB].map((sp) => characterIsIn(abs(t.url), faceFor(sp))));
        t.seen = found.filter(Boolean).length;
        if (idOn) {
          const [left, right] = await seenReads(abs(t.url), identityPairAsk(), ["LEFT", "RIGHT"]);
          const d = identityPairDiffs(left, right, idHeld[0], idHeld[1], { hair: readsHair });
          if (left || right) await hairClose(t.url, left, right, d);
          t.misses = left || right ? d.a.length + d.b.length : null;
        }
      };
      for (const t of placeTries) await scoreTry(t);
      const triesSaid = placeTries.map((t) => placeTryLine(t)).join(" · ");
      let best = bestPlaceTry(placeTries);
      let fell = "";
      if (best && best.seen < 2 && carryFrom) {
        const heads = await carryHeads();
        const fromAbs = abs(carryFrom.url);
        const prompt = keepTwoPicture({
          nameA: nameOf(spkA), nameB: nameOf(spkB), sideA: sideForMaster(carryFrom)(spkA), setting: nightSetting(cleanSetting(where), opts.topic, sceneSaid), moment: sceneSaid,
          // (the repair: RUN_STANDS only where a posture is said at all — postureOn, as the tries above)
          // (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests":
          //  two sat ACROSS A TABLE were told "Both stand upright" here — postureNote says nothing for that staging, and the fallback
          //  stood them up. A table's two keep their seats.)
          posture: (runStandsHere && postureOn ? RUN_STANDS : "") || postureShort(postureOn ? postureNote({ staging: dealt, where, scene: postureScene }) : "", anchorOn) || (dealt === "across" ? "" : anchorOn ? STANDS_ANCHOR : STANDS_SHORT),
          notes: [factsSaid, actedRealism(false, sceneSaid, where, tmpl.ownWorld, glowAllowed(tmpl.key, where, sceneSaid)).trim(), madeOf, airSaid].filter(Boolean).join(" "), comp,
          // (round 9 — M3: the FACES from the photos' own heads, the clothes from the first place's picture; the calm heads did
          //  not come — the photos are 2 and 3: carryHeads)
          ...(anchorOn ? { anchor: true } : {}),
          ...(anchorOn && heads?.length === 2 ? { noCalm: true } : {}),
        });
        const kept = heads && fromAbs ? await drawOnLadder(prompt, [fromAbs, ...heads], "the two put into this place from the first place's picture") : null;
        await say(alive);
        if (kept) {
          carriedUrls.add(kept);
          // (ROUND 12's repair: told RUN_STANDS, it was drawn standing — recorded as "depth", never as a dealt "levels")
          const t = { n: placeTries.length + 1, url: kept, seen: 0, misses: null, drawnAs: runStandsHere && postureOn && dealt === "levels" ? ("depth" as ActedStaging) : dealt };
          await scoreTry(t);
          placeTries.push(t);
          best = bestPlaceTry(placeTries);
          fell = ` · the two put into this place from the first place's picture — ${placeTryLine(t)}`;
        } else fell = " · the two put into this place from the first place's picture: it did not come";
      }
      if (best) { url = best.url; drawnAs = best.drawnAs; }
      strangers = !best || best.seen < 2;
      const said = `${locKey.slice(0, 40)}: no try passed the look in words — ${triesSaid}${fell}`;
      if (strangers) console.error(`[film] held — ${said} — STILL NOT both as their photos: ${best ? `try ${best.n}` : "the last"} is KEPT (the closest): LOOK at this place's picture — its people may be strangers, and no later place is drawn from it`);
      else console.log(`[film] held — ${said} — try ${best!.n} is KEPT: both found as their photos`);
    } else if (!castOk) console.error("[testmovie] master two-shot: cast still not a clear match after 3 tries — keeping the last");
    // DETECT which side each character landed on — nano-banana doesn't reliably honour
    // left/right, and the clip prompt needs the real side to point Veo at the speaker.
    let aOnLeft = true;
    try {
      const { anthropicVision } = await import("./anthropic.server");
      const twoAbs = abs(url);
      if (twoAbs) {
        // One image, two descriptions, "A or B" — the question every approved film was built on. What
        // changed is the descriptions: bibleFor() now gives a cast presenter's REAL look (read off their
        // photo) instead of the script writer's invention, which matched nobody in the frame.
        // (A two-image "which side is the person in this photo on" version shipped for one deploy and
        // silently answered nothing: the film then put each line in the wrong mouth.)
        const ask = () => anthropicVision(
          (creatureNamed(spkA) || creatureNamed(spkB))
            ? `Two characters are together in this image. Character A is: ${bibleFor(spkA)}. Character B is: ${bibleFor(spkB)}. Which of them is on the LEFT side of the frame? Answer with a single letter, A or B, and nothing else.`
            : `Two people are together in this image. Person A is: ${bibleFor(spkA)}. Person B is: ${bibleFor(spkB)}. Which of them is on the LEFT side of the frame? Answer with a single letter, A or B, and nothing else.`,
          [twoAbs], { maxTokens: 4 }
        );
        let ans = ((await ask()) || "").trim().toUpperCase();
        // anything but a clear A or B is asked once more — guessing here is a coin flip on the whole film
        if (!/^[AB]\b/.test(ans)) ans = ((await ask()) || "").trim().toUpperCase();
        if (ans.startsWith("B")) aOnLeft = false;
        console.log(`[testmovie] sides — ${spkA} is on the ${aOnLeft ? "LEFT" : "RIGHT"}, ${spkB} on the ${aOnLeft ? "RIGHT" : "LEFT"} (answer "${ans.slice(0, 12)}"${ans.startsWith("A") || ans.startsWith("B") ? "" : " — NOT a clear answer, left assumed"})`);
      }
    } catch (e) {
      // keep default A-on-left — but say so: a wrong side puts every line in the wrong mouth
      console.error(`[testmovie] couldn't tell who is on which side (assuming ${spkA} is on the left): ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    }
    // (the staging is kept WITH the picture — in the checkpoint too: a film picked up after a restart plays
    //  each place in the staging its picture was drawn in, not in one dealt afresh)
    // (WHOSE FACES THEY ARE — round 6, fix 1: the picture KEPT for this place, each of the two cut out by one read of where
    //  both heads are and put beside their calm head: READ AND LOGGED ONLY — never a redraw, never a try chosen on it)
    // (…and its answer WRITTEN DOWN with the place's verdict, for an admin's eyes — round 9, 3a; still never a decision)
    const faceSaid: Record<string, "same" | "not" | "unread"> = {};
    if (faceSameOn() && readsOn && url && !creatureNamed(spkA) && !creatureNamed(spkB) && portraitOf(spkA) && portraitOf(spkB)) {
      const boxes = await facesBoxOfPic(url);
      for (const [sp, left] of [[spkA, aOnLeft], [spkB, !aOnLeft]] as Array<[string, boolean]>) await faceSameLogged(url, sp, `picture of "${locKey.slice(0, 32)}" (${left ? "left" : "right"})`, faceCropOf(boxes[left ? "left" : "right"]), (said) => { faceSaid[nameOf(sp)] = said; });
    }
    // (WHAT A LATER SHOT OPENS, SHUT — shutEdit, above: the kept picture, with only that changed)
    if (url) url = (await shutEdit(url, locKey)) || url;
    // (THE CAP IN THEIR PHOTO — capEdit, above: each of the two whose look names a cap, where the sides read put them)
    if (url) url = (await capEdit(url, locKey, [[spkA, aOnLeft ? "left" : "right"], [spkB, aOnLeft ? "right" : "left"]])) || url;
    masters[locKey] = { url, aOnLeft, a: firstName(spkA), b: firstName(spkB), ...(drawnAs ? { staging: drawnAs } : {}) };
    // (a place kept with neither try finding both as their photos is marked — no later place is drawn from it: carryFrom —
    //  and so is one the reads found NOT as their photos and kept all the same: heldWrong. ACTED_PLACE_CARRY=off: neither)
    if (strangers || (heldWrong && placeCarry)) masters[locKey].strangers = true;
    // ROUND 9 — THE KEPT PICTURE'S FACES, MEASURED (M1): too small to recognise a face — `small`, kept WITH the picture: no
    // later place is drawn from it (carryFrom), and the board says so. Where it was carried from — `from`, with it too: a
    // redraw of that place brings this one along (3d — job-queue.server.ts → queueFilmSeedsNow). With the switch off nothing
    // new is read: a box this place's other reads already made is measured for its verdict, and nothing is marked.
    // (both heads: the nearer held to ANCHOR_HEAD_MIN, the farther to ANCHOR_FAR_MIN — acted-picture.ts → headsTooSmall)
    const keptShares = anchorOn || facesBoxes.has(url) ? headShares(await facesBoxOfPic(url), aspect) : { small: null, big: null };
    const keptShare = keptShares.small;
    const small = anchorOn && headsTooSmall(keptShare, keptShares.big);
    const fromKey = carriedUrls.has(url) ? carryKey : "";
    if (small) masters[locKey].small = true;
    if (anchorOn && fromKey) masters[locKey].from = fromKey;
    await ckpt({ ckMasters: JSON.stringify(masters) });
    // (3a — THE PLACE'S VERDICT, on the row: how many tries, how it was kept, its faces' size, the marks, the log-only face read)
    await notePlace(locKey, {
      tries: placeTries.length,
      kept: keptHow !== "passed" ? keptHow : smallKept || small || heldWrong ? "closest" : url === lastLookUrl ? "last" : "passed",
      headShare: keptShare,
      ...(typeof keptShares.big === "number" ? { nearShare: keptShares.big } : {}),
      ...(url === floorUrl ? { floor: true } : {}),
      ...(smileLook ? { smile: placeSmileWord(smileReads.get(url)) } : {}),
      ...(grinsSent ? { grinsSent } : {}),
      // (ROUND 15 · S3 — the two above: what the smile look read of the picture KEPT — a last resort, or a try that never reached
      //  the look, is "unread" — and how many tries a smile sent back; with ACTED_PLACE_SMILE off neither is written)
      ...(small ? { small: true } : {}),
      ...(masters[locKey].strangers ? { strangers: true } : {}),
      ...(Object.keys(faceSaid).length ? { faceSame: faceSaid } : {}),
      ...(fromKey ? { from: fromKey } : {}),
      who: [nameOf(spkA), nameOf(spkB)],
      ...(anchorOn ? { anchor: true } : {}),
    });
    // (the first master drawn: the two invented characters' faces from now on — see cutFirstFaces)
    try { await cutFirstFaces(masters[locKey]); } catch (e) { console.error(`[testmovie] the first faces could not be cut — each place draws them from words: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    return masters[locKey];
  };
  const sideForMaster = (m: Master | undefined) => (sp: string): "left" | "right" | "" => {
    if (!m) return "";
    const k = firstName(sp);
    if (k && k === m.a) return m.aOnLeft ? "left" : "right";
    if (k && k === m.b) return m.aOnLeft ? "right" : "left";
    return "";
  };

  // Per-scene LOCATION + ANGLE, and the transition that opens each beat. `where` defaults to
  // the prior beat's location (else the opening visual); `shot` defaults to the wide two-shot.
  const scenesArr = treatment.scenes;
  // (THE PLACE RULE lives in ONE file — film-seeds.ts → enginePlaceWheres, placeKeyOf — so the board looks each place's seed
  //  up by exactly the key the film draws it under: its own `where`, else the shot before it's, else the first shot's
  //  visual or the idea; lower-cased, spaces collapsed, 60 characters. The same words as ever, moved, not changed.)
  const whereAt: string[] = enginePlaceWheres(scenesArr, opts.topic);
  const shotAt: string[] = [];
  for (let i = 0; i < scenesArr.length; i++) {
    shotAt[i] = (scenesArr[i].shot || "").trim() || "wide two-shot";
  }
  const locKeyAt = (i: number) => placeKeyOf(whereAt[i]);
  const transitionAt = (i: number): "location" | "angle" | "continue" => {
    if (i === 0) return "location";
    if (locKeyAt(i) !== locKeyAt(i - 1)) return "location";
    if (shotAt[i] !== shotAt[i - 1]) return "angle";
    return "continue";
  };

  // FOUR PEOPLE, TWO TO A PLACE (2026-12-01 — acted-grammar.ts → pairsByPlace). A film in which three or four people
  // speak used to be "not a two-hander": no picture of any place, no staging, no thing, no cuts — one chained take in
  // the first room, each line in whichever mouth the engine picked. The engine shows two people to a place; so with
  // more than two speakers each PLACE has its own two (its first two speakers — what the script check already holds a
  // place to, dialogue-cast.ts), its own master of THOSE two, and every shot there is made exactly as a two-hander's
  // is. No frame is ever asked for more than two faces and the thing. A line by a THIRD person in a place, and a chosen
  // person who is one of no place's two, are said in the log and kept on the piece (meta.castSpread) — never silent.
  // A film of two speakers never comes here; ACTED_GRAMMAR=off: every film as before.
  const spread = grammar.pairs && allSpeakers.length > 2
    ? pairsByPlace({ leads, places: scenesArr.map((_, i) => locKeyAt(i)), visuals: scenesArr.map((s) => s.visual), names: peopleNames.length > 2 ? peopleNames : allSpeakers })
    : null;
  const pairAt = (i: number): [string, string] | undefined => spread?.pairs[locKeyAt(i)];
  if (spread && scenesArr.every((_, i) => !!pairAt(i))) {
    pairMode = true;
    isTwoHander = true;
    [spkA, spkB] = pairAt(0)!;
    console.log(`[testmovie] CAST — ${allSpeakers.length} people speak; two to a place: ${spread.order.map((k) => `${k.slice(0, 32)}: ${spread.pairs[k].join(" + ")}`).join(" | ").slice(0, 500)}`);
    for (const x of spread.extra) console.error(`[testmovie] CAST — shot ${x.index + 1}: ${x.name} speaks in "${x.place.slice(0, 40)}", whose picture holds only ${spread.pairs[x.place].join(" and ")} — ${x.name} is NOT drawn into it (reported on the piece)`);
    if (spread.unplaced.length) console.error(`[testmovie] CAST — chosen but in no place's two, so never on screen: ${spread.unplaced.join(", ")} (reported on the piece)`);
  } else if (allSpeakers.length > 2) {
    // (the old path, said out loud: it used to happen without a word)
    console.error(`[testmovie] CAST — ${allSpeakers.length} people speak (${allSpeakers.join(", ")}) and they could not be put two to a place: this film is made as ONE chained take, with no picture of its places`);
  }
  // THE WRITER'S OWN SHOT, DRAWN (board-shot.ts): a one-take film's board, whoever and however many are in it
  const { filmTold } = await import("./lean-scenes");
  const story = (process.env.BOARD_SHOT || "").trim().toLowerCase() === "off" || drawn || cartoon ? "" : filmTold(treatment as Parameters<typeof filmTold>[0]) || "";
  const boardShotOf = async (at: number, k: string, firstKey: string): Promise<string | null> => {
    const short = String(treatment.scenes[at]?.visual || "").trim();
    if (!story || !short) return null;
    const { boardShotAsk, boardShotLook, boardShotVerdict, mapOf, shotIn, wearIn } = await import("./board-shot");
    // (the shot as the writer told the camera, when the prompt has one shot for each of the script's — the short line said only "the KEEPER steps behind")
    const count = treatment.scenes.length, visual = (shotIn(story, count) && !shotIn(story, count + 1) && shotIn(story, at + 1)) || short;
    const said = `${visual} ${short}`.toLowerCase(), map = mapOf(story);
    const here = castActors.filter((c) => c.faceUrl && said.includes(c.name.trim().toLowerCase())).slice(0, 5);
    const before = firstKey !== k ? abs(masters[firstKey]?.url) : undefined;
    const refs = [...here.map((c) => abs(c.faceUrl)!), ...(before ? [before] : [])];
    const people = here.map((c) => ({ name: c.name.trim(), wear: wornBy[nameKey(c.name)] || wearIn(treatment.cast, c.name), creature: isCreature(c) || c.role === "threat" }));
    let best: { url: string; faults: number } | null = null, fix = "";
    for (let n = 0; n < 2; n++) {
      if (opts.seedsOnly && n > 0 && (await seedsStopped())) break;
      const prompt = boardShotAsk({ visual, where: String(treatment.scenes[at]?.where || ""), map, people, before: !!before, fix, hint: genreLook(tmpl.key, tmpl.sceneHint) });
      let url: string | null = null;
      try { url = await removeLetterbox(await persistRemote(await repRun("google/nano-banana-pro", { prompt, ...(refs.length ? { image_input: refs } : {}), aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }, 180_000), "jpg")); url = url ? await clothedOrDropped(url, aspect) : null; }
      catch (e) { console.error(`[seeds] "${k.slice(0, 40)}" — the writer's shot could not be drawn: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
      if (!url) continue;
      let v: ReturnType<typeof boardShotVerdict> = null;
      try { const { anthropicVision } = await import("./anthropic.server"); v = boardShotVerdict(await anthropicVision(boardShotLook({ visual, map, names: people.map((p) => p.name) }), [abs(url)!], { maxTokens: 160, model: "claude-sonnet-4-6" })); } catch { v = null; }
      console.log(`[seeds] "${k.slice(0, 40)}" — the writer's shot, try ${n + 1}: ${!v ? "drawn (not read)" : v.ok ? "right" : `wrong — ${v.why}`} ${url}`);
      if (!best || (v ? v.faults : 0) < best.faults) best = { url, faults: v ? v.faults : 0 };
      if (!v || v.ok) break;
      fix = v.why;
    }
    return best?.url || null;
  };
  // (a board's seed job for a film that is not two to a place stops here, before any more is read or drawn: such a film has
  //  no place pictures at all — the board stays plain, and promises nothing: film-seeds.ts → sheetSeed)
  if (opts.seedsOnly && !isTwoHander && story) {
    // (12-24: somebody alone, or three together, had no storyboard at all; their film opens on it like any other)
    const { placeKeys, placeOrder } = await import("./film-seeds");
    const keys = placeKeys(scenesArr, opts.topic), order = placeOrder(keys), want = opts.seedsRedraw?.length ? new Set(opts.seedsRedraw) : null;
    const prints: Record<string, SeedPrint> = seedPrintsOf(resume.ckSeedPrints), drew: string[] = [];
    for (const k of order) {
      if ((want && !want.has(k)) || masters[k]?.url) continue;
      if (await seedsStopped()) break;
      await ckpt({ seedsAt: k });
      const url = await boardShotOf(keys.indexOf(k), k, order[0]);
      if (!url) continue;
      masters[k] = { url, aOnLeft: true, a: allSpeakers[0] || "", b: allSpeakers[1] || "" }; prints[k] = { words: placePrint(scenesArr, k, { topic: opts.topic }), drawn: "shot" }; drew.push(k);
      await ckpt({ ckMasters: JSON.stringify(masters), ckSeedPrints: JSON.stringify(prints), ckSeedDrawn: JSON.stringify(drew) });
    }
    await ckpt({ seedsAt: undefined });
    if (drew.length || order.some((k) => masters[k]?.url)) return "";
  }
  if (opts.seedsOnly && !isTwoHander) {
    console.log(`[seeds] ${jobId}: not a film of two to a place — it has no place pictures, so the board stays plain`);
    await ckpt({ seedsNone: "not-two" });
    return "";
  }

  // THE STAGING (acted-staging.ts). The owner, 2026-11-24, of a Horror Film made on the live site: "Unrealistic
  // for them to stand this close bro, and aside from them on screen there is no actual things occurring, it's
  // just them speaking". Every master was the same picture — chest up, close together, both faces to the lens.
  // So each LOCATION is dealt one staging, no two neighbours alike, by what fits its frame, its place and the
  // first scene set there (somebody walking, something to handle, a table to sit at): its master is drawn in
  // it, its clips are told how the two move in it, and the piece keeps which one it got. A location whose
  // master already exists (a film picked up after a restart) keeps what that picture was drawn as; one that
  // fits no staging — the inside of a car — is drawn as it always was, and so is one whose first scene the
  // maker drew and approved in the storyboard (that frame IS how the place looks; a master staged another way
  // would be a second look for it). ACTED_STAGING=off: every film as before.
  const locOrder: string[] = [];
  const locFirst = new Map<string, number>();
  for (let i = 0; i < scenesArr.length; i++) { const k = locKeyAt(i); if (!locFirst.has(k)) { locFirst.set(k, i); locOrder.push(k); } }
  /** WHICH SCENE A PLACE'S PICTURE OF THE TWO IS DRAWN FROM, for the place shot i is in: shot i itself — unless it is an
   *  INSERT (THE FILM'S GRAMMAR: a thing, nobody in the frame), whose words would draw the two "doing" an empty bed.
   *  Then it is the next shot in that place that is not an insert; -1 when there is none (the place is drawn from its
   *  WHERE alone). The place's staging is dealt by the same scene. */
  /* ALONE IN A ROOM THE OTHER THEN WALKS INTO (item A, 2026-12-01 — acted-grammar.ts → soloRunOf). "The Pillow's Last Word":
   * the writer marked shots 6–9 "solo": VALENTINA and had JAMAL arrive in the SAME room at shot 10; the one-person place
   * is a whole place and never the film's last, so room nine was drawn with both from its first shot — he stands by the
   * bed while she says "She was right here an hour ago" and shouts for him to come in. Now a STRETCH of shots inside a
   * place of the two is one person's: the place keeps its ONE picture of the two (drawn from the first two-person shot
   * set there — masterSceneAt), the stretch is filmed from an EDIT of that picture with the absent one taken out (drawn
   * once, at its first shot, looked at: one person, their face, the same room; once more; checkpointed — ckSoloRun), its
   * shots chain among themselves, and the first shot after it is a straight cut to the place's own picture — the other
   * has come in. A picture that will not come: the stretch is filmed with the two, as before, and the log says so.
   * The same films the one-person place is for (soloWhole — computed here, used as `soloBy` below); never beside one. */
  // (12-17: a creature film too — "mei is in that basement shot and shouldn't be": Daniel went down ALONE, Mei only called
  //  down the stairs; the picture of a one-person place binds the creature in when its shot shows it — soloPlacePicture `thing`)
  const soloWhole: Record<string, string> = beatsOn && isTwoHander && !pairMode && !drawn && !cartoon
    ? soloPlaces({ seen: (v, where) => seenOnly(v, where), pair: [spkA, spkB], places: scenesArr.map((_, j) => locKeyAt(j)), leads, solos: scenesArr.map((s) => s.solo), visuals: scenesArr.map((s) => s.visual), empty: scenesArr.map((s) => beatOf(s) === "insert") })
    : {};
  let soloRunPlan: SoloRun | null = null;
  // (12-17 — the bulb broke and every later shot was filmed lit: acted-grammar.ts → lightsOutShots)
  const darkShots = lightsOutShots({ visuals: scenesArr.map((s) => s.visual), places: scenesArr.map((_, j) => locKeyAt(j)) });
  if (darkShots.size) console.log(`[testmovie] the light goes out — shots ${[...darkShots].map((k) => k + 1).join(", ")} start from their place's picture darkened`);
  if (beatsOn && isTwoHander && !pairMode && !drawn && !cartoon) { // (12-17: creature films too — Mei was drawn in the basement before she came down)
    // (…and the stretch ends BEFORE a shot whose own words have the other come in — round 6, fix 6, acted-grammar.ts →
    //  soloRunOf `visuals`: the eighth film's shot 9, "Jamal enters behind Valentina", was filmed alone, "she turns toward him"
    //  with nobody there. ACTED_SOLO_OWN=off: as before.)
    const r = soloRunOf({ pair: [spkA, spkB], places: scenesArr.map((_, j) => locKeyAt(j)), leads, solos: scenesArr.map((s) => s.solo), empty: scenesArr.map((s) => beatOf(s) === "insert"), whole: soloWhole, visuals: scenesArr.map((s) => s.visual) });
    soloRunPlan = r.run;
    if (soloRunPlan && approvedFrames.slice(soloRunPlan.from, soloRunPlan.to + 2).some(Boolean)) { console.log(`[testmovie] a SOLO stretch was written (shots ${soloRunPlan.from + 1}–${soloRunPlan.to + 1}) — NOT filmed alone: the maker approved a frame of it, and that frame is the shot`); soloRunPlan = null; }
    if (soloRunPlan) console.log(`[testmovie] a SOLO stretch — ${soloRunLine(soloRunPlan)}`);
    else if (r.note) console.log(`[testmovie] "solo" marks not filmed as a stretch — ${r.note}`);
  }
  const inSoloRun = (i: number): boolean => !!soloRunPlan && i >= soloRunPlan.from && i <= soloRunPlan.to;
  // ROUND 12 — THE TWO'S PICTURE STANDS WHERE THE STRETCH STANDS (acted-grammar.ts → runStands; the ninth film's cut at 49.60 s:
  // the stretch stood VALENTINA up, the room's picture of the two — "Whoever is lower sits on a real seat" — sat her in the chair,
  // and the arrival cut straight to it). That place's picture is drawn with both standing: a dealt "levels" is drawn as "depth",
  // and it is told RUN_STANDS in place of its posture sentence (masterFor, keepTwoPicture). The arrival seeds from it, as before.
  // ACTED_RUN_POSTURE=off: as before.
  // (the repair: cleared with the stretch when a restart drops it — below — so the room's two are not stood up for nothing)
  let runStandsPlace = soloRunPlan && runStands({ run: soloRunPlan, visuals: scenesArr.map((s) => s.visual), empty: scenesArr.map((s) => beatOf(s) === "insert") }) ? soloRunPlan.place : "";
  if (runStandsPlace) console.log(`[testmovie] "${runStandsPlace.slice(0, 40)}" — its picture of the two STANDS where the solo stretch stands (it opens on ${soloRunPlan!.who}'s feet, and nothing there seats anybody): both upright, any chair empty`);
  /* THE PLACE IS WHERE THEY HAVE ARRIVED (item I of the fifth film's review, 2026-12-01 — acted-grammar.ts → placeShotOf).
   * Its "the bottom of a basement stair" was drawn from its first shot, "Omar steps down first": every shot there was on
   * the stairs, and "Nobody's down here, it's just boxes and that old furnace" was said with no floor, no box and no
   * furnace in the picture. A place whose first shot (or first that is not an insert) has the two still ON THE WAY down
   * a stair — in its own words, where the place or the words are a stair, a cellar or an attic — is drawn from the first
   * later shot set there that has them arrived: never an insert, the film's last shot, a shot that puts a figure in view
   * (the thing is bound into a place's picture by its first shot's words — thingInMaster), a shot somebody is alone in,
   * or a place whose first frame the maker drew. The writer is told the same (SOUND_OFF). A photographed or drawn film
   * with the beats; ACTED_GRAMMAR=off: its first shot, as before. */
  const placeShotSaid = new Set<number>();
  const figureSeenAt = (k: number): boolean => !!figureIn(scenesArr[k]?.visual, { speakers: [spkA, spkB], cast: treatment.cast, names: peopleNames });
  const placeShotAt = (at: number): number => {
    if (at < 0 || approvedFrames[at] || figureSeenAt(at)) return at;
    const j = placeShotOf({ at, visuals: scenesArr.map((s) => s.visual), wheres: whereAt, places: scenesArr.map((_, k) => locKeyAt(k)), usable: (k) => beatOf(scenesArr[k]) !== "insert" && k !== scenesArr.length - 1 && !scenesArr[k].solo && !figureSeenAt(k) });
    if (j !== at && !placeShotSaid.has(j)) { placeShotSaid.add(j); console.log(`[testmovie] "${locKeyAt(at).slice(0, 40)}" — its first shot (${at + 1}) has the two still ON THE WAY there: the place's picture is drawn from shot ${j + 1}, where they have arrived`); }
    return j;
  };
  const masterSceneAt = (i: number): number => {
    // (a place with a solo stretch in it: its picture is the TWO's, drawn from the first two-person shot set there)
    if (soloRunPlan && locKeyAt(i) === soloRunPlan.place) return soloRunPlan.master;
    if (!beatsOn) return i;
    if (beatOf(scenesArr[i]) !== "insert") return (locFirst.get(locKeyAt(i)) ?? i) === i ? placeShotAt(i) : i;
    return placeShotAt(scenesArr.findIndex((s, j) => j > i && locKeyAt(j) === locKeyAt(i) && beatOf(s) !== "insert"));
  };
  if (isTwoHander && process.env.ACTED_STAGING !== "off") {
    try {
      const dealt = dealStagings(locOrder.map((k) => {
        const first = locFirst.get(k) ?? 0;
        return { where: whereAt[first], scene: scenesArr[masterSceneAt(first)]?.visual || "", ...(masters[k]?.url ? { has: stagingOf(masters[k]) } : approvedFrames[first] ? { has: null } : {}) };
        // (NOBODY SITS ON NOTHING: TWO LEVELS only where the place's or the scene's own words name something to sit on)
      }), { aspect, upright: postureOn });
      // (a DRAWN film is never dealt TWO LEVELS: drawn, the lower one was crouched in the foreground with her back to us —
      //  "Ten Years On a Rooftop", 2026-11-29. A place that already has its picture keeps what it was drawn as.)
      locOrder.forEach((k, n) => { const d = dealt[n] ?? null; stagingAt.set(k, drawn && d === "levels" && !masters[k]?.url ? "depth" : d); });
      console.log(`[testmovie] staging — ${locOrder.map((k) => `${k.slice(0, 40)}: ${stagingAt.get(k) || "as it always was"}`).join(" | ").slice(0, 400)}`);
    } catch (e) {
      // (a film is never lost to its staging: with none dealt, every place is drawn as it always was)
      stagingAt.clear();
      console.error(`[testmovie] staging not dealt — every place as before: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    }
  }
  /** WHAT HAPPENS in shot i, in its scene's own words — only in a film whose script was written as things
   *  that happen (treatment.events), and only where the words ARE one: not the place's name, not a copy of an
   *  earlier scene's in the same place (acted-staging.ts → sceneEvent). "" = nothing is said to happen.
   *  (Against each scene's OWN `where`, not whereAt: with no place named at all, whereAt borrows the first
   *  scene's words — and they would then look like "only the place's name".) */
  /** what the story's things are made of (acted-staging.ts → madeOfNote): said beside every picture */
  const madeOf = madeOfNote([opts.topic, ...scenesArr.map((s) => s.visual)]);
  if (madeOf) console.log(`[testmovie] made of — ${madeOf.slice(0, 200)}`);
  const eventAt = (i: number): string => (treatment.events ? sceneEvent(scenesArr.map((s) => s.visual), scenesArr.map((_, j) => locKeyAt(j)), scenesArr.map((s) => s.where || ""), i) : "");

  // 3) Veo DIALOGUE clips (sequential) — see the design notes atop this file: one
  //    speaker per clip, seamless cuts from the prior clip's real last frame, no
  //    on-screen text, trailing silence trimmed.
  // A FILM PICKED UP AFTER A RESTART DOES NOT PAY FOR A FINISHED SHOT TWICE: every shot's clip is checkpointed the
  // moment it is finished (`ckClips`, below), and the loop that renders starts at the first shot that has none. A
  // film of six shots met a restart now and then; one of fifty-two, two hours in the making, will meet one often.
  // (A finished shot whose file is gone ends what can be picked up — the shots after it were grown out of it, and
  //  what each one WAS, below, is kept by its place in the film. They used to slide down into its place.)
  const had = resume.ckClips || [];
  const firstGone = had.findIndex((p) => !p || !fs.existsSync(p));
  const clips: string[] = firstGone < 0 ? [...had] : had.slice(0, firstGone);
  // …AND IT IS THE FILM IT WOULD HAVE BEEN. What each finished shot was — the picture it grew out of, what its
  // clip was told, how long it was asked for, whether it carries on from the shot before it, how the cut INTO it
  // is made, whose voice was put on it — was kept only in this run's memory: after a restart every cut into a
  // finished shot became the small dissolve of a shot that continues (a cut to ANOTHER PLACE too: the "ghost"
  // between two rooms the straight cut was made to end), and no finished shot could be rolled again in the
  // editor. It is checkpointed with the clips now (`ckShots`), and read back here.
  type ShotKept = { seed?: string; prompt?: string; dur?: number; chained?: boolean; staging?: string; cut?: "hard" | "reframe"; voice?: string; /** a beat filmed on Kling in a film of another engine */ engine?: "kling3"; /** the frame it ENDS on — the picture of what it did to its place (S12) */ end?: string };
  /** (…and, since round 14, what the reads decided for it — `look`, a few short strings: shotLooks, below. Its own type, beside
   *  the one above: a record written before it, or by a film made with the switches off, has none.) */
  type ShotLookKept = { look?: Record<string, string> };
  let kept: ShotKept[] = [];
  if (clips.length) {
    try { const j = JSON.parse(resume.ckShots ?? (await ownCheckpoint(jobId, "ckShots")) ?? "null"); if (Array.isArray(j)) kept = j as ShotKept[]; } catch { /* none kept: read off the script, below */ }
  }

  // CAST VOICES — give each character the voice the merchant picked for them (see `lockVoices`).
  // Kling/Veo act every line in a voice of their own; a one-speaker clip is then RE-VOICED with the
  // character's trained voice model (the same models the Music Video sings with), which keeps the
  // performance, the timing and the lip-sync and changes only whose voice it is. Models are trained once
  // per voice and reused; training starts NOW, alongside the first shots, and each clip's re-voice runs
  // in the background while later shots render — so it costs little extra time. Everything here fails
  // open: a voice that can't be applied leaves that clip with the voice the video model gave it.
  const castVoiceOf = (speakerName: string): string | null => {
    const key = firstName(speakerName);
    const v = key ? castActors.find((c) => firstName(c.name) === key)?.voiceId || "" : "";
    // A PERFORMED character voice is not re-voiced this way: the trainer learns a voice from the stock
    // speech model, which has no such voice. It is described to the video model instead (voiceDescFor)
    // and a creature's chain is laid over its lines (below).
    return v && !v.startsWith("ttv-") && !isCharacterVoice(v) && !autoVoiced.has(v) && (opts.lockVoices || isPersonalVoice(v)) ? v : null;
  };
  /** The voice to put on shot i, or null: only clips where ONE person speaks (re-voicing an exchange
   *  would give both people the same voice). */
  const clipVoiceAt = (i: number): string | null => {
    // (a shot nobody speaks in has no voice to give anybody — whatever name its emptied caption still carries)
    if (wordless(treatment.scenes[i]?.caption)) return null;
    const t = splitExchange(treatment.scenes[i]?.caption || "");
    const lead = t[0]?.speaker || "";
    if (!lead) return null;
    if (t.some((x, k) => k > 0 && !!x.speaker && !!x.line && firstName(x.speaker) !== firstName(lead))) return null;
    return castVoiceOf(lead);
  };
  /** THE STOCK CAST'S OWN VOICE (cast-voice-sample.ts): the sample of the one who speaks shot i, as a path under the
   *  site's root, or "" — a stock actor's designed voice, which castVoiceOf leaves alone (the trainer cannot learn it).
   *  The owner, 2026-12-01: "The voices of our cast should carry over right?" Same rule as clipVoiceAt: only a clip
   *  where ONE person speaks. CAST_VOICES=off undoes it. */
  const clipSampleAt = (i: number): { voice: string; sample: string } | null => {
    if (!castVoicesOn() || wordless(treatment.scenes[i]?.caption)) return null;
    const t = splitExchange(treatment.scenes[i]?.caption || "");
    const lead = t[0]?.speaker || "";
    if (!lead) return null;
    if (t.some((x, k) => k > 0 && !!x.speaker && !!x.line && firstName(x.speaker) !== firstName(lead))) return null;
    const key = firstName(lead);
    const actor = key ? castActors.find((c) => firstName(c.name) === key) : undefined;
    // (a performed character voice — a cartoon, a creature — has its own way: never a stock sample)
    if (!actor || isCharacterVoice(actor.voiceId || "")) return null;
    const sample = castSampleByFace(actor.faceUrl);
    return sample ? { voice: `sample:${sample}`, sample } : null;
  };
  const voiceModels = new Map<string, Promise<string | null>>();
  const voiceModelFor = (voiceId: string): Promise<string | null> => {
    let job = voiceModels.get(voiceId);
    if (!job) {
      job = ensureVoiceModel(voiceId, base).then((m) => m.url).catch((e) => {
        console.error(`[testmovie] couldn't prepare a cast voice — those lines keep the generated voice: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
        return null;
      });
      voiceModels.set(voiceId, job);
    }
    return job;
  };
  const revoiceTried = new Set<number>();
  const shotVoice: Record<number, string> = {}; // shot index → the cast voice that was put on it
  let voicesLocked = 0;
  // ONLY THE WRITTEN LINE IS HEARD (acted-picture.ts → voiceGate — the seventh film): before a shot is given its cast voice,
  // its own vocal is kept only where its written line is spoken, and a shot nobody speaks in loses its vocal. Never a sung
  // film, a voice laid by a creature's chain, or a shot whose own words name a voiced sound (a moan, a whisper, breathing).
  // ACTED_VOICE_GATE=off: every take keeps the sound it came with, as before.
  const gateTried = new Set<number>();
  // (the shots whose take talked on after its line — trimClip → talksOn; a spoken shot is gated only when it did. Repair,
  //  2026-12-02: every spoken shot was split and its words heard — about thirteen splits a film, the last one in series
  //  before the cut — and on the seventh film the gate took out of the shots that had not talked on nothing but the split's
  //  bleed and breaths, no heard word. A shot picked up from a checkpoint is not known to have: it is left as it is.)
  const talkedAt = new Set<number>();
  // (ROUND 13 — …of which these were told so by their SOUND alone — trimClip → voiceRanOn, ACTED_STRAY_VOICE: gated at STRAY_VOICE.floor)
  const strayVoiceAt = new Set<number>();
  // (a line whose TONE laughs, chuckles, giggles or sobs — its take has that sound after the words: the overfit audit §4.5)
  const LAUGH_TONE = /\b(?:laugh\w*|chuckl\w*|giggl\w*|snicker\w*|cackl\w*|sob(?:s|bing)?|sniffl\w*)\b/i;
  const gateAt = async (idx: number): Promise<void> => {
    if (!voiceGateOn() || sing || gateTried.has(idx) || !clips[idx] || /^(?:tmg|tmv)-/.test(path.basename(clips[idx])) || shotVoice[idx]) return;
    gateTried.add(idx);
    const sc = treatment.scenes[idx];
    const turns = wordless(sc?.caption) ? [] : splitExchange(sc?.caption || "");
    const line = turns.map((t) => t.line).join(" ").trim();
    if (namesVoicedSound(`${sc?.visual || ""} ${eventAt(idx)}`, { wordless: !line })) return;
    // (TWO WHO SPEAK are never gated — as they are never given one cast voice, clipVoiceAt: their lines are matched as ONE
    //  line, and spoken in the other order, half its words passed and the second speaker's whole line was silenced)
    const lead = turns[0]?.speaker || "";
    if (turns.some((t, k) => k > 0 && !!t.speaker && !!t.line && firstName(t.speaker) !== firstName(lead))) return;
    if (line && !gateCanMatch(line)) { console.log(`[testmovie] shot ${idx + 1}: its line is written without spaces between its words — the gate cannot match them (nor the take be ended with its line); its vocal is kept whole`); return; }
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.4. The owner: "we plan to have millions of films made with all realms of generations and
    //  requests". The stray-voice catch was tuned on ONE horror take — the tenth film's "What?" — and it cannot tell a stray word
    //  from a laugh, a sob, a sigh or an "mm-hm": in comedy, romance, drama and kids' cartoons that sound after the line IS the
    //  performance, and the face laughed with no sound. A take flagged by its SOUND alone — strayVoiceAt, all this catch ever
    //  flags — is gated in a held (horror) film only; extra WORDS heard after the line are still cut in every genre.)
    // (…and THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests":
    //  a line whose TONE laughs, chuckles, giggles or sobs has that sound in its take — a take flagged by its SOUND alone is left
    //  as it is then, in horror too. The review of §4.5: it returned before this guard, so extra WORDS heard after such a line went
    //  uncut, and horror's stray-voice catch (the tenth film's "What?") never ran on it. Only the sound-alone flag is let off now.)
    if (line && (!talkedAt.has(idx) || (strayVoiceAt.has(idx) && (!grammar.restraint || LAUGH_TONE.test(String(sc?.tone || "")))))) return;
    const gated = await gateClipVoice(clips[idx], line, base, `shot ${idx + 1}`, strayVoiceAt.has(idx) ? STRAY_VOICE.floor : 0.2);
    if (gated !== clips[idx]) { clips[idx] = gated; await ckpt({ ckClips: clips, ckShots: shotsKept() }); }
  };
  const revoiceAt = async (idx: number): Promise<void> => {
    await gateAt(idx);
    const voiceId = clipVoiceAt(idx);
    const own = voiceId ? null : clipSampleAt(idx);
    if ((!voiceId && !own) || revoiceTried.has(idx) || path.basename(clips[idx] || "").startsWith("tmv-")) return;
    revoiceTried.add(idx);
    if (own) {
      try {
        clips[idx] = await revoiceClipFromSample(clips[idx], `${base}${own.sample}`, base);
        shotVoice[idx] = own.voice;
        voicesLocked++;
        console.log(`[testmovie] shot ${idx + 1}: spoken in the cast's own voice (${own.sample})`);
        await ckpt({ ckClips: clips, ckShots: shotsKept() });
      } catch (e) {
        console.error(`[testmovie] shot ${idx + 1}: the cast's own voice not applied, keeping the generated voice: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
      }
      return;
    }
    if (!voiceId) return;
    try {
      const modelUrl = await voiceModelFor(voiceId);
      if (!modelUrl) return;
      clips[idx] = await revoiceClip(clips[idx], modelUrl, base, { voiceId });
      shotVoice[idx] = voiceId;
      voicesLocked++;
      // (the re-voiced clip and what its shot was, in one write — as every finished shot is, below)
      await ckpt({ ckClips: clips, ckShots: shotsKept() });
    } catch (e) {
      console.error(`[testmovie] shot ${idx + 1}: cast voice not applied, keeping the generated voice: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
    }
  };
  const revoiceJobs: Promise<void>[] = [];
  // start learning any new voices right away (a first-time voice takes ~6 minutes)
  // (…never for a board's seed job: it makes no clip — the film made from it starts them)
  if (!opts.seedsOnly) for (let i = 0; i < treatment.scenes.length; i++) { const v = clipVoiceAt(i); if (v) void voiceModelFor(v); }

  // Per-shot render inputs recorded for the section editor's Phase-3 regenerate (each shot's
  // seed + clip prompt + duration). For clips restored from a resume: what was kept of them (`ckShots`, above).
  const shotSeeds: (string | null)[] = clips.map((_, i) => kept[i]?.seed || null);
  const shotPrompts: (string | null)[] = clips.map((_, i) => kept[i]?.prompt || null);
  const shotDurs: number[] = clips.map((_, i) => Number(kept[i]?.dur) || 0);
  const shotChained: boolean[] = clips.map((_, i) => !!kept[i]?.chained);
  // …and the staging each shot was played in (acted-staging.ts), for the piece's own record.
  const shotStaged: (ActedStaging | null)[] = clips.map((_, i) => (isActedStaging(kept[i]?.staging) ? (kept[i].staging as ActedStaging) : null));
  // …and WHAT THE READS DECIDED for each shot (round 14 — acted-picture.ts → shotLookOf). The eleventh film ("The Woman Who
  // Wouldn't Blink", 2026-12-05) was diagnosed without its server's log: which frame a picture grew out of, and what a look had
  // said of it, had to be worked out from the frames. Each read's verdict is logged AND noted here under its own key —
  // { handOn: "…", backs: "…" } — kept beside the shot's prompt (shotsKept `look`, read back above) and on the piece's shots.
  // A shot no read spoke of has none: an older record, and a film made with the switches off, are unchanged.
  const shotLooks: (Record<string, string> | null)[] = clips.map((_, i) => shotLookOf((kept[i] as ShotLookKept | undefined)?.look));
  /** (what a read decided for shot i, put under its key — said again, it replaces what it said) */
  const lookNote = (i: number, key: string, said: string): void => { shotLooks[i] = shotLookWith(shotLooks[i], key, said); };
  for (let i = 0; i < clips.length; i++) if (kept[i]?.voice) shotVoice[i] = String(kept[i].voice);
  // …and the frame each shot ENDS on, where it changed its place (S12): a re-roll ends on it again (renderDialogueClipTo)
  const shotEnds: (string | null)[] = clips.map((_, i) => kept[i]?.end || null);
  // …and the shots filmed on KLING in a film of another engine (a beat — THE FILM'S GRAMMAR): a re-roll uses Kling again
  const shotOnKling: boolean[] = clips.map((_, i) => kept[i]?.engine === "kling3");
  // WHICH STAGING THE PICTURE A SHOT GROWS OUT OF WAS DRAWN IN — null when it is not a staged picture. (After
  // a restart the next shot may continue the last finished one: it is in that location's staging, unless a
  // frame the maker approved was among the finished shots.)
  let chainStaging: ActedStaging | null = clips.length && !approvedFrames.slice(0, clips.length).some(Boolean) ? stagingOf(masters[locKeyAt(clips.length - 1)]) : null;
  let prevFrameUrl: string | undefined = resume.ckLastStill; // prior clip's last frame (relative /renders URL)
  // (…unless a restart found a finished shot's file gone and picked up BEFORE it: `ckLastStill` is the last frame of
  //  the last shot that was checkpointed, a shot that is now made again — the next one grows out of the last shot
  //  that is still there, or, with none, out of its place's own picture)
  if (firstGone >= 0) prevFrameUrl = clips.length ? (await extractLastFrame(clips[clips.length - 1])) || undefined : undefined;
  // Chaining from each clip's last frame gives seamless cuts but lets faces (esp. facial
  // hair) DRIFT over a long film. Re-anchor to the pristine master after this many chained
  // clips so drift can't accumulate (owner: "mustache disappearing and reappearing").
  // Owner's call: push the re-anchor FARTHER apart (Kling holds faces far better than Veo
  // did, so drift accumulates slower) AND render each re-anchor as an intentional CAMERA-
  // ANGLE change, so the drift-reset reads as a deliberate cut to a new camera rather than a
  // snap back to the same frame. softSeams = clip indices whose seam-before is a reframe
  // (location / angle / re-anchor) → the assembler gives those a longer, softer dissolve.
  // (8, not 3 — 2026-11-28, the owner, of a five-shot Thriller whose fifth shot was re-drawn from a new angle: "the background
  //  changed scene and direction - obvious goof", "a scene cut where Omar is suddenly standing". A film of up to eight shots
  //  in one place is now ONE unbroken chain, each shot grown out of the last one's last frame.)
  const ANCHOR_EVERY = 8;
  // A NEW ANGLE IS THE SAME INSTANT (2026-11-28 — the owner: "Even if it does write a different angle for scene the actors
  // would need to be in the same positions to avoid a time jump vibe. Transitions like this feel cinematic and are okay,
  // just have to be done right"). A cut to another camera is drawn from the LAST FRAME of the shot before it, not from
  // the place's first picture, and told so.
  // (2026-11-28: Mei stood up while saying "I'll just stay seated until we pass that station")
  const DO_WHAT_IS_SAID = "Nobody does the opposite of what is being said: whoever says they will stay stays, whoever is seated stays seated unless the scene has them rise. Both stay in the picture until the line is finished: nobody leaves the frame while it is being said.";
  const SAME_INSTANT = "The reference picture is this very instant seen from the other camera: every person is in exactly the same spot, pose and posture as in it (whoever sits is still seated, whoever stands still stands, the same hands holding the same things), on the same side of the frame, and what is outside the windows runs the same way. Nothing has moved; only the camera has.";
  const ANCHOR_ANGLES = [
    "a slightly tighter two-shot",
    "a medium two-shot from a subtly lower angle",
    "a closer two-shot of the same two people",
    "a slightly wider two-shot",
  ];
  // AN ACTED ANIME CUTS (2026-11-29 — the owner: "rough and doesn't 'flow' much like an actual cartoon"). Its first film was
  // one locked two-shot for all four of its shots. A drawn film is now a NEW CAMERA on every shot in a place — drawn from
  // the last frame of the shot before it, the same instant (SAME_INSTANT), the two on the same sides, both faces to us —
  // and cut straight, as an anime is cut. A live-action film chains exactly as it did.
  const DRAWN_ANGLES = [
    // (framings only — "The Sword She Kept": "a low angle" and "nearer to whoever is on the left" drew a standing man KNEELING,
    //  on the other side of her. The camera comes closer, backs off, or steps a little to one side; nobody is re-posed.)
    "a closer two-shot of the same two, framed from the waist up, BOTH of them whole inside the frame with clear space between each of them and the edge",
    "a wider shot of the same two from farther back, more of the place seen around them",
    "a two-shot of the same two with the camera stepped a little to the left, at their eye height",
    "a two-shot of the same two framed from the chest up, BOTH heads and shoulders whole inside the frame, the light of the place strong on their faces",
    "a two-shot of the same two with the camera stepped a little to the right, at their eye height",
  ];
  const DRAWN_SAME = " Drawn in exactly the hand-drawn 2D anime style of the reference picture — the same linework, the same colours, the same character designs; both faces turned toward us; no lettering anywhere. Nobody has knelt, crouched, sat down, stood up or changed sides: each is exactly as tall in the frame beside the other as in the reference picture, whoever is on the left still on the left. Nobody is cut off by the edge of the frame, and whatever a hand was holding is still in that hand.";
  let anchorCount = 0;
  // AN ANIME IS CUT IN SINGLES (acted-staging.ts → soloShot, 2026-11-29): the last frame that had BOTH of them in it —
  // what the next picture of the place is cut from — and how many singles have run since the film last showed the two.
  let twoFrame: string | undefined;
  /** (ROUND 14 — has THIS run made its first shot yet? `twoFrame` lives only in memory, so the first shot made after a restart asks
   *  the record of the shot before it what was handed on — ACTED_HANDON_SEEN's restart, at the top of the shots' loop) */
  let firstShotSeen = false;
  /** the REAL last frame of the clip just made (never the frame handed on in its place after a cut-in) — item D, seamOf.
   *  Unknown after a restart: the first shot made then is cut straight. */
  let lastClipFrame: string | undefined;
  let soloRun = 0;
  let soloCount = 0;
  /** (how many of the film's two-shots could have gone over the shoulder — every other one does) */
  let overCount = 0;
  const comp = aspect === "16:9" ? "wide cinematic landscape composition" : aspect === "1:1" ? "balanced square composition" : "vertical composition";
  const softSeams = new Set<number>();
  // …and the seams that are a STRAIGHT CUT: a cut to another place, and a horror film's reveal
  // (assembleTestMovie → hardSeams). Kept on the piece as `cut: "hard"`, so a re-cut can keep them.
  const hardSeams = new Set<number>();
  // THE CUTS INTO THE SHOTS A RESTART FOUND FINISHED — as they were made (`ckShots`). With none kept (a film that
  // was checkpointed before this was), what the script itself says is still honoured: a shot set in another place
  // than the one before it is cut straight.
  for (let i = 1; i < clips.length; i++) {
    const cut = kept[i] ? kept[i].cut : transitionAt(i) === "location" ? "hard" : undefined;
    if (cut) softSeams.add(i);
    if (cut === "hard") hardSeams.add(i);
  }
  /** What each finished shot was, as it is checkpointed (and read back above). */
  const shotsKept = (): string => JSON.stringify(clips.map((_, i): ShotKept => ({
    ...(shotSeeds[i] ? { seed: shotSeeds[i] as string } : {}), ...(shotPrompts[i] ? { prompt: shotPrompts[i] as string } : {}), ...(shotDurs[i] ? { dur: shotDurs[i] } : {}),
    ...(shotChained[i] ? { chained: true } : {}), ...(shotStaged[i] ? { staging: shotStaged[i] as string } : {}),
    ...(hardSeams.has(i) ? { cut: "hard" as const } : softSeams.has(i) ? { cut: "reframe" as const } : {}), ...(shotVoice[i] ? { voice: shotVoice[i] } : {}),
    ...(shotEnds[i] ? { end: shotEnds[i] as string } : {}), ...(shotOnKling[i] ? { engine: "kling3" as const } : {}),
    // (…and what the reads decided for it — round 14, shotLooks: left out when no read spoke of it, so an older record and a
    //  film made with the switches off are written exactly as before)
    ...(shotLooks[i] ? { look: shotLooks[i] as Record<string, string> } : {}),
  })));
  // THE FACES THE FILM FIRST SHOWED, AFTER A RESTART: they are cut from the film's FIRST master, and were held only
  // in memory — a film picked up again drew every later place from words alone until a new master happened to be
  // drawn, and then took ITS two for the faces. The first place's master is checkpointed; they are cut from it again.
  if (clips.length && masters[locKeyAt(0)]?.url) {
    try { await cutFirstFaces(masters[locKeyAt(0)]); } catch (e) { console.error(`[testmovie] the first faces could not be cut again after a restart — each new place draws the two from words: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  } else if (fromBoard && masters[locKeyAt(0)]?.url) {
    // (…and A FILM MADE FROM A BOARD, before its first shot: its first place's picture came with the seeds and is never drawn
    //  here, so the faces the story invented are cut from it now — unless they came with the seeds too)
    try { await cutFirstFaces(masters[locKeyAt(0)]); } catch (e) { console.error(`[testmovie] the first faces could not be cut from the board's first place — each new place draws the two from words: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  }
  let sinceAnchor = clips.length; // resume-safe-ish: force an early re-anchor after a restart
  // What changes a picture or a clip today rides the one switch the staging does (ACTED_STAGING=off: every
  // film as before) — the reveal drawn into its place, the shot that opens on a sound, the face that does not
  // smile at what frightens it (acted-staging.ts).
  const staged = process.env.ACTED_STAGING !== "off";
  const horror = tmpl.key === "horror";
  // WHERE THE FILM ENDS (item 18 — acted-grammar.ts → ENDS_WHERE_IT_LIVES): the reveal is drawn into the picture of the LAST
  // shot's place, so it is only as right as the place the writer ended in. The third film set its threat in room nine and
  // ended back at the nurses' station ("the corner right behind you" — a corner the film never set up). Nothing is changed
  // here — the writer is told to end where the threat lives; this says, in the log, when a script went back to its first place.
  if (horror && grammar.beats && scenesArr.length > 2) {
    const endKey = locKeyAt(scenesArr.length - 1), places = new Set(scenesArr.map((_, j) => locKeyAt(j)));
    console.log(`[testmovie] where it ends — "${endKey.slice(0, 50)}"${places.size > 1 && endKey === locKeyAt(0) ? " — BACK IN THE FILM'S FIRST PLACE though the story went elsewhere: LOOK — is this where the story's threat lives, and is its last line true of this place?" : places.size > 1 ? " (not the place it began in)" : " (the film's one place)"}`);
  }
  /* EVERY GENRE'S FIGURE (2026-11-26 — acted-staging.ts → FIGURE_GENRES). The owner: "The new ones should basically be a
   * clone of the best section we have with genre changing prompt suggestions" · "horror is likely the most accurate for
   * everything". A Drama, Comedy, Thriller, Action, Romance, Sci-Fi, Fantasy, Mystery or Moral film runs the Horror
   * Film's own machinery below — the film's ONE third person (the Duchess who walks in, the culprit, the one they wait
   * for) drawn from their one portrait, GLIMPSED far off where the two see them, and REVEALED in the last shot's own place
   * when the film ends on them — with only its words changed (`plain`: a person seen plainly, the two reacting as the
   * genre's faces say). Its figure is a "cast" line after the two that some shot shows by name (storyFigure), or the
   * maker's cast threat; a film with none is made exactly as before. Never the Kids Cartoon (a cartoon, below), never a
   * told story (not made here). */
  const plain = !horror && figureGenre(tmpl.key);

  /* THE FILM'S THING — ONE FACE, KNOWN BEFORE ANYTHING IS FILMED (2026-11-25). The eighth render of the lake idea ("Who
   * Calls From Still Water") had everything right until its last shot: the woman stood waist-deep in the lake in a
   * soaked white dress, walked toward them — and the reveal, an edit of the tent's picture told in WORDS that she was
   * "the SAME one this film already showed", drew a grey zombie man in the tent opening. The owner: "It looked really
   * good till that last scene bro", and then "Monster should be castable also". Words do not carry a face. So the film's
   * thing has ONE picture, and everything that shows it is drawn from it — a place's master whose first scene has it in
   * view (masterFor → thingIn), a SIGHTING's edit, and the REVEAL:
   *   · the maker's cast threat (dialogue-cast.ts → castThreat: `role: "threat"`) — or, in a horror film, a creature
   *     they cast that is neither of the two who talk (it was used only when the last scene's words named it);
   *   · else the script's own threat (acted-staging.ts → storyThreat: "the woman in the lake"), whose PORTRAIT is drawn
   *     here once, on the told stories' portrait recipe and ladder, LOOKED at for an unclothed figure, and kept in the
   *     checkpoint (a restarted film does not draw it twice);
   *   · and when no portrait will draw, the picture that FIRST showed it (a sighting, or the master of the place it
   *     first stood in), whole, with words saying which figure in it — `firstShown`, below.
   * The piece keeps who it was (meta.threat). A cartoon, a film that is not staged, and a film that is not a two-hander
   * are made as they were. */
  const keptOnJob = async (key: string): Promise<string | undefined> => {
    // (what the worker does not hand over is read from the job's own row, where every checkpoint is written)
    if (!jobId) return undefined;
    try { const row = await db.job.findUnique({ where: { id: jobId }, select: { payload: true } }); const v = (JSON.parse(row?.payload || "{}") as Record<string, unknown>)[key]; return typeof v === "string" && v ? v : undefined; } catch { return undefined; }
  };
  const onDisk = (u: string | null | undefined): boolean => { const s = String(u || ""); return /^https?:\/\//.test(s) || (s.startsWith("/renders/") && fs.existsSync(path.join(RENDERS(), path.basename(s)))); };
  /** EVERYBODY IN IT IS CLOTHED — LOOKED AT, the ONE way every film picture is (clothed.server.ts → keepClothed; the
   *  master's own look, image-generation → renderSideBySideTwoShot): a picture with an unclothed figure is edited ONCE
   *  (clothedEdit, on the story's best model) and looked at again; still unclothed, it is dropped (null) and the caller
   *  goes on as if it had not come — the next model of its ladder, or the shot made as it is when no picture comes. A
   *  look that cannot be made keeps the picture — never a film lost to its check. The thing's portrait, a sighting and
   *  (since 2026-11-25, stream S8) the reveal. (…and the job says it is at work once it is done: an edit is minutes on a
   *  long film's clock — the reaper's 25, five since the worker began to beat every job it runs (job-beat.ts) — review of
   *  S7, 2026-11-25.) */
  const clothedOrDropped = async (rel: string, ar: string): Promise<string | null> => {
    const kept = await keepClothed({ url: rel, ref: (u) => abs(u) || u, edit: (u, bare) => clothedEditOn(u, bare, ar), still: "drop", log: (l) => console.log(`[testmovie] ${l}`) });
    await say(alive);
    return kept;
  };
  const sightOn = staged && (horror || plain) && !cartoon && isTwoHander;
  /** (a genre's FIGURE in the script: a cast line after the two that some shot shows by name — never read off loose words,
   *  as a horror film's thing is: "a man walks past" in a drama is nobody the story turns on) */
  const ownFigure = () => storyFigure({ cast: treatment.cast, speakers: [spkA, spkB], visuals: scenesArr.map((s) => s.visual), last: scenesArr[scenesArr.length - 1]?.visual });
  /** The thing's own cast line (or its name, for a cast thing) — kept even when its portrait would not draw. */
  let threatEntry = "";
  /* PART N: THE SAME THING (S10b, 2026-11-25 — film-series.ts → carriedThreat). The last episode's thing — its ONE picture,
   * meta.threat — is this film's, on the cast threat's own path above: drawn from that picture in every shot it is in, the
   * reveal included. Not when the maker cast a thing of their own (a cast threat, or a creature that does not talk), and
   * not when this episode's words make its thing ANOTHER one (a werewolf where there was a woman): that one is drawn new.
   * It is named as this episode's own words name it, so every line about it finds it. */
  const carriedThing = sightOn && carry?.threat ? (() => {
    // (its picture must still be ours to hand an editor — as a kept portrait must: onDisk)
    if (carry.threat.img.startsWith("/renders/") && !onDisk(carry.threat.img)) return null;
    const talks = (n: string): boolean => [spkA, spkB].some((s) => !!s && nameTok(s) === nameTok(n));
    if (!plain && castActors.some((c) => !!c.faceUrl && isCreature(c) && !talks(c.name))) return null;
    const own = plain ? ownFigure() : storyThreat({ cast: treatment.cast, speakers: [spkA, spkB], last: scenesArr[scenesArr.length - 1]?.visual })
      // (read exactly as the film's own thing is read below — its lines too, and only the PEOPLE's names: main's fix)
      || threatFromWords({ visuals: scenesArr.map((s) => s.visual), said: scenesArr.map((s) => s.caption), idea: opts.topic, speakers: [spkA, spkB], cast: treatment.cast, names: peopleNames });
    const t = carriedThreat(carry.threat, own);
    return t ? { name: t.name, faceUrl: t.img, voiceId: null, role: "threat" as const, look: t.look || "", ...(t.creature ? { kind: "monster" as const } : {}) } : null;
  })() : null;
  if (carriedThing) console.log(`[testmovie] the series' thing comes back: ${carriedThing.name} — ${carriedThing.faceUrl}`);
  // (WHOSE FIGURE IT IS — what a horror script written with the grammar says of its own thing: a name, "none", or nothing)
  const figureSaid = grammar.restraint && !plain ? String(treatment.figure || "").replace(/\s+/g, " ").trim() : "";
  const noThing = !!figureSaid && noFigure(figureSaid);
  // (never one of the PEOPLE the maker chose: with three or four of them the two who talk in the first place are not all
  //  of them, and a long film's plan that listed a third PERSON third must not make that actor the thing in the dark)
  // (…and "never one of the PEOPLE" is the people with a PHOTO — round 6, fix 7: a faceless row the page made of the script's
  //  own figure is never a reason to miss it; everybody with a line is still a speaker. ACTED_NAMED_FIGURE=old: as before.)
  const storysOwn = figureSaid && !noThing ? namedFigure({ figure: figureSaid, cast: treatment.cast, speakers: namedFigureOn() ? [spkA, spkB, ...allSpeakers, ...castActors.filter((c) => c.role !== "threat" && !!c.faceUrl).map((c) => c.name)] : [spkA, spkB, ...allSpeakers, ...peopleNames] }) : null;
  if (sightOn) {
    // (never one of the two who talk — a cast threat the script gave lines to is one of them, and "close behind them"
    //  would put the speaker behind themself: review, 2026-11-25)
    const speaks = (c: { name: string }): boolean => [spkA, spkB].some((s) => !!s && nameTok(s) === nameTok(c.name));
    const chosen = castThreat(castActors) || carriedThing;
    // (a creature the maker cast that does not talk is a HORROR film's thing; a genre's figure is never guessed from one)
    const named = (chosen && !speaks(chosen) ? chosen : null) || (plain ? undefined : castActors.find((c) => !!c.faceUrl && isCreature(c) && !speaks(c)));
    if (named?.faceUrl) {
      threat = { name: named.name.trim(), img: named.faceUrl, from: "cast", look: castLooks[nameKey(named.name)] || (named.look || "").replace(/\s+/g, " ").trim(), entry: named.name.trim(), creature: isCreature(named) };
      threatEntry = threat.entry;
    } else {
      // WHOSE FIGURE IT IS (2026-12-01 — acted-grammar.ts → namedFigure, noFigure). Nobody picked a monster for the first film
      // made on the grammar, its idea's own threat was an old patient — and its last shot showed an invented pale zombie
      // man. A horror script now SAYS whose figure it is (treatment.figure): the "cast" line of that name is the film's
      // thing — a PERSON the idea names is photographed as a person, never as a creature — and "none" means there is no
      // thing at all: none is read off the words, no portrait is drawn, and the last shot is not a reveal (below). A
      // script that says nothing (every one written before today) finds its thing exactly as it did.
      const storyThreat: typeof storyThreatOf = (o) => (noThing ? null : storysOwn || storyThreatOf(o));
      const threatFromWords: typeof threatFromWordsOf = (o) => (noThing ? null : threatFromWordsOf(o));
      const threatPortrait: typeof threatPortraitOf = (entry, hint) => (storysOwn && !storysOwn.creature ? figurePortrait(entry, hint) : threatPortraitOf(entry, hint));
      console.log(`[testmovie] whose figure — ${noThing ? "NONE: the script says the idea has nobody to fear; no thing is drawn and the film ends on what is found" : storysOwn ? `the STORY'S OWN, as its script names it: ${storysOwn.entry.slice(0, 140)}` : figureSaid ? `the script named "${figureSaid.slice(0, 40)}" but no cast line has that name — read off the script as before` : "not said by the script — read off the script as before"}`);
      // (…and when the script gave its thing no cast line of its own — the ninth lake film's writer listed only the two
      //  who talk, and that film had no thing at all — the first figure its words put in view, else the maker's idea)
      const own = plain ? ownFigure() : storyThreat({ cast: treatment.cast, speakers: [spkA, spkB], last: scenesArr[scenesArr.length - 1]?.visual })
        || threatFromWords({ visuals: scenesArr.map((s) => s.visual), said: scenesArr.map((s) => s.caption), idea: opts.topic, speakers: [spkA, spkB], cast: treatment.cast, names: peopleNames });
      if (own) threatEntry = own.entry;
      if (own) {
        let kept: Threat | null = null;
        try { const k = JSON.parse(resume.ckThreat ?? (await keptOnJob("ckThreat")) ?? "null"); if (k && typeof k === "object" && k.from === "story" && k.entry === own.entry && onDisk(k.img)) kept = k as Threat; } catch { /* drawn again */ }
        let img = kept?.img || "";
        let figureCut = false;
        // (THE FIGURE'S PORTRAIT ON NOTHING — round 6, fix 7, acted-picture.ts L: the eighth film's patient, drawn from her
        //  cast line under the format's "dark … at night", came in a room of her own — a rainy window, a desk lamp, a
        //  nightstand — and that room rode into the sighting with her. A figure that is a person is drawn on a plain backdrop,
        //  then cut to itself by one read of where it is. A creature keeps its own recipe's plain dark wall. ACTED_FIGURE_PLAIN=off: as before.)
        const portraitAsk = plain ? figurePortrait(own.entry, tmpl.sceneHint) : threatPortrait(own.entry, tmpl.sceneHint);
        const onNothing = figurePlainOn() && !/this ONE creature alone/.test(portraitAsk);
        // (a seed job told to stop meanwhile: the figure's portrait is not drawn — critique 5a)
        if (!kept && (await seedsStopped())) return "";
        for (const model of kept ? [] : STORY_LADDER) {
          try {
            const drawn = await persistRemote(await repRun(model, storyPictureInput(model, { prompt: onNothing ? onPlainBackdrop(portraitAsk) : portraitAsk, refs: [], aspect: PORTRAIT_ASPECT }), 150_000), "jpg");
            img = (await clothedOrDropped(drawn, PORTRAIT_ASPECT)) || "";
          } catch (e) { console.error(`[testmovie] the thing's portrait on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
          if (img) break;
        }
        if (img && !kept && onNothing) {
          const cut = figureCropOf(parseFigureBox(await readWith(abs(img), FIGURE_BOX_ASK, 40)));
          const cutPic = cut ? await ffPicture([img], cut, false, "figurecut") : "";
          console.log(`[testmovie] ${own.name}'s portrait — drawn on a plain backdrop; ${cutPic ? `cut to the figure (${cut}): ${cutPic}` : cut ? "the cut could not be made — the portrait as drawn" : "where the figure is could not be read (or it fills the picture) — the portrait as drawn"}`);
          if (cutPic) { img = cutPic; figureCut = true; }
        }
        if (img) {
          threat = { name: own.name, img, from: "story", look: castEntry(own.entry).look, entry: own.entry, creature: false, ...(figureCut || kept?.cut ? { cut: true } : {}) };
          if (!kept) await ckpt({ ckThreat: JSON.stringify(threat) });
        } else console.error(`[testmovie] no portrait of ${own.name} would draw — it is drawn from the picture that first shows it`);
      }
    }
    if (threat) console.log(`[testmovie] the film's ${plain ? "figure" : "thing"}: ${threat.name} (${threat.from}) — ${threat.img}`);
  }
  /** WHAT EACH SIGHTING DREW (by shot), kept the moment it is drawn — a restarted film does not draw it twice, and the
   *  shots after it in its place, and the reveal, still have it. */
  /** (`shadow`: only its shadow on a shut tent's cloth was drawn — S12: never the picture of the thing itself) */
  /** (ROUND 13 — `side`: the side of the picture the door it was seen through is on, as read off the picture it was drawn from —
   *  DOOR_SIDE_ASK — told to its clip: ACTED_SIGHT_GAZE) */
  /** (ROUND 14 — `ahead`: its door was straight AHEAD of the two and its still turned them to it — ACTED_SIGHT_AHEAD; only ever on
   *  a record kept apart, in `sightBehind`, below) */
  type Sighted = { url: string; words: string; who: string; entry: string; shadow?: boolean; side?: "left" | "right" | "middle"; ahead?: boolean };
  const sightings: Record<number, Sighted> = {};
  if (sightOn) {
    try { const r = JSON.parse(resume.ckSightings ?? (await keptOnJob("ckSightings")) ?? "null"); if (r && typeof r === "object") for (const [k, v] of Object.entries(r as Record<string, Sighted>)) if (v && typeof v.url === "string" && onDisk(v.url)) sightings[Number(k)] = { url: v.url, words: String(v.words || ""), who: String(v.who || ""), entry: String(v.entry || ""), ...(v.shadow === true ? { shadow: true } : {}), ...(v.side === "left" || v.side === "right" || v.side === "middle" ? { side: v.side } : {}) }; } catch { /* none kept */ }
  }
  /** ROUND 12 — WHAT A SIGHTING DRAWN FROM BEHIND THE TWO DREW (ACTED_SIGHT_EYES=behind — a wordless sighting only): kept apart
   *  from `sightings`, so that no later picture of the place grows out of it (its two have their backs to us); checkpointed the
   *  same way (ckSightBehind). */
  const sightBehind: Record<number, Sighted> = {};
  if (sightOn && sightEyesMode() === "behind") {
    try { const r = JSON.parse((await keptOnJob("ckSightBehind")) ?? "null"); if (r && typeof r === "object") for (const [k, v] of Object.entries(r as Record<string, Sighted>)) if (v && typeof v.url === "string" && onDisk(v.url)) sightBehind[Number(k)] = { url: v.url, words: String(v.words || ""), who: String(v.who || ""), entry: String(v.entry || "") }; } catch { /* none kept */ }
  }
  /** ROUND 14 — …AND THE STILL OF A SIGHTING WHOSE DOOR IS STRAIGHT AHEAD OF THE TWO (ACTED_SIGHT_AHEAD — the eleventh film, "The
   *  Woman Who Wouldn't Blink", 2026-12-05): its two are turned to the door, the listener's back to us, so it is kept apart the
   *  same way, in the same checkpoint, marked `ahead` — and read back in the default mode too, which the gate above never did (a
   *  restarted film would have drawn it again). Only the records so marked; ACTED_SIGHT_AHEAD=off: none, as before. */
  if (sightOn && sightAheadOn() && sightEyesMode() !== "off") {
    try { const r = JSON.parse((await keptOnJob("ckSightBehind")) ?? "null"); if (r && typeof r === "object") for (const [k, v] of Object.entries(r as Record<string, Sighted>)) if (v && v.ahead === true && typeof v.url === "string" && onDisk(v.url)) sightBehind[Number(k)] = { url: v.url, words: String(v.words || ""), who: String(v.who || ""), entry: String(v.entry || ""), ahead: true }; } catch { /* none kept */ }
  }
  /* THE PLACE REMEMBERS WHAT WAS DONE TO IT (2026-11-25, stream S12 — place-state.ts). The owner, of the lake films: "they
   * say "close the tent up" then "put the bag in front of the door" but they never actually zipped the tent doors up …
   * then in a frame out of nowhere the tent doors are fully open again and the monster lady is standing in front of
   * door". A place's picture is its master — the moment BEFORE anything is done — and nothing recorded that its door was
   * shut. So what each scene DOES to its place is read off its own words (placeChangeIn; a copy of an earlier scene there
   * does nothing — sceneEvent), and what is true when each shot begins (placeStateAt, since the film came to the place).
   * A shot that changes it has the change DRAWN — an edit of its own start picture — ends on it, and is checkpointed the
   * moment it is drawn (`ckChanges`: a restart never draws it twice); every later picture there grows out of it (shownAt)
   * and every later clip is told it stays so (stateLine). A staged two-hander only — never a cartoon, never a frame the
   * maker approved — as the sighting is. */
  const placeOn = staged && !cartoon && isTwoHander;
  const changeWords = scenesArr.map((_, j) => sceneEvent(scenesArr.map((s) => s.visual), scenesArr.map((__, k) => locKeyAt(k)), scenesArr.map((s) => s.where || ""), j));
  const placeScenes = scenesArr.map((s, j) => ({ visual: changeWords[j], caption: s.caption, where: whereAt[j] }));
  /* THE FILM'S GRAMMAR — THE BEATS (2026-12-01, acted-grammar.ts). A scene nobody speaks in may be marked a BEAT by its
   * treatment: an INSERT (a thing, nobody in the frame — drawn from its place's own picture AS IT NOW IS, so the place
   * matches; a thing named twice is drawn from its FIRST picture, so the clock is the same clock), a silent CLOSE-UP of
   * one of the two (a slow push-in, the mouth closed), a long HOLD of the two (the wordless shot this engine already
   * makes, as long as its treatment says — it may open the film), or a MOVE (one of them walks or runs away, the camera
   * behind). Each is a shot NOBODY SPEAKS IN: its prompt opens on NOBODY SPEAKS, its take is kept whole. A photographed,
   * staged film with a picture of its place only (a two-hander, or two to a place); never a reveal, a sighting or a frame
   * the maker approved; a picture that will not come leaves the shot the wordless shot of the two it would have been.
   * How long each runs is settled HERE, once, for the whole script: all the beats together never run longer than that
   * many ordinary shots would (beatSeconds) — the film is never longer than its slider said. */
  const beatSecs = beatsOn ? fillBeats(beatSeconds(scenesArr), scenesArr) : [];
  /** (an insert, a close-up and a move are pictures of their own — whatever their words are, they do nothing to the PLACE) */
  if (beatsOn) scenesArr.forEach((s, j) => { const b = beatOf(s); if (b && b !== "hold") placeScenes[j] = { ...placeScenes[j], visual: "" }; });
  /** THE MOTIF: the first picture drawn of each thing an insert shows, by the thing's name — checkpointed the moment it
   *  is drawn (`ckInserts`), so a restarted film shows the same clock. */
  const inserts: Record<string, string> = {};
  /** …and each thing's KEY WORD, read off the script's own words (acted-grammar.ts → insertHeads: an insert's key has lost
   *  its commas — read off the key, "the hospital bed, …, nobody in it" was a "nobody") */
  const headsOfInserts = insertHeads(scenesArr);
  /** …and what each shot was FILMED as (null: an ordinary shot) — for the piece's record. Shots a restart found
   *  finished are read off the script. */
  const filmedBeats: (Beat | null)[] = clips.map((_, i) => (beatsOn ? beatOf(scenesArr[i]) : null));
  /** One image, one question — "" when it cannot be asked (a look that cannot be made never costs a shot). */
  const lookAt = async (picAbs: string | undefined, question: string): Promise<string> => {
    if (!picAbs) return "";
    try { const { anthropicVision } = await import("./anthropic.server"); return String((await anthropicVision(question, [picAbs], { maxTokens: 4 })) || ""); } catch { return ""; }
  };
  /** WHO IS SEEN in a picture (round 6, fix 3 — acted-picture.ts J): both of the two, each face in view — and, asked about
   *  one, the figure, anywhere in it. Once per picture (and figure), on the reads' model; a read that cannot be made is
   *  null — both taken as seen (bothSeen), the figure unknown: a film is never lost to its own check. */
  const whoSeenMemo = new Map<string, Promise<WhoSeen | null>>();
  const whoSeen = (u: string | null | undefined, figure?: string | null): Promise<WhoSeen | null> => {
    const at = abs(u || "");
    if (!at || !spkA || !spkB) return Promise.resolve(null);
    const key = `${at}|${spkA}|${spkB}|${figure || ""}`;
    let p = whoSeenMemo.get(key);
    if (!p) {
      p = (async () => {
        try {
          const { anthropicVision } = await import("./anthropic.server");
          return parseWhoSeen(await anthropicVision(whoSeenAsk({ a: bibleFor(spkA), b: bibleFor(spkB), figure }), [at], { maxTokens: 16, model: IDENTITY_READ_MODEL }));
        } catch (e) { console.error(`[testmovie] who is seen — not read (taken as both seen): ${e instanceof Error ? e.message.slice(0, 120) : e}`); return null; }
      })();
      whoSeenMemo.set(key, p);
    }
    return p;
  };
  /** THE SIGHTED ONE, HELD (round 6, fix 5 — acted-staging.ts → figureHeldUntil): who, in which place, from which shot, and
   *  until which shot — every shot between there is told they stay as they are, or (its start picture not showing them)
   *  is never told of them. null: nobody is held. */
  let figureHold: { who: string; look: string; place: string; from: number; until: number } | null = null;
  const holdFrom = (j: number, s: { who: string; entry?: string; shadow?: boolean } | null | undefined): typeof figureHold => {
    // (…nor one whose sighting has it DO something in place — rock, knock, wave: figureDoes, the overfit audit §4.5)
    if (!s || !s.who || s.shadow || plain || !sightHoldOn() || figureGoes(clipEvent(eventAt(j), EVENT_MAX), s.who) || figureDoes(clipEvent(eventAt(j), EVENT_MAX), s.who)) return null;
    const until = figureHeldUntil({ visuals: scenesArr.map((x) => x.visual), places: scenesArr.map((_, k) => locKeyAt(k)), figure: s.who, from: j });
    return { who: s.who, look: s.entry ? castEntry(s.entry).look || "" : "", place: locKeyAt(j), from: j, until };
  };
  // (a film picked up after a restart: the sighting before it that still holds)
  for (let j = 0; j < clips.length; j++) { const h = sightings[j] ? holdFrom(j, sightings[j]) : null; if (h && h.until > clips.length) figureHold = h; }
  // (ROUND 14 — …and a sighting whose door was straight ahead of the two, its still kept apart (sightBehind `ahead`): the one it
  //  showed is held the same way, so a later shot there whose start picture does not show them is still never told of them)
  if (sightAheadOn()) for (let j = 0; j < clips.length; j++) { const h = sightBehind[j]?.ahead && !sightings[j] ? holdFrom(j, sightBehind[j]) : null; if (h && h.until > clips.length && (!figureHold || h.from > figureHold.from)) figureHold = h; }
  /** who spoke the last line before shot i (a silent close-up is the LISTENER's) */
  if (beatsOn && jobId) {
    try { const r = JSON.parse((await keptOnJob("ckInserts")) ?? "null"); if (r && typeof r === "object") for (const [k, v] of Object.entries(r as Record<string, unknown>)) if (typeof v === "string" && onDisk(v)) inserts[k] = v; } catch { /* none kept: each thing is drawn again */ }
  }
  /** (the cut BACK from an insert, a close-up or a move is a straight one too) */
  let cutBack = false;
  let backStaging: ActedStaging | null = null;
  const spokeBefore = (i: number): string => { for (let j = i - 1; j >= 0; j--) if (!wordless(scenesArr[j]?.caption)) return splitExchange(scenesArr[j]?.caption || "").find((t) => t.speaker)?.speaker || ""; return ""; };
  /** What shot i's own scene does to its place (null: nothing). */
  const changeAt = (i: number): PlaceChange | null => (placeOn && !soloBy[locKeyAt(i)] && !inSoloRun(i) ?placeChangeIn(placeScenes[i]?.visual, placeScenes[i]?.caption, { where: placeScenes[i]?.where }) : null);
  /** What is true of shot i's place when it begins — every change there since the film came to it. */
  const stateAt = (i: number): PlaceState | null => (placeOn ? placeStateAt(placeScenes, i, (j) => j >= arrivedAt(i) && locKeyAt(j) === locKeyAt(i)) : null);
  /** (`hides`: it shut a door of cloth — what was outside is no longer in the picture) */
  type Changed = { url: string; words: string; hides?: boolean };
  const changes: Record<number, Changed> = {};
  if (placeOn) {
    try { const r = JSON.parse(resume.ckChanges ?? (await keptOnJob("ckChanges")) ?? "null"); if (r && typeof r === "object") for (const [k, v] of Object.entries(r as Record<string, Changed>)) if (v && typeof v.url === "string" && onDisk(v.url)) changes[Number(k)] = { url: v.url, words: String(v.words || ""), ...(v.hides === true ? { hides: true } : {}) }; } catch { /* none kept */ }
  }
  /** THE PICTURE THAT FIRST SHOWED THE THING — the fallback when it has no portrait (a sighting, or the master of the
   *  place it first stood in): whole, with the words that showed it. */
  let firstShown: { url: string; words: string } | null = null;
  /** The thing's picture as an edit is handed it, and how it is told which figure to take: its portrait (a creature
   *  the maker chose, as itself), else the picture that first showed it. */
  const thingRef = (): { url: string; kind: ThingRef } | null => (threat ? { url: abs(threat.img) || threat.img, kind: threat.creature ? "creature" : "figure" } : firstShown ? { url: abs(firstShown.url) || firstShown.url, kind: "scene" } : null);
  /** The cast lines the sighting is read against: the script's, and the cast thing's (it has none in the script). */
  const thingCast = [...(treatment.cast || []), ...(threat && threat.from === "cast" ? [`${threat.name}${threat.look ? `, ${threat.look}` : ""}`] : [])];
  /** Is a figure the words found the film's thing (and so drawn from its picture)? Its own cast line, or a figure with
   *  no cast line of its own — in a horror film that is the thing, unless its words make it somebody else ("a man"
   *  when the thing is the woman in the lake) or a shadow (acted-staging.ts → couldBeThing). A cast line is the thing's
   *  by its NAME (what comes before its first comma), never by a first word: "the woman next door" is not "the woman
   *  in the lake" (review, 2026-11-25 — nameTok made both "woman", and "A pale man" and "A child" both "a"). */
  const lineName = (e: string): string => (e.split(/[,:—–(]/)[0] || "").trim().toLowerCase().replace(/^(?:the|a|an)\s+/, "").replace(/\s+/g, " ");
  // (with no thing known by name, what the REVEAL finds — the last scene's own words — is what it is)
  const thingWords = threatEntry ? `${threatEntry} ${threat?.look || ""}` : scenesArr[scenesArr.length - 1]?.visual || "";
  // (a genre's FIGURE is only ever its own cast line: a figure with no line of its own is somebody else — `plain`)
  const isTheThing = (entry: string, who = ""): boolean => (!entry ? !plain && couldBeThing(who, thingWords) : !!threatEntry && lineName(entry) === lineName(threatEntry));
  /** Where the film last came to the place shot i is in — the shot whose cut brought it there. */
  const arrivedAt = (i: number): number => { let a = i; while (a > 0 && transitionAt(a) !== "location") a--; return a; };
  /** What the place looks like NOW at shot i: the latest sighting drawn there since the film came to it — what was
   *  seen stays seen (a re-anchor or a new angle there grows out of it) — else "" (its master).
   *  (…and since S12, the latest picture of a CHANGE done there too — the door zipped shut stays shut: every re-anchor,
   *   new angle, sighting and the reveal there grows out of it. A change drawn in the same shot as a sighting is an edit
   *   of that sighting's picture: it is the later of the two.) */
  const shownAt = (i: number): string => { for (let j = i - 1; j >= arrivedAt(i); j--) { if (changes[j]?.url) return changes[j].url; if (sightings[j]?.url) return sightings[j].url; } return ""; };
  /* THE PLACE AS THE FILM LEFT IT (the sixth film, "The Quiet of Bed Nine", item 4 — acted-grammar.ts → placeStillAt). Its
   * last shot jumped back to the two SEATED with their coffee cups, VALENTINA smiling, when the shot before had them
   * standing, frightened, the cups gone: the reveal is an edit of the place's picture, and shownAt only ever moved that on
   * for a change or a sighting DRAWN there — never for what the takes themselves did. So each place keeps its LATEST STILL
   * of the two (`placeLast`: the last frame a shot of the two ended on — never a cut-in's, never one alone in the place,
   * never a frame that lost one of them; checkpointed, `ckPlaceLast`), and a fresh picture drawn later in the SAME visit
   * — the reveal, a sighting, an insert's place, the stretch alone and the cut back from it, a re-anchor that would not
   * come — starts from it (placeLeft), else from what shownAt says, else the master, as before. A move does not change
   * that: its picture is one of them walking away, and the latest still of the two is the frame before it. A photographed,
   * staged film with the beats; `ACTED_CONTINUITY=off`: placeLeft is always "" — every picture as before. */
  const carryOn = beatsOn && !cartoon && continuityOn();
  const placeLast: Record<string, PlaceStill> = carryOn && jobId ? placeStillsKept((await keptOnJob("ckPlaceLast")) ?? null, { before: clips.length, onDisk }) : {};
  /** (the shot whose change or sighting shownAt(i) would give — -1 none) */
  const drawnAt = (i: number): number => { for (let j = i - 1; j >= arrivedAt(i); j--) if (changes[j]?.url || sightings[j]?.url) return j; return -1; };
  /** THE PLACE OF SHOT i AS THE FILM LEFT IT, in this visit — "" when it has no newer still than its picture */
  const placeLeft = (i: number): string => (carryOn && i < scenesArr.length ? placeStillAt(placeLast[locKeyAt(i)], { i, arrived: arrivedAt(i), drawnAt: drawnAt(i) }) : "");
  /* ROUND 15 · S4 — THE PLACE AS THE STORY LEFT IT (ACTED_RETURN_STATE — the first shot back draws it: in the shot loop, below).
   * The twelfth film ("The Pillow's Secret", 2026-12-05): shot 12 — JAMAL come in after VALENTINA's stretch alone, in which she
   * found bed nine EMPTY — cut to the board's room-nine picture, the old patient lying in that bed. Each place's picture as the
   * story left it is kept by its place (`returnPics` — the shot it was drawn at; `bed`: the figure's bed is empty), on the job
   * (ckReturnState — an EMPTY url for one drawn and not kept: a restart neither draws nor reads it again). In the visit that
   * drew it, from that shot on: it is what a fallback that would hand back the place's first picture hands back (returnPicAt),
   * and the place's words say the bed is empty (goneNow → placeNow). Off: none read back; both always "". */
  const returnOn = returnStateOn();
  const returnPics: Record<string, { url: string; at: number; bed: boolean }> = {};
  if (returnOn && jobId) {
    try { const r = JSON.parse((await keptOnJob("ckReturnState")) ?? "null"); if (r && typeof r === "object") for (const [k, v] of Object.entries(r as Record<string, { url?: unknown; at?: unknown; bed?: unknown }>)) if (v && typeof v.url === "string" && (!v.url || onDisk(v.url)) && typeof v.at === "number" && v.at <= clips.length) returnPics[k] = { url: v.url, at: v.at, bed: v.bed === true }; } catch { /* drawn again */ }
  }
  /** (the film's figure, as whoSeen is asked about it — the same form as a held sighting's: its name, and its look) */
  const returnFigure = threat?.name || (threatEntry ? lineName(threatEntry) : "");
  const returnLook = threat?.look || (threatEntry ? castEntry(threatEntry).look || "" : "");
  const returnAsk = returnFigure ? `${returnFigure}${returnLook ? ` (${returnLook})` : ""}` : "";
  /** (the picture kept for shot i's place in THIS visit, drawn at shot i or before it — null: none, or one not kept) */
  const returnKept = (i: number): { url: string; at: number; bed: boolean } | null => {
    if (!returnOn || i < 0 || i >= scenesArr.length) return null;
    const r = returnPics[locKeyAt(i)];
    return r && r.url && r.at <= i && r.at >= arrivedAt(i) ? r : null;
  };
  const returnPicAt = (i: number): string => returnKept(i)?.url || "";
  const goneNow = (i: number): string => (returnKept(i)?.bed ? RETURN_BED_EMPTY : "");
  /** (what shownAt says, else that picture — handed to the pinned cut-in lines in its name: the beat's block, below) */
  const returnShownAt = (i: number): string => shownAt(i) || returnPicAt(i);
  // A HELD THING KEEPS ITS LOOK IN ITS PLACE (acted-picture.ts → propNote — the seventh film's brown paper cup came back BLUE
  // three shots later at the same station: the clip was told "his cup" and made one). A thing in hand that an EARLIER shot in
  // the same place named is read ONCE off the place's first picture (else its latest still) — its colour, material and size —
  // and the clip of every later shot there whose words name it is told it is that same one. A photographed film with the
  // beats. ACTED_PROP_LOOK=off: nothing read, nothing said.
  const propsOn = beatsOn && !cartoon && propLookOn();
  const propLooks = new Map<string, string>();
  const propSaidAt = async (i: number): Promise<string> => {
    if (!propsOn) return "";
    const key = locKeyAt(i);
    const named = heldProps(scenesArr[i]?.visual).slice(0, 2);
    const notes: string[] = [];
    for (const prop of named) {
      if (!scenesArr.slice(0, i).some((s, j) => locKeyAt(j) === key && heldProps(s.visual).includes(prop))) continue;
      const k = `${key}|${prop}`;
      if (!propLooks.has(k)) {
        let look = "";
        for (const pic of [abs(masters[key]?.url), abs(placeLast[key]?.url)]) {
          if (!pic || look) continue;
          try { const { anthropicVision } = await import("./anthropic.server"); look = parsePropLook(await anthropicVision(propLookAsk(prop), [pic], { maxTokens: 40 }), prop); } catch { look = ""; }
        }
        propLooks.set(k, look);
        console.log(`[testmovie] the ${prop} in "${key.slice(0, 40)}" — ${look ? `read off the place's picture: ${look}; every later clip there that names it is told it is that one` : "not found in the place's picture: nothing said"}`);
      }
      const note = propNote(prop, propLooks.get(k) || "");
      if (note) notes.push(note);
    }
    return notes.join(" ");
  };
  /** (the drawn-shot editor itself — inside each shot it is handed the thing an insert showed, item 5: withAgain, below) */
  const renderDrawnShotOf = renderDrawnShot;
  /** Does the picture the place now is (shownAt, else its master) have the film's thing far off in it? (A change that shut
   *  a door of cloth has hidden what was outside; a shadow on the cloth is not the thing.) */
  const thingFarAt = (i: number): boolean => {
    for (let j = i - 1; j >= arrivedAt(i); j--) {
      if (changes[j]?.url && changes[j].hides) return false;
      if (sightings[j]?.url) return !sightings[j].shadow && isTheThing(sightings[j].entry, sightings[j].who);
    }
    const first = locFirst.get(locKeyAt(i)) ?? i;
    return first !== i && thingInMaster(first, false);
  };
  /** (ROUND 12's repair — how the sighting that put it far off in this place drew it: lying or sitting, by its own words'
   *  pose (sightPose, ACTED_SIGHT_POSE); null — standing, or no such sighting. The reveal then never calls it "already standing".) */
  const thingFarPose = (i: number): "lying" | "seated" | null => {
    if (!sightPoseOn()) return null;
    for (let j = i - 1; j >= arrivedAt(i); j--) {
      if (changes[j]?.url && changes[j].hides) return null;
      if (sightings[j]?.url) return !sightings[j].shadow && isTheThing(sightings[j].entry, sightings[j].who) ? sightPose(sightings[j].words, sightings[j].who, sightings[j].entry)?.kind ?? null : null;
    }
    return null;
  };
  /** The words the picture shot i would start from was drawn from: its place's first scene — and, when it carries on
   *  in that place, every sighting drawn there since the film came to it. */
  const startedFrom = (i: number, tr: string): string[] => {
    const words = [scenesArr[locFirst.get(locKeyAt(i)) ?? i]?.visual || ""];
    if (tr !== "location") for (let j = arrivedAt(i); j < i; j++) if (sightings[j]?.words) words.push(sightings[j].words);
    return words;
  };
  /** The thing is in view in the FIRST scene of shot i's place, and that place's picture is drawn from it (never the
   *  last horror shot's own place: that one is drawn with only the two in it, and the reveal adds the thing). */
  const thingInMaster = (i: number, lastReveal: boolean): boolean => {
    if (!sightOn || (lastReveal && transitionAt(i) === "location") || (locFirst.get(locKeyAt(i)) ?? i) !== i) return false;
    // (12-17, the owner: "would be better if she was not made into the initial scene but came out from somewhere hidden… That
    //  scene seed would make believe in the video she will just spawn in on the cut" — a horror film's CAST creature is never
    //  drawn into a place's picture: the place is drawn empty of her, and her own shots bring her out of the dark.
    //  HORROR_HIDDEN_ENTRY=off: as before)
    //  …"Unless specifically requested… the writer should understand when to place them": she is drawn in only when the place's
    //  first shot SAYS she is already there (stands, sits, waits in it), not when she comes, steps or crawls out.)
    if (horror && threat?.creature && process.env.HORROR_HIDDEN_ENTRY !== "off") return false; // (…and the owner, after seeing her stand in the corner's picture: never in it — her shot brings her out)
    const f = figureIn(scenesArr[i]?.visual, { speakers: [spkA, spkB], cast: thingCast, names: peopleNames });
    return !!f && isTheThing(f.entry, f.who);
  };
  // (a film picked up after a restart: the picture that first showed the thing, among its finished shots — never a shadow
  //  on the cloth: S12)
  for (let j = 0; j < clips.length && !firstShown; j++) {
    if (sightings[j] && !sightings[j].shadow && isTheThing(sightings[j].entry, sightings[j].who)) firstShown = { url: sightings[j].url, words: sightings[j].words };
    else if (thingInMaster(j, false) && masters[locKeyAt(j)]?.url) firstShown = { url: masters[locKeyAt(j)].url, words: scenesArr[j]?.visual || "" };
    // (ROUND 14 · THE REPAIR — …or the still of a sighting whose door was straight AHEAD of the two, kept apart (sightBehind `ahead`,
    //  read back above only with ACTED_SIGHT_AHEAD on): the run itself takes it as the picture that first showed the thing, and
    //  a film picked up after a restart did not — in a film with no picture of its thing the reveal was then drawn with that
    //  reference in one run and without it in the other.)
    else if (sightBehind[j]?.ahead && isTheThing(sightBehind[j].entry, sightBehind[j].who)) firstShown = { url: sightBehind[j].url, words: sightBehind[j].words };
  }

  /* PART N: THE SAME PLACES — AND IT OPENS WHERE IT ENDED (S10b, 2026-11-25 — film-series.ts). The owner: "It should carry
   * the cast / the scenes etch into the next part … need the ability to pick up where left off to continue ! Yanno?" An
   * episode is handed its last episode's places (each one's master picture) and the LAST FRAME that film ended on:
   *   · a place of this film that IS a carried place (the same words, else the same head noun — never the tent at 3am
   *     for the tent "the next morning": a room reference copies the light) has its master drawn with the carried
   *     picture as its ROOM, the way a cast photo is a face — the same tent, the same kitchen (carriedPlaceFor);
   *   · when the writer's first scene opens RIGHT THERE — "Moments later," in the very place the last frame was taken
   *     (opensWhereItEnded; the series brief asks for those words) — that place's master is drawn with the last frame
   *     (letterbox off) as its room, and the FIRST SHOT grows out of the last frame itself: when it is this film's shape,
   *     and the two stand on the same sides of it as in the master just drawn (a line has to find its mouth — the shots
   *     after it chain from it and are pointed by the master's sides). A frame that cannot be read is not used.
   * A master drawn this way is a master: checkpointed with the rest (ckMasters), never drawn twice after a restart. A
   * carried picture no longer on our disk, or one that fits nothing, leaves the place to be drawn as it always was. */
  /* A PLACE WHERE ONE OF THE TWO IS ALONE (2026-12-01 — acted-grammar.ts → soloPlaces, soloPlacePicture). The first film
   * made on the grammar had VALENTINA go into room nine ALONE; "both are in every shot" drew the man standing in the room,
   * so she said "Just a quick check, señora" to nobody and "her bed is empty" beside him — the owner: "It's hard to tell
   * what's going on". A place whose every line is ONE of the two's, and whose shots the writer marked "solo" (or whose
   * words name only that one, alone), is a ONE-PERSON place: its picture is that one alone in it — drawn from their own
   * photo, wearing what the film's last picture of the two has them in, the story's own figure bound in when its first
   * shot shows it — LOOKED at (one figure; their face), and every shot there is a one-person shot: no sides, no second
   * face to check, lines said by the one who is there, inserts and silent close-ups cut from that picture. Never the
   * film's first place nor its last; one a film; a photographed film of exactly two people with the grammar's beats. A
   * picture that will not come, or comes with two people in it, leaves the place the two's, as it always was — said in
   * the log. Its picture is checkpointed (ckSoloMasters): a restart never draws it twice. ACTED_GRAMMAR=off: none. */
  // (worked out above, beside the solo STRETCH — soloWhole: the same call, moved up so the stretch can know of it)
  const soloBy: Record<string, string> = soloWhole;
  const soloMasters: Record<string, { url: string; who: string }> = {};
  for (const [k, who] of Object.entries(soloBy)) console.log(`[testmovie] a SOLO place — "${k.slice(0, 40)}": only ${who} is there (${scenesArr.some((s, j) => locKeyAt(j) === k && !!s.solo) ? "marked by the writer" : "read off its words"}); the other is not drawn into it`);
  if (Object.keys(soloBy).length && jobId) {
    try { const r = JSON.parse((await keptOnJob("ckSoloMasters")) ?? "null"); if (r && typeof r === "object") for (const [k, v] of Object.entries(r as Record<string, { url?: unknown; who?: unknown }>)) if (v && typeof v.url === "string" && onDisk(v.url) && soloBy[k] && nameTok(String(v.who || "")) === nameTok(soloBy[k])) soloMasters[k] = { url: v.url, who: soloBy[k] }; } catch { /* drawn again */ }
  }
  // THE SOLO STRETCH'S ONE PICTURE (item A, above — soloRunPlan): kept on the job the moment it is drawn. A film picked up
  // inside or after the stretch with no picture kept was filmed with the two there: it stays so.
  let soloRunPic = "";
  // (…and a picture that would NOT come is kept too, as an empty url — acted-grammar.ts → soloRunKept: a film restarted
  //  while the stretch's first shot was rendering drew it again, two tries on two editors each, every restart)
  let soloRunFailed = false;
  if (soloRunPlan && jobId) {
    try { const k = soloRunKept(JSON.parse((await keptOnJob("ckSoloRun")) ?? "null"), soloRunPlan, onDisk); soloRunPic = k.url; soloRunFailed = k.state === "failed"; } catch { /* drawn again */ }
  }
  if (soloRunPlan && soloRunFailed) {
    console.log(`[testmovie] the SOLO stretch's picture did not come before the restart — shots ${soloRunPlan.from + 1}–${soloRunPlan.to + 1} are filmed with the two, and it is not drawn again`);
    soloRunPlan = null; runStandsPlace = "";
  }
  if (soloRunPlan && !soloRunPic && clips.length > soloRunPlan.from) {
    console.log(`[testmovie] the SOLO stretch — picked up after a restart with no picture of it kept: its shots were filmed with the two, and the rest of them are too`);
    soloRunPlan = null; runStandsPlace = "";
  }
  /** (ROUND 14 · THE REPAIR — ACTED_SOLO_WEAR: the clothes' one redraw came back alone and as them, but NOT in the place's room, and
   *  drawSoloRun did not keep it — set there, read and cleared by the shot's own look at the clothes, whose record then says
   *  why the first picture stayed. Never set with the switch off: no redraw is drawn.) */
  let soloRedrawRoomLost = false;
  /** Draw it: an edit of the place's picture of the two with the absent one taken out — the editors a sighting uses,
   *  the calm head of the one who stays as the second image; LOOKED at (exactly one person; it is them against their
   *  photo; the same room as the picture it was made from), drawn once more when a look says no. Kept only when it shows
   *  ONE person and that person is them; "" when it will not come. */
  const drawSoloRun = async (run: SoloRun, m: Master, base: string, /** ROUND 14 · S4 — how many tries (ACTED_SOLO_WEAR's ONE redraw for the clothes is one try); unset: two, as before */ tries = 2): Promise<string> => {
    const photo = faceFor(run.who);
    const head = await calmFaceFor(run.who);
    const first = scenesArr[run.from];
    // ROUND 14 · S4 — THE STRETCH ALONE IS TOLD ITS CLOTHES (ACTED_SOLO_WEAR — acted-grammar.ts → soloWears). The eleventh film
    // ("The Woman Who Wouldn't Blink", 2026-12-05): VALENTINA alone in room nine had lost her cardigan in shots 6 and 8 — this
    // ask said her clothes only as "in exactly the same clothes and hair". It now carries the film's wardrobe line for the one
    // alone, in the sentence a cut-in gets (reference image 1 is the room's picture here too; with no calm head there is no
    // reference image 2, and its last sentence is left out) — only where a cut-in is told it (the film holds its outfits).
    // Off: "" — the notes as before.
    const soloWear = soloWearOn() && holdOn ? soloWears(run.who, wornBy[nameKey(run.who)], !!head) : "";
    // (THE STRETCH FROM ITS OWN FIRST MOMENT — round 6, fix 6, acted-grammar.ts → soloRunOwn: the eighth film's stretch was an
    //  edit of the room's picture of the two — "holding the note out", seated — and opened on her sitting with the note that
    //  is found two shots later. What that picture holds, or a later shot of the stretch finds, that the first moment does
    //  not name is not there yet; one who has just come in stands. ACTED_SOLO_OWN=off: { gone: [], stands: false } — the
    //  words as before, byte for byte.)
    const own = soloRunOwn({ masterWords: run.master >= 0 ? scenesArr[run.master]?.visual : "", moment: first?.visual, later: scenesArr.slice(run.from + 1, run.to + 1).map((s) => s.visual), absent: run.other });
    if (own.gone.length || own.stands) console.log(`[testmovie] the SOLO stretch's picture — from its own first moment: ${own.stands ? `${run.who} STANDING, just come in` : ""}${own.stands && own.gone.length ? "; " : ""}${own.gone.length ? `not yet found or held: ${own.gone.join(", ")}` : ""}`);
    const prompt = soloRunPicture({
      // (its moment never names the absent one — acted-grammar.ts → withoutAbsent: a picture told a name may draw them)
      name: run.who, absent: run.other, side: sideForMaster(m)(run.who), moment: beatOf(first) === "insert" ? "" : withoutAbsent(first?.visual, run.other), faceRef: !!head,
      face: heldFace(run.who, feelingOf({ feel: first?.feel, tone: first?.tone })), notes: [faceHeld(run.who, hairBy[nameKey(run.who)]), madeOf].filter(Boolean).join(" "),
      gone: own.gone, stands: own.stands,
      // (ROUND 12 — ACTED_SOLO_FACES: standing, at the side of what its first moment has them look at, turned toward it — never
      //  facing the camera with it behind them; the ninth film's stretch stood her facing us, the empty bed at her back)
      ...(own.stands && soloFacesOn() && inwardFixture(withoutAbsent(first?.visual, run.other)) ? { faces: inwardFixture(withoutAbsent(first?.visual, run.other)) } : {}),
      // (ROUND 14 · S4 — ACTED_SOLO_WEAR: the notes above with what the one alone wears said first, as a cut-in's are — wearNote)
      ...(soloWear ? { notes: [soloWear, faceHeld(run.who, hairBy[nameKey(run.who)]), madeOf].filter(Boolean).join(" ") } : {}),
    });
    if (soloWear) console.log(`[testmovie] the SOLO stretch's picture — told what ${run.who} wears: ${wornBy[nameKey(run.who)] ? `the film's wardrobe line (${String(wornBy[nameKey(run.who)]).slice(0, 100)})` : "what the room's picture has them in (the film has no wardrobe line)"}`);
    if (own.stands && soloFacesOn() && inwardFixture(withoutAbsent(first?.visual, run.other))) console.log(`[testmovie] the SOLO stretch's picture — ${run.who} stands at the side of ${inwardFixture(withoutAbsent(first?.visual, run.other))}, turned toward it (never facing us with it behind)`);
    let kept = "";
    for (let attempt = 0; attempt < tries; attempt++) {
      let pic = "";
      for (const [model, input] of [
        ["google/nano-banana-pro", { prompt, image_input: [base, ...(head ? [head] : [])], aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
        ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(prompt), image_input: [base, ...(head ? [head] : [])], aspect_ratio: aspect, size: "2K", max_images: 1 }],
      ] as Array<[string, Record<string, unknown>]>) {
        if (pic) break;
        try { const made = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), "jpg")); pic = made ? (await clothedOrDropped(made, aspect)) || "" : ""; }
        catch (e) { console.error(`[testmovie] the solo stretch's picture on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
      }
      await say(alive);
      if (!pic) continue;
      const alone = !/^\s*no\b/i.test(await lookAt(abs(pic), oneFigureAsk));
      const theirs = alone && photo ? await characterIsIn(abs(pic), photo) : alone;
      const room = alone && theirs ? lookSaysYes(await lookTwo(abs(pic), base, sameRoomAsk)) : false;
      // (ROUND 14 · THE REPAIR — THE CLOTHES' ONE REDRAW NEVER TRADES THE ROOM AWAY (ACTED_SOLO_WEAR; the whole round read as one
      //  program). The stretch's own draw keeps its last try even where the look above said NO: a stretch in a doubtful room
      //  beats one filmed with the two. But the clothes' redraw is the one call made when the stretch HAS its picture
      //  (`soloRunPic`), and its single try was "the last try": kept whatever its room, then judged on its face and its top
      //  alone, it took the place of a first picture whose room had passed — shots 6 to 9 of a film like the eleventh filmed in
      //  a room that is not room nine, and shot 10 cut back to the real one. Such a picture is NOT kept: "" goes back, the look
      //  at the clothes says its second picture did not come, no read is spent on its top, and the FIRST stays. The stretch's
      //  own draw — no picture yet — never comes here, so with the switch off every step is as it was.)
      if (alone && theirs && !room && soloRunPic) {
        soloRedrawRoomLost = true;
        console.log(`[testmovie] the SOLO stretch's picture, drawn once more for the clothes — ${run.who} alone, it is them, but the room is not the room of the place's picture: NOT kept (the stretch's first picture stays — its room is never traded for its clothes)`);
        continue;
      }
      console.log(`[testmovie] the SOLO stretch's picture — try ${attempt + 1}: ${!alone ? `NOT one person (${run.other} or somebody else is still in it)` : !theirs ? `one person, but not clearly ${run.who}` : !room ? `${run.who} alone, but the room is not the room of the place's picture` : `${run.who} alone, it is them, and the room is the same room`}${alone && theirs && room ? "" : attempt >= tries - 1 ? (alone && theirs ? " — KEPT (the last try): LOOK at the room in these shots" : "") : " — drawn again"}`);
      if (alone && theirs) kept = pic;
      if (alone && theirs && room) break;
    }
    return kept;
  };
  const soloMasterFor = async (locKey: string, where: string, action?: string): Promise<Master | undefined> => {
    const who = soloBy[locKey];
    const asMaster = (url: string): Master => ({ url, aOnLeft: true, a: "", b: "" });
    if (soloMasters[locKey]?.url) return asMaster(soloMasters[locKey].url);
    const moment = String(action || "");
    const face = faceFor(who);
    // (what they wear: the film's latest picture of the two — its side of it is theirs)
    // (…of a place BEFORE this one when the places came from a board — placesBefore, critique 18)
    const before = [...(fromBoard ? placesBefore(locKey) : locOrder)].reverse().map((k) => masters[k]).find((m) => !!m?.url);
    const seen = threat ? figureIn(moment, { speakers: [spkA, spkB], cast: thingCast, names: peopleNames }) : null;
    const thingIn = !!threat && ((!!seen && isTheThing(seen.entry, seen.who)) || (!!lineName(threat.entry) && moment.toLowerCase().includes(lineName(threat.entry))));
    const refs = [face, before ? abs(before.url) : undefined, thingIn && threat ? abs(threat.img) || threat.img : undefined].filter((u): u is string => !!u);
    const firstAt = scenesArr.findIndex((_, j) => locKeyAt(j) === locKey);
    const prompt = soloPlacePicture({
      name: who, look: castLooks[firstName(who)] || "", setting: nightSetting(cleanSetting(where), opts.topic, moment), moment,
      faceRef: !!face, clothes: before ? { refNo: (face ? 1 : 0) + 1, side: sideForMaster(before)(who) } : null,
      thing: thingIn && threat ? { refNo: refs.length, name: threat.name, look: threat.look } : null,
      face: heldFace(who, feelingOf({ feel: scenesArr[firstAt]?.feel, tone: scenesArr[firstAt]?.tone })),
      genreLook: genreLook(tmpl.key, tmpl.sceneHint), comp, stands: !storyIsLow(moment) && !/\b(?:sits?|sitting|seated|lies|lying)\b/i.test(moment),
      // (ROUND 11: …and the clock its insert shows, the place's only one — placeClockNote; ACTED_CLOCK_SAME=off: "" — held to the
      //  same switches as the two's picture (clockSaid): a film told it in one place's picture is told it in every one)
      // (…and a Fantasy or Sci-Fi place whose words name a glow is never told "nothing glows" — the overfit audit's review, §4.5)
      notes: [actedRealism(false, moment, where, tmpl.ownWorld, glowAllowed(tmpl.key, where, moment)).trim(), madeOf, postureOn && factsFirstOn() ? clockOf(locKey) : "", clearAir(where, moment, opts.topic), hairNoteFor(who)].filter(Boolean).join(" "),
    });
    let kept = "";
    // (…HELD TO THE PORTRAIT — readsOn, the sixth film: a one-person place's picture that is them is read beside their
    //  portrait's facts; hair worn otherwise, cut, a beard or glasses changed draws it once more with the facts spelled
    //  out at the head of the ask; still not — the one with fewer differences is kept, "[film] held". Never with the
    //  story's figure in the picture: the read is of ONE person.)
    const soloHeld = thingIn ? null : await portraitRead(who);
    let soloSay = "";
    let soloFirst: { pic: string; misses: number } | null = null;
    // (round 9, 3a — the one-person place's verdict: how many pictures came, whether the one kept is them, still not as the photo)
    let soloTries = 0, keptTheirs = true, soloStillNot = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      // (a seed job told to stop leaves the place at its next try — as masterFor's tries do; never in a film)
      if (opts.seedsOnly && attempt > 0 && (await seedsStopped())) return undefined;
      let pic = "";
      for (const model of STORY_LADDER) {
        try { const made = await removeLetterbox(await persistRemote(await repRun(model, storyPictureInput(model, { prompt: soloSay ? `${soloSay} ${prompt}` : prompt, refs, aspect }), 180_000), "jpg")); pic = made ? (await clothedOrDropped(made, aspect)) || "" : ""; }
        catch (e) { console.error(`[testmovie] the solo place's picture on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
        if (pic) break;
      }
      await say(alive);
      if (!pic) continue;
      soloTries++;
      // (ONE face to check: exactly one figure — unless the story's own figure is in this first shot — and it is theirs)
      const alone = thingIn || !/^\s*no\b/i.test(await lookAt(abs(pic), oneFigureAsk));
      const theirs = !alone || !face ? true : await characterIsIn(abs(pic), face);
      console.log(`[testmovie] solo place "${locKey.slice(0, 40)}" — try ${attempt + 1}: ${!alone ? "NOT one person (somebody else was drawn in) — drawn again" : !theirs ? `one person, but not clearly ${who} — ${attempt ? "kept (the last try)" : "drawn again"}` : `${who} alone, and it is them${thingIn ? `; ${threat?.name} bound in from its own picture` : ""}`}`);
      if (alone && theirs && soloHeld) {
        const [seen] = await seenReads(abs(pic), identityAsk(), [""]);
        const diffs = identityDiffs(soloHeld, seen, { hair: readsHair });
        if (!diffs.length) console.log(`[testmovie] solo place "${locKey.slice(0, 40)}" — held to ${who}'s portrait: as the photo${seen ? ` (${identityLine(seen)})` : " (could not be read — passed)"}`);
        else if (!soloFirst && !attempt) {
          soloFirst = { pic, misses: diffs.length };
          soloSay = identityWords(who, soloHeld, diffs);
          kept = pic;
          console.log(`[testmovie] solo place "${locKey.slice(0, 40)}" — held to ${who}'s portrait: NOT as the photo (${diffs.join(", ")}; ${identityLine(seen)}) — drawn again, told: ${soloSay || "(nothing more to say)"}`);
          continue;
        } else {
          if (soloFirst && soloFirst.misses < diffs.length) pic = soloFirst.pic;
          soloStillNot = true;
          console.log(`[film] held — solo place "${locKey.slice(0, 40)}": ${who} STILL not as the photo (${diffs.join(", ")}) — ${pic === soloFirst?.pic ? "the first picture is KEPT (fewer differences)" : "this picture is KEPT"}: LOOK at this place's picture`);
        }
      }
      // (…a picture drawn again for the portrait that is not them, or not alone, never replaces the first, which was)
      if (alone && (theirs || !soloFirst)) kept = pic;
      if (kept === pic) keptTheirs = theirs;
      if (alone && theirs) break;
    }
    if (!kept) return undefined;
    // (WHAT A LATER SHOT OPENS, SHUT — shutEdit: the kept picture, with only that changed)
    kept = (await shutEdit(kept, locKey)) || kept;
    // (THE CAP IN THEIR PHOTO — capEdit: the one who is here, alone)
    kept = (await capEdit(kept, locKey, [[who, ""]])) || kept;
    soloMasters[locKey] = { url: kept, who };
    await ckpt({ ckSoloMasters: JSON.stringify(soloMasters) });
    // (round 9, 3a — the one-person place's verdict on the row: not clearly them on the last try — "last"; still not as the
    //  photo, or the first kept for fewer differences — "closest")
    const soloWho = (castActors.find((c) => firstName(c.name) === firstName(who))?.name || who || "").trim();
    await notePlace(locKey, { tries: soloTries, kept: !keptTheirs ? "last" : soloStillNot || (!!soloFirst && kept === soloFirst.pic) ? "closest" : "passed", solo: true, who: soloWho ? [soloWho] : [] });
    return asMaster(kept);
  };
  const carriedRoom = new Map<string, string>();
  if (carry && isTwoHander) {
    for (const k of locOrder) {
      const p = carriedPlaceFor(whereAt[locFirst.get(k) ?? 0], carry.places);
      if (p && onDisk(p.img)) carriedRoom.set(k, p.img);
    }
    if (carriedRoom.size) console.log(`[testmovie] the same places as last time — ${[...carriedRoom.keys()].map((k) => k.slice(0, 40)).join(" | ")}`);
  }
  let openFrame = "";
  let openLeft: boolean | null = null;
  if (carry?.lastFrame && isTwoHander && !clips.length && !approvedFrames[0] && opensWhereItEnded({ visual: scenesArr[0]?.visual, where: whereAt[0] }, carry)) {
    try {
      const local = path.join(RENDERS(), path.basename(carry.lastFrame));
      const shape = fs.existsSync(local) ? frameShape(local) : 0;
      if (shape && Math.abs(shape - AW / AH) / (AW / AH) < 0.03) {
        openFrame = (await removeLetterbox(carry.lastFrame)) || "";
        // (who stands on the left in it — the question every master is asked, put to the last frame)
        if (openFrame) {
          const { anthropicVision } = await import("./anthropic.server");
          const [kind, one] = creatureNamed(spkA) || creatureNamed(spkB) ? ["characters", "Character"] : ["people", "Person"];
          const ask = () => anthropicVision(`Two ${kind} are together in this image. ${one} A is: ${bibleFor(spkA)}. ${one} B is: ${bibleFor(spkB)}. Which of them is on the LEFT side of the frame? Answer with a single letter, A or B, and nothing else.`, [abs(openFrame)!], { maxTokens: 4 });
          let ans = ((await ask()) || "").trim().toUpperCase();
          if (!/^[AB]\b/.test(ans)) ans = ((await ask()) || "").trim().toUpperCase();
          openLeft = /^A\b/.test(ans) ? true : /^B\b/.test(ans) ? false : null;
        }
      } else console.log(`[testmovie] the last episode's last frame is ${shape ? "another shape" : "not on our disk"} — the first shot is drawn as any first shot`);
    } catch (e) { openLeft = null; console.error(`[testmovie] the last frame could not be read — the first shot is drawn as any first shot: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    if (openFrame) console.log(`[testmovie] it opens where the last episode ended — the first place is drawn from its last frame${openLeft === null ? " (its sides could not be read: the first shot is seeded from the master)" : ""}`);
  }
  /** The ROOM a place's master is drawn from in an episode (masterFor): the last frame for the place it opens in, else
   *  the carried picture of the same place — undefined for anything else, as every place was before. */
  const roomFor = (locKey: string): string | undefined => (openFrame && locKey === locKeyAt(0) ? abs(openFrame) : abs(carriedRoom.get(locKey)));
  /** DOES THIS FILM END ON ITS FIGURE? (a genre that is not horror — `plain`: acted-staging.ts → FIGURE_AT_THE_END) Its last
   *  scene's words put the figure in view — its own cast line by name, or the first figure they show being that one. Then
   *  its last shot is the REVEAL, exactly as a horror film's is; else the last shot is made as any other. (A horror film's
   *  last shot is its reveal whatever its words: that is unchanged.) */
  const lastWords = scenesArr[scenesArr.length - 1]?.visual || "";
  const endsOnFigure = sightOn && plain && !!threatEntry && (othersIn(lastWords).some((e) => lineName(e) === lineName(threatEntry))
    || (() => { const f = figureIn(lastWords, { speakers: [spkA, spkB], cast: thingCast, names: peopleNames }); return !!f && isTheThing(f.entry, f.who); })());
  if (endsOnFigure) console.log(`[testmovie] it ends on its figure — ${threat?.name || threatEntry.slice(0, 60)}: the last shot is the reveal`);

  /* ONE VOICE PER PERSON FOR THE WHOLE FILM (2026-12-01 — acted-grammar.ts → voiceSentence). The owner, of the first film
   * made on the grammar: "she is of Hispanic descent, one of the lines she has a strong Hispanic accent, the beginning
   * she does not". A voice was described to the video engine only for an actor whose voice id is in the small catalog or
   * a character's; a stock actor on a designed voice got NO words, and the engine made a new voice in every clip. Every
   * speaker now has ONE sentence — who they are, pitch, warmth, pace, and the ACCENT said outright (read only off their
   * own description: the avatar's words, else the writer's cast line; nothing said → neutral) — built ONCE, here, logged,
   * and said word for word in every shot they speak in. It rides as the prompt's voice timbre, the LAST thing the prompt
   * builder gives up (clip-prompt.ts → fitClipPrompt). A creature's designed voice is said as it always was.
   * ACTED_GRAMMAR=off: as before. */
  const filmVoices = new Map<string, string>();
  if (grammar.on && !sing) {
    let english = true;
    try { english = normalizeContentLang((await db.shop.findUnique({ where: { id: opts.shopId }, select: { contentLang: true } }))?.contentLang) === "en"; } catch { /* taken as English */ }
    for (const who of allSpeakers) {
      const k = nameTok(who);
      const a = castActors.find((c) => nameTok(c.name) === k);
      if (!k || filmVoices.has(k) || (a && characterVoice(a.voiceId)) || (a && isCreature(a))) continue;
      const castLine = (treatment.cast || []).find((e) => nameTok((e.split(/[,:—–(]/)[0] || "")) === k) || "";
      // (their own words: what the page said of them — an avatar's description — else the writer's cast line; never a name)
      const desc = [(opts.cast || []).find((c) => c && nameTok(c.name) === k)?.look || "", a ? "" : castLine].filter(Boolean).join(". ") || castLine;
      const gender = (opts.castGenders || []).find((x) => nameTok(x.name) === k)?.gender || genderOfDescription(desc);
      const v = a?.voiceId ? AVATAR_VOICES.find((x) => x.id === a.voiceId) : undefined;
      const said = voiceSentence({ name: who, gender, desc, timbre: v?.blurb, english });
      if (said) filmVoices.set(k, said);
    }
    if (filmVoices.size) console.log(`[testmovie] voices — ${[...filmVoices.values()].map((s) => s.trim()).join(" | ").slice(0, 900)}`);
    // (ROUND 14 · S3 — ACTED_VOICE_PLAIN: what a horror film's clips are told of them — voiceDescFor, below)
    if (filmVoices.size && grammar.restraint && voicePlainOn()) console.log(`[testmovie] voices, as a horror film's clips are told them (the voice, not a mood) — ${[...filmVoices.values()].map((s) => voicePlain(s).trim()).join(" | ").slice(0, 900)}`);
  }
  /* THE BOARD'S SEEDS (film-seeds.ts — FILM_BOARD_SEEDS): each place's print as a board drew it (`ckSeedPrints`), read once;
   * {} for every film not made from a board. */
  const boardPrints: Record<string, SeedPrint> = fromBoard ? seedPrintsOf(resume.ckSeedPrints) : {};
  /** WHAT PLACE k's PICTURE IS DRAWN FROM, NOW (fromBoard only — at the place's first shot): its own words (placePrint: what
   *  the board shows a seed as stale by) and what this film draws it AS (drawnAsPrint: the two or one alone and who, the
   *  thing bound in, its first place, the reveal's place, a room, the scene) — critique 9: the decisions a place's words do
   *  not show (which place is the one-person place, a place's two in a film of four, whose figure) are this film's own. */
  const seedPrintAt = (i: number, k: string, lastReveal: boolean, tr: string): SeedPrint => {
    const solo = !!soloBy[k];
    const at = masterSceneAt(i);
    return {
      words: placePrint(scenesArr, k, { topic: opts.topic, solo }),
      drawn: drawnAsPrint({
        solo: solo ? soloBy[k] : null,
        pair: [spkA, spkB],
        thing: solo || thingInMaster(i, lastReveal) ? (threat ? `${threat.from}:${threat.entry}:${seedHash(threat.img)}` : "in view") : "",
        first: locOrder[0] === k,
        reveal: lastReveal && tr === "location",
        room: (i === 0 && !!approvedFrames[0]) || !!roomFor(k),
        scene: at < 0 ? "" : scenesArr[at]?.visual || "",
      }),
      ...(solo ? { solo: true } : {}),
    };
  };
  /* THE PICTURE OF SHOT i's PLACE — ONE piece of code for the film and for its board (film-seeds.ts). How the shot is cut
   * into (tr), whether it is the reveal (lastReveal), whether the film's thing is in view in the place's first scene, the
   * scene its picture is drawn from, how its people are held up, what else the place has in it — and then masterFor, which
   * draws the picture the first time and hands it back every time after. The film calls it for every shot (the loop below);
   * a board's seed job calls it for each place's first shot, in the film's order, and stops (`seedsOnly`, below). Moved here
   * whole from the top of the shot loop on 2026-12-02 — not a word of it changed; what is new is marked THE BOARD'S SEEDS. */
  const placeFor = async (i: number): Promise<{ tr: "location" | "angle" | "continue"; lastReveal: boolean; master: Master | undefined; print: SeedPrint | null }> => {
    const scene = treatment.scenes[i];
    const tr = transitionAt(i);
    // (THE LAST SHOT THAT IS THE REVEAL: a horror film's, always; any other genre's when it ends on its figure — above)
    const lastReveal = staged && (horror || endsOnFigure) && i > 0 && i === treatment.scenes.length - 1 && !!eventAt(i);
    // THE BOARD'S SEEDS — A SEED THAT NO LONGER FITS IS DROPPED (a film made from a board; the place's first shot). Its print
    // is put beside what this film would draw the place from now: different — its words were edited, its two or its one
    // alone changed, the thing, the reveal, the scene — and the board's picture, its one-person picture and its print go
    // together, in ONE checkpoint (critique 3: a restart never brings it back), and the place is drawn again just below, in
    // the staging it was dealt. A print whose picture did not come with the seeds goes too: what the film draws there
    // itself is then trusted, as every picture a film draws is. The same: the board's picture is the place's picture.
    const placeKey = locKeyAt(i);
    const firstHere = (locFirst.get(placeKey) ?? i) === i;
    const print = fromBoard && firstHere ? seedPrintAt(i, placeKey, lastReveal, tr) : null;
    if (print && !opts.seedsOnly && boardPrints[placeKey]) {
      const was = boardPrints[placeKey];
      const pic = !!(masters[placeKey]?.url || soloMasters[placeKey]?.url);
      if (!pic || was.words !== print.words || was.drawn !== print.drawn) {
        delete boardPrints[placeKey];
        if (pic) { delete masters[placeKey]; delete soloMasters[placeKey]; }
        // (…and its STAGING DEALT AGAIN from its words as they are now: it was dealt, before the shots, as the seed's picture
        //  was drawn — a corridor drawn walking stayed walking after its words were edited to two standing apart, and a place
        //  dealt two levels kept somebody sitting where there is now nothing to sit on. Its neighbours keep theirs. The review
        //  of 2026-12-02; a film made from a board only — this whole check is.)
        if (pic && stagingAt.size) {
          try {
            const n = locOrder.indexOf(placeKey);
            const d = dealStagings(locOrder.map((k, m) => { const f = locFirst.get(k) ?? 0; return { where: whereAt[f], scene: scenesArr[masterSceneAt(f)]?.visual || "", ...(m === n ? (approvedFrames[f] ? { has: null } : {}) : { has: stagingAt.get(k) ?? null }) }; }), { aspect, upright: postureOn })[n] ?? null;
            stagingAt.set(placeKey, drawn && d === "levels" ? "depth" : d);
          } catch { /* the staging it was dealt */ }
        }
        await ckpt({ ckMasters: JSON.stringify(masters), ckSoloMasters: JSON.stringify(soloMasters), ckSeedPrints: JSON.stringify(boardPrints) });
        console.log(`[seeds] "${placeKey.slice(0, 40)}" — ${!pic ? "no picture of it came with the board: drawn by the film" : `the board's picture no longer fits ${was.words !== print.words ? "the place's own words" : "what the film draws there now (who is in it, the thing, the reveal, a room or the scene it is drawn from)"}: drawn again`}`);
      } else console.log(`[seeds] "${placeKey.slice(0, 40)}" — the board's picture IS this place's picture (taken as it was shown; nothing drawn)`);
    }
    // the master of a location is drawn from the first scene set there: that scene's picture says what the shot shows
    // — EXCEPT a horror film's last shot in a place of its own: that place is drawn with only the two in it, and the
    // thing is added to it by THE REVEAL below. (Drawn from the scene's words, the boy's parents' bedroom came with
    // the werewolf already in it, half out of the wall — the owner: "what the fuck is that plot?", 2026-11-24.)
    // (…and where that first scene has the film's THING in view, its own picture rides along: thingInMaster)
    const thingHere = !masters[locKeyAt(i)]?.url && thingInMaster(i, lastReveal);
    // (…and a place whose first shot is an INSERT — "an empty bed, nobody in the frame" — is drawn from the first shot
    //  there that is NOT one: the picture of a place is the picture of its two, and an insert's words have nobody in them.
    //  With no such shot the place is drawn from its WHERE alone.)
    const masterAt = masterSceneAt(i);
    const masterWords = masterAt < 0 ? undefined : treatment.scenes[masterAt]?.visual;
    uprightNow = castHasCreature ? "" : uprightNote(masterWords, treatment.scenes.filter((_, j) => j !== i && j !== masterAt && locKeyAt(j) === locKeyAt(i)).map((s) => s.visual));
    // (the posture note and its look, for the place about to be drawn: its picture's own scene, and every word of the place)
    postureScene = masterWords || "";
    postureGate = postureOn && !castHasCreature && !storyIsLow(whereAt[i], ...treatment.scenes.filter((_, j) => locKeyAt(j) === locKeyAt(i)).map((s) => s.visual))
      // (…nor when its words have somebody sitting or lying ON THE GROUND — a campfire, a body on the floor: the story said so)
      && !storyOnGround(whereAt[i], ...treatment.scenes.filter((_, j) => locKeyAt(j) === locKeyAt(i)).map((s) => s.visual));
    // (…and what ELSE the place has in it that its picture's own shot does not name — the fifth film's review: the ANIMAL a
    //  later shot there shows, where it is (item H: MEI talked to a dog that was in no picture — acted-grammar.ts →
    //  alsoInPlace), and on a staircase, that whoever is on it is upright (item K — stairsNote). Said only to a picture about
    //  to be drawn, in a film with the beats.)
    // (THE OVERFIT AUDIT's review, 2026-12-06 — §3.7, the PLACE half. The owner: "millions of films … all realms". The clip's
    //  stairs note went horror-only, but the place picture — the still every clip there starts from — still told an action chase
    //  down a stairwell, a dance down a grand staircase, a bride late for her wedding "UPRIGHT, a hand on the rail, stepping
    //  carefully". A horror film's only now, as the clip's.)
    placeAlsoNow = beatsOn && !masters[locKeyAt(i)]?.url && masterAt >= 0
      ? [alsoInPlace({ visuals: scenesArr.map((s) => s.visual), places: scenesArr.map((_, j) => locKeyAt(j)), at: masterAt, names: [spkA, spkB, ...peopleNames] }), drawn || castHasCreature || !horror ? "" : stairsNote(whereAt[i], masterWords)].filter(Boolean).join(" ")
      : "";
    // (WHAT A LATER SHOT OPENS IS SHUT IN THE PLACE'S FIRST PICTURE — place-state.ts → shutTillOpened, Room Nine 2026-12-20:
    //  the bathroom door shot 10 opens "into total darkness" stood open on a lit bathroom in the board's picture. Said only to a
    //  picture about to be drawn. ACTED_SHUT_TILL_OPENED=off: unsaid.)
    shutNow = !masters[locKeyAt(i)]?.url && masterAt >= 0 && process.env.ACTED_SHUT_TILL_OPENED !== "off" ? shutTillOpened(scenesArr, masterAt, (j) => locKeyAt(j) === locKeyAt(i)) : "";
    if (shutNow) console.log(`[testmovie] "${locKeyAt(i).slice(0, 40)}" — shut in its picture (a later shot opens it): ${shutNow.slice(0, 200)}`);
    if (placeAlsoNow && !(lastReveal && tr === "location")) console.log(`[testmovie] "${locKeyAt(i).slice(0, 40)}" — its picture is also told: ${placeAlsoNow.slice(0, 200)}`);
    const master = await masterFor(locKeyAt(i), whereAt[i], i === 0 ? abs(approvedFrames[0]) : undefined, (lastReveal && tr === "location") || masterAt < 0 ? undefined : withLooks(masterWords), thingHere);
    if (thingHere && master?.url && !firstShown) firstShown = { url: master.url, words: scene.visual || "" };
    // (THE BOARD'S SEEDS — critique 2: a place whose picture came from the board was not drawn here, so the line above never
    //  saw the thing in it; the picture that first showed the thing is that seed all the same — the fallback the sightings
    //  and the reveal are drawn from when the thing has no portrait)
    if (fromBoard && !thingHere && firstHere && master?.url && !firstShown && thingInMaster(i, lastReveal)) firstShown = { url: master.url, words: scene.visual || "" };
    return { tr, lastReveal, master, print };
  };
  /* THE BOARD'S SEED JOB ENDS HERE (film-seeds.ts — DRAW_FILM_SEEDS, `seedsOnly`). Every place's picture, in the film's own
   * order and one after another (a later place is drawn from the first one's two; a one-person place wears what the place
   * before it wears), through placeFor — the same lines the film runs — each kept on the job's row the moment it lands,
   * with its print. A redraw draws only its own places (the board's others were copied in when it began). Told to stop —
   * a newer board, or the film has started — it stops before the next place. Then nothing more: no clip, no voice, no
   * piece. A film that is not two to a place has no place pictures: the board stays plain. */
  if (opts.seedsOnly) {
    if (!isTwoHander) {
      console.log(`[seeds] ${jobId}: not a film of two to a place — it has no place pictures, so the board stays plain`);
      await ckpt({ seedsNone: "not-two" });
      return "";
    }
    const only = opts.seedsRedraw?.length ? new Set(opts.seedsRedraw) : null;
    // (what THIS job drew — the member's allowance counts it, never a place copied in: film-seeds.ts → seedPlacesUsed)
    let drew: string[] = [];
    try { const r = JSON.parse((await keptOnJob("ckSeedDrawn")) ?? "[]"); if (Array.isArray(r)) drew = r.filter((x): x is string => typeof x === "string"); } catch { /* none yet */ }
    for (const k of locOrder) {
      if (only && !only.has(k)) continue;
      if (await seedsStopped()) break;
      const i = locFirst.get(k) ?? 0;
      // (TWO TO A PLACE: the two of THIS place — as the shot loop sets them)
      if (pairMode) [spkA, spkB] = pairAt(i)!;
      const had = !!(masters[k]?.url || soloMasters[k]?.url);
      await ckpt({ seedsAt: k });
      // (A ONE-TAKE FILM'S BOARD IS ITS WRITER'S SHOT — board-shot.ts: drawn as written, looked at, and drawn again when it is not that shot.
      //  None, or BOARD_SHOT=off: the two-shot of old, below)
      const shot = had ? null : await boardShotOf(i, k, locOrder[0]);
      if (shot) { masters[k] = { url: shot, aOnLeft: true, a: spkA, b: spkB }; await ckpt({ ckMasters: JSON.stringify(masters) }); }
      const { master, print } = shot ? { master: masters[k], print: seedPrintAt(i, k, false, transitionAt(i)) } : await placeFor(i);
      if (!master?.url || !print) { console.log(`[seeds] "${k.slice(0, 40)}" — its picture did not come: it is drawn when the film is made`); continue; }
      boardPrints[k] = print;
      if (!had && !drew.includes(k)) drew.push(k);
      await ckpt({ ckSeedPrints: JSON.stringify(boardPrints), ckSeedDrawn: JSON.stringify(drew) });
      console.log(`[seeds] "${k.slice(0, 40)}" — ${had ? "already drawn" : "drawn"}${soloMasters[k]?.url ? ` (${soloBy[k]} alone)` : ""}: ${master.url}`);
    }
    await ckpt({ seedsAt: undefined });
    return "";
  }
  // THE SHOT GATE · G0 — ONE GATE A FILM (shot-gate.server.ts → makeShotGate). The twelfth film, "The Pillow's Secret" (2026-12-05),
  // shipped the patient back in an empty bed, time running backwards, a frozen tableau, strangers and grins: nothing held a picture
  // against what its shot was ALLOWED to show. Its continuity sheet is made here, once, from the engine's own readers (shot-sheet.ts →
  // sheetOf: the places as locKeyAt has them, the film's figure — its name, its look, and whether a shot's words put IT in view, as
  // round 15's return state reads it — the cast, the two of each place); each place's picture is read at its first still. Its one
  // "change only this" edit is the engine's own ladder, as a change of a place is drawn (nano-banana-pro, then Seedream 4.5,
  // persisted, its bars taken off, looked at for clothes). A sung film is cut to its song: the gate is off for it. A drawn film is
  // read and recorded only — nothing was calibrated on a drawing. SHOT_GATE=off: nothing is built, and the gate touches nothing;
  // anything that throws while it is set up leaves the film as it was.
  const gateOff: ShotGateDeps = { mode: "off", sheet: { scenes: [] } };
  const gate = await makeShotGate(((): ShotGateDeps => {
    if (shotGateMode() === "off" || sing) return gateOff;
    try {
      // (the film's people — never its thing: peopleNames, as every list of names the staging reads is)
      const gateNames = [...allSpeakers, ...peopleNames].filter((n, k, all) => !!n && all.findIndex((m) => nameTok(m) === nameTok(n)) === k);
      return {
        jobId, n: treatment.scenes.length, ...(cartoon ? { mode: "record" as const } : {}),
        sheet: {
          scenes: treatment.scenes, placeAt: treatment.scenes.map((_, k) => locKeyAt(k)), topic: opts.topic,
          figure: returnFigure ? { who: returnFigure, look: returnLook } : null,
          names: [...allSpeakers, ...peopleNames], namesAt: pairMode ? treatment.scenes.map((_, k) => pairAt(k) ?? null) : undefined,
          cast: thingCast, castNames: gateNames,
          inView: (v: string) => { const f = figureIn(v, { speakers: allSpeakers, cast: thingCast, names: peopleNames }); return !!f && isTheThing(f.entry, f.who); },
          masterAt: Object.fromEntries(locOrder.map((k) => [k, masterSceneAt(locFirst.get(k) ?? 0)])),
          restraint: grammar.restraint, photographed: !drawn && !cartoon, twoHander: isTwoHander, creature: castHasCreature, ownWorld: !!tmpl.ownWorld,
          looks: Object.fromEntries(gateNames.map((n) => [n, castLooks[nameKey(n)] || ""])),
          wear: Object.fromEntries(gateNames.filter((n) => !!wornBy[nameKey(n)]).map((n) => [n, wornBy[nameKey(n)]])),
        },
        keptOnJob, ckpt, lookNote, shotLooks, whoSeen, faceFor, bibleFor, abs, onDisk, localOf, dir: RENDERS(),
        draw: async (gateAsk: string, images: string[]) => {
          let pic = "";
          for (const [model, input] of [
            ["google/nano-banana-pro", { prompt: gateAsk, image_input: images, aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
            ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(gateAsk), image_input: images, aspect_ratio: aspect, size: "2K", max_images: 1 }],
          ] as Array<[string, Record<string, unknown>]>) {
            if (!gateAsk || pic) break;
            try {
              const got = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), "jpg"));
              pic = got ? (await clothedOrDropped(got, aspect)) || "" : "";
            } catch (e) { console.error(`[testmovie] GATE — its one "change only this" edit on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
          }
          return pic || null;
        },
      };
    } catch (e) {
      console.error(`[testmovie] GATE — it could not be set up, so the film is made as it was: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
      return gateOff;
    }
  })());
  for (let i = clips.length; i < treatment.scenes.length; i++) {
    const scene = treatment.scenes[i];
    // (TWO TO A PLACE: the two of THIS shot's place — above)
    if (pairMode) [spkA, spkB] = pairAt(i)!;
    // A SHOT NOBODY SPEAKS IN (acted-staging.ts → wordless): a horror film's last shot has no line, and a
    // maker can empty one in the storyboard. It has no speaker and no words — whatever name its caption may
    // still carry — and below it gets its own prompt, its own length, and none of the steps that need a line.
    const silent = wordless(scene.caption);
    const turns = silent ? [{ speaker: "", line: "" }] : splitExchange(scene.caption || "");
    // EXCHANGE-PER-CLIP: a shot now holds a short back-and-forth — turnA speaks, turnB
    // replies — so the clip is FULL of dialogue (Kling speaks ~0.28s/word, so a single line
    // only half-filled a clip and left it to pad with dead ambient standing-around). turnB is
    // the first LATER turn by a DIFFERENT speaker; absent it, we fall back to the single
    // validated speaker. `line` joins both turns so the clip is sized to the whole exchange.
    const fnm = nameTok;
    const turnA = turns[0] || { speaker: "", line: "" };
    const turnB = turns.find((t, k) => k > 0 && !!t.speaker && !!t.line && fnm(t.speaker) !== fnm(turnA.speaker)) || null;
    const speaker = turnA.speaker; // leads the shot — drives the seed continuity + voice pin
    const line = turns.map((t) => t.line).join(" ").replace(/\s+/g, " ").trim();
    // (THE FEELING THIS SHOT IS PLAYED WITH — the writer's own "feel" for it, else its TONE: said to the picture its line
    //  is filmed from, and to its clip. acted-grammar.ts → feelingOf)
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.2. The owner: "There can be grins in horror movies homie" / "millions of films … all
    //  realms of generations and requests". Even an allowed smile was capped at "a closed-mouth half-smile, no teeth" — the nurse
    //  films' cap — in every genre: outside horror a smile the line allows is a REAL one (`joke`: smileCap's "a small, real
    //  smile"). And a LOUD line is never capped as fear (`loud` — acted-grammar.ts → feelsFear): no "never a scream face" beside
    //  a scream.)
    const shotFeeling = ((f) => ({ ...(tmpl.key === "horror" || !f.smile ? f : { ...f, joke: true }), loud: saidLoud(scene.tone, line) }))(feelingOf({ feel: scene.feel, tone: scene.tone }));
    if (grammar.beats && !silent) console.log(`[testmovie] shot ${i + 1}: the feeling — ${shotFeeling.from ? `${shotFeeling.feel} (the writer's ${shotFeeling.from}${shotFeeling.smile ? "; a small smile allowed" : "; no smile"})` : "none written: a quiet, held-in face"}`);
    // THE SAME THING AGAIN (the sixth film, item 5 — acted-grammar.ts → thingSeenAgain). Its insert showed a small, pale-
    // yellow folded note under the pillow; held again, the note was a BLUE card, then a big yellow sheet — nothing drawn
    // later was ever shown the insert's own picture of it. A shot whose words name a thing an earlier insert showed (by
    // its key word: "the crumpled note" is the note) hands that first picture to every picture drawn for it whose own ask
    // names the thing — a single's own deed, a silent close-up's moment, a deed — with "the same note as in the reference
    // picture — the same colour, size and writing" (withAgain, below). An insert's own thing is its motif (motifOf).
    // ACTED_CONTINUITY=off: none.
    const againRaw: ShownThing | null = carryOn && beatOf(scene) !== "insert" ? thingSeenAgain(inserts, scene.visual, headsOfInserts) : null;
    const thingAgain: ShownThing | null = againRaw && onDisk(againRaw.url) ? againRaw : null;
    /** (does the thing's first insert READ something — a time: its look is kept, what it reads may differ) */
    const againReads = !!thingAgain && scenesArr.some((s) => beatOf(s) === "insert" && thingKey(s.thing) === thingAgain.key && !!readsOf(s.reads));
    /** a drawn shot's pictures with the thing's first picture after them, the words that go with it, and its number — the
     *  list as it was, no words and 0 when there is no thing, or no room (acted-grammar.ts → withThingRef: a face is never
     *  pushed out) */
    const withAgain = (designs: Array<string | null | undefined>): { designUrls: Array<string | null | undefined>; note: string; n: number } => {
      const r = thingAgain ? withThingRef(designs, abs(thingAgain.url)) : null;
      return r?.n && thingAgain ? { designUrls: r.designUrls, note: ` ${sameThingNote(thingAgain.head, `reference image ${r.n}`, { reads: againReads })}`, n: r.n } : { designUrls: designs, note: "", n: 0 };
    };
    if (thingAgain) console.log(`[testmovie] shot ${i + 1}: its words name the ${thingAgain.head} an insert showed — a picture drawn for this shot whose ask names it is handed that insert's picture of it (a shot that only carries on from the last frame draws none)`);
    // …EVERY DRAWN SHOT OF THIS SHOT — the single, the over-the-shoulder, the silent close-up and the move are all drawn on
    // this one editor: here it is handed the thing as its next picture, with the words, when the picture's own ask names
    // the thing (a close-up's moment, a single's own deed) — a third picture handed to an ask that never mentions it only
    // competes with the scene it is cut from (a test single with it drew another corner of the station once in two). The
    // way filmSoloPicture and reactPicture are wrapped below. No thing, or an ask that does not name it: the same call as before.
    const renderDrawnShot: typeof renderDrawnShotOf = (o) => {
      if (!thingAgain || !namesThing(o.prompt, thingAgain.head)) return renderDrawnShotOf(o);
      const r = withAgain([...(o.designUrls || [])]);
      console.log(`[testmovie] shot ${i + 1}: ${r.n ? `the ${thingAgain.head} rides along — the insert's picture of it is this picture's reference ${r.n}` : `no room for the ${thingAgain.head}'s picture (the scene and two more are all a drawn shot takes) — drawn as before`}`);
      return renderDrawnShotOf({ ...o, prompt: `${o.prompt}${r.note}`, designUrls: r.designUrls });
    };

    // SEED by transition (see the LOCATION MASTERS note above):
    //  • location (clip 0 / scene change): the location's side-by-side MASTER — a clean cut
    //    to the place, the cast carried via the same locked faces.
    //  • angle (same location, new camera): RE-FRAME the master to this shot's angle — a
    //    cinematic cut that holds the identical room, lighting, wardrobe and faces.
    //  • continue (same shot): CHAIN from the prior clip's REAL last frame, so the clip
    //    continues exactly where the last ended and the 0.18s crossfade is invisible.
    // The merchant's APPROVED storyboard frame always wins. A flat treatment is one
    // location of "continue" beats → beat 0 = master, the rest chain (validated behaviour).
    // (how the shot is cut into, whether it is the reveal, and its place's picture — placeFor, above the shots: the very
    //  lines that stood here, moved whole on 2026-12-02 so that a board's seed job runs them too — film-seeds.ts)
    const { tr, lastReveal, master } = await placeFor(i);
    // ROUND 14 — WHAT WAS HANDED ON, AFTER A RESTART (ACTED_HANDON_SEEN — the review of S1; the eleventh film, "The Woman Who Wouldn't
    // Blink", 2026-12-05). The frame of the two that a shot hands on in place of a last frame that LOST a face (`twoFrame`) lives
    // only in memory: a film picked up after such a shot would cut its next single from the lost frame again (`ckLastStill`) —
    // the robe. The shot before this one says so on its own record (lookNote `handOn`: "lost a face …"), which a restart reads
    // back: the first shot made then, in the same place, takes the place's own picture as the frame of the two. Off: nothing.
    if (!firstShotSeen && handOnSeenOn()) {
      firstShotSeen = true;
      if (i > 0 && !twoFrame && tr !== "location" && master?.url && /^lost a face/.test(shotLooks[i - 1]?.handOn || "")) {
        twoFrame = master.url;
        console.log(`[testmovie] shot ${i + 1}: picked up after a restart — shot ${i}'s last frame had LOST a face (its record: ${shotLooks[i - 1]?.handOn}): the frame a cut-in here is drawn from is the place's own picture, never that frame`);
        // (ROUND 15 · S4 — ACTED_RETURN_STATE: …the place's picture as the story left it, when this visit drew one — the twelfth
        //  film's room nine with its bed empty, never its first picture with the patient in it again. Off: "", nothing here.)
        if (returnPicAt(i)) { twoFrame = returnPicAt(i); console.log(`[testmovie] shot ${i + 1}: …that is the place as the story left it, drawn at shot ${(returnKept(i)?.at ?? i) + 1} (ACTED_RETURN_STATE)`); }
      }
    }
    // A SHOT OF THE SOLO STRETCH (item A — soloRunPlan, above): its ONE picture is drawn at the stretch's first shot, from
    // the place's picture of the two as it now is. `runSolo`: who is alone in this shot — "" for every other shot, and
    // for the whole stretch when its picture did not come (it is then filmed with the two, as before).
    let runSolo = "";
    const runPlan = soloRunPlan;
    /** (ROUND 14 · S4 — ACTED_SOLO_WEAR: the picture THIS shot drew the stretch's from — "" for every other shot, and for a
     *  stretch whose picture was kept before a restart: it was looked at for its clothes then — or the film stopped between
     *  its draw and that look, and it is filmed as drawn: a picture is never drawn twice over a restart) */
    let soloDrawnFrom = "";
    if (runPlan && inSoloRun(i) && master?.url) {
      if (!soloRunPic && i === runPlan.from) {
        if (soloWearOn() && holdOn) soloDrawnFrom = abs(placeLeft(i) || shownAt(i) || master.url) || "";
        // (…from the place AS THE FILM LEFT IT, when this visit has a still of the two newer than its picture — placeLeft)
        soloRunPic = await drawSoloRun(runPlan, master, abs(placeLeft(i) || shownAt(i) || master.url)!);
        // (kept either way: a picture that would not come is kept as an empty url, so a restart does not draw it again)
        await ckpt({ ckSoloRun: JSON.stringify({ url: soloRunPic, who: runPlan.who, from: runPlan.from }) });
        if (!soloRunPic) console.error(`[testmovie] the SOLO stretch's picture did not come — shots ${runPlan.from + 1}–${runPlan.to + 1} are filmed with the two in the room, as before (${runPlan.other} will be SEEN where the script has ${runPlan.who} alone: LOOK — no line of it is cut over ${runPlan.other}'s shoulder)`);
      }
      if (soloRunPic) {
        runSolo = runPlan.who;
        // (the stretch's own chain: it opens on its picture, and a cut-in inside it hands back the last frame of the one alone)
        if (i === runPlan.from) { prevFrameUrl = undefined; twoFrame = soloRunPic; }
        else if (!twoFrame) twoFrame = prevFrameUrl || soloRunPic;
      } else soloRunPlan = null;
    }
    // …and THE FIRST SHOT AFTER IT, in the same room: a straight cut to the place's own picture of the two — the other has
    // come in. Nothing of the stretch is carried into it (its last frame holds one person).
    const afterRun = !!runPlan && !!soloRunPic && i === runPlan.to + 1 && locKeyAt(i) === runPlan.place && !!master?.url;
    if (afterRun && master?.url) {
      prevFrameUrl = undefined; twoFrame = placeLeft(i) || shownAt(i) || master.url; sinceAnchor = 0;
      console.log(`[testmovie] shot ${i + 1}: ${runPlan!.other} has come in — a STRAIGHT CUT to the room's own picture of the two (the stretch ${runPlan!.who} was alone in is over)`);
    }
    // (in the stretch nobody has a SIDE: one person is in the picture — a clip told "JAMAL is on the left" may draw him)
    const sideFor: ReturnType<typeof sideForMaster> = runSolo ? () => "" : sideForMaster(master);
    /** (ROUND 14 · THE REPAIR — the shot's sides under a second name, and whether ACTED_SOLO_WEAR's look at the stretch's picture is
     *  being made: for that look alone topHeld, below, stands its own `sideFor` in front of this one — the room's picture's) */
    const sideForShot = sideFor;
    let soloTopLook = false;
    // (THIS SHOT IS IN A ONE-PERSON PLACE — who is there; "" for a shot of the two: every shot of every other film)
    const soloName = runSolo || (master?.url && soloMasters[locKeyAt(i)]?.url === master.url ? soloBy[locKeyAt(i)] || "" : "");
    // (…and its words, said to its picture and its clip, never name the one who is NOT there — acted-grammar.ts →
    //  withoutAbsent: "shouts down the corridor for Jamal" told to a clip can draw Jamal in. Repair, 2026-12-01.)
    const absentHere = soloName ? [spkA, spkB].find((n) => !!n && fnm(n) !== fnm(soloName)) || "" : "";
    const absentOut = (w: string | null | undefined): string => (absentHere ? withoutAbsent(w, absentHere) : String(w ?? ""));
    if (absentHere && absentOut(eventAt(i)) !== eventAt(i).replace(/\s+/g, " ").trim()) console.log(`[testmovie] shot ${i + 1}: its words named ${absentHere}, who is not in it — the picture and the clip are told only: ${absentOut(eventAt(i)) || "(a held, quiet beat)"}`);
    if (runSolo) console.log(`[testmovie] shot ${i + 1}: in the SOLO stretch — only ${runSolo} is in it (${i === runPlan!.from ? "seeded from the stretch's picture" : "carried on from the last frame of the one alone"}; one person in its picture and its clip)`);
    else if (soloName) console.log(`[testmovie] shot ${i + 1}: in a SOLO place — only ${soloName} is in it (one person in every picture and clip here)`);
    // (a one-person picture drawn with NO picture of the thing bound into it does not show the thing: it is never "the
    //  picture that first showed it" — the reveal would be told "the far-off figure in the SECOND picture" of a frame
    //  that holds only the one who is alone, and draw THEM in the dark)
    if (soloName && !runSolo && !threat && firstShown?.url === master?.url) firstShown = null;
    // ROUND 15 · S4 — THE FIRST SHOT BACK IS THE PLACE AS THE STORY LEFT IT (ACTED_RETURN_STATE — acted-staging.ts → figureGoneSince;
    // acted-picture.ts → returnStateFire, returnStatePicture, returnStateKeep, returnStateSaid). The twelfth film ("The Pillow's
    // Secret", 2026-12-05): shot 12, JAMAL come in after VALENTINA's stretch alone — in which she found bed nine EMPTY — cut straight
    // to the board's room-nine picture, the old patient lying in that bed. A photographed film's arrival after a solo stretch, or its
    // return from another place, with the film's figure known (sightOn; no creature cast): when the WORDS have the figure gone (tight — an empty bed said
    // as such, or the figure leaving; the shot's own words putting it back in view: not gone), and the PIXELS agree — the picture
    // the viewer last saw of the place (the stretch's own; else the place's latest still, from an earlier visit) reads WITHOUT the
    // figure, the place's own picture WITH it — ONE picture is drawn: the stretch's picture with the other one added from the
    // place's picture (an arrival — the room the viewer saw a second before, no jump at the cut), else the place's picture edited,
    // the figure named only by its look (r15/calib/RETURN-DRAWS.md: 4 of 4 right). Read after: both seen, the figure NOT; once
    // more at most; kept on the job either way. It seeds this shot (returnSeed, at the seed branches) and is the frame of the two
    // handed on. Off: nothing read, nothing drawn, returnSeed "" — every picture as before.
    let returnSeed = "";
    const returnCut = tr === "location" && i > 0 && (locFirst.get(locKeyAt(i)) ?? i) !== i;
    if (returnOn && carryOn && sightOn && !pairMode && !drawn && !castHasCreature && !!returnAsk && !!master?.url && !approvedFrames[i] && !runSolo && !soloName && !lastReveal && (afterRun || returnCut)) {
      const k = locKeyAt(i);
      const nowWords = eventAt(i) || scene.visual || "";
      const keptBefore = returnPics[k];
      if (keptBefore && keptBefore.at === i) {
        // (a film picked up after a restart: what this shot decided before it stopped — never drawn, nor read, again)
        returnSeed = keptBefore.url;
        const said = keptBefore.url ? "kept before a restart - the place as the story left it" : "not kept before a restart - the place's own picture, as before";
        lookNote(i, "state", said);
        console.log(`[testmovie] shot ${i + 1}: back in "${k.slice(0, 40)}" — ${said} (ACTED_RETURN_STATE)`);
      } else {
        const gone = figureGoneSince({
          visuals: scenesArr.map((s) => s.visual), places: scenesArr.map((_, j) => locKeyAt(j)), figure: returnFigure, from: masterSceneAt(locFirst.get(k) ?? i), to: i, names: [spkA, spkB, ...peopleNames],
          inView: (v) => { const f = figureIn(v, { speakers: [spkA, spkB], cast: thingCast, names: peopleNames }); return !!f && isTheThing(f.entry, f.who); },
        });
        if (!gone) console.log(`[testmovie] shot ${i + 1}: back in "${k.slice(0, 40)}" — its words never have ${returnFigure} leave it: the place's own picture, as before (ACTED_RETURN_STATE — nothing read)`);
        else {
          // (THE PICTURE THE VIEWER LAST SAW OF IT — an arrival: the stretch's own; a return: the stretch's, when this place's stretch
          //  came after its latest still, else that still — from an earlier visit; none: nothing is drawn)
          const stretchLast = !!soloRunPlan && !!soloRunPic && soloRunPlan.place === k && soloRunPlan.to < i && (!placeLast[k] || placeLast[k].at < soloRunPlan.from);
          const lastSeen = afterRun || stretchLast ? soloRunPic : placeLast[k]?.url || "";
          const last = lastSeen ? (await whoSeen(lastSeen, returnAsk))?.figure ?? null : undefined;
          const there = last === false ? (await whoSeen(master.url, returnAsk))?.figure ?? null : undefined;
          const from: "stretch" | "place" = afterRun ? "stretch" : "place";
          const byLook = from === "place" ? figureByLook(returnLook) : "";
          const fire = returnStateFire({ gone: true, last, master: there }) && (from === "stretch" || !!byLook);
          const tries: Array<{ came: boolean; read: WhoSeen | null }> = [];
          let kept = "";
          if (fire) {
            // (the arrival, as its words say it; what the place's words keep — the door the one coming in comes through left out;
            //  the thing an insert showed, held by the one who found it in the stretch, its picture handed over as the deed's is)
            const arrives = afterRun && !!runPlan && arrivesIn(nowWords, runPlan.other);
            const st = stateAt(i);
            const keptWords = stateNow(arrives && st ? { ...st, openings: st.openings.filter((x) => !/\bdoors?\b/i.test(x.what)) } : st);
            const moment = clipEvent(nowWords, 170);
            const momentSaid = figureNamedIn(moment, returnFigure) ? "" : moment;
            const thing = thingAgain && namesThing(nowWords, thingAgain.head) ? thingAgain : null;
            const holds = !!thing && arrives && !!runPlan && scenesArr.slice(runPlan.from, runPlan.to + 1).some((s) => namesThing(s.visual, thing.head));
            const thingShown = !!thing && (holds || (!arrives && !!momentSaid && namesThing(momentSaid, thing.head)));
            const arriverG = afterRun && runPlan ? (opts.castGenders || []).find((x) => nameTok(x.name) === nameTok(runPlan.other))?.gender : undefined;
            const arriverSex = arriverG === "f" || arriverG === "m" ? arriverG : afterRun && runPlan ? genderOfDescription(castLooks[firstName(runPlan.other)] || "") : null;
            const ask = returnStatePicture({
              from, bed: gone.bed, sides: [spkA, spkB].filter((n): n is string => !!n).map((n) => ({ name: n, side: sideFor(n) })), gone: byLook,
              stayer: runPlan?.who, arriver: runPlan?.other, arriverSide: afterRun && runPlan ? sideFor(runPlan.other) : "", arriverSex, arrives, holds: holds && thing ? thing.head : "",
              moment: momentSaid, kept: keptWords, horror,
            });
            const images = from === "stretch" ? [abs(soloRunPic)!, abs(master.url)!] : [abs(master.url)!];
            const full = thingShown && thing ? `${ask} ${sameThingNote(thing.head, images.length === 2 ? "the THIRD image" : "the SECOND image", { reads: againReads })}` : ask;
            const input = [...images, ...(thingShown && thing ? [abs(thing.url)!] : [])];
            console.log(`[testmovie] shot ${i + 1}: back in "${k.slice(0, 40)}" — ${returnFigure} is gone (shot ${gone.at + 1}: ${gone.words.slice(0, 100)}), the picture the film last showed of it does not have them and the place's own does: drawn as the story left it — ${from === "stretch" ? `the stretch's picture with ${runPlan?.other} added from the place's picture${arrives ? ", just come in" : ""}` : `the place's picture, ${byLook} taken out`}${gone.bed ? ", the bed empty" : ""}${thingShown && thing ? `, the ${thing.head} the insert showed handed over` : ""}`);
            for (let attempt = 0; attempt < 2 && !kept && !!ask; attempt++) {
              let pic = "";
              for (const [model, input2] of [
                ["google/nano-banana-pro", { prompt: full, image_input: input, aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
                ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(full), image_input: input, aspect_ratio: aspect, size: "2K", max_images: 1 }],
              ] as Array<[string, Record<string, unknown>]>) {
                if (pic) break;
                try { const made = await removeLetterbox(await persistRemote(await repRun(model, input2, 180_000), "jpg")); pic = made ? (await clothedOrDropped(made, aspect)) || "" : ""; }
                catch (e) { console.error(`[testmovie] shot ${i + 1}: the place as the story left it, on ${model}, did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
              }
              await say(alive);
              const read = pic ? await whoSeen(pic, returnAsk) : null;
              tries.push({ came: !!pic, read });
              if (pic && returnStateKeep(read)) kept = pic;
            }
            // (kept either way: one not kept is an empty url — a restart neither draws it again nor reads it)
            returnPics[k] = { url: kept, at: i, bed: gone.bed };
            await ckpt({ ckReturnState: JSON.stringify(returnPics) });
            returnSeed = kept;
          }
          const said = returnStateSaid({ at: gone.at, last, master: there, from, tries, noLook: from === "place" && !byLook });
          lookNote(i, "state", said);
          console.log(`[testmovie] shot ${i + 1}: back in "${k.slice(0, 40)}" — ${returnFigure}: ${said}${kept ? ` — ${kept}` : fire ? " (LOOK at this shot: it starts from the place's first picture)" : ""}`);
        }
      }
      // (…and it is the frame of the two a cut-in here is drawn from)
      if (returnSeed) twoFrame = returnSeed;
    }
    // (…where a line is never cut into as a single or over a shoulder — there is nobody to cut away from: its shot is the
    //  place's own one-person picture, carried on. Said to the cut's own rules as a planned "two", the plan that cuts nothing.)
    // (…and the first shot after a solo stretch is the two of them — the arrival is SEEN — whatever its writer planned)
    // (…and a shot the writer marked "solo" whose stretch is filmed with the two — its picture did not come — is never cut
    //  over the absent one's shoulder: a planned "over" is a single — acted-grammar.ts → soloMarkedPlan; the over-the-
    //  shoulder rule below is not dealt to it either. The fourth film's "Jamal, get in here" was over JAMAL's shoulder.)
    const soloMarked = beatsOn && !soloName && !!scene.solo;
    const shotPlanOf: typeof shotPlanOfIn = (s) => (soloName || afterRun ? "two" : soloMarkedPlan(shotPlanOfIn(s), soloMarked));
    // (THE FEELING OF THE LINE rides with the face its clip is told — acted-staging.ts → faceNote says who must not smile;
    //  acted-grammar.ts → heldClip says what the speaker's face DOES: the shot's own feeling, underplayed. A spoken shot of a
    //  photographed film with the grammar; a wordless shot's faces are told as they were.)
    // (…and THE PICTURE of a photographed single carries it too: the film's single for an annoyed line was drawn as a big
    //  grin, and the clip then played the grin — acted-grammar.ts → heldFace)
    // (ROUND 13 — ACTED_HORROR_FACE: in a horror film a joking line's still is capped at a closed-mouth half-smile, never "a small,
    //  real smile" — the tenth film's shot 4 single already smiled on its first frame, and the clip widened it)
    // (the repair — both reviews: only a LIGHT line — never a warm, tender or relieved one — and only where horrorFace itself would
    //  say it: not the scene's own smile, not a loud line; its still without "amused" beside the cap — horrorLight, horrorStill)
    // (THE OVERFIT AUDIT, 2026-12-06 — §2.2, the owner: "There can be grins in horror movies homie". horrorLight is false unless
    //  ACTED_HORROR_LIGHT=on, so by default a joking horror line keeps its tone (no horrorTone below), its own still (no
    //  horrorStill) and the ordinary small-smile face — "dry and tired" was the nurse film's night-shift voice.)
    const horrorLightHere = horror && horrorFaceOn() && !!speaker && horrorLight(shotFeeling, scene.tone) && !smilesIn(scene.visual, speaker) && !saidLoud(scene.tone, line);
    const stillFeeling = horrorLightHere ? horrorStill(shotFeeling) : shotFeeling;
    const filmSoloPicture: typeof filmSoloPictureOf = (o) => `${filmSoloPictureOf(o)}${grammar.beats ? ` ${heldFace(o.name, stillFeeling)}` : ""}${wearNote(o.name)}`;
    // A CUT-IN WEARS WHAT THE WIDE WEARS (item 13): a single, an over-the-shoulder and a silent close-up are drawn from the
    // place's picture AND the actor's own photo — and the photo's clothes won (his navy top). Each is told, as a fixed
    // sentence, what its person wears (the film's wardrobe line, "@worn:"; with outfits kept, what the frame shows)…
    // (…with their hair and face details as their photo has them — item 17 — and THE SAME ROOM behind them — item 16: the
    //  nurses' station was another counter with other doors in its singles and over-the-shoulders)
    const wearNote = (n: string): string => (holdOn && n ? ` ${[wearsExactly(n, wornBy[nameKey(n)]), faceHeld(n, hairBy[nameKey(n)]), SAME_ROOM].filter(Boolean).join(" ")}` : "");
    const filmOverShoulderPicture: typeof filmOverShoulderPictureOf = (o) => filmOverShoulderPictureOf(holdOn ? { ...o, kept: [o.kept, wearsExactly(o.speaker, wornBy[nameKey(o.speaker)]), shoulderWears(o.other, wornBy[nameKey(o.other)]), faceHeld(o.speaker, hairBy[nameKey(o.speaker)]), SAME_ROOM].filter(Boolean).join(" ") } : o);
    const reactPicture: typeof reactPictureOf = (o) => `${reactPictureOf(o)}${wearNote(o.name)}`;
    // …and a single or an over-the-shoulder is LOOKED at after the draw, beside the place's picture: is the top the same
    // colour and kind? No → drawn once more (`again`); the second is kept either way, and the log says which.
    // THE CUT-IN, READ BY ITSELF (the sixth film — readsOn). Both of JAMAL's cut-ins were dropped here ("STILL another
    // top"), so he never had a single: the top question was two images on the everyday model. Drawn again the way the
    // engine draws them (from his head crop, and from his calm face), both wore the place's charcoal scrubs, and the reads
    // passed them. So a cut-in is first READ alone: its face's facts beside the portrait's (a beard, a moustache, glasses —
    // never the hair, which a cut-in takes from the place's picture), and HOW MUCH of the top it shows. A top that barely
    // shows (a collar, a sliver at the edge) is not judged at all; one that shows is asked the same question as before, of
    // the model the reads are asked of. Not right → drawn once more; still not → not kept, as before.
    const cutInJudge = async (p: string, who: string, what: string, place: string, ask: string): Promise<{ ok: boolean; why: string }> => {
      const [seen] = await seenReads(abs(p), identityAsk({ top: true, ...(/shoulder/.test(what) ? { who: OVER_WHO } : {}) }), [""]);
      const diffs = identityDiffs(await portraitRead(who), seen, { hair: false });
      if (diffs.length) return { ok: false, why: `${who}'s ${diffs.join(", ")} NOT as in ${who}'s photo (${identityLine(seen)})` };
      if (seen?.top === "none" || seen?.top === "collar") return { ok: true, why: `shows ${seen.top === "none" ? "no top" : "only a collar of the top"} — the top is not judged; ${who}'s face as in the photo` };
      const same = lookSaysYes(await lookTwo(abs(p), place, ask, IDENTITY_READ_MODEL));
      return { ok: same, why: same ? `wears what ${who} wears in the place's picture` : `is NOT in the top ${who} wears in the place's picture` };
    };
    const cutInHeld = async (pic: string, who: string, what: string, again: () => Promise<string | null>, place: string, ask: string): Promise<string> => {
      const first = await cutInJudge(pic, who, what, place, ask);
      console.log(`[testmovie] shot ${i + 1}: the ${what}, read by itself — ${first.why}${first.ok ? "" : " — drawn again"}`);
      if (first.ok) return pic;
      const next = await again();
      if (!next) { console.error(`[testmovie] shot ${i + 1}: the ${what}'s second picture did not come — the first is KEPT: LOOK at ${who} in this shot`); return pic; }
      const second = await cutInJudge(next, who, what, place, ask);
      console.log(`[testmovie] shot ${i + 1}: the ${what}, drawn again and read — ${second.why}${second.ok ? "" : " — NOT KEPT: the shot is made without this cut-in"}`);
      return second.ok ? next : "";
    };
    const topHeld = async (pic: string, who: string, what: string, again: () => Promise<string | null>): Promise<string> => {
      const place = abs(master?.url);
      if (!holdOn || !place) return pic;
      // (ROUND 14 · THE REPAIR — WHO, IN THE ROOM'S PICTURE (ACTED_SOLO_WEAR). In the stretch nobody has a side — its clips are told of
      //  ONE person — so the look that decides the stretch's paid redraw was asked "…Image 2 is a wider frame of the same scene,
      //  and the same person is in it" of the room's picture of the TWO, with no word of which one: a reader that took the
      //  other one's top answers NO (a redraw bought for nothing) or YES (the lost cardigan missed). For that look alone —
      //  `soloTopLook`, set by its own block below — the side is the one the person has in the ROOM's picture, which is what
      //  image 2 is. This `sideFor` is the look's own and stands in front of the shot's, so the line below is as it was; for
      //  every cut-in's look, and with the switch off, it IS the shot's.)
      const sideFor: typeof sideForShot = soloTopLook ? sideForMaster(master) : sideForShot;
      const ask = sameTopAsk({ name: who, side: sideFor(who) });
      if (readsOn) return cutInHeld(pic, who, what, again, place, ask);
      if (lookSaysYes(await lookTwo(abs(pic), place, ask))) { console.log(`[testmovie] shot ${i + 1}: the ${what} wears what ${who} wears in the place's picture`); return pic; }
      console.log(`[testmovie] shot ${i + 1}: the ${what} is NOT in the top ${who} wears in the place's picture — drawn again`);
      const next = await again();
      if (!next) { console.error(`[testmovie] shot ${i + 1}: the ${what}'s second picture did not come — the first is KEPT: LOOK at ${who}'s clothes in this shot`); return pic; }
      const ok = lookSaysYes(await lookTwo(abs(next), place, ask));
      // (a cut-in in another top is the film changing somebody's clothes mid-scene — the owner: "he changes clothes once":
      //  it is NOT kept; the shot is then made as it would have been with no cut-in)
      console.log(`[testmovie] shot ${i + 1}: the ${what}, drawn again — ${ok ? `now in what ${who} wears in the place's picture` : `STILL another top — NOT KEPT: the shot is made without this cut-in`}`);
      return ok ? next : "";
    };
    // ROUND 14 · S4 — THE STRETCH ALONE WEARS WHAT THE ROOM'S PICTURE WEARS (ACTED_SOLO_WEAR — acted-grammar.ts → soloWears,
    // soloWearSaid). The eleventh film ("The Woman Who Wouldn't Blink", 2026-12-05): VALENTINA lost her cardigan in shots 6 and 8
    // — the stretch's picture was told her clothes only as "the same clothes", and its three looks (one person, it is them, the
    // same room) never asked about them. Its ask now carries the film's wardrobe line (drawSoloRun, above), and the picture this
    // shot just drew is looked at as a cut-in is — the top look, topHeld, beside the room's own picture: another top → drawn
    // ONCE more (one try, through the stretch's own looks), and the second kept only when the look passes it; in every other
    // case the FIRST stays — the stretch is never lost over its clothes ("NOT KEPT", in topHeld's own line, is the second
    // picture here). Only at the shot that drew it; here, because topHeld is this shot's own (the stretch's picture is drawn
    // above, before any cut-in's helpers are). Off, or outfits not held: no look — the picture as drawn.
    if (soloDrawnFrom && soloRunPic && runPlan && runSolo && soloWearOn() && holdOn && master?.url) {
      const firstPic = soloRunPic;
      /** (the picture drawn once more — undefined: the look asked for none; null: it did not come, or was not this one, alone) */
      let again = undefined as string | null | undefined;
      // (ROUND 14 · THE REPAIR — this look says WHICH of the two in the room's picture the one alone is: topHeld `soloTopLook`, above)
      soloTopLook = true;
      const worn = await topHeld(firstPic, runPlan.who, "SOLO stretch's picture", async () => { again = (await drawSoloRun(runPlan, master, soloDrawnFrom, 1)) || null; return again; });
      soloTopLook = false;
      const secondKept = !!again && worn === again;
      if (secondKept && again) {
        soloRunPic = again;
        // (the stretch opens on its picture: the frame its first shot — this one — and any cut-in inside it start from)
        if (twoFrame === firstPic) twoFrame = soloRunPic;
        await ckpt({ ckSoloRun: JSON.stringify({ url: soloRunPic, who: runPlan.who, from: runPlan.from }) });
      }
      const wearSaid = soloWearSaid(again, secondKept);
      lookNote(i, "wear", wearSaid);
      console.log(`[testmovie] shot ${i + 1}: the SOLO stretch's picture, looked at for what ${runPlan.who} wears beside the room's own picture — ${wearSaid}${again === undefined ? "" : secondKept ? " — the SECOND picture is the stretch's" : ` — the stretch keeps its first picture: LOOK at ${runPlan.who}'s clothes in shots ${runPlan.from + 1}–${runPlan.to + 1}`}`);
      // (ROUND 14 · THE REPAIR — a second picture that CAME, alone and as them, in ANOTHER ROOM was not taken (drawSoloRun, above):
      //  the shot's record says that, in place of "did not come" — the lines above are left as they are)
      if (soloRedrawRoomLost) {
        soloRedrawRoomLost = false;
        lookNote(i, "wear", soloWearSaid(null, false, true));
        console.log(`[testmovie] shot ${i + 1}: the SOLO stretch's picture — more exactly than the line above: the second picture came, but its room is not the room of the place's picture, so it was not taken and its clothes were not looked at`);
      }
    }
    // A CUT-IN IS THAT ACTOR (item B, 2026-12-01 — acted-grammar.ts → cutInVerdict). The fourth film's last single of
    // VALENTINA was another woman — lighter wavy hair, an older face: a single and an over-the-shoulder were looked at for
    // "one face" and for the top's colour, never against the actor's photo (the silent close-up alone was). Each is now
    // looked at against the photo (characterIsIn — the look the place's own picture is given), drawn once more when it is
    // not them — that one looked at for its top again — and a cut-in that is STILL not them is NOT kept: the shot is made
    // without it, as when its picture does not come. ACTED_HOLD=off: not looked at.
    const topSame = async (pic: string, who: string, what = ""): Promise<boolean> => !holdOn || !abs(master?.url) || (readsOn ? (await cutInJudge(pic, who, what, abs(master?.url)!, sameTopAsk({ name: who, side: sideFor(who) }))).ok : lookSaysYes(await lookTwo(abs(pic), abs(master?.url), sameTopAsk({ name: who, side: sideFor(who) }))));
    const faceLooked = async (pic: string, who: string, what: string, again: () => Promise<string | null>): Promise<string> => {
      const photo = faceFor(who);
      if (!holdOn || !photo) return pic;
      const first = await characterIsIn(abs(pic), photo);
      console.log(`[testmovie] shot ${i + 1}: ${cutInLine(what, who, first)}`);
      // (…and the face turned to us, read beside the calm head — round 6, fix 1: LOG ONLY, it decides nothing)
      await faceSameLogged(pic, who, `shot ${i + 1}'s ${what}`);
      if (first) return pic;
      const next = await again();
      if (next) await faceSameLogged(next, who, `shot ${i + 1}'s ${what}, drawn again`);
      const second = next ? (await characterIsIn(abs(next), photo)) && (await topSame(next, who, what)) : null;
      console.log(`[testmovie] shot ${i + 1}: ${cutInLine(what, who, false, second)}`);
      return cutInVerdict(false, second).keep === "second" && next ? next : "";
    };
    // ROUND 15 · S2 — THE REPAIR (the review of S2; acted-picture.ts → takeFramesAlone; ACTED_TAKE_FRAMES): what this shot's one alone
    // is told by faceNote below — acted inward, or a call kept in the frame — kept to be told AGAIN to a solo stretch shot taken once
    // more for a grin: the single's retake builds the face anew, and the twelfth film's ("The Pillow's Secret", 2026-12-05) shot 10
    // would have lost "alone, thinking aloud … the head turned toward something in the room" for "the eyes fixed;" on nothing.
    // Set only with the switch on; read only by a stretch shot taken again (stretchTaken).
    let stretchAlone = "";
    const faceNote: typeof faceNoteOf = (o) => {
      // (a wordless shot in a ONE-PERSON place names only the one who is there: a clip told of somebody absent may draw them)
      const said = faceNoteOf(soloName && !("tone" in o) ? { ...o, speaker: soloName, other: "" } : o)
        // (ONE face in a one-person place: "Both faces fit this moment" — a film that is not horror — names a second one)
        .replace(/^Both faces fit this moment/, (m) => (soloName ? "The face fits this moment" : m));
      // (…"no grin" is not said twice: a horror film's face note already says this one does not smile — item E)
      // (…and beside heldClip the face note keeps only what it adds — who does not smile, that the faces fit: never the tone
      //  a third time, never "both faces show fear", an order the fifth film's MEI played as an open-mouthed grimace —
      //  acted-grammar.ts → faceBeside; items E and J, 2026-12-01)
      // (…and A FRIGHTENED FACE NEVER GRINS — acted-picture.ts → noGrinFor, the seventh film's shot 12: told "Nobody smiles",
      //  JAMAL still played "tell me I'm not losing my mind" with a nervous grin. ACTED_NO_GRIN=off: not said.)
      // ROUND 12 — ALONE, SHE ACTS INWARD (acted-grammar.ts → soloInward; the ninth film's shots 6 and 8: alone in room nine she
      // gasped open-mouthed and grinned "What is this?" to the lens, told "No smirk and no nervous laugh" and "never a gaping mouth,
      // a gasp or a scream face" — Kling O3 has no negative prompt, and a bad face named is a word beside the line). A line said by
      // the ONE person in the shot (a solo stretch, a one-person place), in a horror film or wherever the face may not smile — never
      // called to somebody, nor one the scene's own words have them smile through: ONE positive sentence, no bad face named; its
      // face held with no smile (heldClip `inward`). ACTED_SOLO_INWARD=off: as before.
      // (the repair: a HORROR film's only, never a loud line — its tone, or a "!" — and said aloud, quiet but clear)
      const inward = grammar.beats && "tone" in o && !!o.speaker && !creatureNamed(String(o.speaker)) && !!soloName && fnm(String(o.speaker)) === fnm(soloName)
        ? soloInward({ name: o.speaker, words: absentOut(scene.visual), line, callers: [absentHere, threat?.name || "", ...peopleNames], horror: !!o.horror, smile: shotFeeling.smile, smiles: smilesIn(scene.visual, String(o.speaker)), tone: o.tone })
        : "";
      if (inward) {
        console.log(`[testmovie] shot ${i + 1}: alone — acted inward (said aloud to nobody, quiet but clear; no smile${shotFeeling.smile ? " — the feeling's smile is not allowed alone in a horror film" : ""}): ${inward.slice(0, 160)}`);
        // (ROUND 15 · S2 — the repair: kept for a solo stretch shot taken again — stretchAlone, above)
        if (takeFramesOn()) stretchAlone = takeFramesAlone({ inward });
        return `${said ? `${faceBeside(said)} ` : ""}${heldClip(o.speaker, { ...shotFeeling, smile: false }, { noSmileSaid: true, inward: true })} ${inward}`;
      }
      // ROUND 13 — ALONE, A CALL (acted-grammar.ts → soloCall; the tenth film's shot 9, "I need you in here right now…": skipped by
      // the inward words as a call, it was told "never a gaping mouth, a gasp or a scream face" and nothing of where the call goes —
      // she shouted, pleading past the lens, and backed out of an empty frame). Said toward the way out, the mouth no wider than the
      // words, the one alone kept in the frame — in place of heldClip and NO_GRIN, and BEFORE horrorFace (the plan's correction A:
      // "the lips close between the sentences" is no call). ACTED_SOLO_CALL=off: as before.
      // (the repair — both reviews: never a loud call, never a line said to the thing itself or one that only holds "in here" or
      //  "help" — a call FOR the one who is away: `tone`, `absent`)
      const call = grammar.beats && "tone" in o && !!o.speaker && !creatureNamed(String(o.speaker)) && !!soloName && fnm(String(o.speaker)) === fnm(soloName)
        ? soloCall({ name: o.speaker, words: absentOut(scene.visual), line, callers: [absentHere, threat?.name || "", ...peopleNames], horror: !!o.horror, smiles: smilesIn(scene.visual, String(o.speaker)), feel: shotFeeling, where: whereAt[i], tone: o.tone, absent: absentHere })
        : null;
      if (call) {
        console.log(`[testmovie] shot ${i + 1}: alone — a call, ${call.toward} (the head to it, the mouth no wider than the words, kept in the frame to the end)`);
        // (ROUND 15 · S2 — the repair: the call's way out and its frame, kept for a solo stretch shot taken again — stretchAlone, above)
        if (takeFramesOn()) stretchAlone = takeFramesAlone({ call });
        return `${said ? `${faceBeside(said)} ` : ""}${call.face}`;
      }
      // ROUND 13 — A HORROR LINE, ONE POSITIVE FACE (acted-grammar.ts → horrorFace; the tenth film's JAMAL beamed through "I swear she
      // hasn't blinked once…" and "Hold the fort…" — told "Deliver it light, joking…" and "a small smile at most", both no-grin
      // sentences off — and pulled a comic "uh-oh" on the note, told "the eyes a little wider … the corners of the mouth stay down").
      // Every spoken line of a horror film's people, but a loud one or one the scene's own words have them smile through: ONE
      // positive sentence, no bad face named — a light line dry and tired, at most a faint half-smile gone by the last word; any
      // other held, the mouth level. Its eyes: in a sighting, on the one they see — never on the other speaker (the plan's
      // correction B); else where the words have them look (faceEyes). ACTED_HORROR_FACE=off: as before.
      // (the repair — both reviews: a look is the speaker's own, and a single never names the one off-frame — faceEyes `speaker`,
      //  `single`; a line said ALONE that calls out is never given horrorFace — the call is soloCall's, or the old words with its
      //  switch off — nor is any line alone with ACTED_SOLO_INWARD off (its words before, as its switch promises); a light line in a
      //  sighting, or where the scene's face note says nobody smiles, is held — never a half-smile — and keeps that note)
      const horrorEyes = (): string => (sighted
        ? sightGazeAt({ who: sighted.who, entry: sighted.entry, words: sighted.words, bed: !!sightAsk({ words: sighted.words, who: sighted.who, entry: sighted.entry, spoken: true }).pose?.bed })
        : faceEyes(absentOut(scene.visual), String(o.other || ""), String(o.speaker || ""), single));
      const aloneHere = !!soloName && fnm(String(o.speaker || "")) === fnm(soloName);
      const callAlone = aloneHere && (!soloInwardOn() || callsOut(line, [absentHere, threat?.name || "", ...peopleNames]));
      const heldNow = !!sighted || /\bsmiles? at any moment\b/.test(said);
      const held = grammar.beats && "tone" in o && !!o.horror && !!o.speaker && !creatureNamed(String(o.speaker)) && !smilesIn(scene.visual, String(o.speaker)) && horrorFaceOn() && !callAlone
        ? horrorFace({ name: o.speaker, feel: shotFeeling, eyes: horrorEyes(), tone: o.tone, line, held: heldNow })
        : "";
      if (held) {
        const light = shotFeeling.smile && !heldNow;
        console.log(`[testmovie] shot ${i + 1}: a horror line — one positive face (${light ? "light: a faint tired half-smile at most, gone by the last word" : "held, the mouth level"}): ${held.slice(0, 200)}`);
        return `${!light && said ? `${faceBeside(said)} ` : ""}${held}`;
      }
      // (THE OVERFIT AUDIT, 2026-12-06 — §3.6, the owner: "There can be grins in horror movies homie": NO_GRIN is a horror film's
      //  frightened line only (acted-picture.ts → noGrinFor), and never where the scene's own words have the speaker smile)
      const noGrin = noGrinFor({ on: noGrinOn(), speaker: String(o.speaker || ""), creature: creatureNamed(String(o.speaker || "")), smile: shotFeeling.smile || smilesIn(scene.visual, String(o.speaker || "")), horror: !!o.horror, afraid: feelsFear(shotFeeling) });
      return grammar.beats && "tone" in o && !!o.speaker && !creatureNamed(String(o.speaker)) ? `${said ? `${faceBeside(said)} ` : ""}${heldClip(o.speaker, shotFeeling, { noSmileSaid: /\bsmiles? at any moment\b/.test(said) })}${noGrin ? ` ${noGrin}` : ""}` : said;
    };
    let seedAbs = abs(approvedFrames[i]);
    // IT OPENS WHERE IT ENDED (above — S10b): the first shot grows out of the last episode's last frame, when the two stand
    // on the same sides of it as in the master just drawn from it; else it is seeded from that master, as any first shot.
    const opened = !seedAbs && i === 0 && !!openFrame && !!master?.url && openLeft !== null && openLeft === master.aOnLeft;
    if (opened) { seedAbs = abs(openFrame); console.log(`[testmovie] shot 1: grown out of the last episode's last frame`); }
    else if (i === 0 && openFrame && master?.url) console.log(`[testmovie] shot 1: the last frame has the two on ${openLeft === null ? "unread" : "other"} sides — seeded from the place's master`);
    // THE REVEAL (acted-staging.ts → revealPicture). A horror film's last shot is in the SAME place as the shot
    // before it, and the thing the story has been circling is drawn INTO that place's own picture: its master,
    // edited — the same room, camera, light and two people — with the thing added by the creature recipe the
    // horror stories use (photographed, a practical effect, mostly in shadow, as slightly wrong as the scene
    // says). It used to be given a place of its own and drawn whole: a different bedroom, reached through a
    // dissolve, with a mannequin's arm in its wall (the owner: "more odd than actual realism"). A picture that
    // will not come leaves the shot to be seeded as any other; a frame the maker approved is never drawn over.
    // THE REVEAL, UNDER THE GRAMMAR (2026-12-01 — acted-staging.ts → revealPicture `far`; acted-grammar.ts → noFigure; the first film's last shot stood an
    // invented pale man right behind the two in a lit corridor, one of them smiling). (a) A script that says its idea has
    // NOBODY to fear ("figure": "none") and no monster picked: NO reveal picture is asked for at all — the last shot is
    // the two stopped dead by what they have found (the reveal's own "could not be drawn" path: `implied`, below).
    // (b) Any other horror reveal: its standing figure is drawn FAR from the two, in the dark part of the place, small —
    // never in the light beside or right behind them — and neither of the two smiles. A face in a wall, at a door, at a
    // window or in a tent's cloth stays where the story put it. ACTED_GRAMMAR=off, and every other genre: as before.
    const unseenEnding = noThing && !threat;
    // (ONE build of "far" — acted-staging.ts → revealPicture's own `far`: it leaves out "the light has dimmed … around them"
    //  and "both have frozen, faces drained", says the thing's picture is "far off", and still fits what both editors read.
    //  The grammar's farReveal swapped one clause of the finished prompt and left those sentences beside it, 150–280
    //  characters past that limit — gone. Review, 2026-12-01.)
    // (ROUND 12's repair — set by the reveal below when a sighting in its place drew the thing lying or sitting: thingFarPose)
    let revealAwayPosed: "lying" | "seated" | null = null;
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests": every
    //  horror ending was drawn far, small and pale — "it is right behind her" and a monster the maker PICKED too. Words that put it
    //  close (revealSaidNear) and a picked monster keep their own place; any other figure is far, as before.)
    const revealNear = revealSaidNear(eventAt(i)) || threat?.from === "cast";
    const revealPicture: typeof revealPictureOf = (o) => (unseenEnding ? "" : revealPictureOf({ ...(grammar.restraint && !o.plain && !revealNear ? { ...o, far: true } : o), ...(revealAwayPosed && o.away ? { awayPosed: revealAwayPosed } : {}) }));
    if (lastReveal && unseenEnding) console.log(`[testmovie] shot ${i + 1}: the ending is UNSEEN — the script's idea has nobody to fear, so no figure is drawn: the two react to what they have found (the "reveal's picture did not come" line below is this, on purpose)`);
    // (…the log says which: a reveal kept close by its words or the maker's pick is never "asked for FAR" — the review of §4.5)
    else if (lastReveal && grammar.restraint && !plain) console.log(`[testmovie] shot ${i + 1}: the reveal — ${threat ? `${threat.name} (${threat.from === "cast" ? "the maker's pick" : "the story's own"})` : "what the last scene's words show"}, ${revealNear ? "kept close, where its words or the maker's pick put it" : "asked for FAR from the two, in the dark, small in the frame"}; neither of the two smiles (a face in a wall, a door, a window or cloth stays where the story put it)`);
    let revealed = false;
    let revealedCreature = false;
    /** (the reveal was drawn from BEHIND THE TWO — its clip is told so: acted-picture.ts → towardClipNotes) */
    let revealedToward = false;
    // (out of doors — a lake shore, a campsite, a tent — nothing is built into the place: no hole in a wall, no door,
    //  no window; and the one the film already showed is drawn as itself — acted-staging.ts → openAirPlace, SEEN_FIGURE)
    const outdoors = openAirPlace(whereAt[i]);
    let revealSeen = false;
    // THE PLACE AS IT NOW IS (S12, above): what was done to it before this shot, in words — and whether what is outside
    // must stay OUTSIDE, at the cloth: a tent, a moment that presses on cloth, a door of cloth shut.
    const placeBefore = stateAt(i);
    // (ROUND 15 · S4 — ACTED_RETURN_STATE: …and, in a visit whose first shot drew the place as the story left it with the figure's
    //  bed empty, "The bed is EMPTY…" — so the deed's end picture, a re-anchor, a sighting and the reveal here keep it so, as the
    //  twelfth film's shot 12 and its reveal did not. Off: goneNow is "" — the words exactly as before.)
    const placeNow = [stateNow(placeBefore), goneNow(i)].filter(Boolean).join(" ");
    // (a genre's FIGURE is a person seen plainly: never a shadow on cloth, never a face pressed in it — `plain`)
    const cloth = !plain && placeOn && (clothPlace(whereAt[i], eventAt(i)) || shutCloth(placeBefore));
    const tent = /\btents?\b/i.test(`${whereAt[i]} ${eventAt(i)}`);
    // (a SIGHTING while the tent is shut is its shadow on the cloth: nothing is seen through a shut door)
    const sightShadow = !plain && placeOn && shutCloth(placeBefore);
    if (!seedAbs && lastReveal && master?.url && stagingOf(master)) {
      // THE FILM'S THING, FROM ITS PICTURE (above: castThreat / storyThreat / firstShown). A creature the maker chose is
      // drawn FROM ITS OWN PICTURE — that creature, not one made up from the words; and since 2026-11-25 so is a threat
      // the story invented: its portrait, else the picture that first showed it — "that exact figure — the same face,
      // hair and clothes — now close behind them" (acted-staging.ts → thingRefNote). Told it in words alone, the eighth
      // lake film's reveal drew a grey zombie man in the tent opening. It no longer depends on the last scene's words
      // naming it. (The stronger editors take the picture as a second image; the permissive one, never told of it,
      // has the words.)
      const ref = thingRef();
      // (AT THE CLOTH no picture of it rides along: only its SHADOW is seen there, and handed her portrait the editor
      //  painted her face on the canvas — the owner, of the live Episode 2: "looks like wizard of oz trash / not
      //  realistic", 2026-11-25. Its shape is told in words instead — its look, below — acted-staging.ts → CLOTH_SHADOW_OF.)
      const thingFace = cloth ? undefined : ref?.url;
      const creatureRef = ref?.kind === "creature";
      // (…and the words of the shot that showed it still go with it — "Who Calls From the Shallows" showed a woman
      //  waist-deep in the lake, and its last shot drew a bald ghoul's face in a window in the tent: seenBefore; at the
      //  cloth, failing those, the film's thing's own look gives its shadow its shape — long wet hair, the nightgown)
      const seen = creatureRef ? "" : (othersIn(eventAt(i))[0] || seenBefore(eventAt(i), treatment.scenes.slice(0, i).map((s) => s.visual || "")) || (ref?.kind === "scene" ? firstShown?.words || "" : "") || (cloth ? threat?.look || "" : ""));
      revealSeen = !!seen || (!!ref && !creatureRef);
      const revealSides = [spkA, spkB].filter((n): n is string => !!n).map((n) => ({ name: n, side: sideFor(n) }));
      // (the place's own picture was drawn with it far off — its first scene showed it: one of it, come close, never two)
      // (…and since S12 the reveal is drawn into the place AS IT NOW IS — shownAt: the tent zipped shut, the bag against
      //  its door. It was the PRISTINE master on all three editors, and both lake films' reveals stood the woman in the
      //  open doorway of a tent their stories had zipped shut. Whether THAT picture has the thing far off: thingFarAt.)
      // (…and since the sixth film (item 4 — placeLeft, above) into the place AS THE FILM LEFT IT: the last still of the two
      //  there in this visit. It was the station's FIRST picture — the two seated with their coffee cups, VALENTINA smiling —
      //  one shot after they stood, frightened, the cups gone. Its ask is told it is the very next instant: nobody has
      //  moved, nothing is put back, and in a horror film nobody smiles (acted-grammar.ts → revealFromNow). Whether the
      //  thing is already far off in it is what the place's picture says, as before: the still grew out of that picture.)
      const revealNow = placeLeft(i);
      const revealBase = abs(revealNow || shownAt(i) || master.url);
      const placeFirst = locFirst.get(locKeyAt(i)) ?? i;
      // (ROUND 15 · S4 — ACTED_RETURN_STATE: never "already far off" in a visit drawn as the story left it — the figure was taken out of
      //  that picture; the twelfth film's reveal would be told the patient stands there already. Off: returnPicAt is "" — as before.)
      const away = shownAt(i) ? thingFarAt(i) : placeFirst !== i && thingInMaster(placeFirst, false) && !returnPicAt(i);
      // (ROUND 12's repair: a sighting here drew it LYING or SITTING — it is never said "already standing": revealPicture
      //  `awayPosed`, handed to both asks by the revealPicture wrapper above)
      const awayPosed = away && shownAt(i) ? thingFarPose(i) : null;
      revealAwayPosed = awayPosed;
      if (awayPosed) console.log(`[testmovie] shot ${i + 1}: the reveal — the one far off in this place's picture was drawn ${awayPosed === "lying" ? "LYING" : "SITTING"} by its sighting: told so, never "already standing"`);
      // (at a tent, or when its door of cloth was shut, it is OUTSIDE — its face pressed into the cloth: acted-staging.ts →
      //  revealPart "fabric"; and the place as it now is, said, so that it stays so)
      // (…and a genre's FIGURE in plain words — a person come in, plainly seen: acted-staging.ts → figureRevealPicture)
      const fromNow = (p: string): { prompt: string; said: "full" | "short" | "" } => (revealNow ? revealFromNow(p, { afraid: !plain, max: REVEAL_PICTURE_MAX }) : { prompt: p, said: "" });
      const nowOne = fromNow(revealPicture({ moment: eventAt(i), mood: tmpl.faceMood, sides: revealSides, creature: creatureRef, seen, outdoors, away, cloth, tent, state: placeNow, plain }));
      const askOne = nowOne.prompt;
      const ask = ref ? fromNow(revealPicture({ moment: eventAt(i), mood: tmpl.faceMood, sides: revealSides, creature: creatureRef, seen, outdoors, ref: ref.kind, name: threat?.name, away, cloth, tent, state: placeNow, plain })).prompt : askOne;
      if (revealNow && askOne) console.log(`[testmovie] shot ${i + 1}: the reveal starts from the place AS THE FILM LEFT IT — the last still of the two there (${revealNow}), not its first picture; ${nowOne.said === "full" ? `told it is the very next instant, nobody moved${!plain ? ", nobody smiles, fear held in" : ""}` : nowOne.said ? "told it is the very next instant, in short (the ask was long)" : "told nothing more (the ask was already as long as the editors read)"}`);
      // THE REVEAL, SEEN FROM BEHIND THE TWO (acted-picture.ts → revealTowardPicture — the seventh film: drawn into the place's
      // picture with its camera kept, the patient stood lit beside the man, close to the lens, and nobody faced her). A new
      // camera on the very next instant: low behind the two, their backs large in the foreground, frozen, facing it; the
      // figure SMALL and FAR where the words put it, unlit. Image 1 is the place as the film left it; then the thing's own
      // picture; then the film's first picture of these two that was right for both (who they are from behind). A horror
      // film's standing figure only — never at the cloth, a face in a wall, a door or a window, nor a genre's figure.
      // ACTED_REVEAL_TOWARD=off: drawn into the place's picture, its camera kept, as before.
      // (its wall test as the reveal's own picture and clip make it — revealPicture, revealClip: with no picture of the thing
      //  and nothing seen of it before, "a face in the wall" is a FACE there, never a small figure far off. Repair, 2026-12-02)
      // (…and never for a reveal kept close — revealNear, the overfit audit §4.5: "FAR BEYOND THEM … SMALL" is this picture's whole ask)
      const towardOn = !!askOne && revealTowardOn() && grammar.restraint && !plain && !revealNear && !cloth && !tent && !!spkA && !!spkB && revealPart(eventAt(i), { creature: creatureRef || revealSeen, outdoors, cloth: false }) === "figure";
      const twoKeys = [firstName(spkA), firstName(spkB)].sort().join("|");
      // (…nor from one whose faces were too small to recognise — `small`, ACTED_ANCHOR_FACES only: repair of round 9)
      const firstTwo = towardOn ? locOrder.map((k) => masters[k]).find((m) => !!m?.url && !m.strangers && [m.a, m.b].sort().join("|") === twoKeys && !m.small) : undefined;
      const twoUrl = abs(firstTwo?.url);
      const towardRefs = revealTowardRefs({ thing: thingFace, two: twoUrl });
      const towardWith = { nameA: spkA, nameB: spkB, lookA: castLooks[firstName(spkA)], lookB: castLooks[firstName(spkB)], moment: eventAt(i), thingKind: ref?.kind ?? null, thingName: threat?.name, thingLook: threat?.look, outdoors, max: REVEAL_PICTURE_MAX };
      const towardAsk = towardOn ? revealTowardPicture({ ...towardWith, thingRef: towardRefs.thing, twoRef: towardRefs.two }) : "";
      const towardOne = towardOn ? revealTowardPicture({ ...towardWith, thingRef: 0, twoRef: 0 }) : "";
      // ROUND 14 — THE REVEAL FROM BEHIND IS DRAWN FROM A PICTURE THAT SHOWS THEM BOTH (acted-picture.ts → revealBacksOn;
      // ACTED_REVEAL_BACKS). The eleventh film ("The Woman Who Wouldn't Blink", 2026-12-05): image 1 was "the place as the film
      // left it" — the last frame of shot 10's take, JAMAL's back filling it and VALENTINA's face hidden behind him — and the
      // editor drew two men. Each candidate — the place as the film left it, then as it now is (which may be a sighting drawn
      // from behind the two) — is kept only when both of the two are seen in it (whoSeen, memoised: about a cent each); else the
      // place's own picture, where both are plain. Off, or a reveal not seen from behind: `revealBase`, as before — no read.
      /** (what the shot's record will say of the picture the reveal is drawn from — noted only AFTER the draw, below: the review of S1) */
      let baseNote = "";
      const backsOn = towardOn && revealBacksOn();
      let towardBase = revealBase;
      if (backsOn && (revealNow || shownAt(i))) {
        const lost: string[] = [];
        let from = "";
        for (const [what, u] of [["the place as the film left it", revealNow], ["the place as it now is", shownAt(i)]] as Array<[string, string]>) {
          if (!u) continue;
          if (bothSeen(await whoSeen(u))) { towardBase = abs(u); from = what; break; }
          lost.push(what);
        }
        if (!from) towardBase = abs(master.url);
        const baseSaid = `${lost.length ? `${lost.join(" and ")} lost a face - ` : "both seen - "}drawn from ${from || "the place's own picture"}`;
        baseNote = baseSaid;
        console.log(`[testmovie] shot ${i + 1}: the reveal from behind, the picture it is drawn from — ${baseSaid}`);
      }
      // (the review of S1: with no later still of this visit to consider there was no note at all — the record says that too)
      if (backsOn && !(revealNow || shownAt(i))) baseNote = "the place's own picture (no later still this visit)";
      // (ROUND 15 · S4 — ACTED_RETURN_STATE: drawn from behind out of the place's FIRST picture — no still of this visit, or none
      //  read with both — when this visit was drawn as the story left it: from that picture instead, read with both when it was
      //  kept. The twelfth film's reveal would have had the old patient back in her bed beside her own corner. Off: as before.)
      if (towardOn && towardBase === abs(master.url) && returnPicAt(i)) {
        towardBase = abs(returnPicAt(i))!;
        if (backsOn) baseNote += " - in its place, the place as the story left it";
        console.log(`[testmovie] shot ${i + 1}: the reveal from behind is drawn from the place as the story left it (drawn at shot ${(returnKept(i)?.at ?? i) + 1}), never its first picture (ACTED_RETURN_STATE)`);
      }
      const towardInput = [towardBase, ...(thingFace ? [thingFace] : []), ...(twoUrl ? [twoUrl] : [])];
      if (towardOn) console.log(`[testmovie] shot ${i + 1}: the reveal is seen FROM BEHIND THE TWO — their backs in the foreground, facing it; it small and far ${revealSpot(eventAt(i)) || "in the darkest far part of the place"}${twoUrl ? "; the two as the film's first picture of them has them" : ""}`);
      // ON THE STRONGER EDITOR. Drawn from a frame of the owner's second film, nine rounds of it and looked at:
      // the everyday picture model (the one this used, and the one that drew the mannequin's arm) made every
      // thing it added look stuck on — a white bony claw, a cartoon eyeball, a face in a black cut-out over the
      // window — and refused a third of them; nano-banana-pro kept the room and both faces and broke a real hole
      // in real plaster with the face or the fingers in it, photographed. flux-kontext-pro is the more
      // permissive editor when that one refuses (horror is refused now and then). About 15 cents a film.
      for (const [model, input] of (towardAsk ? [
        ["google/nano-banana-pro", { prompt: towardAsk, image_input: towardInput, aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
        ["black-forest-labs/flux-kontext-pro", { prompt: towardOne, input_image: towardBase, aspect_ratio: aspect, output_format: "jpg", output_quality: 92 }],
        ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(towardAsk), image_input: towardInput, aspect_ratio: aspect, size: "2K", max_images: 1 }],
      ] : [
        ["google/nano-banana-pro", { prompt: ask, image_input: [revealBase, ...(thingFace ? [thingFace] : [])], aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
        ["black-forest-labs/flux-kontext-pro", { prompt: askOne, input_image: revealBase, aspect_ratio: aspect, output_format: "jpg", output_quality: 92 }],
        // (…and Seedream 4.5, a third maker's editor, when both refuse: the lake film's reveal did not come, and the
        //  woman it had circled for five shots was never seen — 2026-11-25)
        ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(ask), image_input: [revealBase, ...(thingFace ? [thingFace] : [])], aspect_ratio: aspect, size: "2K", max_images: 1 }],
      ]) as Array<[string, Record<string, unknown>]>) {
        if (!ask || seedAbs) break;
        // (…and LOOKED at before it is used, as every film picture is — 2026-11-25: the thing it adds is "the woman in the
        //  lake" the lake films drew bare. Unclothed, it is dressed by one edit; still bare, it is dropped and the next
        //  editor draws it, else the reveal falls back as it does when its picture will not come: clothedOrDropped)
        try { const drawn = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), "jpg")); seedAbs = drawn ? abs(await clothedOrDropped(drawn, aspect)) : undefined; }
        catch (e) { console.error(`[testmovie] shot ${i + 1}: the reveal on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
      }
      // (ROUND 14, the review of S1 — THE BASE IS NOTED ONLY NOW, THE DRAW OVER: noted before it, the shot's record said "drawn from
      //  …" of a picture that may never have come — and then the last shot is seeded as any other, from another frame altogether)
      if (backsOn && baseNote) {
        lookNote(i, "base", seedAbs ? baseNote : `${baseNote} - the picture did not come`);
        if (!seedAbs) console.error(`[testmovie] shot ${i + 1}: the reveal from behind — its picture did not come (it was to be: ${baseNote})`);
      }
      // ROUND 14 — …AND ITS STILL IS LOOKED AT (acted-picture.ts → revealBacksAsk, parseRevealBacks, revealBacksKeep; ACTED_REVEAL_BACKS).
      // The eleventh film's reveal came back as two short-haired men seen from behind, and its only look was for an unclothed
      // figure. One coarse read, one word back: of a woman-and-man cast — are the two nearest the camera ONE WOMAN and ONE MAN
      // (each one's sex as the page gave it, else read off their look); of any other cast — are there TWO. A clear NO: drawn ONCE
      // more, through the same editors and the same looks as the first (letterbox off, clothed or dropped — the next editor when
      // one will not draw it); the second is kept only when it reads YES, else the FIRST. The picture is never dropped for this
      // read: with none, the last shot is seeded from the frame the take before it ended on. No read, or an unclear answer: kept.
      // (the review of S1 — A CREATURE AS ONE OF THE TWO, or in the cast at all: the read asks for ONE WOMAN and ONE MAN, or for TWO
      //  people — of a creature seen from behind either answer is a guess, and a NO would buy a redraw of a picture that was
      //  right. Not read: the picture as it came; the base above is guarded all the same. The pinned line below is as it was.)
      if (backsOn && seedAbs && towardAsk && (castHasCreature || creatureNamed(spkA) || creatureNamed(spkB))) {
        lookNote(i, "backs", "not read - a creature in the two");
        console.log(`[testmovie] shot ${i + 1}: the reveal from behind — NOT read for who the two in front are: a creature is one of the two, or in the cast (the picture as it came)`);
      } else
      if (backsOn && seedAbs && towardAsk) {
        const sexOf = (n: string): { sex: CastSex; by: string } => {
          const g = (opts.castGenders || []).find((x) => nameTok(x.name) === nameTok(n))?.gender;
          return g === "f" || g === "m" ? { sex: g, by: "the cast" } : { sex: genderOfDescription(castLooks[firstName(n)] || ""), by: "their look" };
        };
        const sexSaid = (n: string, s: { sex: CastSex; by: string }): string => `${n} ${s.sex === "f" ? `a woman (by ${s.by})` : s.sex === "m" ? `a man (by ${s.by})` : "not known"}`;
        const sexA = sexOf(spkA), sexB = sexOf(spkB);
        const backsAsk = revealBacksAsk(sexA.sex, sexB.sex);
        const backsAsked = `${womanAndMan(sexA.sex, sexB.sex) ? "are the two nearest the camera ONE WOMAN and ONE MAN" : "are there TWO nearest the camera (the count only)"} — ${sexSaid(spkA, sexA)}, ${sexSaid(spkB, sexB)}`;
        const backsFirst = parseRevealBacks(await readWith(seedAbs, backsAsk, 8));
        let backsSecond: boolean | null | undefined;
        if (revealBacksAgain(backsFirst)) {
          console.log(`[testmovie] shot ${i + 1}: the reveal from behind, read (${backsAsked}): NO — drawn ONCE more`);
          await say(alive);
          let again: string | undefined;
          for (const [model, input] of [
            ["google/nano-banana-pro", { prompt: towardAsk, image_input: towardInput, aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
            ["black-forest-labs/flux-kontext-pro", { prompt: towardOne, input_image: towardBase, aspect_ratio: aspect, output_format: "jpg", output_quality: 92 }],
            ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(towardAsk), image_input: towardInput, aspect_ratio: aspect, size: "2K", max_images: 1 }],
          ] as Array<[string, Record<string, unknown>]>) {
            if (again) break;
            try { const redrawn = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), "jpg")); again = redrawn ? abs(await clothedOrDropped(redrawn, aspect)) : undefined; }
            catch (e) { console.error(`[testmovie] shot ${i + 1}: the reveal, drawn once more, on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
          }
          backsSecond = again ? parseRevealBacks(await readWith(again, backsAsk, 8)) : undefined;
          if (again && revealBacksKeep(backsFirst, backsSecond) === "second") { seedAbs = again; console.log(`[testmovie] shot ${i + 1}: the reveal from behind, drawn once more — read: YES — the SECOND picture is kept`); }
          else console.error(`[testmovie] shot ${i + 1}: the reveal from behind, drawn once more — ${!again ? "the second picture did not come" : backsSecond === false ? "read: NO again" : "no read of it came"}: the FIRST picture is kept (never dropped for this read — LOOK at who the two in front are)`);
        } else console.log(`[testmovie] shot ${i + 1}: the reveal from behind, read (${backsAsked}): ${backsFirst ? "YES" : "no read came, or no clear answer: kept"}`);
        lookNote(i, "backs", revealBacksSaid(backsFirst, backsSecond));
      }
      if (seedAbs && towardAsk) revealedToward = true;
      if (seedAbs) { revealed = true; revealedCreature = creatureRef; sinceAnchor = 0; console.log(`[testmovie] shot ${i + 1}: the reveal — drawn into the place's own picture (${locKeyAt(i).slice(0, 40)})${cloth ? ", its SHADOW on the cloth (no picture of it handed over)" : ref ? `, from the thing's own picture (${ref.kind})` : ""}`); }
      else console.error(`[testmovie] shot ${i + 1}: the reveal's picture did not come — the shot is seeded as any other, and the clip is not told what the thing is (the two react to something never seen)`);
    }
    // THE SIGHTING (acted-staging.ts → sightingOf, sightingPicture). WHEN THEY SEE IT, WE SEE IT: kept all five shots in
    // the tent, the lake film's woman was never seen — the tent's picture was drawn from its first scene, and every
    // later clip there was told "nothing new enters" (2026-11-25, "Who Smiles In Still Water"). A shot whose own words
    // put somebody or something in view that the picture it would start from was not drawn with is seeded from its
    // place's picture AS IT NOW IS (its master, or what an earlier sighting there drew) with that one added FAR OFF —
    // on the reveal's editor ladder, the thing's own picture as the second image where it is the film's thing, LOOKED
    // at for an unclothed figure (edited once, or dropped) — and the cut into it is a straight one: the film cuts to
    // what they see. Its picture is checkpointed the moment it is drawn; a picture that will not come leaves the shot
    // exactly as it is made today. Never a sound from out of sight, never the last horror shot (the reveal's), never a
    // frame the maker approved, never a cartoon, a film that is not staged, or one that is not a two-hander.
    let sighted: Sighting | null = null;
    /** (ROUND 12 — this shot's sighting was drawn from BEHIND the two: ACTED_SIGHT_EYES=behind, a wordless one) */
    let sightedBehind = false;
    /** (ROUND 14 — this shot's sighting had its door STRAIGHT AHEAD of the two and its still turned them to it: kept apart the same
     *  way, `sightBehind` with `ahead` — ACTED_SIGHT_AHEAD; its clip says so, further down) */
    let sightedAhead = false;
    /** (ROUND 12's repair — the one this shot's sighting would have shown, when its picture could not show them at a glance twice
     *  — ACTED_SIGHT_SEEN: the shot is made from its place's picture and its clip's words leave them out, withoutFigure) */
    let sightUnseen = "";
    // (never in the solo stretch: a sighting is an edit of the place's picture of the TWO — it would bring the other back)
    if (!seedAbs && sightOn && !lastReveal && !runSolo && master?.url && stagingOf(master)) {
      const s = sightingOf({ moment: eventAt(i), startedFrom: startedFrom(i, tr), speakers: [spkA, spkB], cast: thingCast, names: peopleNames, last: lastReveal, cartoon, approved: !!approvedFrames[i] });
      // (in a genre that is not horror only its FIGURE is drawn in later — anybody else is in a place from its first shot:
      //  acted-staging.ts → FIGURE_SEEN)
      if (s && (!plain || isTheThing(s.entry, s.who))) {
        let pic = sightings[i]?.url && sightings[i].words === s.words ? sightings[i].url : "";
        // (ROUND 12 — ACTED_SIGHT_EYES=behind: a WORDLESS horror sighting is drawn from behind the two, and kept apart — sightBehind)
        const behindHere = sightAsk({ words: s.words, who: s.who, entry: s.entry, spoken: !silent }).behind && !plain && !sightShadow;
        if (behindHere) pic = sightBehind[i]?.url && sightBehind[i].words === s.words ? sightBehind[i].url : "";
        // (ROUND 14 — ACTED_SIGHT_AHEAD: …or the still of a sighting whose door is straight AHEAD of the two, kept apart the same
        //  way and marked so: a restarted film takes it back, and does not draw it twice. `aheadKept`: this shot's kept still is one)
        let aheadKept = !pic && !behindHere && sightAheadOn() && !!sightBehind[i]?.ahead && !!sightBehind[i].url && sightBehind[i].words === s.words;
        if (aheadKept) pic = sightBehind[i].url;
        if (!pic) {
          // (ROUND 15 · S4 — ACTED_RETURN_STATE: a sighting in a visit drawn as the story left it, with no newer still of the two, is
          //  drawn into THAT picture, never the place's first — the twelfth film's patient would be in her bed AND far off. The
          //  line below is pinned word for word: here `shownAt` also gives that picture. Off: returnPicAt is "" — shownAt itself.)
          const shownAt = returnShownAt;
          // (…from the place AS THE FILM LEFT IT in this visit, when it has a newer still of the two — placeLeft, item 4)
          const base = abs(placeLeft(i) || shownAt(i) || master.url);
          const theThing = isTheThing(s.entry, s.who);
          // (while the tent is shut what they see is its SHADOW on the cloth — a shadow has no face: no picture rides along, S12)
          const ref = theThing && !sightShadow ? thingRef() : null;
          const look = s.entry || (theThing ? threatEntry || threat?.look || "" : "");
          const sightSides = [spkA, spkB].filter((n): n is string => !!n).map((n) => ({ name: n, side: sideFor(n) }));
          const creature = !!ref && ref.kind === "creature";
          // (THE SIGHTING KEEPS ITS PLACE — round 6, the owner's note on the eighth film: told "through the open door down the
          //  hall", the editor built a lit grey box-room into the corridor's far end. The place's walls, doors and far end are
          //  kept; seen through a door, the one they see is in THEIR room as the story names it, dim, a slice of it.
          //  ACTED_SIGHT_PLACE=off: as before.)
          const keepPlace = sightPlaceOn();
          const room = keepPlace && seenThroughDoor(s.words) ? figureRoomOf({ name: [s.who, threat?.name || "", lineName(s.entry)].filter(Boolean).join(" "), wheres: whereAt, here: whereAt[i] }) : "";
          if (keepPlace) console.log(`[testmovie] shot ${i + 1}: the sighting keeps its place — nothing built into it${seenThroughDoor(s.words) ? `; seen through a door already there, into ${room ? `its own room: ${room.slice(0, 90)}` : "a dim room (no place of the film is theirs)"}` : ""}`);
          // ROUND 12 — THE NINTH FILM'S SIGHTING (acted-grammar.ts → sightAsk; acted-staging.ts → sightPose, sightEyes): the patient
          // "in bed nine staring at the corner" STOOD upright facing the lens (her only picture was a standing wardrobe portrait,
          // told "that exact figure"), and the two looked at each other, a door built between their heads.
          //  · ACTED_SIGHT_POSE: its own words' pose said straight after where it is; its picture lends WHO it is, never its pose —
          //    and, lying or seated, only its head and shoulders (an ffmpeg crop of the portrait this film drew: FIGURE_BUST_CROP);
          //  · ACTED_SIGHT_EYES "on": both look the SAME way, at it, to the side the picture's door is on (read once: DOOR_SIDE_ASK)
          //    — never between their heads; "behind": a wordless sighting is drawn from behind the two. Off: as before.
          // (the repair: the bust only of a portrait CUT to the figure — an uncut 9:16 portrait's top 30% was window and wall, cut
          //  at her nose — Threat `cut`)
          const sightPre = sightAsk({ words: s.words, who: s.who, entry: s.entry || look, spoken: !silent, refKind: ref?.kind, drawnPortrait: threat?.from === "story" && !!threat?.cut });
          const doorSide = sightPre.eyes === "on" && !plain && !sightShadow && seenThroughDoor(s.words) ? parseDoorSide(await readWith(base, DOOR_SIDE_ASK, 8)) : "";
          // ROUND 14 — THE DOOR STRAIGHT AHEAD OF THE TWO (ACTED_SIGHT_AHEAD — acted-grammar.ts → sightAsk `ahead`; acted-staging.ts →
          // sightAheadEyes). The eleventh film's shot 3 ("The Woman Who Wouldn't Blink", 2026-12-05): its door was read MIDDLE, its
          // still was told "both turn their heads to look back at it" AND "the same faces", and both heads came back twisted round to
          // the lens; nothing read it (the gaze read below is for a door on one side). A door read MIDDLE, the place kept: the two
          // are drawn TURNED to it — the shot's ONE speaker in profile (a mouth that speaks is still seen), a wordless shot's two
          // from behind. Never where two speak in the shot, or its speaker is not one of the two: round 12's words, as before.
          // Her / his as the page gave each one's sex, else read off their look. Off: nothing of this is asked, read or said.
          const aheadMay = sightAheadOn() && doorSide === "middle" && keepPlace && !behindHere;
          const aheadSpeaker = aheadMay && !silent && !turnB ? [spkA, spkB].find((n) => !!n && fnm(n) === fnm(speaker)) || "" : "";
          const aheadPr = (n: string): "her" | "his" | "their" => { const g = (opts.castGenders || []).find((x) => nameTok(x.name) === nameTok(n))?.gender; return prOfSex(g === "f" || g === "m" ? g : genderOfDescription(castLooks[firstName(n)] || "")); };
          // (…and where the draw takes a THIRD picture — the figure's own is the second — the speaker's CALM head rides along: drawn
          //  from the frame and the figure's picture alone, the speaker's profile drifted from the cast in both test draws. Only a
          //  calm head this film has made, never the portrait's own smile. ACTED_SIGHT_AHEAD_FACE=off: the two pictures, as drawn.)
          // (ROUND 14 · S4 — the review of S2: the head was asked for — and DRAWN, a few cents and a minute, where the film had none
          //  yet — before the engine knew this sighting would be an ahead one (with ACTED_SIGHT_GAZE off, say, it is not). It is
          //  asked for only once that is KNOWN: `aheadSure` puts the question the still's own builder asks (sightAheadFor, as
          //  `aheadHere` below) to the ask without the head — `face` changes none of its conditions, nor does which picture of the
          //  figure rides along (that is the pose's and the bust's). And `aheadFace` may be taken back below, where the ask had to
          //  give up the words for it to fit: no third picture is then passed.)
          const aheadSure = aheadMay && !!aheadSpeaker && !!ref && sightAheadFaceOn() && sightAheadFor({ ...sightAsk({ words: s.words, who: s.who, entry: s.entry || look, spoken: !silent, doorSide, speaker: aheadSpeaker }).opts, keepPlace, moment: s.words, plain, shadow: sightShadow });
          const aheadHead = aheadSure ? await calmFaceFor(aheadSpeaker) : undefined;
          let aheadFace = aheadHead && calmFaces[firstName(aheadSpeaker)] ? aheadHead : "";
          const sightNew = sightAsk({ words: s.words, who: s.who, entry: s.entry || look, spoken: !silent, refKind: ref?.kind, drawnPortrait: threat?.from === "story" && !!threat?.cut, doorSide, ...(aheadMay ? { speaker: aheadSpeaker, aheadWith: { pr: Object.fromEntries([spkA, spkB].filter((n): n is string => !!n).map((n) => [n, aheadPr(n)])), face: !!aheadFace } } : {}) });
          /** (is this sighting an AHEAD one — every condition its still's own builder asks: acted-staging.ts → sightAheadFor) */
          const aheadHere = !behindHere && sightAheadFor({ ...sightNew.opts, keepPlace, moment: s.words, plain, shadow: sightShadow });
          if (aheadHere) console.log(`[testmovie] shot ${i + 1}: the sighting — its door is straight AHEAD of the two (read MIDDLE): they are drawn TURNED to it, seen from behind${sightNew.opts.ahead?.speaker ? ` and a little to the side, ${sightNew.opts.ahead.speaker} in profile${aheadFace ? ` (${sightNew.opts.ahead.speaker}'s calm head rides along as the third picture)` : ""}` : " — nobody speaks: the backs of both heads"}`);
          // (never a genre's plain figure: its ask says no pose, and a bust handed over as "that exact person" is drawn as one)
          if (ref && sightNew.bust && !plain && !sightShadow && threat?.img) {
            const bust = await ffPicture([threat.img], FIGURE_BUST_CROP, false, "figurebust");
            if (bust) ref.url = abs(bust) || bust;
            console.log(`[testmovie] shot ${i + 1}: the sighting — ${s.who}'s picture is ${bust ? `its HEAD AND SHOULDERS (${bust}): a bust cannot be pasted in standing` : "its whole portrait (the head-and-shoulders cut could not be made)"}`);
          }
          if (!plain && !sightShadow && (sightNew.pose || sightNew.eyes !== "off")) console.log(`[testmovie] shot ${i + 1}: the sighting — ${sightNew.pose ? sightNew.pose.words.slice(0, 160) : "no pose in its words (as before)"}; ${sightNew.eyes === "behind" ? "drawn from BEHIND the two (wordless)" : sightNew.eyes === "on" ? `both look the same way, at it, to ${doorSide ? `the ${doorSide.toUpperCase()} (the picture's door)` : "one side"}` : "their heads as before"}`);
          const behindAsk = (withRef: boolean): string => (behindHere ? sightingBehindPicture({ moment: s.words, names: [spkA, spkB].filter((n): n is string => !!n), ref: withRef && ref ? ref.kind : null, seen: look, pose: sightNew.pose, room, door: keepPlace && seenThroughDoor(s.words), outdoors }) : "");
          const askOne = behindAsk(false) || sightingPicture({ moment: s.words, sides: sightSides, seen: look, ...sightNew.opts, outdoors, mood: tmpl.faceMood, creature, shadow: sightShadow, state: placeNow, plain, ...(keepPlace ? { keepPlace, room } : {}) });
          const ask = ref ? behindAsk(true) || sightingPicture({ moment: s.words, sides: sightSides, seen: look, ...sightNew.opts, outdoors, mood: tmpl.faceMood, creature, ref: ref.kind, name: threat?.name, state: placeNow, plain, ...(keepPlace ? { keepPlace, room } : {}) }) : askOne;
          // (ROUND 14 · S4 — the review of S2: with the third-picture clause an ask could come out of its fitter over the limit — 12
          //  of 3,456 probed asks. Its builder then gives the clause up (acted-staging.ts → sightingPicture), and an ask that does
          //  not say whose face "reference image 3" is goes without that picture: the pinned line in the ladder below finds none.)
          if (aheadFace && !sightThirdSaid(ask)) {
            aheadFace = "";
            console.log(`[testmovie] shot ${i + 1}: the sighting — its ask had no room for the words of ${aheadSpeaker}'s calm head: sent without them, and no third picture is passed`);
          }
          // (ROUND 13: how many pictures were drawn for this sighting — never more than one more, whatever reads it)
          let sightDraws = 0;
          const drawSight = async (): Promise<string> => {
            sightDraws++;
            let got = "";
            for (const [model, input] of [
              ["google/nano-banana-pro", { prompt: ask, image_input: [base, ...(ref ? [ref.url] : [])], aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
              ["black-forest-labs/flux-kontext-pro", { prompt: askOne, input_image: base, aspect_ratio: aspect, output_format: "jpg", output_quality: 92 }],
              ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(ask), image_input: [base, ...(ref ? [ref.url] : [])], aspect_ratio: aspect, size: "2K", max_images: 1 }],
            ] as Array<[string, Record<string, unknown>]>) {
              if (!askOne || got) break;
              // (ROUND 14 — an AHEAD sighting's speaker rides along: the calm head after the figure's picture, for the editors that
              //  take a list — their ask says whose face "reference image 3" is; never the editor that takes one picture. The
              //  ladder's own three lines are as they were.)
              if (aheadFace && aheadHere && Array.isArray(input.image_input)) input.image_input = [...input.image_input, aheadFace];
              try {
                const drawn = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), "jpg"));
                got = drawn ? (await clothedOrDropped(drawn, aspect)) || "" : "";
              } catch (e) { console.error(`[testmovie] shot ${i + 1}: the sighting on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
            }
            return got;
          };
          pic = await drawSight();
          // THE REPAIR OF ROUND 12 — CAN SHE BE SEEN (acted-picture.ts → sightSeenAsk; ACTED_SIGHT_SEEN). A sighting drawn with its
          // own pose — lying or sitting, far off, perhaps through a door at the frame's edge — is read once; on a NO it is drawn once
          // more; on a second NO it is not used: the shot is made from its place's picture, and its clip is never told of the one it
          // would have shown (told of a figure its still does not show, the engine draws one). A read that does not come: kept.
          if (pic && sightNew.pose && !behindHere && !plain && !sightShadow && sightSeenOn()) {
            const seenAsk = sightSeenAsk(sightNew.pose.kind);
            const first = parseSightSeen(await readWith(abs(pic), seenAsk, 8));
            if (first === false) {
              console.log(`[testmovie] shot ${i + 1}: the sighting — ${s.who} cannot be seen at a glance in its picture (read: NO): drawn once more`);
              const again = await drawSight();
              const second = again ? parseSightSeen(await readWith(abs(again), seenAsk, 8)) : false;
              if (again && second !== false) { pic = again; console.log(`[testmovie] shot ${i + 1}: the sighting's second picture — ${second ? "she reads at a glance (YES)" : "no read came: kept"}`); }
              else { pic = ""; sightUnseen = s.who; console.error(`[testmovie] shot ${i + 1}: the sighting — ${s.who} still cannot be seen at a glance${again ? "" : " (the second picture did not come)"}: NOT used — the shot is made from its place's picture, and its clip is not told of ${s.who}`); }
            } else console.log(`[testmovie] shot ${i + 1}: the sighting — ${s.who} ${first ? "reads at a glance (YES)" : "was not read (no answer): kept"}`);
          }
          // ROUND 13 — ARE THEY LOOKING AT HER (acted-picture.ts → sightGazeAsk; ACTED_SIGHT_GAZE). The tenth film's still read "can she
          // be seen" YES and was kept with both heads turned onto the corridor's wall. A SPOKEN sighting through a door is read for the
          // eyes too (one image, one word back): NO → drawn once more — only when no second picture was drawn for it already, never
          // more than one more in all — and the new one kept only when its eyes read YES and she can still be seen; else the FIRST is
          // kept: she is never lost over the eyes. A read that does not come: kept.
          // (the repair — the render review: read only where the still WAS told the gaze sentence — the door read LEFT or RIGHT, the
          //  place kept, both people on a side — acted-staging.ts → sightEyes; else a NO would buy a redraw with the same ask)
          const gazeSaid = (doorSide === "left" || doorSide === "right") && keepPlace && sightSides.some((p) => p.side === doorSide) && sightSides.some((p) => (p.side === "left" || p.side === "right") && p.side !== doorSide);
          if (pic && sightNew.opts.gaze && gazeSaid && !silent && !behindHere && !plain && !sightShadow && seenThroughDoor(s.words)) {
            const gazeAsk = sightGazeAsk(sightNew.pose?.kind);
            const eyesRead = parseSightSeen(await readWith(abs(pic), gazeAsk, 8));
            if (eyesRead === false && sightDraws < 2) {
              console.log(`[testmovie] shot ${i + 1}: the sighting — gaze (NO): drawn once more`);
              const again = await drawSight();
              const eyesAgain = again ? parseSightSeen(await readWith(abs(again), gazeAsk, 8)) : null;
              const seenAgain = again && eyesAgain === true && sightNew.pose && sightSeenOn() ? parseSightSeen(await readWith(abs(again), sightSeenAsk(sightNew.pose.kind), 8)) : null;
              if (again && eyesAgain === true && seenAgain !== false) { pic = again; console.log(`[testmovie] shot ${i + 1}: the sighting's second picture — gaze (YES)${seenAgain ? ", she reads at a glance (YES)" : ""}: KEPT`); }
              else console.log(`[testmovie] shot ${i + 1}: the sighting's second picture — ${!again ? "did not come" : eyesAgain === true ? "she cannot be seen at a glance (NO)" : `gaze (${eyesAgain === false ? "NO" : "no read"})`}: the FIRST is kept`);
            } else console.log(`[testmovie] shot ${i + 1}: the sighting — gaze (${eyesRead === true ? "YES" : eyesRead === false ? "NO — not drawn again: a second picture was already drawn for it" : "no read: kept"})`);
          }
          // ROUND 14 — HAVE THEY TURNED TO THE DOOR AHEAD OF THEM (acted-picture.ts → sightAheadAsk; ACTED_SIGHT_AHEAD). The eleventh
          // film's still, its door read MIDDLE, was read only for "can she be seen" (YES) and kept with both heads twisted round to
          // the lens. An ahead sighting's still is read once — spoken or wordless, one image, one word back: are both turned TOWARD
          // that doorway, no face to the camera. NO → drawn once more (never more than one more in all: sightDraws), the new one kept
          // only when it reads YES and she can still be seen; else the FIRST is kept — as any sighting, with its door's side — and its
          // clip is told the words as before, the door "in the MIDDLE of the picture": never the ahead words over a picture that did
          // not turn. YES, or a read that does not come: kept APART (sightBehind, `ahead` — the listener's back is to us, so no
          // later picture of the place grows out of it), and its clip is told the two are turned to that doorway.
          // (THE CALIBRATION, 2026-12-05: asked "are both turned TOWARD that doorway", a small reader said NO to every picture, the
          //  two proven right draws too — a profile was taken for a face to the camera. The question now asks for the fault itself,
          //  "is any of them LOOKING BACK AT THE CAMERA", and parseSightAhead reads it the other way round: YES → not turned. So
          //  `turned` and everything after it mean what they meant.)
          /** (what this sighting's KEPT still read, for its clip: "yes" turned to the door, "no" not; "" — not an ahead sighting) */
          let aheadTold: "yes" | "no" | "" = "";
          if (pic && aheadHere) {
            const aheadAsk = sightAheadAsk(sightNew.pose?.kind);
            const turned = parseSightAhead(await readWith(abs(pic), aheadAsk, 8));
            let turnedAgain: boolean | null | undefined;
            let seenAgain: boolean | null = null;
            const notAgain = turned === false && !sightAheadAgain(turned, sightDraws);
            if (sightAheadAgain(turned, sightDraws)) {
              console.log(`[testmovie] shot ${i + 1}: the sighting, its door straight ahead — have the two turned to it (NO): drawn once more`);
              const again = await drawSight();
              turnedAgain = again ? parseSightAhead(await readWith(abs(again), aheadAsk, 8)) : undefined;
              seenAgain = again && turnedAgain === true && sightNew.pose && sightSeenOn() ? parseSightSeen(await readWith(abs(again), sightSeenAsk(sightNew.pose.kind), 8)) : null;
              if (again && sightAheadKeep(turned, turnedAgain, seenAgain) === "second") pic = again;
            }
            aheadTold = sightAheadTold(turned, turnedAgain, seenAgain);
            const aheadSaid = sightAheadSaid(turned, turnedAgain, { seenSecond: seenAgain, notAgain });
            lookNote(i, "ahead", aheadSaid);
            console.log(`[testmovie] shot ${i + 1}: the sighting, its door straight ahead — have the two turned to it: ${aheadSaid}${aheadTold === "yes" ? " — kept apart (no later picture here grows out of it); its clip is told they are turned to that doorway" : " — its clip is told the words as before, the door in the MIDDLE of the picture"}`);
            // (THE REVIEW OF S2 — A NO THAT STANDS, OVER A PICTURE THAT DID TURN SOMEBODY; acted-picture.ts → sightAheadTold `backToUs`.
            //  The picture that stays after a NO was drawn with the ask that puts the listener's back to us. Kept as any sighting,
            //  one that turned only ONE of the two — or a right picture the read got wrong — had its clip told "faces in view" over
            //  a back, its take's last frame read for two faces (NO) and the take bought once more from the same still (about a
            //  dollar: it cannot come back with a face the still never had), and the still called the place as it now is (shownAt).
            //  So it is looked at once more with the engine's own memoised reader — the look the lost branch, further down, would
            //  make of it anyway: plainly not both faces in view → kept APART and told exactly as a YES is. Both seen (the eleventh
            //  film's own still, both heads twisted round to the lens) or a look that cannot be made: the NO, as it was.)
            if (aheadTold === "no") {
              const facesFirst = await whoSeen(pic);
              const backToUs = facesFirst?.both === false;
              if (backToUs) {
                aheadTold = sightAheadTold(turned, turnedAgain, seenAgain, backToUs);
                lookNote(i, "ahead", sightAheadSaid(turned, turnedAgain, { seenSecond: seenAgain, notAgain, backToUs }));
              }
              console.log(`[testmovie] shot ${i + 1}: the sighting, its door straight ahead — the picture that stays after that NO, looked at for its two faces: ${backToUs ? "NOT both in view — a back is to us: kept APART after all, as a still that turned them is (its take's last frame is not read for two faces, nor the take made again; no later picture here grows out of it), and its clip is told they are turned to that doorway" : `${facesFirst?.both === true ? "both in view" : "no read"}: kept as any sighting, its clip told the words as before`}`);
            }
          }
          // (…the still that turned them is kept apart, as round 12's from-behind picture is — whose own line, below, is as it was)
          if (pic && aheadHere && aheadTold === "yes") {
            sightBehind[i] = { url: pic, words: s.words, who: s.who, entry: s.entry, ahead: true };
            await ckpt({ ckSightBehind: JSON.stringify(sightBehind) });
            aheadKept = true;
          } else
          if (pic && behindHere) {
            // (ROUND 12: drawn from behind the two — kept apart; no later picture here grows out of it)
            sightBehind[i] = { url: pic, words: s.words, who: s.who, entry: s.entry };
            await ckpt({ ckSightBehind: JSON.stringify(sightBehind) });
          } else if (pic) {
            sightings[i] = { url: pic, words: s.words, who: s.who, entry: s.entry, ...(sightShadow ? { shadow: true } : {}), ...(sightNew.opts.gaze && doorSide ? { side: doorSide } : {}) };
            await ckpt({ ckSightings: JSON.stringify(sightings) });
          }
        }
        if (pic) {
          seedAbs = abs(pic); sighted = s; sinceAnchor = 0;
          sightedBehind = behindHere;
          // (ROUND 14 — an AHEAD sighting whose still turned the two to the door, kept apart: as with one drawn from behind them, its
          //  take's last frame is never read for two faces, taken again or handed on — the listener's back is to us by design —
          //  and its clip is told what its picture shows, below. ACTED_SIGHT_AHEAD)
          if (aheadKept) { sightedBehind = true; sightedAhead = true; }
          // (a shadow on the cloth is never the thing's picture — S12)
          if (!firstShown && !sightings[i]?.shadow && isTheThing(s.entry, s.who)) firstShown = { url: pic, words: s.words };
          console.log(`[testmovie] shot ${i + 1}: a sighting — ${s.who} drawn into the place's picture, ${sightings[i]?.shadow ? "its shadow on the shut tent's cloth" : "far off"} (${locKeyAt(i).slice(0, 40)})`);
          // (THE SIGHTED ONE STAYS PUT — round 6, fix 5: its words give it no verb of going, so its clip is told it does not
          //  move at all, and so is every later shot here until the story moves it or the film leaves the place. NO end frame:
          //  one take with it was frozen like a picture. ACTED_SIGHT_HOLD=off: as before.)
          const held = holdFrom(i, { who: s.who, entry: s.entry, shadow: !!sightings[i]?.shadow });
          if (held) { figureHold = held; console.log(`[testmovie] shot ${i + 1}: ${s.who} is HELD where the sighting shows them — told not to move at all; held in shots ${i + 2}–${held.until} here (the story moves them, or the film leaves, at shot ${held.until + 1})`); }
        } else if (!sightUnseen) console.error(`[testmovie] shot ${i + 1}: the sighting's picture did not come — the shot is made as it always was`);
      }
    }
    // (what a sighting drew while the tent was shut is its shadow on the cloth: its clip is told so — S12)
    const sightedShadow = !!sighted && !!sightings[i]?.shadow;
    // THE REVEAL THAT COULD NOT BE DRAWN — in its place, with no picture of it: its clip is not told what the thing
    // is (a clip told to show a thing that is not in its picture draws one of its own), and the two react to
    // something never seen (acted-staging.ts → REVEAL_UNSEEN_REACT). A last shot in a place of its own (a script
    // written before the reveal moved into the room) has its thing in that place's own picture, and keeps it.
    const implied = lastReveal && !revealed && !approvedFrames[i];
    // (…and a new angle or a re-anchor is told what was done to the place, as well as shown it — S12: the door stays shut)
    const keptSo = placeNow ? ` The place as it is when this moment begins: ${placeNow}` : "";
    // A SINGLE (acted-staging.ts → AN ANIME IS CUT IN SINGLES): in a drawn film, a line's shot is its speaker ALONE — cut
    // from the last picture that had the two in it, with the speaker's own design. Never the first shot of a place, the
    // film's last, a moment that passes between the two, an exchange, or a third single in a row. A picture that will
    // not come leaves the shot to be made as the two of them, as before.
    let single = false;
    let overShoulder = false;
    // (what a hand DOES in this shot, and whose: a single shows its speaker doing it; the other one's deed, or a shot
    //  that would go over a shoulder, stays the two of them — "What Tumbles in Seven", 2026-11-29)
    const cutDeed = deedOf(eventAt(i), [spkA, spkB]);
    const ownDeed = !!cutDeed && !!speaker && cutDeed.by.toLowerCase() === (speaker.trim().split(/\s+/)[0] || "").toLowerCase();
    // A PHOTOREAL FILM IS CUT TOO: two real people, each with a photo, in a photoreal format — never a cartoon cast, a
    // creature in the cast, or a format that is not photographed (`ACTED_CUTS=off` puts every such film back to one take)
    const photoCuts = !drawn && process.env.ACTED_CUTS !== "off" && isTwoHander && !castHasCreature && /photoreal/i.test(tmpl.sceneHint || "")
      && !!faceFor(spkA) && !!faceFor(spkB) && !creatureNamed(spkA) && !creatureNamed(spkB) && castActors.every((c) => !c.kind || c.kind === "person");
    const otherOf = soloName ? "" : [spkA, spkB].find((n) => !!n && fnm(n) !== fnm(speaker)) || "";
    // THE WRITER SCHEDULES THE SEED (acted-grammar.ts → shotPlanOf, 2026-12-01): a spoken shot whose scene says "two", "single"
    // or "over" is cut exactly so — in a photographed film that can be cut (photoCuts); a scene that says nothing, and every
    // script written before today, is dealt its cut by the rules below, as it always was.
    const planned = beatsOn && photoCuts && !silent ? shotPlanOf(scene) : null;
    if (planned) console.log(`[testmovie] shot ${i + 1}: the writer planned its picture — ${planned}${planned === "single" && tr === "location" ? " (the first shot of a place is the two of them)" : ""}`);
    if (soloMarked && !silent && !!speaker) console.log(`[testmovie] shot ${i + 1}: marked solo for ${String(scene.solo)}, filmed with the two (no picture of them alone) — never over the other's shoulder${shotPlanOfIn(scene) === "over" ? ": its planned over-the-shoulder is a single" : ""}`);
    // ROUND 14 · S3 — THE TAKE IS LOOKED AT FOR A GRIN, ITS SEED STILL FIRST (acted-picture.ts → takeLookFor; ACTED_TAKE_LOOK). The
    // eleventh film ("The Woman Who Wouldn't Blink", 2026-12-05): shot 11's single grinned wide through "I'll prove it to you right
    // now" from a serious still — nothing had ever looked at a take's acting — and shot 4's over-the-shoulder still already
    // smirked before its clip opened the smirk into a grin. `lookGate`: is this shot looked at — "retake": a single (its still
    // drawn once more, or its take taken once more, on a YES); "look": read and recorded only (an over-the-shoulder, or
    // ACTED_TAKE_LOOK=look); "": not this shot — no read is made. The switch off: "" for every shot, and nothing below runs.
    // (THE OVERFIT AUDIT, 2026-12-06 — §2.1: the owner, "There can be grins in horror movies homie". Even with ACTED_TAKE_LOOK=on,
    //  only a FRIGHTENED line — its feel, or a fear word in its tone: firmAfraid — may be taken again for a grin; a joking, stern
    //  or bravado line is read and recorded only, "look". The default is already "look": acted-picture.ts → takeLookMode.)
    const lookGate = (kind: "single" | "over" | ""): "retake" | "look" | "" => (kind ? takeLookFor({
      mode: ((m) => (m === "on" && !firmAfraid(shotFeeling, scene.tone) ? "look" : m))(takeLookMode()), horror: horror && grammar.beats, spoken: !silent, photographed: !drawn && !cartoon, oneSpeaker: !turnB && !!speaker,
      single: kind === "single", over: kind === "over", creature: !!speaker && creatureNamed(speaker), sighted: !!sighted,
      smiles: !!speaker && smilesIn(scene.visual, speaker), loud: saidLoud(scene.tone, line), light: shotFeeling.smile || horrorLightHere,
    }) : "");
    /** (this shot's seed still was read as SMILING: its take is looked at and recorded, never taken again — takeLookNext "still") */
    let stillSmiled = false;
    /** ROUND 15 · S2 — HOW A SEED STILL IS CUT AND READ FOR A SMILE (acted-picture.ts → TAKE_FRAME_CUT, TAKE_FRAME_ASK; ACTED_TAKE_FRAMES):
     *  the WHOLE still, 1280 px wide, read by lookAt (Haiku, four tokens) with the calibrated still ask — the twelfth film ("The
     *  Pillow's Secret", 2026-12-05) showed one small face read leniently. The ask and the room handed in are the round-14 tile's:
     *  with the switch on the calibrated ask is asked in their place. Off: the round-14 tile and readWith, exactly. */
    const stillCut = (o?: boolean): string => (takeFramesOn() ? TAKE_FRAME_CUT : takeLookTile(o));
    const stillRead = (picAbs: string | undefined, ask: string, maxTokens: number): Promise<string> => (takeFramesOn() ? lookAt(picAbs, TAKE_FRAME_ASK) : readWith(picAbs, ask, maxTokens));
    /** THE SEED STILL, LOOKED AT (one tile, cut as the take's frames are): a still that smiles is drawn ONCE more through its own
     *  draw path (`again` — null when its picture did not come, or its own looks did not keep it) and the second kept only on a
     *  clear NO; a read-only shot's is never drawn again. What it read is logged in one line and noted on the shot (`still`). */
    const stillLooked = async (pic: string, gate: "retake" | "look", over: boolean, again: () => Promise<string | null>): Promise<string> => {
      const what = over ? "over-the-shoulder shot" : "single";
      // (ROUND 15 · S2 — ACTED_TAKE_FRAMES: the read below is pinned word for word, so the shot hands it these two under the names it
      //  calls — as it wraps the firm delivery: the still is cut by stillCut and read by stillRead, above. Off, they are the round-14
      //  tile and readWith themselves.)
      const takeLookTile = stillCut;
      const readWith = stillRead;
      const smiles = async (p: string): Promise<boolean | null> => { const tile = await ffPicture([p], takeLookTile(over), false, "look"); return tile ? parseTakeLook(await readWith(abs(tile), TAKE_LOOK_ASK, 8)) : null; };
      const first = await smiles(pic);
      let second: boolean | null | undefined;
      let kept = pic;
      if (stillLookAgain(first, gate)) {
        console.log(`[testmovie] shot ${i + 1}: the ${what}'s still is looked at for a smile — YES: drawn ONCE more`);
        const next = await again();
        second = next ? await smiles(next) : undefined;
        if (next && stillLookKeep(first, second) === "second") kept = next;
      }
      if (first === true) stillSmiled = true;
      // (ROUND 14 · S4 — the review of S3: only where the still that SMILED is the one filmed. The first still read YES, the one
      //  drawn again read a clear NO and is KEPT: the take starts from a serious still, and a grin in it is the clip's own — the
      //  eleventh film's shot 11 again — so it may be taken again like any other; "its still already smiled" was said of a still
      //  that is not in the film.)
      if (kept !== pic) stillSmiled = false;
      const said = stillLookSaid(first, second, { gate });
      lookNote(i, "still", said);
      console.log(`[testmovie] shot ${i + 1}: the ${what}'s still, looked at for a smile — ${said}${first === true ? `${kept !== pic ? " — the SECOND still is kept" : gate === "retake" ? ` — LOOK at ${speaker}'s mouth in this shot` : ""}; its take is looked at and recorded, never taken again for it` : ""}`);
      // (S4 — …and said so, beside the line above, whose last words are the first still's: the pinned line is left as it is)
      if (kept !== pic) console.log(`[testmovie] shot ${i + 1}: the ${what}'s SECOND still is the one filmed, and it does not smile — its take is looked at like any other's and MAY be taken again for a grin ("never taken again" above is said of the first still, which is not in the film)`);
      return kept;
    };
    if (!seedAbs && (drawn || photoCuts) && isTwoHander && master?.url && !silent && !turnB && !!speaker && !revealed && !sighted
      && (planned ? planned === "single" && tr !== "location" : soloShot({ index: i, last: treatment.scenes.length - 1, firstOfPlace: tr === "location", event: eventAt(i), other: otherOf, solosBefore: soloRun }))) {
      // (…a photographed single is shown the CALM head — item C: the portrait's own grin came through the head crop)
      const soloFace = drawn ? faceFor(speaker) : await calmFaceFor(speaker);
      const soloAsk = () => renderDrawnShot({
        prompt: (drawn
          ? drawnSoloPicture({ name: speaker, angle: SOLO_ANGLES[soloCount++ % SOLO_ANGLES.length], side: sideFor(speaker), design: !!faceFor(speaker), comp, now: ownDeed ? cutDeed!.words : "" })
          : filmSoloPicture({ name: speaker, angle: SOLO_ANGLES[soloCount++ % SOLO_ANGLES.length], side: sideFor(speaker), face: !!faceFor(speaker), now: ownDeed ? cutDeed!.words : "" })) + (madeOf ? ` ${madeOf}` : ""),
        sceneUrl: abs(twoFrame || prevFrameUrl || shownAt(i) || master.url)!, designUrls: [soloFace], aspect,
      });
      // SOMEBODY AT ITS EDGE (the seventh film — acted-picture.ts → edgeTrimCrop). Both of JAMAL's singles were lost here:
      // drawn again from the station's frame he was right, in his own scrubs, and VALENTINA's profile filled the edge he
      // looks toward. A photographed single with a second face at its edge first has THAT edge cut off — a closer frame of
      // the same picture, the speaker's side kept — and is looked at again for one face; only then is it drawn again, as
      // before. ACTED_EDGE_TRIM=off: drawn again, then dropped, as before.
      const trimSide = !drawn && edgeTrimOn() ? sideFor(speaker) : "";
      const edgeCut = async (p: string): Promise<string | null> => {
        if (!trimSide) return null;
        const cut = await trimFarEdge(p, trimSide);
        const one = !!cut && (await onlyOneSeen(abs(cut)));
        console.log(`[testmovie] shot ${i + 1}: the single has somebody else at its edge — the ${trimSide === "left" ? "right" : "left"} edge cut off (a closer frame of ${speaker}): ${one ? "ONE face now — kept" : "still not one face"}`);
        return one ? cut : null;
      };
      let pic = await removeLetterbox(await soloAsk());
      if (pic && !(await onlyOneSeen(abs(pic)))) {
        const cut = await edgeCut(pic);
        if (cut) pic = cut;
        else {
          console.log(`[testmovie] shot ${i + 1}: the single has somebody else at its edge — drawn again`);
          pic = await removeLetterbox(await soloAsk());
          if (pic && !(await onlyOneSeen(abs(pic)))) { const cut2 = await edgeCut(pic); if (cut2) pic = cut2; else { console.log(`[testmovie] shot ${i + 1}: still not alone — the shot is the two of them`); pic = null; } }
        }
      }
      if (pic && !drawn) pic = await topHeld(pic, speaker, "single", async () => { const p = await removeLetterbox(await soloAsk()); return p && (await onlyOneSeen(abs(p))) ? p : p ? await edgeCut(p) : null; });
      // (…and it is THAT ACTOR — item B: faceLooked)
      if (pic && !drawn) pic = await faceLooked(pic, speaker, "single", async () => { const p = await removeLetterbox(await soloAsk()); return p && (await onlyOneSeen(abs(p))) ? p : p ? await edgeCut(p) : null; });
      // (ROUND 14 · S3 — …and where its line is HELD it does not smile: looked at once — stillLooked, above — and on a YES drawn
      //  once more through this same draw path: one face (or its far edge cut off), then the same top and the same actor, each
      //  read once and never drawn again for; a second still that fails any of them is not kept, and the first stays)
      const singleLook = pic && !drawn ? lookGate("single") : "";
      if (pic && singleLook) pic = await stillLooked(pic, singleLook, false, async () => {
        const p = await removeLetterbox(await soloAsk());
        const alone = p && (await onlyOneSeen(abs(p))) ? p : p ? await edgeCut(p) : null;
        return alone && (await topSame(alone, speaker, "single")) && (!holdOn || !faceFor(speaker) || (await characterIsIn(abs(alone), faceFor(speaker)))) ? alone : null;
      });
      if (pic) {
        seedAbs = abs(pic); single = true; soloRun++; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i);
        console.log(`[testmovie] shot ${i + 1}: a single of ${speaker} — cut from the place's own picture`);
      } else console.error(`[testmovie] shot ${i + 1}: the single's picture did not come — the shot is the two of them`);
    }
    // THIS SHOT'S BEAT (THE FILM'S GRAMMAR, above — acted-grammar.ts). The picture of an insert, a silent close-up or a
    // move is drawn here, LOOKED at (nobody in an insert; one face in a close-up; one figure in a move), drawn once more
    // if the look says no, and then it is this shot's seed — a straight cut in and a straight cut back, the next picture
    // of the place cut from the last frame that had the two (`single`, as a line's single is). A hold draws nothing: it
    // is the wordless shot of the two, as long as its treatment says. A picture that will not come: `beat` is null and
    // the shot is the wordless shot of the two it would have been.
    let beat: Beat | null = beatsOn && silent && !seedAbs && !lastReveal && !revealed && !sighted && !approvedFrames[i] && !opened && !!master?.url ? beatOf(scene) : null;
    let beatOn = "";
    let insertOf: { thing: string; reads?: string; hand: boolean } | null = null;
    if (beat && beat !== "hold" && master?.url) {
      // (ROUND 15 · S4 — ACTED_RETURN_STATE: an insert, close-up or move in a visit drawn as the story left it — the first shot back
      //  too — is cut from THAT picture, never the place's first: the two lines below are pinned word for word, so here "the place
      //  as it now is" (shownAt) is what was drawn there, else the place as the story left it — the twelfth film's room nine with its
      //  bed empty. Off: returnPicAt is "" and this is shownAt itself.)
      const shownAt = returnShownAt;
      // (cut from the place as it now is; a close-up or a move, from the last frame that had the two when there is one)
      // (in the solo stretch: from the stretch's own picture, and the last frame of the one alone — never the two's)
      // (…the place AS THE FILM LEFT IT in this visit, when it has a newer still of the two — placeLeft, item 4)
      const placePic = abs(runSolo ? soloRunPic : placeLeft(i) || shownAt(i) || master.url)!;
      const fromTwo = runSolo ? abs(twoFrame || prevFrameUrl || soloRunPic)! : tr === "location" ? placePic : abs(twoFrame || prevFrameUrl || shownAt(i) || master.url)!;
      // (WHOSE CLOSE-UP IT IS — round 6, fix 2, acted-grammar.ts → subjectFirst: the names the words hold, the sentence's
      //  SUBJECT first. In speaking order, the eighth film's "Jamal's smile fades as he looks past Valentina" was an 8-second
      //  close-up of VALENTINA, and JAMAL had none. ACTED_REACT_SUBJECT=off: in speaking order, as before.)
      const named = reactSubjectOn() ? subjectFirst(scene.visual, [spkA, spkB]) : [spkA, spkB].filter((n) => !!n && new RegExp(`(?<![\\p{L}\\p{N}])${n.trim().split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(scene.visual || ""));
      // (in a ONE-PERSON place a close-up or a move is of the one who is there)
      const who = soloName || beatWho({ who: scene.who?.length ? scene.who : named, pair: [spkA, spkB], lastSpeaker: spokeBefore(i) });
      let pic: string | null = null;
      if (beat === "insert") {
        const thing = String(scene.thing || "");
        const hand = insertHasHand(thing, scene.visual);
        const sameWords = inserts[thingKey(thing)] && onDisk(inserts[thingKey(thing)]) ? inserts[thingKey(thing)] : "";
        // (…and by its KEY WORD — the sixth film, item 5: "the crumpled note in a hand" is the note the insert of "a small
        //  folded note tucked under the pillow" drew; told in other words it was another note. acted-grammar.ts → motifOf)
        const sameHead = !sameWords && carryOn ? motifOf(inserts, thing, headsOfInserts) : null;
        const first = sameWords || (sameHead && onDisk(sameHead.url) ? sameHead.url : "");
        if (sameHead && first) console.log(`[testmovie] shot ${i + 1}: the insert's ${sameHead.head} is the one an earlier insert showed ("${sameHead.key.slice(0, 50)}") — drawn from that picture`);
        // WHAT IS READ IS ON A DIGITAL DISPLAY (acted-grammar.ts → digitalRead, 2026-12-01): the first film's "wall clock …
        // reads 2:28" came back an analog face at about 2:13. A clock that reads a time is drawn as a red-digit one.
        // (THE OVERFIT AUDIT, 2026-12-06 — §3.5, the owner: "millions of films … all realms of generations and requests": never in
        //  a genre whose world is its OWN — Fantasy is set before electricity — where the clock is drawn as its words say)
        const digital = tmpl.ownWorld ? null : digitalRead(thing, scene.reads);
        if (digital) console.log(`[testmovie] shot ${i + 1}: a DIGITAL read — "${thing.slice(0, 60)}" reads ${scene.reads}: drawn as ${digital.thing.slice(0, 70)} (LOOK: its digits must say exactly ${scene.reads})`);
        // (THE OVERFIT AUDIT's review, 2026-12-06 — §4.5, the owner: "millions of films … all realms": a Fantasy or Sci-Fi insert
        //  whose words name a glow — a glowing amulet, a rune, a hologram — is never told "nothing glows": glowAllowed)
        const draw = async () => removeLetterbox(await renderDrawnShot({ prompt: insertPicture({ thing, where: whereAt[i], visual: absentOut(scene.visual), reads: scene.reads, motif: !!first, hand, holder: hand && named.length ? who : "", digital: !tmpl.ownWorld, glow: glowAllowed(tmpl.key, thing, scene.visual) }) + (madeOf ? ` ${madeOf}` : ""), sceneUrl: placePic, designUrls: first ? [abs(first)] : [], aspect }));
        pic = await draw();
        if (pic && !nobodySeen(await lookAt(abs(pic), nobodySeenAsk(hand)))) {
          console.log(`[testmovie] shot ${i + 1}: the insert has somebody in it — drawn again`);
          pic = await draw();
          if (pic && !nobodySeen(await lookAt(abs(pic), nobodySeenAsk(hand)))) { console.log(`[testmovie] shot ${i + 1}: still somebody in the insert — the shot is the two of them`); pic = null; }
        }
        // AN INSERT'S THING IS WHERE IT BELONGS (item 15 — acted-grammar.ts → insertRests; the third film's clock hung in
        // mid-air in front of the room): looked at, drawn once more when it floats; the second is kept when nobody is in
        // it, else the first — and the log says which.
        if (pic && holdOn && !lookSaysYes(await lookAt(abs(pic), insertRestsAsk))) {
          console.log(`[testmovie] shot ${i + 1}: the insert's thing FLOATS — attached to nothing — drawn again`);
          const next = await draw();
          const usable = !!next && nobodySeen(await lookAt(abs(next), nobodySeenAsk(hand)));
          const rests = usable && lookSaysYes(await lookAt(abs(next!), insertRestsAsk));
          console.log(`[testmovie] shot ${i + 1}: the insert, drawn again — ${!usable ? "did not come (or had somebody in it): the first is KEPT — LOOK at this insert" : rests ? "now on or against something real" : "STILL floating — KEPT: LOOK at this insert"}`);
          if (usable) pic = next;
        }
        if (pic) {
          insertOf = { thing: digital ? digital.thing : thing, ...(scene.reads ? { reads: scene.reads } : {}), hand };
          if (!first) { inserts[thingKey(thing)] = pic; await ckpt({ ckInserts: JSON.stringify(inserts) }); }
          console.log(`[testmovie] shot ${i + 1}: an INSERT — ${thing.slice(0, 80)}${scene.reads ? ` (reads ${scene.reads})` : ""}, nobody in frame, cut from the place's own picture (${locKeyAt(i).slice(0, 40)})${first ? " — the SAME thing the film showed before (its first picture rode along)" : " — its first picture, kept for the next time"}`);
        }
      } else if (beat === "react") {
        if (!photoCuts || !who || !faceFor(who)) console.log(`[testmovie] shot ${i + 1}: a silent close-up needs two photographed actors — the shot is the two of them, wordless`);
        else {
          const draw = async () => removeLetterbox(await renderDrawnShot({ prompt: reactPicture({ name: who, side: sideFor(who), now: absentOut(scene.visual) }) + (madeOf ? ` ${madeOf}` : ""), sceneUrl: fromTwo, designUrls: [await calmFaceFor(who)], aspect }));
          pic = await draw();
          // (…and it is THEIR face: the first close-up this engine made was of somebody else — eyebrows to mouth is all
          //  there is to know them by, so it is looked at against the portrait, and drawn again once)
          const theirs = async (p: string): Promise<boolean> => (await onlyOneSeen(abs(p))) && (await characterIsIn(abs(p), faceFor(who)));
          if (pic && !(await theirs(pic))) {
            console.log(`[testmovie] shot ${i + 1}: the close-up is not ${who} alone — drawn again`);
            pic = await draw();
            if (pic && !(await theirs(pic))) { console.log(`[testmovie] shot ${i + 1}: still not ${who} alone — the shot is the two of them`); pic = null; }
          }
          if (pic) console.log(`[testmovie] shot ${i + 1}: a SILENT CLOSE-UP of ${who} — an extreme close-up, a slow push-in, nobody speaks (their portrait rode along)`);
        }
      } else if (who) {
        const yes = (a: string): boolean => !/^\s*no\b/i.test(a);
        // (in a shot one of the two is alone in, the other is not named at all — "JAMAL is NOT in this shot" names him)
        const draw = async () => removeLetterbox(await renderDrawnShot({ prompt: movePicture({ name: who, where: whereAt[i], side: sideFor(who), run: moveRuns(scene.visual), other: soloName ? "" : [spkA, spkB].find((n) => !!n && nameTok(n) !== nameTok(who)) || "" }) + (madeOf ? ` ${madeOf}` : ""), sceneUrl: fromTwo, designUrls: [], aspect }));
        pic = await draw();
        if (pic && !yes(await lookAt(abs(pic), oneFigureAsk))) {
          console.log(`[testmovie] shot ${i + 1}: the move's picture is not ONE figure — drawn again`);
          pic = await draw();
          if (pic && !yes(await lookAt(abs(pic), oneFigureAsk))) { console.log(`[testmovie] shot ${i + 1}: still not one figure — the shot is the two of them`); pic = null; }
        }
        if (pic) console.log(`[testmovie] shot ${i + 1}: a MOVE — ${who} ${moveRuns(scene.visual) ? "runs" : "walks"} away through ${locKeyAt(i).slice(0, 40)}, seen from behind (the camera holds)`);
      }
      await say(alive);
      if (pic) { seedAbs = abs(pic); beatOn = who; single = true; soloRun++; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i); }
      // (a beat that is the FIRST shot of a new place hands on THAT place's own picture — the last frame that had the two
      //  is still the place before's)
      if (pic && tr === "location") twoFrame = runSolo ? soloRunPic : master.url;
      // (ROUND 15 · S4 — ACTED_RETURN_STATE: …the place as the story left it, when the first shot back drew one. Off: as above.)
      if (pic && tr === "location" && !runSolo && returnPicAt(i)) twoFrame = returnPicAt(i);
      // (ONLY when the picture did not come. This was an `else` of the line above until the review of 2026-12-01: every
      //  beat that was not the first shot of a new place had its picture, then lost its rules — tests/acted-grammar.test.ts)
      if (!pic) { if (beat !== "react" || photoCuts) console.error(`[testmovie] shot ${i + 1}: the ${beat}'s picture did not come — the shot is a wordless shot of the two`); beat = null; }
    } else if (beat === "hold") console.log(`[testmovie] shot ${i + 1}: a HOLD — the two, nobody speaks, ${beatSecs[i] || SILENT_SHOT_SECONDS} s${i === 0 ? " (it opens the film)" : ""}`);
    if (!single) soloRun = 0;
    // …and OVER THE SHOULDER in a photoreal film: a mid-film line that is not a single, every other one — the speaker's
    // face to us. (A drawn film's is drawn below, where its new angles are; a photoreal film otherwise runs on from
    // the last frame, so its cut is made here.) A picture that will not come leaves the shot as it always was.
    const photoOverSide = sideFor(speaker || "");
    if (!seedAbs && !single && photoCuts && master?.url && !silent && !turnB && !!speaker && !!otherOf && !revealed && !sighted && (!cutDeed || ownDeed) && tr !== "location" && !soloMarked
      && i > 0 && i < treatment.scenes.length - 1 && (photoOverSide === "left" || photoOverSide === "right") && (planned ? planned === "over" : overCount++ % 2 === 0)) {
      const overFace = await calmFaceFor(speaker);
      // (…and the sighted one, HELD in this place — round 6, fix 5: drawn from a picture that shows them, they are kept where
      //  it has them; the eighth film's shot 3 was cut from a frame they had left, and the bed behind her was empty)
      const overFrom = twoFrame || prevFrameUrl || shownAt(i) || master.url;
      const heldHere = figureHold && i > figureHold.from && i < figureHold.until && locKeyAt(i) === figureHold.place ? figureHold : null;
      const overKeeps = heldHere && (await whoSeen(overFrom, `${heldHere.who}${heldHere.look ? ` (${heldHere.look})` : ""}`))?.figure === true ? figureKept(heldHere.who) : "";
      const overAsk = async () => removeLetterbox(await renderDrawnShot({
        prompt: filmOverShoulderPicture({ where: whereAt[i], speaker, speakerSide: photoOverSide, other: otherOf, face: !!faceFor(speaker), kept: [keptSo, madeOf, grammar.beats ? heldFace(speaker, stillFeeling) : "", overKeeps].filter(Boolean).join(" ") }),
        sceneUrl: abs(overFrom)!, designUrls: [overFace], aspect,
      }));
      let pic = await overAsk();
      if (pic) pic = await topHeld(pic, speaker, "over-the-shoulder shot", overAsk);
      // (…and the face turned to us is THAT ACTOR's — item B: faceLooked)
      if (pic) pic = await faceLooked(pic, speaker, "over-the-shoulder shot", overAsk);
      // (ROUND 14 · S3 — its still is looked at for a smile too, and what it read is recorded: never drawn again — an
      //  over-the-shoulder's face is small and to one side, and the read missed the eleventh film's shot 4 there: lookGate "look")
      const overLook = pic ? lookGate("over") : "";
      if (pic && overLook) pic = await stillLooked(pic, overLook, true, async () => null);
      if (pic) {
        seedAbs = abs(pic); overShoulder = true; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i);
        console.log(`[testmovie] shot ${i + 1}: over ${otherOf}'s shoulder — ${speaker}'s face to us (photographed)`);
      } else console.error(`[testmovie] shot ${i + 1}: the over-the-shoulder picture did not come — the shot runs on as before`);
    }
    // (OUR ACTORS AS ELEMENTS — take-elements.server.ts: over the shoulder the listener is a back and a shoulder; their frontal
    //  picture would gain nothing and could turn them round to the lens, so only the speaker is handed to Kling)
    if (overShoulder && otherOf) shotBacks.set(i, otherOf);
    // A LINE SAID IN A ONE-PERSON PLACE is filmed as a one-person shot: told what a single is told (one person, one voice,
    // nobody else in the frame) — but it is no cut-in: it starts from the place's own picture or carries on from the last
    // frame there, and hands its own last frame on (`soloSpoken`, where the chain is advanced).
    const soloSpoken = !!soloName && !silent && !!speaker && !single;
    if (soloSpoken) single = true;
    // (…and a shot that carries on in a ONE-PERSON place always grows out of the last frame there, else its own picture:
    //  never a new angle or a re-anchor — both are asked for with BOTH of the two's photos and "the same two people", and
    //  would draw the other one into the room)
    // (…and in the solo STRETCH — item A — out of the last frame of the one alone, else the stretch's own picture: never
    //  the place's picture of the two, in which the other stands)
    if (!seedAbs && runSolo) { seedAbs = (i > (runPlan?.from ?? i) ? abs(prevFrameUrl) : undefined) || abs(soloRunPic); sinceAnchor = 0; }
    if (!seedAbs && soloName && master?.url && tr !== "location") { seedAbs = abs(prevFrameUrl) || abs(master.url); sinceAnchor++; }
    // (ROUND 15 · S4 — ACTED_RETURN_STATE: the first shot back starts from the place as the story left it — drawn above, returnSeed —
    //  a straight cut, never the board's picture with the twelfth film's patient back in her bed. Off: "", the branches below as before.)
    if (!seedAbs && returnSeed) { seedAbs = abs(returnSeed); sinceAnchor = 0; if (i > 0) softSeams.add(i); }
    if (!seedAbs && master?.url) {
      if (tr === "location") {
        seedAbs = abs(master.url); sinceAnchor = 0; if (i > 0) softSeams.add(i);
      } else if (tr === "angle" && !(drawn && i > 0)) {
        // (a DRAWN film's new angle is drawn below, the drawn way — the whole ask on the good model, and its last one close)
        // (…of the place AS IT NOW IS: what a sighting there drew stays seen — shownAt)
        const reangled = await removeLetterbox(await renderSceneSeedChained(
          `${whereAt[i]}. A ${shotAt[i]} of the same scene — the identical room, lighting, wardrobe and people, only the camera angle changes.${prevFrameUrl ? ` ${SAME_INSTANT}` : ""}${drawn ? DRAWN_SAME : ""}${keptSo} ${NO_TEXT}`,
          abs(prevFrameUrl || shownAt(i) || master.url)!, [faceFor(spkA), faceFor(spkB)].filter((u): u is string => !!u), aspect,
        ));
        seedAbs = abs(reangled) || abs(prevFrameUrl) || abs(master.url); sinceAnchor = 0; softSeams.add(i); if (drawn) hardSeams.add(i);
      } else if (sinceAnchor >= ANCHOR_EVERY || (drawn && i > 0 && (!!prevFrameUrl || tr === "angle"))) {
        // RE-ANCHOR as an INTENTIONAL camera move (owner's call): still reseed from the
        // pristine master so faces / facial hair can't drift across a long film — but route
        // it through a FRESH ANGLE so the reset reads as a deliberate cut to a new camera,
        // not a snap back to the same frame. The generic framings (tighter / wider / lower)
        // fit ANY setting, and the master image keeps the identical room, lighting,
        // wardrobe and faces, so the angle change is grounded in the real scene.
        // (a drawn film ENDS close on the two of them — its last line was said by two small far-off figures in profile:
        //  "The Hour She Named", 2026-11-29)
        const ang = drawn ? (i === treatment.scenes.length - 1 ? DRAWN_ANGLES[3] : DRAWN_ANGLES[anchorCount++ % DRAWN_ANGLES.length]) : ANCHOR_ANGLES[anchorCount++ % ANCHOR_ANGLES.length];
        // (In a staged film whose shots HAPPEN, the master is the place as it was BEFORE anything was done in
        //  it. So the fresh seed is asked for at THIS shot's moment — the two doing what the scene now has
        //  them doing — not "in the same positions"; each still on the SIDE of the frame the master has them
        //  on, which is how a line finds its mouth. Any other film: the words it always had.)
        const now = stagingOf(master) ? clipEvent(eventAt(i), 110) : "";
        // (a moment that is a sound from out of sight is HEARD, not drawn — acted-staging.ts → HEARD_NOT_DRAWN)
        const unheard = now && heardIn(eventAt(i), [spkA, spkB, ...peopleNames])?.unseen ? ` ${HEARD_NOT_DRAWN}` : "";
        // OVER THE SHOULDER: a mid-film two-shot with a speaker, every other one — the speaker's face to us, the listener
        // a shoulder at their own edge (never the film's last shot: that is the close one of the two of them)
        const overSide = sideFor(speaker || "");
        overShoulder = drawn && (!cutDeed || ownDeed) && !!speaker && !!otherOf && (overSide === "left" || overSide === "right") && !silent && !turnB && i < treatment.scenes.length - 1 && overCount++ % 2 === 0;
        if (overShoulder) console.log(`[testmovie] shot ${i + 1}: over ${otherOf}'s shoulder — ${speaker}'s face to us`);
        const reangled = await removeLetterbox(overShoulder ? await renderDrawnShot({
          prompt: drawnOverShoulderPicture({ where: whereAt[i], speaker: speaker!, speakerSide: overSide as "left" | "right", other: otherOf, kept: [keptSo, madeOf].filter(Boolean).join(" "), comp }),
          sceneUrl: abs(twoFrame || prevFrameUrl || shownAt(i) || master.url)!, designUrls: [faceFor(speaker!)], aspect,
        }) : drawn ? await renderDrawnShot({
          prompt: drawnTwoShotPicture({ where: whereAt[i], angle: ang, left: master.aOnLeft ? spkA : spkB, right: master.aOnLeft ? spkB : spkA, now: now && !prevFrameUrl ? `${now}${unheard}` : "", kept: [keptSo, madeOf].filter(Boolean).join(" "), comp }),
          sceneUrl: abs(prevFrameUrl || shownAt(i) || master.url)!, designUrls: [faceFor(spkA), faceFor(spkB)], aspect,
        }) : await renderSceneSeedChained(
          now && !prevFrameUrl
            ? `${whereAt[i]}. ${ang} of the same scene — the identical room, lighting, wardrobe and the same two people on the same sides of the frame, ONLY the camera angle changes. At this moment: ${now}${unheard}${drawn ? DRAWN_SAME : ""}${keptSo} ${NO_TEXT}`
            : `${whereAt[i]}. ${ang} of the same scene — the identical room, lighting, wardrobe and the same two people in the same positions, ONLY the camera angle changes.${prevFrameUrl ? ` ${SAME_INSTANT}` : ""}${drawn ? DRAWN_SAME : ""}${keptSo} ${NO_TEXT}`,
          // (from the place AS IT NOW IS: a re-anchor after a sighting keeps what was seen — shownAt)
          abs(prevFrameUrl || shownAt(i) || master.url)!, [faceFor(spkA), faceFor(spkB)].filter((u): u is string => !!u), aspect,
        ));
        // (a re-anchor that will not come falls back to the place AS IT NOW IS — never the pristine master, where the door
        //  the story zipped shut is open again: review of S12; and since the sixth film, AS THE FILM LEFT IT — placeLeft)
        seedAbs = abs(reangled) || abs(placeLeft(i) || shownAt(i) || master.url); sinceAnchor = 0; softSeams.add(i); if (drawn) hardSeams.add(i);
      } else {
        seedAbs = abs(prevFrameUrl) || abs(master.url); sinceAnchor++;
      }
    }
    if (!seedAbs) {
      // Non-two-hander (or the master couldn't render): chain if we can, else compose the
      // seed from the locked faces of the cast in THIS shot so the actors hold shot-to-shot.
      seedAbs = abs(prevFrameUrl);
      if (!seedAbs) {
        const shotCastRefs = actorsInScene(castActors, scene).map((c) => abs(c.faceUrl)).filter((u): u is string => !!u);
        seedAbs = abs(await renderSceneFrame({ sceneVisual: scene.visual, sceneHint: tmpl.sceneHint, castText: castBible, styleRefUrl: castRefAbs, castRefUrls: shotCastRefs, aspect, creatureCast: castHasCreature }));
      }
    }
    if (!seedAbs) throw new Error(`[testmovie] scene ${i + 1}: no seed frame`);
    // A SPOKEN SHOT OF THE TWO STARTS FROM A PICTURE OF THE TWO (round 6, fix 3 — ACTED_SPEAKER_SEEN). The eighth film's
    // shot 5 — VALENTINA's line — grew out of the frame the sighting's take ended on, which had lost her: her line played over
    // JAMAL alone, and her deed (the watch) was drawn onto the patient. A spoken shot of the two carried on from a frame is
    // LOOKED at for both of them first; one missing — the place as the film left it, else as it now is, else its own picture
    // of the two — and a straight cut. Never a cut-in, a one-person place or stretch, a reveal, a sighting, a frame the
    // maker approved, or a shot already on its place's picture.
    // (THE SIGHTED ONE, HELD — round 6, fix 5: a shot here before the story moves them is told they stay as they are when its
    //  start picture shows them, and is never told of them when it does not — told, the engine draws them back in. The one
    //  read of the start picture answers both questions: are the two in it, and are they.)
    const heldFig = figureHold && i > figureHold.from && i < figureHold.until && locKeyAt(i) === figureHold.place && !(beat && beat !== "hold") && !single ? figureHold : null;
    const heldAsk = heldFig ? `${heldFig.who}${heldFig.look ? ` (${heldFig.look})` : ""}` : undefined;
    if (speakerSeenOn() && photoCuts && isTwoHander && !silent && !!speaker && master?.url && !single && !overShoulder && !soloName && !runSolo && !revealed && !sighted && !approvedFrames[i] && !opened && i > 0 && seedAbs !== abs(master.url)) {
      if (!bothSeen(await whoSeen(seedAbs, heldAsk))) {
        let fell = "";
        for (const [what, u] of [["the place as the film left it", placeLeft(i)], ["the place as it now is", shownAt(i)]] as Array<[string, string]>) {
          if (u && abs(u) !== seedAbs && bothSeen(await whoSeen(u, heldAsk))) { seedAbs = abs(u)!; fell = what; break; }
        }
        if (!fell) { seedAbs = abs(master.url)!; fell = "the place's own picture of the two"; }
        // (ROUND 15 · S4 — ACTED_RETURN_STATE: …in a visit drawn as the story left it, THAT picture — read with both when it was kept —
        //  never the place's first, where the twelfth film's patient lay in the bed shot 10 found empty. Off: as the line above.)
        if (fell === "the place's own picture of the two" && returnPicAt(i)) { seedAbs = abs(returnPicAt(i))!; fell = "the place's picture as the story left it"; lookNote(i, "stateBack", "start frame lost a face - starts from the place as the story left it"); }
        sinceAnchor = 0; softSeams.add(i); hardSeams.add(i);
        console.log(`[testmovie] shot ${i + 1}: its start frame has NOT both of the two (${speaker}'s line would play over a picture without them) — it starts from ${fell} instead, a straight cut`);
      }
    }
    // THE SHOT GATE · G1 — THE START STILL (shot-gate.server.ts → still). Every path a start still comes by ends above, so this is the
    // one place every still passes: the twelfth film's shot 12 started on the board's picture of room nine, the patient lying in
    // the bed shot 10 had found empty (seed12 is seed01, byte for byte), and shot 2 on a picture from BEFORE shot 1's take. The
    // still is held against the sheet — its moment stamp, the same picture as another moment's, the previous take's start rather
    // than its end, and the calibrated questions — and a fault is fixed with a picture the engine already has (each one put through
    // the WHOLE check, BOTH for a shot of the two), else ONE "change only this" edit, else FLAGGED. What it starts on instead is a
    // straight cut, and every word and picture below is built from it. Off: nothing here runs.
    const gateKind = gate.mode === "off" ? null : stillKindOf({ approved: !!approvedFrames[i], opened, revealed, sighted, beat: beatOn ? beat : null, single, over: overShoulder, solo: runSolo || !!soloName, returned: !!returnSeed && seedAbs === abs(returnSeed), chained: !!prevFrameUrl && seedAbs === abs(prevFrameUrl), place: !!master?.url && seedAbs === abs(master.url) });
    const gateStill = !gateKind ? null : await gate.still({
      i, kind: gateKind, seed: seedAbs, names: [spkA, spkB], spoken: !silent && !!speaker, master: master?.url, lastFrame: lastClipFrame,
      alts: { lastClipFrame, placeLeft: placeLeft(i), returnPicAt: returnPicAt(i), shownAt: shownAt(i), master: master?.url },
      earlier: shotSeeds, stillRead: shotLooks[i]?.still, prevClip: i > 0 ? clips[i - 1] : null,
      sides: Object.fromEntries([spkA, spkB].filter((n): n is string => !!n).map((n) => [n, sideFor(n)])), kept: stateNow(placeBefore) || null,
    });
    if (gateStill && gateStill.seed && gateStill.seed !== seedAbs) { seedAbs = gateStill.seed; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i); }
    // (the room after its light went out — darkened once from whatever this shot starts from; a chained frame is already dark)
    if (darkShots.has(i) && seedAbs && !/\/renders\/(?:dark-|tmf-)/.test(seedAbs)) {
      const d = await lightsOutPicture(seedAbs, (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, ""));
      if (d) { seedAbs = abs(d) || seedAbs; console.log(`[testmovie] shot ${i + 1}: starts in the dark — its picture with the light gone`); }
    }
    const heldShown = heldFig ? ((await whoSeen(seedAbs, heldAsk))?.figure ?? null) : null;
    // (…and ROUND 12's repair: a sighting that could not be seen at a glance twice is not used, and its one is left out of the
    //  clip's words the same way — sightUnseen; unset: as before)
    const clipWords = heldFig && heldShown === false ? withoutFigure(eventAt(i), heldFig.who) : sightUnseen ? withoutFigure(eventAt(i), sightUnseen) : eventAt(i);
    if (heldFig) console.log(`[testmovie] shot ${i + 1}: ${heldFig.who} is held here — ${heldShown === true ? "its start picture shows them: told they stay exactly as they are" : heldShown === false ? `its start picture does not show them: never told of them${clipWords !== eventAt(i) ? ` (its words: ${clipWords.slice(0, 120) || "(a held, quiet beat)"})` : ""}` : "whether its start picture shows them could not be read: nothing more is said"}`);
    // THE PICTURE OF A CHANGE, AND THE SHOT THAT MAKES IT (S12 — above, and acted-staging.ts → changePicture). This shot's
    // scene does something to its place that is not already so — zips the tent door shut, wedges the bag against it: the
    // change is DRAWN as an edit of this shot's OWN start picture (whatever seeds it — the chained last frame, a
    // re-anchor, the master, a sighting), ONE thing changed and a hand still on it, LOOKED at like every film picture,
    // and checkpointed the moment it is drawn. The shot then starts on its picture and ENDS on that one (the engine's end
    // frame), and every later picture there grows out of it (shownAt). On nano-banana-pro, then Seedream 4.5 — drawn from
    // Episode 2's own first frame and looked at: both zipped the door shut with her hand on the pull; flux-kontext-pro
    // blacked the lake out and left the door OPEN, and a wrong end frame is worse than none, so it is not asked. About 15
    // cents a change. Never the reveal (its picture is the moment), never a frame the maker approved; a picture that will
    // not come leaves the shot as it is made today.
    // (never the reveal's shot at all — drawn or not: one whose thing would not come is acted as `implied`, the two
    //  reacting to what is never seen, and ending it on "the zipper drawn up a hand's width" opens the door on nothing.
    //  Review of S12, 2026-11-25.)
    const placeChange = placeOn && !revealed && !lastReveal && !approvedFrames[i] ? changeAt(i) : null;
    const changing = !!placeChange && changesState(placeBefore, placeChange);
    let endImage: string | undefined;
    if (changing && placeChange && master?.url) {
      const words = changeEndLine(placeChange);
      let pic = changes[i]?.url && changes[i].words === words ? changes[i].url : "";
      if (!pic) {
        const ask = changePicture({ change: placeChange, sides: [spkA, spkB].filter((n): n is string => !!n).map((n) => ({ name: n, side: sideFor(n) })), kept: stateNow(stateApart(placeBefore, placeChange)), outdoors });
        for (const [model, input] of [
          ["google/nano-banana-pro", { prompt: ask, image_input: [seedAbs], aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
          ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(ask), image_input: [seedAbs], aspect_ratio: aspect, size: "2K", max_images: 1 }],
        ] as Array<[string, Record<string, unknown>]>) {
          if (!ask || pic) break;
          try {
            const drawn = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), "jpg"));
            pic = drawn ? (await clothedOrDropped(drawn, aspect)) || "" : "";
          } catch (e) { console.error(`[testmovie] shot ${i + 1}: the picture of what it does to its place on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
        }
        if (pic) {
          // (it shut a door of cloth: what was outside is out of the picture now — thingFarAt)
          changes[i] = { url: pic, words, ...(shutCloth(applyChange(null, placeChange)) ? { hides: true } : {}) };
          await ckpt({ ckChanges: JSON.stringify(changes) });
        }
      }
      // (…but a shot that OPENS something does not END on its picture: it is drawn — every later picture there grows out
      //  of the door as it now is — and the take is free. The edit is told "nobody else appears", so "she opens the door
      //  to find him standing there" would be forced to end on an empty doorway; and "the zipper creeps up an inch" is
      //  drawn as a door hanging open. Shutting and blocking are what the engine never finished: those end on it. Review
      //  of S12, 2026-11-25.)
      if (pic && placeChange.now === "open") console.log(`[testmovie] shot ${i + 1}: it opens something — drawn for the shots after it, the take not held to it`);
      else if (pic) { endImage = abs(pic); console.log(`[testmovie] shot ${i + 1}: it ends on what it does to its place — ${words.slice(0, 140)}`); }
      else console.error(`[testmovie] shot ${i + 1}: the picture of what it does to its place did not come — the shot is made as it always was`);
    }
    // THE DEED (acted-staging.ts, 2026-11-29): the scene has one of the two DO something with their hands — lay the sweater
    // on the table, press the dryer door shut. Told in words alone it was not played. So it is DRAWN, as an edit of this
    // shot's own start picture, LOOKED at like every film picture, and the take ENDS on it; the next shot grows out of
    // the take's real last frame, so what was done stays done. A photographed, staged two-hander only; never a shot that
    // already ends on a change of its place (S12), a reveal, a sighting, a single, or a frame the maker approved. A
    // picture that will not come leaves the shot as it is made today. About 15 cents a deed. ACTED_DEEDS=off: none.
    let deedLine = "";
    if (!endImage && !changing && staged && !cartoon && isTwoHander && process.env.ACTED_DEEDS !== "off" && master?.url && stagingOf(master)
      && !single && !runSolo && !revealed && !lastReveal && !sighted && !approvedFrames[i] && !opened) {
      const deedFound = deedOf(eventAt(i), [spkA, spkB]);
      // (round 15 — ACTED_DEED_NOUNS: the twelfth film's corridor, "under the humming fluorescent lights", was drawn a deed's end
      //  picture with a hand on its clock. A deed word used as a noun is no deed now; when that is what turned one away, it is said.)
      const deedNoun = !deedFound && deedNounsOn() ? deedNounOf(eventAt(i), [spkA, spkB]) : "";
      if (deedNoun) {
        console.log(`[testmovie] shot ${i + 1}: no deed is drawn — "${deedNoun}" is a thing in its words, not something done (ACTED_DEED_NOUNS)`);
        lookNote(i, "deed", `none - "${deedNoun}" is a thing, not a deed`);
      }
      // (…and never onto a picture without its doer — round 6, fix 3, ACTED_SPEAKER_SEEN: the eighth film's watch went to the
      //  patient, the only woman in a frame that had lost VALENTINA. Its start picture is the place's own, or shows both.)
      const doerSeen = !deedFound || !speakerSeenOn() || seedAbs === abs(master.url) || bothSeen(await whoSeen(seedAbs, heldAsk));
      if (deedFound && !doerSeen) console.log(`[testmovie] shot ${i + 1}: its deed (${deedFound.by}) is NOT drawn — its start picture has not both of the two in it`);
      const deed = doerSeen ? deedFound : null;
      if (deed) {
        // (…and the sighted one HELD here, in its start picture, stays in the deed's picture — the take ENDS on it: the repair of
        //  round 6. Said FIRST: deedPicture keeps 320 characters of what is kept. heldFig is only ever set with ACTED_SIGHT_HOLD.)
        const deedKeeps = heldFig && heldShown === true ? figureKept(heldFig.who) : "";
        const deedAsk = deedPicture({ deed: deed.words, sides: [spkA, spkB].filter((n): n is string => !!n).map((n) => ({ name: n, side: sideFor(n) })), kept: [deedKeeps, placeNow, madeOf].filter(Boolean).join(" "), outdoors });
        // (…and when its words name a thing an insert showed — the sixth film, item 5 — that insert's picture is its SECOND
        //  image, and it is told so: the note handed over is the note the film showed. Both editors take two pictures.
        //  Drawn from the station's own frame and looked at: asked the old way, JAMAL held out a WHITE card; handed the
        //  insert, the same small pale-yellow handwritten note the pillow had.)
        const deedThing = thingAgain && deedAsk && namesThing(deedAsk, thingAgain.head) ? [abs(thingAgain.url)!] : [];
        const ask = deedThing.length && thingAgain ? `${deedAsk} ${sameThingNote(thingAgain.head, "the SECOND image", { reads: againReads })}` : deedAsk;
        if (deedThing.length && thingAgain) console.log(`[testmovie] shot ${i + 1}: its deed is handed the ${thingAgain.head} the insert showed, as its second image`);
        let pic = "";
        for (const [model, input] of [
          ["google/nano-banana-pro", { prompt: ask, image_input: [seedAbs, ...deedThing], aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
          ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(ask), image_input: [seedAbs, ...deedThing], aspect_ratio: aspect, size: "2K", max_images: 1 }],
        ] as Array<[string, Record<string, unknown>]>) {
          if (!ask || pic) break;
          try {
            const done = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), "jpg"));
            pic = done ? (await clothedOrDropped(done, aspect)) || "" : "";
          } catch (e) { console.error(`[testmovie] shot ${i + 1}: the picture of its deed on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
        }
        if (pic) { endImage = abs(pic); deedLine = deedEndLine(deed.words); console.log(`[testmovie] shot ${i + 1}: it ends on its deed done (${deed.by}) — ${deed.words.slice(0, 140)}`); }
        else console.error(`[testmovie] shot ${i + 1}: the picture of its deed did not come — the shot is made as it always was`);
      }
    }
    // THE SHOT GATE · G2 — THE END FRAME (shot-gate.server.ts → end). The take morphs toward its end frame: the twelfth film's monitor
    // popped in, and a deed's picture brought shot 6 a stranger's arm and a second clock. An end frame with a gating fault is dropped
    // (free: the take ends where the engine takes it, and its "by the end" words go with a deed's); a CHANGE of the place (a door shut)
    // is drawn once more first, through the gate's own ladder — dropped only if that fails too, and then the change is lost for the
    // shots after it (shownAt forgets it), which the gate says. Off: nothing here runs.
    if (gate.mode !== "off" && endImage) {
      const gateChange = !deedLine && !!changes[i]?.url && abs(changes[i].url) === endImage;
      const gateEnd = await gate.end({
        i, end: endImage, seed: seedAbs, change: gateChange, deed: !!deedLine, words: gateChange ? changes[i].words : deedLine || null,
        redraw: gateChange && placeChange ? { ask: changePicture({ change: placeChange, sides: [spkA, spkB].filter((n): n is string => !!n).map((n) => ({ name: n, side: sideFor(n) })), kept: stateNow(stateApart(placeBefore, placeChange)), outdoors }), images: [seedAbs] } : null,
      });
      if (!gateEnd.ok) {
        if (gateChange) { delete changes[i]; await ckpt({ ckChanges: JSON.stringify(changes) }); }
        endImage = undefined; deedLine = "";
      } else if (gateEnd.redrawn && gateEnd.end && gateEnd.end !== endImage) {
        endImage = gateEnd.end;
        if (gateChange) { changes[i] = { ...changes[i], url: gateEnd.end }; await ckpt({ ckChanges: JSON.stringify(changes) }); }
      }
    }
    // Does this shot CONTINUE the last one (seeded from its final frame)? Then its opening frames are
    // what makes the cut invisible and must survive the trim. Any other seed is a new picture: that seam
    // gets the softer dissolve, and the shot may simply start on its line.
    const chained = i > 0 && !!prevFrameUrl && seedAbs === abs(prevFrameUrl);
    if (i > 0 && !chained) softSeams.add(i);
    // (THE FILM'S GRAMMAR: the cut BACK from an insert, a close-up or a move is a straight one, as the cut into it was)
    if (i > 0 && cutBack) { softSeams.add(i); hardSeams.add(i); }
    // (…and that shot is back in the staging the place had BEFORE the beat's picture — it is cut from the last frame that
    //  had the two, not from the insert: without this it would be told what an unstaged shot is told, and so would
    //  every shot that continues it)
    const afterBeat = cutBack;
    if (afterBeat && chained && backStaging) chainStaging = backStaging;
    cutBack = !!beat && beat !== "hold";
    // (two beats in a row — an insert, then a close-up — keep the staging from before the first)
    if (cutBack) backStaging = tr === "location" ? stagingOf(master) : afterBeat ? backStaging : chainStaging;
    // …and a cut to ANOTHER PLACE, or to the reveal, is a straight cut — never a dissolve; so is the cut to a SIGHTING
    // (the film cuts to what they see)
    if (i > 0 && !chained && (tr === "location" || revealed || !!sighted)) hardSeams.add(i);
    // NO DISSOLVE BETWEEN TWO ANGLES (item D, 2026-12-01 — acted-grammar.ts → seamOf). The fourth film cross-dissolved out
    // of an over-the-shoulder into the wide: a frame held both pictures, ghosted. A single and an over-the-shoulder were
    // cut INTO straight, but the shot after one is seeded from the last frame that had the two — which `chained` reads as
    // "continues the last shot", so it got the 5-frame dissolve; and a new angle or a re-anchor got the 10-frame one. In a
    // film with the grammar a dissolve is now only ever between two pictures that are the SAME picture: this shot's seed
    // is the REAL last frame of the clip before it (`continues`). Every other seam is a straight cut.
    const continues = i > 0 && !!lastClipFrame && seedAbs === abs(lastClipFrame);
    const seamWas = hardSeams.has(i) ? "hard" : softSeams.has(i) ? "reframe" : "soft";
    if (i > 0 && grammar.on && seamOf({ grammar: true, continues, hard: hardSeams.has(i), reframe: softSeams.has(i) }) === "hard") { softSeams.add(i); hardSeams.add(i); }
    if (i > 0 && grammar.on) console.log(`[testmovie] shot ${i + 1}: joined to shot ${i} by ${hardSeams.has(i) ? `a STRAIGHT CUT${seamWas === "hard" ? "" : ` (it would have been a ${seamWas === "reframe" ? "10" : "5"}-frame dissolve between two different pictures)`}` : "the 5-frame dissolve — it continues that shot's last frame"}`);
    // THE STAGING THIS SHOT IS PLAYED IN (acted-staging.ts) is that of the PICTURE it grows out of: the
    // location's own master, or a re-anchor on it. A frame the maker approved, an angle they added by hand,
    // a seed composed without a master — none of those is a staged picture, and its shot is told what a shot
    // was always told. A shot that continues the last one keeps the staging of the picture before it.
    // (a SIGHTING is an edit of the place's own staged picture — its staging, whatever angle the script asked for)
    if (!chained) chainStaging = approvedFrames[i] || !master?.url || (tr === "angle" && !sighted) ? null : stagingOf(master);
    // (the last episode's last frame is no staged picture — the two stand as that film left them, like a frame the maker
    //  approved: its shot is told what a shot was always told, and the shots that continue it keep that)
    if (opened) chainStaging = null;
    // (a single is no staged two-shot: its clip is told what a single is told)
    if (single) chainStaging = null;
    // (…and neither is a shot of the solo stretch: the staging is of the TWO — "both stay in frame on their own sides")
    if (runSolo) chainStaging = null;

    // Veo prompt: ONE speaker talks a full beat (clean single voice), the other
    // present and reacting; two-shot; voice pinned consistent; NO on-screen text.
    // Pin the speaker's voice to the timbre the merchant cast (Veo has no voice
    // reference, so a concrete described timbre is the lever that holds it steady).
    const voiceDescFor = (name: string): string => {
      if (!name) return "";
      const key = fnm(name);
      // (ROUND 14 · S3 — ACTED_VOICE_PLAIN, acted-grammar.ts → voicePlain: in a horror film that sentence says the VOICE, not a mood.
      //  The eleventh film's takes were all told "soft and soothing, bright and sure of itself" (VALENTINA) and "warm and steady,
      //  warm" (JAMAL) beside their frightened lines. Said so to the clip only — the film's one sentence, the cast's stored
      //  voice and the catalog are not changed; still word for word the same in every shot. Off, or any other genre: as it was.)
      if (grammar.restraint && voicePlainOn() && filmVoices.has(key)) return voicePlain(filmVoices.get(key)!);
      // (ONE VOICE PER PERSON: the sentence built once for this film, word for word in every shot — filmVoices, above)
      if (filmVoices.has(key)) return filmVoices.get(key)!;
      const a = castActors.find((c) => fnm(c.name) === key);
      // a cartoon's or a creature's voice, in the words it was designed in — the video model acts it
      const acted = a ? characterVoice(a.voiceId) : null;
      if (acted) return ` ${name}'s voice is ${acted.style}; keep this exact voice in every shot.`;
      const v = a && a.voiceId ? AVATAR_VOICES.find((x) => x.id === a.voiceId) : undefined;
      return v ? ` ${name}'s voice is ${v.blurb.toLowerCase()} (a ${v.label.toLowerCase()} ${v.gender === "f" ? "female" : "male"} voice); keep this exact voice in every shot.` : "";
    };
    const speakerVoiceDesc = voiceDescFor(speaker);
    // Point Veo at the RIGHT face: in the two-shot both people are visible, so name the
    // speaker by their SIDE of the frame (detected above) — otherwise Veo animates the
    // wrong brother's mouth and the line comes out of the wrong person (owner's bug).
    const sSide = sideFor(speaker);
    const oSide = sSide === "left" ? "right" : sSide === "right" ? "left" : "";
    const sideB = turnB ? (sideFor(turnB.speaker) || oSide) : "";
    // HOW to say it — Veo reads flat unless told the emotion. Use the scripter's per-beat
    // tone if present, else infer from the words, and hard-ban mumbling + dead air.
    const tone = (scene.tone || "").trim();
    // …and THE FACE it is said with (acted-staging.ts → faceNote): in a horror film neither of the two smiles,
    // in any film the one who says a frightened line does not — unless the script makes the smile the horror.
    // (The owner's knocking film: the older sister smiled through its most frightening line. The delivery said
    // how the line SOUNDS; nothing said what her face does.)
    const otherName = soloName ? "" : [spkA, spkB].find((n) => !!n && fnm(n) !== fnm(speaker)) || "";
    // (…and, since 2026-12-01, THE FEELING OF THE LINE, UNDERPLAYED — the owner: "there needs to be slight emotions also, not
    //  too much, not too little": the speaker's face is told the shot's own feeling — the writer's "feel", else its TONE —
    //  held in, in the eyes and the set of the mouth; never a grin unless the line is a joke or warm, never bulging eyes
    //  or a pout, never blank. It rides in `face`, with the delivery, which the prompt builder never drops: faceNote, above.)
    // (the review of the overfit audit §4.1, 2026-12-06 — `feel`: a horror line whose FEEL is fear keeps the fear note whatever its
    //  tone; the owner: "There can be grins in horror movies homie" — a joke still follows its tone)
    const face = staged && !silent ? faceNote({ horror, tone, visual: scene.visual, speaker, other: turnB ? turnB.speaker : otherName, mood: tmpl.faceMood, feel: scene.feel }) : "";
    // (THE PROMPT IN BUDGET — item E, acted-grammar.ts → deliverLine: where the face is told its own feeling (heldClip), the
    //  delivery asks the emotion of the VOICE in one short sentence — 55 characters back for the look-note)
    // (…and WHAT IS SAID IS DONE, in a film that is not horror, in fewer words: a staged shot already keeps both in frame —
    //  acted-grammar.ts → SAID_IS_DONE; its 252 characters cost every non-horror two-shot its look-note. Repair of E.)
    const saidIsDone = !horror && !silent && !single ? (grammar.on ? (chainStaging ? SAID_IS_DONE : SAID_IS_DONE_FRAME) : DO_WHAT_IS_SAID) : "";
    const deliver = `${tone
      // (ROUND 13 — ACTED_HORROR_FACE: a light line in a horror film is said with its smiling parts out — "light, joking to break
      //  tension" → "light": Kling played "joking" with a laughing face — acted-grammar.ts → horrorTone)
      //  (the repair: only a LIGHT line, where horrorFace would say it — horrorLightHere, above; a tender or a loud one as written)
      ? grammar.beats && !!speaker && !creatureNamed(speaker) ? deliverLine(horrorLightHere ? horrorTone(tone) : tone)
      : `Deliver it ${tone} — put that exact emotion and energy into the voice, expressively, NEVER flat or monotone.`
      : `Deliver it with the REAL emotion the words carry — an angry line sounds angry, a threat sounds menacing, hurt shows as hurt — with natural intonation and emphasis, NEVER flat or monotone.`}${face ? ` ${face}` : ""}${saidIsDone ? ` ${saidIsDone}` : ""}`;
    // A SOUND THEY HEAR (acted-staging.ts → heardIn). When this shot's scene is a sound — a knock, footsteps, a
    // voice — the shot OPENS on it, heard alone, and its line answers it (heardTalk): the owner's knocking film
    // had "Tell me you heard that too" a whole shot before the knock was heard. Its sound rule lets that sound
    // be made, exactly as described; one from out of sight is made by nothing in the picture; the take is
    // longer by it (heardSeconds) and keeps its head (clipHearsFirst). Only where the scene is told to the clip
    // at all: a staged picture, in a film whose shots happen. (Never a reveal this film drew: its clip is told what
    // is in its picture instead of the scene's words — acted-staging.ts → revealClip.)
    // (…nor a SIGHTING: what they see is in its picture, so "nobody else appears" would be untrue — stagedRules → sighted)
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests":
    //  outside horror only a CUE — a knock, a ring, a shout — opens the shot on its sound; "soft music drifts…" is the place's
    //  own air, and the shot opens as any other: acted-staging.ts → heardIn `cueOnly`, heardIsCue)
    const heard = !silent && chainStaging && !implied && !revealed && !sighted ? heardIn(eventAt(i), [spkA, spkB, ...peopleNames], { cueOnly: !horror }) : null;
    // ROUND 14 — THE DOOR STRAIGHT AHEAD, IN THE CLIP (ACTED_SIGHT_AHEAD — acted-staging.ts → sightDoorAt, sightEyesTalk `ahead`). The
    // eleventh film's clip said "Through the door behind them, already in the picture, is the old patient…" and "Both keep their
    // eyes on her in the bed through the door behind them": with both heads twisted round to the lens the door WAS behind their
    // faces, every word was satisfied, and the line was played to us. A clip says what its KEPT still read. "yes" — the still
    // turned the two to the door (kept apart: `sightedAhead`): "through the open doorway in the MIDDLE of the picture". "no" — an
    // ahead sighting whose still would not turn them (kept as any sighting, its door's side MIDDLE): the words as before with only
    // "behind them" said as where the door IS in the picture. Read off what was kept, so a film picked up after a restart is told
    // the same. "" — not such a sighting, or the switch off: every word as before.
    const sightAheadClip: "yes" | "no" | "" = !sighted || !sightAheadOn() || plain || sightedShadow ? "" : sightedAhead ? "yes"
      // (…"no" only where a clip has such words to say — a spoken shot: a wordless one names no door)
      : !silent && sightings[i]?.side === "middle" && sightAheadFor({ ...sightAsk({ words: sighted.words, who: sighted.who, entry: sighted.entry, spoken: true, doorSide: "middle", speaker: turnB ? "" : [spkA, spkB].find((n) => !!n && fnm(n) === fnm(speaker)) || "" }).opts, keepPlace: sightPlaceOn(), moment: sighted.words }) ? "no" : "";
    if (sightAheadClip) {
      // (a still taken back after a restart was read before it: its record says what was kept)
      if (!shotLooks[i]?.ahead) lookNote(i, "ahead", sightAheadClip === "yes" ? "kept before a restart - turned to the door" : "kept before a restart - not turned: its door said in the MIDDLE of the picture");
      console.log(`[testmovie] shot ${i + 1}: the sighting's door is straight ahead — ${sightAheadClip === "yes" ? "its still turned the two to it: the clip is told they stay turned to that doorway, the open doorway in the MIDDLE of the picture" : "its still did not turn the two: the clip is told the words as before, its door in the MIDDLE of the picture"}`);
    }
    // ROUND 13 — WHERE THE ONE THEY SEE IS (ACTED_SIGHT_GAZE — acted-staging.ts → sightGazeAt): in a spoken sighting, "her in the bed",
    // through the door on the picture's side (read off the picture it was drawn from: sightings[i].side). The tenth film's clip placed
    // her "far off beyond them" — the empty corridor — and its listener, told "listening and reacting", looked down: the listener's
    // eyes are on her (drawnTalk `listen`), and both pairs are told where she is (sightEyesTalk `gaze`, below). Off: as before.
    const sightGazeAsked = sighted && !silent && !plain && !sightedShadow && !turnB && !!speaker ? sightAsk({ words: sighted.words, who: sighted.who, entry: sighted.entry, spoken: true }) : null;
    const sightGaze = sighted && sightGazeAsked && sightGazeAsked.eyes === "on" && sightGazeAsked.opts.gaze
      // (the repair — both reviews: the listener's words never a bare "her", which came straight after "only VALENTINA's mouth moves":
      //  "her in the bed", else the sighted one's name — sightGazeAt `named`)
      ? { at: sightGazeAt({ who: sighted.who, entry: sighted.entry, words: sighted.words, bed: !!sightGazeAsked.pose?.bed }), them: sightGazeAt({ who: sighted.who, entry: sighted.entry, words: sighted.words, bed: !!sightGazeAsked.pose?.bed, named: true }), door: seenThroughDoor(sighted.words), side: (sightAheadClip ? "middle" : sightings[i]?.side || "") as "left" | "right" | "middle" | "", ...(sightAheadClip ? { ahead: sightAheadClip } : {}) }
      : null;
    const voiceLine = single
      ? soloTalk({ speaker, line, deliver })
      : heard
      ? heardTalk({
          event: clipEvent(clipWords, i === treatment.scenes.length - 1 ? EVENT_MAX_LAST : EVENT_MAX), unseen: heard.unseen,
          speaker, side: sSide, line: turnB && turnB.speaker && turnB.line ? turnA.line : line, other: otherName, otherSide: oSide, deliver,
          reply: turnB && turnB.speaker && turnB.line ? { speaker: turnB.speaker, side: sideB, line: turnB.line } : null,
        })
      : (turnB && turnB.speaker && turnB.line)
      ? `This two-shot is a short back-and-forth between TWO people, one speaking at a time. FIRST, ${turnA.speaker}${sSide ? ` (on the ${sSide} side of the frame)` : ""} says, in accurate lip-sync: "${turnA.line}". THEN ${turnB.speaker}${sideB ? ` (on the ${sideB} side)` : ""} replies, in accurate lip-sync: "${turnB.line}". ONLY ONE person speaks at a time: ${turnA.speaker} goes FIRST — only ${turnA.speaker}'s mouth moves while ${turnB.speaker} stays silent, listening and reacting — THEN ${turnB.speaker} answers — only ${turnB.speaker}'s mouth moves while ${turnA.speaker} stays silent, listening. There are exactly TWO distinct voices: ${turnA.speaker}'s voice on the first line and ${turnB.speaker}'s voice on the second — they NEVER talk at the same time, never overlap, and NO third voice, murmur or gibberish appears anywhere. Each person says their line exactly ONCE, word for word, clearly and articulately, beginning right away with no long pauses, so the two lines fill the whole shot back-to-back. ${deliver}`
      : speaker && isTwoHander && (drawn || (!!sSide && !!chainStaging))
      ? drawnTalk({ speaker, side: sSide, other: otherName, otherSide: oSide, line, deliver, ...(sightGaze ? { listen: `eyes on ${sightGaze.them}` } : {}) })
      : speaker
      ? `${sSide ? `In this two-shot BOTH people are visible, but the ONLY one who speaks is the person on the ${sSide.toUpperCase()} side of the frame — that is ${speaker}. The person on the ${oSide.toUpperCase()} does NOT speak. ` : ""}There is ONLY ONE voice in this entire clip — ${speaker}'s. ${speaker}${sSide ? ` (on the ${sSide})` : ""} says exactly this one line and nothing else: "${line}". Say it through exactly ONCE, word for word — do NOT repeat, echo, loop or restate any word or phrase, and add no words that are not in the line. The MOMENT the line is finished, ${speaker} stops speaking and simply holds a natural, quiet expression for the rest of the shot — no extra, improvised or filler words. ${deliver} Speak CLEARLY and crisply — every word fully articulated and intelligible, no mumbling, slurring or trailing off — BEGIN speaking right away and keep a natural, connected pace, in accurate lip-sync. ONLY ${speaker}'s mouth moves. The OTHER character${oSide ? ` (on the ${oSide})` : ""} is COMPLETELY SILENT the whole time — absolutely no talking, murmuring, mumbling, whispering, muttering or background speech of any kind; their mouth stays closed and still, only listening and reacting. Do NOT generate any second voice, murmur or gibberish anywhere in the clip — one clear voice only. Keep ${speaker}'s voice the SAME as in every other shot.`
      : `Exactly ONE voice in the whole clip saying this line clearly and expressively (never monotone), every word articulate, no mumbling, beginning right away: "${line}". Say it through ONCE only — do NOT repeat, loop or restate any word, and add no words not in the line; the instant it is finished, stop speaking and hold a natural quiet expression for the rest of the shot. ${deliver} The other character is completely silent — mouth closed, only listening.`;
    // ROUND 15 · S6 — HORROR LINES WITH SILENCE IN THEM (acted-slow.ts; the twelfth film, "The Pillow's Secret", 2026-12-05: its lines
    // ran at 4.2–4.7 words a second, and shot 12's "barely a whisper, dread rising" was said in full voice, as loud as the loudest
    // line). The engine's speed inside a phrase is fixed; what words move is the breath between the sentences, the level and the
    // start (scratchpad r15/calib/PACE-TAKES.md). A horror line on Kling 3 — never drawn, cartoon or sung, a creature's, a loud one,
    // or a call said alone that is not whispered (slowAsk) — that the longest take can hold so (slowFits) is told to begin right
    // away and say it LOW and SLOW with a silent breath between its sentences, or to WHISPER it where its tone says so (slowTalk,
    // slowRegister); it is given the seconds that takes (slowTakeSeconds, slowHeardSeconds), and its trim keeps that breath (`slow`
    // on `talked` — clip-trim.ts → slowPauseCut). The pinned lines below — the take's seconds, the fit, the three trims — are left
    // word for word: these names wrap the pure ones (meterSecondsOf, heardSecondsOf, fitSpokenOf, trimClipOf). One too long to say
    // slowly is said and sized as before, and says so. ACTED_SLOW_LINES=off: slowHere is false — every wrapper is the pure one.
    const slowAsked = grammar.restraint && slowLinesOn() && slowAsk({ engine: dialogueEngine, drawn, cartoon, sing, silent, speaker, line, tone, loud: saidLoud(tone, line), creature: creatureNamed(speaker) || (!!turnB && creatureNamed(turnB.speaker)), callAlone: !!soloName && fnm(speaker) === fnm(soloName) && callsOut(line, [absentHere, threat?.name || "", ...peopleNames]) });
    const slowHere = slowAsked && slowFits(line, { heard: !!heard });
    const clipSecondsFor = (l: string): number => (slowHere ? slowTakeSeconds(l) : meterSecondsOf(l));
    const heardSeconds = (l: string): number => (slowHere ? slowHeardSeconds(l) : heardSecondsOf(l));
    // (the words: the calibrated sentence in place of the rush one; where they cost the prompt something, a whisper's two extras give
    //  way first — slowFitPick)
    const fitSpoken: typeof fitSpokenOf = (p) => {
      if (!slowHere) return fitSpokenOf(p);
      const full = fitSpokenOf({ ...p, talk: slowTalk(p.talk, { name: speaker, tone }) });
      return full.gaveUp ? slowFitPick(full, fitSpokenOf({ ...p, talk: slowTalk(p.talk, { name: speaker, tone, tight: true }) })) : full;
    };
    // (…and the trim: the same `talked` object — held, on, voice, unheard still reach the caller — told it is a slow line)
    const trimClip: typeof trimClipOf = (p, o) => trimClipOf(p, slowHere && o.talked ? { ...o, talked: Object.assign(o.talked, { slow: true }) } : o);
    if (slowAsked) {
      const slowNote = slowSaid({ here: slowHere, register: slowRegister(tone), asked: heard ? heardSeconds(line) : clipSecondsFor(line), meter: heard ? heardSecondsOf(line) : meterSecondsOf(line), line, heard: !!heard });
      lookNote(i, "slow", slowNote);
      console.log(`[testmovie] shot ${i + 1}: a horror line ${slowNote}`);
    }
    // LIGHT PROMPT — the SEED frame already carries the faces, room and staging, so the
    // prompt only drives the TALKING and tells Veo to HOLD the frame. Re-describing the
    // scene + both characters in text (scene.visual / STAGING / castBible) made Veo redraw
    // the faces from the WORDS and drift them; stripping that lets the seed drive the look
    // ("use the seed like you're supposed to" — owner). voiceLine = the single-speaker line.
    void STAGING; void HOLD_STILL; // (kept defined for the seed/scene-frame paths; not in the clip prompt)
    // The standing rules (look / style / camera+audio / no-text) come from clipRules — written short so
    // the whole prompt fits what Kling reads. (The long NO_TEXT above stays for the image prompts.)
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests": "nothing
    //  glows" took away the spell, the hologram, the portal and the laser a Fantasy or Sci-Fi shot's own words asked for. Where the
    //  shot's words name one, it is not said.)
    const glowSaid = /\b(?:glow\w*|magic\w*|spells?|enchant\w*|portals?|holo\w*|lasers?|beams?|neon|luminous|shimmer\w*|sparkl\w*|lightsabers?|force\s*fields?|runes?|wands?)\b/i.test(`${scene.visual || ""} ${eventAt(i)}`);
    const rules = clipRules({ cartoon, sing, horror, noGlow: (tmpl.key === "fantasy" || tmpl.key === "scifi") && !glowSaid, ...(drawn ? { drawn: animeStyleOf(tmpl.key)?.short || "hand-drawn anime" } : {}) });
    // IN A STAGING (acted-staging.ts) the look-note no longer ends "The speakers hold their places": it says
    // how the two move in that staging and — in a film written as things that HAPPEN (treatment.events) — the
    // ONE thing this scene's own words say is done while the line is spoken. (The owner, 2026-11-24: "there
    // is no actual things occurring, it's just them speaking".) Nothing is named that the scene does not name:
    // a clip prompt that names a thing can ADD it (story-motion.ts), so the thing itself is in the picture the
    // shot grows out of, put there by the writer's scene. Not a staged picture → the rules as they always were.
    let playRules = rules;
    if (silent) {
      // NOBODY SPEAKS IN THIS SHOT (acted-staging.ts → silentRules). The rules say how the two stand (in the
      // staging of the picture, when it has one), the ONE thing the scene's own words say happens — in a
      // horror ending that IS the shot — and nothing about talking: no "spoken-dialogue audio", no "the ONLY
      // audio is the spoken voice". No talking directions place anybody in such a shot, so each of the two is
      // said to be on their side when what happens names them. (And: a sound in it from out of sight is made
      // by nothing in the picture; a horror film's last shot moves SLOWLY; neither of them grins at it.)
      // THE REVEAL THIS FILM DREW (`revealed`): its clip is told what is in its picture and the one small thing it
      // does there, in place — never the scene's own words: the third live film's were "nearer", and the engine
      // pushed the fingers out into a big hand reaching at the lens (acted-staging.ts → revealClip).
      const sides = [spkA, spkB].filter((n): n is string => !!n).map((n) => ({ name: n, side: sideFor(n) })).filter((p) => !!p.side);
      const unseen = staged && !!heardIn(eventAt(i), [spkA, spkB, ...peopleNames])?.unseen;
      const scared = staged ? faceNote({ horror, visual: scene.visual, speaker: spkA, other: spkB, mood: tmpl.faceMood }) : "";
      // A SHOT WITH NO LINE HAS NO TALKING IN ITS WORDS (acted-grammar.ts → unspoken, 2026-12-01): in the first film's
      // wordless opening hold a man's lips moved with no words coming out. A clause that has somebody say, whisper or
      // call something is not said to the clip. Never the reveal or a sighting: their words are what is SEEN.
      // (…the sighted one taken out of them where its start picture does not show them — clipWords, above, round 6)
      const told = quietOn && !lastReveal && !sighted ? unspoken(absentOut(clipWords)) : clipWords;
      if (told !== clipWords) console.log(`[testmovie] shot ${i + 1}: still lips — its words had somebody talk; the clip is told only: ${told || "(a held, quiet beat)"}`);
      try {
        playRules = silentRules(rules, { staging: chainStaging, event: told, eventMax: i === treatment.scenes.length - 1 ? EVENT_MAX_LAST : undefined, sides, unseen, reveal: lastReveal, drawn: revealed, creature: revealedCreature, outdoors, seen: revealSeen, implied, face: scared, keepTwo: !horror || keepTwoOn(), sighted: !!sighted, sight: sighted?.who, shadow: sightedShadow, cloth, plain, figure: threat?.name, ...(keepTwoOn() ? { keepSighted: true } : {}), ...(sightHoldOn() ? { hold: true } : {}) });
        // (a reveal drawn from BEHIND THE TWO: its clip is told the two face it, their backs to us — acted-picture.ts)
        // (…and turned AWAY in its clip when its picture is — revealFacing, the repair of round 6. ACTED_REVEAL_FACING=off: as before)
        if (revealedToward) playRules = towardClipNotes(playRules, { stay: REVEAL_STAY, react: REVEAL_REACT, ...(revealFacingOn() && revealFacing(eventAt(i)) ? { away: true } : {}) });
      } catch (e) {
        // (never a shot lost to its words: it is a held, quiet beat — and still told that nobody speaks)
        console.error(`[testmovie] shot ${i + 1}: the wordless shot's rules were not built — it is told to hold: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
        try { playRules = silentRules(rules); } catch { /* the rules as they came: the prompt still opens on NOBODY SPEAKS */ }
      }
    } else if (single) {
      playRules = { ...rules, look: SOLO_LOOK, lookTight: SOLO_LOOK_TIGHT, lookShort: SOLO_LOOK_TIGHT };
    } else if (chainStaging) {
      try {
        // (ROUND 13'S REPAIR — ACTED_SIGHT_GAZE: a spoken sighting through a door says where she is ONCE, "through the door at the LEFT
        //  of the picture", never also "far off beyond them" — acted-staging.ts → sightingClip `at`)
        playRules = stagedRules(rules, { staging: chainStaging, event: clipWords, eventMax: i === treatment.scenes.length - 1 ? EVENT_MAX_LAST : undefined, others: !turnB && otherName && oSide && !(grammar.on && !heard && !!sSide && isTwoHander) ? [{ name: otherName, side: oSide }] : [], heard: !!heard, reveal: lastReveal, drawn: revealed, creature: revealedCreature, outdoors, seen: revealSeen, implied, sighted: !!sighted, sight: sighted?.who, shadow: sightedShadow, cloth, plain, figure: threat?.name, ...(sightHoldOn() ? { hold: true } : {}), ...(sightGaze && sightDoorAt(sightGaze) ? { sightAt: sightDoorAt(sightGaze) } : {}) });
      } catch (e) {
        // (never a shot lost to its staging: it is told what a shot was always told)
        console.error(`[testmovie] shot ${i + 1}: staging words not built — the shot is told to hold, as before: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
      }
    }
    // A PHOTOGRAPHED SINGLE IS ACTED LIKE A FILM (acted-grammar.ts → FILM_SOLO_LOOK, 2026-12-01): it was told the drawn
    // film's note above — "They ACT the way an anime character does … the feeling shows plainly in eyes, brows and mouth" —
    // and the first film's singles were a grin and a wide-eyed pout. Said in the film's own words; and a spoken shot in a
    // ONE-PERSON place is told the same, with the one thing its scene says happens.
    if (grammar.on && !drawn && !cartoon && !silent && (single || soloName)) {
      const does = soloSpoken ? clipEvent(absentOut(eventAt(i)), 150) : "";
      playRules = { ...rules, look: `${FILM_SOLO_LOOK}${does ? ` As the line is spoken: ${does}` : ""}`, lookTight: `${FILM_SOLO_LOOK_TIGHT}${does ? ` As the line is spoken: ${does}` : ""}`, lookShort: FILM_SOLO_LOOK_TIGHT };
      // (ROUND 12 — ACTED_SOLO_INWARD: the stretch's FIRST shot, its picture already standing inside the room — soloRunOwn `stands` —
      //  is never told its arrival again: "steps into room nine and stops short, staring at…" was played mid-line as a startle, the
      //  ninth film's 31.2 s gasp. Its words without the arrival — acted-grammar.ts → arrivalOut)
      if (does && soloInwardOn() && !!runSolo && !!runPlan && i === runPlan.from && soloRunOwn({ masterWords: runPlan.master >= 0 ? scenesArr[runPlan.master]?.visual : "", moment: scenesArr[runPlan.from]?.visual, absent: runPlan.other }).stands) {
        const kept = arrivalOut(does);
        if (kept !== does) {
          const said = (s: string): string => s.replace(` As the line is spoken: ${does}`, kept ? ` As the line is spoken: ${kept}` : "");
          playRules = { ...playRules, look: said(playRules.look), lookTight: said(playRules.lookTight) };
          console.log(`[testmovie] shot ${i + 1}: the stretch opens with ${runSolo} already standing inside — its arrival is not acted again; the clip is told only: ${kept || "(the line, held)"}`);
        }
      }
    }
    // (…and a WORDLESS shot there — a hold, the one alone — is never told "both of them stay in the picture")
    if (soloName && silent) {
      const alone = (s: string): string => `${s.replace(KEEP_TWO, "").replace(/\s+/g, " ").trim()} ONE person only — ${soloName}: nobody else comes into the frame.`;
      playRules = { ...playRules, look: alone(playRules.look), lookTight: alone(playRules.lookTight), lookShort: alone(playRules.lookShort) };
    }
    // NOBODY IN FRAME IS A STATUE (acted-grammar.ts → aliveRules, 2026-12-01 — the owner: "Tunde stands frozen like a
    // picture"). In a spoken shot of the two, the note that keeps everybody "EXACTLY as in the starting image" is said of
    // faces, hair, clothes and place only, and ONE short sentence says the listener lives: breathing, a shift of weight,
    // eyes on the speaker, a small reaction that fits the line. After the staging's own rules, which read the old words.
    // Never a single, a one-person place, a reveal or a sighting (theirs hold on purpose), a cartoon or a sung shot.
    // (THE PROMPT IN BUDGET — item E: in such a shot the staged note above is not told `others` — "Jamal is on the left." —
    //  where the talking directions already place the listener: "JAMAL, on the LEFT, stays SILENT", drawnTalk.)
    if (grammar.on && !cartoon && !sing && !silent && !single && !soloName && !revealed && !sighted && !lastReveal && isTwoHander) {
      // (…and where the shot's words put the listener's hands to work, the eyes go to that work — listenerBusy, the overfit audit §4.5)
      playRules = aliveRules(playRules, { listener: turnB ? "" : otherName, speaker: turnB ? "" : speaker, busy: !turnB && listenerBusy(`${scene.visual || ""} ${eventAt(i)}`, otherName) });
      if (i === clips.length) console.log(`[testmovie] the listener is alive — every spoken shot of the two is told: ${turnB ? "whoever is not speaking" : otherName || "whoever is not speaking"} breathes, shifts, watches the speaker (never a frozen figure)`);
    }
    // ROUND 12 — A SPOKEN SIGHTING KEEPS BOTH PAIRS OF EYES ON WHAT THEY SEE (ACTED_SIGHT_EYES "on" — acted-staging.ts → sightEyesTalk):
    // the ninth film's take kept its picture's heads — VALENTINA said "She hasn't moved an inch…" to JAMAL, who watched her ("stays
    // SILENT … listening and reacting"). Said in the camera-and-sound rules, which the prompt builder keeps whole.
    if (sighted && !silent && !plain && !sightedShadow && !turnB && !!speaker && sightAsk({ words: sighted.words, who: sighted.who, entry: sighted.entry, spoken: true }).eyes === "on") {
      const eyesSaid = sightEyesTalk({ who: sighted.who, speaker, other: otherName, pr: pronounOf(sighted.entry, sighted.words), ...(sightGaze ? { gaze: sightGaze } : {}) });
      if (eyesSaid) { playRules = { ...playRules, steady: `${playRules.steady} ${eyesSaid}` }; console.log(`[testmovie] shot ${i + 1}: the sighting is spoken — ${eyesSaid}`); }
    }
    // ROUND 14 — A SPOKEN SIGHTING WHOSE STILL TURNED THE TWO TO THE DOOR AHEAD (ACTED_SIGHT_AHEAD — acted-staging.ts → sightAheadRules):
    // "Both of them stay where they are in the picture, faces in view" is the sentence the eleventh film's twisted heads
    // satisfied. Its clip is told they stay as the picture has them, turned to that doorway, the side of the speaker's face in
    // view — said BEFORE the line below, which then finds nothing of its own to change. (A wordless one is told what a sighting
    // from behind is told, by that line: seen from behind, facing it.) The speaker's own face words stay (horrorFace, held).
    if (sightedAhead && !silent && !turnB && !!speaker) playRules = sightAheadRules(playRules, speaker);
    // (…and one drawn from BEHIND the two — ACTED_SIGHT_EYES=behind, a wordless one: its clip says so, as the reveal's does)
    if (sightedBehind) playRules = towardClipNotes(playRules, { stay: REVEAL_STAY, react: REVEAL_REACT });
    // THE PLACE AS IT NOW IS, TOLD TO THE CLIP (S12 — place-state.ts). A shot that changes its place is told where it ENDS
    // ("By the end of the shot the tent door is zipped completely shut — …"): the engine rarely finished "zips the door
    // shut" from a still with the door open. Every LATER clip there is told, in one short line, that what is shut stays
    // shut ("The tent door stays zipped shut the whole shot — nothing opens it.") until a scene opens it: Episode 2's
    // door was open again in every shot. Both ride in the camera-and-sound rules, which the prompt builder keeps whole
    // however long the line is (clip-prompt.ts → fitClipPrompt) — so Kling's 2,500-character cut never reaches them.
    // (a reveal whose moment opens it — the zipper drawn up a hand's width from outside — is never told it stays shut)
    // A BEAT'S OWN RULES (THE FILM'S GRAMMAR — acted-grammar.ts): an insert's thing stays the thing and nobody comes in; a
    // silent close-up is one face, the mouth closed, a slow push-in; a move is followed from behind; a hold is the
    // wordless shot it already is, with the slow push-in where its staging left the camera locked. Each built on the
    // wordless shot's own style, sound and no-text rules (silentRules), with no quotation mark anywhere. Rules that
    // cannot be built leave the shot told what a wordless shot is told, above.
    try {
      if (beat === "insert" && insertOf) playRules = insertRules(rules, insertOf);
      // (THE OVERFIT AUDIT, 2026-12-06 — §4.2, the owner: "millions of films … all realms": the startle — eyes widen, a swallow, the
      //  breath catches — only where the close-up's feeling is fear: its feel, or a fear word in its words; acted-grammar.ts → reactRules)
      // (…and in a HORROR film every react close-up that does not smile keeps it — the review of §4.2: a horror react whose feel is
      //  "unsettled" or "stunned" lost the startle proven on a test take; the audit's §4.2 is smiles in every OTHER genre)
      else if (beat === "react") playRules = reactRules(rules, { name: beatOn, feeling: absentOut(scene.visual), afraid: (horror && !shotFeeling.smile) || feelsFear(shotFeeling) || feelsFear({ feel: scene.visual }) });
      else if (beat === "move") playRules = moveRules(rules, { name: beatOn, run: moveRuns(scene.visual), event: absentOut(scene.visual) });
      else if (beat === "hold") playRules = { ...playRules, steady: pushInOf(playRules.steady) };
    } catch (e) { console.error(`[testmovie] shot ${i + 1}: the ${beat}'s rules were not built — it is told what a wordless shot is told: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    // ROUND 12 — THE OPENING HOLD IS ALIVE, AND CALM (acted-grammar.ts → openHoldNotes; the ninth film opened on 12 s of the two
    // staring forward, nothing done, nothing heard but room tone, "both faces show fear" before anything had happened). The film's
    // FIRST shot, a hold of the two: its face note is the calm before (unless its own words are afraid), and where its words have
    // nothing done or heard, ONE small ordinary thing is done, with the place's own small sound when its words name what makes it.
    // Its length is fitted in fitBeats (OPEN_HOLD_MOST). The place's picture is untouched (it is every later shot's there too).
    // ACTED_OPEN_CALM=off (or ACTED_OPEN_HOLD=off): as before.
    if (i === 0 && beat === "hold" && silent && staged && isTwoHander && !lastReveal && !sighted && !revealed && !soloName && !cartoon) {
      // (the face note the hold's rules were given — `scared`, said to silentRules above — word for word)
      const wasFace = staged ? faceNote({ horror, visual: scene.visual, speaker: spkA, other: spkB, mood: tmpl.faceMood }).replace(/\s+/g, " ").trim() : "";
      const open = openHoldNotes({ words: unspoken(absentOut(clipWords)), where: whereAt[i], a: spkA, b: spkB, feel: scene.feel, face: wasFace });
      const calm = (s: string): string => `${open.face && wasFace ? s.replace(wasFace, open.face) : s}${open.done ? ` ${open.done}` : ""}`;
      if (open.face || open.done) {
        playRules = { ...playRules, look: calm(playRules.look), lookTight: calm(playRules.lookTight), lookShort: calm(playRules.lookShort) };
        console.log(`[testmovie] shot 1: the opening hold — ${open.face ? "the calm before (nothing has happened yet)" : "its face as written"}${open.done ? `; ${open.done.slice(0, 200)}` : "; its own words have something done or heard"}`);
      }
    }
    // DOWN THE STAIRS, UPRIGHT (item K of the fifth film's review — acted-grammar.ts → stairsNote): both went down its
    // basement stairs hunched forward like stalking animals. A shot with people in it whose place or words are a staircase
    // is told how a person goes down stairs in the dark — in the fullest look-note (and, in a shot nobody speaks in, which
    // has the room, the tighter one too): never at the cost of anything else. A photographed film with the beats; never a
    // reveal, an insert or a close-up, and never where the story's own words have somebody crouch.
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.7. The owner: "we plan to have millions of films made with all realms of generations and
    //  requests". "A hand on the rail, stepping carefully" is how a person goes down stairs IN THE DARK — a horror film's: an action
    //  chase down a stairwell, a comedy tumble or two people sitting on the stairs talking were told it too. A horror film's only,
    //  and never where its words have somebody sit, run, rush, fall, tumble, slide or jump — stairsNote.)
    const stairsHere = horror && beatsOn && !drawn && !cartoon && !lastReveal && !revealed && beat !== "insert" && beat !== "react" ? stairsNote(whereAt[i], eventAt(i)) : "";
    if (stairsHere) {
      playRules = { ...playRules, look: `${playRules.look} ${stairsHere}`, ...(silent ? { lookTight: `${playRules.lookTight} ${stairsHere}` } : {}) };
      console.log(`[testmovie] shot ${i + 1}: on a staircase — told whoever is on the stairs is upright, a hand on the rail`);
    }
    const placeLines = placeOn ? [changing ? changeEndLine(placeChange) : "", stateLine(placeBefore, changeAt(i))].filter(Boolean).join(" ") : "";
    if (placeLines) playRules = { ...playRules, steady: `${playRules.steady} ${placeLines}` };
    // (…and where it ENDS, when its deed was drawn — THE DEED, above; the take's tail is kept: clipEndsOnChange)
    if (deedLine) playRules = { ...playRules, steady: `${playRules.steady} ${deedLine}` };
    // (…and the sighted one, held here and in its start picture, stays exactly as they are — round 6, fix 5: in the rules
    //  the prompt fitter keeps whole)
    if (heldFig && heldShown === true) playRules = { ...playRules, steady: `${playRules.steady} ${figureStays(heldFig.who)}` };
    // (…and a thing in hand this place has shown before is that same one — propSaidAt, above)
    const propSaid = !drawn && beat !== "insert" ? await propSaidAt(i) : "";
    if (propSaid) { playRules = { ...playRules, steady: `${playRules.steady} ${propSaid}` }; console.log(`[testmovie] shot ${i + 1}: ${propSaid.slice(0, 160)}`); }
    // NOTHING IS HEARD THAT NOBODY WROTE (acted-grammar.ts → soundRule, 2026-12-01 — a phone rang near the start of the
    // first film, in nobody's script). The clip's ONE sound sentence — "The ONLY audio is the spoken voice and faint room
    // tone…", or a wordless shot's "The only sound is the place itself…" — is said as what MAY be heard and what may not:
    // no phone, no alarm, no beeping, no music, no announcement, no other voices, no crowd; whatever the story's own
    // words name (a monitor, a phone that rings) is not ruled out. It sits where that sentence sat, in the camera-and-
    // sound rules the prompt builder keeps whole. A shot that opens on a sound, a sung one and a cartoon keep their own.
    if (quietOn) {
      const heardNow = soundRule(playRules.steady, { silent, words: [opts.topic, whereAt[i], scene.visual, scene.caption] });
      if (heardNow !== playRules.steady && i === clips.length) console.log(`[testmovie] the sound line — every clip is told what may be heard: ${(heardNow.match(/Heard: [^.]*(?:\. No voice — [^.]*)?\./) || [""])[0].slice(0, 220)}`);
      playRules = { ...playRules, steady: heardNow };
    }
    // …AND NOBODY MOUTHS IN A SHOT NOBODY SPEAKS IN (acted-grammar.ts → STILL_LIPS): said right after NOBODY SPEAKS in
    // every wordless shot that has people in it — a hold, a wordless shot of the two, a move, the reveal. (An insert has
    // nobody; a silent close-up's own rules already hold its one mouth shut twice.)
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.2, the owner: "There can be grins in horror movies homie" / "millions of films … all
    //  realms": never where the shot's own words have a mouth laugh, sip, bite or kiss — acted-grammar.ts → mouthBusy)
    const stillLips = silent && quietOn && beat !== "insert" && beat !== "react" && !mouthBusy(scene.visual);
    if (!stillLips && silent && quietOn && beat !== "insert" && beat !== "react") console.log(`[testmovie] shot ${i + 1}: no still lips — its words have a mouth laugh, sip, bite or kiss`);
    if (stillLips) console.log(`[testmovie] shot ${i + 1}: still lips — told that every mouth stays shut and what the people do is silent`);
    // Voice timbre ("X's voice is warm…") rides separately so the fitter can drop it last of all.
    const voiceDesc = (turnB && turnB.speaker && turnB.line) ? `${voiceDescFor(turnA.speaker)}${voiceDescFor(turnB.speaker)}` : speaker ? speakerVoiceDesc : "";
    // (A SHOT NOBODY SPEAKS IN opens on NOBODY SPEAKS instead of the talking directions — which would have
    //  told the engine to say `""` — and carries no voice timbre: this engine speaks any quoted text it is
    //  handed and moves whatever mouth it can see to it, so such a prompt has no quotation in it at all.)
    // (a staged shot's clip OPENS on what is done — acted-staging.ts → actLead; never a single, a sound from out of
    //  sight, a reveal or a sighting, whose clips are told to hold)
    // (never a DRAWN film: its camera already glides, and these words cost its clips the STYLE TAG — the fitter gave it
    //  up in all four shots of the first drawn film rendered with them, 2026-11-29)
    const opensOn = !drawn && !horror && !silent && !single && !!chainStaging && !heard && !revealed && !sighted && !lastReveal && voiceLine.length <= 1300 ? actLead(clipWords) : "";
    // (…and its camera is alive: the slow push-in, where the staging left the camera locked — pushInOf)
    if (opensOn) playRules = { ...playRules, steady: pushInOf(playRules.steady) };
    // (STILL LIPS leads the look-note in all three of its sizes, so it is read straight after NOBODY SPEAKS and never steps down)
    if (stillLips) playRules = { ...playRules, look: `${STILL_LIPS} ${playRules.look}`, lookTight: `${STILL_LIPS} ${playRules.lookTight}`, lookShort: `${STILL_LIPS} ${playRules.lookShort}` };
    // (the voice is said ONCE — item E, acted-grammar.ts → talkOnce: where the film's one voice sentence rides, the talking
    //  directions' own "Keep X's voice the SAME as in every other shot" is not said beside it)
    // (…unless even that gave the voice sentence up — the fitter's last step: then the talking directions go in whole, so
    //  the short sentence is still said; and where the shot opens on what is done and the prompt still gives something up,
    //  SAID_IS_DONE is left out first — acted-grammar.ts → fitSpoken. Repair of E, 2026-12-01.)
    const fitted = silent
      ? { ...fitClipPrompt({ voice: NOBODY_SPEAKS, voiceDesc: "", ...playRules }), refit: false, spared: false }
      : fitSpoken({ lead: opensOn, talk: voiceLine, voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : "", ...playRules });
    const prompt = fitted.prompt;
    if (fitted.gaveUp) console.log(`[testmovie] shot ${i + 1}: prompt fitted to ${prompt.length} chars by giving up: ${fitted.gaveUp}`);
    if (fitted.spared) console.log(`[testmovie] shot ${i + 1}: "${saidIsDone}" left out — the shot opens on what is done, and the look-note needed the room`);
    if (fitted.refit) console.log(`[testmovie] shot ${i + 1}: the voice sentence did not fit — the talking directions keep their own "voice the SAME" sentence`);
    if (silent) console.log(`[testmovie] shot ${i + 1}: nobody speaks in it — ${SILENT_SHOT_SECONDS} s of what happens, kept whole`);
    if (heard) console.log(`[testmovie] shot ${i + 1}: opens on a sound${heard.unseen ? " from out of sight" : ""} (${heard.sound.slice(0, 90)}) — ${heardSeconds(line)} s, its head kept`);

    // Size the clip to the SPOKEN LINE (word-metered) instead of a flat 10s. A clip that
    // outlasts its line is exactly what makes Kling pad the dead air — with silence (a
    // pause) or by looping words — so matching the length to the words starves both.
    // (A shot nobody speaks in has no words to be sized by: it is SILENT_SHOT_SECONDS long. One that opens on
    //  a sound is its line's length and the sound's — acted-staging.ts → heardSeconds.)
    // (…and A BEAT is as long as the script's beats were settled at — beatSeconds, above: a 3-second insert, a 12-second
    //  hold, and never more between them than that many ordinary shots. Settled by the SCRIPT, so a beat whose picture did
    //  not come is still that long: the film is never longer than its slider said.)
    // ROUND 16 · SHORT DEEDS (ACTED_SHORT_DEEDS, on unless "off"): a SILENT deed filmed on its own ("Mei closes the phrasebook in
    //  Omar's hands") was asked for its padded beat — 8 s in "Fluent by Monday" (2026-12-06), and Kling filled it with a 6-second
    //  push into an eye, a page turned to cloud and a snap nobody saw. A wordless deed reads in a few seconds or not at all, so its
    //  take is asked for at most 4 s (HANDOFF/plans/SCENE-TAKES-DESIGN.md H10). The owner: "get videos buttoned up".
    //  (…and outside horror EVERY silent moment, not only a deed: "One Umbrella, No Argument" (2026-12-06) gave a 7 s "his gaze
    //  drifts" look the same creep into the eyes. Horror keeps its long held beats — the suspense is the hold.)
    if ((process.env.ACTED_SHORT_DEEDS || "").trim().toLowerCase() !== "off" && photoCuts && silent && (!!cutDeed || !horror) && (beatSecs[i] || 0) > 4) { console.log(`[testmovie] shot ${i + 1}: a silent ${cutDeed ? "deed" : "moment"} — 4 s, not ${beatSecs[i]} (ACTED_SHORT_DEEDS)`); beatSecs[i] = 4; }
    const beatTake = beatsOn && silent && !lastReveal ? beatSecs[i] || 0 : 0;
    if (beatTake) console.log(`[testmovie] shot ${i + 1}: ${beat || "a beat without its picture"} — ${beatTake} s`);
    const clipSecs = beatTake || (silent ? SILENT_SHOT_SECONDS : heard ? heardSeconds(line) : clipSecondsFor(line));
    // (A BEAT IS FILMED ON KLING in a film of any engine: it is wordless — no voice to mismatch — and Kling is the engine
    //  that makes it exactly as long as the script settled it. Kept on the shot (`engine`), so a re-roll uses Kling too.)
    const beatEngine = beatTake && dialogueEngine !== "kling3" ? "kling3" : dialogueEngine;
    if (beatEngine !== dialogueEngine) console.log(`[testmovie] shot ${i + 1}: a beat — filmed on Kling (${beatTake} s), not on this film's ${dialogueEngine}`);
    // (the shot's picture is ready, and its take is about to be waited for — as long as ten minutes on one host:
    //  the film says it is at work now, at every host that gives up, and when the take is back. See `say`.)
    await say(alive);
    // (…ending on the picture of what it does to its place, when it does something and that picture came — S12)
    // (HORROR'S ENDING, FILMED FROM THE CAST — acted-event-take.ts, the owner 12-17: the last silent shot of a horror film is asked
    //  of the engine the narrated films use, from the cast's and the creature's own pictures; "" = made as before)
    const eventUrl = horror && silent && (i === treatment.scenes.length - 1 || creatureActsIn(scene.visual, castActors))
      ? await horrorEventTake({ actors: castActors, base, place: String((scene as { where?: string }).where || ""), visual: String(scene.visual || ""), seconds: clipSecs, aspect, thing: String((scene as { thing?: string }).thing || "") || null, stage: `testmovie-${i}` })
      : "";
    const clipUrl = eventUrl || await dialogueClip(beatEngine, seedAbs, prompt, `testmovie-${i}`, clipSecs, aspect, undefined, alive, endImage);
    await say(alive);
    const rawPath = path.join(RENDERS(), `tm-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp4`);
    await download(clipUrl, rawPath);
    if (!(fs.existsSync(rawPath) && ffprobeDuration(rawPath) > 1)) throw new Error(`[testmovie] scene ${i + 1}: clip did not download`);
    // dead air off both ends (a continuing shot keeps its opening frames; the film's last shot holds a beat
    // longer), and a long mid-line pause taken down to a beat — on the heard words where they come back
    // (a shot nobody speaks in is kept whole: there is no line to find the ends of; one that opens on a sound
    //  keeps everything before its line — read off the prompt, as a re-roll reads it)
    // (…and one that ends on a change of its place keeps its tail: that is where the change is done — S12)
    // (…and whether the take talked on after its line — only then is its vocal gated: talkedAt, gateAt — and whether its own
    //  words name a sound that is not a voice: then its tail is cut on heard words only, never on loudness)
    // (…and a shot TWO speak in is never ended on its joined line — repair, 2026-12-02: spoken in the other order, VALENTINA's
    //  "She" matched JAMAL's "She's", both edges passed, and the take was ended after her line, his whole line cut off)
    // ROUND 14 · S3 — A HORROR LINE IS GIVEN A SECOND OF HELD LOOK (clip-trim.ts → TAIL_KEEP_HELD, LEAD_PAD_HELD; ACTED_BREATH). The
    // eleventh film ("The Woman Who Wouldn't Blink", 2026-12-05) came out 58 s where 75 were asked: every spoken take cut 0.12 s
    // before its first word and 0.45 s after its last. In a horror film a spoken take — never the film's last shot, which holds
    // its own beat — asks its trim to keep the look (`holdBreath`, on `talked`: the pinned call below is left word for word);
    // the trim does so only when the take was heard NOT to talk on after its line (trimClip), and says so (`held`).
    const breathHere = grammar.restraint && breathOn() && !silent && !sing && i !== treatment.scenes.length - 1;
    const talked = { on: false };
    if (breathHere) holdBreath(talked);
    const trimmed = await trimClip(rawPath, { chained, last: i === treatment.scenes.length - 1, moves: clipMoves(prompt), silent, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), sounds: namesSound(scene.visual), talked, ...(silent || sing || turnB ? {} : { line }) });
    const dry = await guardTakeCut(trimmed, { shot: i + 1, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { if (chained) { softSeams.add(i); hardSeams.add(i); } } });
    // (ROUND 14 · S3 — ACTED_BREATH: what the trim did with the look, in one line)
    if (breathHere) console.log(`[testmovie] shot ${i + 1}: a horror line — ${"held" in talked && talked.held === true ? `its look is HELD: up to ${TAIL_KEEP_HELD} s of the take kept after its last word${chained ? "" : `, ${LEAD_PAD_HELD} s before its first`} (acting already in the take — no frame frozen or repeated)` : talked.on ? "its take talked on after the line: ended a breath after it and gated, as before — no held look" : "no held look: its words were not heard back, so it is trimmed as before"}`);
    // (ROUND 14 · S4 — the review of S3: the line above names the wrong cause where two speak in the shot, where the voice gate is
    //  off, where the line's last word was not heard as written, and where the take keeps its whole tail. The real reason, in a
    //  line of its own beside it — clip-trim.ts → breathWhy; "" where the line above is right: nothing more is said.)
    const breathReal = breathHere ? breathWhy({ held: "held" in talked && talked.held === true, on: talked.on, two: !!turnB, gateOff: !voiceGateOn(), wholeTail: clipEndsOnChange(prompt), unheard: "unheard" in talked && talked.unheard === true }) : "";
    if (breathReal) console.log(`[testmovie] shot ${i + 1}: a horror line — more exactly than the line above: ${breathReal}`);
    // (ROUND 15 · S6 — ACTED_SLOW_LINES: what the trim heard of a slow line — its words, their rate, its longest pause and what the
    //  trim did with it — in one line, and on the shot's record: the next film's pace is measured the way the twelfth's was)
    const paceSaid = slowHere && "pace" in talked ? slowPaceSaid(talked.pace, { pauseOn: slowPauseOn() }) : "";
    if (paceSaid) { lookNote(i, "pace", paceSaid); console.log(`[testmovie] shot ${i + 1}: a slow line, as heard — ${paceSaid}`); }
    // A CREATURE'S LINES get its creature chain — the same one its voice-over goes through — laid over
    // this clip's own audio, in sync with the picture. Only on a shot where the creature is the ONE who
    // speaks: the chain is over the whole track, and a second speaker would be dragged through it too.
    // (…and never on a shot nobody speaks in: it has no line to lay a voice over.)
    const soloVoice = turnB || silent ? null : characterVoice(castActors.find((c) => fnm(c.name) === fnm(speaker))?.voiceId);
    const outPath = soloVoice?.acting.chain ? await chainClipVoice(dry, soloVoice.acting.chain) : dry;
    // THE SHOT GATE · G3 — THE TAKE (shot-gate.server.ts → take). The twelfth film's takes grinned (shots 3, 4, 7 and 10 — shot 3's
    // for 0.2 s), looked into the lens (10), let a stranger walk through (6), stood frozen 3.83 s (5): the take is cut ONCE into a
    // 0.2 s grid and read against the sheet; a fault gets ONE retake (the same still, words, length and end frame), trimmed, guarded
    // and voiced as this one was — its trim and its guard told by ITS prompt (`p`) — and the better take is put IN PLACE of this one
    // (copied over `dry` and `outPath` through a .gate.tmp and a rename, `talked` given the kept take's), so every line below runs on
    // the take the film keeps; a wordless take's frozen runs are cut short, bars cropped away; whatever still fails is FLAGGED.
    // (…and while the gate is ON it alone pays for a second take: the take look's grin, below, is read and recorded, never taken
    //  again for the same fault — its one call reaches this wrapper under its own name. Record and off: as it was.)
    const takeLookNext: typeof takeLookNextOf = (f, o) => { const r = takeLookNextOf(f, o); return gate.on && r === "retake" ? "look" : r; };
    if (gateStill && gateKind) {
      await gate.take({
        i, kind: gateKind, path: outPath, dry, talked, secs: clipSecs, silent, stillFaults: gateStill.faults, breath: breathHere, chain: soloVoice?.acting.chain || null, seed: seedAbs, prompt,
        make: (k: number) => say(alive).then(() => dialogueClip(beatEngine, seedAbs, prompt, `testmovie-${i}-gate${k}`, clipSecs, aspect, undefined, alive, endImage)),
        trim: trimClip,
        trimOpts: (p: string, t: typeof talked) => ({ chained, last: i === treatment.scenes.length - 1, moves: clipMoves(p), silent, keepHead: clipHearsFirst(p), keepTail: clipEndsOnChange(p), sounds: namesSound(scene.visual), talked: t, ...(silent || sing || turnB ? {} : { line }) }),
        guardOpts: (p: string) => ({ shot: i + 1, keepHead: clipHearsFirst(p), keepTail: clipEndsOnChange(p), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { if (chained) { softSeams.add(i); hardSeams.add(i); } } }),
      });
    }
    if (outPath !== dry && soloVoice) { shotVoice[clips.length] = soloVoice.id; voicesLocked++; }
    // (ROUND 13 — told by its sound alone that a voice ran on after the line: voiceRanOn, ACTED_STRAY_VOICE)
    if ("voice" in talked && talked.voice === true) { strayVoiceAt.add(clips.length); console.log(`[testmovie] shot ${i + 1}: a voice nobody wrote runs on after the line in ${speaker || "the speaker"}'s own pitch — its vocal is gated to the written line before it is voiced`); }
    if (talked.on) talkedAt.add(clips.length);
    clips.push(outPath);
    shotSeeds.push(seedAbs); shotPrompts.push(prompt); shotDurs.push(clipSecs); shotChained.push(chained); shotStaged.push(chainStaging); shotEnds.push(endImage || null);
    shotOnKling.push(beatEngine !== dialogueEngine);
    // Advance the seamless chain: the trimmed clip's ACTUAL last frame seeds the next.
    prevFrameUrl = (await extractLastFrame(outPath)) || undefined;
    // (…kept as it is for the JOIN — item D: only a shot seeded from THIS frame continues this clip)
    lastClipFrame = prevFrameUrl;
    // (a SINGLE's last frame has one of them in it: the next picture of the place is cut from the last frame that had both)
    // (…and a shot from over a shoulder hands on the last picture that had BOTH faces, as a single does)
    // (a line said in a ONE-PERSON place was no cut-in: its own last frame is handed on, as a shot of the two's is)
    if (soloSpoken) single = false;
    const twoBefore = twoFrame;
    if (single || overShoulder) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;
    // (never out of a WORDLESS shot of a film that is not horror: what it ended on may not hold the two at all, so the
    //  next shot starts again from its place's own picture, the two as the film first showed them)
    // (2026-11-28, the owner, of the cut that made: "a pretty rough transition" · "Transitions MUST be perfect" — so the
    //  chain is kept whenever the wordless shot's last frame still shows BOTH of the two; only a frame that lost one of
    //  them sends the next shot back to its place's own picture)
    filmedBeats.push(beat);
    /** (its last frame lost one of the two — below: never the place's latest still) */
    let twoLost = false;
    // (ROUND 12 — a sighting drawn from BEHIND the two — ACTED_SIGHT_EYES=behind — has their backs to us by design: its last frame
    //  is never read for their faces, nor taken again; the next shot starts from the frame of the two before it — a cut back)
    const sightHold = sightHoldOn() && !sightedBehind;
    if (sightedBehind && master?.url && i + 1 < scenesArr.length) {
      twoLost = true;
      prevFrameUrl = twoBefore || (carryOn ? placeLeft(i + 1) : "") || master.url; twoFrame = prevFrameUrl;
      console.log(`[testmovie] shot ${i + 1}: the sighting from behind the two — its last frame is not handed on (their backs are to us): the next shot starts from ${twoBefore ? "the frame of the two before it" : "the place's picture of the two"}`);
    }
    // (ROUND 14, THE REVIEW OF S2 — AN AHEAD SIGHTING THAT OPENS A VISIT. A still that turned the two to the door ahead of them is
    //  kept apart by the lines above — on by default now (ACTED_SIGHT_AHEAD), where they ran only under ACTED_SIGHT_EYES=behind —
    //  and "the frame of the two before it" is then the frame the film LEFT THE PLACE BEFORE on: `twoFrame` is not emptied by a
    //  change of place. The station, room nine, then back at the station with "Through the open door they see the old patient…":
    //  the next station shot would have grown out of a room-nine frame, and a cut-in there been drawn from it. A sighting that
    //  is the FIRST shot of its visit hands on its place's own picture — as round 14's own look at a spoken shot's last frame
    //  does (`tr !== "location"`, below). Found by the review of the ahead sighting built for the eleventh film, "The Woman Who
    //  Wouldn't Blink", 2026-12-05; a sighting that carries on in its place is not changed by this. Never without an ahead
    //  still: the switch off, nothing here is run.)
    if (sightedAhead && tr === "location" && master?.url && i + 1 < scenesArr.length) {
      prevFrameUrl = master.url; twoFrame = master.url;
      console.log(`[testmovie] shot ${i + 1}: the sighting opened this visit: the next shot starts from the place's own picture, never the place before's frame`);
    }
    // (ROUND 14 · THE REPAIR — …AND ONE THAT CARRIES ON IN ITS PLACE HANDS ON A FRAME THAT WAS LOOKED AT (ACTED_SIGHT_AHEAD). Kept
    //  apart, an ahead sighting hands on "the frame of the two before it" — the last frame of the spoken take before it — and
    //  nothing here looked at that frame: it is a read frame only because ACTED_HANDON_SEEN read it a shot earlier. With that
    //  switch off, or in a film with neither cuts nor continuity, the shots after the sighting were cut from a frame nobody
    //  had read — the eleventh film's shot-10 fault, one step earlier; before the round the frame handed on after a sighting
    //  was always read (ACTED_SIGHT_HOLD). The same memoised look — free wherever that frame was read already: one that plainly
    //  LOST a face is never handed on — the place's own picture is, and the shot's record says so, as the hand-on look's
    //  does. A look that cannot be made: handed on, as before. Never without an ahead still.)
    if (sightedAhead && tr !== "location" && master?.url && i + 1 < scenesArr.length && !!twoBefore && twoBefore !== master.url && prevFrameUrl === twoBefore && (await whoSeen(twoBefore))?.both === false) {
      prevFrameUrl = master.url; twoFrame = master.url;
      lookNote(i, "handOn", "lost a face (the frame of the two before this sighting) - the place's own picture is handed on");
      console.log(`[testmovie] shot ${i + 1}: the sighting, its door straight ahead — the frame of the two before it had LOST a face: the next shot starts from the place's own picture, never that frame`);
    }
    // THE FRAME A TAKE HANDS ON IS LOOKED AT — IN A HORROR FILM TOO, AND A SIGHTING'S (round 6, fix 3 — ACTED_SIGHT_HOLD).
    // The eighth film's sighting still had both nurses; its 8-second take lost VALENTINA at 8.5 s, and its LAST frame was
    // handed on as "the last frame that had the two": shot 3 was cut from it with the patient's bed empty, and shot 5 gave
    // VALENTINA's line to JAMAL alone. A wordless shot's or a sighting's last frame is read (whoSeen — and, the sighted one
    // held, whether they are still there); one that lost somebody is never handed on, nor kept as the place's latest still:
    // the sighting's own still (when it has both), else the place as the film left it, else its own picture — and the frame
    // the next cut-in is drawn from with it. Not the film's last shot (nothing follows it).
    // (…only where it was aimed — a HORROR film's wordless shot, or a sighting: the repair of round 6. Every other film — a kids
    //  cartoon, an anime, a sung film, an acted film that is not horror — keeps the old look below, byte for byte. A sighting
    //  never happens in a cartoon: sightOn asks !cartoon.)
    if (sightHold && (horror || !!sighted) && !soloName && !runSolo && master?.url && prevFrameUrl && (silent || !!sighted) && !(beat && beat !== "hold") && i + 1 < scenesArr.length) {
      const holding = sighted && figureHold && figureHold.from === i ? figureHold : null;
      const heldWho = holding ? `${holding.who}${holding.look ? ` (${holding.look})` : ""}` : undefined;
      let seen = await whoSeen(prevFrameUrl, heldWho);
      let kept = bothSeen(seen) && !(holding && seen?.figure === false);
      // A SIGHTING THAT LOST SOMEBODY IS TAKEN ONCE MORE (round 6c, W7 — the owner, 2026-12-02: "Fix all"; ACTED_SIGHT_RETAKE=off:
      // as before). Its take's last frame lost one of the two, or the sighted one held there: the same shot is filmed ONCE more —
      // the same picture, words and length, and NO end frame (never "frozen like a picture") — trimmed and voiced as the first
      // was, its last frame read the same way, and the take whose last frame has everyone it should is kept (sightRetakePick: the
      // second only when its frame has more of them). Both reads are said in the log. Any trouble: the first take, as before.
      if (!kept && sighted && sightRetakeOn()) {
        const read = (r: typeof seen): string => (r ? `both ${r.both === null ? "unread" : r.both ? "seen" : "NOT seen"}${holding ? `, ${holding.who} ${r.figure === null ? "unread" : r.figure ? "seen" : "NOT seen"}` : ""}` : "not read");
        console.log(`[testmovie] shot ${i + 1}: the sighting's take lost somebody on its last frame (${read(seen)}) — taken ONCE more, with no end frame`);
        try {
          await say(alive);
          const againUrl = await dialogueClip(beatEngine, seedAbs, prompt, `testmovie-${i}-again`, clipSecs, aspect, undefined, alive, undefined);
          await say(alive);
          const againRaw = path.join(RENDERS(), `tm-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp4`);
          await download(againUrl, againRaw);
          if (!(fs.existsSync(againRaw) && ffprobeDuration(againRaw) > 1)) throw new Error("the second take did not download");
          const talkedAgain = { on: false };
          // (ROUND 14 · S3 — ACTED_BREATH: trimmed as its first take was — the look held, where the film asks it)
          if (breathHere) holdBreath(talkedAgain);
          const trimmedAgain = await trimClip(againRaw, { chained, last: i === treatment.scenes.length - 1, moves: clipMoves(prompt), silent, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), sounds: namesSound(scene.visual), talked: talkedAgain, ...(silent || sing || turnB ? {} : { line }) });
          // (THE OVERFIT AUDIT, 2026-12-06 — §4.5: a retake whose head was cut lost the seam fix the first take gets — its own
          //  onHeadCut is noted, and the seam is fixed only if THIS take is the one kept, below: it may not be)
          let againHeadCut = false;
          const dryAgain = await guardTakeCut(trimmedAgain, { shot: i + 1, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { againHeadCut = true; } });
          const outAgain = soloVoice?.acting.chain ? await chainClipVoice(dryAgain, soloVoice.acting.chain) : dryAgain;
          const frameAgain = (await extractLastFrame(outAgain)) || undefined;
          const seenAgain = frameAgain ? await whoSeen(frameAgain, heldWho) : null;
          const pick = sightRetakePick(seen, seenAgain, !!holding);
          console.log(`[testmovie] shot ${i + 1}: the sighting, taken twice — the first take's last frame: ${read(seen)}; the second's: ${read(seenAgain)} — the ${pick === "second" ? "SECOND" : "FIRST"} take is kept`);
          if (pick === "second" && frameAgain) {
            const at = clips.length - 1;
            clips[at] = outAgain;
            shotEnds[at] = null;
            if (talkedAgain.on) talkedAt.add(at); else talkedAt.delete(at);
            if ("voice" in talkedAgain && talkedAgain.voice === true) strayVoiceAt.add(at); else strayVoiceAt.delete(at);
            if (againHeadCut && chained) { softSeams.add(i); hardSeams.add(i); } // (the kept retake's own cut head — the overfit audit, §4.5)
            prevFrameUrl = frameAgain; lastClipFrame = frameAgain;
            if (!single && !overShoulder) twoFrame = frameAgain;
            seen = seenAgain;
            kept = bothSeen(seen) && !(holding && seen?.figure === false);
          }
        } catch (e) {
          console.error(`[testmovie] shot ${i + 1}: the sighting could not be taken again — the first take stays: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
        }
      }
      // ROUND 15 · S5 — THE SHOT AFTER A WORDLESS HOLD STARTS WHERE THE HOLD ENDED (acted-picture.ts → holdBackWhyNot, holdBackTimes,
      // holdPresentAsk, holdFacesAsk, holdHandedOn, holdSaid; ACTED_HOLD_HANDON). The twelfth film ("The Pillow's Secret", 2026-12-05):
      // shot 1, the two easing room nine's door open, was filmed walking to the bed and ended with VALENTINA's back to us — read NO
      // above, and rightly not handed on; but what was handed on instead was the change picture drawn from the take's START, and
      // shot 2 opened back at the door, JAMAL bent at the handle, and walked to the bed all over again: every fallback below is a
      // picture from BEFORE the take. So a wordless hold whose last frame plainly lost a face — its next shot here, never the
      // reveal, a sighting, one of them alone or a frame the maker approved — is looked back:
      //   (1) its trimmed take read BACKWARD, a frame every 0.4 s in its last 1.5 s (whoSeen — the next shot's speaker-seen read of
      //       the same frame is then a memo hit), the latest READ as both handed on and the take cut there: a real frame, the join
      //       seamless (`continues`), and the place's latest still as any last frame of the two is;
      //   (2) else — asked first whether both are still in the picture at all (one gone: never painted back in) — the same instant
      //       drawn again, the whole body turned, the portraits as the faces and never the place's picture, kept only on a
      //       POSITIVE both-read, and handed to the next shot alone: `twoLost` stays true (a redraw is never the place's still).
      // What it decided: one line, and the shot's record under `hold`; a hold read as both, or not read, is noted too, so that the
      // record says what every hold handed on. Off: none of it — `faced` stays "", and the hand-on below is as it was.
      let faced = "";
      if (holdHandOnOn() && !sighted) {
        const lost = seen;
        let holdNote = "";
        if (lost?.both !== false) holdNote = holdSaid({ read: lost });
        else {
          const why = holdBackWhyNot({
            own: !single && !overShoulder && prevFrameUrl === lastClipFrame, here: locKeyAt(i + 1) === locKeyAt(i), tr: transitionAt(i + 1),
            reveal: horror && i + 1 === scenesArr.length - 1, alone: inSoloRun(i + 1) || !!scenesArr[i + 1].solo, approved: !!approvedFrames[i + 1],
            sighting: sightOn && !!sightingOf({ moment: eventAt(i + 1), startedFrom: startedFrom(i + 1, transitionAt(i + 1)), speakers: [spkA, spkB], cast: thingCast, names: peopleNames, cartoon, approved: !!approvedFrames[i + 1] }),
          });
          if (why) holdNote = holdSaid({ read: lost, why });
          else {
            // (1) A REAL FRAME OF ITS OWN TAKE — never where the take ends on a picture it was held to, or on what it does to its place
            const at = clips.length - 1;
            const take = clips[at];
            // (…but a hold that OPENS something is free, as above — it is never held to its picture — though its words still say
            //  "By the end of the shot the door stands open": its tail is cut like any other. The twelfth film's own shot 1 is one;
            //  the review of S5 found it skipped straight to the redraw, no real frame read.)
            const noCut = endImage ? "it ends on a picture it was held to" : clipEndsOnChange(prompt) && placeChange?.now !== "open" ? "it ends on what it does to its place" : "";
            const dur = noCut ? 0 : ffprobeDuration(take);
            let back = 0;
            let real: { at: number; off: number } | null = null;
            let uncut: number | undefined;
            for (const t of noCut ? [] : holdBackTimes(dur)) {
              back++;
              const frame = await holdFrame(take, t);
              const read = frame ? await whoSeen(frame) : null;
              if (read?.both !== true) continue;
              const cut = await holdCut(take, t + HOLD_LAST_AT);
              if (!cut) { uncut = t; break; }
              clips[at] = cut;
              prevFrameUrl = frame; lastClipFrame = frame; twoFrame = frame;
              seen = read; kept = true;
              real = { at: t, off: Math.max(0, dur - (t + HOLD_LAST_AT)) };
              break;
            }
            if (real) holdNote = holdSaid({ read: lost, real });
            else {
              // (2) THE SAME INSTANT DRAWN AGAIN, BOTH FACES IN — a photographed pair with both portraits, both still in the picture
              const photo = !drawn && !cartoon && !!spkA && !!spkB && !!faceFor(spkA) && !!faceFor(spkB) && !creatureNamed(spkA) && !creatureNamed(spkB);
              let present: boolean | null | undefined;
              let made: "faced" | "not both" | "none" | "not photographed" | undefined = photo ? undefined : "not photographed";
              if (photo) {
                present = holdPresentRead(await readWith(abs(prevFrameUrl), holdPresentAsk({ a: bibleFor(spkA), b: bibleFor(spkB) }), 8));
                if (present === true) {
                  // (named faceAsk, not ask: the story-picture pin counts the acted engine's own `fitStoryPrompt(ask)` Seedream asks — round 15)
                  // (THE OVERFIT AUDIT, 2026-12-06 — §3.10, the owner: "There can be grins in horror movies homie" / "millions of films …
                  //  all realms": "Nobody smiles." is said to a horror film's hand-off only — a sighting in any other genre keeps
                  //  each face's own feeling: acted-picture.ts → holdFacesAsk `horror`)
                  const faceAsk = holdFacesAsk({ a: spkA, b: spkB, sides: [spkA, spkB].map((n) => ({ name: n, side: sideFor(n) })), wears: { a: wornBy[nameKey(spkA)], b: wornBy[nameKey(spkB)] }, kept: stateNow(stateAt(i + 1)), horror });
                  const faces = [abs(prevFrameUrl)!, faceFor(spkA)!, faceFor(spkB)!];
                  let pic = "";
                  await say(alive);
                  for (const [model, input] of [
                    ["google/nano-banana-pro", { prompt: faceAsk, image_input: faces, aspect_ratio: aspect, output_format: "jpg", resolution: "2K" }],
                    ["bytedance/seedream-4.5", { prompt: fitStoryPrompt(faceAsk), image_input: faces, aspect_ratio: aspect, size: "2K", max_images: 1 }],
                  ] as Array<[string, Record<string, unknown>]>) {
                    if (!faceAsk || pic) break;
                    try {
                      const got = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), "jpg"));
                      pic = got ? (await clothedOrDropped(got, aspect)) || "" : "";
                    } catch (e) { console.error(`[testmovie] shot ${i + 1}: the hold's last instant, both faces in, on ${model} did not come: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
                  }
                  faced = holdHandedOn(pic, pic ? await whoSeen(pic) : null);
                  made = faced ? "faced" : pic ? "not both" : "none";
                }
              }
              holdNote = holdSaid({ read: lost, back, noCut, uncut, present, drawn: made });
            }
          }
          console.log(`[testmovie] shot ${i + 1}: wordless — its last frame ${holdNote} (ACTED_HOLD_HANDON)`);
        }
        if (holdNote) lookNote(i, "hold", holdNote);
      }
      if (!kept) {
        twoLost = true;
        const still = sighted ? sightings[i]?.url || "" : "";
        const back = faced || (sighted
          ? (still && bothSeen(await whoSeen(still)) ? still : "") || twoBefore || master.url
          : (carryOn ? placeLeft(i + 1) || shownAt(i + 1) : "") || master.url);
        prevFrameUrl = back; twoFrame = back;
      }
      console.log(`[testmovie] shot ${i + 1}: ${sighted ? "the sighting" : "wordless"} — its last frame ${kept ? `still shows the two${holding ? ` and ${holding.who}` : ""}: the next shot grows out of it` : `lost ${seen?.both === false ? "one of the two" : holding?.who || "somebody"}: NOT handed on — the next shot starts from ${faced ? "the same instant, drawn again with both faces in (a straight cut — ACTED_HOLD_HANDON)" : sighted && prevFrameUrl === sightings[i]?.url ? "the sighting's own still" : "the place's picture of the two"}`}`);
    } else if (silent && !horror && !soloName && master?.url && prevFrameUrl && !(beat && beat !== "hold")) {
      let both = false;
      try {
        const { anthropicVision } = await import("./anthropic.server");
        const ans = (await anthropicVision(`Person A is: ${bibleFor(spkA)}. Person B is: ${bibleFor(spkB)}. Are BOTH of them clearly visible in this image, each with their face in view? Answer YES or NO and nothing else.`, [abs(prevFrameUrl)!], { maxTokens: 4 })) || "";
        both = ans.trim().toUpperCase().startsWith("YES");
      } catch { both = false; }
      console.log(`[testmovie] shot ${i + 1}: wordless — its last frame ${both ? "still shows the two: the next shot grows out of it" : "lost one of the two: the next shot starts from the place's own picture"}`);
      // (…as the film LEFT it, since the sixth film — the last still of the two there in this visit, else what was drawn
      //  there, else its first picture: placeLeft, item 4)
      if (!both) { twoLost = true; prevFrameUrl = (carryOn && i + 1 < scenesArr.length ? placeLeft(i + 1) || shownAt(i + 1) : "") || master.url; }
    }
    // (ROUND 15 · S4 — ACTED_RETURN_STATE: a last frame that lost one of the two — or a sighting's, kept apart — in a visit drawn as the
    //  story left it, hands on THAT picture where the lines above fell back to the place's first — the twelfth film's patient back in
    //  her bed. Off: nothing here.)
    if ((twoLost || sightedAhead) && master?.url && prevFrameUrl === master.url && returnPicAt(i)) { prevFrameUrl = returnPicAt(i); if (twoFrame === master.url) twoFrame = prevFrameUrl; lookNote(i, "stateBack", "lost one of the two - the place as the story left it is handed on"); console.log(`[testmovie] shot ${i + 1}: …the place's picture handed on is the place as the story left it (drawn at shot ${(returnKept(i)?.at ?? i) + 1}), never its first (ACTED_RETURN_STATE)`); }
    // ROUND 14 — A SPOKEN SHOT OF THE TWO'S LAST FRAME IS LOOKED AT TOO (acted-picture.ts → handOnSeenOn, handOnRead; ACTED_HANDON_SEEN).
    // The eleventh film ("The Woman Who Wouldn't Blink", 2026-12-05): shot 10's take ended on JAMAL's back filling the frame,
    // VALENTINA's face hidden behind him. Unread, it was handed on as the frame of the two and kept as room nine's latest still:
    // shot 11's single was cut from it (a belted grey robe) and the reveal was drawn from it (two men). The same memoised read
    // as above (whoSeen), made only when the shot after this one is here and is not a plain carry-on of the same two (handOnRead:
    // a cut-in, a wordless beat, a new angle, a sighting, the reveal — its `plan` is the writer's in a film that is cut, none
    // where the rules deal the cut, and "two" in a film no line is ever cut into). Lost a face: the frame the next cut-in is drawn from is
    // the frame of the two BEFORE it — this visit's, itself showing both — else the place's own picture; and it is never the
    // place's latest still (`twoLost`, below). `prevFrameUrl` is left alone: a shot that carries straight on still grows out of
    // the real last frame (and is looked at there — ACTED_SPEAKER_SEEN). A read that cannot be made: handed on, as before.
    if (handOnSeenOn() && (photoCuts || carryOn) && !silent && !sighted && !single && !overShoulder && !soloName && !runSolo && master?.url && prevFrameUrl && i + 1 < scenesArr.length
      && handOnRead({ here: locKeyAt(i + 1) === locKeyAt(i), tr: transitionAt(i + 1), spoken: !wordless(scenesArr[i + 1].caption), plan: !photoCuts ? "two" : beatsOn ? shotPlanOfIn(scenesArr[i + 1]) : null, last: i + 1 === scenesArr.length - 1, alone: inSoloRun(i + 1) || !!scenesArr[i + 1].solo, sighting: sightOn && !!sightingOf({ moment: eventAt(i + 1), startedFrom: startedFrom(i + 1, transitionAt(i + 1)), speakers: [spkA, spkB], cast: thingCast, names: peopleNames, cartoon, approved: !!approvedFrames[i + 1] }), anchor: sinceAnchor >= ANCHOR_EVERY })) {
      const handed = await whoSeen(prevFrameUrl);
      if (!bothSeen(handed)) {
        twoLost = true;
        // (the frame of the two before it — never another place's, and looked at itself; the place's own picture needs no look)
        const before = tr !== "location" && twoBefore && twoBefore !== master.url && bothSeen(await whoSeen(twoBefore)) ? twoBefore : "";
        twoFrame = before || master.url;
        // (the review of S1 — THE SUBSTITUTE NEEDS A POSITIVE READ: bothSeen takes a read that could not be made as "both seen" —
        //  right for the frame a take hands on (a film is never lost to its own check), wrong for the frame put in its place. Only
        //  a frame READ as showing both — the same memoised read, nothing more is asked — else the place's own picture.)
        const sure = !!before && (await whoSeen(before))?.both === true;
        if (before && !sure) twoFrame = master.url;
        // (the review of S1 — A LOST FRAME LEFT AS THE PLACE'S LATEST STILL: a shot before this one that carried straight on was
        //  never read, and its last frame may still be this place's latest still — what the reveal, a sighting and the stretch
        //  alone are drawn from. Read too (memoised); one that plainly lost a face is dropped, and its checkpoint with it.)
        const stale = carryOn ? placeLast[locKeyAt(i)] : undefined;
        const dropped = !!stale?.url && (await whoSeen(stale.url))?.both === false;
        if (dropped) { delete placeLast[locKeyAt(i)]; await ckpt({ ckPlaceLast: JSON.stringify(placeLast) }); }
        const also = [before && !sure ? "the frame of the two before it could not be read" : "", dropped ? "the place's latest still had lost a face too - dropped" : ""].filter(Boolean).join("; ");
        const handedOn = `${sure ? "the frame of the two before it" : "the place's own picture"}${also ? ` (${also})` : ""}`;
        lookNote(i, "handOn", `lost a face - ${handedOn} is handed on`);
        console.log(`[testmovie] shot ${i + 1}: spoken, the two — its last frame LOST a face: not what the next cut-in is drawn from, nor the place's latest still — ${handedOn} is handed on (a shot that carries straight on still grows out of the real last frame)`);
        // (ROUND 15 · S4 — ACTED_RETURN_STATE: "the place's own picture", in a visit drawn as the story left it, is THAT picture — read
        //  with both when it was kept — never the place's first, the twelfth film's patient back in her bed. Off: as the lines above.)
        if (twoFrame === master.url && returnPicAt(i)) { twoFrame = returnPicAt(i); lookNote(i, "stateBack", "lost a face - the place as the story left it is handed on"); console.log(`[testmovie] shot ${i + 1}: …the place's own picture here is the place as the story left it (drawn at shot ${(returnKept(i)?.at ?? i) + 1}) — that is handed on (ACTED_RETURN_STATE)`); }
      } else {
        lookNote(i, "handOn", handed?.both === true ? "both seen" : "not read - handed on");
        console.log(`[testmovie] shot ${i + 1}: spoken, the two — its last frame ${handed?.both === true ? "still shows them both" : "could not be read"}: handed on`);
      }
    }
    // THE PLACE AS THE FILM LEFT IT (the sixth film, item 4 — placeLeft, above): the frame this shot of the two ended on is
    // its place's latest still — never a cut-in's (a single, an over-the-shoulder, an insert, a close-up or a move hand on
    // the frame before them), never a shot one of them is alone in, never a frame that lost one of the two. Kept on the
    // job beside the shot (a restart reads only the stills of shots still finished — placeStillsKept).
    // (…nor a sighting's — round 6, ACTED_SIGHT_HOLD: what was seen far off is drawn there, not carried as the place's still)
    if (carryOn && master?.url && prevFrameUrl && !soloName && !runSolo && !single && !overShoulder && !twoLost && !(sightHold && sighted)) {
      placeLast[locKeyAt(i)] = { url: prevFrameUrl, at: i };
      await ckpt({ ckPlaceLast: JSON.stringify(placeLast) });
    }
    // ROUND 15 · S2 — THE SOLO STRETCH'S SPOKEN SHOTS ARE LOOKED AT TOO (acted-picture.ts → takeFramesStretch; ACTED_TAKE_FRAMES). The
    // twelfth film ("The Pillow's Secret", 2026-12-05): shot 10, VALENTINA alone at the empty bed, grinned into the lens through
    // "…like nobody's even been lying here all night" and was never looked at — a line in the stretch is filmed as a single
    // (soloSpoken) but hands its OWN last frame on, as a shot of the two does, so `single` is false again by here. It is looked at
    // AS A SINGLE: the gate below is the single's (horror, spoken, photographed, one person speaking — never a loud or a light
    // line, a creature's or one the scene's own words smile through), and on a grin it is taken ONCE more through the single's own
    // retake — the same picture, length and end frame; its look-note rides in its prompt (playRules), the firm face takes the place
    // of its held face, and (the repair) what its one alone was told — acted inward, or a call kept in the frame — is told again
    // beside it (stretchAlone, at the retake); kept only on a clear NO — the frame it hands on then the kept take's (below). Its picture is not looked at here (a stretch's is drawn by its own
    // path, never the single's). `single` is set back after the look. Off: `stretchTaken` is false — nothing runs for it.
    const stretchTaken = takeFramesStretch({ on: takeFramesOn(), stretch: !!runSolo, spoken: soloSpoken, single, over: overShoulder });
    if (stretchTaken) single = true;
    // ROUND 14 · S3 — THE TAKE IS LOOKED AT FOR A GRIN (acted-picture.ts → takeLookFor, takeLookSheets, TAKE_LOOK_ASK; ACTED_TAKE_LOOK).
    // The eleventh film ("The Woman Who Wouldn't Blink", 2026-12-05): shot 11, a single of JAMAL — "There's nothing in that corner,
    // there never was, I'll prove it to you right now." — grinned wide at 2.75–3.05 s from a serious still, told everything round
    // 13 says; nothing ever looked at a take but its last frame. The TRIMMED take of a held horror line's single is read: a frame
    // every 0.4 s, each cut to its face, six to a sheet, one word back a sheet — YES when any sheet reads YES. A grin: the same
    // shot is filmed ONCE more — the same picture, length and end frame, its prompt built again by the fitter with the firm
    // face and delivery (acted-grammar.ts → firmDeliver: the fear said plainly, no mask named) under its own take tag — trimmed
    // and voiced as the first was, read the same way, and kept only when it reads a clear NO (takeLookKeep); then its clip,
    // whether it talked on, its prompt and its last frame take the first's place. Never where the still already smiled (it was
    // drawn again for that — stillLooked), never more than TAKE_LOOK_FILM_MAX in a film (takeLookRetakes, counted off the
    // shots' own records, so a restart counts the same), never an over-the-shoulder (read and recorded only), never with
    // ACTED_TAKE_LOOK=look. Any trouble: the first take, as before. It stands after the frame this shot hands on is settled (a
    // single hands on the frame of the two before it) and before the shot is written down: a restart never pays for it twice.
    const lookAs = single ? lookGate("single") : overShoulder ? lookGate("over") : "";
    if (lookAs) {
      const overHere = !single;
      if (stretchTaken) console.log(`[testmovie] shot ${i + 1}: in the SOLO stretch — ${speaker}'s take is looked at for a grin as a single's is (${lookAs === "retake" ? "taken ONCE more on a grin, through the single's own retake" : "read and recorded only"}) — ACTED_TAKE_FRAMES`);
      // (ROUND 15 · S2 — THE TAKE LOOK READS FRAMES, NOT SHEETS (acted-picture.ts → TAKE_FRAME_ASK, TAKE_FRAME_CUT, takeFramesSaid;
      //  ACTED_TAKE_FRAMES). The twelfth film ("The Pillow's Secret", 2026-12-05): its reviewers found a toothy grin of about a second
      //  in shot 4's RETAKE and a soft smile in shot 7 — both read NO on the sheets: six small faces to a picture are read leniently.
      //  The same reader on ONE frame, whole, 1280 px wide, with the calibrated still ask read both YES and ten serious talking
      //  frames NO (scratchpad r15/calib/TAKE-LOOK.md). So each time takeLookTimes gives — the same times, within the same length —
      //  is cut as one frame (takeFrame) and read on its own by lookAt (Haiku, four tokens), in order, stopping at the FIRST YES;
      //  an unclear answer is no verdict for that frame (null), and the frames together are read as the sheets were (takeLookRead).
      //  A reader that gives no answer at all TAKE_FRAMES_DRY frames in a row is not asked again for that take: no read. What it
      //  read: one line and the shot's record, `frames` — the verdict itself stays `grin`, below. Off: the sheets, as before.)
      const framesRead: string[] = [];
      const framesGrin = async (clip: string, dur: number): Promise<boolean | null> => {
        const times = takeLookTimes(dur);
        const reads: Array<boolean | null> = [];
        let dry = 0;
        for (const t of times) {
          const frame = await takeFrame(clip, t);
          const answer = frame ? await lookAt(abs(frame), TAKE_FRAME_ASK) : "";
          const read = answer ? parseTakeLook(answer) : null;
          reads.push(read);
          if (read === true) break;
          dry = frame && !answer.trim() ? dry + 1 : 0;
          if (dry >= TAKE_FRAMES_DRY) break;
        }
        const said = takeFramesSaid(times, reads);
        framesRead.push(`${framesRead.length ? "second take" : "take"}: ${said}`);
        lookNote(i, "frames", framesRead.join(" · "));
        console.log(`[testmovie] shot ${i + 1}: the ${framesRead.length > 1 ? "second " : ""}take's frames, each read on its own, whole at 1280 px — ${said}`);
        return takeLookRead(reads);
      };
      /** (a take's sheets, read: YES — somebody grins in a frame; NO — every sheet read a clear NO; null — no verdict) */
      const grinIn = async (clip: string): Promise<boolean | null> => {
        let dur = 0;
        try { dur = ffprobeDuration(clip); } catch { dur = 0; }
        // (ROUND 14 · THE REPAIR — THE FRAMES ARE ASKED BY THE PICTURE'S LENGTH, NEVER THE CONTAINER'S. A take's sound runs a few
        //  hundredths past its picture, and ffmpeg has no frame for a time after the last picture's own: measured on the
        //  eleventh film's shot 12 — container 4.266 s, picture 4.25 s, last frame at 4.208 s — a frame asked at 4.21 gives
        //  none, and then the WHOLE sheet is not made (its good frames with it): no read of that take — and a second take, paid
        //  for, is then never kept. About two takes in a hundred. By the picture's length the last frame asked is always one
        //  the take has, at 24 and at 30 frames a second — acted-picture.ts → takeLookWithin. Not measured: the container's.)
        try { dur = takeLookWithin(dur, streamSeconds(clip).video); } catch { /* the container's length, as before */ }
        // (ROUND 15 · S2 — ACTED_TAKE_FRAMES: the same times, each frame read on its own, whole — framesGrin, above; off: the sheets)
        if (takeFramesOn()) return framesGrin(clip, dur);
        const reads: Array<boolean | null> = [];
        for (const times of takeLookSheets(dur)) {
          const sheet = await takeSheet(clip, times, overHere);
          const read = sheet ? parseTakeLook(await readWith(abs(sheet), TAKE_LOOK_ASK, 8)) : null;
          reads.push(read);
          // (YES when any sheet reads YES: the sheet after it is not asked)
          if (read === true) break;
        }
        return takeLookRead(reads);
      };
      const firstGrin = await grinIn(clips[clips.length - 1]);
      const grinNext = takeLookNext(firstGrin, { gate: lookAs, stillSmiled, retakes: takeLookRetakes(shotLooks) });
      let secondGrin: boolean | null | undefined;
      let secondKept = false;
      if (grinNext === "retake") {
        console.log(`[testmovie] shot ${i + 1}: the single's take, looked at for a grin — YES: taken ONCE more, the fear said plainly`);
        try {
          // (ROUND 14 · S4 — the review of S3: the firm face said "is frightened" whatever the line feels. Only where its feeling
          //  IS fear — the feel, or a fear word in the tone: firmAfraid; any other held line — a stern one, an angry one — "is
          //  serious and the face shows only that". The call below is left word for word: it now reaches this wrapper.)
          const firmDeliver: typeof firmDeliverOf = (o) => firmDeliverOf({ ...o, afraid: firmAfraid(shotFeeling, tone) });
          // (ROUND 15 · S2 — THE REPAIR, the review of S2: a SOLO STRETCH shot taken again is told again what its one alone was told —
          //  acted inward, or the call's way out and "stays inside the room, in the frame" (stretchAlone; acted-picture.ts →
          //  takeFramesAlone): the firm face below replaces only the held face. The twelfth film's shot 10 would have been told "the
          //  eyes fixed;" on nothing. Said in the rules the fitter keeps whole, so the pinned call below reaches it word for word.)
          if (stretchTaken && stretchAlone) { playRules = { ...playRules, steady: `${playRules.steady} ${stretchAlone}` }; console.log(`[testmovie] shot ${i + 1}: the solo stretch's second take is told again what ${speaker} alone was told: ${stretchAlone.slice(0, 200)}`); }
          // (the prompt is FITTED again — never a sentence swapped inside the first: the firm words may be longer, and Kling reads 2,500)
          const firmFit = fitSpoken({ lead: opensOn, talk: soloTalk({ speaker, line, deliver: firmDeliver({ name: speaker, tone, eyes: faceEyes(absentOut(scene.visual), otherName, speaker, true) }) }), voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : "", ...playRules });
          const firmPrompt = firmFit.prompt;
          if (firmFit.gaveUp) console.log(`[testmovie] shot ${i + 1}: the second take's prompt fitted to ${firmPrompt.length} chars by giving up: ${firmFit.gaveUp}`);
          await say(alive);
          const firmUrl = await dialogueClip(beatEngine, seedAbs, firmPrompt, `testmovie-${i}-firm`, clipSecs, aspect, undefined, alive, endImage);
          await say(alive);
          const firmRaw = path.join(RENDERS(), `tm-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp4`);
          await download(firmUrl, firmRaw);
          if (!(fs.existsSync(firmRaw) && ffprobeDuration(firmRaw) > 1)) throw new Error("the second take did not download");
          const talkedFirm = { on: false };
          if (breathHere) holdBreath(talkedFirm);
          const trimmedFirm = await trimClip(firmRaw, { chained, last: i === treatment.scenes.length - 1, moves: clipMoves(firmPrompt), silent, keepHead: clipHearsFirst(firmPrompt), keepTail: clipEndsOnChange(firmPrompt), sounds: namesSound(scene.visual), talked: talkedFirm, ...(silent || sing || turnB ? {} : { line }) });
          // (THE OVERFIT AUDIT, 2026-12-06 — §4.5: …and so did the firm retake — noted, and fixed only if it is the take kept, below)
          let firmHeadCut = false;
          const dryFirm = await guardTakeCut(trimmedFirm, { shot: i + 1, keepHead: clipHearsFirst(firmPrompt), keepTail: clipEndsOnChange(firmPrompt), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { firmHeadCut = true; } });
          const outFirm = soloVoice?.acting.chain ? await chainClipVoice(dryFirm, soloVoice.acting.chain) : dryFirm;
          const frameFirm = (await extractLastFrame(outFirm)) || undefined;
          if (!frameFirm) throw new Error("the second take's last frame could not be cut");
          secondGrin = await grinIn(outFirm);
          if (takeLookKeep(firstGrin, secondGrin) === "second") {
            const at = clips.length - 1;
            const firstFrame = lastClipFrame;
            clips[at] = outFirm;
            shotPrompts[at] = firmPrompt;
            if (talkedFirm.on) talkedAt.add(at); else talkedAt.delete(at);
            if ("voice" in talkedFirm && talkedFirm.voice === true) strayVoiceAt.add(at); else strayVoiceAt.delete(at);
            if (firmHeadCut && chained) { softSeams.add(i); hardSeams.add(i); } // (the kept retake's own cut head — the overfit audit, §4.5)
            // (a single hands on the frame of the two before it; only where it handed on its OWN last frame is that the kept take's)
            if (prevFrameUrl === firstFrame) prevFrameUrl = frameFirm;
            lastClipFrame = frameFirm;
            secondKept = true;
            // (ROUND 15 · S2 — ACTED_TAKE_FRAMES: a SOLO STRETCH shot hands on its own last frame as a shot of the two does — `twoFrame`
            //  too, which an insert, a close-up or a move later in the stretch is cut from: the kept take's, never the first's)
            if (stretchTaken && twoFrame === firstFrame) twoFrame = frameFirm;
          }
        } catch (e) {
          secondGrin = undefined;
          console.error(`[testmovie] shot ${i + 1}: the take could not be made again — the first take stays: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
        }
      }
      const grinSaid = takeLookSaid(firstGrin, secondGrin, { not: grinNext === "retake" ? "" : grinNext });
      lookNote(i, "grin", grinSaid);
      console.log(`[testmovie] shot ${i + 1}: the ${overHere ? "over-the-shoulder shot's" : "single's"} take, looked at for a grin — ${grinSaid}${grinNext === "retake" ? (secondKept ? " — taken twice: the SECOND take is kept" : ` — the FIRST take is kept: LOOK at ${speaker}'s mouth in this shot`) : firstGrin === true ? ` — LOOK at ${speaker}'s mouth in this shot` : ""}`);
    }
    // (ROUND 15 · S2 — …the stretch shot looked at as a single is a stretch shot again: it handed its own frame on, above)
    if (stretchTaken) single = false;
    // THE SHOT GATE · G4 — THE AUDIT (shot-gate.server.ts → audit), read-only, before the shot is written down. The take in the film
    // may no longer be the one G3 passed — the sighting's second take is read and FLAGGED, never taken again; S5's hold cut is a cut
    // of it, and only its first and last frames are cut again (the next shot's REWIND is measured against the take actually in the
    // film). The frames this shot hands on are stamped with the moment it ENDS in (the twelfth film: the frame where the bed was just
    // found empty must never carry the "in bed" of the shot's start) — never the place's own picture or one handed on before it. Its
    // background record reads land on its record here, so the checkpoint below keeps them. Off: nothing here runs.
    if (gate.mode !== "off") {
      const gateBefore = [master?.url, returnPicAt(i), twoBefore].filter((u): u is string => !!u && u !== lastClipFrame).map((u) => abs(u));
      const gateHanded = [lastClipFrame, prevFrameUrl, twoFrame, placeLast[locKeyAt(i)]?.at === i ? placeLast[locKeyAt(i)].url : ""].filter((u): u is string => !!u && !gateBefore.includes(abs(u)));
      await gate.audit(i, clips[clips.length - 1], gateHanded, { cutOnly: !sighted && shotPrompts[clips.length - 1] === prompt });
    }
    // (the shot is FINISHED, and is never paid for again: its clip, the frame the next one grows out of, and what
    //  it was — in one write, so that a restart never finds a clip without its record)
    await ckpt({ ckClips: clips, ckLastStill: prevFrameUrl, ckShots: shotsKept() });
    // put the character's own voice on this shot in the background while the next one renders
    // (the next shot chains off this one's last FRAME, which re-voicing doesn't touch)
    revoiceJobs.push(revoiceAt(clips.length - 1));
  }
  if (!clips.length) throw new Error("[testmovie] no clips rendered");
  // every cast voice lands before the cut: the ones started above, then any shot that was restored from
  // a checkpoint before its voice was applied (a re-voiced clip is named tmv-…, so it's never done twice)
  await Promise.all(revoiceJobs);
  for (let i = 0; i < clips.length; i++) await revoiceAt(i);
  if (voicesLocked) console.log(`[testmovie] cast voices applied to ${voicesLocked} of ${clips.length} shots`);

  // 3b) THE BUTTON (THE FILM'S GRAMMAR — acted-grammar.ts → buttonOf, buttonArgs). A horror film or a thriller whose
  //     treatment asks for it ends on a blackout: on the last second of its LAST shot the lights go out and the sound is
  //     cut. Done to the last clip itself, before the join, and the clip is not a frame longer or shorter — so the film
  //     is the length it was and the join's own measure holds. Only when every shot of the script was made (a film cut
  //     short has no ending to put out); never a comedy, never a kids' format (grammarFor); a blackout that cannot be
  //     made leaves the film ending as it always did.
  // 3a) THE ROOM TONE (acted-grammar.ts → roomToneArgs): one faint bed of air under every shot of a film with the
  //     grammar — no shot is ever digital silence, and a cut does not jump in the ear. A shot it cannot be laid under
  //     (no sound stream, a failed pass, a changed length) is left exactly as it was.
  if (grammar.beats) {
    let laid = 0;
    for (let k = 0; k < clips.length; k++) {
      try {
        if (/-rt\.mp4$/i.test(clips[k])) { laid++; continue; }
        const dur = ffprobeDuration(clips[k]);
        const out = clips[k].replace(/\.mp4$/i, "-rt.mp4");
        const r = await runFfmpeg(await roomToneArgsFor({ input: clips[k], output: out }));
        if (r.status === 0 && fs.existsSync(out) && Math.abs(ffprobeDuration(out) - dur) < 0.12) { clips[k] = out; laid++; }
      } catch { /* this shot keeps its own sound */ }
    }
    console.log(`[testmovie] room tone — laid under ${laid} of ${clips.length} shots`);
  }
  const button = clips.length === treatment.scenes.length ? buttonOf(treatment, grammar.button, horror) : null;
  let buttoned = false;
  if (button) {
    try { const out = await blackoutEnd(clips[clips.length - 1]); buttoned = out !== clips[clips.length - 1]; clips[clips.length - 1] = out; }
    catch (e) { console.error(`[testmovie] the button could not be made — the film ends as it always did: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
    console.log(`[testmovie] the BUTTON — ${buttoned ? "the lights go out on the last second of the last shot, the sound cut with them" : "asked for, NOT made: the film ends on its last frame"}`);
  }
  // (RESTRAINT, for whoever reads the log: how often the thing was shown before the last shot — its writer was told once)
  if (grammar.restraint) console.log(`[testmovie] restraint — the thing was glimpsed in ${Object.keys(sightings).length} shot(s) before the last${Object.keys(sightings).length > 1 ? " (its writer was told ONE)" : ""}`);

  // 4) ASSEMBLE — concat the clips keeping the dialogue audio.
  const outName = `tm-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp4`;
  const outPath = path.join(RENDERS(), outName);
  // (THE OVERFIT AUDIT, 2026-12-06 — §3.12, the owner: "millions of films … all realms of generations and requests": the score's
  //  drone played under EVERY thriller — its grammar has a button — even one whose last shot never went to black. Now only a film
  //  that actually ends on the blackout: `buttoned`.)
  const finishing = filmFinishFor({ genre: tmpl.key, beats: grammar.beats, button: buttoned, title: treatment.title || "", drawn: cartoon, sing, cast: opts.cast, shots: clips.map((_, i) => ({ place: locKeyAt(i), where: whereAt[i] || "", beat: filmedBeats[i] || "", wordless: wordless(treatment.scenes[i]?.caption) })) });
  let filmFrames = await assembleTestMovie(clips, outPath, jobId, softSeams, aspect, hardSeams);
  // 4a) LOUDNESS — an acted film's sound is whatever the video model performed, and it came out much
  // quieter than a narrated story (-24 dB against -18 on the first two made side by side). Levelled to
  // the same loudness; never fatal.
  try { const { levelFilm } = await import("./film-loudness.server"); await levelFilm(outPath); } catch (e) { console.error(`[testmovie] loudness not levelled: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  filmFrames = await finishFilm(outPath, finishing, { clips, soft: softSeams, hard: hardSeams, frames: filmFrames, review: true, captions: captionStyleOf(opts.captions, "off") !== "off" && !sing, beat: alive });
  // 4b) CAPTIONS (the maker's choice): each shot's line, as written, in time with its voice. A sung
  // film has its own lyric treatment; this is for spoken ones. It can never cost the film.
  let captioned: string = "off";
  const wantCaptions = captionStyleOf(opts.captions, "off");
  if (wantCaptions !== "off" && !sing) {
    const { captionFilm } = await import("./film-captions.server");
    const lang = (await db.shop.findUnique({ where: { id: opts.shopId }, select: { contentLang: true } }))?.contentLang;
    captioned = await captionFilm({
      filmPath: outPath, style: wantCaptions, jobId, lang: normalizeContentLang(lang),
      // (a shot nobody speaks in has no card: an emptied line must not leave its speaker's name on screen)
      lines: treatment.scenes.slice(0, clips.length).map((sc) => (wordless(sc.caption) ? "" : splitExchange(sc.caption || "").map((t) => t.line).join(" "))),
      // (each shot as long as the join made it: its picture's length)
      clipDurs: clips.map((c) => { try { return pictureFrames(c) / FILM_FPS; } catch { return 0; } }),
    });
  }
  // THE FINISHED FILE, MEASURED ONCE MORE — its sound levelled and its captions drawn since the join measured it:
  // picture and sound the same length, and the length its shots add up to. Not whole: the job fails, never ships.
  const finished = joinCheck({ ...streamSeconds(outPath), frames: filmFrames });
  if (!finished.ok) throw new Error(`[testmovie] the finished film is not whole after its sound and captions — ${finished.why}`);
  const outBuf = fs.readFileSync(outPath);
  try { await mirrorRender(outName, outBuf); } catch { /* non-fatal */ }
  const storedUrl = `/renders/${outName}`;

  // THE POSTER (story-poster.server.ts): an acted film is billed with its cast's OWN portraits — the leads
  // side by side under the title — as its cover on the shelf. Only a cast the maker PICKED has portraits.
  // It never fails the film: without one the shelf shows the first frame, as it always did.
  let poster: string | null = null;
  // ROUND 11 — A HORROR OR THRILLER POSTER DOES NOT BEAM (acted-grammar.ts → posterCalmFor, posterCalmCast; ACTED_POSTER_CALM —
  // ON unless set =off since round 13; =off: the portraits, as before). Every stock portrait is a big toothy smile, and a horror
  // film's poster billed its two grinning over its title. The cover is drawn exactly as before (story-poster.server.ts — style A);
  // only its faces come from the film: each one's CALM head — the one its cut-ins were shown.
  // (The review of round 11: a calm head is the measured HEAD crop, so the poster's full-height panels put the band, the names and
  //  the title across the faces — it was left off. And: only the people the poster BILLS — the first POSTER_CAST_MAX distinct
  //  pictured, as makeCastPoster takes them — and only a calm head the film ALREADY made (calmFaceKept: none is drawn here, after
  //  the film is stored); only when EVERY billed one has one — never a tight calm head beside a half-body portrait; the threat, and
  //  a creature, never have one.)
  // (ROUND 13 — THE REPAIR: each calm head is FRAMED AS A PORTRAIT first (story-poster.ts → posterHeadFrame — one local ffmpeg
  //  frame, no model): set in the poster's own 800×1000 frame where a portrait's face is, its chin at 550, above the highest the
  //  words ever reach (610) at every share. A head that cannot be framed is a head the poster does not have: the portraits.)
  let posterCast = opts.cast;
  if (process.env.STORY_POSTER !== "off" && posterCalmFor(tmpl.key) && opts.cast?.length) {
    const billed = opts.cast.filter((c) => !!String(c?.name || "").trim() && !!c?.faceUrl).filter((c, k, a) => a.findIndex((x) => x.faceUrl === c.faceUrl) === k).slice(0, POSTER_CAST_MAX);
    const calm: Record<string, string> = {};
    const without: string[] = [];
    for (const c of billed) {
      const n = String(c.name).trim();
      const head = c.role === "threat" || isCreature(c) ? undefined : await calmFaceKept(n).catch(() => undefined);
      if (head) calm[n] = head; else without.push(n);
    }
    // (framed only once every billed one has a calm head — nothing is drawn, or stored, for a poster billed with the portraits)
    if (!without.length) for (const n of Object.keys(calm)) {
      const framed = await ffPicture([calm[n]], posterHeadFrame(), true, "posterhead");
      if (framed) calm[n] = framed; else without.push(`${n} (the head could not be framed)`);
    }
    if (!without.length) posterCast = posterCalmCast(opts.cast, calm);
    console.log(`[testmovie] the poster of a ${tmpl.key} film — ${!without.length ? `billed with the film's calm heads, each framed as a portrait (its chin above the words): ${Object.keys(calm).join(", ")}` : `billed with the portraits, as before: no calm head to bill for ${without.join(", ")}`}`);
  }
  if (process.env.STORY_POSTER !== "off") {
    try { poster = await makeCastPoster({ cast: posterCast, title: treatment.title || opts.topic || "", videoName: outName }); }
    catch (e) { console.error(`[testmovie] no poster (the shelf shows the first frame): ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
  }

  // THE RECORD FOR THE NEXT PART (S10b, 2026-11-25 — film-series.ts → carryRecord; read back by seriesCarryOf). It kept only
  // the cast the maker PICKED: the two faces the film invented — cut from its first master (firstFaces) — were thrown away,
  // so an episode 2 drew new people under the same names, its tent was a different tent, and nothing of how it ENDED
  // reached the next film's pictures. Now it writes every speaking character (the picked ones as before; the invented ones
  // with the face it first showed them with, and the voice it gave them, if any), each place it drew with its master, and
  // the LAST FRAME it ended on — the last shot's own, before a caption was drawn over it — with the place it was in. An
  // episode hands on what it was carried and did not use. Our own /renders pictures only; never the film's thing (meta.threat).
  const ownRel = (u: string | null | undefined): string => { const s = String(u || ""); const r = base && s.startsWith(`${base}/renders/`) ? s.slice(base.length) : s; return r.startsWith("/renders/") ? r.split(/[?#]/)[0] : ""; };
  const nextPart = carryRecord({
    cast: castActors,
    faces: [spkA, spkB].filter((n): n is string => !!n).map((n) => ({ name: n, faceUrl: ownRel(firstFaces[firstName(n)]) })),
    castLines: treatment.cast,
    thing: threat?.name || null,
    places: locOrder.filter((k) => !!masters[k]?.url).map((k) => ({ name: k, where: whereAt[locFirst.get(k) ?? 0] || "", img: ownRel(masters[k].url) })),
    lastFrame: ownRel(prevFrameUrl),
    lastPlace: clips.length ? locKeyAt(clips.length - 1) : null,
    carried: carry,
  });
  // (the pictures it names that no other step put in the render store — the faces cut from the first master, the last
  //  frame — go there too: a next part may be made long after this disk has moved on)
  for (const u of [...nextPart.cast.map((c) => c.faceUrl), nextPart.lastFrame]) {
    const n = String(u || "").startsWith("/renders/") ? path.basename(String(u)) : "";
    if (n && /^(?:face|tmf)-/.test(n)) { try { await mirrorRender(n, fs.readFileSync(path.join(RENDERS(), n))); } catch { /* non-fatal */ } }
  }

  const asset = await db.asset.create({
    data: {
      shopId: opts.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      // (named after the HERO it was made as — an acted horror story is a "Horror Film": film-heroes.ts)
      title: `${heroName(tmpl.key, false, tmpl.name)} — ${trimTitle(treatment.title || opts.topic || "dialogue scene", 60)}`,
      bodyJson: JSON.stringify({ style: "TESTMOVIE", videoUrl: storedUrl, prompt: opts.topic || "", treatment }),
      metaJson: JSON.stringify({
        kind: "testmovie", template: tmpl.key, section: opts.section || "creator",
        scenes: clips.length, aspect, engine: dialogueEngine, voicesLocked, captions: captioned,
        ...(dialogueEngine === "kling3" ? { host: filmKlingHost() } : {}),
        // NEXT EPISODE (film-series.ts): who was cast — face and voice — so the next episode casts them
        // again, and the series this film is an episode of (an ordinary film has no `series`)
        // (…and since S10b everything its next part carries: the invented faces too, its places, its last frame — above.
        //  An acted film's thing is not one of its cast: meta.threat carries it to the next part — carryRecord keeps it out,
        //  a next episode matched "the woman in the lake" by "woman" and gave her portrait to a new "woman next door")
        ...nextPart,
        ...(finishing ? { finish: finishing.finish } : {}),
        ...(opts.series ? { series: seriesMeta(opts.series) } : {}),
        // THE POSTER: its cover on the shelf — the cast's portraits under the title (story-poster.ts)
        ...(poster ? { poster } : {}),
        // THE FILM'S THING (2026-11-25, "Monster should be castable also"): who the monster was — the maker's cast threat,
        // or the portrait the film drew of the story's own — so the Archive and a re-cut can show it
        // (…with its look in words and what it is — S10b: Part 2's writer is told to keep its "cast" entry by them, and its
        //  picture is drawn as a creature or as a figure exactly as it was here)
        ...(threat ? { threat: { name: threat.name, img: threat.img, from: threat.from, ...(threat.look ? { look: threat.look.slice(0, 200) } : {}), ...(threat.creature ? { creature: true } : {}) } } : {}),
        // …and the shots a SIGHTING drew (the picture each was seeded from is its `seed`, below)
        ...(Object.keys(sightings).length ? { sightings: Object.keys(sightings).map(Number).sort((a, b) => a - b) } : {}),
        // …and the shots that CHANGED their place, each ending on the picture of it (S12 — each shot's `end`, below)
        ...(Object.keys(changes).length ? { changes: Object.keys(changes).map(Number).sort((a, b) => a - b) } : {}),
        // THE SHOT GATE · G5 — what it flagged, what it spent and the sheet it held the film to (the twelfth film's faults shipped
        // unsaid; a gated film's never are — each shot's own gate* records ride its `look`, below). Off: no key.
        ...(gate.mode !== "off" ? { gate: gate.summary() } : {}),
        // THE FILM'S GRAMMAR (acted-grammar.ts): which shots were filmed as a beat, and whether it ends on its button
        ...(filmedBeats.some(Boolean) || buttoned ? { grammar: { ...(filmedBeats.some(Boolean) ? { beats: filmedBeats.map((b, i) => (b ? { shot: i, beat: b } : null)).filter(Boolean) } : {}), ...(buttoned ? { button: "blackout" } : {}) } } : {}),
        // …and TWO TO A PLACE: who each place's two were, any line by a third person there, and anybody chosen who was
        // in no place's two — said on the piece, never silent
        // …and A PLACE WHERE ONE OF THE TWO WAS ALONE (acted-grammar.ts → soloPlaces): where, and who
        ...(Object.keys(soloMasters).length ? { solo: Object.entries(soloMasters).map(([k, v]) => ({ where: k, who: v.who })) } : {}),
        ...(pairMode && spread ? { castSpread: { places: spread.order.map((k) => ({ where: k, two: spread.pairs[k] })), ...(spread.extra.length ? { extra: spread.extra.map((x) => ({ shot: x.index, name: x.name })) } : {}), ...(spread.unplaced.length ? { unplaced: spread.unplaced } : {}), ...(treatment.castSpread?.dropped?.length ? { dropped: treatment.castSpread.dropped } : {}) } } : treatment.castSpread?.dropped?.length ? { castSpread: { dropped: treatment.castSpread.dropped } } : {}),
        // THE STAGING (acted-staging.ts): how the two were placed in each location, in the order the film
        // first visits them — what each place's picture was ASKED for (null: the close two-shot, as before).
        // A film with no staged place at all carries no such list.
        ...(locOrder.some((k) => stagingOf(masters[k])) ? { staging: locOrder.map((k) => ({ where: whereCut(whereAt[locFirst.get(k) ?? 0] || ""), as: stagingOf(masters[k]) })) } : {}),
        // Per-shot timeline for the section editor: each rendered shot's /renders URL +
        // the line it speaks, so the editor can list, preview and (later) re-edit each one.
        shots: clips.map((c, i) => ({
          url: `/renders/${path.basename(c)}`,
          // (a shot nobody speaks in is recorded as that — and with no caption, so that a later re-cut of the
          //  film, which draws each shot's caption again, draws nothing over it)
          caption: wordless(treatment.scenes[i]?.caption) ? "" : (treatment.scenes[i]?.caption || "").slice(0, 200),
          ...(wordless(treatment.scenes[i]?.caption) ? { wordless: true } : {}),
          // Regenerate inputs (section editor Phase 3): re-roll this one shot from its seed.
          seed: shotSeeds[i] || undefined,
          prompt: shotPrompts[i] || undefined,
          // what the reads decided for this shot (round 14 — shotLooks, lookNote): for the operator's record of a film, which is
          // read off the piece once the job's own record is dropped (below); no page shows it. None: the key is not written.
          ...(shotLooks[i] ? { look: shotLooks[i] as Record<string, string> } : {}),
          dur: shotDurs[i] || undefined,
          // continues the previous shot (seeded from its last frame) → a re-roll must keep its opening frames
          chained: shotChained[i] || undefined,
          // the cast voice on this shot ("Lock these voices") → a re-roll of it gets the same voice
          voice: shotVoice[i] || undefined,
          // the staging this shot was played in (acted-staging.ts) — its prompt, above, has the words
          staging: shotStaged[i] || undefined,
          // the frame it ENDED on — the picture of what it did to its place (S12): a re-roll ends on it again
          // (film-edit.server.ts → renderDialogueClipTo(…, { endImage: shot.end }))
          end: shotEnds[i] || undefined,
          // a beat filmed on Kling in a film of another engine: a re-roll of it uses Kling again (film-edit.server.ts)
          ...(shotOnKling[i] ? { engine: "kling3" } : {}),
          // the cut INTO this shot is a straight one (another place, or a horror film's reveal) — so that a
          // re-cut of the film (film-edit.server.ts → finishCut) can keep it one instead of dissolving
          ...(hardSeams.has(i) ? { cut: "hard" } : {}),
          ...(finishing?.shots[i] || {}),
        })),
      }),
    },
  });
  // (the film is made and its shots are on the piece: the record a restart would have needed — every shot's
  //  prompt, a hundred kilobytes for a long film — is dropped from the job's row, which pages still read)
  await ckpt({ ckShots: undefined });
  // THE SHOT GATE · G6 — its checkpoint (ckGate) dropped with the shots' record, and its own frames with it. Off: nothing.
  if (gate.mode !== "off") { await ckpt({ ckGate: undefined }); gate.cleanup(); }
  return asset.id;
}
