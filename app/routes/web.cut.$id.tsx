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
import { isAdminEmail } from "../lib/admin.server";
import { HelpurrBar, HELPURR_CSS } from "../components/film/HelpurrBar";
import { capsFromHeard, cutCapStyleOf, edlParts, CAP_MAX, CUT_CAP_STYLES, CUT_SPEEDS, type CutCapStyle, cleanEdl, isUntouched, piecesFromCuts, cleanSpots, joinOf, canBlend, cutSeconds, pieceSeconds, speedOf, levelAt, altPath, altOk, fixTokens, fixCharge, cutFixOpen, fixWords, fixWantsSound, fixBig, fixEngineOf, CUT_MIN_S, FIX_ENGINES, FIX_WORDS_MAX, type CutPiece, type FixEngine } from "../lib/cut-edit";
import type { CutPrep } from "../lib/cut-prep.server";

export const meta: MetaFunction = () => [{ title: "Editor · EasyMode" }];

async function videoOf(request: Request, id: string) {
  const { shop, account } = await requireWebIdentity(request);
  const a = await db.asset.findFirst({ where: { id, shopId: shop.id }, select: { id: true, title: true, bodyJson: true, metaJson: true } });
  if (!a) throw new Response("Video not found", { status: 404 });
  let videoUrl = "", hasShots = false;
  try { videoUrl = String(JSON.parse(a.bodyJson || "{}").videoUrl || ""); } catch { /* no video */ }
  try { const m = JSON.parse(a.metaJson || "{}"); hasShots = Array.isArray(m.shots) && m.shots.length > 0; } catch { /* plain */ }
  if (!videoUrl) throw new Response("That piece is not a video", { status: 404 });
  // DESCRIBE AN EDIT sends a stretch to a video engine nobody has watched an answer from yet: the owner's door only, until one has been
  const admin = isAdminEmail(account.email);
  return { shop, a, videoUrl, hasShots, canFix: cutFixOpen(admin), admin };
}
/** how a job's payload names this video (the address as JSON writes it) */
const inPayload = (videoUrl: string) => JSON.stringify(videoUrl).slice(1, -1);

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { shop, a, videoUrl, hasShots, canFix, admin } = await videoOf(request, params.id || "");
  const q = new URL(request.url).searchParams;
  // THE FIRST LOOK (the strip, the cuts, the sound) is asked for by the page once it is up: it takes a few seconds the first time
  if (q.get("prep") === "1") {
    try { const { cutPrep, ensureProxy, proxyOf } = await import("../lib/cut-prep.server"); const prep = await cutPrep(videoUrl); ensureProxy(videoUrl); return json({ prep, proxy: proxyOf(videoUrl) }); }
    catch (e) { console.error(`[cut] first look failed: ${e instanceof Error ? e.message.slice(0, 300) : e}`); return json({ prep: null }); }
  }
  // WHAT IS SAID in it, word by word (the page writes each scene's caption from these). Heard once, kept.
  if (q.get("heard") === "1") {
    try { const { cutHeard } = await import("../lib/cut-captions.server"); const { normalizeContentLang } = await import("../lib/content-lang"); return json({ heard: await cutHeard(videoUrl, normalizeContentLang(await readUiLang(request))) }); }
    catch (e) { console.error(`[cut] could not be heard: ${e instanceof Error ? e.message.slice(0, 200) : e}`); return json({ heard: [] }); }
  }
  // (is the light editing copy there yet? asked every few seconds until it is)
  if (q.get("proxy") === "1") { const { ensureProxy, proxyOf } = await import("../lib/cut-prep.server"); ensureProxy(videoUrl); return json({ proxy: proxyOf(videoUrl) }); }
  // THE MAKER'S OTHER VIDEOS, to add into this one
  if (q.get("clips") === "1") {
    const { posterOf } = await import("../lib/story-poster");
    const rows = await db.asset.findMany({ where: { shopId: shop.id, type: "VIDEO_AD", id: { not: a.id } }, orderBy: { createdAt: "desc" }, take: 60, select: { id: true, title: true, bodyJson: true, metaJson: true } });
    const clips: Array<{ id: string; title: string; url: string; poster: string | null }> = [];
    for (const r of rows) {
      try {
        if ((r.metaJson || "").includes('"editOp":"fix"')) continue;
        const url = altPath(JSON.parse(r.bodyJson || "{}").videoUrl);
        if (url && url !== altPath(videoUrl)) clips.push({ id: r.id, title: (r.title || "Video").slice(0, 60), url, poster: posterOf(r.metaJson) || null });
      } catch { /* not a video of ours */ }
    }
    return json({ clips: clips.slice(0, 40) });
  }
  // THE EDITS DESCRIBED so far for this video (each is a piece in the Archive that remembers its stretch), and whether one is being made
  if (q.get("fixes") === "1") {
    const rows = await db.asset.findMany({ where: { shopId: shop.id, type: "VIDEO_AD", metaJson: { contains: '"editOp":"fix"' } }, orderBy: { createdAt: "asc" }, take: 200, select: { bodyJson: true, metaJson: true } });
    const fixes: Array<{ a: number; b: number; url: string; words: string }> = [];
    for (const r of rows) {
      try {
        const m = JSON.parse(r.metaJson || "{}"), url = altPath(JSON.parse(r.bodyJson || "{}").videoUrl);
        if (m.sourceVideoUrl === videoUrl && url && typeof m.startSec === "number" && typeof m.endSec === "number") fixes.push({ a: m.startSec, b: m.endSec, url, words: String(m.captionText || "") });
      } catch { /* not one of ours */ }
    }
    const mine = { shopId: shop.id, type: "EDIT_VIDEO" as const, AND: [{ payload: { contains: '"editOp":"fix"' } }, { payload: { contains: inPayload(videoUrl) } }] };
    // every edit of this video still being made, and the ones that failed lately, each with its stretch: the page shows them TOGETHER and knows which is which
    const live = await db.job.findMany({ where: { ...mine, status: { in: ["PENDING", "IN_PROGRESS"] } }, orderBy: { createdAt: "asc" }, take: 12, select: { payload: true, createdAt: true } });
    const dead = await db.job.findMany({ where: { ...mine, status: "FAILED" }, orderBy: { updatedAt: "desc" }, take: 12, select: { payload: true, updatedAt: true } });
    const stretch = (payload: string, at: Date) => { try { const p = JSON.parse(payload); return typeof p.startSec === "number" && typeof p.endSec === "number" ? { a: p.startSec as number, b: p.endSec as number, words: String(p.captionText || ""), at: at.getTime() } : null; } catch { return null; } };
    return json({ fixes, making: live.map((j) => stretch(j.payload, j.createdAt)).filter(Boolean), fails: dead.map((j) => stretch(j.payload, j.updatedAt)).filter(Boolean) });
  }
  // (opened from the Creator with a video of the maker's own — cut-upload.ts: the way back is the Creator, not the Archive)
  return json({ id: a.id, title: a.title || "Video", videoUrl, hasShots, cost: TOKEN_COST.videoEdit, canFix, fixFree: admin, back: q.get("back") === "creator" ? "creator" : "" });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const { shop, a, videoUrl, canFix, admin } = await videoOf(request, params.id || "");
  const lang = await readUiLang(request);
  const form = await request.formData();
  const intent = String(form.get("intent") || "");
  if (intent === "cancel") {
    // THE MAKER CALLED IT OFF (the owner 12-26: "I described an edit, but I did it on the wrong scene. I can't cancel"). The job is closed; a take the engine had already begun may still land later as one more take.
    if (!canFix) return json({ error: tr(lang, "Unknown edit.") }, { status: 400 });
    const cx = Math.round(Number(form.get("a")) * 1000) / 1000, cy = Math.round(Number(form.get("b")) * 1000) / 1000;
    const which = Number.isFinite(cx) && Number.isFinite(cy) && cy > cx ? [{ payload: { contains: `"startSec":${JSON.stringify(cx)},"endSec":${JSON.stringify(cy)}` } }] : [];
    const theirs = { shopId: shop.id, type: "EDIT_VIDEO" as const, AND: [{ payload: { contains: '"editOp":"fix"' } }, { payload: { contains: inPayload(videoUrl) } }, ...which] };
    // (A PAID EDIT THAT HAD NOT BEGUN GIVES ITS TOKENS BACK — 12-29, now that a member pays for one; an edit already at the engine is
    //  being made, may still land as a take, and stays paid. Once only: the payload is rewritten as the claim.)
    const waiting = await db.job.findMany({ where: { ...theirs, status: "PENDING", payload: { contains: '"prePaid":true' } }, select: { id: true, payload: true } });
    await db.job.updateMany({ where: { ...theirs, status: { in: ["PENDING", "IN_PROGRESS"] } }, data: { status: "FAILED", lastError: "cancelled by the maker" } });
    for (const j of waiting) {
      try {
        const p = JSON.parse(j.payload) as Record<string, unknown>;
        const owed = typeof p.chargedTokens === "number" ? p.chargedTokens : 0;
        if (!(owed > 0)) continue;
        const claim = await db.job.updateMany({ where: { id: j.id, status: "FAILED", payload: j.payload }, data: { payload: JSON.stringify({ ...p, prePaid: false, refunded: true }) } });
        if (claim.count === 1) await (await import("../lib/tokens.server")).refundTokens(shop.id, owed, typeof p.chargedFromExtra === "number" ? p.chargedFromExtra : 0);
      } catch (e) { console.error("[cut] a cancelled edit's tokens could not be given back:", e instanceof Error ? e.message : e); }
    }
    return json({ ok: true, did: "cancel", now: Date.now() });
  }
  if (intent !== "save" && intent !== "fix") return json({ error: tr(lang, "Unknown edit.") }, { status: 400 });
  let dur = 0;
  try { const { cutPrep } = await import("../lib/cut-prep.server"); dur = (await cutPrep(videoUrl)).dur; } catch { /* said below */ }
  const { refundTokens, spendTokens } = await import("../lib/tokens.server");
  const { enqueueJob } = await import("../lib/job-queue.server");
  const title = (a.title || "Video").slice(0, 70);
  let cost = 0, payload: Record<string, unknown>;
  if (intent === "fix") {
    if (!canFix) return json({ error: tr(lang, "Unknown edit.") }, { status: 400 });
    const x = Number(form.get("a")), y = Math.min(dur, Number(form.get("b"))), words = fixWords(form.get("prompt"));
    if (!(dur > 0) || !(x >= 0) || !(y - x >= CUT_MIN_S)) return json({ error: tr(lang, "That cut could not be read. Try again.") });
    const engine = fixEngineOf(form.get("engine"));
    if (y - x > FIX_ENGINES[engine].max + 0.01) return json({ error: tr(lang, "Split this piece to {n} seconds or less first.", { n: FIX_ENGINES[engine].max }) });
    if (words.length < 3) return json({ error: tr(lang, "Say what should change.") });
    const making = await db.job.count({ where: { shopId: shop.id, type: "EDIT_VIDEO", status: { in: ["PENDING", "IN_PROGRESS"] }, payload: { contains: '"editOp":"fix"' } } });
    // (the owner 12-26: "run many edits at the same time for quick video editing"; they share the render lane's seats, so three run side by side and the rest line up)
    if (making >= 6) return json({ error: tr(lang, "Six edits are already being made. Wait for one to finish.") });
    // (free at the owner's door while it is being proven; a member pays fixTokens — cut-edit.ts → fixCharge, CUT_FIX)
    cost = fixCharge(admin, x, y);
    payload = { sourceVideoUrl: videoUrl, editOp: "fix", startSec: Math.round(x * 1000) / 1000, endSec: Math.round(y * 1000) / 1000, captionText: words, edl: JSON.stringify({ a: x, b: y, prompt: words, engine, ...(fixBig(form.get("big")) ? { big: true } : {}), ...(altOk(altPath(form.get("from"))) ? { from: altPath(form.get("from")) } : {}) }), title: `${title} (edit)`, cutOf: a.id };
  } else {
    const pieces = cleanEdl(form.get("edl"), dur);
    if (!Array.isArray(pieces)) return json({ error: tr(lang, pieces.error) });
    if (isUntouched(pieces, dur)) return json({ error: tr(lang, "Nothing has changed yet.") });
    const making = await db.job.count({ where: { shopId: shop.id, type: "EDIT_VIDEO", status: { in: ["PENDING", "IN_PROGRESS"] }, payload: { contains: '"editOp":"cut"' } } });
    if (making >= 3) return json({ error: tr(lang, "Three cuts are already being saved. Wait for one to land in your Archive.") });
    cost = TOKEN_COST.videoEdit;
    const { normalizeContentLang } = await import("../lib/content-lang");
    const edl = pieces.some((p) => p.cap) ? { pieces, caps: edlParts(form.get("edl")).caps, lang: normalizeContentLang(lang) } : pieces;
    payload = { sourceVideoUrl: videoUrl, editOp: "cut", edl: JSON.stringify(edl), title: `${title} (cut)`, cutOf: a.id };
  }
  let owed = 0, extra = 0;
  try {
    if (cost > 0) { const paid = await spendTokens(shop.id, cost); owed = cost; extra = paid.fromExtra; }
    await enqueueJob(shop.id, "EDIT_VIDEO", { ...payload, ...(cost > 0 ? { prePaid: true, chargedTokens: cost, chargedFromExtra: extra } : {}) });
    owed = 0;
    return json({ ok: true, did: intent, now: Date.now() });
  } catch (e) {
    if (owed > 0) { try { await refundTokens(shop.id, owed, extra); } catch { /* the owed-refund path logs inside */ } }
    if (e instanceof Error && e.name === "InsufficientTokensError") return json({ error: e.message });
    console.error("[cut] could not be queued:", e instanceof Error ? e.message : e);
    return json({ error: tr(lang, intent === "fix" ? "Couldn't start the edit. Try again in a moment." : "Couldn't save the cut. Try again in a moment.") });
  }
}


