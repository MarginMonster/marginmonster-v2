/* THE MUSIC ROOM, REVIEWED FROM EIGHT ANGLES — 2027-01-02, while the owner slept: "Review from all angles … This needs to work. …
 * Cosmetics and user interface plus ease of use is just as important as the final outcome of the clips." Eight readers walked the room
 * and a second reader checked every finding against the code. These are the STATE bugs that were confirmed, each pinned where it was
 * fixed: taps that threw work away, waits and failures that appeared off the screen, buttons that swallowed the tap. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f: string) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const ui = read("app/routes/web.film.tsx"), beat = read("app/components/film/BeatMaker.tsx"), step = read("app/components/film/SongStep.tsx");
const deck = read("app/components/film/StyleDeck.tsx"), house = read("app/components/film/HorrorHouse.tsx"), dict = read("app/lib/ui-i18n-dict.ts");

test("A TAP ON THE STAGE asks before it throws a finished song away (one tap on any face deleted the lyrics and the song)", () => {
  assert.ok(ui.includes("const [mvCastArm, setMvCastArm] = useState<string | null>(null);"));
  assert.ok(ui.includes("armed: mvCastArm,") && ui.includes("disarm: () => setMvCastArm(null),"));
  assert.ok(ui.includes("if (armKey && !same && !keeps && mvCastArm !== armKey && songRoom && (!!treatment || writing || chainToScenes || songJob.busy)) { setMvCastArm(armKey); return; }"));
  assert.ok(ui.includes("const same = slot > 0 && !!img && img === artistPick;"), "a tap that changes nothing does not ask twice");
  assert.ok(house.includes('t(music ? "That starts your song over. Tap it again to go ahead." : "That starts your script over — tap it again to go ahead.")'), "and it says song, not script");
});

test("A VIDEO THAT WAS SENT is not offered again as 'still here'", () => {
  assert.ok(ui.includes('window.localStorage.setItem("mm-mv-sent", String(Date.now()))'));
  assert.ok(ui.includes('if (kept && kept.at <= Number(localStorage.getItem("mm-mv-sent") || 0)) kept = null;'));
  assert.ok(ui.includes('<button type="button" className="mm-go is-sent" onClick={() => setMakingOpen(true)}>'), "the sent button is the way back to the Now-filming screen");
});

test("THE SET-UP SURVIVES A RELOAD: kept a day, tied to the room's type, read through the validator", () => {
  assert.ok(ui.includes('const SETUP_KEY = "mm-mv-setup-v1";'));
  assert.ok(ui.includes("s.where === roomWhere && typeof s.at === \"number\" && Date.now() - s.at < 24 * 3_600_000 ? readSongSetup(s.setup) : null"));
  assert.ok(ui.includes("if (d.openSong || keptSong.current || treatment || seeds || writing || songJob.busy || entered) return;"), "a song opened from the Archive, or one already in the making, is left alone");
  assert.ok(ui.includes('window.localStorage.removeItem("mm-mv-setup-v1")'), "cleared once its video is sent");
});

test("UPLOADING A SONG: what went wrong is said on the page, and a file dropped beside the box is still taken", () => {
  const up = ui.slice(ui.indexOf("const uploadSong = async"), ui.indexOf("const songErrLine"));
  assert.ok(up.length > 200 && !up.includes("alert("), "no browser pop-up");
  assert.ok(up.includes('setSongErr("file")') && up.includes('setSongErr(r.status === 400 ? "file" : "net")') && up.includes('catch { setSongErr("net"); }'));
  assert.ok(ui.includes('t(songErr === "file" ? "We couldn\'t use that file. Upload an MP3, WAV or M4A under 25 MB." : "Couldn\'t upload that song — mind trying again?")'));
  assert.equal(ui.split("{songErrLine}").length - 1, 3, "all three places a song is uploaded say it");
  assert.ok(ui.includes('window.addEventListener("dragover", over); window.addEventListener("dragleave", leave); window.addEventListener("drop", drop);'));
  assert.ok(ui.includes('e.currentTarget.value = ""; void uploadSong(f);'), "the same file can be chosen again");
});

test("LOCKED BUTTONS LEAD to what is missing instead of swallowing the tap", () => {
  assert.ok(ui.includes('onClick={makeRoomSong} disabled={!!beatBusy} aria-disabled={!topic.trim()}'));
  assert.ok(ui.includes('if (!topic.trim()) { const box = document.getElementById("fr-idea"); box?.scrollIntoView({ block: "center" }); box?.focus({ preventScroll: true }); return; }'));
  assert.ok(ui.includes('aria-disabled={!songIn} onClick={() => { if (songIn) { goPart("video"); return; }'), "the locked 'Your video' tab scrolls to the step's button");
  assert.ok(deck.includes('aria-disabled={none} onClick={() => { if (none) { document.getElementById("sgs-words")?.focus(); return; } onSing(); }}'));
  assert.ok(beat.includes('document.getElementById("bm-say")?.focus(); return; } void change(); }}') && beat.includes('document.getElementById("bm-name")?.focus(); return; } void save(); }}'));
});

test("THE BEAT CREATOR: the wait and a failure show where the tap was, changed picks keep the old beat, the page waits for a beat", () => {
  assert.ok(beat.includes('const [spot, setSpot] = useState<"top" | "card" | "save">("top");'));
  assert.ok(beat.includes('setSpot("card");') && beat.includes('setSpot("save");') && beat.includes("setSpot(from);"));
  assert.ok(beat.includes("{busy && spot === \"card\" ? waitCard : <button type=\"button\" className=\"bm-do\""));
  assert.ok(beat.includes('from === "top" && now.current.takes.length ? [...now.current.takes, { url, of, ops: [], said: [] }] : [{ url, of, ops: [], said: [] }]'), "a beat from changed picks is one more take: Undo brings the tuned one back");
  assert.ok(beat.includes("{(!take || stale) && !busy ? <>"), "'Hear my beat' comes back under changed picks");
  assert.ok(beat.includes('t("About twenty seconds.")'));
  assert.ok(beat.includes('useEffect(() => { onBusy?.(busy); return () => onBusy?.(""); }, [busy]);'));
  assert.ok(ui.includes("if (writing || songJob.busy || beatBusy) return;") && ui.includes("if (!treatment || writing || songJob.busy || beatBusy) return;"), "leaving mid-way dropped the answer");
  assert.ok(beat.includes('{overArm ? t("Tap again to start over") : t("Start over with a new beat")}'));
});

test("THE STORYBOARD: a re-draw says so and can fail out loud, the X asks twice, a new scene asks to be drawn, a changed song is said", () => {
  assert.ok(ui.includes('{isMv ? <b className="mm-sb-busy-tx">{t("Drawing…")}</b> : null}'));
  assert.ok(ui.includes('else if (rd.error && tmpl?.lipSyncSinger) setRerollErr(typeof rd.sceneIndex === "number" ? rd.sceneIndex : rerollingScene);'));
  assert.ok(ui.includes('{isMv && rerollErr === i && rerollingScene !== i ? <button type="button" className="mm-sb-flag" onClick={() => rerollScene(i)} disabled={rerollingScene !== null}><Ico n="refresh" size={11} /> {t("Try again")}</button> : null}'));
  assert.ok(ui.includes('onClick={() => { if (isMv && sceneArm !== i) { setSceneArm(i); return; } setSceneArm(null); sbRemoveScene(i); }}'));
  assert.ok(ui.includes('<button type="button" className="mm-sc-empty" onClick={() => rerollScene(i)}'), "a scene with no picture is not a spinner for ever");
  assert.ok(ui.includes('<button type="submit" className="mm-go" disabled={!canGo || rerollingScene !== null}>'), "the video is not made while a picture is changing");
  assert.ok(ui.includes('<p className="mm-resing" role="status">') && ui.includes('note={tmpl?.lipSyncSinger && songFirst && songJob.song && !songHeld ?'), "sung again: said above the button and in the confirm sheet");
  assert.ok(ui.includes('sub={songSource === "upload" || songHeld ? t("Your video uses this exact song.") : t("You changed something, so we sing it again when you make the video.")}'));
});

test("THE FOUR START-OVERS ask twice (tap-again, the app's own pattern)", () => {
  assert.ok(step.includes('{newArm ? t("Tap again to start over") : t("Start a new song")}') && step.split("{newBtn}").length - 1 === 3);
  assert.ok(deck.includes('if (edited && !arm) { setArm(true);') && deck.includes('{arm ? t("Tap again to rewrite") : t("Write")}'));
  assert.ok(ui.includes('{redrawArm ? t("Tap again to redraw") : t("Draw every scene again")}'));
  assert.ok(ui.includes("if (tmpl?.lipSyncSinger && hasStills && !overArm) { setOverArm(true);"));
});

test("THE WAITS AND THE FAILURES read the same way everywhere", () => {
  const room = read("app/components/film/WritersRoom.tsx");
  assert.ok(room.includes("usual >= 60 && (sec < usual || usual >= 120) ? t(\"Usually about {n} min · {s} in\""), "a minute or more is said in minutes");
  assert.ok(ui.includes('const writeFail = tr(lang, form.get("filmSongLang") ? "We couldn\'t write your words this time. Try again in a moment."'), "a song's failure is not the film's sentence about Horror");
  assert.ok(step.includes('document.querySelector(".sgs .sgs-err")?.scrollIntoView({ block: "center" })'), "a failure is brought to the eye");
  assert.ok(ui.includes('t(singVoice && artistPick ? "Free. Hear it before you make the video" : "Free. Hear it right here in a couple of minutes.")'), "no 'couple of minutes' before a first song in a new voice");
  for (const s of ["That starts your song over. Tap it again to go ahead.", "We couldn't use that file. Upload an MP3, WAV or M4A under 25 MB.", "Tap again to start over", "We couldn't write your words this time. Try again in a moment."]) assert.equal(dict.split(JSON.stringify(s) + ":").length - 1, 5, `${s}: said in five languages`);
});
