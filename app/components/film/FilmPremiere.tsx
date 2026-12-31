/* THE PREMIERE — the Movie Maker's lobby as the owner picked it (2026-12-21, mock-up N, public/_preview-movie-lander-n.html:
 * "i like it, run it"; then "only the main case moves with mouse… maybe others do also but 90% less").
 *
 *   Movies       one green screening room: "Let's make a <Genre> Series", the genres as 3D DVD cases on a turning wall
 *                (their covers are each genre's own hall picture), a bar naming every genre with "1 / 11", a projector
 *                beam with dust, and the room glowing in the picked case's colours. The front case leans toward the mouse;
 *                the rest lean a tenth as much. With no mouse (a phone) the cases sway a little on their own.
 *   Only on EasyMode   the rooms that are not a genre (Anime, Kids, Music) as three big tiles with a moving shine.
 *   Quick clips  one line → a 5–10 second clip: the page's own Short (film-shorts.ts), where the page offers it.
 *
 * NOTHING IS MADE OR SPENT HERE but what Quick clips' own button asks the page for. Every other tap is the page's
 * (onOpen: a room's key). Class prefix fp-. */

import { useEffect, useRef, useState } from "react";
import { HELPURR_CSS } from "./HelpurrBar";
import { Turntable } from "./HorrorHallV2";
import { stockSpin } from "../../lib/presenter-kits";

/** one of the cast standing in the hub: drifts a little, turns round once on hover or tap (HorrorHallV2 → Turntable) */
function HubFigure({ id, wait, calm }: { id: string; wait: number; calm: boolean }) {
  const spin = stockSpin(id);
  return spin ? <Turntable spin={spin} name="" start={0} wait={wait} calm={calm} look="file" /> : null;
}

/** the director Helpurr, blinking now and then (the Studio's ArtistMascot, with the film cat) */
/** The cat and its tip box under the Movie Maker home's cards. Off since 2026-12-30 (the owner: "too much filler … remove it for now"). */
const HOME_TIP: boolean = false;
function HelpurrPet() {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    let a = 0, b = 0, alive = true;
    const loop = () => { a = window.setTimeout(() => { if (!alive) return; setBlink(true); b = window.setTimeout(() => { if (alive) { setBlink(false); loop(); } }, 150); }, 2600 + Math.random() * 3400); };
    loop();
    return () => { alive = false; window.clearTimeout(a); window.clearTimeout(b); };
  }, []);
  return <span className="fp-tipp" aria-hidden="true"><img src={blink ? "/helpurr-film-blink.png?v=1" : "/helpurr-film.png?v=1"} alt="" /></span>;
}
import type { CSSProperties, MouseEvent, PointerEvent, ReactNode } from "react";
import type { FilmRoom as Room } from "../../lib/film-rooms";
import { MUSIC_VIDEO_LOOP, MUSIC_VIDEO_STILL } from "../../lib/dont-know";
import { TELL_COVER_CSS, TellRail } from "./TellCovers";
import { MEME_CSS, MemeBanner } from "./MemeStage";
import { QUICK_ROOM, SHORT_ROOMS, SHORT_SECONDS } from "../../lib/film-shorts";

type T = (source: string, params?: Record<string, string | number>) => string;

/** Quick clips: the page's Short maker, handed in only where the page offers it. */
export type PremiereShorts = {
  busy: boolean;
  ok?: boolean;
  error?: string | null;
  /** what one clip of `seconds` comes to, as the page says it */
  costOf: (seconds: number) => string;
  submit: (a: { idea: string; room: string; seconds: number; aspect: "9:16" | "16:9" }) => void;
  /** the job the last tap started; the phone watches it and plays the clip when it lands */
  jobId?: string | null;
};

const plainTap = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
const hide = (e: { currentTarget: HTMLImageElement }) => { e.currentTarget.style.visibility = "hidden"; };
/** example loops that exist under /landing (film-loop-<media>.mp4) */
const LOOPS = ["horror", "horrorstory", "testmovie", "moral", "moralstory", "kidstv", "kidsmusicvideo", "musicvideo", "lyricvideo", "shortstory",
  "horror2", "thriller", "comedy", "romance", "mystery", "scifi", "action", "fantasy"];
/** the moving loop a case plays when it is the one picked: its media's own, else its genre's */
const loopOf = (r: Room): string | null => { if (r.key === "music") return MUSIC_VIDEO_LOOP; const m = r.key === "horror" ? "horror2" : r.media || ""; const k = LOOPS.includes(m) ? m : LOOPS.includes(m.replace(/story$/, "")) ? m.replace(/story$/, "") : LOOPS.includes(r.key) ? r.key : null; return k ? `/landing/film-loop-${k}-tall.mp4?v=8` : null; };
const GLOW: Readonly<Record<string, string>> = {
  horror: "rgba(120,255,190,.55)", thriller: "rgba(120,180,255,.6)", drama: "rgba(255,190,120,.6)", comedy: "rgba(255,230,120,.7)",
  romance: "rgba(255,140,170,.65)", mystery: "rgba(170,255,140,.55)", scifi: "rgba(120,230,255,.7)", action: "rgba(255,150,80,.7)",
  fantasy: "rgba(220,170,255,.65)", moral: "rgba(255,220,160,.6)",
};
const RATE: Readonly<Record<string, string>> = { horror: "R", thriller: "PG-13", action: "PG-13" };
const hall = (key: string) => `/film-rooms/${key}-hall.jpg`;
/** a case cover: the genre poster still with its people in it (the owner, of the hall pictures: "im not a fan of the cases cover art") */
const COVER: Readonly<Record<string, string>> = { horror: "horror2", drama: "testmovie", anime: "animedream", kids: "kidstv", music: "lyricvideo" };
const poster = (r: Room) => { if (r.key === "music") return MUSIC_VIDEO_STILL; const m = COVER[r.key] || r.media; return m ? `/landing/film-still-${m}-tall.jpg?v=11` : r.img || hall(r.key); };
const wide = (r: Room) => { if (r.key === "music") return MUSIC_VIDEO_STILL; const m = COVER[r.key] || r.media; return m ? `/landing/film-still-${m}.jpg?v=11` : r.img || hall(r.key); };
/** who stands in the hub, per genre — stock cast only, the Presenters line-up's own cutouts (public/kits/<id>/s00.webp),
 *  back to front as [id, height as a share of the tallest]; the second is the one in front */
type Star = readonly [id: string, h: number];
const STARS: Readonly<Record<string, readonly Star[]>> = {
  horror: [["raj", 0.94], ["mei", 0.92], ["keeper", 1.04], ["mary", 1]],
  drama: [["omar", 1], ["valentina", 0.95], ["desmond", 0.98], ["ingrid", 0.92]],
  comedy: [["gus", 0.97], ["rosa", 0.9], ["pip", 0.6], ["cole", 1]],
  thriller: [["marquis", 1], ["hana", 0.92], ["andres", 0.98], ["neighbour", 1]],
  romance: [["andres", 1], ["valentina", 0.94], ["marquis", 1], ["aditi", 0.91]],
  fantasy: [["ingrid", 0.94], ["ash", 0.96], ["monster", 0.98], ["howl", 1.04]],
  scifi: [["ravi", 0.97], ["lin", 0.91], ["mothman", 1.05], ["tunde", 1]],
  action: [["tunde", 1], ["isla", 0.93], ["omar", 0.99], ["keiko", 0.91]],
  mystery: [["desmond", 0.99], ["fatima", 0.92], ["crook", 0.97], ["esther", 0.9]],
  moral: [["esther", 0.91], ["raj", 0.96], ["rosa", 0.9], ["omar", 1]],
};
const starsOf = (key: string | null | undefined): readonly Star[] => STARS[key || ""] || [["omar", 1], ["mei", 0.92], ["pip", 0.6], ["keeper", 1.04]];
// (the English word's own article: a translated name picks none — "a" and "an" have the same translation)
const an = (word: string) => (/^[aeiou]/i.test(word) ? "an" : "a");

type Item = { kind: "room"; room: Room } | { kind: "idea" };
/** THE QUICK CLIP IS OFF THE MOVIE MAKER'S FRONT (the owner, 2026-12-29: "Quick clips can go and we can use the page frontage to insert
 *  the cards for Music Video kids cartoon and Anime makers" — then: "Don't delete quick clips because it's cool, but it's also something
 *  creator does"). Its code stays whole; this one switch puts it back. */
