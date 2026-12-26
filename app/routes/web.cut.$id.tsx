/* THE CUT EDITOR (the owner, 2026-12-26: "an actual video editor system… so attractive and simple that people come to
 * our app for the editing alone… a highschooler could glance and understand"). ANY video in the Archive opens here as a
 * strip of its own pictures that slides under a gold line, with its sound beneath: tap a piece to grab it, Split at the
 * line, change its speed, mute it, delete it; the DIAMOND between two pieces says how they meet (smooth, bumpy, blended)
 * and one tap blends them. Done saves the cut as a NEW piece; the original is never changed. The rules are cut-edit.ts,
 * the first look at the video cut-prep.server.ts, the render video-edit.server.ts → "cut" (an EDIT_VIDEO job). */
import { json, type LoaderFunctionArgs, type ActionFunctionArgs, type MetaFunction } from "@remix-run/node";
import { useLoaderData, useFetcher } from "@remix-run/react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { db } from "../db.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { useT } from "../lib/ui-lang";
import { TOKEN_COST } from "../lib/plan-config";
import { cleanEdl, isUntouched, piecesFromCuts, cleanSpots, joinOf, canBlend, cutSeconds, pieceSeconds, speedOf, levelAt, CUT_MIN_S, CUT_SPEEDS, type CutPiece } from "../lib/cut-edit";
import type { CutPrep } from "../lib/cut-prep.server";

export const meta: MetaFunction = () => [{ title: "Editor · EasyMode" }];

async function videoOf(request: Request, id: string) {
  const { shop } = await requireWebIdentity(request);
  const a = await db.asset.findFirst({ where: { id, shopId: shop.id }, select: { id: true, title: true, bodyJson: true, metaJson: true } });
  if (!a) throw new Response("Video not found", { status: 404 });
  let videoUrl = "", hasShots = false;
  try { videoUrl = String(JSON.parse(a.bodyJson || "{}").videoUrl || ""); } catch { /* no video */ }
  try { const m = JSON.parse(a.metaJson || "{}"); hasShots = Array.isArray(m.shots) && m.shots.length > 0; } catch { /* plain */ }
  if (!videoUrl) throw new Response("That piece is not a video", { status: 404 });
  return { shop, a, videoUrl, hasShots };
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { a, videoUrl, hasShots } = await videoOf(request, params.id || "");
  // THE FIRST LOOK (the strip, the cuts, the sound) is asked for by the page once it is up: it takes a few seconds the first time
  if (new URL(request.url).searchParams.get("prep") === "1") {
    try { const { cutPrep } = await import("../lib/cut-prep.server"); return json({ prep: await cutPrep(videoUrl) }); }
    catch (e) { console.error(`[cut] first look failed: ${e instanceof Error ? e.message.slice(0, 300) : e}`); return json({ prep: null }); }
  }
  return json({ id: a.id, title: a.title || "Video", videoUrl, hasShots, cost: TOKEN_COST.videoEdit });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const { shop, a, videoUrl } = await videoOf(request, params.id || "");
  const lang = await readUiLang(request);
  const form = await request.formData();
  if (form.get("intent") !== "save") return json({ error: tr(lang, "Unknown edit.") }, { status: 400 });
  let dur = 0;
  try { const { cutPrep } = await import("../lib/cut-prep.server"); dur = (await cutPrep(videoUrl)).dur; } catch { /* said below */ }
  const pieces = cleanEdl(form.get("edl"), dur);
  if (!Array.isArray(pieces)) return json({ error: tr(lang, pieces.error) });
  if (isUntouched(pieces, dur)) return json({ error: tr(lang, "Nothing has changed yet.") });
  const making = await db.job.count({ where: { shopId: shop.id, type: "EDIT_VIDEO", status: { in: ["PENDING", "IN_PROGRESS"] } } });
  if (making >= 3) return json({ error: tr(lang, "Three cuts are already being saved. Wait for one to land in your Archive.") });
  const { refundTokens, spendTokens } = await import("../lib/tokens.server");
  const { enqueueJob } = await import("../lib/job-queue.server");
  const cost = TOKEN_COST.videoEdit;
  let owed = 0, extra = 0;
  try {
    const paid = await spendTokens(shop.id, cost); owed = cost; extra = paid.fromExtra;
    await enqueueJob(shop.id, "EDIT_VIDEO", { sourceVideoUrl: videoUrl, editOp: "cut", edl: JSON.stringify(pieces), title: `${(a.title || "Video").slice(0, 70)} (cut)`, cutOf: a.id, prePaid: true, chargedTokens: cost, chargedFromExtra: extra });
    owed = 0;
    return json({ ok: true });
  } catch (e) {
    if (owed > 0) { try { await refundTokens(shop.id, owed, extra); } catch { /* the owed-refund path logs inside */ } }
    if (e instanceof Error && e.name === "InsufficientTokensError") return json({ error: e.message });
    console.error("[cut] could not be queued:", e instanceof Error ? e.message : e);
    return json({ error: tr(lang, "Couldn't save the cut. Try again in a moment.") });
  }
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const JW = 20; // the room a join's diamond takes between two pieces

type Geo = { H: number; PPS: number; TW: number };
const PieceCol = memo(function PieceCol({ p, i, on, start, geo, prep, spots, onPick }: { p: CutPiece; i: number; on: boolean; start: number; geo: Geo; prep: CutPrep; spots: number[]; onPick: (i: number) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const W = (p.b - p.a) * geo.PPS, s = speedOf(p);
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const R = Math.min(2, window.devicePixelRatio || 1); c.width = Math.max(1, Math.round(W * R)); c.height = 30 * R;
    const g = c.getContext("2d"); if (!g) return;
    g.scale(R, R); g.clearRect(0, 0, W, 30); g.fillStyle = p.mute ? "#3A4D42" : on ? "#F2C14E" : "#8FE5B5";
    for (let x = 1; x < W - 2; x += 4) { const h = Math.max(2, levelAt(prep.levels, p.a + x / geo.PPS) * 26); g.fillRect(x, 15 - h / 2, 2.4, h); }
  }, [W, on, p.a, p.mute, geo.PPS, prep.levels]);
  const tiles: Array<{ w: number; x: number }> = [];
  for (let x = 0; x < W - 0.5; x += geo.TW) tiles.push({ w: Math.min(geo.TW, W - x), x: -Math.min(prep.tiles - 1, Math.floor((p.a + x / geo.PPS) / prep.per)) * geo.TW });
  const ticks: number[] = [];
  for (let t = Math.ceil(start / 2) * 2; t < start + pieceSeconds(p) - 0.4; t += 2) ticks.push(t);
  return (
    <button type="button" className={`ce-col${on ? " on" : ""}`} style={{ width: W }} onClick={() => onPick(i)} aria-pressed={on} aria-label={`${i + 1}`}>
      <span className="ce-rul">
        {ticks.map((t) => <u key={t} style={{ left: (t - start) * s * geo.PPS }}>{fmt(t)}</u>)}
        {!p.mute && spots.filter((k) => k > p.a + CUT_MIN_S && k < p.b - CUT_MIN_S).map((k) => <s key={k} style={{ left: (k - p.a) * geo.PPS }} />)}
      </span>
      <span className="ce-pic">
        {tiles.map((tl, k) => <i key={k} style={{ width: tl.w, backgroundImage: `url(${prep.strip})`, backgroundPositionX: tl.x }} />)}
        <em>{i + 1}{s !== 1 ? ` · ${s}×` : ""}{p.mute ? " · 🔇" : ""}</em>
      </span>
      <span className="ce-snd"><canvas ref={cv} /></span>
    </button>
  );
});

