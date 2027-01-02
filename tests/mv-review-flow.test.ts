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
