/* THE BEAT CREATOR — the owner, 2027-01-02, of the player of ready-made styles: "what I'm gathering here is 'Pick a Beat to use' with 6
 * generic styles. This needs to feel like a BEAT CREATOR, fully unique" · of a first go with a producer's words on it: "can we make it to
 * where a common civilian understands". So: a feeling, up to three instruments (photographs), a speed, and a line of their own — read back
 * as one sentence, and heard in about fifteen seconds (api.mv-beat.tsx). What is tapped is the song's sound from the first tap on
 * (beat-maker.ts beatNote → the page's sound note); left alone, the beat is ours to match to the words. For the operator until he says. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Ico } from "../../lib/icons";
import { BEAT_FEELS, BEAT_HAS_MAX, BEAT_OWN_MAX, BEAT_SPEEDS, BEAT_THINGS, beatNote, beatStart, beatThings, type BeatPick } from "../../lib/beat-maker";

type T = (source: string, params?: Record<string, string | number>) => string;
/** what the page keeps of it between its screens */
export type BeatMade = { genre: string; pick: BeatPick; nudges: string[] };
const ROUTE = "/api/mv-beat";
const NUDGES = [{ key: "harder", label: "Harder", say: "hits harder" }, { key: "softer", label: "Softer", say: "softer and gentler" }, { key: "bass", label: "More bass", say: "more bass" }] as const;
const SHOWN = 8;
/** how a speed reads at the end of the sentence */
const SPEED_SAID: Record<string, string> = { slow: "Slow", medium: "Medium speed", fast: "Fast" };
const PLAY = <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>;
const PAUSE = <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor" /></svg>;
const withNudges = (pick: BeatPick, nudges: string[]): BeatPick => ({ ...pick, own: [pick.own, ...NUDGES.filter((n) => nudges.includes(n.key)).map((n) => n.say)].filter(Boolean).join(", ").slice(0, BEAT_OWN_MAX) });