const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const JW = 28; // the room a join's diamond takes between two pieces

type Geo = { H: number; PPS: number; TW: number };
type Fix = { a: number; b: number; url: string; words: string };
type Mk = { a: number; b: number; words: string; at: number };
type Wait = { a: number; b: number; at: number; had: number; words: string };
const keyOf = (p: { a: number; b: number }) => `${p.a.toFixed(2)}-${p.b.toFixed(2)}`;

const PieceCol = memo(function PieceCol({ p, i, on, take, fresh, opts, optsLabel, busy, start, geo, prep, spots, onPick, onTrim }: { p: CutPiece; i: number; on: boolean; take: string; fresh: boolean; opts: number; optsLabel: string; busy: boolean; onTrim: (i: number, side: "a" | "b", e: React.PointerEvent<HTMLElement>) => void; start: number; geo: Geo; prep: CutPrep; spots: number[]; onPick: (i: number) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const W = (p.b - p.a) * geo.PPS, s = speedOf(p);
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const R = Math.min(2, window.devicePixelRatio || 1); c.width = Math.max(1, Math.round(W * R)); c.height = 28 * R;
    const g = c.getContext("2d"); if (!g) return;
    g.scale(R, R); g.clearRect(0, 0, W, 28); g.fillStyle = p.mute ? "#C5CEC2" : on ? "#D29A0B" : "#12A85E";
    for (let x = 1; x < W - 2; x += 4) { const h = p.add ? 5 : Math.max(2, levelAt(prep.levels, p.a + x / geo.PPS) * 24); g.fillRect(x, 14 - h / 2, 2.4, h); }
  }, [W, on, p.a, p.mute, p.add, geo.PPS, prep.levels]);
  const tiles: Array<{ w: number; x: number }> = [];
  for (let x = 0; x < W - 0.5; x += geo.TW) tiles.push({ w: Math.min(geo.TW, W - x), x: -Math.min(prep.tiles - 1, Math.floor((p.a + x / geo.PPS) / prep.per)) * geo.TW });
  const ticks: number[] = [];
  for (let t = Math.ceil(start / 2) * 2; t < start + pieceSeconds(p) - 0.4; t += 2) ticks.push(t);
  return (
    <button type="button" className={`ce-col${on ? " on" : ""}${p.alt && !p.add ? " alt" : ""}${opts > 1 ? " stack" : ""}`} style={{ width: W }} onClick={() => onPick(i)} aria-pressed={on} aria-label={`${i + 1}`}>
      <span className="ce-rul">
        {ticks.map((t) => <u key={t} style={{ left: (t - start) * s * geo.PPS }}>{fmt(t)}</u>)}
        {!p.mute && !p.alt && !p.add && spots.filter((k) => k > p.a + CUT_MIN_S && k < p.b - CUT_MIN_S).map((k) => <s key={k} style={{ left: (k - p.a) * geo.PPS }} />)}
      </span>
      <span className="ce-pic">
        {p.add ? <i className="ce-addt" style={{ width: W }}>🎬 {p.name || ""}</i> : tiles.map((tl, k) => <i key={k} style={{ width: tl.w, backgroundImage: `url(${prep.strip})`, backgroundPositionX: tl.x }} />)}
        <em>{p.alt && !p.add ? "✨ " : ""}{i + 1}{take}{s !== 1 ? ` · ${s}×` : ""}{p.mute ? " · 🔇" : ""}{p.cap ? " · 💬" : ""}</em>{opts > 1 && <b className="ce-opts">{optsLabel}</b>}{busy && <b className="ce-busy">✨</b>}{fresh && <b className="ce-new" />}
      </span>
      <span className="ce-snd"><canvas ref={cv} /></span>
      {on && (!p.alt || p.add) && (["a", "b"] as const).map((sd) => <span key={sd} className={`ce-trim ${sd}`} onPointerDown={(e) => onTrim(i, sd, e)} onPointerMove={(e) => onTrim(i, sd, e)} onPointerUp={(e) => onTrim(i, sd, e)} onPointerCancel={(e) => onTrim(i, sd, e)} onClick={(e) => e.stopPropagation()} />)}
    </button>
  );
});