export default function CutEditor() {
  const d = useLoaderData<typeof loader>() as { id: string; title: string; videoUrl: string; hasShots: boolean; cost: number };
  const t = useT();
  const look = useFetcher<{ prep: CutPrep | null }>();
  const save = useFetcher<{ ok?: boolean; error?: string }>();
  const [pieces, setPieces] = useState<CutPiece[]>([]);
  const [sel, setSel] = useState(-1);
  const [hist, setHist] = useState<string[]>([]);
  const [sheet, setSheet] = useState<null | { k: "join"; i: number } | { k: "speed" } | { k: "save" }>(null);
  const [big, setBig] = useState(false);
  const [pos, setPos] = useState({ i: 0, src: 0 });
  const [playing, setPlaying] = useState(false);
  const v = useRef<HTMLVideoElement>(null), sc = useRef<HTMLDivElement>(null), auto = useRef(false), cur = useRef(0), pcs = useRef(pieces);
  pcs.current = pieces;
  const prep = look.data?.prep || null, failed = look.state === "idle" && look.data != null && !look.data.prep;

  useEffect(() => { if (look.state === "idle" && look.data == null) look.load(`/web/cut/${d.id}?prep=1`); }, [d.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (prep) setPieces(piecesFromCuts(prep.cuts, prep.dur)); }, [prep]);
  useEffect(() => { const m = window.matchMedia("(min-width:900px)"), f = () => setBig(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);

  const geo = useMemo<Geo>(() => { const H = big ? 96 : 76; return { H, PPS: big ? 62 : 70, TW: prep ? prep.tileW * (H / prep.tileH) : 100 }; }, [big, prep]);
  const spots = useMemo(() => (prep ? cleanSpots(prep.levels) : []), [prep]);
  const starts = useMemo(() => { let s = 0; return pieces.map((p) => { const at = s; s += pieceSeconds(p); return at; }); }, [pieces]);
  const xOf = useCallback((i: number, src: number) => { let x = 0; const ps = pcs.current; for (let k = 0; k < i; k++) x += (ps[k].b - ps[k].a) * geo.PPS + JW; return x + Math.max(0, src - (ps[i]?.a || 0)) * geo.PPS; }, [geo.PPS]);
  const posAt = useCallback((x: number) => { const ps = pcs.current; let at = 0; for (let k = 0; k < ps.length; k++) { const w = (ps[k].b - ps[k].a) * geo.PPS; if (x <= at + w + JW || k === ps.length - 1) return { i: k, src: Math.min(ps[k].b - 0.02, ps[k].a + Math.max(0, (x - at) / geo.PPS)) }; at += w + JW; } return { i: 0, src: 0 }; }, [geo.PPS]);

  // the film follows the strip when the maker slides it; the strip follows the film while it plays
  const onScroll = () => {
    if (!sc.current || !pcs.current.length) return;
    const p = posAt(sc.current.scrollLeft); setPos(p);
    if (auto.current) return;
    cur.current = p.i;
    const el = v.current; if (el && Math.abs(el.currentTime - p.src) > 0.05) el.currentTime = p.src;
  };
  // a change to the pieces moves what lies under the gold line: read it again (no scroll happened to say so)
  useEffect(() => { onScroll(); }, [pieces, geo.PPS]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = v.current, ps = pcs.current;
      if (el && !el.paused && ps.length) {
        let c = ps[Math.min(cur.current, ps.length - 1)];
        if (el.currentTime >= c.b - 0.04) {
          if (cur.current + 1 < ps.length) { cur.current += 1; c = ps[cur.current]; if (Math.abs(el.currentTime - c.a) > 0.08) el.currentTime = c.a; }
          else el.pause();
        }
        el.playbackRate = speedOf(c); el.muted = !!c.mute;
        if (sc.current) { auto.current = true; sc.current.scrollLeft = xOf(cur.current, Math.max(c.a, el.currentTime)); requestAnimationFrame(() => { auto.current = false; }); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [xOf]);
  const play = () => {
    const el = v.current; if (!el || !pieces.length) return;
    if (!el.paused) { el.pause(); return; }
    const last = pieces.length - 1;
    if (pos.i === last && pos.src >= pieces[last].b - 0.15) { cur.current = 0; el.currentTime = pieces[0].a; if (sc.current) sc.current.scrollLeft = 0; }
    else cur.current = pos.i;
    void el.play();
  };

  const change = (next: CutPiece[]) => { setHist((h) => [...h.slice(-39), JSON.stringify(pieces)]); setPieces(next); setSel(-1); };
  const pick = useCallback((i: number) => setSel((s) => (s === i ? -1 : i)), []);
  const here = pieces[pos.i];
  const canSplit = !!here && pos.src - here.a >= CUT_MIN_S && here.b - pos.src >= CUT_MIN_S;
  const onClean = canSplit && !here.mute && spots.some((k) => Math.abs(k - pos.src) < 0.28);
  const joins = pieces.slice(0, -1).map((p, i) => joinOf(p, pieces[i + 1], prep?.levels || []));
  const bumpy = joins.filter((j) => j.kind === "bumpy").length;
  const fixable = pieces.some((p, i) => joins[i]?.kind === "bumpy" && canBlend(p, pieces[i + 1]));
  const split = () => { if (!canSplit) return; const p = here, first: CutPiece = { ...p, b: Math.round(pos.src * 1000) / 1000 }; delete first.blend; change([...pieces.slice(0, pos.i), first, { ...p, a: first.b }, ...pieces.slice(pos.i + 1)]); };
  const del = () => { if (sel < 0 || pieces.length < 2) return; const next = pieces.filter((_, i) => i !== sel).map((p) => ({ ...p })); if (sel > 0) delete next[sel - 1].blend; change(next); };
  const smoothAll = () => change(pieces.map((p, i) => (joins[i]?.kind === "bumpy" && canBlend(p, pieces[i + 1]) ? { ...p, blend: true } : p)));
  const setBlend = (i: number, on: boolean) => { change(pieces.map((p, k) => { if (k !== i) return p; const n = { ...p }; if (on) n.blend = true; else delete n.blend; return n; })); setSheet(null); };
  const setSpeed = (s: number) => { if (sel < 0) return; const i = sel; setHist((h) => [...h.slice(-39), JSON.stringify(pieces)]); setPieces(pieces.map((p, k) => { if (k !== i) return p; const n = { ...p }; if (s === 1) delete n.speed; else n.speed = s; return n; })); setSheet(null); };
  const mute = () => { if (sel < 0) return; const i = sel; setHist((h) => [...h.slice(-39), JSON.stringify(pieces)]); setPieces(pieces.map((p, k) => { if (k !== i) return p; const n = { ...p }; if (p.mute) delete n.mute; else n.mute = true; return n; })); };
  const undo = () => { const last = hist[hist.length - 1]; if (!last) return; setPieces(JSON.parse(last)); setHist(hist.slice(0, -1)); setSel(-1); };

  const untouched = !prep || isUntouched(pieces, prep.dur);
  const saving = save.state !== "idle", saved = !!save.data?.ok && !saving;
  const doSave = () => { save.submit({ intent: "save", edl: JSON.stringify(pieces) }, { method: "post" }); setSheet(null); };
  const lv = prep && here && !here.mute ? levelAt(prep.levels, pos.src) : 0;
  const now = (starts[pos.i] || 0) + (here ? (pos.src - here.a) / speedOf(here) : 0);
  const grabbed = sel >= 0 ? pieces[sel] : null;
  const J = sheet?.k === "join" ? joins[sheet.i] : null;

  let head = t("Slide the film under the gold line"), body = t("Tap a piece to grab it. Gold arrows mark the clean places to cut.");
  if (saved) { head = t("Saved! Your cut is being made"); body = t("It lands in your Archive in about a minute. Your original stays as it was."); }
  else if (saving) { head = t("Saving your cut…"); body = t("One moment."); }
  else if (save.data?.error) { head = t("That didn't save"); body = save.data.error; }
  else if (grabbed) { head = t("You grabbed piece {n} · {s} seconds", { n: sel + 1, s: pieceSeconds(grabbed).toFixed(1) }); body = t("Change its speed, mute it, or delete it. Tap it again to let go."); }
  else if (onClean) { head = t("Clean place to cut"); body = t("It is quiet right here. Split now and the cut will feel natural."); }

  return (
    <main className="ce">
      <style>{CSS}</style>
      <header className="ce-top">
        <a href="/web/archive">‹ {t("Archive")}</a>
        <h1>{d.title}</h1>
        <button type="button" className="ce-rnd" onClick={undo} disabled={!hist.length} aria-label={t("Undo")} title={t("Undo")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14 4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></svg></button>
        <button type="button" className="ce-save" onClick={() => setSheet({ k: "save" })} disabled={untouched || saving || saved}>{t("Done")}</button>
      </header>
      <section className="ce-stage">
        <div className="ce-view" style={prep ? { aspectRatio: `${prep.w} / ${prep.h}` } : undefined}>
          <video ref={v} src={d.videoUrl} playsInline preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onClick={play} />
          {pieces.length > 0 && <span className="ce-pill">{t("Piece {n} of {total}", { n: pos.i + 1, total: pieces.length })}</span>}
        </div>
        <div className="ce-side">
          <div className={`ce-now${grabbed || saved ? " hot" : ""}`} role="status">
            <img src="/familiar-px.png" alt="" />
            <div><b>{head}</b><span>{body}{saved && <> <a href="/web/archive">{t("Open the Archive")}</a></>}</span></div>
          </div>
          <div className="ce-how">
            <h3>{t("How it works")}</h3>
            <div><b>{t("Slide")}</b>{t("Drag the film under the gold line.")}</div>
            <div><b>{t("Grab")}</b>{t("Tap a piece to grab it. Split first to grab less.")}</div>
            <div><b>{t("Joins")}</b>{t("Tap a diamond to blend two pieces together.")}</div>
            <div><b>{t("Done")}</b>{t("Saves a new video. Your original is never changed.")}</div>
          </div>
          {d.hasShots && <a className="ce-swap" href={`/web/filmedit/${d.id}`}>{t("Swap an actor or retake a scene")} ›</a>}
        </div>
      </section>
      <section className="ce-deck" style={{ ["--ce-h" as string]: `${geo.H}px` }}>
        <div className="ce-bar">
          <button type="button" className="ce-play" onClick={play} disabled={!prep} aria-label={playing ? t("Pause") : t("Play")}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff">{playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4.5v15l13-7.5z" />}</svg>
          </button>
          <span className="ce-time">{fmt(now)} <i>/ {fmt(cutSeconds(pieces))}</i></span>
          <span className="ce-meter" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} className={`${lv * 12 > k + 0.2 ? "on" : ""}${k > 9 ? " h" : k > 7 ? " w" : ""}`} style={{ height: 8 + k * 1.6 }} />)}</span>
          {prep && <span className="ce-count"><b>{pieces.length}</b> {t("pieces")}<br />{bumpy ? t("{n} bumpy joins", { n: bumpy }) : t("all joins smooth")}</span>}
        </div>
        {!prep ? (
          <div className="ce-wait">{failed ? t("This video could not be opened for editing. Try again in a moment.") : t("Getting your video ready…")}</div>
        ) : (
          <>
            <div className="ce-lane">
              <div className="ce-head" />
              <div className="ce-scroll" ref={sc} onScroll={onScroll}>
                <div className="ce-track">
                  {pieces.map((p, i) => (
                    <span key={`${p.a}-${p.b}-${i}`} className="ce-cell">
                      <PieceCol p={p} i={i} on={i === sel} start={starts[i]} geo={geo} prep={prep} spots={spots} onPick={pick} />
                      {i < pieces.length - 1 && <button type="button" className={`ce-join ${joins[i].kind}`} onClick={() => setSheet({ k: "join", i })} aria-label={joins[i].kind === "bumpy" ? t("Bumpy join") : joins[i].kind === "blend" ? t("Blended join") : t("Smooth join")}><span /></button>}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="ce-key"><span><i />{t("smooth join")}</span><span><i className="b" />{t("bumpy join, tap to blend")}</span><span><i className="t" />{t("clean place to cut")}</span></div>
            <div className="ce-tools">
              <button type="button" className={`ce-tool${onClean ? " clean" : ""}`} onClick={split} disabled={!canSplit}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" /></svg><span>{t("Split")}{onClean ? " ✓" : ""}</span><small>{t("Cut at the gold line")}</small></button>
              <button type="button" className="ce-tool gold" onClick={smoothAll} disabled={!fixable}><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9zM19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z" /></svg><span>{t("Smooth")}</span><small>{t("Blend every bumpy join")}</small></button>
              <button type="button" className="ce-tool" onClick={() => setSheet({ k: "speed" })} disabled={!grabbed}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg><span>{t("Speed")}</span><small>{t("Slower or faster")}</small></button>
              <button type="button" className="ce-tool" onClick={mute} disabled={!grabbed}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" />{grabbed?.mute ? <path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" /> : <path d="m16 9 5 6M21 9l-5 6" />}</svg><span>{grabbed?.mute ? t("Unmute") : t("Mute")}</span><small>{t("Sound off for this piece")}</small></button>
              <button type="button" className="ce-tool del" onClick={del} disabled={!grabbed || pieces.length < 2}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg><span>{t("Delete")}</span><small>{t("Take this piece out")}</small></button>
            </div>
          </>
        )}
      </section>
      {sheet && <div className="ce-shade" onClick={() => setSheet(null)} />}
      {sheet && (
        <aside className="ce-sheet" role="dialog" aria-modal="true">
          <div className="ce-grab" />
          {sheet.k === "join" && J && (() => { const i = sheet.i, ok = canBlend(pieces[i], pieces[i + 1]); return (<>
            <h2>{J.kind === "bumpy" ? t("This join is a little bumpy") : J.kind === "blend" ? t("This join is blended") : t("This join is smooth")}</h2>
            <p>{J.kind === "blend" ? t("Picture and sound melt from one piece into the next.") : J.why === "jump" ? t("Something was taken out here, so the picture jumps.") : J.why === "talk" ? t("This cut lands while someone is talking.") : t("The two pieces meet in a quiet moment. Nothing to fix.")}</p>
            {J.kind === "blend"
              ? <button type="button" className="ce-go ghost" onClick={() => setBlend(i, false)}>{t("Make it a straight cut again")}</button>
              : ok ? <button type="button" className="ce-go" onClick={() => setBlend(i, true)}>{t("Blend them together")}<small>{t("Free. Picture and sound melt across the cut.")}</small></button>
              : <p className="ce-note">{t("These pieces are too short to blend.")}</p>}
          </>); })()}
          {sheet.k === "speed" && grabbed && (<>
            <h2>{t("Speed")}</h2>
            <p>{t("Only for the piece you grabbed.")}</p>
            <div className="ce-opts">{CUT_SPEEDS.map((s) => <button type="button" key={s} className={speedOf(grabbed) === s ? "on" : ""} onClick={() => setSpeed(s)}><span>{s === 0.5 ? "🐢" : s === 1 ? "▶️" : s === 1.5 ? "🐇" : "⚡"}</span><div><b>{s === 0.5 ? t("Slow motion") : s === 1 ? t("Normal") : s === 1.5 ? t("A bit faster") : t("Double speed")}</b><small>{s}×</small></div></button>)}</div>
          </>)}
          {sheet.k === "save" && (<>
            <h2>{t("Save this cut?")}</h2>
            <p>{t("It is saved as a new video, {len} long. Your original stays exactly as it was.", { len: fmt(cutSeconds(pieces)) })}</p>
            <button type="button" className="ce-go" onClick={doSave}>{t("Save my cut")}<small>{t("{n} tokens · ready in about a minute", { n: d.cost })}</small></button>
          </>)}
        </aside>
      )}
    </main>
  );
}

const CSS = `
.ce{--cream:#F4F1E6;--card:#FEFDF9;--ink:#14201A;--soft:#4A554E;--line:#D7DCCB;--green:#0C7A46;--green2:#12A85E;--mint:#8FE5B5;--gold:#F2C14E;--amber:#FF9F43;--deck:#101A15;--deck2:#1B2922;--deck3:#26372E;max-width:1240px;margin:0 auto;padding:10px max(12px,env(safe-area-inset-left)) 28px;display:grid;gap:10px;color:var(--ink)}
.ce *{box-sizing:border-box}.ce>*,.ce-stage>*{min-width:0}
.ce button{font-family:inherit;cursor:pointer;border:0;color:inherit;background:none}
.ce button:focus-visible,.ce a:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.ce-top{display:flex;align-items:center;gap:8px}
.ce-top a{color:var(--green);font-weight:700;font-size:14px;text-decoration:none;white-space:nowrap;min-height:44px;display:inline-flex;align-items:center}
.ce-top h1{flex:1;min-width:0;margin:0;font:800 18px/1.2 Poppins,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ce-rnd{width:44px;height:44px;border-radius:99px;background:var(--card)!important;box-shadow:0 0 0 1.5px var(--line);display:grid;place-items:center;color:var(--ink)!important}
.ce-rnd:disabled{opacity:.35}
.ce-save{min-height:44px;padding:0 20px;border-radius:99px;background:linear-gradient(100deg,var(--green2),var(--green))!important;color:#fff!important;font:800 14.5px Poppins,system-ui,sans-serif;box-shadow:0 8px 18px -10px rgba(12,122,70,.9)}
.ce-save:disabled{opacity:.45;box-shadow:none}
.ce-stage{display:grid;gap:10px}
.ce-view{position:relative;border-radius:22px;overflow:hidden;background:#0c120f;aspect-ratio:16/9;max-height:46vh;margin:0 auto;max-width:100%;box-shadow:0 22px 40px -26px rgba(20,32,26,.7),0 0 0 1px rgba(20,32,26,.12)}
.ce-view video{width:100%;height:100%;display:block;object-fit:contain;cursor:pointer}
.ce-pill{position:absolute;left:11px;top:11px;padding:5px 11px;border-radius:99px;background:rgba(16,26,21,.78);color:#fff;font-weight:700;font-size:12px}
.ce-side{display:contents}
.ce-now{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:18px;background:var(--card);box-shadow:0 0 0 1.5px var(--line)}
.ce-now img{width:40px;height:40px;image-rendering:pixelated;flex:none}
.ce-now b{display:block;font:700 15px/1.25 Poppins,system-ui,sans-serif}.ce-now span{display:block;color:var(--soft);font-size:13.5px;line-height:1.35}
.ce-now a{color:var(--green);font-weight:700}
.ce-now.hot{box-shadow:0 0 0 2.5px var(--gold);background:#FFFBEA}
.ce-how{display:none}
.ce-swap{color:var(--green);font-weight:700;font-size:14px;text-decoration:none;min-height:44px;display:inline-flex;align-items:center;padding:0 4px}
.ce-deck{border-radius:26px;background:linear-gradient(180deg,#16231C,var(--deck));color:#fff;padding:12px 0;overflow:hidden;box-shadow:0 26px 44px -30px rgba(20,32,26,.9),inset 0 1px 0 rgba(255,255,255,.07)}
.ce-bar{display:flex;align-items:center;gap:11px;padding:0 14px 10px}
.ce-play{width:54px;height:54px;border-radius:99px;background:linear-gradient(140deg,var(--green2),var(--green))!important;display:grid;place-items:center;box-shadow:0 0 0 3px rgba(255,255,255,.13),0 10px 20px -8px rgba(18,168,94,.8);flex:none}
.ce-play:disabled{opacity:.4}
.ce-time{font-weight:700;font-size:17px;font-variant-numeric:tabular-nums;white-space:nowrap}.ce-time i{font-style:normal;color:#8FA197;font-size:13px}
.ce-meter{display:flex;align-items:flex-end;gap:3px;height:26px}
.ce-meter i{width:5px;border-radius:2px;background:#2C3E34}
.ce-meter i.on{background:var(--mint)}.ce-meter i.on.w{background:var(--gold)}.ce-meter i.on.h{background:#FF6B5E}
.ce-count{margin-left:auto;font-weight:600;font-size:12.5px;color:#B8C7BD;text-align:right;line-height:1.3}.ce-count b{color:#fff;font-size:14px}
.ce-wait{padding:34px 16px;text-align:center;color:#B8C7BD;font-weight:600;background:linear-gradient(100deg,transparent 30%,rgba(143,229,181,.12) 50%,transparent 70%);background-size:220% 100%;animation:ce-sh 1.4s linear infinite}
@keyframes ce-sh{to{background-position:-220% 0}}
.ce-lane{position:relative}
.ce-scroll{overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain}.ce-scroll::-webkit-scrollbar{display:none}
.ce-track{display:flex;align-items:stretch;padding:0 50%;width:max-content}
.ce-cell{display:flex;align-items:stretch}
.ce-col{position:relative;flex:none;display:grid!important;grid-template-rows:17px var(--ce-h) 30px;gap:4px;padding:0!important;text-align:left;border-radius:0!important;min-height:0!important}
.ce-rul{position:relative;display:block;font-weight:600;font-size:10px;color:#7F9388}
.ce-rul u{position:absolute;top:0;text-decoration:none;padding-left:4px;border-left:1px solid #3A4D42;height:15px;line-height:11px}
.ce-rul s{position:absolute;bottom:-3px;margin-left:-5px;border:5px solid transparent;border-top:7px solid var(--gold);filter:drop-shadow(0 0 4px rgba(242,193,78,.9))}
.ce-pic{position:relative;display:flex;border-radius:12px;overflow:hidden;background:#223;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.ce-pic i{display:block;height:100%;background-size:auto 100%;background-repeat:no-repeat;flex:none}
.ce-pic em{position:absolute;left:6px;top:6px;font-weight:700;font-size:10.5px;font-style:normal;background:rgba(16,26,21,.75);padding:1px 7px;border-radius:99px;z-index:4}
.ce-col.on .ce-pic{box-shadow:0 0 0 3px var(--gold),0 0 22px rgba(242,193,78,.55)}
.ce-col.on .ce-pic::before,.ce-col.on .ce-pic::after{content:"";position:absolute;top:0;bottom:0;width:11px;background:var(--gold) center/3px 20px no-repeat linear-gradient(#7a5a06,#7a5a06);z-index:3}
.ce-col.on .ce-pic::before{left:0}.ce-col.on .ce-pic::after{right:0}
.ce-snd{display:block;border-radius:8px;background:var(--deck2);overflow:hidden}.ce-snd canvas{display:block;width:100%;height:30px}
.ce-join{position:relative;flex:none;width:20px;display:grid!important;grid-template-rows:17px var(--ce-h) 1fr;gap:4px;z-index:5;padding:0!important;min-height:0!important}
.ce-join::after{content:"";position:absolute;inset:0 -12px}
.ce-join span{grid-row:2;align-self:center;justify-self:center;width:15px;height:15px;border-radius:5px;transform:rotate(45deg);background:var(--green2);box-shadow:0 0 0 2.5px var(--deck),0 0 12px rgba(18,168,94,.9)}
.ce-join.bumpy span{background:var(--amber);box-shadow:0 0 0 2.5px var(--deck),0 0 14px rgba(255,159,67,.95);animation:ce-pu 1.6s ease-in-out infinite}
.ce-join.blend span{background:linear-gradient(135deg,var(--mint),var(--gold));box-shadow:0 0 0 2.5px var(--deck),0 0 14px rgba(242,193,78,.9)}
@keyframes ce-pu{50%{transform:rotate(45deg) scale(1.25)}}
.ce-head{position:absolute;left:50%;top:10px;bottom:-2px;width:3px;margin-left:-1.5px;background:var(--gold);border-radius:3px;pointer-events:none;z-index:6;box-shadow:0 0 0 1px rgba(16,26,21,.7),0 0 12px rgba(242,193,78,.7)}
.ce-head::before{content:"";position:absolute;left:-7.5px;top:-9px;border:9px solid transparent;border-top:11px solid var(--gold)}
.ce-key{display:flex;flex-wrap:wrap;justify-content:center;gap:5px 14px;padding:9px 12px 0;font-weight:600;font-size:11.5px;color:#B8C7BD}
.ce-key i{display:inline-block;width:9px;height:9px;border-radius:3px;transform:rotate(45deg);margin-right:7px;background:var(--green2)}
.ce-key i.b{background:var(--amber)}.ce-key i.t{transform:none;width:0;height:0;border-radius:0;background:none;border:5px solid transparent;border-top:7px solid var(--gold);vertical-align:-5px;margin-right:5px}
.ce-tools{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;padding:11px 11px 0}
.ce-tool{min-height:68px;border-radius:18px;background:var(--deck3)!important;color:#fff!important;display:grid!important;place-items:center;align-content:center;gap:4px;font-weight:700;font-size:12.5px;padding:6px 2px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}
.ce-tool svg{width:23px;height:23px}.ce-tool small{display:none}
.ce-tool:disabled{opacity:.34}
.ce-tool.gold{background:linear-gradient(140deg,#F7D26B,#E0A921)!important;color:#2c2100!important;box-shadow:0 10px 20px -12px rgba(242,193,78,.95)}
.ce-tool.clean{box-shadow:0 0 0 2.5px var(--gold),0 0 18px rgba(242,193,78,.55)}
.ce-tool.del:not(:disabled){color:#FFB4AB!important}
.ce-shade{position:fixed;inset:0;background:rgba(20,32,26,.5);z-index:60}
.ce-sheet{position:fixed;left:0;right:0;bottom:0;z-index:61;background:var(--card);color:var(--ink);border-radius:26px 26px 0 0;padding:10px 16px calc(20px + env(safe-area-inset-bottom));max-height:88vh;overflow:auto;animation:ce-up .24s cubic-bezier(.2,.8,.2,1)}
@keyframes ce-up{from{transform:translateY(40px);opacity:0}}
.ce-grab{width:44px;height:5px;border-radius:9px;background:var(--line);margin:0 auto 12px}
.ce-sheet h2{margin:0 0 3px;font:800 21px Poppins,system-ui,sans-serif}
.ce-sheet p{margin:0 0 12px;color:var(--soft);font-size:14.5px}
.ce-note{font-weight:600}
.ce-opts{display:grid;gap:8px}
.ce-opts button{display:flex!important;align-items:center;gap:12px;text-align:left;min-height:60px;padding:9px 13px!important;border-radius:18px;background:#fff!important;box-shadow:0 0 0 1.5px var(--line);width:100%;color:var(--ink)!important}
.ce-opts button.on{box-shadow:0 0 0 2.5px var(--green);background:#EAF6EE!important}
.ce-opts b{display:block;font:700 15px Poppins,system-ui,sans-serif}.ce-opts small{color:var(--soft);font-size:13px}
.ce-opts span{width:42px;height:42px;border-radius:14px;background:#EAF6EE;display:grid;place-items:center;font-size:20px;flex:none}
.ce-go{width:100%;min-height:56px;border-radius:18px;background:linear-gradient(100deg,var(--green2) 30%,var(--green))!important;color:#fff!important;font:800 17px Poppins,system-ui,sans-serif;box-shadow:0 12px 22px -12px rgba(12,122,70,.95)}
.ce-go small{display:block;font:600 12.5px Inter,system-ui,sans-serif;opacity:.9}
.ce-go.ghost{background:#fff!important;color:var(--ink)!important;box-shadow:0 0 0 1.5px var(--line)}
@media(min-width:900px){
  .ce{padding-top:16px;gap:14px}.ce-top h1{font-size:24px}
  .ce-stage{grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);align-items:start}
  .ce-view{max-height:52vh}
  .ce-side{display:grid;gap:12px}
  .ce-how{display:grid;gap:8px;padding:14px;border-radius:18px;background:var(--card);box-shadow:0 0 0 1.5px var(--line)}
  .ce-how h3{margin:0;font:800 15px Poppins,system-ui,sans-serif}.ce-how div{display:flex;gap:10px;font-size:13.5px;color:var(--soft)}.ce-how b{color:var(--ink);min-width:64px}
  .ce-tools{grid-template-columns:repeat(5,minmax(0,180px));justify-content:center;gap:10px}
  .ce-tool{min-height:70px;grid-template-columns:auto auto;justify-content:center;column-gap:10px;row-gap:0;font-size:15px;text-align:left;place-items:center start}
  .ce-tool svg{grid-row:1/3}.ce-tool small{display:block;font-weight:500;font-size:11.5px;opacity:.75}
  .ce-sheet{left:auto;right:max(18px,calc(50vw - 602px));bottom:auto;top:120px;width:410px;border-radius:26px;box-shadow:0 30px 60px -30px rgba(20,32,26,.8)}
  .ce-grab{display:none}.ce-shade{background:rgba(20,32,26,.28)}
}
@media(prefers-reduced-motion:reduce){.ce-join.bumpy span,.ce-wait,.ce-sheet{animation:none}}
`;