export function BeatMaker({ genre, genreLabel, style, value, note, onChange, t }: {
  genre: string; /** as the page says it */ genreLabel: string; /** a style of that kind, when one is picked */ style: string;
  value: BeatMade | null; /** the song's sound note as it stands */ note: string; onChange: (made: BeatMade | null, note: string) => void; t: T;
}) {
  const mine = value && value.genre === genre ? value : null;
  const pick = mine?.pick || beatStart(genre), nudges = mine?.nudges || [];
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [beat, setBeat] = useState<{ url: string; of: string } | null>(null);
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);
  const full = withNudges(pick, nudges);
  const key = JSON.stringify([genre, style, full]);
  // (another kind of song starts from that kind's own beat, and what was made for the last kind is put aside)
  useEffect(() => { turn.current++; audio.current?.pause(); setBeat(null); setBusy(false); setError(""); setAll(false); if (value && value.genre !== genre) onChange(null, ""); }, [genre]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { turn.current++; audio.current?.pause(); }, []);
  useEffect(() => { if (beat) void audio.current?.play().catch(() => {}); }, [beat?.url]); // eslint-disable-line react-hooks/exhaustive-deps
  const put = (p: Partial<BeatPick>, n = nudges) => { const next = { ...pick, ...p }; onChange({ genre, pick: next, nudges: n }, beatNote(withNudges(next, n))); };
  const toggle = (k: string) => put({ has: pick.has.includes(k) ? pick.has.filter((x) => x !== k) : [...pick.has, k].slice(-BEAT_HAS_MAX) });
  const nudge = (k: string) => { const drop = k === "harder" ? "softer" : k === "softer" ? "harder" : ""; put({}, nudges.includes(k) ? nudges.filter((x) => x !== k) : [...nudges.filter((x) => x !== drop), k]); };
  const speedAt = BEAT_SPEEDS.findIndex((s) => s.key === pick.speed);
  const make = async () => {
    if (busy) return;
    const my = ++turn.current, live = () => turn.current === my, of = key;
    onChange({ genre, pick, nudges }, beatNote(full));
    audio.current?.pause(); setBusy(true); setError("");
    const fail = (m?: string) => { if (live()) { setBusy(false); setError(m || "We couldn't make that beat. Try again in a moment."); } };
    try {
      const body = new FormData();
      body.append("genre", genre); body.append("style", style); body.append("pick", JSON.stringify(full));
      const first = (await (await fetch(ROUTE, { method: "POST", body, credentials: "include" })).json().catch(() => ({}))) as { job?: string; error?: string };
      if (!live()) return;
      if (!first.job) return fail(first.error);
      for (let missed = 0; ;) {
        await new Promise((r) => setTimeout(r, 2000));
        if (!live()) return;
        let a: { state?: string; payload?: { beat?: { url?: string }; error?: string } };
        try { a = await (await fetch(`${ROUTE}?id=${first.job}`, { credentials: "include" })).json(); missed = 0; }
        catch { if (++missed > 40) return fail(); continue; }
        if (!live()) return;
        if (a.state === "waiting" || a.state === "writing") continue;
        const url = a.payload?.beat?.url;
        if (a.state !== "done" || !url) return fail(a.payload?.error);
        setAt(0); setBeat({ url, of }); setBusy(false);
        return;
      }
    } catch { fail(); }
  };
  // THE SENTENCE: what is picked, said back plainly, the picked words in green
  const names = pick.has.map((k) => t(BEAT_THINGS.find((x) => x.key === k)?.label || "").toLowerCase());
  const said = t(names.length >= 3 ? "A {feel} {kind} beat with {a}, {b} and {c}. {speed}." : names.length === 2 ? "A {feel} {kind} beat with {a} and {b}. {speed}." : names.length === 1 ? "A {feel} {kind} beat with {a}. {speed}." : "A {feel} {kind} beat. {speed}.", { feel: "⟦0⟧", kind: "⟦1⟧", a: "⟦2⟧", b: "⟦3⟧", c: "⟦4⟧", speed: "⟦5⟧" });
  const words = [t(BEAT_FEELS.find((f) => f.key === pick.feel)?.label || "").toLowerCase(), genreLabel.split(" / ")[0], names[0] || "", names[1] || "", names[2] || "", t(SPEED_SAID[pick.speed] || "Medium speed")];
  const line: ReactNode[] = said.split(/⟦(\d)⟧/).map((s, i) => (i % 2 ? <b key={i}>{words[Number(s)]}</b> : s));
  const things = beatThings(genre), shown = all ? things : [...things.slice(0, SHOWN), ...things.slice(SHOWN).filter((x) => pick.has.includes(x.key))];
  const stale = !!beat && beat.of !== key;
  return (
    <div className="bm">
      <style dangerouslySetInnerHTML={{ __html: BEAT_MAKER_CSS }} />
      <p className="bm-line" aria-live="polite">{line}</p>
      {!mine && note ? <p className="bm-was">{t("Your beat so far: {beat}", { beat: note })}</p> : null}
      <span className="bm-h">{t("How should it feel?")}</span>
      <div className="bm-feels" role="group" aria-label={t("How should it feel?")}>
        {BEAT_FEELS.map((f) => <button type="button" key={f.key} data-feel={f.key} aria-pressed={pick.feel === f.key} onClick={() => put({ feel: f.key })}>{t(f.label)}</button>)}
      </div>
      <span className="bm-h">{t("What do you want to hear?")} <small>{t("Pick up to 3")}</small></span>
      <div className="bm-things" role="group" aria-label={t("What do you want to hear?")}>
        {shown.map((x) => <button type="button" key={x.key} data-thing={x.key} aria-pressed={pick.has.includes(x.key)} onClick={() => toggle(x.key)}><img src={`/music-page/inst/i-${x.key}.jpg`} alt="" loading="lazy" decoding="async" /><span>{t(x.label)}</span><i aria-hidden="true"><Ico n="check" size={14} /></i></button>)}
      </div>
      <button type="button" className="bm-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t("Show fewer") : t("Show all {n} instruments", { n: things.length })}</button>
      <span className="bm-h">{t("How fast?")}</span>
      <div className="bm-speeds" role="group" aria-label={t("How fast?")}>
        {BEAT_SPEEDS.map((s) => <button type="button" key={s.key} data-speed={s.key} aria-pressed={pick.speed === s.key} onClick={() => put({ speed: s.key })}>{t(s.label)}</button>)}
      </div>
      <input className="bm-own" value={pick.own} maxLength={BEAT_OWN_MAX} aria-label={t("Anything else?")} placeholder={t("Anything else? Rain, a crowd, a church choir")} onChange={(e) => put({ own: e.target.value.replace(/[\r\n]+/g, " ") })} />
      <button type="button" className="bm-go" onClick={make} disabled={busy} aria-busy={busy}>
        {busy ? <><span className="bm-eq" aria-hidden="true"><i /><i /><i /><i /></span>{t("Making your beat. About 15 seconds.")}</> : <><Ico n="headphones" size={20} />{stale ? t("Hear it with my changes") : beat ? t("Make another take") : t("Hear my beat")}</>}
      </button>
      {error ? <p className="bm-err" role="alert">{t(error)}</p> : null}
      {beat ? (
        <div className={`bm-out${stale ? " is-stale" : ""}`}>
          <audio ref={audio} src={beat.url} loop preload="auto" onPlay={() => setOn(true)} onPause={() => setOn(false)} onTimeUpdate={(e) => setAt(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)} />
          <div className="bm-row">
            <button type="button" className="bm-pl" aria-label={on ? t("Pause") : t("Play the beat")} onClick={() => { const a = audio.current; if (!a) return; if (a.paused) void a.play().catch(() => {}); else a.pause(); }}>{on ? PAUSE : PLAY}</button>
            <div><b>{t("Your beat")}</b><small>{stale ? t("This is the take before your changes.") : t("Your song is sung over a fresh take of this beat.")}</small><span className="bm-bar"><i style={{ width: `${Math.round(at * 100)}%` }} /></span></div>
          </div>
          <span className="bm-nh">{t("Not quite? Nudge it.")}</span>
          <div className="bm-fix" role="group" aria-label={t("Not quite? Nudge it.")}>
            {NUDGES.map((n) => <button type="button" key={n.key} aria-pressed={nudges.includes(n.key)} onClick={() => nudge(n.key)}>{t(n.label)}</button>)}
            <button type="button" disabled={speedAt >= BEAT_SPEEDS.length - 1} onClick={() => put({ speed: BEAT_SPEEDS[speedAt + 1].key })}>{t("Faster")}</button>
            <button type="button" disabled={speedAt <= 0} onClick={() => put({ speed: BEAT_SPEEDS[speedAt - 1].key })}>{t("Slower")}</button>
          </div>
        </div>
      ) : busy ? null : <p className="bm-hint">{t("Free to hear. Skip it and we match the beat to your words.")}</p>}
    </div>
  );
}

