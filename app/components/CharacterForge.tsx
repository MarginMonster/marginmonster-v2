/* "Create your character" — the one dialog, wherever a cast is shown.
 *
 * It used to live inside the Studio (web.studio.tsx), so creating a character from the Presenters
 * section meant being sent to another page. Now it is a component that talks to its own resource route
 * (app/routes/api.character.tsx) and can be opened in place: Presenters, the Studio's presenter picker.
 *
 * Two steps, the way the owner asked for it (2026-11-17: "generate character with the description, see
 * the image still — with a final Register Character if you like the look"):
 *   1. SEE THEM   describe them and/or add a picture → one free preview. Try another, or edit the description.
 *   2. REGISTER   name, voice, vibe → "Register · N tokens". This is the only place tokens are charged,
 *                 and the character is made from the very picture on screen.
 *
 * A person gets the stock voices (and the maker's own recorded voice); a cartoon or a creature gets the
 * PERFORMED character voices first — "how are we going to get the proper [voices] for horror or cartoon
 * peeps" — each with the take the owner approved behind its ▶.
 *
 * The CSS travels with it as FORGE_CSS (cf- prefix); a route that renders the dialog includes that
 * string and VOICE_UI_CSS (the voice picker's) in its own <style> block. */

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useFetcher, useRevalidator } from "@remix-run/react";
import { Ico } from "../lib/icons";
import { useT } from "../lib/ui-lang";
import { useModalA11y } from "../lib/use-modal-a11y";
import { AVATAR_VOICES, DEFAULT_AVATAR_VOICE } from "../lib/avatar-voice-catalog";
import { DEFAULT_CHARACTER_VOICE, characterVoice, characterVoiceSample } from "../lib/character-voices";
import { CHAR_DESC_MAX, genderFromWords, type CharKind } from "../lib/character-prompts";
import { MOTION_MAX } from "../lib/character-motion";
import { KnownForBox } from "./film/KnownForBox";
import { CAST_MAKING_CSS, CastReveal, HelpurrRun } from "./CastMaking";

/** who stands for each kind, on the maker's own tiles and its empty stage — our stock cast's cut-outs */
const KIND_PIC: Record<CharKind, string> = { person: "/kits/mei/s00.webp?v=2", cartoon: "/kits/pip/s00.webp?v=2", monster: "/kits/monster/s00.webp?v=5" };
import { VoicePicker, type MyVoiceT } from "./VoicePicker";

/** One look drawn today — this sitting's, or (from the server) earlier today's: tap it to bring it back. */
type Look = { file: string; refFile: string; kind: CharKind; desc: string; from?: string };
type Info = { hasPlan: boolean; canCreate: boolean; costs: { person: number; character: number }; left: number; perDay: number; myVoices: MyVoiceT[]; canMakeVoice: boolean; looks?: Look[]; /** the app's owner: no daily cap */ unlimited?: boolean; error?: string };
/** `from`: the look a preview was EDITED from ("Edit description") — "Try another" then edits that same look again. */
type PreviewReply = { preview?: { file: string; refFile: string; kind: CharKind; left: number; from?: string }; error?: string };
type RegisterReply = { registered?: { name: string; kind: CharKind }; error?: string };

// `mv`: the example under "How they move" (the owner, 2026-12-12) — one short line, carried into every film they are in
const KINDS: Array<{ k: CharKind; label: string; icon: string; hint: string; eg: string; mv: string }> = [
  { k: "person", label: "Person", icon: "presenter", hint: "A photo of you or a model — front-facing works best", eg: "e.g. warm smile, early 30s, short dark curls, smart-casual", mv: "e.g. bouncy walk, talks with her hands" },
  { k: "cartoon", label: "Cartoon", icon: "paw", hint: "A drawing, a sketch, your mascot — anything that shows them", eg: "e.g. a round orange fox cub with a white-tipped tail, a green scarf and a big grin", mv: "e.g. waddles, tail swishing" },
  { k: "monster", label: "Creature", icon: "moon", hint: "A drawing, a sketch, a still — anything that shows them", eg: "e.g. a hulking swamp creature with antlers, glowing eyes and arms that reach its knees", mv: "e.g. crawls on walls, head twitching" },
];

const voiceFor = (kind: CharKind, gender: "f" | "m") => (kind === "person" ? DEFAULT_AVATAR_VOICE[gender] : DEFAULT_CHARACTER_VOICE[kind][gender]);

/** KEEP IN MY CAST (2026-11-24): the dialog opened ON a character a story invented — the portrait the story
 *  drew, its name, and the words it was described with. Nothing is drawn: the portrait itself becomes the
 *  preview (api.character → adopt), so the maker lands on step two with the face they saw in every scene.
 *  `kind` and `gender` are a first guess (story-picture.ts → keepGuess); the kind can be changed here,
 *  before anything is charged — the price follows it. */
export type ForgeSeed = { img: string; name: string; look: string; kind: CharKind; gender: "f" | "m" };

