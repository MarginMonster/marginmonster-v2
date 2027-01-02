/* THE BEAT, PICKED LIKE A TRACK — the owner, 2027-01-02, of the row of style pills: "the style looks fucking cheap and terrible" · "hitting
 * Kpop but with English selected plays Korean song" → "Do B": a player. Every style of the kind of song picked is a track with its own
 * BEAT — no singer on it, so it can never be in the wrong language — and a tap picks it and plays it. The first is ours to choose; the
 * foot is for a beat of their own, in their words (children). */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Ico } from "../../lib/icons";
import { beatOf } from "../../lib/mv-beats";
import { MUSIC_PIC as pic } from "./MusicPage";

type T = (source: string, params?: Record<string, string | number>) => string;
const PLAY = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2.8v10.4l8-5.2z" /></svg>;
const PAUSE = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" /></svg>;

export function StyleDeck({ genre, label, styles, value, onPick, t, children }: { genre: string; label: string; styles: ReadonlyArray<{ key: string; label: string }>; value: string; onPick: (key: string) => void; t: T; children?: ReactNode }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [heard, setHeard] = useState<{ k: string; at: number } | null>(null);
  const [calm, setCalm] = useState(true); // (the cover moves only where things may move)
  useEffect(() => { setCalm(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches); return () => { audio.current?.pause(); }; }, []);
  useEffect(() => { audio.current?.pause(); setHeard(null); }, [genre]);
  const tap = (k: string) => {
    audio.current?.pause();
    if (value !== k) onPick(k);
    if (!k || heard?.k === k) { setHeard(null); return; }
    const a = new Audio(`/beats/b-${genre}-${k}.mp3?v=2`);
    audio.current = a;
    a.ontimeupdate = () => { if (audio.current === a) setHeard({ k, at: a.duration ? a.currentTime / a.duration : 0 }); };
    a.onended = () => { if (audio.current === a) setHeard(null); };
    setHeard({ k, at: 0 });
    a.play().catch(() => { if (audio.current === a) setHeard(null); });
  };
  const now = styles.find((s) => s.key === value) || null;
  const b = beatOf(genre, now?.key || "");
  return (
    <div className="mk-deck">
      <div className="mk-cov">
        <img key={b.scene} src={pic(b.scene)} alt="" decoding="async" />
        {calm || !b.moves ? null : <video key={`v-${b.scene}`} src={`/music-page/p-${b.scene}.mp4?v=2`} muted loop playsInline autoPlay preload="metadata" aria-hidden="true" ref={(v) => { if (v) { v.muted = true; v.play().catch(() => {}); } }} onError={(e) => { e.currentTarget.style.display = "none"; }} />}
        <span><em>{t(label)}</em><b>{now ? now.label : t("Surprise me")}</b><small>{now ? t(b.line) : t("We match the beat to your words")}</small></span>
      </div>
      <div className="mk-tracks" role="group" aria-label={t("Style")}>
        <button type="button" data-style="" className={`mk-track is-any${now ? "" : " on"}`} aria-pressed={!now} onClick={() => tap("")}>
          <i className="mk-dot" aria-hidden="true"><svg viewBox="0 0 24 24" className="mk-mix"><path d="M4 7h3.5c5 0 5.5 10 10.5 10H20M4 17h3.5c1.7 0 2.9-1.1 3.9-2.6M14 9.4C15 8 16 7 18 7h2M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5" /></svg></i>
          <span><b>{t("Surprise me")}</b><small>{t("We match the beat to your words")}</small></span>
        </button>
        {styles.map((s) => { const x = beatOf(genre, s.key), on = value === s.key, at = heard?.k === s.key ? heard.at : -1; return (
          <button type="button" key={s.key} data-style={s.key} className={`mk-track${on ? " on" : ""}`} aria-pressed={on} onClick={() => tap(s.key)}>
            <i className="mk-dot" aria-hidden="true">{at >= 0 ? PAUSE : PLAY}</i>
            <span><b>{s.label}</b><small>{t(x.line)}</small></span>
            <i className="mk-wv" aria-hidden="true">{[...x.wave].map((h, i) => <i key={i} className={at >= 0 && i / x.wave.length <= at ? "on" : ""} style={{ height: `${Number(h) * 11}%` }} />)}</i>
            <u>{x.bpm} bpm</u>
          </button>
        ); })}
      </div>
      {children ? <label className="mk-say"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8.5 19z" /></svg>{children}</label> : null}
    </div>
  );
}

/** READ THEM FIRST — the owner, 2027-01-02: "Most people will want to secure the lyrics before putting it to a beat also right?" The words,
 *  theirs to change; written again with what they say; then the beat; and only then is a note sung. */
export function LyricSheet({ title, words, onWords, note, onRewrite, deck, deckFold, deckHint, singLabel, onSing, error, edited, wait, singNote, t }: { title: string; words: string; onWords: (w: string) => void; note: string; onRewrite: (say: string) => void; deck: ReactNode; /** the beat as one quiet row, until it is tapped open (the whole creator stood again between the words and the button) */ deckFold?: ReactNode; deckHint?: string; singLabel?: string; onSing: () => void; error?: string; /** they changed a word by hand: writing them again asks twice */ edited?: boolean; /** a beat is being made or changed: said on the button, which waits */ wait?: string; /** what the button promises, where it is not "in a couple of minutes" */ singNote?: string; t: T }) {
  const [asking, setAsking] = useState(false);
  const [say, setSay] = useState("");
  const [arm, setArm] = useState(false);
  const none = !words.trim();
  return (<>
    <h2>{t("Here are your lyrics")}</h2>
    <p className="sgs-sub">{t("Change any word. Nothing is sung until you say so.")}</p>
    <div className="mk-sheet">
      <b>{title || t("Your song")}</b>
      <textarea id="sgs-words" aria-label={t("Your lyrics")} rows={Math.min(18, Math.max(6, words.split("\n").length + 1))} maxLength={4000} value={words} onChange={(e) => onWords(e.target.value)} />
      <div className="mk-sheet-ft"><small aria-live="polite">{note}</small><button type="button" className="mk-again" aria-expanded={asking} onClick={() => setAsking(!asking)}>{t("Write them again")}</button></div>
      {asking ? <div className="mk-ask">
        <input autoFocus aria-label={t("What should change?")} maxLength={200} value={say} onChange={(e) => setSay(e.target.value.replace(/[\r\n]+/g, " "))} placeholder={t("Make it about my brother. Funnier. Less cheesy…")} />
        <button type="button" onClick={() => { if (edited && !arm) { setArm(true); window.setTimeout(() => setArm(false), 3500); return; } setArm(false); onRewrite(say.trim()); }}>{arm ? t("Tap again to rewrite") : t("Write")}</button>
      </div> : null}
    </div>
    {deckFold ? deckFold : deck ? <><h3 className="mk-h3">{deckHint ? t("Now make your beat") : t("Now pick the beat")} {deckHint ? null : <small>{t("Tap one to hear it")}</small>}</h3>{deck}</> : null}
    {error ? <p className="sgs-err" role="alert">{t(error)}</p> : null}
    {none ? <p className="sgs-err" role="status">{t("Still needed:")} {t("Your lyrics")}</p> : null}
    <button type="button" className="mk-make" disabled={!!wait} aria-disabled={none} onClick={() => { if (none) { document.getElementById("sgs-words")?.focus(); return; } onSing(); }}><Ico n={none ? "lock" : "music"} size={20} /><span><b>{singLabel || t("Make my song")}</b>{none ? null : <small>{wait || singNote || t("Free. Hear it right here in a couple of minutes.")}</small>}</span></button>
  </>);
}
