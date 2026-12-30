/* THE FILM EDITOR.
 *
 * A Kling 4 film (lean-scenes.server.ts) opens as its SCENES (2026-12-07 — the owner: "the video editor needs to contain
 * information about who is in the film along with dialogue from the scene and what happens in the scenes… be able to
 * individually swap that character out… very simple and easier to understand, and sexy"): the film on top, then the cast
 * as big faces, then a card per scene — its clip, who is in it, what happens, every line. Tap a face → pick another of
 * our actors → that scene (or every scene they are in) is filmed again with the new face (film-recast.server.ts). One
 * tap puts the cut from before the swap back.
 *
 * Films made the older way keep the shot strip: tap a shot → trim · speed · volume · re-roll · delete. */

import { json, type LoaderFunctionArgs, type ActionFunctionArgs, type MetaFunction } from "@remix-run/node";
import { useLoaderData, Link, useFetcher, useRevalidator } from "@remix-run/react";
import { useState, useEffect, useRef } from "react";
import { requireWebIdentity } from "../lib/web-auth.server";
import { regenShotTokens, takeRate, takeTokens } from "../lib/film-edit-price";
import { db } from "../db.server";
import { editFilmShot, type ShotOp } from "../lib/film-edit.server";
import { isAdminEmail } from "../lib/admin.server";
import { looksAlike, turnsOf } from "../lib/lean-scenes";
import { ELEMENT_CAST_IDS, ELEMENT_PICTURES, elementFileUrl, nameToken } from "../lib/take-elements";

export const meta: MetaFunction = () => [{ title: "Film Editor · EasyMode" }];

type Shot = { n: number; url: string; speaker: string; line: string; hasSeed: boolean };
type Person = { name: string; id: string; face: string };
type Scene = { scene: number; idx: number[]; urls: string[]; where: string; people: Person[]; action: string; lines: Array<{ who: string; line: string }>; seconds: number; /** each part's call and the second it starts at in the scene */ parts: Array<{ call: number; at: number }> };