export const QUICK_ON_HOME: boolean = false;
/** his order, in his words: "Music Video kids cartoon and Anime" */
const SIDE_ORDER = ["music", "kids", "anime"];
export function FilmPremiere({ rooms, ring, framed, stillOf, onOpen, dontKnow, shorts, episodes, tell, onMeme, t }: {
  /** Meme Stories (2026-12-23): opens their maker */
  onMeme?: (() => void) | null;
  rooms: ReadonlyArray<Room>;
  /** the app runs dark: the lobby stands on a cream panel of its own */
  framed?: boolean;
  ring?: string | null;
  stillOf: (media: string) => string;
  onOpen: (key: string, way?: string) => void;
  dontKnow?: { onOpen: () => void } | null;
  shorts?: PremiereShorts | null;
  /** the member's "Create the next episode" cards (the page's own), shown under the hub */
  episodes?: ReactNode;
  /** Narrated's covers, and where they lead */
  tell?: { rate: number; onPick: (key: string) => void; onAll: () => void } | null;
  t: T;
}) {
  const genres = rooms.filter((r) => r.kind === "genre");
  const trio = rooms.filter((r) => r.kind !== "genre");
  const items: Item[] = [...genres.map((room) => ({ kind: "room" as const, room })), ...(dontKnow ? [{ kind: "idea" as const }] : [])];
  const start = Math.max(0, genres.findIndex((r) => r.key === ring));
  const [cur, setCur] = useState(start);
  const [narrow, setNarrow] = useState(false);
  const [watch, setWatch] = useState<string | null>(null);
  // Helpurr's advice turns over every few seconds; a new genre brings him back to it
  const [tip, setTip] = useState(0);
  useEffect(() => { setTip(0); }, [cur]);
  useEffect(() => { if (!HOME_TIP) return; const id = window.setInterval(() => setTip((x) => x + 1), 8000); return () => window.clearInterval(id); }, [cur, tip]);
  const premRef = useRef<HTMLElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const dustRef = useRef<HTMLCanvasElement>(null);
  const n = items.length;
  const [narrowMotion, setNarrowMotion] = useState(false);
  useEffect(() => { setNarrowMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const at = items[Math.min(cur, n - 1)];
  const go = (i: number) => setCur(((i % n) + n) % n);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const set = () => setNarrow(mq.matches);
    set(); mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  // the picked genre's name stays in view in the bar
  useEffect(() => {
    const rail = railRef.current, b = rail?.children[cur] as HTMLElement | undefined;
    if (rail && b) rail.scrollTo({ left: b.offsetLeft - rail.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" });
  }, [cur]);
  // the cases follow the mouse anywhere on the page; with none (a phone) they sway on their own
  useEffect(() => {
    const flow = flowRef.current;
    if (!flow || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = 0, raf = 0;
    const set = (x: number, y: number) => {
      flow.style.setProperty("--tx", `${x.toFixed(2)}deg`); flow.style.setProperty("--ty", `${y.toFixed(2)}deg`);
    };
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      last = performance.now();
      const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      set(x * 64, -y * 34);
      flow.style.setProperty("--sx", `${(-x * 30).toFixed(1)}%`); flow.style.setProperty("--sy", `${(-y * 20).toFixed(1)}%`);
    };
    // (the owner: "the tapes no longer need to track click, subtle shift naturally") — the picked case only sways, on its own
    void move; void last;
    // (2026-12-21) the wide cards do not sway: repainting the hub every frame froze the page
    void set; void raf;
    return undefined;
  }, []);
  // dust in the projector beam
  useEffect(() => {
    const cv = dustRef.current, prem = premRef.current;
    if (!cv || !prem || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cx = cv.getContext("2d");
    if (!cx) return;
    let raf = 0;
    let P: { x: number; y: number; r: number; v: number; o: number }[] = [];
    const size = () => {
      const d = window.devicePixelRatio || 1;
      cv.width = prem.clientWidth * d; cv.height = prem.clientHeight * d;
      P = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2.2 + 0.6, v: Math.random() * 0.00025 + 0.00008, o: Math.random() * 0.6 + 0.2 }));
    };
    const tick = () => {
      if (document.hidden) { raf = requestAnimationFrame(tick); return; }
      const d = window.devicePixelRatio || 1;
      cx.clearRect(0, 0, cv.width, cv.height);
      for (const p of P) {
        p.y -= p.v; p.x += Math.sin((p.y + p.r) * 20) * 0.0003; if (p.y < 0) p.y = 1;
        const bx = 0.5 + (p.x - 0.5) * (0.12 + p.y * 0.88);
        const inBeam = Math.abs(p.x - 0.5) < 0.12 + p.y * 0.25;
        cx.globalAlpha = p.o * (inBeam ? 0.9 : 0.5); cx.fillStyle = p.r > 1.9 ? "#0C7A46" : "#C99A2E";
        cx.beginPath(); cx.arc(bx * cv.width, p.y * cv.height, p.r * d, 0, 7); cx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    size(); window.addEventListener("resize", size); raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener("resize", size); cancelAnimationFrame(raf); };
  }, []);

  // a swipe on the wall turns it
  const sx = useRef<number | null>(null);
  const down = (e: PointerEvent) => { sx.current = e.clientX; };
  const up = (e: PointerEvent) => { if (sx.current === null) return; const d = e.clientX - sx.current; sx.current = null; swiped.current = Math.abs(d) > 40; if (swiped.current) go(cur + (d < 0 ? 1 : -1)); };
  // (a swipe that ends on a card is not also a tap on it)
  const swiped = useRef(false);
  // the room tilts a little toward the mouse

  const room = at?.kind === "room" ? at.room : null;
  const name = room ? t(room.name) : "";
  const loop = room ? loopOf(room) : null;
  const open = () => { if (room) onOpen(room.key, "acted"); else dontKnow?.onOpen(); };
  // QUICK CLIPS
  const [idea, setIdea] = useState("");
  const [secs, setSecs] = useState<number>(SHORT_SECONDS.min);
  const [aspect, setAspect] = useState<"9:16" | "16:9">("9:16");
  const clipRoom = QUICK_ROOM; // neutral, never the picked genre
  // THE PHONE: idle → filming (watching the job) → playing; "send to Archive" frees it while the job carries on
  const [shot, setShot] = useState<{ job: string; url?: string; err?: string; t0: number } | null>(null);
  const [tick, setTick] = useState(0);
  const sentRef = useRef<string | null>(null);
  useEffect(() => { const j = shorts?.jobId; if (j && j !== sentRef.current) { sentRef.current = j; setShot({ job: j, t0: Date.now() }); } }, [shorts?.jobId]);
  useEffect(() => {
    if (!shot || shot.url || shot.err) return;
    let alive = true;
    const look = async () => {
      try {
        const fd = new FormData(); fd.append("intent", "shortStatus"); fd.append("jobId", shot.job);
        const r = await fetch("/web/film?_data=routes%2Fweb.film", { method: "POST", body: fd, credentials: "include" });
        const j = (await r.json()) as { done?: boolean; url?: string; failed?: boolean; error?: string; gone?: boolean };
        if (!alive) return;
        if (j.done && j.url) setShot((x) => (x && x.job === shot.job ? { ...x, url: j.url } : x));
        else if (j.failed || j.gone) setShot((x) => (x && x.job === shot.job ? { ...x, err: j.error || t("It didn't finish — your tokens were refunded.") } : x));
      } catch { /* try again next beat */ }
    };
    const id = window.setInterval(() => { setTick((x) => x + 1); void look(); }, 6000);
    return () => { alive = false; window.clearInterval(id); };
  }, [shot?.job, shot?.url, shot?.err]);
  const filming = !!shot && !shot.url && !shot.err;
  const pct = shot ? Math.min(95, ((Date.now() - shot.t0) / 1000 / 240) * 100) : 0;
  void tick;
  const freePhone = () => { setShot(null); setIdea(""); };
  const tries = [t("Rain on a neon street, Tokyo, 2am"), t("A cat knocks a cup off a table"), t("Drone over a misty pine forest")];

  const sayGenre = room ? t("Pick a genre, tap Start, and I'll help you write your {g} series.", { g: name.toLowerCase() }) : t("Not sure? Tap it and I'll pitch you three ideas.");
  const tips = [
    sayGenre,
    QUICK_ON_HOME && shorts && !narrow ? t("In a hurry? Type one sentence on the right and I'll shoot you a quick clip.") : t("Use the arrows, or tap any card, to flip through them."),
    t("Anime, Kids and Music Video are only made here. Find them under “Only on EasyMode”."),
    episodes ? t("Started a series already? Your next episode is waiting further down.") : t("Every series gets episodes. Start one and come back for the next."),
    t("Want a narrator instead of actors? Look under the movies."),
  ];
  const say = tips[tip % tips.length];
  const hub = (
      <section ref={premRef} className="fp-prem" aria-label={t("Movies")}>
        <div className="fp-amb" style={{ backgroundImage: room ? `url(${poster(room)})` : "linear-gradient(#12A85E,#0b5a36)" }} />
        <div className="fp-amb2" /><div className="fp-beam" /><div className="fp-lamp" />
        <canvas ref={dustRef} className="fp-dust" aria-hidden="true" />
        <div className="fp-top">
          <div>
            {/* THE TWO WAYS, EACH SAID PLAINLY AT ITS OWN HEAD (the owner, 2026-12-22: "now that there is a narrated here also Needs to be
                wording Segragation and brief description … intelligent and clear"): acted here, narrated below (TellRail) */}
            <span className="mm-way"><b>{t("Acted films")}</b><span>{t("Our cast plays your story. They talk, move and react.")}</span></span>
            <span className="fp-lc">{room ? (an(name) === "an" ? t("Let's make an") : t("Let's make a")) : t("Let me pitch you")}</span>
            <b key={cur} className="fp-gt">{room ? <>{name} <em>{t("Series")}</em></> : <>{t("Three")} <em>{t("Ideas")}</em></>}</b>
            <p className="fp-gl">{room ? t(room.line) : t("Pick one, and we make it")}</p>
          </div>
          <div className="fp-acts">
            <a className="fp-btn is-main" href={room ? `/web/film?room=${room.key}` : "/web/ideas"}
              onClick={(e) => { if (!plainTap(e)) return; e.preventDefault(); open(); }}>
              {room ? t(an(name) === "an" ? "Start an {g} series" : "Start a {g} series", { g: name.toLowerCase() }) : t("Pitch me three")}
            </a>
            {loop ? <button type="button" className="fp-btn" onClick={() => setWatch(loop)}><span aria-hidden="true">{"\u25B6\uFE0E"}</span> {t("Watch an example")}</button> : null}
          </div>
        </div>

        <div className="fp-cast" key={room?.key || "idea"} aria-hidden="true">
          <span className="fp-rose" />
          {starsOf(room?.key).map(([id, h], k) => (
            <span key={id} className={`fp-act-p${k === 1 ? " is-lead" : ""}`} style={{ ["--h" as string]: h, ["--i" as string]: k } as CSSProperties}>
              <HubFigure id={id} wait={k * 1100} calm={narrowMotion} />
            </span>
          ))}
        </div>

        <div className="fp-stage">
        <div ref={flowRef} className="fp-flow" onPointerDown={down} onPointerUp={up}>
          {items.map((it, i) => {
            let o = ((i - cur) % n + n) % n; if (o > n / 2) o -= n;
            const a = Math.abs(o), W = narrow ? 210 : 340;
            const style: CSSProperties = {
              transform: `translateX(${o * W}px) scale(${o === 0 ? 1 : 0.78})`,
              zIndex: 100 - a, opacity: a > 2 ? 0 : 1, pointerEvents: a > 2 ? "none" : "auto", filter: o === 0 ? "none" : "brightness(.9) saturate(.85)",
            };
            const label = it.kind === "room" ? t(it.room.name) : t("Don't know");
            return (
              <button key={it.kind === "room" ? it.room.key : "idea"} type="button" className={`fp-pc${o === 0 ? " is-on" : ""}${it.kind === "idea" ? " is-idea" : ""}`}
                style={style} aria-label={label} aria-pressed={o === 0}
                onClick={() => { if (swiped.current) { swiped.current = false; return; } if (o === 0) open(); else go(i); }}>
                <span className="fp-tray">
                  {it.kind === "room" ? (
                    <span className="fp-cover" style={{ ["--glow" as string]: GLOW[it.room.key] || "rgba(231,200,121,.55)" } as CSSProperties}>
                      <img src={wide(it.room)} alt="" loading={a < 3 ? "eager" : "lazy"} decoding="async"
                        onError={(e) => { const im = e.currentTarget; const m = it.room.media; const k = Number(im.dataset.f || 0); im.dataset.f = String(k + 1);
                          if (k === 0) im.src = poster(it.room); else if (m && k < 2) im.src = stillOf(m); else hide(e); }} />
                      {o === 0 && loopOf(it.room) && !narrowMotion ? <video className={`fp-loop${it.room.key === "horror" ? " fp-cut" : ""}`} src={loopOf(it.room)!} autoPlay muted loop playsInline aria-hidden="true" onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 0) e.currentTarget.classList.add("is-live"); }} /> : null}
                      <span className="fp-ttl"><small>{an(it.room.name) === "an" ? t("Let's create an") : t("Let's create a")}</small>{label}</span>
                      <span className="fp-tl">{t(it.room.line)}</span>
                      <span className="fp-brand"><img src="/helpurr-head.png" alt="" />EASYMODE</span>
                      <span className="fp-rate">{RATE[it.room.key] || "PG"}</span>
                    </span>
                  ) : (
                      <span className="fp-cover fp-idea">
                        <span className="fp-wonder" aria-hidden="true"><i>?</i><i>?</i><i>?</i><img src="/helpurr-curious-a.png" alt="" /><img src="/helpurr-curious-b.png" alt="" /></span>
                        <span className="fp-ttl"><small>{t("Not sure yet?")}</small>{label}</span>
                        <span className="fp-tl">{t("Helpurr pitches you ideas")}</span>
                      </span>
                  )}
                </span>
                {/* the genre name trails under its own case */}
                <span className="fp-tag">{label}</span>
              </button>
            );
          })}
        </div>
        <button type="button" className="fp-arrow is-l" aria-label={t("Previous genre")} onClick={() => go(cur - 1)}>‹</button>
        <button type="button" className="fp-arrow is-r" aria-label={t("Next genre")} onClick={() => go(cur + 1)}>›</button>
        </div>
        {/* (where you are among them, right under the cards — his "minimalistically") */}
        <p className="fp-at" role="status"><span aria-hidden="true">{cur + 1} / {n}</span><span className="fp-sr">{t("{n} of {total}", { n: cur + 1, total: n })}</span></p>
        <div className="fp-floor" />
        {/* (the owner, 2026-12-30: "the helpurr cat tip in movie maker is adding too much filler and I'm not sure how really
            needed it is here. Go ahead and remove it for now" — HOME_TIP brings it back) */}
        {HOME_TIP && <div className="fp-guide" aria-live="polite">
          <div className="fp-tip">
            <HelpurrPet />
            <span className="fp-tipb">
              <span className="fp-tipt" key={say}>{say}</span>
              <span className="fp-tipn">
                <button type="button" onClick={() => setTip((x) => (x - 1 + tips.length) % tips.length)} aria-label={t("Previous tip")}>‹</button>
                <span>{(tip % tips.length) + 1}/{tips.length}</span>
                <button type="button" onClick={() => setTip((x) => (x + 1) % tips.length)} aria-label={t("Next tip")}>›</button>
              </span>
            </span>
          </div>
        </div>}
      </section>
  );

  const clips = QUICK_ON_HOME && shorts ? (
          <section className="fp-qc fp-qc2" aria-labelledby="fp-qh">
            <span className="fp-qrose" aria-hidden="true" />
            <div className="fp-qtop">
              <span className="fp-k"><i /> {t("One sentence")} · {t("5–10 seconds")}</span>
              <span className="fp-lc">{t("Let's make a")}</span>
              <b className="fp-qh" id="fp-qh">{t("Quick")} <em>{t("Clip")}</em></b>
              <p className="fp-qp">{t("No story, no cast. Say what happens and I'll shoot it.")}</p>
            </div>
            <div className="fp-phone">
              <span className="fp-notch" aria-hidden="true" />
              <div className="fp-screen">
                <div className="fp-pbar">
                  <span className="fp-rec" aria-hidden="true"><i /> {filming ? t("FILMING") : shot?.url ? t("SAVED") : t("READY")}</span>
                  <span className="fp-seg" role="group" aria-label={t("Length")}>
                    {[SHORT_SECONDS.min, SHORT_SECONDS.max].map((x) => <button key={x} type="button" disabled={!!shot} className={secs === x ? "is-on" : ""} onClick={() => setSecs(x)}>{x}s</button>)}
                  </span>
                </div>
                {/* the clip's own frame: full screen, or a band across it, the way it will play on a phone */}
                <div className={`fp-frame${aspect === "16:9" ? " is-wide" : ""}`}>
                  {shot?.url ? <video className="fp-clip" src={shot.url} autoPlay muted loop playsInline controls={false} />
                    : filming ? <span className="fp-fmsg"><b>{t("Filming…")}</b>{t("About 4 minutes. It plays right here, and it's saved to your Archive.")}<span className="fp-pgb"><i style={{ width: `${pct}%` }} /></span></span>
                    : shot?.err ? <span className="fp-fmsg"><b>{t("That one didn't work")}</b>{shot.err}</span>
                    : <span className="fp-fmsg"><b>{t("Your clip plays here")}</b>{t("Type one sentence below, then tap the red button.")}</span>}
                </div>
                <div className="fp-shape" role="group" aria-label={t("Shape")}>
                  <button type="button" disabled={!!shot} className={aspect === "9:16" ? "is-on" : ""} onClick={() => setAspect("9:16")}><i className="is-tall" aria-hidden="true" />{t("Full screen")}</button>
                  <button type="button" disabled={!!shot} className={aspect === "16:9" ? "is-on" : ""} onClick={() => setAspect("16:9")}><i className="is-wide" aria-hidden="true" />{t("Widescreen")}</button>
                </div>
                <div className="fp-pbot">
                  {shot ? (
                    <div className="fp-after">
                      {filming ? <a className="fp-pbtn" href="/web/archive" onClick={(e) => { e.preventDefault(); freePhone(); }}>{t("Send to Archive · make another")}</a>
                        : <button type="button" className="fp-pbtn" onClick={freePhone}>{t("Make another")}</button>}
                      {shot.url ? <a className="fp-plink" href="/web/archive">{t("Open the Archive")}</a> : null}
                    </div>
                  ) : (
                    <>
                      <label className="fp-sr" htmlFor="fp-qin">{t("What happens in your clip")}</label>
                      <textarea id="fp-qin" rows={2} maxLength={300} value={idea} onChange={(e) => setIdea(e.target.value)}
                        placeholder={t("What happens? One sentence…")} />
                      <div className="fp-tries">{tries.map((x) => <button key={x} type="button" onClick={() => setIdea(x)}>{x}</button>)}</div>
                      <button type="button" className="fp-shutter" disabled={shorts.busy || idea.trim().length < 8}
                        aria-label={shorts.busy ? t("Starting…") : t("Make the clip")}
                        onClick={() => shorts.submit({ idea: idea.trim(), room: clipRoom, seconds: secs, aspect })}><i /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
            <span className="fp-price">{shorts.costOf(secs)}</span>
            {shorts.error && !shot ? <p className="fp-qmsg is-err" role="alert">{shorts.error}</p> : null}
          </section>
  ) : null;

  // THE THREE MAKERS THAT ARE NOT A GENRE stand beside the stage, where the Quick clip stood: each a living card
  const side = !clips && trio.length ? (
    <aside className="fp-side" aria-label={t("Only on EasyMode")}>
      <span className="fp-side-h"><em aria-hidden="true">✦</em> {t("Only on EasyMode")}</span>
      {[...trio].sort((x, y) => SIDE_ORDER.indexOf(x.key) - SIDE_ORDER.indexOf(y.key)).map((r) => (
        <a key={r.key} className="fp-mk" href={`/web/film?room=${r.key}`} data-room={r.key}
          onClick={(e) => { if (!plainTap(e)) return; e.preventDefault(); onOpen(r.key); }}>
          <img src={wide(r)} alt="" loading="lazy" decoding="async" onError={(e) => { const im = e.currentTarget; if (!im.dataset.f) { im.dataset.f = "1"; im.src = hall(r.key); } else hide(e); }} />
          {loopOf(r) && !narrowMotion ? <video src={loopOf(r)!} autoPlay muted loop playsInline aria-hidden="true" /> : null}
          <span className="fp-mk-in"><small>{t(r.line)}</small><b>{t(r.name)}</b></span>
          <span className="fp-mk-go" aria-hidden="true">›</span>
        </a>
      ))}
    </aside>
  ) : null;

  return (
    <div className={`fp${framed ? " is-framed" : ""}`}>
      <style dangerouslySetInnerHTML={{ __html: FILM_PREMIERE_CSS + HELPURR_CSS + TELL_COVER_CSS }} />
      <header className="fp-head">
        <h1 className="fp-sr">{t("What are we making?")}</h1>
      </header>

      <div className={`fp-row${clips ? " has-clips" : side ? " has-side" : ""}`}>
        {hub}
        {side}
        {clips ? <span className="fp-or" aria-hidden="true">{t("or")}</span> : null}
        {clips}
      </div>

      {/* MEME STORIES first (the owner, 2026-12-23: "a viral styling also and needs focus on the apps main pages") */}
      {onMeme ? <><style dangerouslySetInnerHTML={{ __html: MEME_CSS }} /><MemeBanner t={t} /></> : null}

      {/* NARRATED: its own path (web.narrated.tsx), a section of its own the whole page wide — inside the hub's card it was cut off beside the
          Quick clip (the owner, 2026-12-22: "Narrated cuts off on desktop, needs to flow under the quick clips also") */}
      {tell ? <TellRail rate={tell.rate} onPick={tell.onPick} onAll={tell.onAll} t={t} /> : null}

      {trio.length && !side ? (
        <>
          <div className="fp-sh fp-sh-gold"><span className="fp-rule" aria-hidden="true" /><h2><em aria-hidden="true">✦</em> {t("Only on EasyMode")} <em aria-hidden="true">✦</em></h2><span className="fp-rule" aria-hidden="true" /></div>
          <section className="fp-trio" style={{ gridTemplateColumns: narrow ? undefined : `repeat(${trio.length},1fr)` }}>
            {trio.map((r) => (
              <a key={r.key} className="fp-holo" href={`/web/film?room=${r.key}`} data-room={r.key}
                onClick={(e) => { if (!plainTap(e)) return; e.preventDefault(); onOpen(r.key); }}>
                <img src={poster(r)} alt="" loading="lazy" decoding="async" onError={(e) => { const im = e.currentTarget; if (!im.dataset.f) { im.dataset.f = "1"; im.src = hall(r.key); } else hide(e); }} />
                <span className="fp-ribbon">✦ {t("Only on EasyMode")}</span>
                <span className="fp-in">
                  <span className="fp-k2">{t(r.line)}</span>
                  <b>{t(r.name)}</b>
                  <span className="fp-btn is-main">{t("Open")} {t(r.name)} <span aria-hidden="true">›</span></span>
                </span>
              </a>
            ))}
          </section>
        </>
      ) : null}

      {episodes ? <div className="fp-eps">{episodes}</div> : null}

      {watch ? (
        <div className="fp-watch" role="dialog" aria-modal="true" aria-label={t("Watch an example")} onClick={() => setWatch(null)}>
          <video src={watch} autoPlay controls playsInline onClick={(e) => e.stopPropagation()} />
          <button type="button" aria-label={t("Close")} onClick={() => setWatch(null)}>✕</button>
        </div>
      ) : null}
    </div>
  );
}

export const FILM_PREMIERE_CSS = `
.fp-row.has-side{grid-template-columns:minmax(0,1fr) 300px}
.fp-side{display:flex;flex-direction:column;gap:12px;min-width:0}
.fp-side-h{font:800 11.5px Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8A6A1C;text-align:center}.fp-side-h em{font-style:normal;color:#C9A03A}
.fp-mk{position:relative;flex:1 1 0;min-height:150px;display:block;border-radius:22px;overflow:hidden;isolation:isolate;color:#fff;text-decoration:none;background:#123524;
  box-shadow:0 0 0 1.5px rgba(201,160,58,.75),0 22px 34px -22px rgba(8,62,39,.8);transition:transform .2s,box-shadow .2s}
.fp-mk img,.fp-mk video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 28%;transition:transform .9s cubic-bezier(.2,.8,.2,1)}
.fp-mk::after{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(9,30,20,.05) 30%,rgba(9,30,20,.9))}
.fp-mk-in{position:absolute;z-index:2;inset:auto 54px 14px 16px;display:grid;gap:3px}
.fp-mk-in small{font:800 10.5px/1.25 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#F3D98C;text-shadow:0 1px 6px rgba(0,0,0,.7)}
.fp-mk-in b{font:900 25px/1 Poppins,sans-serif;letter-spacing:-.03em;text-shadow:0 3px 14px rgba(0,0,0,.5)}
.fp-mk-go{position:absolute;z-index:2;right:14px;bottom:14px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#FBF6E6;color:#0A5F38;font:900 20px/1 Poppins,sans-serif;padding-bottom:2px}
.fp-mk:focus-visible{outline:3px solid var(--goldhi);outline-offset:3px}
@media(hover:hover){.fp-mk:hover{transform:translateY(-3px);box-shadow:0 0 0 2px #E7C879,0 26px 38px -20px rgba(8,62,39,.9)}.fp-mk:hover img,.fp-mk:hover video{transform:scale(1.06)}}
@media (min-width:921px) and (max-width:1180px){.fp-row.has-side{grid-template-columns:minmax(0,1fr) 248px}.fp-row.has-side .fp-cast{transform:scale(.72);transform-origin:100% 0}.fp-row.has-side .fp-top{max-width:58%}.fp-mk-in b{font-size:22px}}
/* (A SHORT LAPTOP SCREEN — 12-29, the owner's is ~640 px tall: the third maker's card sat under the fold. The three share
   the height the window has, never less than their own minimum; a tall window leaves them as tall as the stage.) */
@media (min-width:921px){.fp-side{align-self:start;height:100%;max-height:max(520px,calc(100vh - 118px))}}
@media (max-width:920px){.fp-row.has-side{grid-template-columns:1fr}.fp-side{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.fp-side-h{grid-column:1/-1}.fp-mk{min-height:150px}.fp-mk-in{inset:auto 10px 10px 10px}.fp-mk-in small{display:none}.fp-mk-in b{font-size:17px}.fp-mk-go{display:none}}
@media (prefers-reduced-motion:reduce){.fp-mk,.fp-mk img,.fp-mk video{transition:none}}
.fp{--goldhi:#E7C879;--cream:#FBF6E6;--ink:#14201A;--ink2:#4A554E;--gold:#B08526;color:var(--ink);font-family:Inter,system-ui,sans-serif;padding:0 0 40px}
.fp *{box-sizing:border-box}
.fp.is-framed{background:#F4F1E6;border-radius:28px;padding:16px 16px 28px}
.fp-head{margin:14px 0 0}
.fp-head h1{font:900 clamp(30px,4.6vw,52px)/1.05 Poppins,sans-serif;letter-spacing:-.025em;margin:0 0 4px;color:var(--ink)}
.fp-head p{margin:0;color:var(--ink2);font-size:16px}
.fp-prem{position:relative;isolation:isolate;margin-top:22px;border-radius:30px;overflow:hidden;color:#fff;
  background:radial-gradient(120% 160% at 0% 0%,#3A8660 0%,#226043 42%,#0f3222 100%);box-shadow:0 50px 90px -40px rgba(8,62,39,.75),inset 0 0 0 1px rgba(255,255,255,.1);perspective:1600px}
.fp-amb{position:absolute;inset:-20%;z-index:-3;background-size:cover;background-position:center;filter:blur(60px) saturate(1.8) brightness(1.3);opacity:.8;transition:background-image .6s}
.fp-amb2{position:absolute;inset:0;z-index:-2;background:radial-gradient(60% 55% at 50% 58%,transparent,rgba(9,36,24,.75) 80%),linear-gradient(180deg,rgba(15,50,34,.35),rgba(9,30,20,.2) 40%,rgba(9,30,20,.85))}
.fp-beam{position:absolute;z-index:-1;left:50%;top:-40px;width:900px;height:640px;transform:translateX(-50%);pointer-events:none;
  background:conic-gradient(from 180deg at 50% 0%,transparent 160deg,rgba(255,244,214,.26) 172deg,rgba(255,248,226,.42) 180deg,rgba(255,244,214,.26) 188deg,transparent 200deg);filter:blur(6px);mix-blend-mode:screen;}
@keyframes fp-flick{0%,100%{opacity:.9}47%{opacity:.75}50%{opacity:1}53%{opacity:.8}}
.fp-dust{position:absolute;inset:0;z-index:0;pointer-events:none;mix-blend-mode:screen;width:100%;height:100%}
.fp-lamp{position:absolute;z-index:1;left:50%;top:-14px;width:120px;height:28px;transform:translateX(-50%);border-radius:0 0 60px 60px;background:radial-gradient(60% 120% at 50% 0%,#fff7e0,#e6c779 40%,transparent 75%);filter:blur(2px)}
.fp-top{position:relative;z-index:3;display:flex;align-items:flex-end;justify-content:space-between;gap:20px;padding:40px clamp(24px,4vw,52px) 0}
.fp-k{display:inline-flex;align-items:center;gap:8px;font:800 12px Inter,sans-serif;color:var(--goldhi);text-transform:uppercase;letter-spacing:.12em}
.fp-k i{width:8px;height:8px;border-radius:50%;background:#ff5252;animation:fp-rec 1.6s infinite}
@keyframes fp-rec{0%{box-shadow:0 0 0 0 rgba(255,82,82,.6)}70%{box-shadow:0 0 0 10px rgba(255,82,82,0)}100%{box-shadow:0 0 0 0 rgba(255,82,82,0)}}
.fp-lc{display:block;margin-top:12px;font:800 clamp(22px,2.6vw,34px)/1 Poppins,sans-serif;letter-spacing:-.02em;color:var(--goldhi)}
.fp-gt{display:block;margin-top:2px;font:900 clamp(46px,6.6vw,96px)/.92 Poppins,sans-serif;letter-spacing:-.045em;
  background:linear-gradient(180deg,#fff 30%,#e9f2ea 60%,#b9d3c2);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 26px rgba(0,0,0,.35));animation:fp-rise .5s cubic-bezier(.2,.8,.2,1)}
.fp-gt em{font-style:normal;background:linear-gradient(180deg,#F6E3A8,#E7C879 55%,#B08526);-webkit-background-clip:text;background-clip:text;color:transparent}
@keyframes fp-rise{from{opacity:0;transform:translateY(18px)}}
.fp-gl{margin:10px 0 0;font-size:16px;color:rgba(255,255,255,.86);max-width:420px}
.fp-acts{display:flex;gap:10px;flex-wrap:wrap}
.fp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 22px;border-radius:999px;border:1.5px solid rgba(255,255,255,.4);background:rgba(255,255,255,.1);backdrop-filter:blur(10px);color:#fff;font:800 14px Inter,sans-serif;white-space:nowrap;cursor:pointer;text-decoration:none}
.fp-btn.is-main{background:var(--cream);border-color:var(--cream);color:#0A5F38;box-shadow:0 14px 30px -12px rgba(0,0,0,.6),0 0 40px rgba(251,246,230,.35)}
.fp-btn:disabled{opacity:.55;cursor:default}
.fp-btn:focus-visible,.fp-pc:focus-visible,.fp-rail button:focus-visible,.fp-holo:focus-visible{outline:3px solid var(--goldhi);outline-offset:3px}
.fp-flow{position:relative;z-index:2;height:450px;margin-top:6px;transform-style:preserve-3d;touch-action:pan-y;transition:transform .3s}
.fp-pc{position:absolute;left:50%;top:26px;width:232px;aspect-ratio:13/18.6;margin-left:-116px;border:0;padding:0;background:none;cursor:pointer;color:#fff;
  transform-style:preserve-3d;transition:transform .8s cubic-bezier(.2,.8,.2,1),opacity .7s,filter .7s}
.fp-tray{position:absolute;inset:0;border-radius:10px 14px 14px 10px;background:linear-gradient(90deg,#050807,#141a17 12%,#0b0f0d);transform-style:preserve-3d;
  transform:none;transition:transform .5s cubic-bezier(.2,.8,.2,1),box-shadow .5s;
  box-shadow:0 34px 60px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,255,255,.08)}
.fp-pc.is-on .fp-cover::before{transform:translate(var(--sx,0%),var(--sy,0%))}
.fp-pc.is-on .fp-tray{transform:translateZ(40px) rotateY(var(--tx,0deg)) rotateX(var(--ty,0deg));box-shadow:0 44px 80px -24px rgba(0,0,0,.9),0 0 0 2px rgba(251,246,230,.85),0 0 70px rgba(231,200,121,.35)}
.fp-back{position:absolute;inset:0;transform:translateZ(-30px);border-radius:10px 14px 14px 10px;background:#050807;box-shadow:0 40px 60px -20px rgba(0,0,0,.9)}
.fp-e{position:absolute;pointer-events:none}
.fp-el{left:0;top:0;bottom:0;width:30px;transform-origin:0 50%;transform:rotateY(90deg);background:repeating-linear-gradient(180deg,#1a2420 0 3px,#33413a 3px 5px),#1a2420;box-shadow:inset -6px 0 10px rgba(0,0,0,.6)}
.fp-er{right:0;top:0;bottom:0;width:30px;transform-origin:100% 50%;transform:rotateY(-90deg);background:linear-gradient(90deg,#3a4a43,#6d827a 30%,#2a3631 70%,#151d19)}
.fp-et{left:0;right:0;top:0;height:30px;transform-origin:50% 0;transform:rotateX(-90deg);background:linear-gradient(180deg,#5b6e66,#1e2824)}
.fp-eb{left:0;right:0;bottom:0;height:30px;transform-origin:50% 100%;transform:rotateX(90deg);background:linear-gradient(0deg,#060a08,#141b17)}
.fp-spine{position:absolute;z-index:2;left:0;top:0;bottom:0;width:7%;border-radius:10px 0 0 10px;background:repeating-linear-gradient(180deg,#0d1210 0 3px,#1c2420 3px 5px);box-shadow:inset -1px 0 0 rgba(255,255,255,.1)}
.fp-cover{position:absolute;z-index:1;inset:0;left:6%;border-radius:4px 12px 12px 4px;overflow:hidden;box-shadow:-2px 0 0 rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.16)}
.fp-loop{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:fp-fade .6s}
@keyframes fp-fade{from{opacity:0}}
.fp-cover .fp-crop{height:140%;object-position:50% 0}
.fp-cover>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.fp-cover::before{content:"";position:absolute;inset:-40%;z-index:2;pointer-events:none;transition:transform .5s;
  background:linear-gradient(112deg,rgba(255,255,255,.42) 0,rgba(255,255,255,.08) 22%,rgba(255,255,255,0) 40%,rgba(255,255,255,0) 78%,rgba(255,255,255,.12))}
.fp-cover::after{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(0,0,0,.55),transparent 30%,transparent 55%,rgba(0,0,0,.8))}
.fp-ttl{position:absolute;z-index:3;left:8%;right:8%;top:7%;text-align:center;font:700 clamp(22px,2vw,28px)/.9 Oswald,Poppins,sans-serif;letter-spacing:.02em;text-transform:uppercase;color:#fff;
  text-shadow:0 2px 0 rgba(0,0,0,.35),0 0 24px var(--glow,rgba(231,200,121,.55))}
.fp-ttl small{display:block;margin-bottom:4px;font:800 9px Inter,sans-serif;letter-spacing:.16em;color:#E7C879;text-shadow:0 1px 6px rgba(0,0,0,.7)}
.fp-ttl-low{top:auto;bottom:16%}
.fp-tl{position:absolute;z-index:3;left:8%;right:8%;top:calc(7% + 48px);text-align:center;font:600 10px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.82)}
.fp-brand{position:absolute;z-index:3;left:8%;right:26%;bottom:6%;overflow:hidden;white-space:nowrap;display:flex;align-items:center;gap:5px;font:800 8.5px Inter,sans-serif;letter-spacing:.16em;color:rgba(255,255,255,.85)}
.fp-brand img{width:14px;height:14px;object-fit:contain}
.fp-rate{position:absolute;z-index:3;right:8%;bottom:5.5%;font:800 9px Inter,sans-serif;padding:3px 5px;border:1.5px solid rgba(255,255,255,.75);border-radius:3px;color:#fff}
.fp-pc.is-idea .fp-cover{background:linear-gradient(160deg,#12A85E,#0b5a36)}
.fp-q{position:absolute;inset:0;z-index:3;display:grid;place-items:center;font:900 120px Poppins,sans-serif;color:rgba(255,255,255,.92)}
.fp-floor{position:absolute;z-index:1;left:0;right:0;bottom:0;height:190px;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,255,255,.04) 30%,rgba(0,0,0,.35));pointer-events:none}
.fp-stage{position:relative;perspective:1400px;margin-top:22px}
.fp-arrow{position:absolute;z-index:120;top:calc(50% + 10px);transform:translateY(-50%);width:50px;height:50px;border-radius:50%;border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.1);backdrop-filter:blur(10px);color:#fff;font:800 22px Inter,sans-serif;cursor:pointer;display:grid;place-items:center}
.fp-arrow.is-l{left:22px}.fp-arrow.is-r{right:22px}
.fp-railw{position:relative;z-index:3;display:flex;align-items:center;gap:14px;padding:4px clamp(20px,3vw,40px) 26px}
.fp-cnt{flex:0 0 auto;font:800 13px Inter,sans-serif;color:var(--goldhi);letter-spacing:.06em;font-variant-numeric:tabular-nums}
.fp-hint{flex:0 0 auto;font:600 12px Inter,sans-serif;color:rgba(255,255,255,.6)}
.fp-rail{flex:1;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:4px 0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent);mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent)}
.fp-rail::-webkit-scrollbar{display:none}
.fp-rail button{flex:0 0 auto;min-height:40px;padding:0 15px;border-radius:999px;border:1.5px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:rgba(255,255,255,.85);font:700 13px Inter,sans-serif;cursor:pointer;transition:all .3s}
.fp-rail button.is-on{background:var(--cream);border-color:var(--cream);color:#0A5F38;box-shadow:0 0 24px rgba(251,246,230,.35)}
.fp-sh{display:flex;align-items:baseline;gap:14px;margin:48px 0 16px}
.fp-sh h2{margin:0;font:800 28px Poppins,sans-serif;letter-spacing:-.02em;color:var(--ink)}.fp-sh h2 em{font-style:normal;color:var(--gold)}
.fp-sh p{margin:0;color:var(--ink2);font-size:15px}
.fp-trio{display:grid;gap:18px;perspective:1200px}
.fp-holo{position:relative;display:block;border-radius:26px;overflow:hidden;color:#fff;min-height:420px;transform-style:preserve-3d;transition:transform .2s;text-decoration:none;
  box-shadow:0 34px 60px -28px rgba(20,32,26,.6),0 0 0 1px rgba(255,255,255,.75)}
.fp-holo img,.fp-holo video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.06)}
.fp-holo::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;mix-blend-mode:color-dodge;opacity:.22;
  background:conic-gradient(from var(--a,0deg) at var(--mx,30%) var(--my,20%),#ff7ad9,#7af0ff,#ffe27a,#8aff9e,#ff7ad9)}
.fp-holo::after{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(20,63,43,.25),transparent 25%,transparent 45%,rgba(14,48,32,.94))}
.fp-in{position:absolute;z-index:2;left:24px;right:24px;bottom:24px;display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.fp-k2{font:800 12px Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--goldhi)}
.fp-in b{font:900 36px/1 Poppins,sans-serif;letter-spacing:-.03em}
.fp-in .fp-btn{min-height:46px;margin-top:6px}
.fp-qc{position:relative;isolation:isolate;display:grid;grid-template-columns:1.2fr 1fr;gap:30px;padding:40px clamp(24px,4vw,52px);border-radius:30px;overflow:hidden;color:#fff;
  background:radial-gradient(120% 160% at 100% 0%,#3A8660 0%,#226043 42%,#0f3222 100%);box-shadow:0 50px 90px -40px rgba(8,62,39,.75),inset 0 0 0 1px rgba(255,255,255,.1)}
.fp-qc::before{content:"";position:absolute;z-index:-1;inset:0;background:radial-gradient(40% 50% at 80% 40%,rgba(231,200,121,.25),transparent 70%)}
.fp-qh{display:block;margin-top:10px;font:900 clamp(40px,5vw,64px)/.95 Poppins,sans-serif;letter-spacing:-.04em}
.fp-qp{margin:10px 0 18px;color:rgba(255,255,255,.85);font-size:15px;max-width:440px}
.fp-qbox{border-radius:20px;background:rgba(255,255,255,.1);border:1.5px solid rgba(255,255,255,.25);backdrop-filter:blur(14px);padding:14px}
.fp-qbox textarea{width:100%;resize:none;border:0;background:transparent;color:#fff;font:500 17px/1.45 Inter,sans-serif;outline:none}
.fp-qbox textarea::placeholder{color:rgba(255,255,255,.55)}
.fp-qopts{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.fp-seg{display:inline-flex;padding:3px;border-radius:999px;background:rgba(0,0,0,.22)}
.fp-seg button{min-height:36px;padding:0 13px;border:0;border-radius:999px;background:none;font:700 12.5px Inter,sans-serif;color:rgba(255,255,255,.8);cursor:pointer}
.fp-seg button.is-on{background:var(--cream);color:#0A5F38}
.fp-qgo{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px}
.fp-price{font:700 13px Inter,sans-serif;color:var(--goldhi)}
.fp-qmsg{margin:10px 0 0;font-size:13.5px;color:#fff}.fp-qmsg a{color:var(--goldhi)}.fp-qmsg.is-err{color:#ffd1c4}
.fp-qtry{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px;font:600 12px Inter,sans-serif;color:rgba(255,255,255,.65)}
.fp-qtry button{min-height:34px;padding:0 11px;border-radius:999px;border:1px dashed rgba(255,255,255,.35);background:none;color:#fff;font:600 12px Inter,sans-serif;cursor:pointer}
.fp-qr{display:flex;align-items:center;justify-content:center}
.fp-ph{position:relative;width:230px;aspect-ratio:9/16;border-radius:30px;overflow:hidden;border:6px solid #0b1b13;box-shadow:0 40px 70px -24px rgba(0,0,0,.8),0 0 0 1px rgba(255,255,255,.25),0 0 80px rgba(231,200,121,.25);transform:rotate(-3deg)}
.fp-ph img{width:100%;height:100%;object-fit:cover}
.fp-rec{position:absolute;top:12px;left:12px;font:800 11px Inter,sans-serif;padding:4px 8px;border-radius:999px;background:rgba(0,0,0,.5)}
.fp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.fp-watch{position:fixed;inset:0;z-index:200;background:rgba(6,16,11,.86);display:grid;place-items:center;padding:24px}
.fp-watch video{max-width:min(92vw,520px);max-height:86vh;border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.7)}
.fp-watch button{position:absolute;top:calc(16px + env(safe-area-inset-top,0px));right:16px;width:46px;height:46px;border-radius:50%;border:0;background:var(--cream);color:#0A5F38;font:800 18px Inter,sans-serif;cursor:pointer}
@media (max-width:760px){
  .fp-head p{font-size:14px}
  .fp-prem{border-radius:24px}
  .fp-top{flex-direction:column;align-items:flex-start;padding:28px 20px 0}
  .fp-gt{font-size:46px}.fp-gl{font-size:14px}
  .fp-acts{width:100%}.fp-acts .fp-btn{flex:1}
  .fp-flow{height:330px}.fp-pc{width:156px;margin-left:-78px;top:22px}.fp-ttl{font-size:20px}.fp-tl{display:none}
  .fp-hint{display:none}
  .fp-arrow{width:42px;height:42px;font-size:20px}.fp-arrow.is-l{left:8px}.fp-arrow.is-r{right:8px}
  .fp-trio::-webkit-scrollbar{display:none}.fp-railw{padding:0 16px 20px;gap:10px}
  .fp-trio{scrollbar-width:none;grid-template-columns:none!important;grid-auto-flow:column;grid-auto-columns:78%;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;padding-bottom:8px}
  .fp-holo{min-height:380px;scroll-snap-align:start}.fp-in b{font-size:30px}
  .fp-sh{flex-direction:column;gap:4px;margin-top:36px}.fp-sh h2{font-size:24px}
  .fp-qc{grid-template-columns:1fr;padding:26px 18px;border-radius:24px;gap:22px}.fp-qh{font-size:40px}.fp-qbox textarea{font-size:16px}.fp-ph{width:170px}
}
/* THE CREAM ROOM (2026-12-21): luminous cream, gold and green motes, a smaller wall */
.fp-prem{background:radial-gradient(90% 120% at 50% 0%,#FFFDF6 0%,#FBF6E6 45%,#F1E9D2 100%);color:var(--ink);
  box-shadow:0 30px 70px -40px rgba(120,96,40,.45),inset 0 0 0 1px rgba(176,133,38,.22)}
.fp-amb{filter:blur(70px) saturate(1.4);opacity:.16}
.fp-amb2{background:radial-gradient(55% 60% at 50% 55%,rgba(255,250,235,.0),rgba(241,233,210,.65) 85%)}
.fp-beam{mix-blend-mode:normal;opacity:.55;background:conic-gradient(from 180deg at 50% 0%,transparent 160deg,rgba(231,200,121,.28) 172deg,rgba(255,236,170,.42) 180deg,rgba(231,200,121,.28) 188deg,transparent 200deg)}
.fp-dust{mix-blend-mode:normal}
.fp-lamp{opacity:.8}
.fp-top{padding:26px clamp(22px,3.4vw,44px) 0}
.fp-k{color:#9A7420}
.fp-lc{margin-top:8px;font-size:clamp(18px,1.8vw,24px);color:#B08526}
.fp-gt{font-size:clamp(38px,4.6vw,64px);background:linear-gradient(180deg,#14201A 20%,#1F4B33);-webkit-background-clip:text;background-clip:text;filter:none}
.fp-gt em{background:linear-gradient(180deg,#D9AE4A,#B08526 60%,#8C6614);-webkit-background-clip:text;background-clip:text}
.fp-gl{margin-top:6px;font-size:15px;color:var(--ink2)}
.fp-btn{min-height:44px;padding:0 18px;font-size:13.5px;border-color:rgba(12,122,70,.35);background:rgba(255,255,255,.7);color:#0A5F38}
.fp-btn.is-main{background:#0C7A46;border-color:#0C7A46;color:#FBF6E6;box-shadow:0 12px 24px -12px rgba(12,122,70,.7)}
.fp-flow{height:330px;margin-top:0}
.fp-pc{top:20px;width:176px;margin-left:-88px}
.fp-ttl{font-size:clamp(18px,1.6vw,22px)}
.fp-tl{top:calc(7% + 40px);font-size:9px}
.fp-pc.is-on .fp-tray{box-shadow:0 34px 60px -24px rgba(60,40,10,.6),0 0 0 2px #fff,0 0 50px rgba(231,200,121,.55)}
.fp-tray{box-shadow:0 26px 44px -22px rgba(60,40,10,.55),inset 0 0 0 1px rgba(255,255,255,.08)}
.fp-back{box-shadow:0 30px 44px -20px rgba(60,40,10,.5)}
.fp-floor{height:120px;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(176,133,38,.08))}
.fp-arrow{width:44px;height:44px;border:1px solid rgba(12,122,70,.25);background:#fff;color:#0C7A46;box-shadow:0 10px 22px -12px rgba(60,40,10,.5)}
.fp-railw{padding:2px clamp(18px,2.6vw,34px) 18px}
.fp-cnt{color:#9A7420}
.fp-hint{color:var(--ink2)}
.fp-rail button{min-height:36px;padding:0 13px;font-size:12.5px;border-color:rgba(12,122,70,.22);background:rgba(255,255,255,.75);color:var(--ink)}
.fp-rail button.is-on{background:#0C7A46;border-color:#0C7A46;color:#FBF6E6;box-shadow:0 8px 18px -10px rgba(12,122,70,.8)}
.fp-holo{min-height:340px}
@media (max-width:760px){
  .fp-top{padding:22px 18px 0}.fp-gt{font-size:40px}
  .fp-flow{height:280px}.fp-pc{width:132px;margin-left:-66px;top:16px}.fp-ttl{font-size:16px}
  .fp-holo{min-height:320px}
}
/* SIDE BY SIDE (2026-12-21): the hub left, Quick clips right; Helpurr in both; the rosette the motes rise into */
.fp-row{display:grid;gap:16px;margin-top:18px;align-items:stretch}
.fp-row.has-clips{grid-template-columns:minmax(0,1fr) 320px}
.fp-row .fp-prem{margin-top:0}
.fp-head{margin-top:6px}
.fp-head h1{font-size:clamp(28px,3.4vw,42px)}
.fp-head p{font-size:15px}
.fp-top{padding:22px clamp(20px,2.6vw,34px) 0}
.fp-gt{font-size:clamp(34px,3.8vw,54px)}
.fp-lc{font-size:clamp(16px,1.5vw,20px)}
.fp-gl{font-size:14px}
.fp-flow{height:300px}
.fp-pc{width:160px;margin-left:-80px;top:18px}
.fp-rose{position:absolute;z-index:0;left:50%;top:-150px;width:300px;height:300px;margin-left:-150px;pointer-events:none;
  background:url(/gstyle-rosette.svg) center/contain no-repeat;opacity:.5;filter:sepia(1) saturate(2.4) hue-rotate(-8deg) brightness(.95);animation:fp-spin 90s linear infinite}
@keyframes fp-spin{to{transform:rotate(360deg)}}
.fp-lamp{top:-10px;width:90px;background:radial-gradient(60% 120% at 50% 0%,#fff,#F3D98C 40%,transparent 75%)}
.fp-cat{flex-basis:100%;display:flex;align-items:center;justify-content:flex-end;gap:8px;pointer-events:none;flex-direction:row-reverse}
.fp-catimg{position:relative;width:52px;height:56px;flex:0 0 auto;animation:fp-bob 3.2s ease-in-out infinite}
.fp-catimg img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 8px 10px rgba(60,40,10,.3))}
.fp-catimg .fp-blink{opacity:0;animation:fp-blinkk 5s steps(1) infinite}
@keyframes fp-blinkk{0%,94%{opacity:0}95%,98%{opacity:1}}
@keyframes fp-bob{50%{transform:translateY(-4px)}}
.fp-bub{max-width:300px;margin:0;padding:8px 12px;border-radius:14px 4px 14px 14px;background:#fff;color:var(--ink);font:600 12px/1.35 Inter,sans-serif;
  box-shadow:0 10px 24px -12px rgba(60,40,10,.45),0 0 0 1px rgba(176,133,38,.25);animation:fp-pop .35s cubic-bezier(.2,.8,.2,1)}
@keyframes fp-pop{from{opacity:0;transform:translateY(6px) scale(.96)}}
.fp-acts{justify-content:flex-end;max-width:420px}
.fp-arrow.is-r{right:16px}.fp-arrow.is-l{left:16px}
/* (the browser turns ‹ › around in a right-to-left page; these two keep their sides, so they keep their points: outward) */
.fp-arrow{direction:ltr}
/* QUICK CLIPS, the side panel */
.fp-row .fp-qc{display:flex;flex-direction:column;gap:12px;padding:22px 20px;border-radius:30px;grid-template-columns:none;
  background:radial-gradient(120% 90% at 100% 0%,#3A8660 0%,#1F5A3E 46%,#0f3222 100%)}
.fp-qrose{position:absolute;z-index:-1;right:-90px;top:-90px;width:240px;height:240px;background:url(/gstyle-rosette.svg) center/contain no-repeat;opacity:.28;mix-blend-mode:screen;animation:fp-spin 120s linear infinite}
.fp-qtop{display:flex;align-items:center;gap:12px}
.fp-qcat{flex:0 0 auto;width:60px;height:60px;border-radius:18px;background:rgba(251,246,230,.12);display:grid;place-items:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
.fp-qcat img{width:52px;height:52px;image-rendering:pixelated}
.fp-row .fp-qh{margin-top:2px;font-size:30px;line-height:1}
.fp-row .fp-qp{margin:0;font-size:13.5px}
.fp-row .fp-qbox{padding:12px}
.fp-row .fp-qbox textarea{font-size:15px}
.fp-row .fp-qopts{margin:8px 0 0}
.fp-qmake{width:100%}
.fp-row .fp-price{text-align:center;font-size:12px}
.fp-row .fp-qtry{margin-top:auto}
.fp-row .fp-qtry button{min-height:30px}
.fp-row .fp-k{color:var(--goldhi)}
.fp-eps{margin-top:20px}
.fp-eps .fs-eps{margin:0}
.fp-holo{min-height:300px}
@media (max-width:920px){.fp-row.has-clips{grid-template-columns:1fr}}
@media (max-width:760px){
  .fp-flow{height:270px}.fp-pc{width:128px;margin-left:-64px}
  .fp-acts{max-width:none}.fp-cat{justify-content:flex-start;flex-direction:row}.fp-catimg{width:44px;height:48px}.fp-bub{font-size:11.5px;border-radius:4px 14px 14px 14px}
  .fp-gt{font-size:36px}
}
/* the genre names trail under their own cases; OR between the two ways */
.fp-tag{position:absolute;left:50%;top:calc(100% + 14px);transform:translateX(-50%);white-space:nowrap;padding:5px 12px;border-radius:999px;
  font:800 12px Inter,sans-serif;color:var(--ink);background:rgba(255,255,255,.85);box-shadow:0 6px 14px -8px rgba(60,40,10,.45),0 0 0 1px rgba(176,133,38,.22)}
.fp-pc.is-on .fp-tag{background:#0C7A46;color:#FBF6E6;box-shadow:0 8px 18px -10px rgba(12,122,70,.8)}
.fp-flow{height:340px}
.fp-floor{height:90px}
.fp-row{position:relative}
.fp-or{position:absolute;z-index:8;top:50%;inset-inline-start:calc(100% - 336px - 24px);width:48px;height:48px;margin-top:-24px;border-radius:50%;display:grid;place-items:center;
  font:900 15px Poppins,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:#8C6614;background:radial-gradient(circle at 35% 30%,#FFF8E2,#F3D98C 70%,#D9AE4A);
  box-shadow:0 10px 24px -10px rgba(120,90,20,.6),0 0 0 4px #F4F1E6}
@media (max-width:920px){.fp-or{top:auto;bottom:auto;inset-inline-start:auto;margin:0 0 0 -24px;position:relative;grid-row:2;justify-self:center;margin:-8px 0}}
@media (max-width:760px){.fp-flow{height:300px}.fp-tag{font-size:11px;top:calc(100% + 10px)}}
/* THE SHOWCASE: Anime, Kids, Music — gold-framed specials */
.fp-sh-gold{display:flex;align-items:center;justify-content:center;gap:16px;margin:40px 0 18px}
.fp-sh-gold h2{display:flex;align-items:center;gap:10px;font-size:clamp(24px,2.6vw,32px);white-space:nowrap}
.fp-sh-gold h2 em{font-size:.7em}
.fp-rule{flex:1;height:2px;max-width:280px;background:linear-gradient(90deg,transparent,#D9AE4A 40%,#B08526)}
.fp-rule:last-child{background:linear-gradient(270deg,transparent,#D9AE4A 40%,#B08526)}
.fp-trio{gap:20px}
.fp-holo{min-height:360px;border-radius:28px;padding:0;isolation:isolate;
  box-shadow:0 30px 60px -30px rgba(60,40,10,.6),0 0 0 2px #E7C879,0 0 0 7px #FBF6E6,0 0 0 8px rgba(176,133,38,.35);transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s}
.fp-holo:hover{transform:translateY(-6px)}
.fp-holo img{transition:transform 1.2s cubic-bezier(.2,.8,.2,1)}
.fp-holo:hover img{transform:scale(1.12)}
.fp-holo::before{opacity:0;transition:opacity .4s}
.fp-holo:hover::before{opacity:.25}
.fp-holo::after{background:linear-gradient(180deg,rgba(14,48,32,.15),transparent 30%,transparent 42%,rgba(14,48,32,.96) 92%)}
.fp-ribbon{position:absolute;z-index:3;top:16px;left:16px;padding:6px 11px;border-radius:999px;font:800 10.5px Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;
  color:#3b2a05;background:linear-gradient(180deg,#F6E3A8,#E7C879);box-shadow:0 6px 14px -6px rgba(0,0,0,.5)}
.fp-in b{font-size:40px;text-shadow:0 4px 20px rgba(0,0,0,.4)}
.fp-k2{color:#F3D98C;text-shadow:0 1px 8px rgba(0,0,0,.6)}
.fp-in .fp-btn.is-main{background:#FBF6E6;color:#0A5F38;border-color:#FBF6E6}
.fp-eps{margin-top:34px}
.fp-head{margin-bottom:2px}
@media (max-width:760px){.fp-holo{min-height:320px}.fp-in b{font-size:30px}.fp-rule{max-width:40px}}
/* HELPURR'S CORNER: bottom-left of the hub, advice for the whole page */
.fp-floor{height:112px}
.fp-guide{position:absolute;z-index:6;left:clamp(16px,2.4vw,30px);bottom:16px;display:flex;align-items:flex-end;gap:10px;max-width:min(340px,calc(100% - 32px));pointer-events:none}
.fp-gcat{position:relative;flex:0 0 auto;width:62px;height:66px;filter:drop-shadow(0 8px 12px rgba(60,40,10,.25))}
.fp-gcat img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.fp-gbub{margin-bottom:30px;padding:10px 14px;border-radius:16px 16px 16px 4px;background:#fff;color:var(--ink);font:600 12.5px/1.4 Inter,sans-serif;
  box-shadow:0 12px 26px -14px rgba(60,40,10,.5),0 0 0 1px rgba(176,133,38,.25);animation:fp-say .45s cubic-bezier(.2,.8,.2,1)}
@keyframes fp-say{from{opacity:0;transform:translateY(6px) scale(.96)}}
@media (max-width:760px){.fp-floor{height:104px}.fp-gcat{width:46px;height:50px}.fp-gbub{margin-bottom:20px;font-size:11.5px}}

/* QUICK CLIP, cream like the hub */
.fp-qc.fp-qc2{display:flex;flex-direction:column;gap:14px;padding:26px 24px 22px;color:var(--ink);
  background:radial-gradient(120% 90% at 50% 0%,#FFFDF6 0%,#FBF6E6 55%,#F1E9D2 100%);
  box-shadow:0 30px 70px -40px rgba(120,96,40,.45),inset 0 0 0 1px rgba(176,133,38,.22)}
.fp-qc.fp-qc2::before{background:radial-gradient(60% 40% at 50% 0%,rgba(231,200,121,.28),transparent 70%)}
.fp-qc2 .fp-qrose{right:-70px;top:-70px;opacity:.35}
.fp-qc2 .fp-qtop{display:block}
.fp-qc2 .fp-k{color:#9A7420}
.fp-qc2 .fp-lc{display:block;margin-top:8px}
.fp-qc2 .fp-qh{margin-top:0;font-size:clamp(34px,3.2vw,44px);color:var(--ink)}
.fp-qc2 .fp-qh em{font-style:normal;color:#C99A2E}
.fp-qc2 .fp-qp{margin:6px 0 0;color:rgba(20,32,26,.68);font-size:13.5px}
.fp-qc2 .fp-qbox{background:#fff;border:0;backdrop-filter:none;box-shadow:0 10px 24px -16px rgba(60,40,10,.45),0 0 0 1.5px rgba(176,133,38,.3)}
.fp-qc2 .fp-qbox:focus-within{box-shadow:0 10px 24px -16px rgba(60,40,10,.45),0 0 0 2px #0C7A46}
.fp-qc2 .fp-qbox textarea{color:var(--ink);font-size:15px}
.fp-qc2 .fp-qbox textarea::placeholder{color:rgba(20,32,26,.42)}
.fp-qc2 .fp-qopts{margin:8px 0 0}
.fp-qc2 .fp-seg{background:#F3ECD8}
.fp-qc2 .fp-seg button{color:rgba(20,32,26,.7)}
.fp-qc2 .fp-seg button.is-on{background:#0C7A46;color:#FBF6E6}
.fp-qc2 .fp-qmake{min-height:50px;font-size:15px}
.fp-qc2 .fp-qmake:disabled{opacity:.55}
.fp-qc2 .fp-price{color:#9A7420}
.fp-qc2 .fp-qmsg{color:var(--ink)}.fp-qc2 .fp-qmsg a{color:#0A5F38}.fp-qc2 .fp-qmsg.is-err{color:#B3261E}
.fp-qc2 .fp-qtry{margin-top:2px;color:rgba(20,32,26,.55)}
.fp-qc2 .fp-qtry button{border:0;background:#fff;color:var(--ink);box-shadow:0 0 0 1px rgba(176,133,38,.3);text-align:left}
.fp-qc2 .fp-qtry button:hover{box-shadow:0 0 0 1.5px #0C7A46}
.fp-or{background:radial-gradient(circle at 35% 30%,#FFFDF6,#F3D98C 75%,#D9AE4A);color:#7A5710}
.fp-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.fp-head{margin:0}
/* Helpurr: the app's own HelpurrSays */
.fp-guide .hps-bub{max-width:300px}
@media (max-width:760px){.fp-guide .hps-pet{width:44px}.fp-guide .hps-bub{font-size:11.5px}}
/* QUICK CLIP: a phone, already filming */
.fp-qc2 .fp-qtop{text-align:center}
.fp-qc2 .fp-qp{display:none}
.fp-phone{position:relative;align-self:center;width:min(100%,250px);aspect-ratio:9/17.5;padding:9px;border-radius:38px;
  background:linear-gradient(145deg,#2A3A31,#0F1712 55%,#24332A);box-shadow:0 30px 50px -26px rgba(20,32,26,.7),inset 0 0 0 1.5px rgba(255,255,255,.14),0 0 0 3px #D9C38A}
.fp-notch{position:absolute;z-index:4;top:15px;left:50%;width:70px;height:18px;margin-left:-35px;border-radius:12px;background:#0B110D}
.fp-screen{position:relative;height:100%;border-radius:30px;overflow:hidden;background:#0B110D;display:flex;flex-direction:column;justify-content:space-between}
.fp-shot{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.85;transition:inset .4s}
.fp-screen.is-wide .fp-shot{inset:30% 0}
.fp-screen::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45),transparent 26%,transparent 42%,rgba(0,0,0,.82));pointer-events:none}
.fp-ptop,.fp-pbot{position:relative;z-index:2}
.fp-ptop{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:40px 10px 0}
.fp-rec{flex-basis:100%;text-align:center;font:800 10px Inter,sans-serif;letter-spacing:.14em;color:#fff}
.fp-rec i{display:inline-block;width:7px;height:7px;margin-right:4px;border-radius:50%;background:#FF4B3E;animation:fp-blinkrec 1.4s infinite}
@keyframes fp-blinkrec{50%{opacity:.2}}
.fp-qc2 .fp-phone .fp-seg{background:rgba(0,0,0,.4);backdrop-filter:blur(8px)}
.fp-qc2 .fp-phone .fp-seg button{min-height:28px;padding:0 10px;font-size:11px;color:rgba(255,255,255,.85)}
.fp-qc2 .fp-phone .fp-seg button.is-on{background:#FBF6E6;color:#0A5F38}
.fp-pbot{display:flex;flex-direction:column;align-items:center;gap:8px;padding:0 12px 14px}
.fp-pbot textarea{width:100%;resize:none;border:0;outline:none;border-radius:14px;padding:9px 11px;background:rgba(255,255,255,.16);backdrop-filter:blur(10px);
  color:#fff;font:600 13px/1.4 Inter,sans-serif;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}
.fp-pbot textarea::placeholder{color:rgba(255,255,255,.7)}
.fp-pbot textarea:focus{box-shadow:inset 0 0 0 2px #E7C879}
.fp-shutter{width:58px;height:58px;border-radius:50%;border:4px solid #fff;background:transparent;display:grid;place-items:center;cursor:pointer;transition:transform .15s}
.fp-shutter i{width:42px;height:42px;border-radius:50%;background:#FF4B3E;transition:border-radius .2s,transform .2s}
.fp-shutter:hover:not(:disabled){transform:scale(1.06)}
.fp-shutter:disabled{opacity:.55;cursor:default}
.fp-shutter:focus-visible{outline:3px solid #E7C879;outline-offset:3px}
.fp-shut-l{font:700 10.5px Inter,sans-serif;letter-spacing:.06em;color:rgba(255,255,255,.85)}
.fp-phone{width:min(100%,208px);aspect-ratio:9/16.4;border-radius:34px;padding:8px}.fp-screen{border-radius:27px}.fp-ptop{padding-top:34px}
.fp-qc.fp-qc2{gap:12px;padding:22px 20px 20px}.fp-qc2 .fp-qtry{justify-content:center;gap:6px}.fp-qc2 .fp-qtry>span{display:none}.fp-qc2 .fp-qtry button{min-height:30px;font-size:11px;padding:0 10px}
.fp-screen .fp-ptop{padding:38px 8px 0}.fp-screen .fp-rec{display:block;width:100%;text-align:center}
.fp-pbot textarea{overflow:hidden;font-size:12px;scrollbar-width:none}.fp-pbot textarea::-webkit-scrollbar{display:none}
/* THE PHONE, v2 */
.fp-phone{width:min(100%,214px);aspect-ratio:9/19.5;padding:8px;border-radius:38px}
.fp-screen{border-radius:31px;background:radial-gradient(120% 70% at 50% 30%,#1E3A2B,#0B140F 75%);display:flex;flex-direction:column;justify-content:flex-start;gap:8px}
.fp-screen::after{display:none}
.fp-notch{top:14px;width:64px;height:17px;margin-left:-32px}
.fp-pbar{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:38px 10px 0}
.fp-screen .fp-rec{display:inline-flex;align-items:center;width:auto;font:800 9.5px Inter,sans-serif;letter-spacing:.12em;color:#fff}
.fp-qc2 .fp-phone .fp-seg button{min-height:24px;padding:0 9px;font-size:10.5px}
.fp-frame{position:relative;flex:1;margin:0 8px;border-radius:16px;display:grid;place-items:center;overflow:hidden;
  background:linear-gradient(160deg,rgba(251,246,230,.10),rgba(231,200,121,.06));box-shadow:inset 0 0 0 1.5px rgba(231,200,121,.45);transition:all .35s}
.fp-frame.is-wide{flex:0 0 auto;align-self:stretch;aspect-ratio:16/9;margin-top:auto;margin-bottom:auto}
.fp-clip{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.fp-fmsg{display:grid;gap:5px;padding:12px;text-align:center;font:500 11px/1.4 Inter,sans-serif;color:rgba(251,246,230,.75)}
.fp-fmsg b{font:800 14px Poppins,sans-serif;color:#FBF6E6}
.fp-frame.is-wide .fp-fmsg{padding:6px 10px;font-size:10px}.fp-frame.is-wide .fp-fmsg b{font-size:12px}
.fp-pgb{display:block;height:5px;margin-top:6px;border-radius:5px;background:rgba(255,255,255,.15);overflow:hidden}
.fp-pgb i{display:block;height:100%;background:linear-gradient(90deg,#15B165,#E7C879);transition:width 1s linear}
.fp-shape{display:flex;justify-content:center;gap:6px;padding:0 8px}
.fp-shape button{display:inline-flex;align-items:center;gap:5px;min-height:26px;padding:0 9px;border:0;border-radius:999px;background:rgba(255,255,255,.1);
  color:rgba(255,255,255,.8);font:700 10px Inter,sans-serif;cursor:pointer}
.fp-shape button.is-on{background:#FBF6E6;color:#0A5F38}
.fp-shape button:disabled,.fp-phone .fp-seg button:disabled{cursor:default;opacity:.6}
.fp-shape i{display:inline-block;border:1.5px solid currentColor;border-radius:2px}
.fp-shape i.is-tall{width:7px;height:12px}.fp-shape i.is-wide{width:13px;height:8px}
.fp-pbot{display:flex;flex-direction:column;align-items:center;gap:7px;padding:0 10px 14px}
.fp-pbot textarea{font-size:12px}
.fp-tries{display:flex;gap:5px;overflow-x:auto;max-width:100%;scrollbar-width:none}
.fp-tries::-webkit-scrollbar{display:none}
.fp-tries button{flex:0 0 auto;min-height:24px;padding:0 9px;border:0;border-radius:999px;background:rgba(231,200,121,.18);color:#F3D98C;font:600 10px Inter,sans-serif;cursor:pointer;white-space:nowrap}
.fp-shutter{padding:0;margin:0 auto;width:54px;height:54px;flex:0 0 auto}
.fp-shutter i{display:block;width:40px;height:40px;margin:auto}
.fp-after{display:grid;gap:8px;width:100%;justify-items:center}
.fp-pbtn{display:block;width:100%;min-height:40px;border:0;border-radius:999px;background:#FBF6E6;color:#0A5F38;font:800 12px Inter,sans-serif;cursor:pointer;text-align:center;line-height:40px;text-decoration:none}
.fp-plink{font:700 11px Inter,sans-serif;color:#F3D98C}
/* REAL KEEP-CASES: clear plastic over the art, moulded lips, a shine that moves with the sway, a floor reflection */
.fp-tray::after{content:"";position:absolute;z-index:6;inset:0;pointer-events:none;border-radius:inherit;
  background:linear-gradient(118deg,rgba(255,255,255,.30) 0%,rgba(255,255,255,.07) 20%,transparent 38%,transparent 72%,rgba(255,255,255,.10) 88%,transparent);
  box-shadow:inset 0 0 0 2px rgba(255,255,255,.12),inset 0 4px 0 rgba(255,255,255,.14),inset 0 -4px 0 rgba(0,0,0,.35)}
.fp-spine{width:8%;background:linear-gradient(90deg,#060908,#1e2723 55%,#0b100d);box-shadow:inset -1px 0 0 rgba(255,255,255,.14),inset 2px 0 0 rgba(255,255,255,.06)}
.fp-spine::after{content:"";position:absolute;inset:12% 30%;border-radius:2px;background:repeating-linear-gradient(180deg,rgba(255,255,255,.10) 0 2px,transparent 2px 6px)}
@media (max-width:920px){
  .fp-row .fp-or{position:relative;inset-inline-start:auto;top:auto;margin:-12px auto;justify-self:center;z-index:9}
}
@media (max-width:760px){
  .fp-guide{position:relative;left:auto;bottom:auto;margin:-6px 14px 16px;max-width:none}
  .fp-floor{height:64px}
  .fp-guide .hps-bub{max-width:none}
  .fp-acts .fp-btn{min-height:46px;font-size:14px}

}
/* WIDE CARDS (no cases): a smooth flat slide, the picked one in front with a gold ring */
.fp-flow{height:300px;perspective:none}
.fp-stage{perspective:none}
.fp-pc{top:22px;width:400px;aspect-ratio:16/9;margin-left:-200px;transition:transform .55s cubic-bezier(.22,.8,.24,1),opacity .4s,filter .4s;will-change:transform}
.fp-pc .fp-tray,.fp-pc.is-on .fp-tray{inset:0;transform:none;border-radius:20px;background:#0E1511;
  box-shadow:0 24px 40px -24px rgba(60,40,10,.55),0 0 0 1px rgba(176,133,38,.35)}
.fp-pc.is-on .fp-tray{box-shadow:0 30px 50px -26px rgba(60,40,10,.6),0 0 0 2.5px #E7C879,0 0 40px -6px rgba(231,200,121,.65)}
.fp-pc .fp-tray::after{display:none}
.fp-pc .fp-cover{inset:0;left:0;border-radius:20px;box-shadow:none}
.fp-pc .fp-cover>img,.fp-pc .fp-loop{width:100%;height:100%;object-fit:cover;object-position:50% 35%}
.fp-pc .fp-cover::before{display:none}
.fp-pc .fp-cover::after{background:linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.25) 55%,transparent 80%),linear-gradient(0deg,rgba(0,0,0,.45),transparent 50%)}
.fp-pc .fp-ttl{position:absolute;z-index:3;left:22px;right:auto;bottom:44px;top:auto;text-align:left;font:900 30px/1 Poppins,sans-serif;letter-spacing:-.02em;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.5)}
.fp-pc .fp-ttl small{display:block;margin-bottom:5px;font:800 10.5px Inter,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#F3D98C}
.fp-pc .fp-tl{position:absolute;z-index:3;left:22px;bottom:20px;top:auto;right:auto;text-align:left;font:600 12.5px Inter,sans-serif;color:rgba(255,255,255,.85)}
.fp-pc .fp-brand{display:none}
.fp-pc .fp-rate{top:14px;right:14px;bottom:auto;left:auto}
.fp-pc .fp-tag{display:none}
.fp-pc.is-idea .fp-tray{background:linear-gradient(135deg,#12A85E,#0A5F38)}
.fp-pc .fp-q{font-size:80px}
.fp-pc .fp-ttl-low{bottom:22px}
.fp-floor{height:96px}
/* HELPURR'S TIP CARD — matches the Studio's */
.fp-tip{display:flex;align-items:center;gap:8px}
.fp-tipp{flex:0 0 auto;width:62px;height:62px;display:block}
.fp-tipp img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(12,122,70,.16));transform-origin:50% 92%;animation:fp-bob 5s ease-in-out infinite}
@keyframes fp-bob{0%,100%{transform:rotate(0)}50%{transform:rotate(-3deg) translateY(-1px)}}
.fp-tipb{position:relative;background:#F0F7F2;border:1px solid #D4E8DC;border-radius:12px;border-bottom-left-radius:3px;padding:9px 13px;font:500 12.5px/1.4 Inter,sans-serif;color:#38473E;max-width:340px;pointer-events:auto}
.fp-tipb::after{content:"";position:absolute;left:-6px;bottom:8px;border:6px solid transparent;border-right-color:#F0F7F2;border-left:0}
.fp-tipb::before{content:"";position:absolute;left:-7px;bottom:7px;border:7px solid transparent;border-right-color:#D4E8DC;border-left:0}
.fp-tipt{display:block;animation:fp-say .4s ease}
.fp-tipn{display:flex;align-items:center;gap:7px;margin-top:7px}
.fp-tipn button{width:22px;height:22px;padding:0;display:grid;place-items:center;border:1px solid #CFE2D6;background:#fff;border-radius:6px;color:#0C7A46;font-size:14px;line-height:1;cursor:pointer}
.fp-tipn button:hover{background:#E6F3EC;border-color:#9CC3AC}
.fp-tipn span{font:700 10.5px Inter,sans-serif;color:#6D8578;min-width:26px;text-align:center;font-variant-numeric:tabular-nums}
.fp-guide{pointer-events:auto}
@media (max-width:760px){
  .fp-flow{height:210px}
  .fp-pc{width:280px;margin-left:-140px;top:14px}
  .fp-pc .fp-ttl{font-size:22px;left:16px;bottom:36px}.fp-pc .fp-tl{left:16px;bottom:14px;font-size:11px}
  .fp-floor{height:20px}
  .fp-tipb{max-width:none;font-size:12px}
}
.fp-floor{display:none}
.fp-guide{position:relative;left:auto;bottom:auto;margin:6px clamp(16px,2.4vw,30px) 18px;max-width:none}
.fp-shape button{white-space:nowrap;padding:0 8px;font-size:9.5px}
@media (max-width:760px){.fp-arrow{display:none}}
/* taller cards (the owner: "wide but not tall… sideways playing cards") — a big cinema frame */
.fp-flow{height:380px}
.fp-pc{width:470px;aspect-ratio:4/3;margin-left:-235px;top:14px}
.fp-pc .fp-ttl{font-size:38px;bottom:52px}
@media (max-width:760px){.fp-flow{height:270px}.fp-pc{width:300px;margin-left:-150px;top:10px}.fp-pc .fp-ttl{font-size:26px;bottom:40px}}
.fp-pc .fp-loop.fp-cut{height:135%;object-position:50% 88%}
/* THE CAST STANDS IN THE HUB — the Presenters line-up, behind the cards */
.fp-top{position:relative;z-index:4;align-items:flex-start;flex-direction:column;gap:16px;max-width:52%;min-height:252px;justify-content:flex-start;box-sizing:border-box}
.fp-acts{justify-content:flex-start;max-width:none}
.fp-cast{position:absolute;z-index:2;top:20px;inset-inline-end:clamp(10px,2vw,28px);height:330px;display:flex;align-items:flex-end;pointer-events:none}
.fp-act-p{position:relative;flex:0 0 auto;height:calc(var(--h) * 300px);margin:0 -13px;animation:fp-enter .6s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i) * 80ms)}
.fp-act-p img{display:block;height:100%;width:auto;filter:drop-shadow(0 14px 16px rgba(40,30,10,.22))}
.fp-act-p{pointer-events:auto;cursor:pointer}
.fp-act-p.is-lead{z-index:3}
@keyframes fp-enter{from{opacity:0;transform:translateY(26px)}}
.fp-stage{z-index:3;margin-top:0}
@media (max-width:760px){
  .fp-top{max-width:none;min-height:0}
  .fp-cast{position:relative;top:auto;inset-inline-end:auto;height:170px;margin:4px 0 -34px;justify-content:center}
  .fp-act-p{height:calc(var(--h) * 158px);margin:0 -5px}
}
/* THE DASHBOARD'S OWN CARD (web.tsx .wd-hero) — the owner, 12-21: "the background color of the card to match the actual dashboard" */
.fp-prem,.fp-qc.fp-qc2{background:radial-gradient(130% 90% at 50% 0,#FEFDF9,#F1EEE3 80%);border-radius:24px;box-shadow:0 6px 22px rgba(12,122,70,.08),inset 0 0 0 1px #D7DCCB}
.fp-prem .fp-amb,.fp-prem .fp-amb2,.fp-prem .fp-beam,.fp-prem .fp-lamp,.fp-qc.fp-qc2::before{display:none}
/* THE ROSETTE RISES FROM BEHIND THE CARD, behind the cast (the owner, 12-21: "make it partial coming from behind the card
   behind the actors") */
.fp-cast{isolation:isolate}
.fp-cast .fp-rose{z-index:-1;top:auto;left:50%;bottom:-280px;width:560px;height:560px;margin:0 0 0 -280px;
  /* ("almost looks neon … needs to be subtler", the same night: the brand gold itself, faint, no boosted colour) */
  background:#B08D3C;filter:none;opacity:.26;-webkit-mask:url(/gstyle-rosette.svg) center/contain no-repeat;mask:url(/gstyle-rosette.svg) center/contain no-repeat}
/* an iPhone saving its battery does not play the card's clip and lays its own grey play button on it: the still is shown instead */
/* (…and an iPhone in Low Power Mode lays its grey play button on a clip it will not play: the clip is not shown until it is really running) */
.fp-loop{opacity:0;animation:none;transition:opacity .5s}.fp-loop.is-live{opacity:1}
.fp-at{position:relative;z-index:4;margin:10px 0 0;text-align:center;font:700 13px/1 Inter,sans-serif;letter-spacing:.06em;font-variant-numeric:tabular-nums;color:#7D5C12}
/* (with the tip box off, the counter is the last thing in the panel: it keeps the room the tip's margin gave it) */
.fp-prem:not(:has(.fp-guide)) .fp-at{margin-bottom:20px}
.fp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (max-width:760px){.fp-cast .fp-rose{width:330px;height:330px;margin-left:-165px;bottom:-131px}}
.fp-prem .fp-k,.fp-qc2 .fp-k{color:#7D5C12}
/* (beside a taller hub the Quick clip box ends where its phone ends) */
/* (no Quick clip on a phone — the owner, 2026-12-22: "They have the creator … Does same thing") */
@media (max-width:760px){.fp-row .fp-qc2,.fp-row .fp-or{display:none}}
/* (a small laptop, or one zoomed to 125%: the phone keeps its side of the page — it had dropped under the cards, where a tester never
   saw it, 2026-12-22 — and the cast stand smaller beside the words) */
@media (min-width:921px) and (max-width:1180px){.fp-row.has-clips{grid-template-columns:minmax(0,1fr) 272px}.fp-row.has-clips .fp-qc2{padding-inline:12px}.fp-row.has-clips .fp-or{inset-inline-start:calc(100% - 288px - 24px)}.fp-row.has-clips .fp-cast{transform:scale(.72);transform-origin:100% 0}[dir=rtl] .fp-row.has-clips .fp-cast{transform-origin:0 0}.fp-row.has-clips .fp-top{max-width:58%}}
@media (min-width:921px){.fp-row.has-clips .fp-qc2{align-self:start;padding-bottom:26px}}
/* DON'T KNOW: Helpurr, wondering */
.fp-pc.is-idea .fp-tray{background:#0E3B26}
.fp-pc .fp-cover.fp-idea{background:radial-gradient(80% 90% at 74% 45%,#2C9A62 0,#12673F 45%,#0A3A25 100%)}
.fp-pc .fp-cover.fp-idea::after{background:linear-gradient(0deg,rgba(5,24,15,.6),transparent 45%)}
.fp-wonder{position:absolute;z-index:2;right:2%;bottom:12%;height:66%;aspect-ratio:1}
.fp-pc .fp-wonder img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;image-rendering:auto;filter:drop-shadow(0 12px 12px rgba(0,0,0,.3));animation:fp-pose-a 5s steps(1) infinite}
.fp-pc .fp-wonder img+img{animation-name:fp-pose-b}
@keyframes fp-pose-a{0%{opacity:1}52%,100%{opacity:0}}
@keyframes fp-pose-b{0%{opacity:0}52%,100%{opacity:1}}
.fp-wonder i{position:absolute;z-index:1;font:900 34px/1 Poppins,sans-serif;font-style:normal;color:#F3D98C;animation:fp-huh 3.4s ease-in-out infinite}
.fp-wonder i:nth-child(1){left:-6%;top:2%}
.fp-wonder i:nth-child(2){left:44%;top:-17%;font-size:46px;animation-delay:-1.1s}
.fp-wonder i:nth-child(3){right:-5%;top:6%;font-size:26px;animation-delay:-2.2s}
@keyframes fp-huh{0%,100%{transform:translateY(5px) rotate(-8deg);opacity:.45}50%{transform:translateY(-6px) rotate(8deg);opacity:1}}
@media (max-width:760px){.fp-wonder{height:64%;bottom:20%}.fp-wonder i{font-size:24px}.fp-wonder i:nth-child(2){font-size:32px}}
@media (prefers-reduced-motion:reduce){.fp-pc .fp-wonder img+img{opacity:0}.fp *{animation:none!important;transition:none!important}}
/* the quick clip's controls are for thumbs, and readable */
.fp-phone{width:min(100%,236px)}
.fp-qc2 .fp-phone .fp-seg button{min-height:30px;padding:0 12px;font-size:12px}
.fp-shape button{min-height:30px;font-size:11px;padding:0 9px}
.fp-tries button{min-height:30px;padding:0 11px;font-size:11.5px}
.fp-pc .fp-ttl small{font-size:11.5px}
.fp-rate{font-size:10.5px}
.fp-tipn button{min-width:30px;min-height:30px}
.fp-ribbon{font-size:11px}
@media (max-width:760px){
  .fp-phone{width:min(100%,268px)}
  .fp-qc2 .fp-phone .fp-seg button,.fp-shape button,.fp-tries button{min-height:36px}
  .fp-shape button{font-size:12px;padding:0 11px}
  /* the three specials: their gold edge and shadow are whole, not cut by the row */
  .fp-trio{padding:6px 16px 46px;margin:-6px -16px -30px;scroll-padding-inline:16px}
}
`;
