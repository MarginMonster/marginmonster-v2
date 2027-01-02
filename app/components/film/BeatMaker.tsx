/* THE BEAT CREATOR — the owner, 2027-01-02, of the player of ready-made styles: "what I'm gathering here is 'Pick a Beat to use' with 6
 * generic styles. This needs to feel like a BEAT CREATOR, fully unique" · of a first go with a producer's words on it: "can we make it to
 * where a common civilian understands". So: a feeling, up to three instruments, a speed and a sound of their own — read back as one
 * sentence, and heard in about fifteen seconds (api.mv-beat.tsx).
 *
 * And of the first one he used, the same day:
 *   · "Like a character picker but for the instruments" — three slots, and a pop-up to fill them (a "show more" list grew a stray row);
 *   · "Need a play sample button beside each instrument … 'Listen to someone playing this'" — every instrument has one;
 *   · "I edited it to be 'harder' like the options suggest and it made a totally different beat" · "does editing the beat you create
 *     edit the one your on or does it fall back the the original" — a change is made TO THE BEAT BEING HEARD (beat-maker.server.ts
 *     beatEditToDisk), changes stack, and the last can be undone;
 *   · "hear it with my changes needs to be under the card" · "a direction text box 'Edit this beat'" — so it is;
 *   · "Making your beat needs Helpurr Cat walking animation also".
 * What is tapped is the song's sound from the first tap on (beat-maker.ts beatNote → the page's sound note). For the operator until he says. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Ico } from "../../lib/icons";
import { BEAT_FEELS, BEAT_HAS_MAX, BEAT_OPS, BEAT_OWN_MAX, BEAT_SAY_MAX, BEAT_SPEEDS, BEAT_THINGS, OP_SAID, beatNote, beatStart, beatThings, cleanOps, type BeatOp, type BeatPick } from "../../lib/beat-maker";
import { HELPURR_CSS, HelpurrBar } from "./HelpurrBar";

type T = (source: string, params?: Record<string, string | number>) => string;
/** what the page keeps of it between its screens: the picks, and what has been changed on the beat being heard */
export type BeatTake = { url: string; /** the picks it was made from */ of: string; ops: BeatOp[]; said: string[]; /** as it is filed in the Archive, once saved */ name?: string };
/** (the takes are kept by the page too: the creator stands in the set-up and again beside the lyrics, and both show the same beat) */
export type BeatMade = { genre: string; pick: BeatPick; nudges: string[]; said?: string[]; takes?: BeatTake[] };
type Take = BeatTake;
const ROUTE = "/api/mv-beat";
const OP_LABEL: Record<BeatOp, string> = { harder: "Harder", softer: "Softer", bass: "More bass", faster: "Faster", slower: "Slower" };
const SPEED_SAID: Record<string, string> = { slow: "Slow", medium: "Medium speed", fast: "Fast" };
const PLAY = <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>;
const PAUSE = <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor" /></svg>;
const sample = (k: string) => `/music-page/inst/s-${k}.mp3?v=1`;
const photo = (k: string) => `/music-page/inst/i-${k}.jpg`;
/** the song's sound note: the picks, and every change made to the beat being heard */
const noteOf = (pick: BeatPick, ops: ReadonlyArray<string>, said: ReadonlyArray<string>): string =>
  beatNote({ ...pick, own: [pick.own, ...cleanOps(ops).map((o) => OP_SAID[o]), ...said].filter(Boolean).join(", ").slice(0, BEAT_OWN_MAX) });