/** Split "NAME: the line" into speaker + line for the shot label. */
function parseCaption(c: string): { speaker: string; line: string } {
  const m = (c || "").match(/^\s*([\p{Lu}][\p{L}'’-]{1,20})(?: \p{Lu}\.?)?\s*:\s*(.*)$/u);
  return m ? { speaker: m[1], line: m[2].trim() } : { speaker: "", line: (c || "").trim() };
}
// (every word capitalised — "Signor Benedetti", never "Signor benedetti"; our actors' upper-case names as names: "Cole")
const title = (s: string) => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
const stockFace = (id: string) => elementFileUrl("", id, ELEMENT_PICTURES.front);

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { shop, account } = await requireWebIdentity(request);
  const id = params.id || "";
  const a = await db.asset.findFirst({
    where: { id, shopId: shop.id },
    select: { id: true, title: true, bodyJson: true, metaJson: true },
  });
  if (!a) throw new Response("Film not found", { status: 404 });
  let body: { videoUrl?: string; treatment?: { faces?: Record<string, string> } } = {};
  let meta: {
    shots?: Array<{ url?: string; caption?: string; seed?: string; prompt?: string }>; engine?: string; aspect?: string;
    lean?: { calls?: Array<{ scene: number; part: number; where?: string; place?: string; seconds?: number; people?: Array<{ name: string; id: string }>; script?: Array<{ caption?: string; visual?: string }>; body?: { elements?: Array<{ frontal_image_url?: string }> } | null }> };
    recastUndo?: { what?: string };
  } = {};
  try { body = JSON.parse(a.bodyJson || "{}"); } catch { /* ignore */ }
  try { meta = JSON.parse(a.metaJson || "{}"); } catch { /* ignore */ }
  const shots: Shot[] = (meta.shots || [])
    .filter((s) => !!s && typeof s.url === "string")
    .map((s, i) => { const { speaker, line } = parseCaption(s!.caption || ""); return { n: i + 1, url: s!.url as string, speaker, line, hasSeed: !!(s!.seed && s!.prompt) }; });

  // A Kling 4 film: its scenes, who is in each, what happens, the lines
  const calls = meta.lean?.calls || [];
  const scenes: Scene[] = [];
  const cast = new Map<string, Person>();
  if (calls.length && calls.every((c) => Array.isArray(c.people)) && calls.length === shots.length) {
    calls.forEach((c, i) => {
      const people = (c.people || []).map((p, k) => {
        const face = ELEMENT_CAST_IDS.includes(p.id) ? stockFace(p.id) : body.treatment?.faces?.[p.id] || String(c.body?.elements?.[k]?.frontal_image_url || "");
        return { name: title(p.name), id: p.id, face };
      });
      people.forEach((p) => { if (!cast.has(nameToken(p.name))) cast.set(nameToken(p.name), p); });
      let s = scenes.find((x) => x.scene === c.scene);
      if (!s) { s = { scene: c.scene, idx: [], urls: [], where: String(c.where || c.place || "").split(/[,;—]/)[0].trim(), people: [], action: "", lines: [], seconds: 0, parts: [] }; scenes.push(s); }
      s.parts.push({ call: i, at: s.seconds }); s.idx.push(i); s.urls.push(shots[i].url); s.seconds += Number(c.seconds) || 0;
      for (const p of people) if (!s.people.some((q) => q.name === p.name)) s.people.push(p);
      for (const sh of c.script || []) {
        if (!s.action && sh.visual) s.action = String(sh.visual).replace(/\s+/g, " ").trim();
        for (const t of turnsOf(sh.caption || "")) s.lines.push({ who: t.speaker ? title(t.speaker) : "", line: t.line });
      }
    });
  }
  const { AVATARS } = await import("../lib/avatars");
  const castIds = [...cast.values()].map((p) => p.id);
  const descOf = (id: string) => AVATARS.find((x) => x.id === id)?.desc || "";
  // (each actor says whom of the film's people they would look like — the picker never offers a look-alike: "two Omar's again")
  const roster = scenes.length ? AVATARS.filter((x) => ELEMENT_CAST_IDS.includes(x.id)).map((x) => ({ id: x.id, name: title(x.name), face: stockFace(x.id), alike: castIds.filter((c) => c !== x.id && looksAlike(descOf(c), x.desc)) })) : [];
  return json({
    id: a.id,
    title: a.title || "Film",
    // (what a second filmed again costs, and a regenerated shot — film-edit-price.ts; the buttons say it before they are pressed)
    takeRate: takeRate(meta), regenTokens: regenShotTokens(meta),
    filmUrl: body.videoUrl || "",
    aspect: meta.aspect === "16:9" || meta.aspect === "1:1" ? meta.aspect : "9:16",
    engine: meta.engine === "kling3" ? "Kling" : "Veo",
    shots,
    scenes,
    cast: [...cast.values()],
    roster,
    undo: meta.recastUndo?.what || "",
    // (an operator sees exactly what each call asked the video engine — "why does the second Omar keep popping up")
    asked: isAdminEmail(account.email) ? calls.map((c) => ({ people: c.people, prompts: (() => {
      // (shot by shot — multi_prompt — or ONE prompt in Kling's own structure, line by line: lean-scenes.ts → guidePrompt)
      const b = c.body as { multi_prompt?: Array<{ prompt?: string }>; prompt?: string } | null | undefined;
      if (b?.multi_prompt?.length) return b.multi_prompt.map((p) => String(p.prompt || ""));
      return typeof b?.prompt === "string" ? b.prompt.split("\n").filter(Boolean) : [];
    })(), elements: ((c.body as { elements?: unknown[] } | null | undefined)?.elements || []).length, place: ((c.body as { image_urls?: string[] } | null | undefined)?.image_urls || [])[0] || "", start: String((c.body as { start_image_url?: string } | null | undefined)?.start_image_url || "") })) : null,
  });
}

export async function action(args: ActionFunctionArgs) {
  // (not enough tokens for a take: said on the page, as every other refusal here is)
  try { return await editAction(args); }
  catch (e) { if (e instanceof Error && e.name === "InsufficientTokensError") return json({ ok: false, error: e.message }); throw e; }
}
async function editAction({ request, params }: ActionFunctionArgs) {
  const { shop, account } = await requireWebIdentity(request);
  const form = await request.formData();
  const op = String(form.get("op") || "");
  const shotIndex = parseInt(String(form.get("shotIndex") || "-1"), 10);
  const jq = await import("../lib/job-queue.server");
  // (A NEW TAKE, A REDO, A SWAP AND A REGENERATED SHOT ARE PAID FOR — film-edit-price.ts, 2026-12-29: the seconds filmed again
  //  at the film's own rate, taken as the ask is queued, given back if it cannot be queued or the take fails)
  const { paidFilmEdit } = await import("../lib/film-edit-price.server");
  const enqueueJob: typeof jq.enqueueJob = (s, type, p, ...rest) => (type === "REGEN_SHOT" ? paidFilmEdit(s, p, (q) => jq.enqueueJob(s, type, q, ...rest)) : jq.enqueueJob(s, type, p, ...rest));
  // SWAP AN ACTOR — a scene, or every scene they are in, filmed again on the worker (film-recast.server.ts)
  if (op === "recast") {
    const name = String(form.get("name") || "");
    const newId = String(form.get("newId") || "");
    const sc = String(form.get("scene") ?? "");
    if (!name || !ELEMENT_CAST_IDS.includes(newId)) return json({ ok: false, error: "Pick one of our actors." });
    await enqueueJob(shop.id, "REGEN_SHOT", { assetId: params.id || "", shotIndex: -1, recast: { name, newId, ...(sc !== "" && /^\d+$/.test(sc) ? { scene: Number(sc) } : {}) } });
    return json({ ok: true, queued: true });
  }
  // A NEW TAKE of one scene, everyone as they are (film-recast.server.ts → retake) — when the video engine put a line on the
  // wrong face, or a take just didn't land
  if (op === "retake") {
    const sc = String(form.get("scene") ?? "");
    if (!/^\d+$/.test(sc)) return json({ ok: false, error: "Pick a scene." });
    await enqueueJob(shop.id, "REGEN_SHOT", { assetId: params.id || "", shotIndex: -1, recast: { name: "", newId: "", scene: Number(sc), ...(/^\d+$/.test(String(form.get("from") ?? "")) ? { fromCall: Number(form.get("from")) } : {}) } });
    return json({ ok: true, queued: true });
  }
  if (op === "undo") {
    const { undoRecast } = await import("../lib/film-recast.server");
    return json(await undoRecast(params.id || "", shop.id));
  }
  // ENGINE TEST (admins only, no button): render this shot again on another Kling host and keep it as
  // its own archive piece beside the film, to judge by ear whether fal's half-price copy of the model
  // matches. The film is not changed.
  if (op === "enginetest") {
    if (!isAdminEmail(account.email)) return json({ ok: false, error: "Unknown edit." });
    const host = String(form.get("host") || "");
    if (host !== "fal" && host !== "fal-std" && host !== "replicate") return json({ ok: false, error: "Pick fal, fal-std or replicate." });
    // whole=1: every shot, cut and finished like a render (engineTestFilm) — not just the one shot
    const whole = form.get("whole") === "1";
    await enqueueJob(shop.id, "REGEN_SHOT", { assetId: params.id || "", shotIndex, abHost: host, ...(whole ? { whole: true } : {}) });
    return json({ ok: true, queued: true });
  }
  if (op === "regen") {
    await enqueueJob(shop.id, "REGEN_SHOT", { assetId: params.id || "", shotIndex });
    return json({ ok: true, queued: true });
  }
  if (!["trim", "speed", "volume", "delete"].includes(op)) return json({ ok: false, error: "Unknown edit." });
  const num = (k: string) => { const v = parseFloat(String(form.get(k) || "")); return Number.isFinite(v) ? v : undefined; };
  const res = await editFilmShot({
    assetId: params.id || "", shopId: shop.id, op: op as ShotOp, shotIndex,
    startSec: num("startSec"), endSec: num("endSec"), factor: num("factor"), deltaDb: num("deltaDb"),
  });
  return json(res);
}

/** Wait for a queued AI job: poll the loader until the film's address changes (the new cut landed). */
function useJobWait(filmUrl: string, revalidate: () => void) {
  const [base, setBase] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const polls = useRef(0);
  useEffect(() => {
    if (!base) return;
    if (filmUrl !== base) { setBase(null); setSlow(false); polls.current = 0; return; }
    const isSlow = polls.current > 60;
    if (isSlow) setSlow(true);
    const t = setTimeout(() => { polls.current++; revalidate(); }, isSlow ? 60000 : 12000);
    return () => clearTimeout(t);
  }, [base, filmUrl, revalidate]);
  const start = () => { polls.current = 0; setSlow(false); setBase(filmUrl); };
  // (an ask the action refused — not enough tokens, a take already running — is not being filmed: the wait ends)
  const stop = () => { polls.current = 0; setSlow(false); setBase(null); };
  return { waiting: !!base, slow, start, stop };
}

export default function FilmEditor() {
  const d = useLoaderData<typeof loader>();
  return d.scenes.length ? <SceneEditor /> : <ShotEditor />;
}

/* ---------------- the scene editor (Kling 4 films) ---------------- */

function SceneEditor() {
  const d = useLoaderData<typeof loader>();
  const fx = useFetcher<{ ok?: boolean; error?: string; queued?: boolean }>();
  const rev = useRevalidator();
  const job = useJobWait(d.filmUrl, rev.revalidate);
  const [playing, setPlaying] = useState<{ urls: string[]; k: number } | null>(null);
  const [pick, setPick] = useState<{ person: Person; scene: number | null } | null>(null);
  const [chosen, setChosen] = useState<string>("");
  const [swapping, setSwapping] = useState<{ name: string; to: string; scene: number | null } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (fx.state === "idle" && fx.data?.ok && !fx.data.queued) rev.revalidate(); }, [fx.state, fx.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!job.waiting) setSwapping(null); }, [job.waiting]);
  useEffect(() => { if (fx.state === "idle" && fx.data && fx.data.ok === false) job.stop(); }, [fx.state, fx.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const src = playing ? playing.urls[playing.k] : d.filmUrl;
  const wide = d.aspect === "16:9";
  const busy = job.waiting || fx.state !== "idle";
  const playScene = (s: Scene) => { setPlaying({ urls: s.urls, k: 0 }); stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const open = (person: Person, scene: number | null) => { if (busy) return; setPick({ person, scene }); setChosen(""); };
  const go = () => {
    if (!pick || !chosen) return;
    const to = d.roster.find((r) => r.id === chosen)?.name || chosen;
    setSwapping({ name: pick.person.name, to, scene: pick.scene });
    job.start();
    fx.submit({ op: "recast", name: pick.person.name, newId: chosen, scene: pick.scene === null ? "" : String(pick.scene) }, { method: "post" });
    setPick(null);
  };
  const inScenes = (name: string) => d.scenes.filter((s) => s.people.some((p) => p.name === name)).length;
  // (a NEW TAKE of one scene — everyone as they are, filmed again; the old cut stays one tap away)
  const retake = (scene: number, from?: number) => {
    if (busy) return;
    setSwapping({ name: "", to: "", scene });
    job.start();
    fx.submit({ op: "retake", scene: String(scene), ...(typeof from === "number" ? { from: String(from) } : {}) }, { method: "post" });
  };

  return (
    <div className="fe">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="fe-top">
        <Link to="/web/archive" className="fe-back">← Archive</Link>
        <h1 className="fe-ttl">{d.title.replace(/^[^—]*—\s*/, "")}</h1>
      </div>

      <div ref={stageRef} className={`fe-stage${wide ? " wide" : ""}`}>
        {src
          ? <video key={src} className="fe-video" src={src} controls autoPlay={!!playing} playsInline
              onEnded={() => { if (playing && playing.k + 1 < playing.urls.length) setPlaying({ ...playing, k: playing.k + 1 }); }} />
          : <div className="fe-empty">This film’s media has expired.</div>}
        {playing && <button type="button" className="fe-whole" onClick={() => setPlaying(null)}>▶ Whole film</button>}
      </div>

      {swapping && (
        <div className="fe-working" role="status">
          <span className="fe-spark" aria-hidden />
          <div>{swapping.to ? <><b>{swapping.to}</b> is stepping in for <b>{swapping.name}</b>{swapping.scene === null ? " in every scene" : ` in scene ${swapping.scene + 1}`}.</> : <>A new take of <b>scene {(swapping.scene ?? 0) + 1}</b> is being filmed.</>}
            <span className="fe-sub">{job.slow ? "Taking longer than usual — it lands here when it’s done." : "Filming the new take, ~5–8 min. Stay or come back later."}</span></div>
        </div>
      )}
      {!swapping && d.undo && (
        <div className="fe-undo"><span>Changed: {d.undo.replace(/\b([A-Z])([A-Z]+)\b/g, (_m, a: string, b: string) => a + b.toLowerCase())}</span>
          <button type="button" disabled={busy} onClick={() => fx.submit({ op: "undo" }, { method: "post" })}>↩ Undo</button></div>
      )}
      {fx.data && fx.data.ok === false && <div className="fe-err">{fx.data.error}</div>}

      <section className="fe-cast" aria-label="Cast">
        <div className="fe-h">Starring <span>tap a face to recast</span></div>
        <div className="fe-castrow">
          {d.cast.map((p) => (
            <button type="button" key={p.name} className="fe-star" disabled={busy} onClick={() => open(p, null)}>
              <span className="fe-face big">{p.face ? <img src={p.face} alt="" /> : p.name[0]}<i className="fe-swapbadge" aria-hidden>⇄</i></span>
              <b>{p.name}</b>
              <small>{inScenes(p.name)} scene{inScenes(p.name) === 1 ? "" : "s"}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="fe-scenes" aria-label="Scenes">
        {d.scenes.map((s) => {
          const on = !!playing && playing.urls[0] === s.urls[0];
          const hit = swapping && (swapping.scene === null ? s.people.some((p) => p.name === swapping.name) : swapping.scene === s.scene);
          return (
            <article key={s.scene} className={`fe-card${on ? " on" : ""}${hit ? " hit" : ""}`}>
              <button type="button" className="fe-thumb" onClick={() => playScene(s)} aria-label={`Play scene ${s.scene + 1}`}>
                <video src={`${s.urls[0]}#t=0.5`} muted preload="metadata" playsInline />
                <span className="fe-play">▶</span>
                <span className="fe-len">{Math.round(s.seconds)}s</span>
              </button>
              <div className="fe-body">
                <div className="fe-kicker fe-kick-row"><span>Scene {s.scene + 1}{s.where ? <> · <span>{s.where}</span></> : null}</span>
                  <button type="button" className="fe-retake" disabled={busy} onClick={() => retake(s.scene)} title={`Film this scene again — same words, same people. ${takeTokens(d.takeRate, s.seconds)} tokens, given back if the take fails.`}>↻ New take · {takeTokens(d.takeRate, s.seconds)} tokens</button></div>
                <div className="fe-who">
                  {s.people.map((p) => (
                    <button type="button" key={p.name} className="fe-chip" disabled={busy} onClick={() => open(p, s.scene)} title={`Swap ${p.name} in this scene`}>
                      <span className="fe-face">{p.face ? <img src={p.face} alt="" /> : p.name[0]}</span>{p.name}<i aria-hidden>⇄</i>
                    </button>
                  ))}
                </div>
                {s.action && <p className="fe-action">{s.action}</p>}
                {s.lines.length > 0 && (
                  <ol className="fe-lines">
                    {s.lines.map((l, k) => <li key={k}>{l.who && <b>{l.who}</b>}<span>“{l.line}”</span></li>)}
                  </ol>
                )}
                {/* (a scene filmed in parts: redo only from where it went wrong — the parts before it are kept, and the new take
                    starts where they end) */}
                {s.parts.length > 1 && (
                  <div className="fe-from" role="group" aria-label={`Redo part of scene ${s.scene + 1}`}>
                    <span>Redo from</span>
                    {s.parts.slice(1).map((p) => (
                      <button type="button" key={p.call} className="fe-retake" disabled={busy} onClick={() => retake(s.scene, p.call)} title={`${takeTokens(d.takeRate, s.seconds - p.at)} tokens`}>↻ {Math.floor(p.at / 60)}:{String(Math.round(p.at % 60)).padStart(2, "0")} · {takeTokens(d.takeRate, s.seconds - p.at)}</button>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {pick && (
        <div className="fe-sheetwrap" onClick={() => setPick(null)}>
          <div className="fe-sheet" role="dialog" aria-label={`Recast ${pick.person.name}`} onClick={(e) => e.stopPropagation()}>
            <div className="fe-sheet-h">
              <span className="fe-face big">{pick.person.face ? <img src={pick.person.face} alt="" /> : pick.person.name[0]}</span>
              <div><div className="fe-kicker">Recast</div><b>{pick.person.name}</b>
                <small>{pick.scene === null ? (inScenes(pick.person.name) === 1 ? "in their one scene" : `in all ${inScenes(pick.person.name)} of their scenes`) : `in scene ${pick.scene + 1} only`}</small></div>
              <button type="button" className="fe-x" onClick={() => setPick(null)} aria-label="Close">✕</button>
            </div>
            <div className="fe-grid">
              {d.roster.filter((r) => r.id !== pick.person.id && !d.cast.some((c) => c.id === r.id) && !r.alike.some((c) => c !== pick.person.id)).map((r) => (
                <button type="button" key={r.id} className={`fe-actor${chosen === r.id ? " on" : ""}`} onClick={() => setChosen(r.id)}>
                  <span className="fe-face big"><img src={r.face} alt="" loading="lazy" /></span><b>{r.name}</b>
                </button>
              ))}
            </div>
            <div className="fe-sheet-f">
              {pick.scene !== null && inScenes(pick.person.name) > 1 && (
                <button type="button" className="fe-link" onClick={() => setPick({ ...pick, scene: null })}>Every scene instead</button>
              )}
              <button type="button" className="fe-go" disabled={!chosen} onClick={go}>
                {chosen ? `Re-film with ${d.roster.find((r) => r.id === chosen)?.name} · ${takeTokens(d.takeRate, d.scenes.filter((s) => (pick.scene === null || s.scene === pick.scene) && s.people.some((p) => p.name === pick.person.name)).reduce((n, s) => n + s.seconds, 0))} tokens` : "Pick who plays them"}
              </button>
            </div>
            <p className="fe-fine">Each scene they're in is filmed again with the new face — the same words and place, a fresh take. The old cut stays one tap away. You pay for the seconds filmed again; a take that fails is given back.</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- the shot editor (films made the older way) ---------------- */

function ShotEditor() {
  const d = useLoaderData<typeof loader>();
  // -1 = the full assembled film; 0..n-1 = a single shot.
  const [sel, setSel] = useState(-1);
  const src = sel >= 0 ? d.shots[sel]?.url : d.filmUrl;
  const wide = d.aspect === "16:9";
  const cur = sel >= 0 ? d.shots[sel] : null;
  const fx = useFetcher<{ ok?: boolean; error?: string }>();
  const rev = useRevalidator();
  const busy = fx.state !== "idle" || rev.state !== "idle";
  // A successful edit changed the asset — reload the loader so the preview + rail refresh.
  useEffect(() => { if (fx.state === "idle" && fx.data?.ok) rev.revalidate(); }, [fx.state, fx.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sel >= d.shots.length) setSel(-1); }, [d.shots.length, sel]);
  // A shot was deleted → nothing is selected. The selection is a position, and it used to stay put: the
  // same number was now the NEXT shot, with Delete live on it — one more tap cut a second shot out.
  const shotCount = useRef(d.shots.length);
  useEffect(() => { if (d.shots.length < shotCount.current) setSel(-1); shotCount.current = d.shots.length; }, [d.shots.length]);
  // DELETE IS TWO TAPS. One tap used to take the shot out and re-cut the film for good — nothing is kept
  // to put it back. It is now the app's arm-to-confirm (as in the Archive): the first tap arms the button
  // for THIS clip, a second within 4 s deletes. It disarms by itself after 4 s, when another shot is
  // picked, and when any other edit starts (submit and regen, below).
  const [armedDel, setArmedDel] = useState<string | null>(null);
  useEffect(() => {
    if (armedDel === null) return;
    const timer = setTimeout(() => setArmedDel(null), 4000);
    return () => clearTimeout(timer);
  }, [armedDel]);
  useEffect(() => { setArmedDel(null); }, [sel]);
  const delArmed = !!cur && armedDel === cur.url;
  const submit = (op: string, extra: Record<string, string> = {}) => { if (sel < 0) return; setArmedDel(null); fx.submit({ op, shotIndex: String(sel), ...extra }, { method: "post" }); };
  const askDelete = () => { if (!cur) return; if (armedDel !== cur.url) { setArmedDel(cur.url); return; } submit("delete"); };
  // Regenerate is a slow AI job — poll the loader until the film URL changes (the re-stitch
  // landed). regenBase holds the film URL at queue time; when it differs, the re-roll is done.
  const [regenBase, setRegenBase] = useState<string | null>(null);
  const regenPolls = useRef(0);
  // A re-roll that outlives the ~9 min of polling is usually just SLOW: the page says so, KEEPS regenBase (so the
  // job cannot be queued twice) and keeps looking, once a minute.
  const [regenSlow, setRegenSlow] = useState(false);
  useEffect(() => {
    if (!regenBase) return;
    if (d.filmUrl !== regenBase) { setRegenBase(null); setRegenSlow(false); regenPolls.current = 0; return; }
    const slow = regenPolls.current > 45; // ~9 min
    if (slow) setRegenSlow(true);
    const t = setTimeout(() => { regenPolls.current++; rev.revalidate(); }, slow ? 60000 : 12000);
    return () => clearTimeout(t);
  }, [regenBase, d.filmUrl, rev]);
  // (a re-roll the action refused — not enough tokens — is not being made: the wait ends)
  useEffect(() => { if (fx.state === "idle" && fx.data && fx.data.ok === false) { setRegenBase(null); setRegenSlow(false); regenPolls.current = 0; } }, [fx.state, fx.data]);
  const regenBusy = !!regenBase;
  // (a new re-roll starts its own count — and takes Delete's arming off, like any other edit)
  const regen = () => { if (sel < 0) return; setArmedDel(null); regenPolls.current = 0; setRegenSlow(false); setRegenBase(d.filmUrl); fx.submit({ op: "regen", shotIndex: String(sel) }, { method: "post" }); };

  return (
    <div className="se-wrap">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="se-top">
        <Link to="/web/archive" className="se-back">← {`Archive`}</Link>
        <div className="se-ttl">{d.title}</div>
        <div className="se-badges">
          <span className="se-badge">{d.engine}</span>
          <span className="se-badge">{d.aspect}</span>
          <span className="se-badge se-badge-soft">{d.shots.length || "?"} shots</span>
        </div>
      </div>

      <div className={`se-stage${wide ? " wide" : ""}`}>
        {src
          ? <video key={src} className="se-video" src={src} controls autoPlay playsInline />
          : <div className="se-empty">This film’s media has expired.</div>}
      </div>

      <div className="se-shotpanel">
        {cur
          ? <>
              <div className="se-shot-h"><span className="se-shot-n">Shot {cur.n}</span>{cur.speaker && <span className="se-shot-spk">{cur.speaker}</span>}</div>
              <p className="se-shot-line">{cur.line || <em>no line</em>}</p>
              <div className="se-ops">
                {cur.hasSeed && <button type="button" className="se-op se-op-regen" disabled={busy || regenBusy || !cur.hasSeed} title="Re-roll a fresh AI take of this shot" onClick={regen}>✨ Regenerate shot · {d.regenTokens} tokens</button>}
                <button type="button" className="se-op" disabled={busy || regenBusy} onClick={() => submit("speed", { factor: "0.9" })}>🐢 Slower</button>
                <button type="button" className="se-op" disabled={busy || regenBusy} onClick={() => submit("speed", { factor: "1.1" })}>🐇 Faster</button>
                <button type="button" className="se-op" disabled={busy || regenBusy} onClick={() => submit("volume", { deltaDb: "3" })}>🔊 Louder</button>
                <button type="button" className="se-op" disabled={busy || regenBusy} onClick={() => submit("volume", { deltaDb: "-3" })}>🔉 Quieter</button>
                {/* armed = filled red, and it says so (first tap arms, second deletes — askDelete) */}
                <button type="button" className="se-op se-op-del" style={delArmed ? { background: "#8C2E1B", borderColor: "#8C2E1B", color: "#fff" } : undefined} title={delArmed ? "Tap again to delete — can't be undone" : undefined} disabled={busy || regenBusy || d.shots.length <= 1} onClick={askDelete}>{delArmed ? "Tap again to delete" : "🗑 Delete shot"}</button>
              </div>
              {regenBusy && !regenSlow && <div className="se-busy">Re-rendering this shot with AI (~2–4 min) — the film refreshes when it's done. You can keep this open.</div>}
              {regenBusy && regenSlow && <div className="se-busy">Still working — this one is taking longer than usual. It will appear here when it is done; you can leave this page.</div>}
              {busy && !regenBusy && <div className="se-busy">Applying edit + re-stitching the film…</div>}
              {fx.data && fx.data.ok === false && <div className="se-err">{fx.data.error}</div>}
            </>
          : <div className="se-shot-hint">Playing the full film. Tap a shot below to preview just that one.</div>}
      </div>

      <div className="se-railwrap">
        <div className="se-rail">
          <button type="button" className={`se-shot${sel < 0 ? " on" : ""}`} onClick={() => setSel(-1)}>
            <span className="se-shot-thumb se-shot-full">▶</span>
            <span className="se-shot-cap">Full film</span>
          </button>
          {d.shots.map((s, i) => (
            <button type="button" key={s.n} className={`se-shot${sel === i ? " on" : ""}`} onClick={() => setSel(i)}>
              <span className="se-shot-thumb"><video src={`${s.url}#t=0.4`} muted preload="metadata" playsInline /><span className="se-shot-idx">{s.n}</span></span>
              <span className="se-shot-cap">{s.speaker ? `${s.speaker}: ` : ""}{s.line || "—"}</span>
            </button>
          ))}
        </div>
        {d.shots.length === 0 && (
          <p className="se-norail">No per-shot data on this film yet — it was made before the shot editor. Re-render it to unlock per-shot editing.</p>
        )}
      </div>
    </div>
  );
}

const CSS = `
.fe{--fe-ink:var(--ink,#14201A);--fe-green:var(--green,#0C7A46);--fe-card:var(--card,#FDFCF7);--fe-line:var(--line,#E4DFCF);--fe-mint:var(--mint,#EAF6EF);--fe-soft:#5E7A6D;
  max-width:760px;margin:0 auto;padding:14px max(16px,env(safe-area-inset-right,0px)) 60px max(16px,env(safe-area-inset-left,0px));font-family:Poppins,system-ui,sans-serif;color:var(--fe-ink);}
.fe-top{display:flex;align-items:baseline;gap:12px;margin-bottom:12px;flex-wrap:wrap;}
.fe-back{color:var(--fe-green);font-weight:700;text-decoration:none;font-size:14px;}
.fe-ttl{font-size:22px;font-weight:800;margin:0;flex:1;min-width:160px;text-wrap:balance;letter-spacing:-.01em;}
.fe-stage{position:relative;background:#070a08;border-radius:20px;overflow:hidden;display:grid;place-items:center;box-shadow:0 18px 40px -18px rgba(12,40,26,.55);scroll-margin-top:12px;}
.fe-video{display:block;max-width:100%;max-height:62vh;width:auto;}
.fe-stage.wide .fe-video{width:100%;}
.fe-empty{color:#cdd6d0;padding:60px;font-size:14px;}
.fe-whole{position:absolute;top:10px;right:10px;border:0;border-radius:999px;background:rgba(255,255,255,.92);color:#0b1a12;font:800 12px Poppins,sans-serif;padding:6px 12px;cursor:pointer;}
.fe-working{display:flex;gap:12px;align-items:center;margin-top:12px;padding:12px 14px;border-radius:14px;background:linear-gradient(110deg,#0C7A46,#16985A 60%,#0C7A46);background-size:200% 100%;animation:fe-sheen 2.4s linear infinite;color:#fff;font-size:14px;line-height:1.35;}
.fe-working .fe-sub{display:block;font-size:12px;opacity:.85;margin-top:2px;}
.fe-spark{flex:0 0 auto;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 0 0 rgba(255,255,255,.7);animation:fe-pulse 1.4s ease-out infinite;}
@keyframes fe-sheen{to{background-position:-200% 0}}
@keyframes fe-pulse{to{box-shadow:0 0 0 12px rgba(255,255,255,0)}}
.fe-undo{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding:9px 12px;border-radius:12px;background:var(--fe-mint);font-size:13px;font-weight:600;}
.fe-undo button{border:1.5px solid var(--fe-green);background:transparent;color:var(--fe-green);border-radius:999px;padding:5px 12px;font:800 12px Poppins,sans-serif;cursor:pointer;}
.fe-err{margin-top:10px;font-size:13px;font-weight:700;color:#C0392B;}
.fe-h{font-weight:800;font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:22px 0 10px;display:flex;align-items:baseline;gap:10px;}
.fe-h span{font-weight:600;text-transform:none;letter-spacing:0;color:var(--fe-soft);font-size:12px;}
.fe-castrow{display:flex;gap:14px;overflow-x:auto;padding:4px 2px 8px;}
.fe-star{flex:0 0 auto;width:84px;display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;padding:0;cursor:pointer;color:inherit;font-family:inherit;}
.fe-star b{font-size:13px;}
.fe-star small{font-size:11px;color:var(--fe-soft);}
.fe-face{position:relative;display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;overflow:hidden;background:#d9e6de;font-weight:800;color:#0C7A46;flex:0 0 auto;}
.fe-face img{width:100%;height:100%;object-fit:cover;}
.fe-face.big{width:68px;height:68px;font-size:22px;box-shadow:0 0 0 3px var(--fe-card),0 0 0 5px var(--fe-green);overflow:visible;}
.fe-face.big img{border-radius:50%;}
.fe-swapbadge{position:absolute;right:-4px;bottom:-4px;width:24px;height:24px;border-radius:50%;background:var(--fe-green);color:#fff;font-style:normal;font-size:13px;display:grid;place-items:center;box-shadow:0 0 0 2px var(--fe-card);transition:transform .15s;}
.fe-star:hover .fe-swapbadge,.fe-star:focus-visible .fe-swapbadge{transform:rotate(180deg) scale(1.1);}
.fe-scenes{display:flex;flex-direction:column;gap:14px;margin-top:8px;}
.fe-card{display:grid;grid-template-columns:132px 1fr;gap:14px;background:var(--fe-card);border:1.5px solid var(--fe-line);border-radius:18px;padding:12px;transition:border-color .15s,box-shadow .15s;}
.fe-card.on{border-color:var(--fe-green);box-shadow:0 8px 24px -14px rgba(12,122,70,.6);}
.fe-card.hit{border-color:var(--fe-green);background:linear-gradient(var(--fe-card),var(--fe-card)) padding-box,linear-gradient(110deg,#0C7A46,#7fd6a6,#0C7A46) border-box;border-color:transparent;}
.fe-thumb{position:relative;width:132px;aspect-ratio:9/14;border-radius:12px;overflow:hidden;background:#0b120e;border:0;padding:0;cursor:pointer;align-self:start;}
.fe-thumb video{width:100%;height:100%;object-fit:cover;display:block;}
.fe-play{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:26px;background:linear-gradient(180deg,transparent 50%,rgba(0,0,0,.45));opacity:.9;transition:opacity .15s;}
.fe-thumb:hover .fe-play{opacity:1;}
.fe-len{position:absolute;left:7px;bottom:7px;color:#fff;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;}
.fe-body{min-width:0;display:flex;flex-direction:column;gap:8px;}
.fe-kicker{font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--fe-green);}
.fe-kicker span{color:var(--fe-soft);text-transform:none;letter-spacing:0;font-weight:600;}
.fe-who{display:flex;flex-wrap:wrap;gap:6px;}
.fe-chip{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--fe-line);background:#fff;border-radius:999px;padding:3px 10px 3px 3px;font:700 12.5px Poppins,sans-serif;color:var(--fe-ink);cursor:pointer;min-height:36px;}
.fe-chip i{font-style:normal;color:var(--fe-green);opacity:0;transition:opacity .15s;}
.fe-chip:hover:not(:disabled),.fe-chip:focus-visible{border-color:var(--fe-green);}
.fe-chip:hover i,.fe-chip:focus-visible i{opacity:1;}
.fe-chip:disabled,.fe-star:disabled{opacity:.55;cursor:default;}
.fe-kick-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}
.fe-retake{border:1.5px solid var(--fe-line);background:transparent;color:var(--fe-green);border-radius:999px;padding:4px 10px;font:800 11px Poppins,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;min-height:32px;}
.fe-retake:hover:not(:disabled){border-color:var(--fe-green);}
.fe-retake:disabled{opacity:.5;cursor:default;}
.fe-from{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:11.5px;font-weight:700;color:var(--fe-soft);}
.fe-action{margin:0;font-size:13px;line-height:1.45;color:var(--fe-soft);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
.fe-lines{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;}
.fe-lines li{font-size:13.5px;line-height:1.4;}
.fe-lines b{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--fe-green);margin-right:7px;}
.fe-sheetwrap{position:fixed;inset:0;background:rgba(8,16,12,.55);backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;z-index:2000;animation:fe-fade .15s ease-out;}
.fe-sheet{width:100%;max-width:560px;max-height:86vh;overflow:auto;background:var(--fe-card);border-radius:22px 22px 0 0;padding:18px max(16px,env(safe-area-inset-right,0px)) calc(18px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px));animation:fe-up .22s cubic-bezier(.2,.9,.3,1.1);}
@keyframes fe-fade{from{opacity:0}}
@keyframes fe-up{from{transform:translateY(40px);opacity:.4}}
.fe-sheet-h{display:flex;align-items:center;gap:14px;margin-bottom:14px;}
.fe-sheet-h b{display:block;font-size:20px;}
.fe-sheet-h small{color:var(--fe-soft);font-size:12.5px;}
.fe-sheet-h>div{flex:1;}
.fe-x{border:0;background:var(--fe-mint);width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:14px;color:var(--fe-ink);}
.fe-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:12px 8px;}
.fe-actor{display:flex;flex-direction:column;align-items:center;gap:5px;background:none;border:0;padding:6px 0;cursor:pointer;color:inherit;font-family:inherit;border-radius:14px;}
.fe-actor .fe-face.big{width:62px;height:62px;box-shadow:0 0 0 3px var(--fe-card),0 0 0 4px var(--fe-line);transition:box-shadow .15s,transform .15s;}
.fe-actor b{font-size:12.5px;}
.fe-actor.on .fe-face.big{box-shadow:0 0 0 3px var(--fe-card),0 0 0 6px var(--fe-green);transform:scale(1.06);}
.fe-actor.on b{color:var(--fe-green);}
.fe-sheet-f{display:flex;align-items:center;justify-content:flex-end;gap:12px;margin-top:16px;flex-wrap:wrap;}
.fe-link{border:0;background:none;color:var(--fe-green);font:700 13px Poppins,sans-serif;cursor:pointer;text-decoration:underline;}
.fe-go{flex:1;min-width:200px;border:0;border-radius:14px;background:var(--fe-green);color:#fff;font:800 15px Poppins,sans-serif;padding:14px 18px;cursor:pointer;box-shadow:0 10px 22px -12px rgba(12,122,70,.8);}
.fe-go:disabled{background:#b9c9bf;box-shadow:none;cursor:default;}
.fe-fine{margin:10px 0 0;font-size:12px;color:var(--fe-soft);text-align:center;}
.fe button:focus-visible{outline:2.5px solid var(--fe-green);outline-offset:2px;}
@media (max-width:480px){.fe-card{grid-template-columns:96px 1fr;gap:11px;padding:10px;}.fe-thumb{width:96px;}.fe-ttl{font-size:19px;}}
@media (prefers-reduced-motion:reduce){.fe-working,.fe-spark,.fe-sheet,.fe-sheetwrap{animation:none;}}
.se-wrap{max-width:none;margin:0 auto;padding:16px max(16px,env(safe-area-inset-left,0px)) 40px;font-family:Poppins,system-ui,sans-serif;color:var(--ink,#14201A);}
.se-top{display:flex;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap;}
.se-back{color:var(--green,#0C7A46);font-weight:700;text-decoration:none;font-size:14px;}
.se-ttl{font-weight:800;font-size:18px;flex:1;min-width:140px;}
.se-badges{display:flex;gap:6px;}
.se-badge{font-size:11px;font-weight:800;color:#fff;background:var(--green,#0C7A46);border-radius:999px;padding:2px 10px;}
.se-badge-soft{color:var(--green,#0C7A46);background:var(--mint,#EAF6EF);}
.se-stage{background:#0b0f0d;border-radius:16px;overflow:hidden;display:grid;place-items:center;margin-bottom:12px;max-height:60vh;}
.se-stage .se-video{width:auto;max-width:100%;max-height:60vh;display:block;}
.se-stage:not(.wide) .se-video{max-height:66vh;}
.se-empty{color:#cdd6d0;padding:60px;font-size:14px;}
.se-shotpanel{background:var(--card,#FDFCF7);border:1.5px solid var(--line,#E4DFCF);border-radius:14px;padding:12px 15px;margin-bottom:14px;min-height:62px;}
.se-shot-h{display:flex;align-items:center;gap:10px;margin-bottom:4px;}
.se-shot-n{font-weight:800;color:var(--green,#0C7A46);font-size:13px;}
.se-shot-spk{font-weight:700;font-size:12px;color:#5E7A6D;background:var(--mint,#EAF6EF);border-radius:999px;padding:1px 9px;}
.se-shot-line{margin:0;font-size:14px;line-height:1.45;}
.se-shot-hint,.se-norail{color:#6A8577;font-size:13px;margin:0;}
.se-railwrap{margin-top:4px;}
.se-rail{display:flex;gap:10px;overflow-x:auto;padding:6px 2px 10px;scroll-snap-type:x proximity;}
.se-shot{flex:0 0 auto;width:132px;scroll-snap-align:start;background:transparent;border:0;padding:0;cursor:pointer;text-align:left;display:flex;flex-direction:column;gap:5px;}
.se-shot-thumb{position:relative;display:block;width:132px;height:80px;border-radius:10px;overflow:hidden;background:#11201a;box-shadow:0 0 0 2px transparent;transition:box-shadow .12s;display:grid;place-items:center;}
.se-shot.on .se-shot-thumb{box-shadow:0 0 0 2.5px var(--green,#0C7A46);}
.se-shot-thumb video{width:100%;height:100%;object-fit:cover;}
.se-shot-full{color:#9CCBB1;font-size:22px;background:#13251d;}
.se-shot-idx{position:absolute;left:5px;top:5px;background:rgba(0,0,0,.6);color:#fff;font-size:10px;font-weight:800;border-radius:6px;padding:0 5px;}
.se-shot-cap{font-size:11px;line-height:1.3;color:#3A4A41;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.se-shot.on .se-shot-cap{color:var(--ink,#14201A);font-weight:600;}
.se-ops{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px;}
.se-op{border:1.5px solid var(--line,#E4DFCF);background:#fff;border-radius:9px;padding:6px 11px;font-family:Poppins,sans-serif;font-size:12.5px;font-weight:700;color:var(--ink,#14201A);cursor:pointer;transition:border-color .12s,background .12s;}
.se-op:hover:not(:disabled){border-color:var(--green,#0C7A46);background:var(--mint,#EAF6EF);}
.se-op:disabled{opacity:.5;cursor:default;}
.se-op-del{color:#C0392B;border-color:#E6C6C0;}
.se-op-del:hover:not(:disabled){background:#FBEAE8;border-color:#C0392B;}
.se-op-regen{color:#fff;background:var(--green,#0C7A46);border-color:var(--green,#0C7A46);}
.se-op-regen:hover:not(:disabled){background:var(--green2,#1FA463);border-color:var(--green2,#1FA463);}
.se-busy{margin-top:9px;font-size:12.5px;font-weight:700;color:var(--green,#0C7A46);}
.se-err{margin-top:9px;font-size:12.5px;font-weight:700;color:#C0392B;}
`;
