/* THE MUSIC VIDEO PAGE (the owner, 2027-01-01, of the room it replaces: "It looks like homework" · "It needs to be fun" — and of the
 * mock-up this is: "Just ship it but be prepared to revert if needed").
 *
 * One box says the whole video in their own words; what is plainly in it fills the cards under it (lib/mv-read.ts). The places are clips
 * of music videos our own engine filmed, the sounds are songs it sang, and the stage plays whichever place is picked. Every choice is the
 * Music room's own state (web.film.tsx): this file keeps nothing but what is open on the screen.
 *
 * THE WAY BACK: the page is drawn only while the loader's `musicPage` says so (MUSIC_PAGE=off on the server puts the old room back, with
 * nothing else changed), and ?page=old shows one visitor the old room. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MV_PLACES, OWN_PLACE_MAX, mvPlaceOf, placesFor } from "../../lib/mv-places";

type T = (source: string, params?: Record<string, string | number>) => string;
/** what the house hands the page: its picker, its shelf and its length card (HorrorHouse.tsx → FilmHouse's `page`) */
export type HousePage = { open: (slot: number) => void; openSlot: number | null; tray: ReactNode; films: ReactNode; length: ReactNode; sheet: ReactNode; offer: ReactNode; calm: boolean };
export type MusicRow = { key: string; title: string; now: string; body: ReactNode };

const V = "?v=2";
const pic = (k: string) => `/music-page/p-${k}.jpg${V}`;
/** the places that are a photograph only (their take walked out of frame) */
const STILL: readonly string[] = ["laundromat"];
/** how high the face sits in each take — a phone's strip is a third of the picture, and the title lies across its foot */
const faceAt = (k: string) => (k === "block" ? " at-low" : ["country", "grocery", "studio", "rock", "pop", "garage"].includes(k) ? " at-high" : "");
const clip = (k: string) => `/music-page/p-${k}.mp4${V}`;
/** the clip that stands on the stage while no place is picked: one of the genre's own */
const SCENE: Readonly<Record<string, string>> = { rap: "block", pop: "pop", rock: "rock", rnb: "diner", country: "country", latin: "rooftop", afro: "market", kpop: "dance", desi: "wedding", reggae: "beach", arabic: "desert", electronic: "warehouse" };
/** how loud each sample is along its nine seconds — measured from the songs themselves */
const WAVES: Readonly<Record<string, readonly number[]>> = {afro:[51,39,82,60,90,62,80,65,63,83,29,100,68,87,73,94,43,87,44,75,66,81,77,71,87,63,90,35,87,69,93,46,34,8],arabic:[68,79,85,40,100,79,77,68,67,93,76,75,64,41,95,79,68,84,80,89,81,88,43,72,71,70,42,72,94,59,53,43,36,21],country:[45,32,63,11,37,13,14,28,11,5,2,1,24,100,49,71,65,75,55,32,92,69,14,2,68,32,82,69,67,44,4,2,43,14],desi:[65,77,69,52,86,41,62,73,69,62,69,65,78,62,100,78,72,71,52,86,75,31,76,67,70,58,82,79,87,62,70,58,33,14],electronic:[50,99,60,82,44,38,44,48,48,50,44,60,86,97,86,82,70,98,49,96,52,96,64,99,66,86,90,77,92,58,100,43,51,5],kpop:[82,65,96,61,90,72,72,62,80,79,71,84,55,83,46,100,72,83,82,96,74,64,79,76,91,58,89,69,83,53,97,70,48,15],latin:[47,70,82,24,49,56,86,64,86,70,81,71,70,14,79,67,100,84,67,64,55,94,19,40,62,55,74,68,71,95,82,70,38,15],pop:[28,34,31,36,38,56,84,87,61,100,69,83,68,92,86,64,96,56,86,48,100,71,81,98,73,90,63,93,62,74,72,51,42,14],rap:[31,74,82,96,100,42,57,39,99,95,94,68,63,39,99,47,97,43,97,48,86,65,62,66,98,42,63,50,93,93,96,55,31,10],reggae:[77,67,60,67,84,62,62,65,83,63,77,77,58,57,61,97,42,81,66,87,75,48,87,71,89,52,100,61,51,93,71,62,36,17],rnb:[27,91,38,90,53,61,82,33,98,42,98,31,89,24,84,70,34,100,35,94,47,96,63,93,60,33,83,88,69,70,69,63,35,15],rock:[52,87,69,82,73,76,70,73,80,80,81,81,68,78,79,98,100,100,92,74,52,86,74,78,65,66,70,74,44,82,84,90,50,22]};
const plain = (n: string): string => (/\p{Ll}/u.test(n) ? n : n.toLocaleLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase()));
const hide = (e: { currentTarget: HTMLImageElement }) => { e.currentTarget.style.visibility = "hidden"; };
const ROLES = ["Star", "Feature", "Feature"] as const;
const TRIES = ["Hard rap over a traditional Chinese beat, six girls in balaclavas in a parking garage", "A Spanish love song, just me and a guitar", "A K-pop dance in a grocery store"] as const;

