/* THE MUSIC ROOM, REVIEWED FROM EIGHT ANGLES (2) — 2027-01-02, while the owner slept: "Get this shit organized and looking attractive for
 * me … Make sure it's easy and organized and not over complicated." These are the LAYOUT and LOOK fixes that a second reader confirmed
 * against the code: what already has an answer is one row, a step is a card, the place leads the video's part, the step forward stands
 * under the song, the ways back stand under the button, and one system of colour, corner and button runs through the room. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f: string) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const ui = read("app/routes/web.film.tsx"), beat = read("app/components/film/BeatMaker.tsx"), step = read("app/components/film/SongStep.tsx");
const deck = read("app/components/film/StyleDeck.tsx"), house = read("app/components/film/HorrorHouse.tsx"), kit = read("app/components/film/MusicKit.tsx"), dict = read("app/lib/ui-i18n-dict.ts");
const M = ':root .fh.is-v2[data-room="music"] .fh-room';

test("THE SONG'S SET-UP: three cards, and the two blocks that already have an answer are one row each", () => {
  const setup = ui.slice(ui.indexOf("      {mvSourceNode}\n      {/* ONE CARD A STEP"), ui.indexOf("  /* WHAT KIND OF MUSIC VIDEO — asked first"));
  assert.equal(setup.split('<section className="mk-card"').length - 1, 3, "what it is, its beat, its words");
  assert.equal(setup.split("</section>").length - 1, 3);
  // the order he set stays: kind, length, beat, lyrics, button
  const at = (x: string) => { const i = setup.indexOf(x); assert.ok(i >= 0, x); return i; };
  assert.ok(at('t("What kind of song?")') < at('t("How long?")') && at('t("How long?")') < at("{beatRow}") && at("{beatRow}") < at('t("Your lyrics")') && at('t("Your lyrics")') < at('className="mk-make"'));
  // the language is a row until it is wanted; one the genre chose or the customer tapped keeps the strip open
  assert.ok(ui.includes('const langQuiet = !!mvLangsNode && !langOpen && !mvLangPick && mvLang === songLangFor("", "", d.outputLang);'));
  assert.ok(setup.includes('<button type="button" className="mk-fold" onClick={() => setLangOpen(true)}><Ico n="globe" size={20} /><span><b>{t("Sung in")}</b><small lang={mvLang}>{SONG_LANG_NAMES[mvLang] || mvLang}</small></span><em>{t("Change")}</em></button>'));
  assert.ok(setup.includes("      {mvLangsNode}\n"), "the strip itself is still here");
  // the beat creator is a row until it is wanted, and stays open once a beat is made; it stays mounted under the row
  assert.ok(ui.includes("const beatRow = d.leanAdmin && !beatOpen && !beatToSing ? ("));
  assert.ok(setup.includes('<>{beatRow}<section className="mk-card" hidden={!!beatRow}><span className="mk-sub">{d.leanAdmin ? t("Your beat") : t("Pick a style")}</span>{mvDeckNode}</section></>'));
  assert.ok(ui.includes("songJob.clear(); setSongOf(null); setBeatOpen(false);") && ui.includes('setMvSound(""); setBeatOpen(false); };'), "a new song starts on the row again");
  // …and the lyric sheet shows the same row, not the whole creator a second time
  assert.ok(ui.includes('error: treatmentFetcher.data?.error || "", ...(beatRow ? { fold: beatRow } : {}) }} />'));
  assert.ok(step.includes("deckFold={sheet.fold}") && deck.includes("{deckFold ? deckFold : deck ? <>"));
  for (const s of ["Make my own beat", "Video style", "MP3, WAV or M4A."]) assert.ok(dict.includes(`"${s}":`), s);
});

test("THE VIDEO'S PART: the place leads, open; three answered things are one row each; the engines stay open", () => {
  const part = ui.slice(ui.indexOf("  const roomMusic = studioV2On && mvStage ? (<>"), ui.indexOf("  const songLinesNote ="));
  const at = (x: string) => { const i = part.indexOf(x); assert.ok(i >= 0, x); return i; };
  assert.ok(at("hv-sec-where hv-mv-where") < at("mk-folded hv-mv-dress") && at("mk-folded hv-mv-dress") < at("mk-folded hv-mv-lyrics") && at("mk-folded hv-mv-lyrics") < at("mk-folded hv-mv-cut") && at("mk-folded hv-mv-cut") < at('t("Shape and engine")'));
  assert.ok(ui.includes('const [mvOpen, setMvOpen] = useState<"" | "dress" | "lyrics" | "cut">("");'));
  assert.ok(ui.includes('<button type="button" className="mk-fold" aria-expanded={mvOpen === key} onClick={() => setMvOpen(mvOpen === key ? "" : key)}>'));
  assert.ok(part.includes('{mvRow("dress", "fh-h-dress", "shirt", t("Outfits"), t(mvDress === "keep" ? "Keep their look" : "Fit the song"))}'));
  assert.ok(part.includes('{mvRow("lyrics", "fh-h-lyr", "article", t("Lyrics on screen"), t(CAPTION_STYLES.find((c) => c.key === mvLyrics)?.label || "Off"))}'));
  assert.ok(part.includes("      {mvLyricsNode}\n") && part.includes("      {mvPaceNode}\n"), "every control is still there, a tap away");
  assert.ok(part.includes('<LengthFoot shape={mvShape} engines={roomEngines}'), "the three engines are never folded");
  // the genre's own speed IS Automatic: one button that names it
  assert.ok(ui.includes('const genrePace = paceFor(filmGenre, ""); const autoFits = !(songInHand && sceneSecondsFor(genrePace) !== mvSceneSec); const autoOn = !pacePick || pacePick === genrePace;'));
  assert.ok(ui.includes('{t("Automatic")} · {t(PACES[genrePace].label)}</button> : null}') && ui.includes("{pacesNow.filter((p) => !(autoFits && p === genrePace)).map((p) => ("));
  // the kind of video is said in the video's part, under the song, with a label
  assert.ok(ui.includes('<em>{t("Video style")}</em><b>{t(mvTypeNow.name)}</b>') && ui.includes("const mvTypeLine = mvParts ? null : mvTypeRow;"));
  assert.ok(ui.includes('songStep={partNow === "video" && mvTypeRow ? <>{roomSong}{mvTypeRow}</> : roomSong}'));
  // one phrase for the next step, everywhere
  assert.ok(!ui.includes('t("Outfits, place, shape and engine.")') && !step.includes('t("Next you set up the video: outfits, place and engine.")'));
  assert.ok(step.includes('`${t("Next: your video")} · ${t("Place, outfits and engine")}`'));
});

test("THE STEP FORWARD STANDS UNDER THE SONG, and the cat says what is true where they are", () => {
  const ready = step.slice(step.lastIndexOf("{job.error ? <p className=\"sgs-err\" role=\"alert\">{t(job.error)}</p> : null}"));
  assert.ok(ready.indexOf('t("Use this song")') < ready.indexOf('t("Change the beat")') && ready.indexOf('t("Change the beat")') < ready.indexOf('className="sgs-ly"'), "under the player, above the ways to change it and the words");
  assert.equal(step.split('className="sgs-go" onClick={onUse}').length - 1, 1, "once");
  assert.ok(house.includes('sung: [MUSIC_TIPS[2], "Your video uses this exact song. Next you see every scene, free."],'));
  assert.ok(house.includes('changed: ["You changed something, so we sing it again when you make the video.", "Not sure? Leave these as they are. You can change any scene next."],'));
  assert.ok(ui.includes('songJob.song ? (songIn && !songHeld ? "changed" : "sung") : treatment || writing ? "song" : "start") : undefined}'));
});

test("THE BEAT CREATOR folds once there is a beat: one line and the player; naming, saving and changing stand under it on the light card", () => {
  assert.ok(beat.includes("const folded = !!take && !stale && openFor !== take.url;"));
  assert.ok(beat.includes('<div className="bm-picks" hidden={folded}>'));
  assert.ok(beat.includes('aria-expanded={!folded} onClick={() => setOpenFor(folded ? take.url : "")}>{folded ? t("Change") : t("Done")}</button>'));
  const out = beat.slice(beat.indexOf("<div className={`bm-out${stale"), beat.indexOf('<div className="bm-edit">'));
  assert.ok(out.includes('className="bm-pl"') && !out.includes("bm-save") && !out.includes("bm-say"), "ink is the player only");
  const edit = beat.slice(beat.indexOf('<div className="bm-edit">'), beat.indexOf("</>) : null}", beat.indexOf('<div className="bm-edit">')));
  for (const x of ['className="bm-save"', '<details className="bm-ed"><summary className="bm-nh">{t("Edit this beat")}</summary>', 'className="bm-fix"', 'className="bm-do"', "bm-new"]) assert.ok(edit.includes(x), x);
  assert.ok(beat.includes("document.body.style.overflow = \"hidden\""), "the page behind the instrument pop-up stays still on a phone");
  assert.ok(beat.includes(":root .bm .bm-own,:root .bm .bm-say,:root .bm .bm-save input{font-size:16px;}"), "an iPhone does not zoom the page on a tap");
});

test("ONE SYSTEM: one green button look, one line round a white control, one way of saying picked, no numbers on optional steps", () => {
  assert.ok(kit.includes("--mk-green:#0C7A46;") && kit.includes("--mk-r-ctl:14px;--mk-r-tile:16px;--mk-r-card:20px;"));
  const make = kit.slice(kit.indexOf(".fh.is-v2 .mk-make{display:flex;"), kit.indexOf(".fh.is-v2 .mk-make b{"));
  assert.ok(make.includes("background:#0C7A46;") && !make.includes("gradient") && make.includes("border-radius:14px;") && make.includes("min-height:56px;"));
  assert.ok(kit.includes(`${M} .fh-lab>i{display:none !important;}`), "the switch keeps its own 1 and 2");
  assert.ok(kit.includes(".fh.is-v2 .mk-card{margin:12px 0 0;padding:20px;border-radius:20px;background:#FFFDF7;"));
  assert.ok(kit.includes(`${M} .fh-pane>.hv-sec-song{order:0;margin:12px 0 0 !important;padding:0 !important;border-radius:0;background:none;box-shadow:none;animation:none;}`), "the song's part is cards, not one long card");
  assert.ok(!/inset 0 0 0 2px #0C7A46,0 10px 20px/.test(kit), "picked is a green line on mint, with no glow under it");
  assert.ok(kit.includes(`${M} .fh-pane>.mk-folded+.mk-folded{margin-top:0;`) && kit.includes(`${M} .fh-pane>.mk-folded:has(+.mk-folded:not([style])){`), "the three rows read as one list");
  assert.ok(!kit.includes('content:"✓"'), "the tick is drawn, not typed");
  assert.ok(ui.includes(".mm.is-tidy .mm-makegen .mm-tidy2 button,.mm.is-tidy .mm-makegen .mm-preview-btn{width:auto;min-height:44px;"), "the ways back are quiet links");
  assert.ok(ui.includes(".mm-sb-list.is-mv .mm-sc-act,.mm-sb-list.is-mv .mm-sc-act.is-cast,.mm-sb-list.is-mv .mm-sc-act.is-fix{min-height:44px;"));
});

test("THREE CHECKED CODE FAULTS: a beat is not lost to one tap on another kind, a held Enter is not a yes, the cat does not sit on an enlarged picture", () => {
  assert.ok(beat.includes("shelf.current[value.genre] = { made: value, note }; onChange(back ? back.made : null, back ? back.note : \"\");"), "the beat of the kind they left is put aside");
  assert.ok(beat.includes("} else if (!value && back) onChange(back.made, back.note); }, [genre]);"), "…and comes back with its kind");
  assert.ok(beat.includes("if (take && fresh.current === take.url) {"), "only a beat made or changed just now plays itself: one that comes back, or was kept, waits");
  const slide = read("app/components/SlideConfirm.tsx");
  assert.ok(slide.includes("if (e.repeat || Date.now() - openedAt.current < 600) return; finish();"));
  assert.ok(slide.indexOf("const openedAt = useRef(0);") < slide.indexOf('if (!p.open || typeof document === "undefined") return null;'), "a hook stands above the early return");
  assert.ok(ui.includes(".mm-lightbox{position:fixed;inset:0;z-index:10650;") && ui.includes("useModalA11y<HTMLDivElement>(!!zoomImg, () => setZoomImg(null));"));
});

test("THE STAR ALONE, WITH A SONG IN HAND, COSTS NOTHING (the rock walk: 'That starts your song over' for picking who is in the video)", () => {
  // no warning, and nothing thrown away, for the star's own place — a feature, or anything while we are writing, still asks
  assert.ok(ui.includes("const keeps = slot === 0 && songFirst && !!songJob.song && !!treatment && !writing && !chainToScenes && !songJob.busy && !castExtra.some((m) => m.img === img);"));
  assert.ok(ui.includes("if (armKey && !same && !keeps && mvCastArm !== armKey && songRoom &&"));
  // the words and the song stay: the cast's clearing of the words steps aside for the star alone
  assert.ok(ui.includes("const starOnly = lastCastRest.current === castRest; lastCastRest.current = castRest;"));
  assert.ok(ui.includes("if (starOnly && songRoom && songFirst && songJob.song && treatment) return;"));
  assert.ok(ui.indexOf("if (restoring.current) return;\n    if (starOnly && songRoom") > 0, "a set-up being put back is never read as a change");
  // the pictures are written again for the new face at the next Draw my scenes — the same way another place does it
  assert.ok(ui.includes("wroteSet.current = mvSet; wroteStar.current = artistPick || \"\";"));
  assert.ok(ui.includes("const setMoved = wroteSet.current !== mvSet || wroteStar.current !== (artistPick || \"\");"));
  assert.ok(ui.includes("(songSource === \"upload\" || (wroteSet.current === mvSet && wroteStar.current === (artistPick || \"\")))"), "the button says Draw my scenes, not Back to my scenes");
  assert.equal(ui.split("setArtistPick(k.artist); wroteStar.current = k.artist || \"\";").length - 1, 2, "a kept song and a draft come back knowing their star");
  // …and it is sung again only when the VOICE has to change: the singer's sex is part of what the song was asked for
  assert.ok(ui.includes("const songAsk = `${songAsk5.slice(0, -1)},${JSON.stringify(artistGender)}]`;"));
  assert.ok(ui.includes("const askHeld = (kept: string): boolean => kept === songAsk || kept === songAsk5;"), "a song kept before the sex was noted is held as it was");
  assert.equal(ui.split("askHeld(songOf.ask)").length - 1, 2);
  assert.equal(ui.split("songOf.ask === songAsk").length - 1, 0);
});

test("THE MAKING SCREEN BECOMES THE VIDEO WHEN IT LANDS (the rock walk: 'Now filming… 10–15 min' still showed after the video was in the Archive)", () => {
  const making = fs.readFileSync("app/components/film/MakingScreen.tsx", "utf8");
  const pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8");
  // the make answers with its job, and the finished video's record names that job
  assert.ok(ui.includes("const madeJob = await enqueueJob(shop.id, \"GENERATE_VIDEO_AD\", {"));
  assert.ok(ui.includes("return json({ ok: true, queued: \"film\", cost, scenes, jobId: madeJob });"));
  assert.ok(pipe.includes("section: opts.section || \"creator\", ...(jobId ? { jobId } : {}),"));
  // the page asks how its own job stands — the question a quick clip asks, which answers only for the shop's own jobs
  assert.ok(ui.includes("fd.append(\"intent\", \"shortStatus\"); fd.append(\"jobId\", madeJob);"));
  assert.ok(ui.includes("const job = jobId ? await db.job.findFirst({ where: { id: jobId, shopId: shop.id }"), "own jobs only");
  assert.ok(ui.includes("if (alive && asked < 240) timer = window.setTimeout(look, 12_000);"), "it stops asking in the end");
  assert.ok(ui.includes("ready={madeNow?.url || \"\"} failed={madeFailed}"));
  // one that stopped can be made again: the make button is back, with the reason above it
  assert.ok(ui.includes("{seeds ? (alreadySent && !madeFailed ? (") && ui.includes("const madeFailed = !!madeNow && !madeNow.url;"));
  assert.ok(making.includes("? <button type=\"button\" className=\"mkg-btn is-main\" onClick={onBack}>"), "and the stopped screen leads back to the scenes");
  // the screen: a player in place of the walk, and it says where the video is kept
  assert.ok(making.includes("<video className=\"mkg-video\" src={`${ready}#t=0.1`} controls playsInline preload=\"metadata\" aria-label={title} />"));
  assert.ok(making.includes("if (ready || failed) return;"), "the walk stops");
  assert.ok(making.includes("{ready ? t(\"Ready\") : failed ? t(\"It didn't finish\") : t(\"Now filming\")}"));
  assert.ok(!/autoPlay/.test(making), "it never starts playing with sound by itself");
});

test("CHECKED FIXES FROM THE NEWCOMER'S READ: a plan is asked for before the work, padlocks that read as 'pay' are gone, a crossed-out price while it is free, the engine we recommend is named", () => {
  const house = fs.readFileSync("app/components/film/HorrorHouse.tsx", "utf8");
  const kit = fs.readFileSync("app/components/film/MusicKit.tsx", "utf8");
  assert.ok(ui.includes("{!d.canFilm ? <p className=\"mk-plan\"><Ico n=\"coin\" size={18} /><span>{t(\"Pick a plan to make this.\")}</span><a href=\"/web#plans\">{t(\"See plans\")}</a></p> : null}"));
  assert.ok(ui.includes("{!d.canFilm ? <> <a className=\"mk-plan-go\" href=\"/web#plans\">{t(\"See plans\")}</a></> : null}</p>"));
  assert.ok(!ui.includes("<i>{songIn ? 2 : <Ico n=\"lock\" size={14} />}</i>") && ui.includes("<p className=\"mk-next\"><Ico n=\"film\" size={15} />"));
  assert.ok(ui.includes("{mvLength.free ? <s>{t(\"≈ {n} tokens\""), "the usual price is crossed out while it is free");
  assert.ok(kit.includes(".fh.is-v2 .mk-cost s{") && kit.includes(".fh.is-v2 .mk-plan{") && kit.includes(".hv-lx-best{"));
  assert.ok(house.includes("{pickTag && engines.options.some((o) => o.maker === m && o.best) ? <em className=\"hv-lx-best\">{pickTag}</em> : null}"), "absent, it draws nothing: every other room's page is the same bytes");
  assert.ok(house.includes("{backLabel || t(\"Movies\")}</a>") && ui.includes("backLabel={mvTypes ? t(\"Back\") : undefined}"));
  // an uploaded song ends in the same Music card as a written one: the slider, the shape, the three engines and what an engine is
  assert.ok(ui.includes("{mvStage && studioV2On && !d.musicPage ? (\n      <div className=\"fh-sec hv-sec-extras hv-sec-len hv-mv-foot\">"));
  assert.ok(ui.includes("</div>) : (<div id=\"fh-len\"><LengthSlider {...mvLength} foot={<LengthFoot shape={mvShape} engines={roomEngines} engineNote="));
  assert.ok(ui.includes("length={mvParts ? null : mvLength || roomLength}"));
  assert.ok(kit.includes(".hv-mv-foot #fh-len .fk-len-time{color:#14201A;"), "the length it reads out can be read: it was cream on cream");
  assert.ok(kit.includes("@supports (field-sizing:content){.fh.is-v2 .mk-sheet textarea{resize:none;}}"));
});

test("A SHORT VIDEO PROMISES THE WAIT IT TAKES (measured 2027-01-02: 10 and 20 second videos landed in 3 to 6.5 minutes; the room said 10–15)", async () => {
  const { sungFilmMinutes } = await import("../app/lib/film-length.ts");
  assert.deepEqual(sungFilmMinutes(2, { lipSync: true, sceneSec: 5 }), [3, 7]);
  assert.deepEqual(sungFilmMinutes(4, { lipSync: true, sceneSec: 5 }), [3, 7]);
  assert.deepEqual(sungFilmMinutes(6, { lipSync: true, sceneSec: 5 }), [10, 15], "longer ones keep their measure until they are timed again");
});

test("THE REVIEW'S FINAL SPEC (three plans, two judges): the stragglers join the room's one system, and the storyboard's editor has room to type", () => {
  const kit = fs.readFileSync("app/components/film/MusicKit.tsx", "utf8");
  const step = fs.readFileSync("app/components/film/SongStep.tsx", "utf8");
  // the first screen on a short laptop: two slim rows and the Where strip's own tile size
  assert.ok(kit.includes("@media(min-width:701px){\n:root .fh.is-v2[data-room=\"music\"] .fh-room .hv-sec-song .hv-src{flex-direction:row;"));
  assert.ok(kit.includes("@media(min-width:1024px) and (max-height:760px){\n:root .fh.is-v2[data-room=\"music\"] .fh-room .hv-sec-where .hv-place.mk-sound{width:132px;}"));
  // one look for picked, one line round a white control; "Describe a setting" is a thing you add
  assert.ok(kit.includes(".hv-src.on:hover{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;}"));
  assert.ok(kit.includes(".hv-place-own .hv-place-pic{background:#FFFDF7;color:#0C7A46;outline:2px dashed #BFB69B;"));
  // under the lyrics box: his hint, then only what is missing
  assert.ok(kit.includes(".mk-need:not(.is-missing){display:none;}"));
  // the last button is the room's own green button — in the Music room only (the other houses keep their trim)
  assert.ok(kit.includes(":root .fh.is-v2[data-room=\"music\"] .fh-start::before,:root .fh.is-v2[data-room=\"music\"] .fh-start::after{display:none;}"));
  for (const line of kit.split("\n")) if (line.includes(".fh-start")) assert.ok(line.includes('[data-room="music"]') || line.includes(".mk-") || !line.includes(".fh-start{"), `a Start rule outside the Music room: ${line.slice(0, 80)}`);
  // one focus ring, one red
  assert.ok(step.includes(":root .sgs-pl button:focus-visible{outline:3px solid #E7C879;outline-offset:2px;}") && step.includes(":root .sgs-err{color:#A33A1E;}"));
  // THE STORYBOARD: a sent button that can be read (it was dark green on solid green), a shortcut to the make box, and the editor as a drawer
  assert.ok(ui.includes(".mm.is-tidy .mm-makegen .mm-go.is-sent{background:#EAF6EF;color:#0A5F37;box-shadow:none;}"));
  assert.ok(ui.includes("<button type=\"button\" className=\"mm-sb-jump\" onClick={() => document.querySelector(\".mm-makegen .mm-go\")?.scrollIntoView("));
  assert.ok(ui.includes("{isMv && seeds && sceneFixPick === i ? (\n                  <div className=\"mm-sc-drawer is-fix\" role=\"group\" aria-label={t(\"Edit scene {n}\", { n: i + 1 })}>"));
  const acts = ui.slice(ui.indexOf("<div className=\"mm-sc-acts\">"), ui.indexOf("{isMv && seeds && sceneFixPick === i ? ("));
  assert.ok(!acts.includes("<div className=\"mm-sc-fix\">"), "the box is no longer squeezed inside the card");
  assert.equal(ui.split("<div className=\"mm-sc-fix\">").length - 1, 1);
  // one editor at a time
  assert.ok(ui.includes("setSceneFixErr(\"\"); setSceneFixDraft(\"\"); setSceneCastPick(null); setScenePropPick(null); setSceneFixPick(sceneFixPick === i ? null : i);"));
  assert.ok(ui.includes("setSceneCastPick(null); setSceneFixPick(null);\n"));
  assert.ok(ui.includes("${editing || sceneFixPick === i ? \" is-editing\" : \"\"}"));
  // less motion where the device asks for it
  assert.ok(ui.includes("behavior: window.matchMedia?.(\"(prefers-reduced-motion: reduce)\").matches ? \"auto\" : \"smooth\" }); };"));
  assert.ok(ui.includes("@media(prefers-reduced-motion:reduce){.mm.is-tidy .mm-sb-list.is-mv .mm-sc{animation:none;}}"));
  // the storyboard's plan sentence has its way forward
  assert.ok(ui.includes("{t(\"Pick a plan on the Dashboard first — film runs on tokens.\")} <a href=\"/web#plans\">{t(\"See plans\")}</a></p>}"));
});

test("A SONG OVER THEIR OWN BEAT: 'Change the beat' goes back to the beat creator, and the finished video is taken from the screen it lands on", () => {
  const page = fs.readFileSync("app/routes/web.film.tsx", "utf8");
  assert.ok(page.includes("const backToBeat = () => {"), "the page has the way back");
  assert.ok(page.includes('keepRoomSong({ state: "written", where: keptSong.current?.where || roomWhere, setup: JSON.parse(songSetup()), ask: songAsk, treatment });\n    setBeatOpen(true); goPart("song");'), "the words stand as written, the creator is open, the song's part is shown");
  assert.ok(page.includes("onBeat={beatToSing ? backToBeat : undefined}"), "only with a beat of their own");
  const step = fs.readFileSync("app/components/film/SongStep.tsx", "utf8");
  assert.equal(step.split('onClick={() => (onBeat ? onBeat() : setEdit("beat"))}').length - 1, 2, "both Change the beat buttons take it");
  const making = fs.readFileSync("app/components/film/MakingScreen.tsx", "utf8");
  assert.ok(making.includes('? <a className="mkg-btn" href={ready} download>'), "Download stands where the video lands");
});

test("ONE TEN-SECOND SCENE IS SAID AS IT IS TIMED: 3–7 minutes, not 12–18 (the country walk: 6.4 minutes on Kling 4)", async () => {
  const { sungFilmMinutes } = await import("../app/lib/film-length.ts");
  assert.deepEqual(sungFilmMinutes(1, { lipSync: true, sceneSec: 10 }), [3, 7]);
  assert.deepEqual(sungFilmMinutes(6, { lipSync: true, sceneSec: 10 }), [19, 28], "longer ones keep their measure until they are timed");
});
