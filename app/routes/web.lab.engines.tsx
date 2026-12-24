/* THE ENGINE BENCH — admin only (2026-12-14). ONE reference-to-video take, by hand, on any engine of the registry
 * (film-engine-costs.ts → REF_ENGINES), on the live server — the fal key lives only there. The owner: "we need the main
 * 3-4 ai providers that can do things like this applicable to all systems also". It is how one shot is compared across
 * engines, and how a question a page cannot answer is settled (does an engine take a reference picture of a real person —
 * the owner's own avatar?).
 *
 * Pick an engine, the cast (our roster's pictures, or one of this shop's own avatars), an optional start still, the words,
 * the seconds and the shape. The page shows what is sent, what the table says it costs, the clip — or, when the provider
 * refuses, ITS OWN ANSWER, word for word. A refusal is never reworded, never asked again another way (the owner's rule: a
 * safety refusal is never worked around): the same take is only ever sent again by a person pressing Run again.
 *
 * Every picture a take names must be OUR file (kling-bench.ts → benchBody: /renders, /kits, /avatars, /cast-elements, or
 * fal's own file store). Nothing is saved, nothing is charged to a wallet, every other account gets a 404, and a
 * process-wide cap stops a runaway loop from spending. */
import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { db } from "../db.server";
import { isAdminEmail } from "../lib/admin.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { benchBody, BENCH_MAX_SUBMITS } from "../lib/kling-bench";
import { REF_ENGINES, REF_READ, refEngineRate, type RefEngineKey } from "../lib/film-engine-costs";
import { REF_BODY_KNOWN, falQueueUrl, refQueueUrls, refTake, refTakeTokens, refVideoUrl, refVoiceWay, refVoiceWord, refWord, type RefVoice } from "../lib/ref-engines";
import { TOLD_CANDIDATES, TOLD_CANDIDATES_READ, toldCandidateCost, toldCandidateOf, toldCandidateRate, toldCandidateStory, toldCandidateTake, toldCandidateTokens } from "../lib/told-candidates";
import { ELEMENT_CAST_IDS, ELEMENT_PICTURES, ELEMENT_VOICE_FILE, KNOWN_KLING_VOICES, VOICE_SAMPLE_V } from "../lib/take-elements";

let submits = 0;
/** where fal said each request's status and answer are (kept for this process; after a restart the usual address is used) */
const asked = new Map<string, { status: string; response: string; endpoint: string }>();

/** A cast member's voice AS IT ALREADY EXISTS — nothing here makes one (the owner's rule: no voice is ever created for him,
 *  or for anyone, on this bench): `sample` = a recording of ours (a stock actor's voice.mp3; the preview line of a voice
 *  the shop already has; a stock voice's own sample), `klingVoiceId` = a Kling voice already made for a stock actor by a
 *  film (kept in Setting) or on the first bench. Either may be empty: then nothing is sent, and the page says so. */
type PersonVoice = { sample: string; klingVoiceId: string; from: string };
type Person = { id: string; name: string; kind: string; pictures: string[]; voice: PersonVoice };

const keptKlingId = (value: string | null | undefined): string => {
  const v = String(value || "").trim();
  if (!v) return "";
  try { const j = JSON.parse(v) as { voiceId?: unknown }; if (j && typeof j === "object" && typeof j.voiceId === "string") return /^\d{6,30}$/.test(j.voiceId) ? j.voiceId : ""; } catch { /* a bare id */ }
  return /^\d{6,30}$/.test(v) ? v : "";
};