export function MusicPage({ house, t, back, topic, ideaMax, onTopic, words, stars, people, place, onPlace, genres, genre, onGenre, styles, langs, lang, beat, onBeat, ownSong, songSrc, rows, startLabel, free, missing, onStart }: {
  house: HousePage; t: T; back: { href: string; onBack: () => void };
  topic: string; ideaMax: number; onTopic: (v: string) => void;
  /** their own lyrics, word for word (web.film.tsx → the room's `words`) */
  words?: { own: boolean; pick: (own: boolean) => void; text: string; set: (v: string) => void; note: string };
  stars: ReadonlyArray<{ name: string; img?: string } | null>; /** other people the words ask for, said back */ people: string;
  /** mv-places.ts: "", "studio", a key, or "own:…" */ place: string; onPlace: (v: string) => void;
  genres: ReadonlyArray<{ key: string; label: string }>; genre: string; onGenre: (k: string) => void; styles: ReactNode; langs: ReactNode; lang: string;
  beat: string; onBeat: (v: string) => void; /** they bring their own track */ ownSong: boolean; songSrc: ReactNode; rows: ReadonlyArray<MusicRow>;
  startLabel: string; free: string; /** what is still needed, and where on the page it is */ missing: { at: string; say: string } | null; onStart: () => void;
}) {
  const [all, setAll] = useState(false);
  const [row, setRow] = useState("");
  const [nudge, setNudge] = useState(false);
  const own = place.startsWith("own:");
  const at = mvPlaceOf(place);
  const scene = place === "studio" ? "studio" : at?.key || SCENE[genre] || "block";
  const was = useRef(scene), [under, setUnder] = useState("");
  useEffect(() => { if (was.current !== scene) { setUnder(was.current); was.current = scene; } }, [scene]);
  // ONE SAMPLE AT A TIME: a tap picks the sound and plays it; the same one again stops it
  const audio = useRef<HTMLAudioElement | null>(null);
  const [heard, setHeard] = useState<{ k: string; at: number } | null>(null);
  const stop = () => { audio.current?.pause(); setHeard(null); };
  useEffect(() => () => { audio.current?.pause(); }, []);
  const hear = (k: string) => {
    if (heard?.k === k) { stop(); return; }
    audio.current?.pause();
    const a = new Audio(`/music-page/s-${k}.mp3${V}`);
    audio.current = a;
    a.ontimeupdate = () => { if (audio.current === a) setHeard({ k, at: a.duration ? a.currentTime / a.duration : 0 }); };
    a.onended = () => { if (audio.current === a) setHeard(null); };
    setHeard({ k, at: 0 });
    a.play().catch(() => { if (audio.current === a) setHeard(null); });
  };
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: house.calm ? "auto" : "smooth", block: "start" });
  const cast = stars.filter((s): s is { name: string; img?: string } => !!s).map((s) => plain(s.name));
  const title = own ? place.slice(4).trim() || t("Your own place") : place === "studio" ? t("In the studio") : at ? t(at.label) : t("Music Video");
  const line = cast.length > 1 ? t("Starring {star} feat. {others}", { star: cast[0], others: cast.slice(1).join(" & ") }) : cast.length ? t("Starring {star}", { star: cast[0] }) : t("Pick your star, or we cast one");
  const genreName = t(genres.find((g) => g.key === genre)?.label || "");
  // (the picked one is always among the ones shown)
  const sorted = placesFor(genre), few = sorted.slice(0, 5);
  const shown = all ? sorted : at && !few.includes(at) ? [at, ...few.slice(0, 4)] : few;
  const start = () => { if (missing) { setNudge(true); const el = document.getElementById(missing.at); el?.scrollIntoView({ behavior: house.calm ? "auto" : "smooth", block: "center" }); el?.focus({ preventScroll: true }); return; } stop(); onStart(); };
  const got: ReadonlyArray<readonly [string, string, string]> = [
    ["mp-who", t("Who"), [cast.join(", ") || t("We cast it"), people].filter(Boolean).join(" + ")],
    ["mp-where", t("Where"), place ? title : t("We pick what fits")],
    ["mp-sound", t("Sound"), ownSong ? t("Your own song") : [genreName, beat.trim()].filter(Boolean).join(", ")],
    ["mp-sound", t("Sung in"), ownSong ? t("Your own song") : lang],
  ];
  return (<>
    <style dangerouslySetInnerHTML={{ __html: MUSIC_PAGE_CSS }} />
    <section className="mp-stage" aria-label={t("Music Video")}>
      {under && under !== scene ? <img className={`mp-bg${faceAt(under)}`} src={pic(under)} alt="" /> : null}
      <Scene key={scene} k={scene} live={!house.calm} className={`mp-bg is-in${faceAt(scene)}`} />
      <a className="mp-back" href={back.href} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); stop(); back.onBack(); }}><span aria-hidden="true">‹</span> {t("Movies")}</a>
      <div className="mp-credit"><b dir="auto">{title}</b><span>{line}{people ? `, ${t("with {people}", { people })}` : ""}</span></div>
    </section>
    <section className="fh-room mp-room" aria-label={t("Make a music video")}>
      <h1 className="fh-sr">{t("Music Video")}</h1>
      {house.offer}
      <section className="mp-sec">
        <div className="mp-h"><h2><label htmlFor="fr-idea">{words?.own ? t("Your lyrics") : t("Describe your video")}</label></h2>
          {words ? <button type="button" className="mp-link" onClick={() => words.pick(!words.own)}>{words.own ? t("Describe it instead") : t("I have my own lyrics")}</button> : null}</div>
        {words?.own ? (<>
          <textarea id="fr-idea" className="mp-say is-lyrics" rows={7} value={words.text} maxLength={4000} placeholder={t("Type or paste your lyrics, one line under another…")} onChange={(e) => words.set(e.target.value)} />
          <p className="mp-note" aria-live="polite">{words.note}</p>
        </>) : (
          <textarea id="fr-idea" className={`mp-say${nudge && missing?.at === "fr-idea" ? " is-missing" : ""}`} rows={3} value={topic} maxLength={ideaMax} placeholder={t("What it's about, who's in it, what it sounds like, where it happens. Say it however you want.")} onChange={(e) => { setNudge(false); onTopic(e.target.value.replace(/[\r\n]+/g, " ")); }} />
        )}
        {nudge && missing?.at === "fr-idea" ? <p className="mp-note is-missing" role="status">{missing.say}</p> : null}
        {!topic.trim() && !words?.own ? <div className="mp-try">{TRIES.map((s) => <button type="button" key={s} onClick={() => onTopic(t(s))}>{t(s)}</button>)}</div> : null}
        <div className="mp-got" aria-live="polite">{got.map(([id, name, v]) => <button type="button" key={name} onClick={() => go(id)}><small>{name}</small><b key={v} dir="auto">{v}</b></button>)}</div>
      </section>
      <section className="mp-sec" id="mp-who">
        <h2>{t("Who's in it")}</h2>
        <div className="mp-cast">{[0, 1, 2].map((i) => {
          const s = stars[i] || null, open = house.openSlot === i;
          return s ? (
            <button type="button" key={i} data-slot={i} className={`mp-st${open ? " is-open" : ""}`} aria-expanded={open} aria-label={`${plain(s.name)}: ${t("Tap to change")}`} onClick={() => house.open(i)}>
              {s.img ? <img src={s.img} alt="" decoding="async" onError={hide} /> : null}<span><em>{t(ROLES[i])}</em>{plain(s.name)}</span>
            </button>
          ) : (
            <button type="button" key={i} data-slot={i} className={`mp-st is-no${open ? " is-open" : ""}`} aria-expanded={open} onClick={() => house.open(i)}><i aria-hidden="true">+</i><b>{i && stars[0] ? t("Add a feature") : i ? t("Add someone") : t("Pick your star")}</b>{i ? null : <small>{t("or we cast one")}</small>}</button>
          );
        })}</div>
        {people ? <p className="mp-note">{t("Also in it, from your words: {people}", { people })}</p> : null}
        <div className="fh-sec mp-pick">{house.tray}</div>
      </section>
      <section className="mp-sec" id="mp-where">
        <h2>{t("Where it happens")}</h2>
        <div className="mp-where">
          <button type="button" className="mp-pl is-own" aria-pressed={own} onClick={() => onPlace(own ? "" : "own:")}><b>{t("Your own place")}</b><small>{t("Anywhere you can describe")}</small></button>
          {shown.map((p) => <PlaceCard key={p.key} k={p.key} label={t(p.label)} on={place === p.key} calm={house.calm} onPick={() => onPlace(place === p.key ? "" : p.key)} />)}
          <PlaceCard k="studio" label={t("In the studio")} on={place === "studio"} calm={house.calm} onPick={() => onPlace(place === "studio" ? "" : "studio")} />
          <button type="button" className="mp-pl is-own is-any" aria-pressed={!place} onClick={() => onPlace("")}><b>{t("Surprise me")}</b><small>{t("A new place in every scene")}</small></button>
        </div>
        {own ? <textarea className="mp-beat is-place" rows={2} maxLength={OWN_PLACE_MAX} autoFocus value={place.slice(4)} onChange={(e) => onPlace(`own:${e.target.value.replace(/[\r\n]+/g, " ")}`)} placeholder={t("My uncle's garage in Houston, tools on the wall, an old truck inside")} aria-label={t("Describe your own place")} /> : null}
        {shown.length < MV_PLACES.length || all ? <button type="button" className="mp-more" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? t("Show fewer places") : t("See all {n} places", { n: MV_PLACES.length + 1 })}</button> : null}
      </section>
      <section className="mp-sec" id="mp-sound">
        <h2>{t("How it sounds")}</h2>
        {songSrc}
        {nudge && missing?.at === "mp-sound" ? <p className="mp-note is-missing" role="status">{missing.say}</p> : null}
        <div className="mp-sgs" role="group" aria-label={t("What kind of song?")}>{genres.map((g) => {
          const on = genre === g.key, playing = heard?.k === g.key ? heard.at : -1;
          return (
            <button type="button" key={g.key} data-genre={g.key} className="mp-sg" aria-pressed={on} onClick={() => { if (!on) onGenre(g.key); hear(g.key); }}>
              <b>{t(g.label)}</b><i className="mp-play" aria-hidden="true">{playing >= 0 ? <svg viewBox="0 0 16 16"><path d="M4 3h3v10H4zM9 3h3v10H9z" /></svg> : <svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z" /></svg>}</i>
              <span className="mp-w" aria-hidden="true">{(WAVES[g.key] || []).map((h, i, l) => <i key={i} className={playing >= 0 && i / l.length <= playing ? "p" : undefined} style={{ height: `${Math.max(10, h)}%` }} />)}</span>
            </button>
          );
        })}</div>
        {ownSong ? null : (<>
          <input className="mp-beat" value={beat} maxLength={300} onChange={(e) => onBeat(e.target.value)} aria-label={t("Describe your beat")} placeholder={t("Or describe your beat: slow piano, heavy drums, a choir")} />
          {styles}{langs}
        </>)}
      </section>
      <section className="mp-sec mp-rows">
        <h2>{t("Make it yours")}</h2>
        {rows.map((r) => (
          <div key={r.key} className={`mp-row${row === r.key ? " is-open" : ""}`} data-row={r.key}>
            <button type="button" aria-expanded={row === r.key} onClick={() => setRow((v) => (v === r.key ? "" : r.key))}><span>{r.title}</span><b>{r.now}</b><i aria-hidden="true">›</i></button>
            {row === r.key ? <div className="mp-row-body">{r.body}</div> : null}
          </div>
        ))}
      </section>
      <section className="mp-sec mp-len"><h2>{t("How long?")}</h2>{house.length}</section>
      <div className="mp-bar"><button type="button" className="mp-go" onClick={start}><span>{startLabel}</span><small>{free}</small></button></div>
      {house.films}
    </section>
    {house.sheet}
  </>);
}