// (every rule from :root: inside a room, the room's own button and p rules are stronger than one class)
export const BEAT_MAKER_CSS = `
:root .bm{color:#14201A;font:500 15px/1.45 Inter,system-ui,sans-serif;text-align:start;}
:root .bm button{font-family:inherit;color:inherit;border:0;margin:0;cursor:pointer;}
:root .bm button:focus-visible,:root .bm input:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
:root .bm .bm-line{margin:0;padding:14px 16px;border-radius:16px;background:#E4F3EA;color:#14201A;font:700 20px/1.42 Poppins,system-ui,sans-serif;letter-spacing:-.012em;text-wrap:balance;}
:root .bm .bm-line b{font-weight:800;color:#0A6A3C;}
:root .bm .bm-was{margin:8px 2px 0;font-size:13.5px;color:#4A554E;}
:root .bm .bm-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:20px 0 9px;font:700 15.5px/1.3 Poppins,system-ui,sans-serif;color:#14201A;}
:root .bm .bm-h small{flex:none;white-space:nowrap;font:600 13px Inter,system-ui,sans-serif;color:#4A554E;}
:root .bm .bm-feels,:root .bm .bm-speeds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}
:root .bm .bm-feels button,:root .bm .bm-speeds button{min-height:48px;padding:6px 8px;border-radius:13px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;font:700 14.5px/1.2 Poppins,system-ui,sans-serif;text-align:center;transition:background .15s,box-shadow .15s;}
:root .bm .bm-feels button[aria-pressed=true],:root .bm .bm-speeds button[aria-pressed=true]{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;color:#0A5F37;}
:root .bm .bm-things{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;}
:root .bm .bm-things button{position:relative;display:block;padding:0;border-radius:14px;overflow:hidden;background:#1F4A38;text-align:start;box-shadow:0 0 0 1px rgba(20,32,26,.08);}
:root .bm .bm-things img{display:block;width:100%;aspect-ratio:1;object-fit:cover;}
:root .bm .bm-things span{display:flex;align-items:center;min-height:40px;padding:6px 9px 8px;background:#F2EFE3;font:700 13px/1.2 Poppins,system-ui,sans-serif;color:#14201A;}
:root .bm .bm-things button[aria-pressed=true]{box-shadow:0 0 0 3px #0C7A46;}
:root .bm .bm-things button[aria-pressed=true] span{background:#0C7A46;color:#fff;}
:root .bm .bm-things i{position:absolute;top:7px;inset-inline-end:7px;display:none;place-items:center;width:26px;height:26px;border-radius:50%;background:#0C7A46;color:#fff;box-shadow:0 0 0 2px #FFFDF7,0 2px 8px rgba(0,0,0,.35);}
:root .bm .bm-things button[aria-pressed=true] i{display:grid;animation:bmPop .3s cubic-bezier(.3,1.5,.5,1);}
@keyframes bmPop{from{transform:scale(.4);opacity:0;}}
:root .bm .bm-more{display:block;width:100%;min-height:44px;margin-top:4px;background:none;font:700 14px Poppins,system-ui,sans-serif;color:#0A6A3C;text-align:center;}
:root .bm .bm-own{display:block;width:100%;box-sizing:border-box;min-height:50px;margin-top:16px;padding:0 14px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font:500 15.5px Inter,system-ui,sans-serif;}
:root .bm .bm-own::placeholder{color:#5B675F;opacity:1;}
:root .bm .bm-go{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:56px;margin-top:12px;padding:8px 14px;border-radius:16px;background:#14201A;color:#FFFDF7;font:700 16px/1.25 Poppins,system-ui,sans-serif;text-align:center;box-shadow:0 12px 24px -16px rgba(20,32,26,.9);}
:root .bm .bm-go:disabled{cursor:default;background:#2A3A31;}
:root .bm .bm-eq{display:inline-flex;align-items:flex-end;gap:3px;height:18px;}
:root .bm .bm-eq i{width:4px;height:40%;border-radius:2px;background:#5BE49B;animation:bmEq .8s ease-in-out infinite alternate;}
:root .bm .bm-eq i:nth-child(2){animation-delay:-.3s;}:root .bm .bm-eq i:nth-child(3){animation-delay:-.55s;}:root .bm .bm-eq i:nth-child(4){animation-delay:-.15s;}
@keyframes bmEq{to{height:100%;}}
:root .bm .bm-err{margin:10px 2px 0;font-weight:600;font-size:14px;color:#A33A1E;}
:root .bm .bm-hint{margin:10px 2px 0;font-size:13.5px;color:#4A554E;text-align:center;}
:root .bm .bm-out{margin-top:12px;padding:14px;border-radius:18px;background:#14201A;color:#F4F1E4;}
:root .bm .bm-row{display:flex;align-items:center;gap:14px;}
:root .bm .bm-row>div{flex:1;min-width:0;}
:root .bm .bm-row b{display:block;font:800 17px/1.2 Poppins,system-ui,sans-serif;color:#FFFDF7;}
:root .bm .bm-row small{display:block;margin-top:2px;font-size:13px;line-height:1.35;color:#C6D3CA;}
:root .bm .bm-pl{flex:none;display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:#F5C518;color:#14201A;}
:root .bm .bm-bar{display:block;height:6px;margin-top:9px;border-radius:6px;background:rgba(244,241,228,.2);overflow:hidden;}
:root .bm .bm-bar i{display:block;height:100%;background:#5BE49B;}
:root .bm .bm-out.is-stale .bm-bar i{background:#94A099;}
:root .bm .bm-nh{display:block;margin:14px 0 8px;font:600 14px Inter,system-ui,sans-serif;color:#F4F1E4;}
:root .bm .bm-fix{display:flex;flex-wrap:wrap;gap:8px;}
:root .bm .bm-fix button{min-height:44px;padding:0 15px;border-radius:99px;background:rgba(244,241,228,.13);color:#F4F1E4;font:700 14px Poppins,system-ui,sans-serif;}
:root .bm .bm-fix button[aria-pressed=true]{background:#5BE49B;color:#0B1310;}
:root .bm .bm-fix button:disabled{opacity:.45;cursor:default;}
@media(max-width:480px){:root .bm .bm-things{grid-template-columns:repeat(3,minmax(0,1fr));}:root .bm .bm-line{font-size:18px;}}
@media(prefers-reduced-motion:reduce){:root .bm .bm-eq i,:root .bm .bm-things button[aria-pressed=true] i{animation:none;}}
`;
