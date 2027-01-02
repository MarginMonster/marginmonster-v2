/* HEAR THE SONG, THEN FILM IT — the owner, 2027-01-01: "if they like they make video". The Music Video's own step between the
 * words and the pictures: the words are written, the song is sung, and it stands here to be played. Change the beat or the
 * words and it is made again; say yes and the video is made of that very song (routes/api.mv-song.tsx keeps it). */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Ico } from "../../lib/icons";
import { useT } from "../../lib/ui-lang";
import { beatShown, lineRuns, lyricLinesOf } from "../../lib/mv-own-song";
import { LyricSheet } from "./StyleDeck";
import { WritersRoom } from "./WritersRoom";

export type SongMade = { id: string; url: string; seconds: number; voiced?: boolean; kept?: number[] };
type Treat = { title?: string; musicMood: string; scenes: Array<{ visual: string; caption?: string }> };
type Answer<T> = { state?: string; payload?: { song?: SongMade; treatment?: T; error?: string }; ahead?: number };

const ROUTE = "/api/mv-song";
const ASK_MS = 3000;

/** One song being made: asked for, followed by its ticket, and handed back with the words it was sung from. */
export function useSongJob<T extends Treat>(onMade: (song: SongMade, treatment: T) => void, onTicket?: (job: string) => void) {
  const [song, setSong] = useState<SongMade | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [since, setSince] = useState(0);
  // (every ask has a number: an answer to one that was dropped — another idea, another star — changes nothing)
  const turn = useRef(0);
  const made = useRef(onMade); made.current = onMade;
  const told = useRef(onTicket); told.current = onTicket;
  const stop = () => { turn.current++; setBusy(false); };
  useEffect(() => () => { turn.current++; }, []);
  /** `ask` is what to sing — or the ticket of a song already being sung (the page was left, and is back) */
  const run = async (ask: Record<string, string> | string, since0 = Date.now()) => {
    const my = ++turn.current;
    const mine = () => turn.current === my;
    setBusy(true); setError(""); setSince(since0);
    const fail = (m?: string) => { if (mine()) { setBusy(false); setError(m || "We couldn't sing it this time. Try again in a moment."); } };
    try {
      let first: { job?: string; error?: string } = { job: typeof ask === "string" ? ask : undefined };
      if (typeof ask !== "string") {
        const body = new FormData();
        for (const [k, v] of Object.entries(ask)) body.append(k, v);
        first = (await (await fetch(ROUTE, { method: "POST", body, credentials: "include" })).json().catch(() => ({}))) as { job?: string; error?: string };
      }
      if (!mine()) return;
      if (!first.job) return fail(first.error);
      told.current?.(first.job);
      let missed = 0;
      for (let n = 0; ; n++) {
        await new Promise((r) => setTimeout(r, n || typeof ask !== "string" ? ASK_MS : 300));
        if (!mine()) return;
        let a: Answer<T>;
        // (a phone that slept or lost its signal asks again: the song is being made on the server either way)
        try { a = (await (await fetch(`${ROUTE}?id=${first.job}`, { credentials: "include" })).json()) as Answer<T>; missed = 0; }
        catch { if (++missed > 60) return fail(); continue; }
        if (!mine()) return;
        if (a.state === "waiting" || a.state === "writing") continue;
        const p = a.payload;
        if (a.state !== "done" || !p?.song || !p.treatment) return fail(p?.error);
        setSong(p.song); setBusy(false); made.current(p.song, p.treatment);
        return;
      }
    } catch { fail(); }
  };
  return { song, busy, error, since, make: (fields: Record<string, string>) => run(fields), follow: (job: string, since0?: number) => run(job, since0), stop, adopt: (s: SongMade) => { stop(); setError(""); setSong(s); }, clear: () => { stop(); setSong(null); setError(""); } };
}

const clock = (s: number): string => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
const BARS = 56;