/** the stage: the place's clip over its own first frame, which is all there is where nothing may move */
function Scene({ k, live, className }: { k: string; live: boolean; className: string }) {
  return (<>
    <img className={className} src={pic(k)} alt="" decoding="async" />
    {live && !STILL.includes(k) ? <video className={className} src={clip(k)} poster={pic(k)} muted loop playsInline autoPlay preload="auto" aria-hidden="true" ref={(v) => { if (v) { v.muted = true; v.play().catch(() => {}); } }} onError={(e) => { e.currentTarget.style.display = "none"; }} /> : null}
  </>);
}
/** a place: its picture, and its clip while it is looked at or picked */
function PlaceCard({ k, label, on, calm, onPick }: { k: string; label: string; on: boolean; calm: boolean; onPick: () => void }) {
  const [hot, setHot] = useState(false);
  return (
    <button type="button" className="mp-pl" data-place={k} aria-pressed={on} onClick={onPick} onPointerEnter={(e) => { if (e.pointerType !== "touch") setHot(true); }} onPointerLeave={() => setHot(false)}>
      <img src={pic(k)} alt="" loading="lazy" decoding="async" onError={hide} />
      {(hot || on) && !calm && !STILL.includes(k) ? <video src={clip(k)} muted loop playsInline autoPlay aria-hidden="true" ref={(v) => { if (v) { v.muted = true; v.play().catch(() => {}); } }} onError={(e) => { e.currentTarget.style.display = "none"; }} /> : null}
      <span>{label}</span>
    </button>
  );
}