export function BeatMaker({ genre, genreLabel, style, value, note, onChange, onBusy, t }: {
  genre: string; /** as the page says it */ genreLabel: string; /** a style of that kind, when one is picked */ style: string;
  value: BeatMade | null; /** the song's sound note as it stands */ note: string; onChange: (made: BeatMade | null, note: string) => void;
  /** a beat is being made or changed: the page holds its own button for those seconds (leaving mid-way dropped the answer) */ onBusy?: (kind: "" | "make" | "edit") => void; t: T;
}) {
  const mine = value && value.genre === genre ? value : null;
  const pick = mine?.pick || beatStart(genre);
  const takes: Take[] = mine?.takes || [];
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<"" | "make" | "edit">("");
  const [pct, setPct] = useState(0);
  const [error, setError] = useState("");
  const [ops, setOps] = useState<BeatOp[]>([]);
  const [say, setSay] = useState("");
  const [picking, setPicking] = useState(false);
  const [hearing, setHearing] = useState("");
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);
  // WHERE IT WAS ASKED FROM is where the wait and any failure are shown (review 2027-01-02: "Change this beat" is at the bottom of the
  // card, and its wait and its error appeared above the card, off the screen)
  const [spot, setSpot] = useState<"top" | "card" | "save">("top");
  const [overArm, setOverArm] = useState(false);
  // ONCE THERE IS A BEAT THE PICKERS FOLD AWAY (review 2027-01-02: all four stayed open above the finished beat, three screens on a phone):
  // one line says what it is, "Change" opens them again, and a beat made from new picks folds them back
  const [openFor, setOpenFor] = useState("");
  const root = useRef<HTMLDivElement | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const demo = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);
  // ONE TAP ON ANOTHER KIND OF SONG DELETED THE BEAT THEY MADE (review 2027-01-02: the strip is a few cards above it): the beat of the
  // kind they left is put aside, and comes back — silent — when they tap that kind again. (In memory: a reload does not bring it back.)
  const shelf = useRef<Record<string, { made: BeatMade; note: string }>>({});
  const take = takes[takes.length - 1] || null;
  // (an answer comes back seconds later: what it is kept beside is what is picked THEN)
  const now = useRef({ pick, takes });
  now.current = { pick, takes };
  const key = JSON.stringify([genre, style, pick]);
  const stale = !!take && take.of !== key;
  const folded = !!take && !stale && openFor !== take.url;
  const stopDemo = () => { demo.current?.pause(); setHearing(""); };
  // (another kind of song starts from that kind's own beat, and what was made for the last kind is put aside)
  useEffect(() => { turn.current++; audio.current?.pause(); stopDemo(); setBusy(""); setName(""); setError(""); setOps([]); setSay(""); setPicking(false); const back = shelf.current[genre]; delete shelf.current[genre]; if (value && value.genre !== genre) { shelf.current[value.genre] = { made: value, note }; onChange(back ? back.made : null, back ? back.note : ""); } else if (!value && back) onChange(back.made, back.note); }, [genre]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { turn.current++; audio.current?.pause(); demo.current?.pause(); }, []);
  useEffect(() => { onBusy?.(busy); return () => onBusy?.(""); }, [busy]); // eslint-disable-line react-hooks/exhaustive-deps
  // (a beat just made or changed plays itself and is brought into view; one that was already here when the page opened waits to be played.
  //  "Already here" is not "here at the first draw": a kept beat is handed in a moment after the page opens, and it played itself on load)
  const fresh = useRef("");
  useEffect(() => { if (take && fresh.current === take.url) { void audio.current?.play().catch(() => {}); root.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } }, [take?.url]); // eslint-disable-line react-hooks/exhaustive-deps
  // (on a phone the page behind the instrument pop-up stays still while they are picked)
  useEffect(() => { if (!picking || typeof window === "undefined" || !window.matchMedia("(max-width:560px)").matches) return; const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = o; }; }, [picking]);
  // Helpurr walks while it is made: to most of the way in the time it usually takes, then slowly on
  useEffect(() => {
    if (!busy) return;
    const t0 = Date.now(), usual = busy === "make" ? 18 : say.trim() ? 24 : 5;
    setPct(3);
    const id = window.setInterval(() => { const s = (Date.now() - t0) / 1000; setPct(s < usual ? 3 + (s / usual) * 82 : Math.min(97, 85 + (s - usual) * 0.5)); }, 400);
    return () => window.clearInterval(id);
  }, [busy]); // eslint-disable-line react-hooks/exhaustive-deps
  const keep = (p: BeatPick, list: Take[] = takes) => { const tk = list[list.length - 1]; onChange({ genre, pick: p, nudges: tk?.ops || [], said: tk?.said || [], takes: list }, noteOf(p, tk?.ops || [], tk?.said || [])); };
  const put = (p: Partial<BeatPick>) => keep({ ...pick, ...p });
  const toggle = (k: string) => put({ has: pick.has.includes(k) ? pick.has.filter((x) => x !== k) : pick.has.length >= BEAT_HAS_MAX ? pick.has : [...pick.has, k] });
  const hear = (k: string) => {
    if (hearing === k) return stopDemo();
    audio.current?.pause();
    const a = demo.current || (demo.current = new Audio());
    a.onended = () => setHearing(""); a.onerror = () => setHearing("");
    a.src = sample(k); setHearing(k);
    void a.play().catch(() => setHearing(""));
  };
  /** one ask of the route, followed to its end */
  const ask = async (body: FormData, live: () => boolean, failed: string): Promise<string | null> => {
    const fail = (m?: string) => { if (live()) { setBusy(""); setError(m || failed); } return null; };
    try {
      const first = (await (await fetch(ROUTE, { method: "POST", body, credentials: "include" })).json().catch(() => ({}))) as { job?: string; error?: string };
      if (!live()) return null;
      if (!first.job) return fail(first.error);
      for (let missed = 0; ;) {
        await new Promise((r) => setTimeout(r, 1500));
        if (!live()) return null;
        let a: { state?: string; payload?: { beat?: { url?: string }; error?: string } };
        try { a = await (await fetch(`${ROUTE}?id=${first.job}`, { credentials: "include" })).json(); missed = 0; }
        catch { if (++missed > 40) return fail(); continue; }
        if (!live()) return null;
        if (a.state === "waiting" || a.state === "writing") continue;
        const url = a.payload?.beat?.url;
        return a.state === "done" && url ? url : fail(a.payload?.error);
      }
    } catch { return fail(); }
  };
  const form = (): FormData => { const f = new FormData(); f.append("genre", genre); f.append("style", style); f.append("pick", JSON.stringify(pick)); return f; };
  const begin = (kind: "make" | "edit") => { const my = ++turn.current; audio.current?.pause(); stopDemo(); setBusy(kind); setError(""); return () => turn.current === my; };
  /** A NEW beat, from the picks. */
  const make = async (from: "top" | "card") => {
    if (busy) return;
    setSpot(from);
    const live = begin("make"), of = key;
    const url = await ask(form(), live, "We couldn't make that beat. Try again in a moment.");
    if (!url || !live()) return;
    // (a beat made from CHANGED PICKS is one more take, so Undo brings the tuned one back; "Start over" starts over)
    setAt(0); setOps([]); setSay(""); setName(""); setBusy(""); fresh.current = url; keep(now.current.pick, from === "top" && now.current.takes.length ? [...now.current.takes, { url, of, ops: [], said: [] }] : [{ url, of, ops: [], said: [] }]);
  };
  /** THE SAME beat, changed: what is asked is done to the one being heard. */
  const change = async () => {
    const words = say.replace(/\s+/g, " ").trim();
    if (busy || !take || (!ops.length && !words)) return;
    setSpot("card");
    const live = begin("edit"), f = form();
    f.append("intent", "edit"); f.append("from", take.url); f.append("ops", ops.join(",")); f.append("say", words);
    const url = await ask(f, live, "We couldn't change that beat. Try again in a moment.");
    if (!url || !live()) return;
    const tk: Take = { url, of: take.of, ops: cleanOps([...take.ops, ...ops]), said: words ? [...take.said, words] : take.said };
    setAt(0); setOps([]); setSay(""); setBusy(""); fresh.current = tk.url; keep(now.current.pick, [...now.current.takes, tk]);
  };
  const undo = () => { if (busy || takes.length < 2) return; setAt(0); fresh.current = takes[takes.length - 2].url; keep(pick, takes.slice(0, -1)); };
  /** NAMED AND SAVED: the beat being heard gets its spot in the Archive. */
  const save = async () => {
    const as = name.replace(/\s+/g, " ").trim();
    if (!take || !as || saving) return;
    setSpot("save");
    setSaving(true); setError("");
    try {
      const f = new FormData();
      f.append("intent", "save"); f.append("from", take.url); f.append("name", as); f.append("genre", genre); f.append("note", noteOf(pick, take.ops, take.said));
      const a = (await (await fetch(ROUTE, { method: "POST", body: f, credentials: "include" })).json().catch(() => ({}))) as { saved?: boolean; error?: string };
      if (a.saved) keep(now.current.pick, now.current.takes.map((x) => (x.url === take.url ? { ...x, name: as } : x)));
      else setError(a.error || "We couldn't save that beat. Try again in a moment.");
    } catch { setError("We couldn't save that beat. Try again in a moment."); }
    setSaving(false);
  };
  const tap = (o: BeatOp) => setOps((l) => (l.includes(o) ? l.filter((x) => x !== o) : cleanOps([...l.filter((x) => !(o === "harder" && x === "softer") && !(o === "softer" && x === "harder") && !(o === "faster" && x === "slower") && !(o === "slower" && x === "faster")), o])));
  // THE SENTENCE: what is picked, said back plainly, the picked words in green
  const nameOf = (k: string) => t(BEAT_THINGS.find((x) => x.key === k)?.label || "");
  const names = pick.has.map((k) => nameOf(k).toLowerCase());
  const said = t(names.length >= 3 ? "A {feel} {kind} beat with {a}, {b} and {c}. {speed}." : names.length === 2 ? "A {feel} {kind} beat with {a} and {b}. {speed}." : names.length === 1 ? "A {feel} {kind} beat with {a}. {speed}." : "A {feel} {kind} beat. {speed}.", { feel: "⟦0⟧", kind: "⟦1⟧", a: "⟦2⟧", b: "⟦3⟧", c: "⟦4⟧", speed: "⟦5⟧" });
  const words = [t(BEAT_FEELS.find((f) => f.key === pick.feel)?.label || "").toLowerCase(), genreLabel.split(" / ")[0], names[0] || "", names[1] || "", names[2] || "", t(SPEED_SAID[pick.speed] || "Medium speed")];
  const line: ReactNode[] = said.split(/⟦(\d)⟧/).map((s, i) => (i % 2 ? <b key={i}>{words[Number(s)]}</b> : s));
  const listen = (k: string, cls: string) => <button type="button" className={cls} aria-pressed={hearing === k} aria-label={hearing === k ? t("Stop") : t("Listen to someone playing the {name}", { name: nameOf(k) })} onClick={(e) => { e.stopPropagation(); hear(k); }}>{hearing === k ? <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 6h10v12H7z" fill="currentColor" /></svg> : <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>}<span>{hearing === k ? t("Stop") : t("Listen")}</span></button>;
  const full = pick.has.length >= BEAT_HAS_MAX;
  const waitCard = busy ? <div className="bm-wait" role="status"><HelpurrBar pct={pct} small /><b>{busy === "make" ? t("Making your beat…") : t("Changing your beat…")}</b>{busy === "make" || say.trim() ? <small>{t("About twenty seconds.")}</small> : null}</div> : null;
  const errLine = error ? <p className="bm-err" role="alert">{t(error)}</p> : null;
  return (
    <div className="bm" ref={root}>
      <style dangerouslySetInnerHTML={{ __html: BEAT_MAKER_CSS }} />
      <div className={`bm-top${folded ? " is-folded" : ""}`}><p className="bm-line" aria-live="polite">{line}</p>{take && !stale && !busy ? <button type="button" className="bm-chg bm-refold" aria-expanded={!folded} onClick={() => setOpenFor(folded ? take.url : "")}>{folded ? t("Change") : t("Done")}</button> : null}</div>
      {!mine && note ? <p className="bm-was">{t("Your beat so far: {beat}", { beat: note })}</p> : null}
      <div className="bm-picks" hidden={folded}>
      <span className="bm-h">{t("How should it feel?")}</span>
      <div className="bm-feels" role="group" aria-label={t("How should it feel?")}>
        {BEAT_FEELS.map((f) => <button type="button" key={f.key} data-feel={f.key} aria-pressed={pick.feel === f.key} onClick={() => put({ feel: f.key })}>{t(f.label)}</button>)}
      </div>
      <span className="bm-h">{t("Instruments")} <button type="button" className="bm-chg" onClick={() => setPicking(true)}>{t("Change")}</button></span>
      <div className="bm-slots" role="group" aria-label={t("Instruments")}>
        {Array.from({ length: BEAT_HAS_MAX }, (_, i) => pick.has[i]).map((k, i) => k ? (
          <div className="bm-slot" key={k} data-slot={k}>
            <button type="button" className="bm-slot-pic" onClick={() => setPicking(true)} aria-label={t("Change")}><img src={photo(k)} alt="" loading="lazy" decoding="async" /></button>
            <b>{nameOf(k)}</b>
            {listen(k, "bm-hear")}
            <button type="button" className="bm-x" aria-label={t("Remove {name}", { name: nameOf(k) })} onClick={() => toggle(k)}><Ico n="x" size={13} /></button>
          </div>
        ) : (
          <button type="button" className="bm-slot is-empty" key={`empty-${i}`} onClick={() => setPicking(true)}><i aria-hidden="true">+</i><b>{t("Add")}</b></button>
        ))}
      </div>
      <span className="bm-h">{t("How fast?")}</span>
      <div className="bm-speeds" role="group" aria-label={t("How fast?")}>
        {BEAT_SPEEDS.map((s) => <button type="button" key={s.key} data-speed={s.key} aria-pressed={pick.speed === s.key} onClick={() => put({ speed: s.key })}>{t(s.label)}</button>)}
      </div>
      <label className="bm-h" htmlFor="bm-own">{t("Add a sound")} <small>{t("Optional")}</small></label>
      <input id="bm-own" className="bm-own" value={pick.own} maxLength={BEAT_OWN_MAX} placeholder={t("Rain, a choir, demonic voices")} onChange={(e) => put({ own: e.target.value.replace(/[\r\n]+/g, " ") })} />
      </div>
      {(!take || stale) && !busy ? <>
        <button type="button" className="bm-go" onClick={() => void make("top")}><Ico n="headphones" size={20} />{t("Hear my beat")}</button>
        {take ? null : <p className="bm-hint">{t("Free to hear. Skip it and we match the beat to your words.")}</p>}
      </> : null}
      {!take || spot === "top" ? <>{waitCard}{errLine}</> : null}
      {/* INK IS FOR PLAYBACK ONLY: the beat is one dark player; naming it, saving it and changing it stand under it on the page's own card */}
      {take ? (<>
        <div className={`bm-out${stale ? " is-stale" : ""}`}>
          <audio ref={audio} src={take.url} loop preload="auto" onPlay={() => { stopDemo(); setOn(true); }} onPause={() => setOn(false)} onTimeUpdate={(e) => setAt(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)} />
          <div className="bm-row">
            <button type="button" className="bm-pl" aria-label={on ? t("Pause") : t("Play the beat")} onClick={() => { const a = audio.current; if (!a) return; if (a.paused) void a.play().catch(() => {}); else a.pause(); }}>{on ? PAUSE : PLAY}</button>
            <div><b>{t("Your beat")}{takes.length > 1 ? <em>{takes.length === 2 ? t("1 change") : t("{n} changes", { n: takes.length - 1 })}</em> : null}</b><small>{stale ? t("Your picks changed since this beat was made.") : t("Your song is sung over this exact beat.")}</small><span className="bm-bar"><i style={{ width: `${Math.round(at * 100)}%` }} /></span></div>
            {takes.length > 1 ? <button type="button" className="bm-undo" onClick={undo} disabled={!!busy}><Ico n="refresh" size={14} />{t("Undo")}</button> : null}
          </div>
        </div>
        <div className="bm-edit">
          <div className="bm-save">
            <input id="bm-name" aria-label={t("Name your beat")} value={name} maxLength={60} placeholder={take.name || t("Name your beat")} onChange={(e) => setName(e.target.value.replace(/[\r\n]+/g, " "))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} />
            <button type="button" disabled={saving} aria-disabled={!name.trim() || name.trim() === take.name} onClick={() => { if (!name.trim() || name.trim() === take.name) { document.getElementById("bm-name")?.focus(); return; } void save(); }}>{take.name && (!name.trim() || name.trim() === take.name) ? <><Ico n="check" size={15} />{t("Saved")}</> : saving ? t("Saving…") : t("Save to Archive")}</button>
          </div>
          {spot === "save" ? errLine : null}
          {take.name && (!name.trim() || name.trim() === take.name) ? <small className="bm-saved">{t("“{name}” is in your Archive, under Music.", { name: take.name })}</small> : null}
          <details className="bm-ed"><summary className="bm-nh">{t("Edit this beat")}</summary>
          <textarea id="bm-say" className="bm-say" rows={2} aria-label={t("Edit this beat")} value={say} maxLength={BEAT_SAY_MAX} placeholder={t("Say what to change: heavier drums, less piano, add claps")} onChange={(e) => setSay(e.target.value.replace(/[\r\n]+/g, " "))} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void change(); } }} />
          <div className="bm-fix" role="group" aria-label={t("Edit this beat")}>
            {BEAT_OPS.map((o) => <button type="button" key={o} data-op={o} aria-pressed={ops.includes(o)} onClick={() => tap(o)}>{t(OP_LABEL[o])}</button>)}
          </div>
          {busy && spot === "card" ? waitCard : <button type="button" className="bm-do" disabled={!!busy} aria-disabled={!ops.length && !say.trim()} onClick={() => { if (!ops.length && !say.trim()) { document.getElementById("bm-say")?.focus(); return; } void change(); }}><Ico n="wand" size={18} />{t("Change this beat")}</button>}
          {spot === "card" ? errLine : null}
          <small className="bm-same">{t("Changes are made to the beat you are hearing, one on top of the last.")}</small>
          </details>
          {/* (asks twice: it replaces the beat being heard, and nothing brings that one back unless it was saved) */}
          {stale ? null : <button type="button" className={`bm-new${overArm ? " is-arm" : ""}`} onClick={() => { if (!overArm) { setOverArm(true); window.setTimeout(() => setOverArm(false), 3500); return; } setOverArm(false); void make("card"); }} disabled={!!busy}>{overArm ? t("Tap again to start over") : t("Start over with a new beat")}</button>}
        </div>
      </>) : null}
      {picking && typeof document !== "undefined" ? createPortal(
        <div className="bm bm-pop" role="presentation" onClick={() => { stopDemo(); setPicking(false); }}>
          <div className="bm-sheet" role="dialog" aria-modal="true" aria-label={t("Pick up to 3 instruments")} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === "Escape") { stopDemo(); setPicking(false); } }}>
            <div className="bm-sheet-hd"><b>{t("Pick up to 3 instruments")}</b><span aria-live="polite">{t("{n} of 3 picked", { n: pick.has.length })}</span></div>
            <div className="bm-things">
              {beatThings(genre).map((x) => { const picked = pick.has.includes(x.key); return (
                <div className={`bm-tile${picked ? " is-on" : ""}${full && !picked ? " is-off" : ""}`} key={x.key}>
                  <button type="button" className="bm-tile-pick" data-thing={x.key} aria-pressed={picked} disabled={full && !picked} onClick={() => toggle(x.key)}><img src={photo(x.key)} alt="" loading="lazy" decoding="async" /><span>{t(x.label)}</span><i aria-hidden="true"><Ico n="check" size={14} /></i></button>
                  {listen(x.key, "bm-hear")}
                </div>
              ); })}
            </div>
            <div className="bm-sheet-ft"><small>{full ? t("Take one off to add another.") : t("Tap Listen to hear one played.")}</small><button type="button" className="bm-done" autoFocus onClick={() => { stopDemo(); setPicking(false); }}>{t("Done")}</button></div>
          </div>
        </div>, document.body) : null}
    </div>
  );
}