/** The player: the song's real shape, tapped or dragged to any point of it. */
export function SongPlayer({ url, title, sub, seconds, slim }: { url: string; title: string; sub: string; seconds: number; slim?: boolean }) {
  const t = useT();
  const a = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);
  const [len, setLen] = useState(seconds);
  const [bars, setBars] = useState<number[] | null>(null);
  useEffect(() => {
    let live = true;
    setBars(null); setAt(0); setOn(false); setLen(seconds);
    void (async () => {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const buf = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
        void ctx.close();
        const d = buf.getChannelData(0), step = Math.floor(d.length / BARS), out: number[] = [];
        for (let i = 0; i < BARS; i++) { let sum = 0, n = 0; for (let k = i * step; k < (i + 1) * step; k += 40) { sum += d[k] * d[k]; n++; } out.push(Math.sqrt(sum / Math.max(1, n))); }
        const top = Math.max(...out, 1e-4);
        if (live) setBars(out.map((v) => Math.max(0.12, v / top)));
      } catch { /* no shape: a plain line, and it still plays */ }
    })();
    return () => { live = false; };
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps
  const play = () => { const el = a.current; if (!el) return; if (el.paused) void el.play().catch(() => {}); else el.pause(); };
  const part = len > 0 ? Math.min(1, at / len) : 0;
  return (
    <div className={`sgs-pl${slim ? " is-slim" : ""}`}>
      {slim ? <style dangerouslySetInnerHTML={{ __html: SONG_CSS }} /> : null /* (on its own, over the storyboard: nothing else there brings its rules) */}
      <audio ref={a} src={url} preload="metadata" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => { setOn(false); setAt(0); }}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} onLoadedMetadata={(e) => { if (Number.isFinite(e.currentTarget.duration)) setLen(e.currentTarget.duration); }} />
      <div className="sgs-pl-r">
        <button type="button" className="sgs-play" onClick={play} aria-label={on ? t("Pause") : t("Play the song")}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{on ? <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor" /> : <path d="M8 5.2v13.6L19 12z" fill="currentColor" />}</svg>
        </button>
        <div className="sgs-pl-tx"><b>{title}</b><small>{sub}</small></div>
      </div>
      <div className="sgs-wave">
        <span className="sgs-bars" aria-hidden="true">{(bars || Array.from({ length: BARS }, () => 0.12)).map((h, i) => <i key={i} className={i / BARS < part ? "on" : undefined} style={{ height: `${Math.round(h * 100)}%` }} />)}</span>
        <input type="range" min={0} max={Math.max(1, len)} step={0.1} value={Math.min(at, len)} aria-label={t("Where in the song")} aria-valuetext={clock(at)} onChange={(e) => { const v = Number(e.target.value); setAt(v); if (a.current) a.current.currentTime = v; }} />
      </div>
      <div className="sgs-tm"><span>{clock(at)}</span><span>{clock(len)}</span></div>
    </div>
  );
}

const linesIn = (tr: Treat | null): string[] => (tr?.scenes || []).flatMap((s) => (s.caption || "").split(/\s*\/\s*/)).map((l) => l.trim()).filter(Boolean);