/** Everybody the bench can cast, each with the pictures and the voice they already have. */
async function benchPeople(shopId: string): Promise<{ roster: Person[]; own: Person[] }> {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const kept = new Map((await db.setting.findMany({ where: { key: { in: ELEMENT_CAST_IDS.map((id) => `kling-voice:${id}`) } } })).map((r) => [r.key.slice("kling-voice:".length), keptKlingId(r.value)]));
  const roster: Person[] = ELEMENT_CAST_IDS.map((id) => ({
    id: `stock:${id}`, name: id.toUpperCase(), kind: "roster", pictures: [ELEMENT_PICTURES.front, ...ELEMENT_PICTURES.refs].map((f) => `/cast-elements/${id}/${f}`),
    // (a Kling voice made on the first bench stands only while the actor's sample is the one it was made from)
    voice: { sample: `/cast-elements/${id}/${ELEMENT_VOICE_FILE}`, klingVoiceId: kept.get(id) || (VOICE_SAMPLE_V[id] ? "" : KNOWN_KLING_VOICES[id] || ""), from: "their stock voice sample" },
  }));
  const rows = await db.customAvatar.findMany({ where: { shopId, status: "ready" }, orderBy: { createdAt: "desc" }, take: 60 });
  const clones = await db.voiceClone.findMany({ where: { shopId, status: "ready" }, select: { voiceId: true, previewFile: true } });
  const own: Person[] = rows.map((r) => {
    let files: string[] = [];
    try { const a = JSON.parse(r.files); if (Array.isArray(a)) files = a.filter((x): x is string => typeof x === "string" && /^[\w.~-]+$/.test(x)); } catch { /* no pictures */ }
    // THE VOICE ALREADY ON THE AVATAR, and only that: the preview line of the shop's own voice it was given, or the stock
    // voice's own sample. An avatar with no voice, or one with no recording on file: nothing — and nothing is made.
    const vid = String(r.voiceId || "");
    const clone = vid ? clones.find((c) => c.voiceId === vid) : undefined;
    let voice: PersonVoice = { sample: "", klingVoiceId: "", from: "" };
    if (clone?.previewFile && /^[\w.~-]+\.mp3$/.test(clone.previewFile)) voice = { sample: `/renders/${clone.previewFile}`, klingVoiceId: "", from: "the preview line of the voice already on this avatar" };
    else if (/^[\w-]{1,80}$/.test(vid) && fs.existsSync(path.join(process.cwd(), "public", "voice-samples", `${vid}.mp3`))) voice = { sample: `/voice-samples/${vid}.mp3`, klingVoiceId: "", from: "the stock voice already on this avatar" };
    return { id: `own:${r.id}`, name: r.name, kind: r.kind, pictures: files.map((f) => `/renders/${f}`), voice };
  }).filter((p) => p.pictures.length > 0);
  return { roster, own };
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { account, shop } = await requireWebIdentity(request);
  if (!isAdminEmail(account.email)) throw json({ error: "Not found" }, { status: 404 });
  const { roster, own } = await benchPeople(shop.id);
  // (the offered engines first; the recorded ones after them, for comparison)
  const engines = [...REF_BODY_KNOWN].sort((a, b) => Number(REF_ENGINES[b].offered) - Number(REF_ENGINES[a].offered)).map((k) => {
    const e = REF_ENGINES[k];
    return { key: k, name: e.name, endpoint: e.endpoint, offered: e.offered, verified: e.verified, prices: e.prices, resolution: e.resolution, caps: e.caps, note: e.note || "", source: e.source, acted: refEngineRate(k, "acted"), narrated: refEngineRate(k, "narrated"), word: refWord(k, 1), voiceWay: refVoiceWay(k), voiceWord: refVoiceWord(k) };
  });
  // (…and the told-video CANDIDATES — told-candidates.ts: today's engine as the baseline, then what could stand in for it)
  const candidates = TOLD_CANDIDATES.map((c) => ({ ...c, cost: toldCandidateCost(c.key), rate: toldCandidateRate(c.key), s29: toldCandidateStory(c.key, 29), s57: toldCandidateStory(c.key, 57) }));
  return json({ engines, candidates, candidatesRead: TOLD_CANDIDATES_READ, roster, own, read: REF_READ, cap: BENCH_MAX_SUBMITS, hasKey: !!process.env.FAL_KEY });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { account, shop } = await requireWebIdentity(request);
  if (!isAdminEmail(account.email)) return json({ error: "Not found" }, { status: 404 });
  const key = process.env.FAL_KEY;
  if (!key) return json({ error: "no fal key on this server" }, { status: 503 });
  const form = await request.formData();
  const intent = String(form.get("intent") || "").trim();
  const auth = { Authorization: `Key ${key}` };

  if (intent === "submit") {
    if (submits >= BENCH_MAX_SUBMITS) return json({ error: `the bench has made ${submits} requests since the server started — the cap` }, { status: 429 });
    let refs: string[] = [];
    try { const a = JSON.parse(String(form.get("refs") || "[]")); if (Array.isArray(a)) refs = a.filter((x): x is string => typeof x === "string"); } catch { return json({ error: "refs must be a JSON list" }, { status: 400 }); }
    // A VOICE (optional): whose — looked up HERE, from what that cast member already has; the page sends only who
    let voice: RefVoice | undefined;
    const voiceOf = String(form.get("voiceOf") || "").trim();
    if (voiceOf) {
      const people = await benchPeople(shop.id);
      const who = [...people.own, ...people.roster].find((p) => p.id === voiceOf);
      const engineKey = REF_BODY_KNOWN.find((k) => k === String(form.get("engine") || ""));
      const way = engineKey ? refVoiceWay(engineKey) : "";
      if (!who || !way) return json({ error: !who ? "that cast member is not on the bench" : "this engine takes no voice — nothing was sent" }, { status: 400 });
      if (way === "sample" && who.voice.sample) voice = { sample: who.voice.sample };
      else if (way === "klingVoice" && who.voice.klingVoiceId) voice = { klingVoiceId: who.voice.klingVoiceId };
      // (no voice on file for this engine: nothing is made for them here — the take is not sent, and the page says why)
      else return json({ error: `${who.name} has no ${way === "sample" ? "voice sample" : "Kling voice"} on file — none is made here, and nothing was sent` }, { status: 400 });
    }
    // (a told-video CANDIDATE — told-candidates.ts: one start still and the words, as its own endpoint takes them; no cast, no voice)
    const cand = toldCandidateOf(form.get("engine"));
    const refMade = cand ? null : refTake({
      engine: String(form.get("engine") || ""), prompt: String(form.get("prompt") || ""), refs, start: String(form.get("start") || ""),
      seconds: Number(form.get("seconds")), aspect: String(form.get("aspect") || ""), resolution: String(form.get("resolution") || "") || undefined,
      audio: String(form.get("audio") || "1") !== "0", ...(voice ? { voice } : {}),
    });
    const made = cand ? toldCandidateTake({ engine: cand.key, prompt: form.get("prompt"), start: form.get("start"), seconds: Number(form.get("seconds")) }) : refMade;
    if (!made) return json({ error: "engine?" }, { status: 400 });
    if (!made.ok) return json({ error: made.error }, { status: 400 });
    const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
    const body = benchBody(made.take.input, base);
    if (!body.ok) return json({ error: body.error }, { status: 400 });
    // (WAN REWRITES A PROMPT BEFORE IT FILMS IT, unless told not to — fal's enable_prompt_expansion, true by default; the bench can ask both ways, from one seed)
    if (made.take.engine === "wan30") { if (form.get("expand") === "0") (body.input as Record<string, unknown>).enable_prompt_expansion = false; const seed = Number(form.get("seed")); if (Number.isInteger(seed) && seed > 0) (body.input as Record<string, unknown>).seed = seed; }
    submits++;
    const res = await fetch(`https://queue.fal.run/${made.take.endpoint}`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify(body.input) });
    const text = await res.text();
    console.log(`[engine-bench] ${made.take.endpoint} submit ${res.status} (${submits}/${BENCH_MAX_SUBMITS})`);
    // (refused at the door: the provider's own words, as they came)
    if (!res.ok) return json({ refused: true, http: res.status, raw: text.slice(0, 8000), engine: made.take.engine, sent: body.input, cost: made.take.cost });
    let got: { request_id?: string; status_url?: string; response_url?: string } = {};
    try { got = JSON.parse(text) as typeof got; } catch { /* below */ }
    const id = String(got.request_id || "");
    if (!id) return json({ refused: true, http: res.status, raw: text.slice(0, 8000), engine: made.take.engine, sent: body.input, cost: made.take.cost });
    const usual = refQueueUrls(made.take.endpoint, id);
    asked.set(id, { status: falQueueUrl(got.status_url) || usual.status, response: falQueueUrl(got.response_url) || usual.response, endpoint: made.take.endpoint });
    return json({
      ok: true, id, engine: made.take.engine, sent: body.input, seconds: made.take.seconds, resolution: made.take.resolution, cost: made.take.cost,
      ...(refMade?.ok ? { acted: refTakeTokens(refMade.take, "acted"), narrated: refTakeTokens(refMade.take, "narrated") } : cand ? { narrated: toldCandidateTokens(cand.key, made.take.seconds) } : {}),
    });
  }

  if (intent === "result") {
    const id = String(form.get("id") || "").trim();
    if (!/^[\w-]{8,80}$/.test(id)) return json({ error: "id?" }, { status: 400 });
    const engine = REF_BODY_KNOWN.find((k) => k === String(form.get("engine") || ""));
    const endpoint = engine ? REF_ENGINES[engine].endpoint : toldCandidateOf(form.get("engine"))?.endpoint || "";
    if (!endpoint) return json({ error: "engine?" }, { status: 400 });
    const at = asked.get(id) || { ...refQueueUrls(endpoint, id), endpoint };
    const s = await fetch(at.status, { headers: auth });
    const stText = await s.text();
    let st: { status?: string } = {};
    try { st = JSON.parse(stText) as typeof st; } catch { /* below */ }
    if (!s.ok || !st.status) return json({ id, done: true, refused: true, http: s.status, raw: stText.slice(0, 8000) });
    if (st.status !== "COMPLETED") return json({ id, done: false, status: st.status });
    const r = await fetch(at.response, { headers: auth });
    const text = await r.text();
    let result: unknown = null;
    try { result = JSON.parse(text); } catch { /* kept as text */ }
    const video = r.ok ? refVideoUrl(result) : "";
    // (no clip: whatever the provider said, word for word — never reworded, never asked again here)
    return json({ id, done: true, refused: !video, http: r.status, raw: text.slice(0, 8000), video });
  }

  return json({ error: "intent must be submit or result" }, { status: 400 });
};