/** (the Music room draws its sound and place cards from the same pictures: MusicKit.tsx) */
export const MUSIC_PIC = pic;
export const MUSIC_SCENE = SCENE;

const MUSIC_PAGE_CSS = `
.fh.is-v2.is-mvpage{--g:#0C7A46;--ink:#14201A;--mut:#56625B;--paper:#FAF7F0;--mpl:#E2DCCD;--gold:#F0C23B;display:block;margin:0;border-radius:20px;overflow:clip;color:var(--ink);background:var(--paper);font:400 15px/1.5 Poppins,system-ui,sans-serif;box-shadow:0 0 0 1px rgba(20,32,26,.1);}
.is-mvpage .mp-stage{position:relative;overflow:hidden;height:min(52svh,440px);min-height:300px;background:#0a0d0b;color:#fff;}
.is-mvpage .mp-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 22%;}
.is-mvpage .mp-bg.is-in{animation:mpIn .6s ease both;}@keyframes mpIn{from{opacity:0}}
.is-mvpage .mp-stage::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(5,8,6,.42),transparent 22%,transparent 52%,rgba(5,8,6,.86));}
.is-mvpage .mp-back{position:absolute;z-index:3;left:14px;top:14px;display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 16px 0 13px;border-radius:99px;font-weight:600;font-size:14px;color:#fff;background:rgba(6,10,8,.5);}
.is-mvpage .mp-credit{position:absolute;z-index:3;left:20px;right:20px;bottom:18px;}
.is-mvpage .mp-credit b{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;padding-bottom:.06em;font-weight:700;font-size:clamp(36px,10vw,58px);line-height:1;letter-spacing:-.04em;text-wrap:balance;}
.is-mvpage .mp-credit span{display:block;margin-top:8px;font-weight:500;font-size:16px;line-height:1.35;}
.fh.is-v2.is-mvpage .mp-room{display:block;min-height:0;padding:26px 18px 0;border-radius:0;box-shadow:none;background:var(--paper);animation:none;}
.fh.is-v2.is-mvpage .mp-room::before,.fh.is-v2.is-mvpage .mp-room::after{display:none;}
.is-mvpage .mp-sec{scroll-margin-top:18px;}.is-mvpage .mp-sec+.mp-sec{margin-top:42px;}
.is-mvpage .mp-sec h2{margin:0 0 13px;font-weight:600;font-size:22px;line-height:1.15;letter-spacing:-.025em;color:var(--ink);}
.is-mvpage .mp-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:14px;}
.is-mvpage .mp-link,.is-mvpage .mp-more{min-height:44px;font-weight:600;font-size:14px;color:var(--g);text-decoration:underline;text-decoration-color:rgba(12,122,70,.35);text-underline-offset:4px;}
.is-mvpage .mp-link{margin:-12px 0;text-align:end;}.is-mvpage .mp-more{margin-top:8px;}
.is-mvpage .mp-say{display:block;width:100%;min-height:112px;margin:0;padding:15px 17px;border:1.5px solid var(--ink);border-radius:18px;outline:0;resize:vertical;background:#fff;color:var(--ink);font:500 18px/1.4 Poppins,system-ui,sans-serif;letter-spacing:-.01em;field-sizing:content;max-height:340px;}
.is-mvpage .mp-say.is-lyrics{font-size:16px;line-height:1.6;letter-spacing:0;}
.is-mvpage .mp-say::placeholder,.is-mvpage .mp-beat::placeholder{color:#6F7A73;opacity:1;}
.is-mvpage .mp-say:focus,.is-mvpage .mp-beat:focus{border-color:var(--g);box-shadow:0 0 0 3px rgba(12,122,70,.16);}
.is-mvpage .mp-say.is-missing{border-color:#B3261E;}
.is-mvpage .mp-note{margin:9px 2px 0;font-size:14px;color:var(--mut);}.is-mvpage .mp-note.is-missing{font-weight:600;color:#B3261E;}
.is-mvpage .mp-try{display:flex;flex-wrap:wrap;gap:0 18px;margin-top:6px;}
.is-mvpage .mp-try button{min-height:44px;font-weight:500;font-size:14px;line-height:1.35;color:var(--mut);text-decoration:underline;text-decoration-color:#CFC8B6;text-underline-offset:4px;}
.is-mvpage .mp-try button:hover{color:var(--ink);}
.is-mvpage .mp-got{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;margin-top:12px;border:1px solid var(--mpl);border-radius:16px;overflow:hidden;background:var(--mpl);}
.is-mvpage .mp-got button{min-height:66px;padding:11px 15px;background:#fff;display:flex;flex-direction:column;justify-content:flex-start;}
.is-mvpage .mp-got small{font-size:12.5px;color:var(--mut);}
.is-mvpage .mp-got b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:600;font-size:15px;line-height:1.3;animation:mpNew .5s ease;}@keyframes mpNew{from{color:var(--g);transform:translateY(4px);opacity:.2}}
.is-mvpage .mp-cast{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}
.is-mvpage .mp-st{position:relative;aspect-ratio:3/4;border-radius:16px;overflow:hidden;background:#E9E4D7;color:#fff;}
.is-mvpage .mp-st img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 10%;transition:transform .6s cubic-bezier(.2,.7,.2,1);}
.is-mvpage .mp-st span,.is-mvpage .mp-pl>span{position:absolute;inset:auto 0 0;padding:34px 12px 10px;background:linear-gradient(transparent,rgba(0,0,0,.78));font-weight:600;font-size:16px;line-height:1.2;color:#fff;}
.is-mvpage .mp-st em{display:block;font-style:normal;font-weight:500;font-size:13px;}
.is-mvpage .mp-st.is-no{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px;text-align:center;color:var(--ink);background:none;border:1.5px dashed #A9A695;}
.is-mvpage .mp-st.is-no i{font-style:normal;font-weight:400;font-size:32px;line-height:1;color:var(--g);}.is-mvpage .mp-st.is-no b{font-weight:600;font-size:14.5px;line-height:1.25;}.is-mvpage .mp-st.is-no small{font-size:12.5px;color:var(--mut);}
.is-mvpage .mp-st.is-open,.is-mvpage .mp-pl[aria-pressed=true],.is-mvpage .mp-sg[aria-pressed=true]{box-shadow:0 0 0 3px var(--paper),0 0 0 6px var(--g);}
.fh.is-v2.is-mvpage .mp-pick{margin:0;padding:0;border:0;}
.is-mvpage .mp-where{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}
.is-mvpage .mp-pl{position:relative;aspect-ratio:4/5;border-radius:16px;overflow:hidden;color:#fff;background:#1a1f1c;}
.is-mvpage .mp-pl img,.is-mvpage .mp-pl video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%;}
.is-mvpage .mp-pl.is-own{display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:15px;background:var(--ink);}
.is-mvpage .mp-pl.is-any{background:var(--g);}
.is-mvpage .mp-pl.is-own b{font-weight:600;font-size:19px;line-height:1.2;letter-spacing:-.02em;}.is-mvpage .mp-pl.is-own small{font-size:13.5px;line-height:1.35;color:#E3ECE6;}
.is-mvpage .mp-beat{display:block;width:100%;min-height:54px;margin-top:12px;padding:0 16px;border:1px solid #CFC8B6;border-radius:14px;outline:0;background:#fff;color:var(--ink);font:400 16px/1.4 Poppins,system-ui,sans-serif;}
.is-mvpage textarea.mp-beat{padding:13px 16px;resize:vertical;}
.is-mvpage .mp-sgs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px;}
.is-mvpage .mp-sg{position:relative;height:104px;border-radius:14px;padding:11px 13px;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;overflow:hidden;background:#151B18;color:#fff;}
.is-mvpage .mp-sg b{display:block;padding-inline-end:22px;font-weight:600;font-size:14.5px;line-height:1.2;}
.is-mvpage .mp-play{position:absolute;right:11px;top:11px;}.is-mvpage .mp-play svg{display:block;width:15px;height:15px;fill:var(--gold);}
.is-mvpage .mp-w{position:absolute;left:13px;right:13px;bottom:11px;height:28px;display:flex;align-items:center;gap:2px;}
.is-mvpage .mp-w i{flex:1;border-radius:2px;background:rgba(255,255,255,.36);}.is-mvpage .mp-w i.p{background:var(--gold);}
.is-mvpage .mp-row{border-top:1px solid var(--mpl);}.is-mvpage .mp-row:last-child{border-bottom:1px solid var(--mpl);}
.is-mvpage .mp-row>button{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;font-size:16px;}
.is-mvpage .mp-row>button span{flex:none;font-weight:500;}.is-mvpage .mp-row>button b{flex:1;min-width:0;text-align:end;font-weight:600;font-size:15px;color:var(--g);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.is-mvpage .mp-row>button i{flex:none;font-style:normal;font-size:22px;line-height:1;color:var(--mut);transition:rotate .2s;}.is-mvpage .mp-row.is-open>button i{rotate:90deg;}
.is-mvpage .mp-row-body{padding:0 0 20px;}
.fh.is-v2.is-mvpage .mp-row-body .hv-sec-extras,.fh.is-v2.is-mvpage .mp-row-body .hv-verse{margin:0;padding:0;border:0;}
.fh.is-v2.is-mvpage .mp-row-body .hv-spots{margin-top:0;}
.fh.is-v2.is-mvpage .hv-songsrc{margin-top:0;}
.fh.is-v2.is-mvpage .hv-spot{min-height:40px;}
.fh.is-v2.is-mvpage .mp-sec>.hv-spots,.fh.is-v2.is-mvpage .mp-sec>div>.hv-spots{margin-top:22px;gap:8px;}.fh.is-v2.is-mvpage .hv-spots-h{font-size:14px;font-weight:600;color:var(--ink);margin-bottom:2px;}
/* the cast picker, in this page's own paper (it was the room's dark tray) */
.fh.is-v2.is-mvpage .fh-tray .fr-tray{background:transparent;box-shadow:none;}
@media(min-width:601px){.fh.is-v2.is-mvpage .fh-sec>.fh-tray{margin-top:14px;padding:16px 16px 14px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1px #DDD9CB;}.fh.is-v2.is-mvpage .fh-tray .hv-tray-top{display:flex;align-items:baseline;gap:10px;margin:0;}.fh.is-v2.is-mvpage .fh-tray .hv-tray-top b{font-size:17px;font-weight:600;}.fh.is-v2.is-mvpage .fh-tray .hv-tray-top small{font-size:13.5px;}.fh.is-v2.is-mvpage .fh-tray .fr-tray{padding:6px 0 0;}.fh.is-v2.is-mvpage .fh-tray .fr-tray-h b{font-size:14px;font-weight:500;}}
.fh.is-v2.is-mvpage .fk-len{--len-t:#0C7A46 !important;}
.fh.is-v2.is-mvpage .mp-len-use{display:block;margin:-6px 0 12px;font:400 14px/1.4 Poppins,system-ui,sans-serif;color:var(--mut);}
.is-mvpage .mp-bar{position:sticky;z-index:20;bottom:0;margin:30px -18px 0;padding:12px 18px calc(12px + env(safe-area-inset-bottom,0px));background:rgba(250,247,240,.92);backdrop-filter:blur(18px);border-top:1px solid var(--mpl);}
.is-mvpage .mp-go{display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;min-height:58px;padding:0 22px;border-radius:16px;background:var(--g);color:#fff;font-weight:600;font-size:18px;letter-spacing:-.01em;transition:background .15s;}
.is-mvpage .mp-go small{font-weight:400;font-size:13.5px;letter-spacing:0;text-align:end;}.is-mvpage .mp-go:hover{background:#0A6A3D;}
.fh.is-mvpage button.mp-go,.fh.is-mvpage button.mp-pl,.fh.is-mvpage button.mp-sg,.fh.is-mvpage .mp-st:not(.is-no){color:#fff;}
.fh.is-v2.is-mvpage .mp-go{background:#0C7A46;}.fh.is-v2.is-mvpage .mp-sg{background:#151B18;padding:11px 13px;}.fh.is-v2.is-mvpage .mp-pl{background:#1a1f1c;}.fh.is-v2.is-mvpage .mp-pl.is-own{background:#14201A;padding:15px;}.fh.is-v2.is-mvpage .mp-pl.is-any{background:#0C7A46;}
.fh.is-v2.is-mvpage .mp-got button{background:#fff;padding:11px 15px;}.fh.is-v2.is-mvpage .mp-st.is-no{border:1.5px dashed #A9A695;padding:8px;text-align:center;}.fh.is-v2.is-mvpage .mp-go{padding:0 22px;}
.fh.is-mvpage button:focus-visible,.fh.is-mvpage a:focus-visible{outline:2px solid #0C7A46;outline-offset:3px;}
.is-mvpage .hv-films{margin-top:34px;padding-bottom:28px;}
@media(hover:hover){.is-mvpage .mp-st:hover img{transform:scale(1.03);}}
@media(max-width:760px){.is-mvpage .mp-stage{height:min(35svh,290px);min-height:230px;}.is-mvpage .mp-stage .mp-bg{object-position:50% 42%;}.is-mvpage .mp-stage .mp-bg.at-high{object-position:50% 14%;}.is-mvpage .mp-stage .mp-bg.at-low{object-position:50% 48%;}.is-mvpage .mp-stage .mp-credit{bottom:14px;}.is-mvpage .mp-stage .mp-credit b{font-size:27px;}.is-mvpage .mp-bar{bottom:calc(86px + env(safe-area-inset-bottom,0px));padding-bottom:10px;border-bottom:1px solid var(--mpl);}/* (the helper cat is not on a phone: no gap is kept for it) */.is-mvpage .mp-room{padding-bottom:8px;}}
@media(max-width:480px){.is-mvpage .mp-h{column-gap:8px;}.is-mvpage .mp-h h2{font-size:20px;}.is-mvpage .mp-link{font-size:13.5px;}.is-mvpage .mp-go{justify-content:center;}.is-mvpage .mp-go small{display:none;}}
@media(min-width:620px) and (max-width:1023px){.is-mvpage .mp-where,.is-mvpage .mp-sgs{grid-template-columns:repeat(4,minmax(0,1fr));}.is-mvpage .mp-got{grid-template-columns:repeat(4,minmax(0,1fr));}}
@media(min-width:1024px){
.fh.is-v2.is-mvpage{display:grid;column-gap:0;grid-template-columns:minmax(0,40%) minmax(0,1fr);align-items:start;overflow:visible;}
.is-mvpage .mp-stage{position:sticky;top:0;height:calc(100dvh - 16px);min-height:480px;border-radius:20px 0 0 20px;}
.is-mvpage .mp-credit{left:30px;right:30px;bottom:30px;}.is-mvpage .mp-credit b{font-size:clamp(42px,4.4vw,62px);}.is-mvpage .mp-credit span{font-size:18px;}
.fh.is-v2.is-mvpage .mp-room{grid-column:2;grid-row:1;padding:30px 36px 0;border-radius:0 20px 20px 0;}
.is-mvpage .mp-got{grid-template-columns:repeat(4,minmax(0,1fr));}.is-mvpage .mp-where,.is-mvpage .mp-sgs{grid-template-columns:repeat(4,minmax(0,1fr));}
.is-mvpage .mp-bar{margin-inline:-36px;padding-inline:36px;}.wb:has(.mm-fab) .is-mvpage .mp-bar{padding-inline-end:104px;}
.is-mvpage .mp-say{min-height:96px;}.is-mvpage .mp-cast{max-width:560px;}
}
@media(prefers-reduced-motion:reduce){.is-mvpage *{animation:none !important;transition:none !important;}}
`;