export function SongStep<T extends Treat>({ treatment, writing, job, genreLabel, newVoice, onMake, onUse, using, room, yes, onNew, sheet, hasBeat, onBeat }: {
  treatment: T | null; writing: boolean; job: { song: SongMade | null; busy: boolean; error: string; since: number }; genreLabel: string;
  /** the star's own voice is asked for: the first song in a voice takes longer */ newVoice: boolean;
  onMake: (change?: { beat?: string; words?: string; /** only the lines that changed, in their place */ patch?: boolean }) => void; onUse: () => void; using: boolean;
  /** in the Music room's own step (the owner, 2027-01-01: "integrate all of this part into the same control page") */ room?: boolean;
  /** a beat of their own is under it: nothing is "designed" or "laid down", and the wait does not say so */ hasBeat?: boolean;
  /** …and "Change the beat" is the page's: back to the beat creator, where the recording itself is changed (not words to a producer) */ onBeat?: () => void;
  /** they said yes to this one: it stands as picked, and the steps after it are open */ yes?: boolean; /** put it aside and set up another */ onNew?: () => void;
  /** the words stand to be read and changed before anything is sung, with the beat under them (the owner, 2027-01-02: "secure the lyrics before putting it to a beat") */
  sheet?: { deck: ReactNode; /** the beat as one quiet row, until it is tapped open */ fold?: ReactNode; /** what to do in it, where it is not a row of tracks */ hint?: string; /** what the button that sings says, where it is not "Sing it" */ sing?: string; onSing: (words?: string) => void; onRewrite: (say: string) => void; error: string; /** a beat is being made or changed: the button that sings waits for it */ wait?: string; /** what that button promises, where it is not "in a couple of minutes" (the first song in a new voice takes longer) */ singNote?: string };
}) {
  const t = useT();
  const [edit, setEdit] = useState<"" | "beat" | "words">("");
  const [beat, setBeat] = useState("");
  const [words, setWords] = useState("");
  const [now, setNow] = useState(0);
  const kept = job.song?.kept;
  // (once it is sung, the words are the ones you hear: a line left out to fit the length is not shown as sung)
  const lines = useMemo(() => linesIn(treatment && kept?.length ? { ...treatment, scenes: treatment.scenes.filter((_, i) => kept.includes(i)) } : treatment), [treatment, kept]);
  // (the sheet opens on the words as written; what they typed in it stays should the singing fail)
  const sheetOf = useRef<T | null>(null);
  useEffect(() => { if (sheet && treatment && treatment !== sheetOf.current) { sheetOf.current = treatment; setWords(lines.join("\n")); } }, [treatment]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!job.busy) return; setNow(Date.now()); const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, [job.busy]);
  useEffect(() => { if (job.song) { setEdit(""); setBeat(""); } }, [job.song?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownBeat = beatShown(treatment?.musicMood);
  const secs = job.busy && job.since ? Math.max(0, Math.round((now - job.since) / 1000)) : 0;
  const ready = !!job.song && !job.busy;
  // ONE LINE CHANGED IS ONE LINE SUNG AGAIN (mv-own-song.ts lineRuns); a big change is a new take of the whole song
  const runs = edit === "words" && job.song ? lineRuns(lines.flatMap((l) => lyricLinesOf(l)), lyricLinesOf(words)) : null;
  const editWords = () => { if (!(job.error && words)) setWords(lines.join("\n")); setEdit("words"); }; // (words that could not be sung are still there to try)
  // (a failure is brought to the eye: the page snapped back to the top and the reason sat under the fold — review 2027-01-02)
  useEffect(() => { if (!(job.error || sheet?.error)) return; const id = window.setTimeout(() => document.querySelector(".sgs .sgs-err")?.scrollIntoView({ block: "center" }), 150); return () => window.clearTimeout(id); }, [job.error, sheet?.error]);
  // "START A NEW SONG" ASKS TWICE: one tap, ten pixels under "Sing it", wiped the words, the song, the style and the sound at once
  const [newArm, setNewArm] = useState(false);
  const newBtn = onNew ? <button type="button" className={`sgs-new${newArm ? " is-arm" : ""}`} onClick={() => { if (!newArm) { setNewArm(true); window.setTimeout(() => setNewArm(false), 3500); return; } setNewArm(false); onNew(); }}>{newArm ? t("Tap again to start over") : t("Start a new song")}</button> : null;
  if (ready && yes && !edit) return (
    <section className="sgs is-room is-yes">
      <style dangerouslySetInnerHTML={{ __html: SONG_CSS }} />
      <SongPlayer slim url={job.song!.url} title={treatment?.title || t("Your song")} sub={t("Your video uses this exact song.")} seconds={job.song!.seconds} />
      <div className="sgs-two">
        <button type="button" onClick={() => (onBeat ? onBeat() : setEdit("beat"))}>{t("Change the beat")}</button>
        <button type="button" onClick={editWords}>{t("Change the words")}</button>
      </div>
      <p className="sgs-note">{newBtn}</p>
    </section>
  );
  if (sheet && treatment && !job.song && !job.busy && !writing) return (
    <section className="sgs is-room is-sheet">
      <style dangerouslySetInnerHTML={{ __html: SONG_CSS }} />
      <LyricSheet title={treatment.title || ""} words={words} onWords={setWords} note={(() => { const n = lyricLinesOf(words).length, over = n - lines.length; /* (our own words fit: only lines they add can run over — seen live, 2027-01-02) */ return over > 0 ? t("{n} lines too many for this length. Trim some or the end gets cut.", { n: over }) : n === 1 ? t("1 line") : t("{n} lines", { n }); })()} onRewrite={sheet.onRewrite} deck={sheet.deck} deckFold={sheet.fold} deckHint={sheet.hint} singLabel={sheet.sing} edited={words.trim() !== lines.join("\n").trim()} wait={sheet.wait} singNote={sheet.singNote} error={job.error || sheet.error} onSing={() => sheet.onSing(words.trim() === lines.join("\n").trim() ? undefined : words)} t={t} />
      <p className="sgs-note">{newBtn}</p>
    </section>
  );
  // (the cat's loading screens, as the other movies have — the owner, 2027-01-01: "with the badass cat loading screens")
  const waits = writing || job.busy;
  return (
    <section className={`sgs${room ? " is-room" : ""}`} aria-live="polite" aria-busy={writing || job.busy}>
      <style dangerouslySetInnerHTML={{ __html: SONG_CSS }} />
      {waits ? <>
        <WritersRoom t={t} writing at={writing ? 0 : secs} mode={writing ? "words" : newVoice ? "voice" : "song"} skip={hasBeat ? (writing ? [4] : newVoice ? [1, 2] : [0, 1, 2]) : undefined} onWrite={() => onMake()} error={null} />
        <p className="sgs-note">{t("You can leave this page. We keep going, and your song is right here when you come back.")}</p>
      </> : <>
      <h2>{ready ? t("Here's your song") : writing ? t("Writing your words") : job.busy ? t("Singing your song") : t("Your words are ready")}</h2>
      <p className="sgs-sub">{ready ? t("Love it first. Then we film it.") : writing ? t("This takes about a minute.") : job.busy ? (newVoice ? t("A minute or two. The first song in a new voice takes about 8 more.") : t("A minute or two. Read along while you wait.")) : t("Hear it before we film anything.")}</p>

      {ready ? <SongPlayer url={job.song!.url} title={treatment?.title || t("Your song")} sub={genreLabel} seconds={job.song!.seconds} />
        : <div className="sgs-wait"><span className={`sgs-eq${writing || job.busy ? " is-on" : ""}`} aria-hidden="true"><i /><i /><i /><i /><i /></span><b>{treatment?.title || t("Your song")}</b>{job.busy ? <small>{clock(secs)}</small> : null}</div>}
      </>}
      {job.error ? <p className="sgs-err" role="alert">{t(job.error)}</p> : null}
      {/* THE STEP FORWARD STANDS UNDER THE SONG (review 2027-01-02: it stood under the lyrics, a screen and a half down) */}
      {ready && !edit ? <>
        <button type="button" className="sgs-go" onClick={onUse} disabled={using}>{room ? <><Ico n="check" size={18} /> {t("Use this song")}</> : t("Use this song, make the video")}</button>
        <p className="sgs-note sgs-nx">{room ? `${t("Next: your video")} · ${t("Place, outfits and engine")}` : t("Your video uses this exact song. Next you see every scene, free.")}</p>
      </> : null}

      {ready && !edit ? <div className="sgs-two">
        <button type="button" onClick={() => (onBeat ? onBeat() : setEdit("beat"))}>{t("Change the beat")}</button>
        <button type="button" onClick={editWords}>{t("Change the words")}</button>
      </div> : null}
      {edit === "beat" ? <div className="sgs-edit">
        <label htmlFor="sgs-beat">{t("What should change?")}</label>
        {shownBeat ? <p className="sgs-was">{t("Now: {beat}", { beat: shownBeat })}</p> : null}
        <textarea id="sgs-beat" rows={3} maxLength={300} value={beat} onChange={(e) => setBeat(e.target.value)} placeholder={t("Slower and darker. Swap the horns for a guitar…")} />
        <div className="sgs-two"><button type="button" onClick={() => setEdit("")}>{t("Keep this one")}</button><button type="button" className="is-go" disabled={!beat.trim()} onClick={() => { const b = beat.trim(); setEdit(""); onMake({ beat: b }); }}>{t("Make it again")}</button></div>
      </div> : null}
      {edit === "words" ? <div className="sgs-edit">
        <label htmlFor="sgs-words">{t("Change any line")}</label>
        <textarea id="sgs-words" rows={Math.min(14, Math.max(5, words.split("\n").length + 1))} maxLength={4000} value={words} onChange={(e) => setWords(e.target.value)} />
        <div className="sgs-two"><button type="button" onClick={() => setEdit("")}>{t("Keep this one")}</button><button type="button" className="is-go" disabled={!words.trim() || words.trim() === lines.join("\n")} onClick={() => { const w = words; setEdit(""); onMake({ words: w, ...(runs ? { patch: true } : {}) }); }}>{runs ? t("Change just this part") : t("Sing it again")}</button></div>
        {runs?.length ? <p className="sgs-note">{t("Only the lines you changed are sung again. The rest stays the same.")} <button type="button" className="sgs-new" onClick={() => { const w = words; setEdit(""); onMake({ words: w }); }}>{t("Sing the whole song again")}</button></p>
          : !runs && words.trim() ? <p className="sgs-note">{t("That's a big change, so the whole song is sung again.")}</p> : null}
      </div> : null}

      {!edit && lines.length ? <div className="sgs-ly" tabIndex={0} role="group" aria-label={t("The words")}>{lines.map((l, i) => <p key={i}>{l}</p>)}</div> : null}
      {ready && !edit ? <>
        <p className="sgs-note">{t("Saved in your Archive, under Music.")} <a href="/web/archive?tab=music">{t("Open it")}</a>{onNew ? <> · {newBtn}</> : null}</p>
      </> : !ready && !writing && !job.busy && treatment ? <button type="button" className="sgs-go" onClick={() => onMake()}><Ico n="music" size={17} /> {job.error ? t("Try again") : t("Make my song")}</button> : null}
    </section>
  );
}

// (every rule from :root: inside a room, the room's own `.fh button` and `.fh p` are stronger than one class)
const SONG_CSS = `
:root .sgs{--g:#0C7A46;--ink:#14201A;--ink2:#4A554E;--ln:#DDD5BF;max-width:560px;margin:0 auto 22px;background:#FFFDF7;color:var(--ink);border-radius:24px;padding:22px 20px 24px;box-shadow:0 18px 40px -26px rgba(20,32,26,.45);font-family:inherit;}
:root .sgs h2{margin:0;font-size:25px;line-height:1.15;font-weight:800;letter-spacing:-.4px;color:var(--ink);text-wrap:balance;}
:root .sgs-sub{margin:6px 0 16px;font-size:14.5px;line-height:1.45;color:var(--ink2);}
:root .sgs-pl{background:#14201A;color:#FFFDF7;border-radius:20px;padding:18px;}
:root .sgs-pl-r{display:flex;align-items:center;gap:14px;}
:root .sgs-play{flex:none;width:58px;height:58px;border:0;border-radius:50%;background:#F5C518;color:#14201A;display:grid;place-items:center;cursor:pointer;transition:transform .15s ease;}
:root .sgs-play{padding:0;}
:root .sgs-play svg{display:block;width:30px;height:30px;}
:root .sgs-pl.is-slim .sgs-play svg{width:24px;height:24px;}
:root .sgs-play:active{transform:scale(.95);}
:root .sgs-pl-tx{min-width:0;}
:root .sgs-pl-tx b{display:block;font-size:18px;line-height:1.25;font-weight:700;color:#FFFDF7;overflow-wrap:anywhere;}
:root .sgs-pl-tx small{font-size:13px;color:#C9D2CB;}
:root .sgs-wave{position:relative;height:48px;margin-top:16px;}
:root .sgs-bars{position:absolute;inset:0;display:flex;align-items:center;gap:3px;}
:root .sgs-bars i{flex:1;border-radius:3px;background:#56645B;}
:root .sgs-bars i.on{background:#F5C518;}
:root .sgs-wave input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;}
:root .sgs-wave input:focus-visible{opacity:1;background:transparent;accent-color:#F5C518;}
:root .sgs-tm{display:flex;justify-content:space-between;margin-top:6px;font-size:12.5px;color:#C9D2CB;font-variant-numeric:tabular-nums;}
:root .sgs-pl.is-slim{max-width:560px;margin:0 auto 16px;padding:12px 14px;border-radius:16px;}
:root .sgs-pl.is-slim .sgs-play{width:44px;height:44px;}
:root .sgs-pl.is-slim .sgs-wave{height:26px;margin-top:10px;}
:root .sgs-pl.is-slim .sgs-pl-tx b{font-size:15.5px;}
:root .sgs-wait{display:flex;align-items:center;gap:14px;background:#14201A;color:#FFFDF7;border-radius:20px;padding:20px 18px;}
:root .sgs-wait b{flex:1;min-width:0;font-size:17px;line-height:1.3;font-weight:700;color:#FFFDF7;overflow-wrap:anywhere;}
:root .sgs-wait small{font-size:13.5px;color:#C9D2CB;font-variant-numeric:tabular-nums;}
:root .sgs-eq{display:flex;align-items:center;gap:4px;height:34px;flex:none;}
:root .sgs-eq i{width:5px;height:30%;border-radius:4px;background:#F5C518;}
:root .sgs-eq.is-on i{animation:sgsEq 1.1s ease-in-out infinite;}
:root .sgs-eq i:nth-child(2){animation-delay:.18s!important;}:root .sgs-eq i:nth-child(3){animation-delay:.42s!important;}:root .sgs-eq i:nth-child(4){animation-delay:.1s!important;}:root .sgs-eq i:nth-child(5){animation-delay:.3s!important;}
@keyframes sgsEq{0%,100%{height:24%}50%{height:96%}}
:root .sgs-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;}
:root .sgs-two button,:root .sgs .sgs-go{text-align:center;}
:root .sgs-two button{min-height:48px;padding:10px 8px;border:1.5px solid var(--ln);border-radius:14px;background:#fff;color:var(--ink);font-family:inherit;font-size:14.5px;font-weight:600;line-height:1.25;cursor:pointer;}
:root .sgs-two button.is-go{background:var(--g);border-color:var(--g);color:#fff;}
:root .sgs button:disabled{opacity:.5;cursor:default;}
:root .sgs button:focus-visible,:root .sgs textarea:focus-visible,:root .sgs-ly:focus-visible{outline:3px solid rgba(12,122,70,.45);outline-offset:2px;}
:root .sgs-edit{margin-top:14px;}
:root .sgs-edit label{display:block;font-size:15px;font-weight:700;margin-bottom:6px;}
:root .sgs-was{margin:0 0 8px;font-size:13.5px;line-height:1.5;color:var(--ink2);}
:root .sgs-edit textarea{display:block;width:100%;box-sizing:border-box;border:1.5px solid var(--ln);border-radius:16px;background:#fff;color:var(--ink);padding:13px 14px;font-family:inherit;font-size:16px;line-height:1.55;resize:vertical;}
:root .sgs-ly{margin-top:16px;max-height:230px;overflow:auto;font-size:15px;line-height:1.5;color:var(--ink2);border-radius:10px;}
:root .sgs-ly p{margin:0 0 5px;}
:root .sgs-go{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:56px;margin-top:18px;border:0;border-radius:16px;background:var(--g);color:#fff;font-family:inherit;font-size:16.5px;font-weight:700;cursor:pointer;}
:root .sgs-note{margin:10px 0 0;text-align:center;font-size:13px;color:var(--ink2);}
:root .sgs-note a{color:var(--g);font-weight:600;}
:root .sgs.is-room{max-width:none;margin:14px 0 0;padding:18px 18px 20px;box-shadow:0 0 0 1.5px #D7DCCB;border-radius:18px;}
:root .sgs.is-room.is-yes{padding:14px;box-shadow:0 0 0 2px #0C7A46;}
:root .sgs.is-room .sgs-pl.is-slim{max-width:none;margin:0;}
:root .sgs .wr+.sgs-note{margin-top:14px;text-wrap:balance;}
:root .sgs .wr-room{padding:0;border:0;background:transparent;}
:root .sgs-new{border:0;background:none;padding:12px 2px;margin:-12px 0;color:var(--g);font:inherit;font-weight:600;text-decoration:underline;cursor:pointer;}
:root .sgs-err{margin:12px 0 0;font-size:14px;line-height:1.45;color:#A3261B;}
:root .sgs .sgs-new.is-arm{color:#A33A1E;}
:root .sgs.is-sheet>.sgs-note{margin-top:18px;}
/* ONE SYSTEM (review 2027-01-02): the step forward is the one green button, the other actions are white with one line round them,
   and a helper line reads from the start of the line */
:root .sgs h2{font-size:24px;letter-spacing:-.02em;}
:root .sgs-go{border-radius:14px;box-shadow:0 10px 22px -14px rgba(12,122,70,.75);}
:root .sgs-go:hover:not(:disabled){background:#0A6A3C;}
:root .sgs-two button{border:0;box-shadow:inset 0 0 0 1.5px #DDD5BF;font-weight:700;}
:root .sgs-two button.is-go{background:#0C7A46;color:#fff;box-shadow:none;}
:root .sgs-note{font-size:13.5px;line-height:1.45;text-align:start;}
:root .sgs .wr+.sgs-note{text-align:center;}
:root .sgs-note a{display:inline-block;padding:12px 2px;margin:-12px 0;text-decoration:underline;text-underline-offset:3px;}
:root .sgs.is-room .sgs-pl:not(.is-slim){padding:14px 16px;}
:root .sgs.is-room .sgs-pl:not(.is-slim) .sgs-wave{height:34px;margin-top:12px;}
:root .sgs.is-room .sgs-go{margin-top:12px;}
:root .sgs .sgs-nx{margin-top:8px;text-align:center;}
@media (prefers-reduced-motion:reduce){:root .sgs-eq.is-on i{animation:none;height:60%;}}
/* ONE FOCUS RING: gold on cream, pale gold on the ink player; one red */
:root .sgs button:focus-visible,:root .sgs textarea:focus-visible,:root .sgs-ly:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
:root .sgs-pl button:focus-visible{outline:3px solid #E7C879;outline-offset:2px;}
:root .sgs-err{color:#A33A1E;}
`;