export default function CutEditor() {
  const d = useLoaderData<typeof loader>() as { id: string; title: string; videoUrl: string; hasShots: boolean; cost: number; canFix: boolean; fixFree?: boolean; back?: string };
  const t = useT();
  const look = useFetcher<{ prep: CutPrep | null; proxy?: string }>();
  const save = useFetcher<{ ok?: boolean; error?: string }>();
  const hear = useFetcher<{ heard?: Array<{ word: string; start: number; end: number }> }>();
  const [capStyle, setCapStyle] = useState<CutCapStyle>("subtitles");
  const [capNote, setCapNote] = useState("");
  const heardFor = useRef(false);
  const ask = useFetcher<{ ok?: boolean; error?: string; now?: number }>();
  const made = useFetcher<{ fixes: Fix[]; making: Mk[]; fails: Mk[] }>();
  const [pieces, setPieces] = useState<CutPiece[]>([]);
  const [sel, setSel] = useState(-1);
  const [hist, setHist] = useState<string[]>([]);
  const [sheet, setSheet] = useState<null | { k: "join"; i: number } | { k: "save" } | { k: "add"; at: number } | { k: "del" }>(null);
  const lib = useFetcher<{ clips: Array<{ id: string; title: string; url: string; poster: string | null }> }>();
  const [big, setBig] = useState(false);
  const [pos, setPos] = useState({ i: 0, src: 0 });
  const [playing, setPlaying] = useState(false);
  const [words, setWords] = useState("");
  const [waits, setWaits] = useState<Record<string, Wait>>({});
  const lastKey = useRef("");
  const [fresh, setFresh] = useState<string[]>([]);
  const [fixNote, setFixNote] = useState("");
  const eng: FixEngine = "wan"; // (the owner 12-26: "Just have the editor run solely on wan then since it can do everything required")

  const [pct, setPct] = useState(6);
  const [tall, setTall] = useState(0);
  const v = useRef<HTMLVideoElement>(null), av = useRef<HTMLVideoElement>(null), sc = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null);
  const auto = useRef(false), cur = useRef(0), pcs = useRef(pieces), dragged = useRef(false), run = useRef(false), altOn = useRef(-1);
  pcs.current = pieces;
  const prep = look.data?.prep || null, failed = look.state === "idle" && look.data != null && !look.data.prep;

  useEffect(() => { if (look.state === "idle" && look.data == null) look.load(`/web/cut/${d.id}?prep=1`); }, [d.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // THE EDITING COPY: the film as a light file with a keyframe every half second, so play and every slide answer at once (his
  // 12-26 "why it keeps lagging… specifically when hitting play button"). Until the server has made it, the film itself plays.
  const px = useFetcher<{ proxy?: string }>();
  const proxy = px.data?.proxy || look.data?.proxy || "";
  useEffect(() => { if (!prep || proxy) return; const id = window.setInterval(() => { if (px.state === "idle") px.load(`/web/cut/${d.id}?proxy=1`); }, 8000); return () => window.clearInterval(id); }, [prep, proxy, d.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const srcNow = useRef("");
  useEffect(() => {
    const el = v.current, want = proxy || d.videoUrl; if (!el || !prep || srcNow.current === want) return;
    const at = srcNow.current ? el.currentTime : 0; srcNow.current = want;
    if (el.getAttribute("src") === want) return;
    halt(); el.setAttribute("src", want);
    const back = () => { el.removeEventListener("loadedmetadata", back); if (at > 0.05) { try { el.currentTime = at; } catch { /* not ready */ } } };
    el.addEventListener("loadedmetadata", back); el.load();
  }, [proxy, prep, d.videoUrl]); // eslint-disable-line react-hooks/exhaustive-deps
  const laid = useRef("");
  useEffect(() => { if (!prep || laid.current === d.id) return; laid.current = d.id; setPieces(piecesFromCuts(prep.cuts, prep.dur)); }, [prep, d.id]);
  useEffect(() => { if (prep) return; const id = window.setInterval(() => setPct((p) => Math.min(92, p + 6)), 900); return () => window.clearInterval(id); }, [prep]);
  // ONE SCREEN on a computer: the editor is as tall as the window under the site's own bar, so the film, the controls and the strip are all in view at once
  useEffect(() => {
    const m = window.matchMedia("(min-width:900px)");
    const f = () => { setBig(m.matches); const top = root.current ? root.current.getBoundingClientRect().top + window.scrollY : 80; setTall(m.matches ? Math.max(540, window.innerHeight - top - 10) : 0); };
    f(); m.addEventListener("change", f); window.addEventListener("resize", f);
    return () => { m.removeEventListener("change", f); window.removeEventListener("resize", f); };
  }, []);
  // the edits already described for this video; asked again every few seconds while one is being made
  useEffect(() => { if (d.canFix) made.load(`/web/cut/${d.id}?fixes=1`); }, [d.id, d.canFix]); // eslint-disable-line react-hooks/exhaustive-deps
  const nWait = Object.keys(waits).length;
  useEffect(() => { if (!nWait) return; const id = window.setInterval(() => { if (made.state === "idle") made.load(`/web/cut/${d.id}?fixes=1`); }, 6000); return () => window.clearInterval(id); }, [nWait, d.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // every edit made for a stretch is kept as a TAKE of it, oldest first; the original is take 1
  const alts = useMemo(() => { const m = new Map<string, Fix[]>(); for (const f of made.data?.fixes || []) m.set(keyOf(f), [...(m.get(keyOf(f)) || []), f]); return m; }, [made.data]);
  // SEVERAL EDITS AT ONCE: each is waited for by its own stretch. The server's list brings back the ones begun before a reload;
  // a new take is ADDED under its piece and waits to be chosen (the owner 12-26: "should stack under… and not replace the scene")
  useEffect(() => {
    if (!made.data) return;
    const live = new Map((made.data.making || []).map((m) => [keyOf(m), m] as const)), next = { ...waits }, ready: string[] = [];
    let failed = false, changed = false;
    for (const [k, m] of live) if (!next[k]) { next[k] = { a: m.a, b: m.b, at: m.at, had: (alts.get(k) || []).length, words: m.words }; changed = true; }
    for (const k of Object.keys(next)) {
      if ((alts.get(k) || []).length > next[k].had) { ready.push(k); delete next[k]; changed = true; }
      else if (!live.has(k) && (made.data.fails || []).some((x) => keyOf(x) === k && x.at > next[k].at)) { delete next[k]; failed = true; changed = true; }
    }
    if (changed) setWaits(next);
    if (ready.length) setFresh((x) => [...x.filter((k) => !ready.includes(k)), ...ready]);
    if (failed) setFixNote(t("That edit didn't come through. Nothing was charged. Try different words."));
  }, [made.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ask.state !== "idle" || !ask.data) return; if (ask.data.error) { const k = lastKey.current; setWaits((w) => { const n = { ...w }; delete n[k]; return n; }); setFixNote(ask.data.error); } else if (ask.data.ok && made.state === "idle") made.load(`/web/cut/${d.id}?fixes=1`); }, [ask.state, ask.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const geo = useMemo<Geo>(() => { const H = big ? (tall && tall < 620 ? 70 : 84) : 72; return { H, PPS: big ? 62 : 70, TW: prep ? prep.tileW * (H / prep.tileH) : 100 }; }, [big, prep, tall]);
  const spots = useMemo(() => (prep ? cleanSpots(prep.levels) : []), [prep]);
  const starts = useMemo(() => { let s = 0; return pieces.map((p) => { const at = s; s += pieceSeconds(p); return at; }); }, [pieces]);
  const total = cutSeconds(pieces);
  const xOf = useCallback((i: number, src: number) => { let x = 0; const ps = pcs.current; for (let k = 0; k < i; k++) x += (ps[k].b - ps[k].a) * geo.PPS + JW; return x + Math.max(0, src - (ps[i]?.a || 0)) * geo.PPS; }, [geo.PPS]);
  const posAt = useCallback((x: number) => { const ps = pcs.current; let at = 0; for (let k = 0; k < ps.length; k++) { const w = (ps[k].b - ps[k].a) * geo.PPS; if (x <= at + w + JW || k === ps.length - 1) return { i: k, src: Math.min(ps[k].b - 0.02, ps[k].a + Math.max(0, (x - at) / geo.PPS)) }; at += w + JW; } return { i: 0, src: 0 }; }, [geo.PPS]);

  // a REMADE stretch plays from its own clip, laid over the film while the gold line is inside it
  const showAlt = (p: CutPiece | undefined, src: number) => {
    const o = av.current; if (!o) return;
    if (!p?.alt) { if (o.style.opacity !== "0") { o.style.opacity = "0"; o.pause(); } return; }
    if (o.getAttribute("src") !== p.alt) o.setAttribute("src", p.alt);
    o.style.opacity = "1";
    const want = p.add ? src : Math.max(0, src - p.a);
    if (Math.abs(o.currentTime - want) > 0.05) { try { o.currentTime = want; } catch { /* not loaded yet */ } }
    if (!o.paused) o.pause();
  };
  const told = useRef({ i: -1, src: -1 });
  const halt = () => { run.current = false; altOn.current = -1; setPlaying(false); v.current?.pause(); av.current?.pause(); if (sc.current && pcs.current.length) { const p = posAt(sc.current.scrollLeft); told.current = p; setPos(p); } };
  // PLAYING ONE PIECE: a remade piece plays from its OWN clip and is its own clock (the film waits, paused); the film is never
  // chased frame by frame to match it. (His 12-26: the swapped-in take was "skipping and jumping and lagging" on play.)
  const enter = (i: number, src: number) => {
    const el = v.current, o = av.current, c = pcs.current[i]; if (!el || !c) return;
    cur.current = i;
    if (c.alt && o) {
      if (o.getAttribute("src") !== c.alt) o.setAttribute("src", c.alt);
      o.style.opacity = "1"; o.muted = !!c.mute; o.playbackRate = speedOf(c);
      const want = c.add ? src : Math.max(0, src - c.a); if (Math.abs(o.currentTime - want) > 0.08) { try { o.currentTime = want; } catch { /* not loaded yet */ } }
      el.pause(); altOn.current = i; void o.play().catch(() => {});
    } else {
      altOn.current = -1; if (o) { o.style.opacity = "0"; o.pause(); }
      if (Math.abs(el.currentTime - src) > 0.08) el.currentTime = src;
      el.muted = !!c.mute; el.playbackRate = speedOf(c); if (el.paused) void el.play().catch(() => {});
    }
  };
  // the film follows the strip when the maker slides it; the strip follows the film while it plays
  const onScroll = () => {
    if (!sc.current || !pcs.current.length) return;
    const p = posAt(sc.current.scrollLeft);
    if (!run.current || p.i !== told.current.i || Math.abs(p.src - told.current.src) >= 0.1) { told.current = p; setPos(p); }
    if (auto.current || run.current) return;
    cur.current = p.i;
    const el = v.current; if (el && Math.abs(el.currentTime - p.src) > 0.05) el.currentTime = p.src;
    showAlt(pcs.current[p.i], p.src);
  };
  // a change to the pieces moves what lies under the gold line: read it again (no scroll happened to say so)
  useEffect(() => { onScroll(); }, [pieces, geo.PPS]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = v.current, o = av.current, ps = pcs.current;
      if (el && run.current && ps.length) {
        const i = Math.min(cur.current, ps.length - 1), c = ps[i], onAlt = altOn.current === i && !!o;
        const t = onAlt && o ? (c.add ? 0 : c.a) + o.currentTime : el.currentTime;
        if ((onAlt && o && o.ended) || t >= c.b - 0.04) { if (i + 1 < ps.length) enter(i + 1, ps[i + 1].a); else halt(); }
        else if (sc.current) { auto.current = true; sc.current.scrollLeft = xOf(i, Math.max(c.a, Math.min(c.b, t))); requestAnimationFrame(() => { auto.current = false; }); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [xOf]); // eslint-disable-line react-hooks/exhaustive-deps
  const play = () => {
    const el = v.current; if (!el || !pieces.length) return;
    if (run.current) { halt(); return; }
    const last = pieces.length - 1, end = pos.i === last && pos.src >= pieces[last].b - 0.15;
    if (end && sc.current) sc.current.scrollLeft = 0;
    run.current = true; setPlaying(true);
    enter(end ? 0 : pos.i, end ? pieces[0].a : pos.src);
  };
  // go to a moment of the finished cut (seconds from its start): the whole-video bar, and its gold knob, use this
  const goTo = (sec: number) => {
    const ps = pcs.current; let i = 0;
    while (i < ps.length - 1 && sec >= starts[i] + pieceSeconds(ps[i])) i++;
    const p = ps[i]; if (!p || !sc.current) return;
    halt();
    sc.current.scrollLeft = xOf(i, p.a + Math.max(0, Math.min(pieceSeconds(p), sec - starts[i])) * speedOf(p));
  };
  const overDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    goTo(Math.max(0, Math.min(0.999, (e.clientX - r.left) / Math.max(1, r.width))) * total);
  };
  // with a MOUSE the strip is dragged like a phone's (and the gold line's handle the other way: pull it right to go forward); a wheel slides it too
  const drag = useRef<null | { x: number; left: number; dir: number }>(null);
  const laneDown = (dir: number) => (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== "mouse" || !sc.current) return; drag.current = { x: e.clientX, left: sc.current.scrollLeft, dir }; dragged.current = false; };
  useEffect(() => {
    const move = (e: PointerEvent) => { const g = drag.current; if (!g || !sc.current) return; const dx = e.clientX - g.x; if (Math.abs(dx) > 4) { dragged.current = true; halt(); } if (dragged.current) sc.current.scrollLeft = g.left + dx * g.dir; };
    const up = () => { if (drag.current) { drag.current = null; window.setTimeout(() => { dragged.current = false; }, 0); } };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, []);
  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => { if (run.current) halt(); if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && sc.current) sc.current.scrollLeft += e.deltaY; };

  // ADD A CLIP: one of the maker's own videos goes in whole at a join, or before or after the film; it can then be trimmed like any piece
  const openAdd = (at: number) => { if (dragged.current) return; if (!lib.data && lib.state === "idle") lib.load(`/web/cut/${d.id}?clips=1`); setSheet({ k: "add", at }); };
  const addClip = (c: { title: string; url: string }, at: number) => {
    setSheet(null);
    const el = document.createElement("video"); el.preload = "metadata";
    el.onloadedmetadata = () => {
      const len = Math.round(Math.min(300, el.duration || 0) * 1000) / 1000; if (!(len > CUT_MIN_S)) return;
      const ps = pcs.current; setHist((h) => [...h.slice(-39), JSON.stringify(ps)]);
      const before = ps.slice(0, at).map((p) => ({ ...p })); if (before.length) delete before[before.length - 1].blend;
      setPieces([...before, { a: 0, b: len, alt: c.url, add: true, name: c.title, len }, ...ps.slice(at)]); setSel(at);
    };
    el.src = c.url;
  };
  // TRIM: the grabbed card's gold edges are pulled to shorten or lengthen it (the owner 12-26: "trim clips by adjusting width of the cards")
  const ppsR = useRef(geo.PPS), durR = useRef(0); ppsR.current = geo.PPS; durR.current = prep?.dur || 0;
  const trimR = useRef<null | { i: number; side: "a" | "b"; x: number; a: number; b: number }>(null);
  const onTrim = useCallback((i: number, side: "a" | "b", e: React.PointerEvent<HTMLElement>) => {
    const ps = pcs.current, p = ps[i]; if (!p) return;
    if (e.type === "pointerdown") { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); run.current = false; v.current?.pause(); av.current?.pause(); setPlaying(false); dragged.current = true; setHist((h) => [...h.slice(-39), JSON.stringify(ps)]); trimR.current = { i, side, x: e.clientX, a: p.a, b: p.b }; return; }
    const g = trimR.current; if (!g || g.i !== i || g.side !== side) return;
    if (e.type !== "pointermove") { trimR.current = null; window.setTimeout(() => { dragged.current = false; }, 0); return; }
    const ds = (e.clientX - g.x) / ppsR.current, max = p.add ? p.len || p.b : durR.current, n = { ...p };
    if (side === "a") n.a = Math.round(Math.max(0, Math.min(g.b - CUT_MIN_S, g.a + ds)) * 1000) / 1000;
    else n.b = Math.round(Math.max(g.a + CUT_MIN_S, Math.min(max, g.b + ds)) * 1000) / 1000;
    delete n.blend;
    setPieces(ps.map((q, k) => (k === i ? n : q)));
  }, []);

  const push = () => setHist((h) => [...h.slice(-39), JSON.stringify(pieces)]);
  const change = (next: CutPiece[]) => { push(); setPieces(next); setSel(-1); };
  const edit = (i: number, f: (p: CutPiece) => void) => { push(); setPieces(pieces.map((p, k) => { if (k !== i) return p; const n = { ...p }; f(n); return n; })); };
  const pick = useCallback((i: number) => { if (dragged.current) return; setFixNote(""); setSel((s) => (s === i ? -1 : i)); }, []);
  const here = pieces[pos.i];
  const canSplit = !!here && !here.alt && pos.src - here.a >= CUT_MIN_S && here.b - pos.src >= CUT_MIN_S;
  const onClean = canSplit && !here.mute && spots.some((k) => Math.abs(k - pos.src) < 0.28);
  const joins = pieces.slice(0, -1).map((p, i) => joinOf(p, pieces[i + 1], prep?.levels || []));
  const bumpy = joins.filter((j) => j.kind === "bumpy").length;
  const fixable = pieces.filter((p, i) => joins[i]?.kind === "bumpy" && canBlend(p, pieces[i + 1])).length;
  const split = () => { if (!canSplit) return; const p = here, first: CutPiece = { ...p, b: Math.round(pos.src * 1000) / 1000 }; delete first.blend; change([...pieces.slice(0, pos.i), first, { ...p, a: first.b }, ...pieces.slice(pos.i + 1)]); };
  const del = () => { if (sel < 0 || pieces.length < 2) return; const next = pieces.filter((_, i) => i !== sel).map((p) => ({ ...p })); if (sel > 0) delete next[sel - 1].blend; change(next); };
  const smoothAll = () => change(pieces.map((p, i) => (joins[i]?.kind === "bumpy" && canBlend(p, pieces[i + 1]) ? { ...p, blend: true } : p)));
  const setBlend = (i: number, on: boolean) => { edit(i, (n) => { if (on) n.blend = true; else delete n.blend; }); setSheet(null); };
  const undo = () => { const last = hist[hist.length - 1]; if (!last) return; setPieces(JSON.parse(last)); setHist(hist.slice(0, -1)); setSel(-1); };

  const untouched = !prep || isUntouched(pieces, prep.dur);
  const saving = save.state !== "idle", saved = !!save.data?.ok && !saving;
  const anyCap = pieces.some((p) => p.cap);
  const doSave = () => { save.submit({ intent: "save", edl: JSON.stringify(anyCap ? { pieces, caps: cutCapStyleOf(capStyle) } : pieces) }, { method: "post" }); setSheet(null); };
  // CAPTIONS FROM THE SOUND: every scene's words written for the maker, who can then change any line
  const writeCaps = () => { if (hear.state !== "idle") return; heardFor.current = true; setCapNote(""); hear.load(`?heard=1`); };
  useEffect(() => {
    if (!heardFor.current || hear.state !== "idle" || !hear.data) return;
    heardFor.current = false;
    const caps = capsFromHeard(pieces, hear.data.heard || []);
    if (!caps.some(Boolean)) { setCapNote(t("No talking was heard in this video. Tap a scene and type its caption.")); return; }
    push(); setPieces(pieces.map((p, i) => { const n = { ...p }; if (caps[i]) n.cap = caps[i]; return n; }));
    setCapNote(t("Captions written on {n} scenes. Tap a scene to change its words.", { n: caps.filter(Boolean).length }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hear.state, hear.data]);
  const clearCaps = () => { push(); setPieces(pieces.map((p) => { const n = { ...p }; delete n.cap; return n; })); setCapNote(""); };
  const typeCap = (v: string) => setPieces(pieces.map((p, k) => { if (k !== sel) return p; const n = { ...p }; if (v) n.cap = v.slice(0, CAP_MAX); else delete n.cap; return n; }));
  const lv = prep && here && !here.mute ? levelAt(prep.levels, pos.src) : 0;
  const now = (starts[pos.i] || 0) + (here ? (pos.src - here.a) / speedOf(here) : 0);
  const grabbed = sel >= 0 ? pieces[sel] : null;
  const J = sheet?.k === "join" ? joins[sheet.i] : null;
  const takes = grabbed && !grabbed.add ? alts.get(keyOf(grabbed)) || [] : [];
  const takeOf = (p: CutPiece) => { if (p.add) return ""; const n = (alts.get(keyOf(p)) || []).findIndex((x) => x.url === p.alt); return n < 0 ? "" : ` · ${t("take {n}", { n: n + 2 })}`; };
  const tooLong = !!grabbed && grabbed.b - grabbed.a > FIX_ENGINES[eng].max + 0.01;
  const wh = grabbed && !grabbed.add ? waits[keyOf(grabbed)] : undefined, waitingHere = !!wh;
  const makeEdit = () => {
    if (!grabbed || waitingHere || nWait >= 6 || words.trim().length < 3) return;
    const k = keyOf(grabbed); lastKey.current = k; setFixNote("");
    setWaits((w) => ({ ...w, [k]: { a: grabbed.a, b: grabbed.b, at: Date.now() - 5000, had: takes.length, words: words.trim() } }));
    ask.submit({ intent: "fix", a: String(grabbed.a), b: String(grabbed.b), prompt: words, engine: eng, ...(grabbed.alt && !grabbed.add ? { from: grabbed.alt } : {}) }, { method: "post" });
    setWords("");
  };
  const cancelEdit = (k: string) => { const w = waits[k]; if (!w) return; if (grabbed && keyOf(grabbed) === k) setWords(w.words); setWaits((x) => { const n = { ...x }; delete n[k]; return n; }); setFixNote(t("Edit cancelled.")); ask.submit({ intent: "cancel", a: String(w.a), b: String(w.b) }, { method: "post" }); };
  const idxOf = (k: string) => pieces.findIndex((p) => !p.add && keyOf(p) === k);
  const jump = (i: number) => { if (i < 0) return; setSel(i); goTo(starts[i] + 0.02); };
  const useTake = (url: string | null) => { if (sel < 0 || !grabbed) return; const k = keyOf(grabbed); setFresh((x) => x.filter((y) => y !== k)); if ((grabbed.alt || null) === url) return; edit(sel, (n) => { if (url) n.alt = url; else delete n.alt; }); };
  const thumbX = (p: CutPiece, h: number) => (prep ? -Math.min(prep.tiles - 1, Math.floor((p.a + Math.min(0.5, (p.b - p.a) / 2)) / prep.per)) * prep.tileW * (h / prep.tileH) : 0);

  return (
    <main className={`ce${prep ? "" : " ce-loading"}${sel >= 0 ? " sel" : ""}`} ref={root} style={tall && prep ? { height: tall } : undefined}>
      <style dangerouslySetInnerHTML={{ __html: HELPURR_CSS + CSS }} />
      <header className="ce-top">
        {d.back === "creator" ? <a href="/web/studio?do=video">‹ {t("Creator")}</a> : <a href="/web/archive">‹ {t("Archive")}</a>}
        <h1>{d.title}</h1>
        {prep && <button type="button" className="ce-rnd" onClick={undo} disabled={!hist.length} aria-label={t("Undo")} title={t("Undo")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14 4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></svg></button>}
        {prep && <button type="button" className="ce-save" onClick={() => setSheet({ k: "save" })} disabled={untouched || saving || saved}>{saved ? t("Saved") : saving ? t("Saving…") : t("Save")}</button>}
      </header>

      {!prep && (
        <section className="ce-load" role="status">
          {failed ? <p className="ce-load-t">{t("This video could not be opened for editing. Try again in a moment.")}</p> : (<>
            <HelpurrBar pct={pct} />
            <p className="ce-load-t">{t("Getting your video ready…")}</p>
            <p className="ce-load-s">{t("Finding its scenes and listening to the sound. About ten seconds, the first time only.")}</p>
          </>)}
        </section>
      )}

      {prep && (<>
        <div className="ce-view" style={{ ["--arn" as string]: String(prep.w > 0 && prep.h > 0 ? prep.w / prep.h : 16 / 9) }}>
          <video ref={v} src={look.data?.proxy || d.videoUrl} playsInline preload="auto" onClick={play} />
          <video ref={av} className="ce-alt" playsInline preload="auto" onClick={play} style={{ opacity: 0 }} />
          {here?.cap && <span className={`ce-cap ${capStyle}`} aria-hidden="true">{here.cap}</span>}
        </div>

        <aside className="ce-panel">
          {(saved || saving || save.data?.error) && (
            <div className={`ce-note${saved ? " good" : ""}`} role="status">
              <b>{saved ? t("Saved! Your cut is being made") : saving ? t("Saving your cut…") : t("That didn't save")}</b>
              <span>{saved ? t("It lands in your Archive in about a minute. Your original stays as it was.") : saving ? t("One moment.") : save.data?.error}{saved && <> <a href="/web/archive">{t("Open the Archive")}</a></>}</span>
            </div>
          )}
          {!grabbed ? (<>
            <h2>{t("Edit your video")}</h2>
            <p className="ce-lead">{t("Slide the film to a moment, then tap a scene to change it.")}</p>
            <button type="button" className={`ce-act${onClean ? " clean" : ""}`} onClick={split} disabled={!canSplit}>
              <span className="ce-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" /></svg></span>
              <span><b>{t("Split here")}{onClean ? " ✓" : ""}</b><small>{here?.alt ? t("A remade piece can't be split. Switch it back to the original first.") : onClean ? t("Good spot: it is quiet here, so the cut will feel natural.") : t("Cuts the video in two at the gold line, at {time}.", { time: fmt(now) })}</small></span>
            </button>
            {fixable > 0 && (
              <button type="button" className="ce-act" onClick={smoothAll}>
                <span className="ce-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="11" height="12" rx="2.5" /><rect x="10" y="6" width="11" height="12" rx="2.5" /></svg></span>
                <span><b>{t("Smooth the bumpy joins")}</b><small>{t("Blends {n} rough cuts so they flow. Free.", { n: fixable })}</small></span>
              </button>
            )}
            <button type="button" className="ce-act" onClick={anyCap ? clearCaps : writeCaps} disabled={hear.state !== "idle"}>
              <span className="ce-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M7 11h4M13 11h4M7 15h7" /></svg></span>
              <span><b>{hear.state !== "idle" ? t("Listening to your video…") : anyCap ? t("Take the captions off") : t("Add captions")}</b><small>{hear.state !== "idle" ? t("About twenty seconds.") : anyCap ? t("Removes the words from every scene.") : t("Writes what is said onto every scene. You can change any line.")}</small></span>
            </button>
            {capNote && <p className="ce-hint">{capNote}</p>}
            {(nWait > 0 || fresh.some((k) => idxOf(k) >= 0)) && (
              <div className="ce-tray">
                <b>{t("Edits being made")}{nWait ? ` · ${nWait}` : ""}</b>
                {Object.entries(waits).map(([k, w]) => { const i = idxOf(k); return (
                  <div key={k} className="ce-job">
                    <button type="button" onClick={() => jump(i)}><i style={prep && i >= 0 ? { backgroundImage: `url(${prep.strip})`, backgroundPositionX: thumbX(pieces[i], 40) } : undefined} /><span><b>{i >= 0 ? t("Scene {n}", { n: i + 1 }) : fmt(w.a)}</b><small>{w.words}</small></span></button>
                    <em className="ce-spin" aria-hidden="true" />
                    <button type="button" className="ce-jobx" onClick={() => cancelEdit(k)} aria-label={t("Cancel this edit")} title={t("Cancel this edit")}>✕</button>
                  </div>); })}
                {fresh.map((k) => { const i = idxOf(k); return i < 0 ? null : (
                  <div key={k} className="ce-job ready">
                    <button type="button" onClick={() => jump(i)}><i style={prep ? { backgroundImage: `url(${prep.strip})`, backgroundPositionX: thumbX(pieces[i], 40) } : undefined} /><span><b>{t("Scene {n}", { n: i + 1 })}</b><small>{t("New take ready. Tap to look.")}</small></span></button>
                  </div>); })}
              </div>
            )}
            <div className="ce-tip"><img src="/familiar-px.png" alt="" /><span>{t("Tap any scene to take it out{fix}.", { fix: d.canFix ? t(", or describe an edit") : "" })}</span></div>
            {d.hasShots && <a className="ce-act" href={`/web/filmedit/${d.id}`}><span className="ce-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.900 1.900 6.500 5.500M17 4.500a3.500 3.500 0 0 1 0 7M18.500 14.800c1.700.700 2.700 2.400 3 5.200" /></svg></span><span><b>{t("Swap an actor or retake a scene")}</b><small>{t("Opens the film's scene board.")}</small></span></a>}
          </>) : (<>
            <div className="ce-grabbed">
              <i style={prep && !grabbed.add ? { backgroundImage: `url(${prep.strip})`, backgroundPositionX: thumbX(grabbed, 54) } : undefined} />
              <span><b>{grabbed.add ? t("Added clip") : t("Scene {n}", { n: sel + 1 })}</b><small>{t("{s} seconds", { s: pieceSeconds(grabbed).toFixed(1) })}{grabbed.alt && !grabbed.add ? ` · ${t("remade")}` : ""}</small></span>
              <button type="button" className="ce-del" onClick={() => setSheet({ k: "del" })} disabled={pieces.length < 2}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>{t("Delete")}</button>
              <button type="button" className="ce-x" onClick={() => setSel(-1)} aria-label={t("Let go of this piece")} title={t("Let go of this piece")}>{t("Done")}</button>
            </div>
            <div className="ce-kit">
              <label htmlFor="ce-cap">💬 {t("Words on screen")}</label>
              <textarea id="ce-cap" value={grabbed.cap || ""} maxLength={CAP_MAX} rows={2} onFocus={push} onChange={(e) => typeCap(e.target.value)} placeholder={t("Type a caption for this scene")} />
              <div className="ce-kitrow">
                <span className="ce-seg" role="group" aria-label={t("Speed")}>
                  {CUT_SPEEDS.map((sp) => <button type="button" key={sp} className={speedOf(grabbed) === sp ? "on" : ""} aria-pressed={speedOf(grabbed) === sp} onClick={() => edit(sel, (p) => { if (sp === 1) delete p.speed; else p.speed = sp; })}>{sp}×</button>)}
                </span>
                <button type="button" className={`ce-mute${grabbed.mute ? " on" : ""}`} aria-pressed={!!grabbed.mute} onClick={() => edit(sel, (p) => { if (p.mute) delete p.mute; else p.mute = true; })}>{grabbed.mute ? `🔇 ${t("Sound off")}` : `🔊 ${t("Sound on")}`}</button>
              </div>
            </div>
            {d.canFix && !grabbed.add && (
              <div className="ce-magic">
                <label htmlFor="ce-words">✨ {t("Describe an edit and we'll handle the rest")}</label>
                {takes.length > 0 && (<>
                  <p className="ce-multi">{fresh.includes(keyOf(grabbed)) ? t("Your new take is ready. Tap it to use it.") : t("This scene has multiple options. Tap one to use it.")}</p>
                  <div className="ce-stack" role="group" aria-label={t("Takes")}>
                    <button type="button" className={!grabbed.alt ? "on" : ""} onClick={() => useTake(null)}><i style={prep ? { backgroundImage: `url(${prep.strip})`, backgroundPositionX: thumbX(grabbed, 42) } : undefined} /><span>{t("Original")}</span></button>
                    {takes.map((x, n) => <button type="button" key={x.url} className={grabbed.alt === x.url ? "on" : ""} title={x.words} onClick={() => useTake(x.url)}><video src={`${x.url}#t=0.6`} preload="metadata" muted playsInline style={prep ? { backgroundImage: `url(${prep.strip})`, backgroundPositionX: thumbX(grabbed, 42) } : undefined} /><span>{t("Take {n}", { n: n + 2 })}</span></button>)}
                  </div>
                </>)}
                {wh ? (
                  <div className="ce-making" role="status"><HelpurrBar pct={Math.min(94, 8 + ((Date.now() - wh.at) / 1000 / 200) * 86)} small /><span>{t("Making your edit. About 2 to 4 minutes. You can keep working.")}</span><q>{wh.words}</q><button type="button" className="ce-cancel" onClick={() => cancelEdit(keyOf(grabbed))}>{t("Cancel this edit")}</button></div>
                ) : tooLong ? (
                  <p className="ce-hint">{t("Split this piece to {n} seconds or less first.", { n: FIX_ENGINES[eng].max })}</p>
                ) : (<>
                  <textarea id="ce-words" value={words} maxLength={FIX_WORDS_MAX} onChange={(e) => setWords(e.target.value)} placeholder={t("Example: he looks at the door before he speaks")} rows={takes.length ? 1 : 2} />
                  <div className="ce-gorow">
                    <button type="button" className="ce-go" onClick={makeEdit} disabled={words.trim().length < 3 || nWait >= 6}>{takes.length ? t("Make another take") : t("Make the edit")}<small>{nWait >= 6 ? t("Six edits are already being made. Wait for one to finish.") : d.fixFree ? t("Free for now ({n} tokens later)", { n: fixTokens(grabbed.a, grabbed.b) }) : t("{n} tokens · given back if it fails", { n: fixTokens(grabbed.a, grabbed.b) })}</small></button>
                  </div>
                </>)}
                {/* the owner 12-29: "edits should be done singularly and stacked on request… handed to the customer as a Helpful tip" */}
                <p className="ce-hint ce-one"><b>{t("Tip")}:</b> {t("one change per edit lands best. You can ask for several at once, but some may get missed. To stack changes, wait for the take to come back, then edit it.")}</p>
                {fixWantsSound(words) && <p className="ce-hint">{t("This changes the sound, so the scene is voiced again. The voice may not match the rest of the film.")}</p>}
                {fixNote && <p className="ce-hint bad">{fixNote}</p>}
              </div>
            )}
          </>)}
        </aside>

        <section className="ce-tl" style={{ ["--ce-h" as string]: `${geo.H}px` }}>
          <div className="ce-bar">
            <button type="button" className="ce-play" onClick={play} aria-label={playing ? t("Pause") : t("Play")}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff">{playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4.5v15l13-7.5z" />}</svg>
            </button>
            <span className="ce-time">{fmt(now)} <i>/ {fmt(total)}</i></span>
            <span className="ce-where">{t("Scene {n} of {total}", { n: pos.i + 1, total: pieces.length })}</span>
            <span className="ce-meter" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} className={`${lv * 10 > k + 0.2 ? "on" : ""}${k > 8 ? " h" : k > 6 ? " w" : ""}`} style={{ height: 7 + k * 1.7 }} />)}</span>
            <div className="ce-overwrap">
              <div className="ce-over" onPointerDown={overDrag} onPointerMove={overDrag} role="slider" aria-label={t("Whole video. Drag to jump.")} aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(now)} tabIndex={0} onKeyDown={(e) => { if (e.key === "ArrowRight") goTo(Math.min(total - 0.05, now + 1)); if (e.key === "ArrowLeft") goTo(Math.max(0, now - 1)); }}>
                {pieces.map((p, i) => <i key={`${keyOf(p)}-${i}`} className={i === sel ? "on" : ""} style={p.add ? { flexGrow: pieceSeconds(p), background: "#1d4a35" } : { flexGrow: pieceSeconds(p), backgroundImage: `url(${prep.strip})`, backgroundPositionX: thumbX(p, 30) }} />)}
                <b style={{ left: `${total > 0 ? (now / total) * 100 : 0}%` }} />
              </div>
              <span className="ce-overlab">{t("Whole video. Drag to jump.")}</span>
            </div>
          </div>
          <div className="ce-lane">
            <div className="ce-head"><span className="ce-grip" onPointerDown={laneDown(1)} title={t("Drag to scrub")} /></div>
            <div className="ce-scroll" ref={sc} onScroll={onScroll} onPointerDown={laneDown(-1)} onWheel={onWheel} onTouchStart={() => { if (run.current) halt(); }}>
              <div className="ce-track">
                <button type="button" className="ce-plus s" onClick={() => openAdd(0)} aria-label={t("Add a clip")} title={t("Add a clip")}><b>＋</b><small>{t("Add")}</small></button>
                {pieces.map((p, i) => (
                  <span key={i} className="ce-cell">
                    <PieceCol p={p} i={i} on={i === sel} take={takeOf(p)} fresh={!p.add && fresh.includes(keyOf(p))} opts={p.add ? 0 : (alts.get(keyOf(p)) || []).length + ((alts.get(keyOf(p)) || []).length ? 1 : 0)} optsLabel={t("{n} options", { n: p.add ? 0 : (alts.get(keyOf(p)) || []).length + 1 })} busy={!p.add && !!waits[keyOf(p)]} start={starts[i]} geo={geo} prep={prep} spots={spots} onPick={pick} onTrim={onTrim} />
                    {i < pieces.length - 1 && <button type="button" className={`ce-join ${joins[i].kind}`} onClick={() => { if (!dragged.current) setSheet({ k: "join", i }); }} aria-label={joins[i].kind === "bumpy" ? t("Bumpy join") : joins[i].kind === "blend" ? t("Blended join") : t("Smooth join")}><span /></button>}
                  </span>
                ))}
                <button type="button" className="ce-plus e" onClick={() => openAdd(pieces.length)} aria-label={t("Add a clip")} title={t("Add a clip")}><b>＋</b><small>{t("Add")}</small></button>
              </div>
            </div>
          </div>
          <div className="ce-key"><span><i />{t("smooth join")}</span><span><i className="b" />{t("bumpy join, tap to blend")}</span><span><i className="t" />{t("clean place to cut")}</span>{nWait > 0 && <button type="button" className="ce-mk" onClick={() => setSel(-1)}>✨ {nWait === 1 ? t("1 edit being made") : t("{n} edits being made", { n: nWait })}</button>}<span className="ce-cnt">{t("{n} scenes", { n: pieces.length })}{bumpy ? ` · ${t("{n} bumpy joins", { n: bumpy })}` : ""}</span></div>
        </section>
      </>)}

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
              : <p className="ce-hint">{t("These pieces are too short to blend.")}</p>}
            <button type="button" className="ce-go ghost" onClick={() => openAdd(i + 1)}>＋ {t("Add a clip here")}</button>
          </>); })()}
          {sheet.k === "del" && grabbed && (<>
            {/* TWO STEPS to take a scene out (the owner 12-26: "on any scene deletion thing there needs to be a two step") */}
            <h2>{grabbed.add ? t("Take this clip out of the film?") : t("Take scene {n} out of the film?", { n: sel + 1 })}</h2>
            <p>{t("The film gets {s} seconds shorter and the scenes around it close up. Nothing is lost: Undo brings it straight back, and your original video is never touched.", { s: pieceSeconds(grabbed).toFixed(1) })}</p>
            <button type="button" className="ce-go bad" onClick={() => { del(); setSheet(null); }}>{t("Yes, take it out")}</button>
            <button type="button" className="ce-go ghost" onClick={() => setSheet(null)}>{t("Keep it in")}</button>
          </>)}
          {sheet.k === "add" && (<>
            <h2>{t("Add a clip")}</h2>
            <p>{t("Pick one of your videos. It goes in right here, and you can trim it after.")}</p>
            {!lib.data ? <p className="ce-hint">{t("Loading your videos…")}</p> : !lib.data.clips.length ? <p className="ce-hint">{t("No other videos in your Archive yet.")}</p> : (
              <div className="ce-clips">{lib.data.clips.map((c) => <button type="button" key={c.id} onClick={() => addClip(c, sheet.at)}>{c.poster ? <img src={c.poster} alt="" loading="lazy" /> : <i>🎬</i>}<span>{c.title}</span></button>)}</div>
            )}
          </>)}
          {sheet.k === "save" && (<>
            <h2>{t("Save this cut?")}</h2>
            <p>{t("It is saved as a new video, {len} long. Your original stays exactly as it was.", { len: fmt(total) })}</p>
            {anyCap && (
              <div className="ce-capstyle" role="group" aria-label={t("Captions")}>
                <b>{t("Captions")}</b>
                {CUT_CAP_STYLES.map((k) => <button type="button" key={k} className={capStyle === k ? "on" : ""} aria-pressed={capStyle === k} onClick={() => setCapStyle(k)}>{t(k === "subtitles" ? "Subtitles" : k === "bold" ? "Bold" : "Highlight")}</button>)}
              </div>
            )}
            <button type="button" className="ce-go" onClick={doSave}>{t("Save my cut")}<small>{t("{n} tokens · ready in about a minute", { n: d.cost })}</small></button>
          </>)}
        </aside>
      )}
    </main>
  );
}