// (every rule from :root: inside a room, the room's own button and p rules are stronger than one class)
export const BEAT_MAKER_CSS = `${HELPURR_CSS}
:root .bm{color:#14201A;font:500 15px/1.45 Inter,system-ui,sans-serif;text-align:start;}
:root .bm button{font-family:inherit;color:inherit;border:0;margin:0;cursor:pointer;}
:root .bm button:focus-visible,:root .bm input:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
:root .bm .bm-line{margin:0;padding:14px 16px;border-radius:16px;background:#E4F3EA;color:#14201A;font:700 20px/1.42 Poppins,system-ui,sans-serif;letter-spacing:-.012em;text-wrap:balance;}
:root .bm .bm-line b{font-weight:800;color:#0A6A3C;}
:root .bm .bm-was{margin:8px 2px 0;font-size:13.5px;color:#4A554E;}
:root .bm .bm-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:20px 0 9px;font:700 15.5px/1.3 Poppins,system-ui,sans-serif;color:#14201A;}
:root .bm .bm-h small{flex:none;white-space:nowrap;font:600 13px Inter,system-ui,sans-serif;color:#4A554E;}
:root .bm .bm-chg{min-height:32px;padding:0 12px;border-radius:99px;background:#EAF6EF;color:#0A6A3C;font:700 13px Poppins,system-ui,sans-serif;}
:root .bm .bm-feels,:root .bm .bm-speeds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}
:root .bm .bm-feels button,:root .bm .bm-speeds button{min-height:48px;padding:6px 8px;border-radius:13px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;font:700 14.5px/1.2 Poppins,system-ui,sans-serif;text-align:center;transition:background .15s,box-shadow .15s;}
:root .bm .bm-feels button[aria-pressed=true],:root .bm .bm-speeds button[aria-pressed=true]{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;color:#0A5F37;}
:root .bm .bm-slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}
:root .bm .bm-slot{position:relative;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:#F2EFE3;box-shadow:0 0 0 1px rgba(20,32,26,.1);}
:root .bm .bm-slot-pic{display:block;padding:0;background:#1F4A38;}
:root .bm .bm-slot img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;}
:root .bm .bm-slot>b{padding:8px 10px 2px;font:700 14px/1.2 Poppins,system-ui,sans-serif;}
:root .bm .bm-slot .bm-hear{margin:6px 8px 9px;}
:root .bm .bm-slot.is-empty{min-height:128px;align-items:center;justify-content:center;gap:4px;background:none;box-shadow:none;border:2px dashed #C9C0A6;color:#4A554E;}
:root .bm .bm-slot.is-empty i{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#EAF6EF;color:#0A6A3C;font:700 22px/1 Poppins,system-ui,sans-serif;font-style:normal;}
:root .bm .bm-slot.is-empty b{font:700 13.5px Poppins,system-ui,sans-serif;}
:root .bm .bm-x{position:absolute;top:7px;inset-inline-end:7px;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(20,32,26,.78);color:#fff;}
:root .bm .bm-hear{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:0 12px;border-radius:99px;background:#14201A;color:#FFFDF7;font:700 12.5px Poppins,system-ui,sans-serif;}
:root .bm .bm-hear[aria-pressed=true]{background:#F5C518;color:#14201A;}
:root .bm .bm-own,:root .bm .bm-say{display:block;width:100%;box-sizing:border-box;min-height:50px;padding:0 14px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font:500 15.5px Inter,system-ui,sans-serif;}
:root .bm textarea.bm-say{min-height:0;padding:12px 14px;line-height:1.4;resize:none;font-family:Inter,system-ui,sans-serif;}
:root .bm .bm-own::placeholder,:root .bm .bm-say::placeholder{color:#5B675F;opacity:1;}:root .bm .bm-own:placeholder-shown{text-overflow:ellipsis;}
@media(max-width:600px){:root .bm .bm-save{flex-wrap:wrap;}:root .bm .bm-save input,:root .bm .bm-save button{flex:1 1 100%;justify-content:center;}}
:root .bm .bm-go{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:56px;margin-top:14px;padding:8px 14px;border-radius:16px;background:#14201A;color:#FFFDF7;font:700 16px/1.25 Poppins,system-ui,sans-serif;text-align:center;box-shadow:0 12px 24px -16px rgba(20,32,26,.9);}
:root .bm .bm-wait{margin-top:14px;padding:10px 16px 14px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;text-align:center;}
:root .bm .bm-wait b{display:block;margin-top:6px;font:700 15px Poppins,system-ui,sans-serif;color:#14201A;}
:root .bm .bm-err{margin:10px 2px 0;font-weight:600;font-size:14px;color:#A33A1E;}
:root .bm .bm-wait small{display:block;margin-top:2px;font:500 13px/1.3 Inter,system-ui,sans-serif;color:#4A554E;}
:root .bm .bm-out .bm-wait{margin-top:12px;}
:root .bm .bm-out .bm-err{margin:10px 0 0;color:#FFB9A8;text-align:center;}
:root .bm .bm-out.is-stale .bm-row small{color:#F5C518;}
:root .bm .bm-hint{margin:10px 2px 0;font-size:13.5px;color:#4A554E;text-align:center;}
:root .bm .bm-out{margin-top:14px;padding:14px;border-radius:18px;background:#14201A;color:#F4F1E4;}
:root .bm .bm-row{display:flex;align-items:center;gap:14px;}
:root .bm .bm-row>div{flex:1;min-width:0;}
:root .bm .bm-row b{display:flex;align-items:baseline;gap:8px;font:800 17px/1.2 Poppins,system-ui,sans-serif;color:#FFFDF7;}
:root .bm .bm-row b em{font:600 12.5px Inter,system-ui,sans-serif;font-style:normal;color:#5BE49B;}
:root .bm .bm-row small{display:block;margin-top:2px;font-size:13px;line-height:1.35;color:#C6D3CA;}
:root .bm .bm-pl{flex:none;display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:#F5C518;color:#14201A;}
:root .bm .bm-undo{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 13px;border-radius:99px;background:rgba(244,241,228,.13);color:#F4F1E4;font:700 13px Poppins,system-ui,sans-serif;}
:root .bm .bm-bar{display:block;height:6px;margin-top:9px;border-radius:6px;background:rgba(244,241,228,.2);overflow:hidden;}
:root .bm .bm-bar i{display:block;height:100%;background:#5BE49B;}
:root .bm .bm-out.is-stale .bm-bar i{background:#94A099;}
:root .bm .bm-save{display:flex;gap:8px;margin-top:14px;}
:root .bm .bm-save input{flex:1;min-width:0;min-height:46px;padding:0 13px;border:0;border-radius:13px;background:rgba(244,241,228,.1);box-shadow:inset 0 0 0 1.5px rgba(244,241,228,.28);color:#FFFDF7;font:600 15px Inter,system-ui,sans-serif;}
:root .bm .bm-save input::placeholder{color:#B9C6BD;opacity:1;}
:root .bm .bm-save button{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:46px;padding:0 16px;border-radius:13px;background:#5BE49B;color:#0B1310;font:800 14px Poppins,system-ui,sans-serif;}
:root .bm .bm-save button:disabled,:root .bm .bm-save button[aria-disabled="true"]{background:rgba(244,241,228,.16);color:#A9B5AD;cursor:default;}
:root .bm .bm-saved{display:block;margin-top:7px;font-size:12.5px;color:#5BE49B;}
:root .bm .bm-nh{display:block;margin:16px 0 8px;font:700 15px Poppins,system-ui,sans-serif;color:#FFFDF7;}
:root .bm .bm-out .bm-say{background:rgba(244,241,228,.1);box-shadow:inset 0 0 0 1.5px rgba(244,241,228,.28);color:#FFFDF7;}
:root .bm .bm-out .bm-say::placeholder{color:#B9C6BD;}
:root .bm .bm-fix{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}
:root .bm .bm-fix button{min-height:44px;padding:0 15px;border-radius:99px;background:rgba(244,241,228,.13);color:#F4F1E4;font:700 14px Poppins,system-ui,sans-serif;}
:root .bm .bm-fix button[aria-pressed=true]{background:#5BE49B;color:#0B1310;}
:root .bm .bm-do{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:54px;margin-top:12px;border-radius:15px;background:#F5C518;color:#14201A;font:800 16px Poppins,system-ui,sans-serif;}
:root .bm .bm-do:disabled,:root .bm .bm-do[aria-disabled="true"]{background:rgba(244,241,228,.16);color:#A9B5AD;cursor:default;}
:root .bm .bm-same{display:block;margin-top:8px;font-size:12.5px;color:#B9C6BD;text-align:center;}
:root .bm .bm-new{display:block;width:100%;min-height:44px;margin-top:6px;background:none;color:#C6D3CA;font:700 13.5px Poppins,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;text-align:center;}
:root .bm .bm-new.is-arm{color:#FFB9A8;}
:root .bm.bm-pop{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:14px;background:rgba(10,16,13,.66);animation:bmFade .18s ease-out;}
:root .bm .bm-sheet{display:flex;flex-direction:column;width:min(760px,100%);max-height:min(88vh,820px);border-radius:22px;background:#FFFDF7;overflow:hidden;box-shadow:0 30px 80px -20px rgba(0,0,0,.6);animation:bmRise .24s cubic-bezier(.2,.9,.3,1.1);}
:root .bm .bm-sheet-hd{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:16px 18px 12px;border-bottom:1px solid #E6DFCB;}
:root .bm .bm-sheet-hd b{font:800 19px/1.2 Poppins,system-ui,sans-serif;}
:root .bm .bm-sheet-hd span{flex:none;font:700 13.5px Inter,system-ui,sans-serif;color:#0A6A3C;}
/* (rows keep their full height and the list scrolls: in a sheet with a ceiling, rows left to size themselves were squeezed to strips) */
:root .bm .bm-things{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:max-content;gap:10px;padding:14px 16px;overflow-y:auto;overscroll-behavior:contain;}
:root .bm .bm-tile{position:relative;display:flex;flex-direction:column;border-radius:14px;overflow:hidden;background:#F2EFE3;box-shadow:0 0 0 1px rgba(20,32,26,.1);transition:opacity .15s;}
:root .bm .bm-tile.is-on{box-shadow:0 0 0 3px #0C7A46;}
:root .bm .bm-tile.is-off{opacity:.42;}
:root .bm .bm-tile-pick{position:relative;display:block;padding:0;background:#1F4A38;text-align:start;}
:root .bm .bm-tile-pick:disabled{cursor:default;}
:root .bm .bm-tile img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;}
:root .bm .bm-tile-pick span{display:block;padding:8px 10px 2px;background:#F2EFE3;font:700 13.5px/1.2 Poppins,system-ui,sans-serif;color:#14201A;}
:root .bm .bm-tile-pick i{position:absolute;top:7px;inset-inline-end:7px;display:none;place-items:center;width:28px;height:28px;border-radius:50%;background:#0C7A46;color:#fff;box-shadow:0 0 0 2px #FFFDF7,0 2px 8px rgba(0,0,0,.35);}
:root .bm .bm-tile.is-on .bm-tile-pick i{display:grid;animation:bmPop .3s cubic-bezier(.3,1.5,.5,1);}
:root .bm .bm-tile .bm-hear{margin:7px 8px 9px;}
:root .bm .bm-sheet-ft{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;border-top:1px solid #E6DFCB;}
:root .bm .bm-sheet-ft small{font-size:13.5px;color:#4A554E;}
:root .bm .bm-done{flex:none;min-height:48px;padding:0 30px;border-radius:14px;background:#0C7A46;color:#fff;font:800 15.5px Poppins,system-ui,sans-serif;}
@keyframes bmPop{from{transform:scale(.4);opacity:0;}}
@keyframes bmFade{from{opacity:0;}}
@keyframes bmRise{from{transform:translateY(14px);opacity:0;}}
@media(max-width:560px){:root .bm .bm-things{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px;}:root .bm .bm-line{font-size:18px;}:root .bm .bm-slot>b{font-size:13px;}:root .bm .bm-row{flex-wrap:wrap;}:root .bm .bm-sheet-ft small{font-size:12.5px;}}
@media(prefers-reduced-motion:reduce){:root .bm.bm-pop,:root .bm .bm-sheet,:root .bm .bm-tile.is-on .bm-tile-pick i{animation:none;}}
/* ONE SYSTEM (review 2027-01-02): ink is for playback, green is go and picked, a white control has one line round it;
   14 for what is tapped or typed in, 16 for pictures, 20 for cards; nothing to tap under 44 px; nothing typed in under 16 px */
:root .bm{scroll-margin-top:84px;}
:root .bm .bm-top{display:flex;align-items:center;gap:8px;border-radius:16px;background:#EAF6EF;}
:root .bm .bm-top .bm-line{flex:1 1 auto;min-width:0;background:none;}
:root .bm .bm-top .bm-refold{flex:none;margin-inline-end:12px;background:#fff;}
:root .bm .bm-top.is-folded .bm-line{padding:12px 14px;font-size:15.5px;line-height:1.4;}
:root .bm .bm-picks[hidden]{display:none;}
:root .bm .bm-h{margin:16px 0 8px;font:700 14.5px/1.3 Poppins,system-ui,sans-serif;}
:root .bm .bm-chg,:root .bm .bm-hear{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:0 14px;border-radius:999px;background:#EAF6EF;color:#0A5F37;font:700 13px/1 Poppins,system-ui,sans-serif;}
:root .bm .bm-chg::after,:root .bm .bm-hear::after{content:"";position:absolute;inset:-4px;}
:root .bm .bm-hear svg{flex:none;}
:root .bm .bm-hear[aria-pressed=true]{background:#F5C518;color:#14201A;}
:root .bm .bm-feels button,:root .bm .bm-speeds button{min-height:52px;border-radius:14px;}
:root .bm .bm-slot,:root .bm .bm-tile{border-radius:16px;background:#fff;box-shadow:0 0 0 1.5px #DDD5BF;}
:root .bm .bm-slot.is-empty{background:none;box-shadow:none;border-color:#BFB69B;}
:root .bm .bm-tile-pick span{background:#fff;}
:root .bm .bm-tile.is-on{box-shadow:0 0 0 2px #0C7A46;}
:root .bm .bm-x{width:32px;height:32px;}
:root .bm .bm-x::after{content:"";position:absolute;inset:-6px;}
:root .bm .bm-own,:root .bm .bm-say,:root .bm .bm-save input{font-size:16px;}
:root .bm .bm-go{border-radius:14px;box-shadow:none;}
:root .bm .bm-hint{text-align:start;}
:root .bm .bm-out{margin-top:16px;padding:12px 14px;border-radius:20px;}
:root .bm .bm-bar i{background:#F5C518;}
:root .bm .bm-row b em{color:rgba(255,253,247,.72);}
:root .bm .bm-undo{position:relative;min-height:36px;padding:0 14px;border-radius:999px;background:rgba(255,253,247,.14);color:#FFFDF7;font:700 13px/1 Poppins,system-ui,sans-serif;}
:root .bm .bm-undo::after{content:"";position:absolute;inset:-4px;}
:root .bm .bm-edit{margin-top:12px;}
:root .bm .bm-save{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:0;}
:root .bm .bm-save input{min-height:50px;padding:0 14px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font-weight:500;}
:root .bm .bm-save input::placeholder{color:#5B675F;}
:root .bm .bm-save button{justify-content:center;min-height:48px;padding:0 18px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font:700 14.5px Poppins,system-ui,sans-serif;}
:root .bm .bm-do{min-height:52px;margin-top:12px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font:700 15px Poppins,system-ui,sans-serif;}
:root .bm .bm-save button svg,:root .bm .bm-do svg{color:#0C7A46;}
:root .bm .bm-save button:disabled,:root .bm .bm-save button[aria-disabled="true"],:root .bm .bm-do:disabled,:root .bm .bm-do[aria-disabled="true"]{background:#fff;box-shadow:inset 0 0 0 1.5px #E6E0CF;color:#6A746D;}
:root .bm .bm-saved{color:#0A5F37;font-size:13px;}
:root .bm .bm-ed{margin-top:12px;}
:root .bm .bm-ed>summary.bm-nh{display:flex;align-items:center;justify-content:space-between;min-height:48px;margin:0;padding:0 14px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font:700 14.5px/1.3 Poppins,system-ui,sans-serif;cursor:pointer;list-style:none;}
:root .bm .bm-ed>summary::-webkit-details-marker{display:none;}
:root .bm .bm-ed>summary::after{content:"";width:8px;height:8px;margin-inline-end:4px;border:solid #0C7A46;border-width:0 2px 2px 0;transform:rotate(45deg);}
:root .bm .bm-ed[open]>summary::after{transform:rotate(-135deg);}
:root .bm .bm-ed[open]>summary.bm-nh{margin-bottom:10px;}
:root .bm .bm-ed>summary:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
:root .bm .bm-fix{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:8px;}
:root .bm .bm-fix button{min-height:48px;padding:0 6px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font:700 14.5px/1.2 Poppins,system-ui,sans-serif;}
:root .bm .bm-fix button[aria-pressed=true]{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;color:#0A5F37;}
:root .bm .bm-same{color:#4A554E;text-align:start;font-size:13.5px;}
:root .bm .bm-new{color:#0C7A46;}
:root .bm .bm-new.is-arm{color:#A33A1E;}
:root .bm .bm-sheet{max-height:min(88dvh,820px);}
@media(max-width:560px){
:root .bm .bm-row{gap:10px 12px;}:root .bm .bm-pl{width:48px;height:48px;}:root .bm .bm-row>div{flex:1 1 calc(100% - 60px);}:root .bm .bm-undo{margin-inline-start:60px;}
:root .bm .bm-save{grid-template-columns:1fr;}
:root .bm .bm-fix{grid-template-columns:repeat(3,minmax(0,1fr));}
:root .bm .bm-slots{gap:8px;}:root .bm .bm-slot .bm-hear,:root .bm .bm-tile .bm-hear{margin-inline:5px;padding:0 6px;gap:4px;font-size:12px;}
:root .bm textarea.bm-say{min-height:90px;}
}
@media(max-width:359px){:root .bm .bm-slot .bm-hear span{display:none;}}
`;