export function CharacterForge({ open, onClose, seed, start }: { open: boolean; onClose: () => void; seed?: ForgeSeed | null; /** what is being made when it opens ("Create your own" beside the soap animals: a creature) */ start?: CharKind }) {
  const t = useT();
  const revalidator = useRevalidator();
  const info = useFetcher<Info>();
  const drawer = useFetcher<PreviewReply>();
  const registrar = useFetcher<RegisterReply>();

  const [kind, setKind] = useState<CharKind>(start || "person");
  const [file, setFile] = useState<File | null>(null);
  const [thumb, setThumb] = useState("");
  const [desc, setDesc] = useState("");
  // HOW THEY MOVE — optional, one short line; sent at Register and kept with the character (character-motion.ts)
  const [motion, setMotion] = useState("");
  // KNOWN FOR (the owner 12-17: "also prompted upon creature creation") — a creature's three, asked as it is made
  const [knownNew, setKnownNew] = useState<string[]>(["", "", ""]);
  const [preview, setPreview] = useState<{ file: string; refFile: string; from?: string } | null>(null);
  // EDITING A LOOK (the owner, 2026-11-24: "I tried to edit her hair to blonde and it changed her face"): after
  // "Edit description" the next preview is that look, changed only where the words change — not a new face
  const [editing, setEditing] = useState<{ file: string; refFile: string } | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  // TODAY'S LOOKS (the owner, 2026-12-12: "Try another" replaced the look he liked and it was gone): every look drawn
  // today, oldest first — earlier today's from the server, this sitting's as they arrive
  const [looks, setLooks] = useState<Look[]>([]);
  const addLooks = useCallback((more: Look[]) => setLooks((have) => [...have, ...more.filter((m) => !have.some((h) => h.file === m.file))].slice(-8)), []);
  const [name, setName] = useState("");
  const [gender, setGender] = useState<"f" | "m">("m");
  const [voice, setVoice] = useState(DEFAULT_AVATAR_VOICE.m);
  const [energy, setEnergy] = useState("warm");
  // REGISTER UNDER THE PICTURE (the owner, 2026-12-12): the voice is ONE row — the picked voice and "Change"; the list,
  // He/She and the vibe open under it. `voiceSet`: the maker chose a voice or He/She themselves — the description's
  // own words no longer decide it
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceSet, setVoiceSet] = useState(false);
  const [hearing, setHearing] = useState(false);
  const hearRef = useRef<HTMLAudioElement | null>(null);
  // "registering" covers the spinner, the confirmation and a failed registration — until it is closed
  const [registering, setRegistering] = useState(false);


  // It is drawn on <body> (a portal), like the Presenters character view: inside .wb-main the scrim's
  // z-index only counts against the page, and the site header shows through the top of the dialog.
  // <body> exists only in the browser — and ?forge=1 opens the dialog on the very first render.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const reset = useCallback(() => {
    setKind("person"); setFile(null); setDesc(""); setMotion(""); setLooks([]); setPreview(null); setEditing(null); setName(""); setGender("m");
    setVoice(DEFAULT_AVATAR_VOICE.m); setEnergy("warm"); setRegistering(false); setVoiceOpen(false); setVoiceSet(false);
  }, []);
  const registered = registrar.state === "idle" ? registrar.data?.registered : undefined;
  // Closing after a character was registered starts the next one from a clean sheet — however it is
  // closed (Esc, the ✕, the backdrop). Left as it was, reopening showed the same picture with a live
  // "Register" button under it.
  const close = useCallback(() => { if (registered) reset(); else setRegistering(false); onClose(); }, [registered, reset, onClose]);
  const dialogRef = useModalA11y<HTMLDivElement>(open && mounted, close);
  // (the floating Helpurr cat sat over the price line at the bottom of the dialog — it steps aside while it is open)
  useEffect(() => {
    if (!open || !mounted) return;
    document.body.classList.add("cf-on");
    return () => document.body.classList.remove("cf-on");
  }, [open, mounted]);

  // what the dialog needs to draw itself — fetched each time it opens, so prices and the day's count are current
  useEffect(() => { if (open) info.load("/api/character"); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (info.data && typeof info.data.left === "number") setLeft(info.data.left); }, [info.data]);
  useEffect(() => { if (info.data?.looks?.length) addLooks(info.data.looks); }, [info.data, addLooks]);
  useEffect(() => {
    if (!file) { setThumb(""); return; }
    const url = URL.createObjectURL(file);
    setThumb(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (drawer.state !== "idle" || !drawer.data?.preview) return;
    const p = drawer.data.preview;
    setPreview({ file: p.file, refFile: p.refFile, ...(p.from ? { from: p.from } : {}) });
    setEditing(null);
    setLeft(p.left);
    if (!seed && !voiceSet) {
      const g = genderFromWords(desc) || "m";
      setGender(g); setVoice(voiceFor(p.kind, g));
    }
    // (a story's adopted portrait is not one of the day's looks)
    if (!seed) addLooks([{ file: p.file, refFile: p.refFile, kind: p.kind, desc: desc.trim(), ...(p.from ? { from: p.from } : {}) }]);
  }, [drawer.state, drawer.data]); // eslint-disable-line react-hooks/exhaustive-deps
  // the new character should be in the cast behind the dialog the moment it exists
  useEffect(() => { if (registered) revalidator.revalidate(); }, [registered]); // eslint-disable-line react-hooks/exhaustive-deps

  // KEEP IN MY CAST — opened on a story's character: everything is filled in from the story, and its
  // portrait is made the preview straight away. Nothing is drawn and nothing is charged by this.
  const adopt = (s: ForgeSeed, k: CharKind) => {
    const fd = new FormData();
    fd.set("intent", "adopt");
    fd.set("img", s.img);
    fd.set("charKind", k);
    fd.set("avatarDesc", s.look.trim().slice(0, CHAR_DESC_MAX));
    drawer.submit(fd, { method: "post", action: "/api/character" });
  };
  const seedKey = open && seed ? seed.img : "";
  useEffect(() => {
    if (!seedKey || !seed) return;
    setKind(seed.kind); setFile(null); setDesc(seed.look.trim().slice(0, CHAR_DESC_MAX)); setPreview(null);
    setName(seed.name.trim().slice(0, 40)); setGender(seed.gender); setVoice(voiceFor(seed.kind, seed.gender)); setEnergy("warm"); setRegistering(false);
    adopt(seed, seed.kind);
  }, [seedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open || !mounted) return null;

  const d = info.data && !info.data.error ? info.data : null;
  const canCreate = d ? d.canCreate : true; // until we know, don't flash a warning
  const drawing = drawer.state !== "idle";
  const cost = d ? (kind === "person" ? d.costs.person : d.costs.character) : null;
  const spec = KINDS.find((x) => x.k === kind) || KINDS[0];

  const pickKind = (k: CharKind) => {
    if (k === kind) return;
    // (another kind is another drawing — not an edit of the look they saw)
    setKind(k); setPreview(null); setEditing(null); setVoice(voiceFor(k, gender));
  };
  const startNew = () => {
    setPreview(null); setEditing(null); setFile(null); setDesc(""); setMotion(""); setName("");
    if (!voiceSet) { setGender("m"); setVoice(voiceFor(kind, "m")); }
  };
  const bringBack = (l: Look) => {
    setPreview({ file: l.file, refFile: l.refFile, ...(l.from ? { from: l.from } : {}) });
    setEditing(null);
    if (l.kind !== kind) { setKind(l.kind); setVoice(voiceFor(l.kind, gender)); }
    setDesc(l.desc);
  };
  // the row itself: shown once there are two looks to choose between
  const looksRow = !seed && looks.length > 1 ? (
    <div className="cf-looks" role="group" aria-label={t("Today's looks")}>
      <span className="cf-looks-t">{t("Today's looks")}</span>
      <div className="cf-looks-row">
        {looks.map((l, i) => {
          const on = preview?.file === l.file;
          return (
            <button type="button" key={l.file} className={`cf-look${on ? " sel" : ""}`} aria-pressed={on} disabled={drawing} onClick={() => bringBack(l)}
              aria-label={t("Look {n}", { n: i + 1 })} style={{ backgroundImage: `url(/uploads/${l.file})` }} />
          );
        })}
      </div>
    </div>
  ) : null;
  const pickGender = (g: "f" | "m") => { setGender(g); setVoice(voiceFor(kind, g)); setVoiceSet(true); };
  const pickVoice = (v: string) => { setVoice(v); setVoiceSet(true); };
  // the one voice row: its name, and its sample behind ▶
  const charV = characterVoice(voice);
  const stockV = AVATAR_VOICES.find((v) => v.id === voice);
  const mineV = (d?.myVoices || []).find((v) => v.voiceId === voice);
  const voiceName = charV ? t(charV.label) : stockV ? t(stockV.label) : mineV ? mineV.label : t("Voice");
  const voiceSample = charV ? characterVoiceSample(voice) : stockV ? `/voice-samples/${voice}.mp3` : mineV?.preview || "";
  const hear = () => {
    const a = hearRef.current;
    if (!a || !voiceSample) return;
    if (hearing) { a.pause(); setHearing(false); return; }
    a.src = voiceSample; a.currentTime = 0;
    a.play().then(() => setHearing(true)).catch(() => setHearing(false));
  };
  // (a story's character: "a cartoon, not a person" — the same portrait, kept as another kind. The price
  //  on the button follows; tapping the kind already chosen tries again when bringing them over failed.)
  const reKind = (k: CharKind) => {
    if (!seed || (k === kind && preview)) return;
    setKind(k); setVoice(voiceFor(k, gender));
    adopt(seed, k);
  };
  // ask for a preview: with the picture just added, or (for "Try another") the one already uploaded — and, for
  // an edit, the look being edited (`base`), which the server changes only where the words change
  const askPreview = (keptRef?: string, base?: string) => {
    const fd = new FormData();
    fd.set("intent", "preview");
    fd.set("charKind", kind);
    fd.set("avatarDesc", desc.trim());
    if (keptRef) fd.set("refFile", keptRef);
    else if (file && !base) fd.set("avatarPhoto", file);
    if (base) fd.set("editOf", base);
    drawer.submit(fd, { method: "post", action: "/api/character", encType: "multipart/form-data" });
  };
  const register = () => {
    if (!preview) return;
    const fd = new FormData();
    fd.set("intent", "register");
    fd.set("previewFile", preview.file);
    fd.set("avatarName", name.trim());
    fd.set("avatarGender", gender);
    fd.set("avatarVoice", voice);
    fd.set("avatarEnergy", energy);
    if (motion.trim()) fd.set("avatarMotion", motion.trim().slice(0, MOTION_MAX));
    if (kind === "monster" && knownNew.some((x) => x.trim())) fd.set("avatarKnownFor", JSON.stringify(knownNew));
    registrar.submit(fd, { method: "post", action: "/api/character" });
    setRegistering(true);
  };

  const drawError = !drawing && drawer.data?.error ? <p className="cf-err" role="alert">{String(drawer.data.error)}</p> : null;
  // (the app's owner has no daily cap — the dialog says so rather than counting down)
  const unlimited = !!d?.unlimited;
  const outOfLooks = !unlimited && left === 0;
  const leftNote = unlimited ? t("Unlimited looks (admin)")
    : left == null ? null
    : left > 0 ? t(left === 1 ? "{n} free look left today" : "{n} free looks left today", { n: left })
    : t("No free looks left today — register one you like, or come back tomorrow.");

  return createPortal(
    <div className="ws-scrim cf-scrim" onClick={close}>
      <div ref={dialogRef} className={`cf${(preview || seed) && !registering ? " wide" : ""}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={seed ? t("Keep {name} in your cast", { name: seed.name }) : t("Create your character")}>
        <button type="button" className="cf-x" onClick={close} aria-label={t("Close")}><Ico n="x" size={16} /></button>

        {registering ? (
          registrar.state !== "idle" ? (
            <div className="cf-stage" role="status">
              <CastReveal img={preview ? `/uploads/${preview.file}` : seed ? seed.img : KIND_PIC[kind]} cut={!preview && !seed} pct={6} />
              <span className="cf-stage-txt"><b>{t("Registering {name}…", { name: name.trim() || t("your character") })}</b><HelpurrRun /></span>
            </div>
          ) : registered ? (
            <div className="cf-done">
              <div className="cf-stage is-done"><CastReveal img={preview ? `/uploads/${preview.file}` : seed ? seed.img : KIND_PIC[kind]} cut={!preview && !seed} pct={100} /><span className="cf-stage-txt"><small>{t("In your cast")}</small><b>{registered.name}</b></span></div>
              {registered.kind === "person" ? (
                <>
                                    <p>{t("Making their four outfits and their 3D figure now. About three minutes, longer when a film is rendering. You can leave this page.")}</p>
                </>
              ) : (
                <>
                                    <p>{t("Ready to cast now. Their 3D figure follows in a few minutes.")}</p>
                </>
              )}
              {seed ? (
                // (kept from a story: the maker is in the middle of that story — stay there; the cast opens beside it)
                <div className="cf-done-acts">
                  <button type="button" className="wb-btn cf-go" onClick={close}>{t("Done")}</button>
                  <Link className="cf-again" to="/web/presenters?show=mine" target="_blank" rel="noopener">{t("See your cast")}</Link>
                </div>
              ) : (
                <div className="cf-done-acts">
                  <Link className="wb-btn cf-go" to="/web/presenters?show=mine" onClick={() => { reset(); onClose(); }}>{t("See your cast")}</Link>
                  <button type="button" className="cf-again" onClick={reset}>{t("Create another")}</button>
                </div>
              )}
            </div>
          ) : (
            <div className="cf-done">
              <span className="cf-bad"><Ico n="warning" size={26} /></span>
              <b>{t("That didn't go through")}</b>
              <p>{String(registrar.data?.error || t("Something went wrong — nothing was charged. Try again."))}</p>
              <button type="button" className="wb-btn cf-go" onClick={() => setRegistering(false)}>{t("Back")}</button>
            </div>
          )
        ) : (
          <>
            <div className="cf-h">
              <img className="cf-cat" src="/helpurr-film.png?v=1" alt="" />
              <div>
                <small>{t("Casting studio")}</small>
                <b>{seed ? t("Keep {name} in your cast", { name: seed.name }) : preview ? t("Here they are") : t("Who are we casting?")}</b>
                <span>{seed
                  ? t("Straight from your story — the same face. Name them, pick a voice and register; then cast them in any film.")
                  : preview
                  ? t("Like the look? Name them and register. Or try another, free.")
                  : t("Describe them and see them first, free. Nothing is charged until you say yes.")}</span>
              </div>
            </div>

            {!preview && !seed && drawing ? (
              <div className="cf-stage" role="status">
                <CastReveal img={editing ? `/uploads/${editing.file}` : thumb || KIND_PIC[kind]} cut={!editing && !thumb} pct={0} />
                <span className="cf-stage-txt"><b>{t("Drawing them…")}</b><span>{desc.trim() ? `“${desc.trim().slice(0, 110)}${desc.trim().length > 110 ? "…" : ""}”` : t("From your picture")}</span><HelpurrRun secs={30} /></span>
              </div>
            ) : !preview && !seed ? (
              <>
                {looksRow}
                <div className="cf-kinds" role="group" aria-label={t("What are they?")}>
                  {KINDS.map((x) => (
                    <button type="button" key={x.k} className={kind === x.k ? "sel" : ""} aria-pressed={kind === x.k} disabled={drawing} onClick={() => pickKind(x.k)}>
                      <img src={KIND_PIC[x.k]} alt="" draggable={false} /><span>{t(x.label)}</span>
                    </button>
                  ))}
                </div>
                <label className="cf-lbl" htmlFor="cf-desc">{t("Describe them")}<span>{t("the more you say, the more it's them")}</span></label>
                <textarea id="cf-desc" className="wb-in cf-desc" rows={3} maxLength={CHAR_DESC_MAX} placeholder={t(spec.eg)} value={desc} onChange={(e) => setDesc(e.target.value)} />
                <span className={`cf-count${desc.length >= CHAR_DESC_MAX * 0.9 ? " near" : ""}`} aria-live="polite">{desc.length}/{CHAR_DESC_MAX}</span>
                {editing ? (
                  // (the look they saw stays on screen while they change the words — it is what gets changed)
                  <div className="cf-up has cf-editing">
                    <span className="cf-thumb" style={{ backgroundImage: `url(/uploads/${editing.file})` }} aria-hidden="true" />
                    <span className="cf-up-t">{t("Changing this one — only what you change in the words will change")}</span>
                    <button type="button" className="cf-fresh" disabled={drawing} onClick={startNew}><Ico n="sparkle" size={13} /> {t("Start a new one")}</button>
                  </div>
                ) : (
                  <label className={`cf-up${thumb ? " has" : ""}`}>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} hidden />
                    {thumb
                      ? <><span className="cf-thumb" style={{ backgroundImage: `url(${thumb})` }} aria-hidden="true" /><span className="cf-up-t">{t("Picture added — tap to change")}</span></>
                      : <><Ico n="camera" size={20} /><span className="cf-up-c"><span className="cf-up-t">{t("Add a picture")}<em> · {t("optional")}</em></span><span className="cf-up-s">{t(spec.hint)}</span></span></>}
                  </label>
                )}
                <label className="cf-lbl cf-lbl-mv" htmlFor="cf-move"><Ico n="sparkle" size={13} /> {t("How they move")}<span>{t("optional")}</span></label>
                <input id="cf-move" className="wb-in cf-move" maxLength={MOTION_MAX} placeholder={t(spec.mv)} value={motion} onChange={(e) => setMotion(e.target.value)} autoComplete="off" />
                {kind === "monster" ? (
                  <KnownForBox t={t} name={name.trim() || t("Your creature")} lines={knownNew} own
                    onChange={(i, v) => setKnownNew((l) => { const n = [...l]; n[i] = v; return n; })} />
                ) : null}
                {drawError}
                {d && !d.hasPlan && <p className="cf-gate">{t("Pick a plan first — creating a character runs on tokens.")} <Link to="/web#plans" onClick={close}>{t("See plans")}</Link></p>}
                {d && d.hasPlan && !d.canCreate && <p className="cf-gate">{t("Custom characters need a plan with video — Studio and up.")} <Link to="/web#plans" onClick={close}>{t("See plans")}</Link></p>}
                <button type="button" className="wb-btn cf-go" disabled={drawing || (editing ? desc.trim().length < 3 : !file && desc.trim().length < 8) || !canCreate || outOfLooks} onClick={() => (editing ? askPreview(editing.refFile, editing.file) : askPreview())}>
                  <Ico n="eye" size={16} /> {t("Show me first — free")}
                </button>
                <p className="cf-note">
                  {cost != null ? t("Seeing them is free. Keeping them is {n} tokens.", { n: cost }) : t("Seeing them is free.")}
                  {leftNote ? <> <b>{leftNote}</b></> : null}
                </p>
              </>
            ) : (
              <div className="cf-two">
                <div className="cf-col">
                  {/* (a story's character: the portrait the story drew — shown at once, while it is brought over) */}
                  <div className={`cf-prev${drawing ? " is-drawing" : ""}`}><img src={preview ? `/uploads/${preview.file}` : seed ? seed.img : ""} alt={t("Your character")} /></div>
                  {drawing ? <HelpurrRun secs={30} /> : null}
                  {seed ? (
                    <>
                      <div className="cf-lbl">{t("What are they?")}<span>{t("a person gets outfits; a cartoon or a creature keeps this look")}</span></div>
                      <div className="cf-kinds" role="group" aria-label={t("What are they?")}>
                        {KINDS.map((x) => (
                          <button type="button" key={x.k} className={kind === x.k ? "sel" : ""} aria-pressed={kind === x.k} disabled={drawing} onClick={() => reKind(x.k)}>
                      <img src={KIND_PIC[x.k]} alt="" draggable={false} /><span>{t(x.label)}</span>
                    </button>
                        ))}
                      </div>
                    </>
                  ) : preview ? (
                    <>
                      {looksRow}
                      <div className="cf-prevacts">
                        {/* (a look that was itself an edit is tried again AS that edit — the same face, another take) */}
                        <button type="button" disabled={drawing || outOfLooks} onClick={() => askPreview(preview.refFile, preview.from)}>{drawing ? <>{t("Drawing…")}</> : <><Ico n="refresh" size={13} /> {t("Another")}</>}</button>
                        <button type="button" disabled={drawing} onClick={() => { setEditing({ file: preview.file, refFile: preview.refFile }); setPreview(null); }}><Ico n="pencil" size={13} /> {t("Edit")}</button>
                        <button type="button" disabled={drawing} onClick={startNew}><Ico n="sparkle" size={13} /> {t("Start over")}</button>
                      </div>
                      {leftNote ? <p className="cf-left">{leftNote}</p> : null}
                    </>
                  ) : null}
                  {drawError}
                </div>
                <div className="cf-col">
                  <label className="cf-lbl" htmlFor="cf-name">{t("Name")}</label>
                  <input id="cf-name" className="wb-in cf-nm" placeholder={kind === "person" ? t("e.g. Alex, or your brand") : kind === "monster" ? t("e.g. The Pale Lady, Old Crawley") : t("e.g. Grumble, Captain Biscuit")} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
                  <div className="cf-voice">
                    <button type="button" className={`cf-voice-play${hearing ? " on" : ""}`} disabled={!voiceSample} onClick={hear} aria-label={hearing ? t("Stop preview") : t("Preview the {label} voice", { label: voiceName })}>
                      {hearing ? "⏸" : "▶"}
                    </button>
                    <span className="cf-voice-t"><small>{t("Voice")}</small><b>{voiceName} · {gender === "f" ? t("She") : t("He")}</b></span>
                    <button type="button" className="cf-voice-ch" aria-expanded={voiceOpen} onClick={() => setVoiceOpen((o) => !o)}>{voiceOpen ? t("Done") : t("Change")}</button>
                    <audio ref={hearRef} preload="none" onEnded={() => setHearing(false)} />
                  </div>
                  {voiceOpen ? (
                    <div className="cf-voice-more">
                      <div className="cf-seg">
                        {([["m", "He"], ["f", "She"]] as ["f" | "m", string][]).map(([g, label]) => (
                          <button type="button" key={g} className={gender === g ? "sel" : ""} aria-pressed={gender === g} onClick={() => pickGender(g)}>{t(label)}</button>
                        ))}
                      </div>
                      <VoicePicker gender={gender} value={voice} onChange={pickVoice} myVoices={d?.myVoices || []} canMake={!!d?.canMakeVoice} characterKind={kind === "person" ? undefined : kind} />
                      <div className="cf-lbl">{t("Vibe")}<span>{t("how fast they talk")}</span></div>
                      <div className="cf-seg">
                        {([["warm", "Warm"], ["hype", "Energetic"], ["calm", "Chill"]] as [string, string][]).map(([e, label]) => (
                          <button type="button" key={e} className={energy === e ? "sel" : ""} aria-pressed={energy === e} onClick={() => setEnergy(e)}>{t(label)}</button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <button type="button" className="wb-btn cf-go cf-reg" disabled={drawing || registrar.state !== "idle" || !name.trim() || !canCreate || !preview} onClick={register}>
                    <span>{name.trim() ? t("Add {name} to my cast", { name: name.trim() }) : t("Name them to add them")}</span>{cost != null ? <small>{cost} {t("tokens")}</small> : null}
                  </button>
                  <p className="cf-note">{kind === "person"
                    ? t("They're made from this picture into four outfits, with a 3D figure you can turn around.")
                    : t("This is the look they keep. Their 3D figure — the one you can turn around — follows a few minutes later.")}</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

export const FORGE_CSS = `${CAST_MAKING_CSS}
body.cf-on .mm-fab{display:none;}
/* Drawn on <body>, outside the app shell that sets the type: it must bring its own font and ink (the first deploy showed the whole dialog in the browser's serif). */
.cf-scrim{display:grid;place-items:center;padding:14px;font-family:Inter,-apple-system,sans-serif;color:var(--ink,#14201A);}
.cf{position:relative;width:min(430px,100%);max-height:min(92vh,92dvh);overflow:auto;background:var(--card,#FDFCF7);border-radius:20px;padding:24px 22px 22px;box-shadow:0 30px 80px rgba(8,12,10,.45),inset 0 0 0 1px rgba(255,255,255,.6);animation:cfin .18s ease;}
.cf.wide{width:min(860px,100%);}
@keyframes cfin{from{opacity:0;transform:translateY(8px) scale(.985);}to{opacity:1;transform:none;}}
.cf-x{position:absolute;top:13px;inset-inline-end:13px;width:34px;height:34px;border-radius:50%;border:0;background:var(--paper,#F4F1E6);color:var(--ink2,#4A554E);cursor:pointer;display:grid;place-items:center;padding:0;transition:background .12s;}
.cf-x:hover{background:#E9E4D2;}
.cf-h{display:flex;gap:13px;align-items:flex-start;margin:2px 34px 18px 0;}
.cf-crest{flex:0 0 auto;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;color:#fff;background:linear-gradient(140deg,#16A866 0%,#0C7A46 70%);box-shadow:0 6px 14px rgba(12,122,70,.28);}
.cf-h b{display:block;font-family:Poppins,sans-serif;font-weight:800;font-size:17px;letter-spacing:-.01em;color:var(--ink,#14201A);}
.cf-h>div>span{display:block;font-size:12.5px;line-height:1.5;color:var(--ink2,#4A554E);margin-top:3px;}
.cf-kinds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 12px;}
.cf-kinds button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:46px;padding:8px 6px;border-radius:13px;border:1.5px solid var(--line,#E4DFCF);background:#fff;color:var(--ink2,#4A554E);font:inherit;font-weight:800;font-size:13px;cursor:pointer;transition:border-color .12s,background .12s,color .12s,box-shadow .12s;}
.cf-kinds button:hover:not(:disabled){border-color:#9CCBB1;}
.cf-kinds button.sel{border-color:var(--green2,#12A85E);box-shadow:0 0 0 1px var(--green2,#12A85E);background:#F0FAF4;color:var(--ink,#14201A);}
.cf-kinds button.sel svg{color:var(--green,#0C7A46);}
.cf-kinds button:disabled{opacity:.6;cursor:default;}
.cf-up{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:100%;padding:20px 14px;border-radius:14px;border:1.5px dashed var(--green,#0C7A46);background:#F3F9F4;color:var(--green,#0C7A46);text-align:center;cursor:pointer;margin-bottom:12px;transition:background .12s;}
.cf-up:hover{background:#EAF5EE;}
.cf-up.has{border-style:solid;border-color:var(--green2,#1FA463);background:#EFF8F1;flex-direction:row;gap:12px;padding:12px 14px;}
.cf-up-t{font-size:14px;font-weight:800;}
.cf-up-t em{font-style:normal;font-weight:600;opacity:.7;}
.cf-up-s{font-size:11.5px;font-weight:600;color:var(--ink2,#4A554E);}
.cf-thumb{flex:0 0 auto;width:52px;height:52px;border-radius:12px;background:#fff center/cover no-repeat;box-shadow:inset 0 0 0 1px rgba(12,18,14,.12);}
.cf-editing{cursor:default;}
.cf-editing:hover{background:#EFF8F1;}
.cf-editing{flex-wrap:wrap;}
.cf-editing .cf-up-t{flex:1 1 0;min-width:0;text-align:start;font-size:13px;line-height:1.4;}
.cf-editing .cf-fresh{flex:1 1 100%;justify-content:center;}
.cf-fresh{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:0 12px;border:1.5px solid var(--line,#E1DECD);border-radius:12px;background:#fff;color:var(--green,#0C7A46);font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;}
.cf-fresh:hover:not(:disabled){border-color:var(--green2,#12A85E);background:#F6FBF8;}
.cf-fresh:disabled{opacity:.6;cursor:default;}
.cf-lbl{display:flex;align-items:baseline;gap:8px;font-weight:800;font-size:12.5px;color:var(--ink,#14201A);margin:12px 0 7px;}
.cf-lbl:first-child{margin-top:0;}
.cf-lbl span{font-weight:500;font-size:11.5px;color:var(--ink2,#4A554E);}
.cf-desc{width:100%;resize:vertical;min-height:74px;font-family:inherit;}
.cf-nm{width:100%;min-height:44px;}
.cf-move{width:100%;margin-bottom:12px;}
.cf-lbl-mv{align-items:center;gap:6px;}
.cf-lbl-mv svg{color:var(--green,#0C7A46);}
.cf-count{display:block;text-align:right;margin:4px 2px 8px;font-size:11px;font-weight:600;color:var(--ink2,#8A968E);font-variant-numeric:tabular-nums;}
.cf-count.near{color:#8A5A12;}
.cf-gate{font-size:12.5px;line-height:1.45;color:#8a5a12;background:#FDF4E3;border:1px solid #E8D3A6;border-radius:10px;padding:9px 12px;margin:0 0 10px;}
.cf-gate a{font-weight:800;color:#8a5a12;}
.cf-err{font-size:12.5px;line-height:1.45;color:#8C2F2F;background:#FDF4F4;border:1px solid #D9A2A2;border-radius:10px;padding:9px 12px;margin:0 0 10px;}
.cf-go{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;}
.cf-note{font-size:11.5px;color:var(--ink2,#4A554E);text-align:center;margin:10px 2px 0;line-height:1.45;}
.cf-note b{font-weight:700;color:var(--ink,#14201A);white-space:nowrap;}
.cf-two{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;}
.cf-col{min-width:0;}
/* the frame is the picture's own size — no grey bars either side (the owner, 2026-12-12) */
.cf-prev{display:table;margin:0 auto;border-radius:16px;overflow:hidden;border:1px solid var(--line,#E1DECD);background:#E9EDE4;line-height:0;}
.cf-prev img{display:block;width:auto;height:auto;max-width:100%;max-height:min(33vh,400px);}
.cf-prevacts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0 0;}
.cf-prevacts button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;padding:4px 6px;line-height:1.2;text-align:center;border:1.5px solid var(--line,#E1DECD);background:#fff;border-radius:12px;font:inherit;font-size:12.5px;font-weight:800;color:var(--green,#0C7A46);cursor:pointer;transition:border-color .12s,background .12s;}
.cf-prevacts button:hover:not(:disabled){border-color:var(--green2,#12A85E);background:#F6FBF8;}
.cf-prevacts button:disabled{opacity:.6;cursor:default;}
.cf-looks{margin:10px 0 0;}
.cf-looks-t{display:block;font-size:11.5px;font-weight:800;color:var(--ink2,#4A554E);margin:0 2px 6px;}
.cf-looks-row{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 4px;scrollbar-width:none;}
.cf-looks-row::-webkit-scrollbar{display:none;}
.cf-look{flex:0 0 auto;width:44px;height:58px;border-radius:10px;border:2px solid #fff;background:#E9EDE4 center/cover no-repeat;box-shadow:0 0 0 1px var(--line,#E1DECD);cursor:pointer;padding:0;transition:box-shadow .12s,transform .12s;}
.cf-look:hover:not(:disabled){box-shadow:0 0 0 1px var(--green2,#12A85E);}
.cf-look.sel{box-shadow:0 0 0 2.5px var(--green,#0C7A46);}
.cf-look:disabled{opacity:.6;cursor:default;}
.cf-h + .cf-looks{margin:0 0 12px;}
.cf-left{margin:8px 2px 0;font-size:11.5px;color:var(--ink2,#4A554E);text-align:center;}
.cf-col .cf-err{margin:10px 0 0;}
.cf-seg{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;}
.cf-seg button{min-height:40px;padding:8px 15px;border-radius:11px;border:1px solid var(--line,#E4DFCF);background:var(--card,#FDFCF7);color:var(--ink2,#4A554E);font:inherit;font-weight:700;font-size:12.5px;cursor:pointer;}
.cf-seg button.sel{border-color:var(--green2,#12A85E);box-shadow:0 0 0 1px var(--green2,#12A85E);color:var(--ink,#14201A);background:#F0FAF4;}
.cf .ws-vp{max-height:210px;}
.cf-voice{display:flex;align-items:center;gap:10px;margin:12px 0;padding:6px 6px 6px 6px;border:1px solid var(--line,#E4DFCF);border-radius:14px;background:#fff;}
.cf-voice-play{flex:0 0 auto;width:44px;height:44px;border-radius:12px;border:0;background:#E3F3EA;color:var(--green,#0C7A46);font-size:15px;cursor:pointer;display:grid;place-items:center;padding:0;}
.cf-voice-play.on{background:var(--green,#0C7A46);color:#fff;}
.cf-voice-play:disabled{opacity:.5;cursor:default;}
.cf-voice-t{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;line-height:1.25;}
.cf-voice-t small{font-size:11px;font-weight:700;color:var(--ink2,#4A554E);}
.cf-voice-t b{font-size:14px;font-weight:800;color:var(--ink,#14201A);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cf-voice-ch{flex:0 0 auto;min-height:44px;padding:0 16px;border-radius:12px;border:1.5px solid var(--green2,#12A85E);background:#F0FAF4;color:var(--green,#0C7A46);font:inherit;font-size:13px;font-weight:800;cursor:pointer;}
.cf-voice-ch:hover{background:#E3F3EA;}
.cf-voice-more{margin:0 0 12px;}
.cf-done{display:flex;flex-direction:column;align-items:center;text-align:center;gap:11px;padding:20px 8px 6px;}
.cf-done b{font-family:Poppins,sans-serif;font-weight:800;font-size:18px;letter-spacing:-.01em;color:var(--ink,#14201A);}
.cf-done p{font-size:13px;line-height:1.55;color:var(--ink2,#4A554E);margin:0 4px;max-width:340px;}
.cf-done-acts{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;margin-top:6px;}
.cf-done .cf-go{margin-top:4px;text-decoration:none;}
.cf-again{border:0;background:transparent;color:var(--green,#0C7A46);font:inherit;font-size:13px;font-weight:800;cursor:pointer;padding:6px 10px;}
.cf-again:hover{text-decoration:underline;}
.cf-check{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#E3F3EA;color:var(--green,#0C7A46);}
.cf-bad{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#FDF4F4;color:#8C2F2F;}
.cf-spin{width:32px;height:32px;border-radius:50%;border:3px solid rgba(18,168,94,.22);border-top-color:var(--green2,#12A85E);animation:cfspin .8s linear infinite;}
.cf-spin.sm{width:15px;height:15px;border-width:2px;display:inline-block;vertical-align:-2px;}
.wb-btn .cf-spin.sm{border-color:rgba(255,255,255,.35);border-top-color:#fff;}
@keyframes cfspin{to{transform:rotate(360deg);}}
@media(min-width:780px){
  .cf.wide{padding:28px 28px 26px;}
  .cf-two{grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:26px;align-items:start;}
  .cf-prev img{max-height:min(50vh,520px);}
  .cf-two .cf-col:first-child{position:sticky;top:0;}
}
@media(max-width:520px){
  .cf{padding:20px 16px 18px;border-radius:18px;}
  .cf-kinds button{font-size:12.5px;gap:5px;}
}
/* THE CASTING STUDIO (2026-12-21 — the owner: "did you check the avatar creator for cosmetic improvements?"): the same dark
   green stage the Presenters page shows somebody on while they are made (CastMaking.tsx) */
.cf{padding-top:0;}
.cf .cf-h{position:relative;align-items:center;gap:14px;margin:0 -22px 16px;padding:18px 58px 16px 22px;color:#FBF6E6;background:radial-gradient(70% 140% at 12% 0,#1F6B45,transparent 70%),linear-gradient(100deg,#071A11,#0F3B27 60%,#14533A);box-shadow:inset 0 -1px 0 rgba(231,200,121,.4);}
.cf-cat{flex:0 0 auto;width:58px;height:64px;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35));}
.cf .cf-h small{display:block;font:800 10px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#F3D98C;}
.cf .cf-h b{color:#FBF6E6;font-size:21px;line-height:1.15;letter-spacing:-.02em;margin-top:2px;}
.cf .cf-h>div>span{color:rgba(251,246,230,.82);}
.cf-x{z-index:5;background:rgba(251,246,230,.94);width:36px;height:36px;}
.cf .cf-kinds button{position:relative;flex-direction:column;justify-content:flex-end;gap:0;height:112px;padding:0;overflow:hidden;border:0;border-radius:16px;background:radial-gradient(80% 70% at 50% 40%,#FEFDF9,#DDE9E0);box-shadow:inset 0 0 0 1px #D7DCCB;}
.cf .cf-kinds img{position:absolute;left:50%;top:10px;height:190%;width:auto;max-width:none;transform:translateX(-50%);transition:transform .25s;}
.cf .cf-kinds button:nth-child(2) img{height:96px;top:6px;}
.cf .cf-kinds button:hover:not(:disabled) img{transform:translateX(-50%) scale(1.05);}
.cf .cf-kinds span{position:relative;width:100%;padding:16px 4px 8px;font:800 13px Inter,sans-serif;color:#14201A;background:linear-gradient(0deg,#FDFCF7 42%,rgba(253,252,247,0));}
.cf .cf-kinds button.sel{box-shadow:inset 0 0 0 2.5px #0C7A46,0 10px 18px -10px rgba(12,122,70,.6);background:radial-gradient(80% 70% at 50% 40%,#E9FFF2,#9FD6B5);}
.cf .cf-kinds button.sel span{color:#0A5F38;}
.cf .cf-up:not(.has){flex-direction:row;justify-content:flex-start;gap:12px;padding:11px 14px;text-align:start;border-width:1px;margin-top:0;}
.cf-up-c{display:grid;gap:1px;}
.cf .cf-prev{position:relative;border:0;padding:0;border-radius:18px;box-shadow:0 0 0 1px rgba(231,200,121,.55),0 22px 34px -20px rgba(7,26,17,.65);}
.cf .cf-prev.is-drawing img{filter:brightness(.45) saturate(.6);transition:filter .5s;}
.cf .cf-prevacts button{font-size:13px;}
.cf .cf-reg{flex-direction:column;gap:1px;min-height:56px;line-height:1.2;}
.cf .cf-reg span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cf .cf-reg small{font:600 12px Inter,sans-serif;opacity:.85;}
.cf-stage{position:relative;height:min(460px,64vh);margin:0 -22px -22px;overflow:hidden;background:#071A11;}
.cf .cf-h + .cf-stage{margin-top:-16px;border-radius:0 0 20px 20px;}
.cf>.cf-stage{border-radius:20px;}
.cf-stage .cm-rev img{object-fit:contain;object-position:50% 100%;top:7%;height:88%;}
.cf-stage .cm-rev.raw img{top:0;height:100%;object-fit:cover;object-position:50% 12%;}
.cf-stage-txt{position:absolute;z-index:3;left:0;right:0;bottom:0;padding:70px 26px 20px;text-align:center;color:#FBF6E6;background:linear-gradient(0deg,rgba(7,26,17,.95) 45%,transparent);}
.cf-stage-txt small{font:800 10.5px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#F3D98C;}
.cf .cf-stage-txt b{display:block;font:800 23px/1.15 Poppins,sans-serif;letter-spacing:-.02em;color:#FBF6E6;}
.cf-stage-txt>span:not(.cm-run){display:block;margin-top:4px;font:500 13px/1.45 Inter,sans-serif;color:rgba(251,246,230,.82);}
.cf-stage .hpb-track{background:rgba(255,255,255,.16);}
.cf .cf-done{padding:0 0 4px;}
.cf-done .cf-stage.is-done{width:calc(100% + 44px);height:min(400px,52vh);margin:0 -22px 4px;border-radius:20px 20px 0 0;}
.cf-stage.is-done .cm-edge{display:none;}
@media(min-width:780px){.cf.wide{padding-top:0;}.cf.wide .cf-h{margin:0 -28px 22px;padding-left:28px;}}
@media(max-width:520px){.cf{padding-top:0;}.cf .cf-h{margin:0 -16px 14px;padding:16px 56px 14px 16px;}.cf-stage{margin:0 -16px -18px;}.cf-done .cf-stage.is-done{width:calc(100% + 32px);margin:0 -16px 4px;}.cf .cf-kinds button{height:104px;}}
@media(prefers-reduced-motion:reduce){.cf{animation:none;}.cf-spin{animation:none;}}
`;