const CSS = `
.ce{--card:#FEFDF9;--ink:#14201A;--soft:#4A554E;--line:#D9DECE;--green:#0C7A46;--green2:#12A85E;--tint:#EAF6EE;--gold:#F2C14E;--gold2:#B98A12;--amber:#F08A24;--lane:#EEF2E6;max-width:1320px;margin:0 auto;padding:10px max(12px,env(safe-area-inset-left)) 20px;display:flex;flex-direction:column;gap:10px;color:var(--ink)}
.ce *{box-sizing:border-box}.ce>*{min-width:0}
.ce button{font-family:inherit;cursor:pointer;border:0;color:inherit;background:none}
.ce button:focus-visible,.ce a:focus-visible,.ce-over:focus-visible,.ce textarea:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.ce-top{display:flex;align-items:center;gap:8px}
.ce-top a{color:var(--green);font-weight:700;font-size:14px;text-decoration:none;white-space:nowrap;min-height:44px;display:inline-flex;align-items:center}
.ce-top h1{flex:1;min-width:0;margin:0;font:800 18px/1.2 Poppins,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ce-rnd{width:44px;height:44px;border-radius:99px;background:var(--card)!important;box-shadow:0 0 0 1.5px var(--line);display:grid!important;place-items:center;color:var(--ink)!important;padding:0!important}
.ce-rnd:disabled{opacity:.35}
.ce-save{min-height:44px;padding:0 22px!important;border-radius:99px;background:linear-gradient(100deg,var(--green2),var(--green))!important;color:#fff!important;font:800 15px Poppins,system-ui,sans-serif;box-shadow:0 8px 18px -10px rgba(12,122,70,.9)}
.ce-save:disabled{background:#E1E6DA!important;color:#8B978D!important;box-shadow:none}
.ce-load{margin:8vh auto 0;width:min(520px,100%);padding:26px 22px 22px;border-radius:26px;background:var(--card);box-shadow:0 0 0 1.5px var(--line),0 26px 44px -34px rgba(20,32,26,.5);text-align:center}
.ce-load-t{margin:14px 0 2px;font:800 19px Poppins,system-ui,sans-serif}
.ce-load-s{margin:0;color:var(--soft);font-size:14px}
.ce-view{position:relative;border-radius:22px;overflow:hidden;background:#0c120f;width:min(100%,calc(38vh*var(--arn,1.78)));aspect-ratio:var(--arn,1.78);margin:0 auto;box-shadow:0 22px 40px -28px rgba(20,32,26,.7),0 0 0 1px rgba(20,32,26,.12)}
.ce-view video{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain;cursor:pointer;background:#0c120f}
.ce-view .ce-alt{pointer-events:none;transition:opacity .12s}
.ce-where{padding:4px 11px;border-radius:99px;background:var(--tint);color:var(--green);font-weight:700;font-size:12.5px;white-space:nowrap}
/* THE PANEL: what you can do right now, in words */
.ce-panel{order:3;display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:22px;background:var(--card);box-shadow:0 0 0 1.5px var(--line)}
.ce-panel h2{margin:0;font:800 20px/1.2 Poppins,system-ui,sans-serif}
.ce-lead{margin:-4px 0 2px;color:var(--soft);font-size:14px}
.ce-act{display:flex!important;align-items:center;gap:12px;text-align:left;width:100%;min-height:58px;padding:8px 12px!important;border-radius:18px;background:#fff!important;box-shadow:0 0 0 1.5px var(--line);color:var(--ink)!important;transition:transform .12s,box-shadow .12s}
.ce-act:not(:disabled):hover{transform:translateY(-1px);box-shadow:0 0 0 2px var(--green),0 10px 18px -14px rgba(12,122,70,.8)}
.ce-act:disabled{opacity:1;background:#F4F6EF!important;color:#8B978D!important}.ce-act:disabled small{color:#9AA59C}.ce-act:disabled .ce-ic{background:#E9EDE2;color:#9AA59C}
a.ce-act{text-decoration:none}
.ce-act.clean{box-shadow:0 0 0 1.5px var(--line),inset 4px 0 0 var(--green2)}
.ce-ic{width:44px;height:44px;border-radius:14px;background:var(--tint);color:var(--green);display:grid;place-items:center;flex:none}
.ce-act b{display:block;font:700 16px Poppins,system-ui,sans-serif}.ce-act small{display:block;color:var(--soft);font-size:13px;line-height:1.3}
.ce-tip{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;background:var(--tint);font-size:13.5px;color:var(--ink)}
.ce-tip img{width:34px;height:34px;image-rendering:pixelated;flex:none}
.ce-swap{color:var(--green);font-weight:700;font-size:14px;text-decoration:none;min-height:44px;display:inline-flex;align-items:center}
.ce-note{padding:10px 12px;border-radius:16px;background:#FFF3F0;box-shadow:0 0 0 1.5px #F1C4BB}
.ce-note.good{background:#FFFBEA;box-shadow:0 0 0 2px var(--gold)}
.ce-note b{display:block;font:700 15px Poppins,system-ui,sans-serif}.ce-note span{font-size:13.5px;color:var(--soft)}.ce-note a{color:var(--green);font-weight:700}
.ce-grabbed{display:flex;align-items:center;gap:11px}
.ce-grabbed i{width:62px;height:44px;border-radius:12px;background-size:auto 100%;background-repeat:no-repeat;background-color:#223;box-shadow:0 0 0 3px var(--gold);flex:none}
.ce-grabbed b{display:block;font:800 17px/1.15 Poppins,system-ui,sans-serif}.ce-grabbed small{color:var(--soft);font-size:13.5px}
.ce-grabbed span{flex:1;min-width:0}
.ce-x{min-height:40px;padding:0 16px!important;border-radius:99px;background:var(--tint)!important;color:var(--green)!important;font-weight:700;font-size:14px}
.ce-kit{display:flex;flex-direction:column;gap:7px;padding:10px 12px;border-radius:18px;background:#fff;box-shadow:0 0 0 1.5px var(--line)}
.ce-kit label{font:800 14.5px/1.25 Poppins,system-ui,sans-serif}
.ce-kit textarea{width:100%;border:0;border-radius:14px;padding:9px 12px;background:var(--cream,#FAF6EC);box-shadow:0 0 0 1.5px var(--line);font:500 16px/1.4 Inter,system-ui,sans-serif;color:var(--ink);resize:none}
.ce-kit textarea:focus{outline:none;box-shadow:0 0 0 2.5px var(--green)}
.ce-kitrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ce-seg{display:flex;flex:1 1 180px;gap:4px;padding:4px;border-radius:14px;background:rgba(20,32,26,.06)}
.ce-seg button{flex:1;min-height:40px;border-radius:11px;background:none!important;color:var(--soft)!important;font:800 14px Poppins,system-ui,sans-serif;padding:0 6px!important}
.ce-seg button.on{background:#fff!important;color:var(--green)!important;box-shadow:0 2px 6px -2px rgba(20,32,26,.35)}
.ce-mute{flex:none;min-height:48px;border-radius:14px;padding:0 14px!important;background:rgba(20,32,26,.06)!important;color:var(--ink)!important;font:800 13.5px Poppins,system-ui,sans-serif;white-space:nowrap}
.ce-mute.on{background:#FBE9E6!important;color:#A3271C!important}
.ce-cap{position:absolute;left:6%;right:6%;bottom:7%;text-align:center;pointer-events:none;color:#fff;font:700 clamp(12px,2.4vh,19px)/1.3 Poppins,system-ui,sans-serif;text-shadow:0 2px 4px #000,0 0 2px #000;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.ce-cap.subtitles{background:rgba(0,0,0,.5);border-radius:8px;padding:4px 8px}
.ce-cap.bold,.ce-cap.highlight{bottom:16%;font-weight:900;font-size:clamp(14px,3vh,24px);text-transform:uppercase;-webkit-text-stroke:1px #000}
.ce-cap.highlight{color:#FFE14A}
.ce-capstyle{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:2px 0 10px}
.ce-capstyle b{font:800 14px Poppins,system-ui,sans-serif;margin-right:4px}
.ce-capstyle button{min-height:44px;border-radius:13px;padding:0 14px!important;background:rgba(20,32,26,.06)!important;color:var(--ink)!important;font:800 13.5px Poppins,system-ui,sans-serif}
.ce-capstyle button.on{background:var(--green)!important;color:#fff!important}
.ce-magic{display:flex;flex-direction:column;gap:7px;padding:10px 12px;border-radius:18px;background:linear-gradient(160deg,#FFF8DD,#FFFDF4);box-shadow:0 0 0 2px var(--gold)}
.ce-magic label{font:800 14.5px/1.25 Poppins,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ce-magic textarea{width:100%;border:0;border-radius:14px;padding:10px 12px;background:#fff;box-shadow:0 0 0 1.5px var(--line);font:500 16px/1.4 Inter,system-ui,sans-serif;color:var(--ink);resize:none}
.ce-eng{display:flex;align-items:center;gap:10px;font-size:12.5px;font-weight:700;color:var(--soft)}.ce-eng .ce-seg{flex:0 0 170px;margin-left:auto;background:rgba(20,32,26,.06)}.ce-eng .ce-seg button{min-height:32px;font-size:13px}
.ce-takes{display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;padding:2px 2px 6px}.ce-takes button{flex:none;min-height:40px;padding:0 14px!important;border-radius:12px;font-weight:700;font-size:13.5px;background:#fff!important;color:var(--soft)!important;box-shadow:0 0 0 1.5px var(--line);white-space:nowrap}.ce-takes button.on{color:var(--green)!important;box-shadow:0 0 0 2px var(--green)}
.ce-making q{font-style:italic;color:var(--ink);font-size:13px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ce-cancel{justify-self:center;min-height:34px;padding:0 16px!important;border-radius:12px;background:#FFF3F0!important;color:#A3271C!important;font-weight:700;font-size:13.5px}
.ce-new{position:absolute;right:6px;top:6px;width:11px;height:11px;border-radius:99px;background:var(--gold);box-shadow:0 0 0 2px #fff;animation:ce-pu 1.2s infinite}
.ce-col{position:relative}
.ce-trim{position:absolute;top:20px;height:var(--ce-h);width:24px;cursor:ew-resize;touch-action:none;z-index:7}
.ce-trim::after{content:"";position:absolute;top:20%;bottom:20%;width:7px;border-radius:7px;background:var(--gold);box-shadow:0 0 0 2px #fff,0 2px 7px rgba(20,32,26,.45)}
.ce-trim.a{left:-6px}.ce-trim.a::after{left:9px}.ce-trim.b{right:-6px}.ce-trim.b::after{right:9px}
.ce-col.stack .ce-pic{box-shadow:0 -5px 0 -2px #AEBFB1,0 -10px 0 -5px #CBD8CD,0 2px 6px -2px rgba(20,32,26,.35)}
.ce-col.on.stack .ce-pic{box-shadow:0 0 0 3.5px var(--gold),0 -8px 0 -1px #E2C36B,0 -13px 0 -5px #EBD9A2,0 6px 16px -4px rgba(185,138,18,.7)}
.ce-opts{position:absolute;right:6px;bottom:6px;white-space:nowrap;padding:2px 8px;border-radius:99px;background:rgba(12,18,15,.78);color:#fff;font:700 11px Inter,system-ui,sans-serif}
.ce-busy{position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:99px;background:rgba(255,248,221,.94);display:grid;place-items:center;font-size:15px;box-shadow:0 0 0 2px var(--gold);animation:ce-bz 1.4s ease-in-out infinite}
@keyframes ce-bz{50%{transform:scale(1.18)}}
.ce-multi{margin:0;font-weight:600;font-size:12.5px;color:var(--soft)}
.ce-stack{display:flex;gap:9px;overflow-x:auto;scrollbar-width:thin;padding:4px 3px 2px}
.ce-stack button{flex:none;display:grid!important;gap:3px;padding:0!important;background:none!important;color:var(--soft)!important;font-weight:700;font-size:12px;text-align:center}
.ce-stack i,.ce-stack video{display:block;width:72px;height:42px;border-radius:11px;background-color:#223;background-size:auto 100%;background-repeat:no-repeat;object-fit:cover;box-shadow:0 0 0 1.5px var(--line),0 3px 0 -1px #CBD8CD}
.ce-stack button.on{color:var(--green)!important}.ce-stack button.on i,.ce-stack button.on video{box-shadow:0 0 0 3px var(--gold),0 6px 12px -6px rgba(185,138,18,.8)}
.ce-gorow{display:flex;gap:8px;align-items:stretch}.ce-gorow .ce-go{flex:1;min-width:0}
.ce-gorow{flex-direction:row-reverse}.ce-engs{flex:0 0 124px;background:rgba(20,32,26,.06)}.ce-engs button{min-height:0;font-size:13px}
.ce-tray{order:-1;display:grid;gap:6px;padding:10px;border-radius:16px;background:linear-gradient(160deg,#FFF8DD,#FFFDF4);box-shadow:0 0 0 1.5px var(--gold)}
.ce-tray>b{font:800 14px Poppins,system-ui,sans-serif}
.ce-panel:has(.ce-tray) h2,.ce-panel:has(.ce-tray) .ce-lead,.ce-panel:has(.ce-tray) .ce-tip,.ce-panel:has(.ce-tray) .ce-act small{display:none}
.ce-panel:has(.ce-tray) .ce-act{min-height:48px;padding:4px 10px!important}.ce-panel:has(.ce-tray) .ce-ic{width:36px;height:36px;border-radius:12px}
.ce-tray{padding:8px 10px!important;gap:2px!important}
.ce-job{display:flex;align-items:center;gap:8px}
.ce-job>button:first-child{flex:1;min-width:0;display:flex!important;align-items:center;gap:9px;padding:0!important;background:none!important;text-align:left;color:var(--ink)!important;min-height:44px}
.ce-job i{flex:none;width:56px;height:40px;border-radius:9px;background-color:#223;background-size:auto 100%;background-repeat:no-repeat}
.ce-job span{min-width:0}.ce-job span b{display:block;font-size:13.5px}.ce-job small{display:block;color:var(--soft);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ce-job.ready span b::after{content:" ●";color:var(--gold)}
.ce-spin{flex:none;width:18px;height:18px;border-radius:99px;border:3px solid rgba(185,138,18,.25);border-top-color:var(--gold);animation:ce-sp 1s linear infinite}
@keyframes ce-sp{to{transform:rotate(360deg)}}
.ce-jobx{flex:none;width:34px;height:34px;border-radius:99px;background:#FFF3F0!important;color:#A3271C!important;padding:0!important;font-weight:700}
.ce-mk{min-height:28px;padding:0 11px!important;border-radius:99px;background:#FFF3C4!important;color:#5d4504!important;font-weight:700;font-size:12px;margin-left:auto}
.ce-addt{display:grid!important;place-items:center;height:var(--ce-h);background:linear-gradient(140deg,#1d4a35,#0f2e21);color:#eaf6ee;font-style:normal;font-weight:700;font-size:12.5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 26px;box-sizing:border-box}
.ce-plus b{display:block;font-size:20px;line-height:18px}.ce-plus small{display:block;font-size:9.5px;font-weight:700;line-height:11px}
.ce-plus{flex:none;align-self:center;width:44px;height:44px;border-radius:15px;background:#fff!important;color:var(--green)!important;box-shadow:0 0 0 1.5px var(--line),0 4px 10px -6px rgba(20,32,26,.5);padding:0!important;display:grid!important;place-items:center}
.ce-plus{place-content:center}.ce-plus.s{margin:0 12px 0 -56px}.ce-plus.e{margin:0 -56px 0 12px}
.ce-clips{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;max-height:46vh;overflow:auto;padding:2px}
.ce-clips button{display:grid!important;gap:5px;padding:0!important;background:none!important;text-align:left;color:var(--ink)!important;font-weight:600;font-size:12.5px}
.ce-clips img,.ce-clips i{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:12px;background:var(--lane);display:grid;place-items:center;font-style:normal;font-size:26px}
.ce-clips span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ce-making{display:grid;gap:4px;font-size:13.5px;color:var(--soft);text-align:center}
.ce-hint{margin:0;font-size:13.5px;color:var(--soft);font-weight:600}.ce-hint.bad{color:#A3271C}.ce-one{font-size:12.5px;background:rgba(12,122,70,.08);border-radius:10px;padding:6px 10px}.ce-one b{color:#0C7A46}
.ce-row{display:flex;align-items:center;gap:10px}
.ce-lab{width:58px;flex:none;font:700 14px Poppins,system-ui,sans-serif}
.ce-seg{flex:1;display:flex;gap:4px;padding:4px;border-radius:14px;background:var(--lane)}
.ce-seg button{flex:1;min-height:40px;border-radius:11px;font-weight:700;font-size:13.5px;color:var(--soft)!important;padding:0 4px!important;white-space:nowrap}
.ce-seg button.on{background:#fff!important;color:var(--green)!important;box-shadow:0 1px 3px rgba(20,32,26,.18),0 0 0 1.5px var(--green)}
.ce-del{min-height:40px;display:inline-flex!important;align-items:center;gap:6px;border-radius:99px;color:#A3271C!important;font-weight:700;font-size:14px;background:none!important;padding:0 10px!important}.ce-del:hover{background:#FFF3F0!important}
.ce-del:disabled{opacity:.4}
/* THE FILM: the whole of it on one bar, and the stretch around the gold line large beneath */
.ce-tl{order:2;border-radius:22px;background:var(--card);box-shadow:0 0 0 1.5px var(--line);padding:12px 0 10px;overflow:hidden}
.ce-bar{display:flex;align-items:center;gap:11px;padding:0 14px 8px;flex-wrap:wrap}
.ce-play{width:52px;height:52px;border-radius:99px;background:linear-gradient(140deg,var(--green2),var(--green))!important;display:grid!important;place-items:center;box-shadow:0 10px 20px -8px rgba(18,168,94,.8);flex:none;padding:0!important}
.ce-time{font-weight:800;font-size:18px;font-variant-numeric:tabular-nums;white-space:nowrap;font-family:Poppins,system-ui,sans-serif}.ce-time i{font-style:normal;color:#7C8A80;font-size:13px;font-weight:600}
.ce-meter{display:flex;align-items:flex-end;gap:3px;height:24px}
.ce-meter i{width:5px;border-radius:2px;background:#DDE3D5}
.ce-meter i.on{background:var(--green2)}.ce-meter i.on.w{background:var(--gold)}.ce-meter i.on.h{background:#E5533D}
.ce-overwrap{flex:1 1 100%;min-width:0;display:grid;gap:3px}
.ce-over{position:relative;display:flex;gap:2px;height:30px;border-radius:9px;cursor:pointer;touch-action:none;user-select:none}
.ce-over i{display:block;flex:1 1 0;min-width:2px;border-radius:5px;background-size:auto 100%;background-repeat:no-repeat;background-color:#C9D2C6;opacity:.85}
.ce-over i.on{box-shadow:0 0 0 2.5px var(--gold);opacity:1;z-index:1}
.ce-over b{position:absolute;top:-5px;bottom:-5px;width:6px;margin-left:-3px;border-radius:4px;background:var(--gold);box-shadow:0 0 0 2px #fff,0 2px 6px rgba(20,32,26,.45);pointer-events:none;z-index:2}
.ce-overlab{font-size:11.5px;font-weight:600;color:#7C8A80}
.ce-lane{position:relative;background:var(--lane);padding:6px 0 24px}
.ce-lane::before,.ce-lane::after{content:"";position:absolute;top:0;bottom:0;width:34px;z-index:5;pointer-events:none}
.ce-lane::before{left:0;background:linear-gradient(90deg,var(--lane),rgba(238,242,230,0))}.ce-lane::after{right:0;background:linear-gradient(270deg,var(--lane),rgba(238,242,230,0))}
.ce-scroll{overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain;cursor:grab}.ce-scroll::-webkit-scrollbar{display:none}
.ce-scroll:active{cursor:grabbing}
.ce-track{display:flex;align-items:stretch;padding:0 82% 0 18%;width:max-content;user-select:none}
.ce-cell{display:flex;align-items:stretch}
.ce-col{position:relative;flex:none;display:grid!important;grid-template-rows:16px var(--ce-h) 28px;gap:4px;padding:0!important;text-align:left;border-radius:0!important;min-height:0!important;cursor:inherit!important}
.ce-rul{position:relative;display:block;font-weight:700;font-size:10px;color:#7C8A80}
.ce-rul u{position:absolute;top:0;text-decoration:none;padding-left:4px;border-left:1.5px solid #C2CBBD;height:14px;line-height:11px}
.ce-rul s{position:absolute;bottom:-10px;margin-left:-4px;border:4px solid transparent;border-top:6px solid var(--gold);z-index:5;filter:drop-shadow(0 1px 1px rgba(20,32,26,.5))}
.ce-pic{position:relative;display:flex;border-radius:12px;overflow:hidden;background:#223;box-shadow:0 2px 6px -2px rgba(20,32,26,.35)}
.ce-pic i{display:block;height:100%;background-size:auto 100%;background-repeat:no-repeat;flex:none;pointer-events:none}
.ce-col.on .ce-pic em{left:20px}
.ce-pic em{position:absolute;left:6px;top:6px;font-weight:700;font-size:10.5px;font-style:normal;background:rgba(16,26,21,.78);color:#fff;padding:1px 7px;border-radius:99px;z-index:4}
.ce-col.alt .ce-pic em{background:var(--gold);color:#2c2100}
.ce-col.on .ce-pic{box-shadow:0 0 0 3.5px var(--gold),0 6px 16px -4px rgba(185,138,18,.7)}
.ce-snd{display:block;overflow:hidden}.ce-snd canvas{display:block;width:100%;height:28px}
.ce-join{position:relative;flex:none;width:28px;display:grid!important;grid-template-rows:16px var(--ce-h) 1fr;gap:4px;z-index:5;padding:0!important;min-height:0!important}
.ce-join::after{content:"";position:absolute;inset:0 -10px}
.ce-join span{grid-row:2;align-self:center;justify-self:center;width:12px;height:12px;border-radius:4px;transform:rotate(45deg);background:var(--green2);box-shadow:0 0 0 2.5px var(--lane)}
.ce-join.bumpy span{background:var(--amber);box-shadow:0 0 0 2.5px var(--lane),0 0 10px rgba(240,138,36,.9);animation:ce-pu 1.6s ease-in-out infinite}
.ce-join.blend span{background:linear-gradient(135deg,var(--green2),var(--gold))}
@keyframes ce-pu{50%{transform:rotate(45deg) scale(1.25)}}
.ce-head{position:absolute;left:18%;top:2px;bottom:6px;width:3px;margin-left:-1.5px;background:var(--gold2);border-radius:3px;pointer-events:none;z-index:6;box-shadow:0 0 0 1.5px #fff}
.ce-grip{position:absolute;left:-13px;bottom:-4px;width:29px;height:20px;border-radius:12px 12px 8px 8px;background:var(--gold);box-shadow:0 0 0 2px #fff,0 3px 8px rgba(20,32,26,.4);pointer-events:auto;cursor:ew-resize;touch-action:none}
.ce-grip::after{content:"";position:absolute;left:9px;right:9px;top:5px;height:9px;border-left:2px solid #7a5a06;border-right:2px solid #7a5a06}
.ce-key{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;padding:8px 14px 0;font-weight:600;font-size:12.5px;color:#5C6A61}
.ce-key i{display:inline-block;width:9px;height:9px;border-radius:3px;transform:rotate(45deg);margin-right:7px;background:var(--green2)}
.ce-key i.b{background:var(--amber)}.ce-key i.t{transform:none;width:0;height:0;border-radius:0;background:none;border:5px solid transparent;border-top:7px solid var(--gold2);vertical-align:-5px;margin-right:5px}
.ce-cnt{margin-left:auto;color:var(--ink);font-weight:700}
.ce-shade{position:fixed;inset:0;background:rgba(20,32,26,.5);z-index:10700}
.ce-sheet{position:fixed;left:0;right:0;bottom:0;z-index:10701;background:var(--card);color:var(--ink);border-radius:26px 26px 0 0;padding:10px 16px calc(20px + env(safe-area-inset-bottom));max-height:88vh;overflow:auto;animation:ce-up .24s cubic-bezier(.2,.8,.2,1)}
@keyframes ce-up{from{transform:translateY(40px);opacity:0}}
.ce-grab{width:44px;height:5px;border-radius:9px;background:var(--line);margin:0 auto 12px}
.ce-sheet h2{margin:0 0 3px;font:800 21px Poppins,system-ui,sans-serif}
.ce-sheet p{margin:0 0 12px;color:var(--soft);font-size:14.5px}
.ce-go{width:100%;min-height:54px;border-radius:16px;background:linear-gradient(100deg,var(--green2) 30%,var(--green))!important;color:#fff!important;font:800 16.5px Poppins,system-ui,sans-serif;box-shadow:0 12px 22px -12px rgba(12,122,70,.95);padding:6px 12px!important}
.ce-go:disabled{background:#E1E6DA!important;color:#8B978D!important;box-shadow:none}
.ce-go small{display:block;font:600 12px/1.3 Inter,system-ui,sans-serif;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ce-magic .ce-go{min-height:48px}
.ce-go.bad{background:linear-gradient(100deg,#C5382B,#A3271C)!important;box-shadow:0 12px 22px -12px rgba(163,39,28,.9);margin-bottom:8px}
.ce-go.ghost{background:#fff!important;color:var(--ink)!important;box-shadow:0 0 0 1.5px var(--line)}
@media(min-width:900px){
  .ce{display:grid;grid-template-columns:minmax(0,1fr) clamp(400px,36%,500px);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"top top" "view panel" "tl tl";gap:12px;padding-top:12px;padding-bottom:10px}
  .ce.ce-loading{display:flex}
  .ce-top{grid-area:top}.ce-top h1{font-size:22px}
  .ce-view{grid-area:view;height:100%;width:auto;max-width:100%;min-height:0;justify-self:center;margin:0}
  .ce-panel{grid-area:panel;overflow-y:auto;min-height:0;scrollbar-width:thin;padding:12px}
  .ce-tl{grid-area:tl}
  .ce-overwrap{flex:1 1 0}
  .ce-sheet{left:50%;right:auto;bottom:auto;top:22vh;width:430px;margin-left:-215px;border-radius:26px;box-shadow:0 30px 60px -30px rgba(20,32,26,.8)}
  .ce-grab{display:none}
}
/* A SHORT LAPTOP SCREEN: the legend and the bar's caption give their room to the film and its controls, so nothing in the panel is cut off */
@media(min-width:900px) and (max-height:700px){.ce{gap:8px;padding-top:6px;padding-bottom:6px}.ce-key,.ce-overlab{display:none}.ce-tl{padding:8px 0 0}.ce-lane{border-radius:0 0 22px 22px}.ce-panel{padding:10px;gap:8px}.ce-magic{padding:7px 10px;gap:5px}.ce-stack i,.ce-stack video{width:56px;height:32px}.ce-stack{padding:2px 3px 0}.ce-grabbed i{width:54px;height:38px}.ce-magic .ce-go{min-height:44px}.ce-top h1{font-size:19px}.ce-rnd,.ce-save{min-height:40px;height:40px}.ce-rnd{width:40px}}
/* ON A PHONE: the legend gives its room to the film strip, and a grabbed piece pulls its controls up into view under a shorter film */
@media(max-width:899px){body:has(.ce-sheet) .mm-fab{display:none}.ce-sheet{padding-bottom:calc(108px + env(safe-area-inset-bottom,0px))}.ce-gorow{flex-direction:column-reverse}.ce-engs{flex:none}.ce-engs button{min-height:36px}.ce-magic textarea{min-height:66px}.ce-magic label{white-space:normal}.ce-bar{gap:8px}.ce-play{width:46px;height:46px}.ce-time{font-size:16px}.ce-where{padding:3px 9px;font-size:12px}.ce-meter{gap:2px}.ce-meter i{width:4px}.ce-key>span:not(.ce-cnt){display:none}.ce-key{justify-content:space-between}.ce.sel .ce-view{width:min(100%,calc(24vh*var(--arn,1.78)))}}
/* the site's floating Helpurr would sit on the strip's corner; on a computer the editor keeps its own Helpurr in the panel */
@media(min-width:900px){body:has(main.ce) .mm-fab{display:none}}
@media(prefers-reduced-motion:reduce){.ce-join.bumpy span,.ce-sheet{animation:none}.ce-act{transition:none}}
`;