type Run = {
  n: number; engine: string; name: string; id?: string; state: "sending" | "waiting" | "done" | "refused" | "error";
  status?: string; sent?: unknown; cost?: number; acted?: { rate: number; tokens: number }; narrated?: { rate: number; tokens: number };
  video?: string; raw?: string; http?: number; error?: string; began: number;
};
type Answer = Partial<Run> & { ok?: boolean; refused?: boolean; done?: boolean; error?: string };

const box: React.CSSProperties = { border: "1px solid #d8d2c2", borderRadius: 12, padding: 12, background: "#fff", marginBottom: 12 };
const lab: React.CSSProperties = { display: "block", fontSize: 12, fontWeight: 700, margin: "10px 0 4px", color: "#14201A" };
const field: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "8px 10px", border: "1px solid #cfc8b6", borderRadius: 8, font: "inherit", fontSize: 14 };

export default function EngineBench() {
  const d = useLoaderData<typeof loader>();
  const send = useFetcher<Answer>();
  const poll = useFetcher<Answer>();
  const [engine, setEngine] = useState<string>(d.engines[0]?.key || "");
  const [resolution, setResolution] = useState("");
  const [seconds, setSeconds] = useState(8);
  const [aspect, setAspect] = useState("9:16");
  const [audio, setAudio] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const [start, setStart] = useState("");
  const [voiceOf, setVoiceOf] = useState("");
  const [prompt, setPrompt] = useState("");
  const [runs, setRuns] = useState<Run[]>([]);
  const [pending, setPending] = useState<number | null>(null);
  const e = d.engines.find((x) => x.key === engine);
  // the told-video candidates: their own engine, still, seconds and words — the same Run list
  const [cKey, setCKey] = useState<string>(d.candidates[0]?.key || "");
  const [cStart, setCStart] = useState("");
  const [cSeconds, setCSeconds] = useState(8);
  const [cPrompt, setCPrompt] = useState("");
  const c = d.candidates.find((x) => x.key === cKey);
  const today = d.candidates.find((x) => x.baseline);
  const cEstimate = c ? Math.round(c.perSecond * cSeconds * 100) / 100 : 0;
  const people = [...d.own, ...d.roster];
  const toggle = (u: string) => setPicked((p) => (p.includes(u) ? p.filter((x) => x !== u) : [...p, u]));
  const patch = (n: number, w: Partial<Run>) => setRuns((rs) => rs.map((r) => (r.n === n ? { ...r, ...w } : r)));

  const run = () => {
    if (!e || send.state !== "idle") return;
    const n = runs.length + 1;
    setRuns((rs) => [{ n, engine: e.key, name: e.name, state: "sending", began: Date.now() }, ...rs]);
    setPending(n);
    send.submit({ intent: "submit", engine: e.key, prompt, refs: JSON.stringify(picked), start, voiceOf: e.voiceWay ? voiceOf : "", seconds: String(seconds), aspect, resolution, audio: audio ? "1" : "0" }, { method: "post" });
  };
  const runCandidate = () => {
    if (!c || send.state !== "idle") return;
    const n = runs.length + 1;
    setRuns((rs) => [{ n, engine: c.key, name: `${c.baseline ? "BASELINE" : "CANDIDATE"} · ${c.name} · ${c.resolution}`, state: "sending", began: Date.now() }, ...rs]);
    setPending(n);
    send.submit({ intent: "submit", engine: c.key, prompt: cPrompt, start: cStart, seconds: String(cSeconds) }, { method: "post" });
  };
  // the submit's answer: an id to wait on, the provider's refusal at the door, or our own reason for not sending
  useEffect(() => {
    const a = send.data;
    if (send.state !== "idle" || !a || pending === null) return;
    if (a.ok && a.id) patch(pending, { id: a.id, state: "waiting", sent: a.sent, cost: a.cost, acted: a.acted, narrated: a.narrated });
    else if (a.refused) patch(pending, { state: "refused", raw: a.raw, http: a.http, sent: a.sent, cost: a.cost });
    else patch(pending, { state: "error", error: a.error || "no answer" });
    setPending(null);
  }, [send.state, send.data]);
  // every five seconds, one waiting take is asked after
  useEffect(() => {
    const t = window.setInterval(() => {
      if (poll.state !== "idle") return;
      const w = runs.filter((r) => r.state === "waiting" && r.id);
      if (!w.length) return;
      const next = w[Math.floor(Date.now() / 5000) % w.length];
      poll.submit({ intent: "result", id: next.id as string, engine: next.engine }, { method: "post" });
    }, 5000);
    return () => window.clearInterval(t);
  }, [runs, poll.state]);
  useEffect(() => {
    const a = poll.data;
    if (poll.state !== "idle" || !a || !a.id) return;
    setRuns((rs) => rs.map((r) => (r.id !== a.id || r.state !== "waiting" ? r : !a.done ? { ...r, status: a.status } : a.video ? { ...r, state: "done", video: a.video, raw: a.raw } : { ...r, state: "refused", raw: a.raw, http: a.http })));
  }, [poll.state, poll.data]);

  const list = (e ? e.prices : {}) as Record<string, number>;
  const res = resolution && list[resolution] ? resolution : e?.resolution || "";
  const estimate = e ? Math.round((list[res] || 0) * seconds * 100) / 100 : 0;
  const count = picked.length + (start.trim() ? 1 : 0);
  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "14px 12px 60px", fontFamily: "Poppins, system-ui, sans-serif", color: "#14201A" }}>
      <div style={{ background: "#14201A", color: "#fff", borderRadius: 10, padding: "8px 12px", fontSize: 12, fontWeight: 700, letterSpacing: ".04em" }}>LAB · ADMIN ONLY · every Run spends real money on fal · prices read {d.read}</div>
      <h1 style={{ fontSize: 20, margin: "14px 0 4px" }}>Engine bench</h1>
      <p style={{ fontSize: 13, margin: "0 0 12px", color: "#4A554E" }}>One reference-to-video take on any engine. A refusal is shown word for word and is never retried or reworded.</p>
      {!d.hasKey && <div style={{ ...box, borderColor: "#b3261e", color: "#b3261e" }}>This server has no fal key — nothing can be sent from here.</div>}

      <div style={box}>
        <label style={lab} htmlFor="eb-engine">Engine</label>
        <select id="eb-engine" style={field} value={engine} onChange={(ev) => { setEngine(ev.target.value); setResolution(""); }}>
          {d.engines.map((x) => <option key={x.key} value={x.key}>{x.name}{x.offered ? "" : " (not offered)"} — {x.endpoint}</option>)}
        </select>
        {e && (
          <p style={{ fontSize: 12, margin: "8px 0 0", color: "#4A554E", lineHeight: 1.5 }}>
            {e.caps.refImages} pictures · {e.caps.minSeconds}–{e.caps.maxSeconds} s · {e.caps.aspects.join(", ")} · {e.caps.startFrame ? "pins a first frame" : "a start still is its first reference"} · {e.caps.boundVoices ? `${e.caps.boundVoices} bound voices` : "no bound voices"} · real face: {e.caps.realFace}
            <br />Sold at ≈ {e.acted} tokens / second acted, ≈ {e.narrated} narrated (at {e.resolution}). {e.word ? `Name a picture in the words as ${e.word}.` : "Its words cannot name a picture."} {e.note}
          </p>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
          <div><label style={lab} htmlFor="eb-res">Resolution</label>
            <select id="eb-res" style={field} value={res} onChange={(ev) => setResolution(ev.target.value)}>{Object.keys(list).map((k) => <option key={k} value={k}>{k} · ${list[k]}/s</option>)}</select></div>
          <div><label style={lab} htmlFor="eb-sec">Seconds</label>
            <input id="eb-sec" style={field} type="number" min={1} max={45} value={seconds} onChange={(ev) => setSeconds(Number(ev.target.value) || 0)} /></div>
          <div><label style={lab} htmlFor="eb-asp">Shape</label>
            <select id="eb-asp" style={field} value={aspect} onChange={(ev) => setAspect(ev.target.value)}>{["9:16", "16:9", "1:1", "4:3", "3:4", "21:9"].map((a) => <option key={a} value={a}>{a}</option>)}</select></div>
        </div>
        <label style={{ ...lab, fontWeight: 500 }}><input type="checkbox" checked={audio} onChange={(ev) => setAudio(ev.target.checked)} /> Sound and speech</label>
      </div>

      <div style={box}>
        <div style={{ ...lab, marginTop: 0 }}>Cast — tap the pictures to send as references ({picked.length} picked, in the order tapped)</div>
        {people.length === 0 && <p style={{ fontSize: 13 }}>No cast pictures found.</p>}
        {people.map((p) => (
          <div key={p.id} style={{ margin: "8px 0" }}>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{p.name} <span style={{ fontWeight: 400, color: "#6B756E" }}>· {p.kind === "roster" ? "roster" : `own ${p.kind}`}</span></div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
              {p.pictures.map((u) => {
                const at = picked.indexOf(u);
                return (
                  <button key={u} type="button" onClick={() => toggle(u)} aria-pressed={at >= 0} title={u} style={{ position: "relative", padding: 0, border: at >= 0 ? "3px solid #0C7A46" : "3px solid transparent", borderRadius: 8, background: "none", cursor: "pointer", minWidth: 44, minHeight: 44 }}>
                    <img src={u} alt={`${p.name} reference`} loading="lazy" style={{ width: 58, height: 76, objectFit: "cover", borderRadius: 5, display: "block" }} />
                    {at >= 0 && <span style={{ position: "absolute", top: 2, left: 2, background: "#0C7A46", color: "#fff", fontSize: 11, fontWeight: 700, borderRadius: 6, padding: "0 5px" }}>{at + 1}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {/* A VOICE (optional): one a cast member ALREADY has, handed over the engine's own way. None is ever made here. */}
        <label style={lab} htmlFor="eb-voice">Voice (optional) — one the cast member already has; none is ever made here</label>
        {e && !e.voiceWay ? <p style={{ fontSize: 12, margin: 0, color: "#4A554E" }}>{e.name} takes no voice.</p> : (
          <>
            <select id="eb-voice" style={field} value={voiceOf} onChange={(ev) => setVoiceOf(ev.target.value)}>
              <option value="">No voice — pictures only</option>
              {people.map((p) => {
                const has = e?.voiceWay === "sample" ? !!p.voice.sample : !!p.voice.klingVoiceId;
                return <option key={p.id} value={p.id} disabled={!has}>{p.name}{has ? ` — ${e?.voiceWay === "sample" ? p.voice.from : "a Kling voice already made"}` : ` — no ${e?.voiceWay === "sample" ? "voice sample" : "Kling voice"} on file: nothing is sent`}</option>;
              })}
            </select>
            {voiceOf && e?.voiceWord && <p style={{ fontSize: 12, margin: "6px 0 0", color: "#4A554E" }}>Name it in the words as {e.voiceWord} — e.g. “Daniel says, in the voice of {e.voiceWord}: …”. {e.voiceWay === "sample" ? "Sent as an audio reference; its page does not promise the speech takes that voice — listen." : "Sent as voice_ids."}</p>}
          </>
        )}
        <label style={lab} htmlFor="eb-start">Start still (optional) — a path of ours, e.g. /renders/…jpg</label>
        <input id="eb-start" style={field} value={start} onChange={(ev) => setStart(ev.target.value)} placeholder="/renders/…" />
      </div>

      <div style={box}>
        <label style={{ ...lab, marginTop: 0 }} htmlFor="eb-prompt">The words</label>
        <textarea id="eb-prompt" style={{ ...field, minHeight: 120 }} value={prompt} onChange={(ev) => setPrompt(ev.target.value)} />
        <p style={{ fontSize: 12, color: "#4A554E", margin: "8px 0" }}>{count} picture{count === 1 ? "" : "s"} · {seconds} s at {res} on {e?.name}: about ${estimate.toFixed(2)} by the table.</p>
        <button type="button" onClick={run} disabled={!d.hasKey || !e || send.state !== "idle" || !prompt.trim() || count === 0} style={{ background: "#0C7A46", color: "#fff", border: 0, borderRadius: 10, padding: "12px 18px", fontWeight: 700, fontSize: 15, minHeight: 44, cursor: "pointer", opacity: !d.hasKey || !prompt.trim() || count === 0 ? 0.5 : 1 }}>
          {send.state !== "idle" ? "Sending…" : `Run one take · ≈ $${estimate.toFixed(2)}`}
        </button>
      </div>

      {/* TOLD-VIDEO CANDIDATES (told-candidates.ts): what could move a told story when today's engine goes. Bench only. */}
      <div style={box}>
        <div style={{ background: "#FFF4D6", border: "1px solid #E0C36A", borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 700 }}>CANDIDATES · what could move a told story when today's engine goes · image-to-video: one start still and the words, no cast · not on any member's path · prices read {d.candidatesRead}</div>
        <label style={lab} htmlFor="ec-engine">Told-video engine</label>
        <select id="ec-engine" style={field} value={cKey} onChange={(ev) => setCKey(ev.target.value)}>
          {d.candidates.map((x) => <option key={x.key} value={x.key}>{x.baseline ? "BASELINE" : "CANDIDATE"} — {x.name} · {x.resolution} · ${x.perSecond}/s — {x.endpoint}</option>)}
        </select>
        {c && (
          <p style={{ fontSize: 12, margin: "8px 0 0", color: "#4A554E", lineHeight: 1.5 }}>
            {c.baseline ? "BASELINE — today's engine, asked exactly as a member's scene asks it." : "CANDIDATE — compared here only."} Read price: ${c.perSecond} a second at {c.resolution}. Sound: {c.sound === "off" ? "sent off" : "its request has no switch for it"}. {c.minSeconds}–{c.maxSeconds} s ({c.secondsFrom}). {c.status}
            <br />If it were the members' engine (an estimate — everything beside the engine's second as today): ≈ {c.rate} tokens / second; a 29 s story {c.s29} tokens, a 57 s story {c.s57}{today && !c.baseline ? ` (today ${today.s29} and ${today.s57})` : ""}.
          </p>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 2fr)", gap: 8 }}>
          <div><label style={lab} htmlFor="ec-sec">Seconds</label>
            <input id="ec-sec" style={field} type="number" min={2} max={20} value={cSeconds} onChange={(ev) => setCSeconds(Number(ev.target.value) || 0)} /></div>
          <div><label style={lab} htmlFor="ec-start">Start still — a path of ours, e.g. /renders/…jpg</label>
            <input id="ec-start" style={field} value={cStart} onChange={(ev) => setCStart(ev.target.value)} placeholder="/renders/…" /></div>
        </div>
        <label style={lab} htmlFor="ec-prompt">The words — the scene's action</label>
        <textarea id="ec-prompt" style={{ ...field, minHeight: 90 }} value={cPrompt} onChange={(ev) => setCPrompt(ev.target.value)} />
        <p style={{ fontSize: 12, color: "#4A554E", margin: "8px 0" }}>The same still and the same words on each engine is the comparison. {cSeconds} s on {c?.name}: about ${cEstimate.toFixed(2)} by its page's price.</p>
        <button type="button" onClick={runCandidate} disabled={!d.hasKey || !c || send.state !== "idle" || !cPrompt.trim() || !cStart.trim()} style={{ background: "#0C7A46", color: "#fff", border: 0, borderRadius: 10, padding: "12px 18px", fontWeight: 700, fontSize: 15, minHeight: 44, cursor: "pointer", opacity: !d.hasKey || !cPrompt.trim() || !cStart.trim() ? 0.5 : 1 }}>
          {send.state !== "idle" ? "Sending…" : `Run one ${c?.baseline ? "baseline" : "candidate"} take · ≈ $${cEstimate.toFixed(2)}`}
        </button>
      </div>
      {runs.map((r) => (
        <div key={r.n} style={{ ...box, borderColor: r.state === "refused" || r.state === "error" ? "#b3261e" : r.state === "done" ? "#0C7A46" : "#d8d2c2" }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>#{r.n} · {r.name} · {r.state === "sending" ? "sending…" : r.state === "waiting" ? `waiting (${r.status || "queued"})` : r.state === "done" ? "made" : r.state === "refused" ? `refused by the provider${r.http ? ` (HTTP ${r.http})` : ""}` : "not sent"}</div>
          {r.cost !== undefined && <div style={{ fontSize: 12, color: "#4A554E", marginTop: 4 }}>Costs us ${r.cost.toFixed(2)}{r.acted ? ` · sold as acted: ${r.acted.tokens} tokens (${r.acted.rate}/s)` : ""}{r.narrated ? ` · as narrated: ${r.narrated.tokens} tokens (${r.narrated.rate}/s)` : ""}{r.id ? ` · request ${r.id}` : ""}</div>}
          {r.error && <div style={{ fontSize: 13, color: "#b3261e", marginTop: 6 }}>{r.error}</div>}
          {r.video && <video src={r.video} controls playsInline style={{ width: "100%", maxHeight: 520, marginTop: 8, borderRadius: 8, background: "#000" }} />}
          {r.video && <div style={{ fontSize: 12, marginTop: 4 }}><a href={r.video} target="_blank" rel="noreferrer">Open the clip</a></div>}
          {r.state === "refused" && <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 12, background: "#fbeeed", padding: 8, borderRadius: 8, marginTop: 8 }}>{r.raw || "(the provider sent no words)"}</pre>}
          {r.sent !== undefined && <details style={{ marginTop: 6 }}><summary style={{ fontSize: 12, cursor: "pointer" }}>What was sent</summary><pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 11 }}>{JSON.stringify(r.sent, null, 2)}</pre></details>}
        </div>
      ))}
    </div>
  );
}
