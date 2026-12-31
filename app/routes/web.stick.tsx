/* STICK FIGURES (lib/stick-story.ts — the owner, 2026-12-23): a question, looked up and written, every line and drawing changed if they like,
 * a voice, the video made. Writing is free; making it is the only thing that costs. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { SCRIPT_STATE_INTENT, useScriptJob } from "../components/film/useScriptJob";
import type { ShouldRevalidateFunction } from "@remix-run/react";
import { Link, useFetcher, useLoaderData } from "@remix-run/react";
import { SlideConfirm } from "../components/SlideConfirm";
import { useEffect, useRef, useState } from "react";
import { db } from "../db.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { isAdminEmail } from "../lib/admin.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { normalizeContentLang } from "../lib/content-lang";
import { STICK_DRAW_MAX, STICK_IDEAS, STICK_SAY_MAX, STICK_SCENES_MIN, STICK_TOKENS, STICK_TOPIC_MAX, STICK_VOICES, stickStoryIn, stickVoice, type StickScene, type StickStory } from "../lib/stick-story";
import { useT } from "../lib/ui-lang";

export const meta: MetaFunction = () => [{ title: "Stick Figures · EasyMode" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  return json({ canFilm: capabilitiesFor(shop.activePlan).has("creatorvideo"), free: isAdminEmail(account.email) });
};

/** the languages both the voice and the lettering have (any other shop's are made in English) */
const LANGS: Record<string, string> = { en: "English", es: "Spanish", fr: "French", de: "German", hi: "Hindi" };
/** looking things up is free to the member and costs us: so many an account a day (counted in this process; an operator's have no end) */
const WRITES = new Map<string, { day: string; n: number }>();
const WRITES_A_DAY = 25;

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  const lang = await readUiLang(request);
  const form = await request.formData();
  // THE STORY IS WRITTEN IN THE BACKGROUND (lib/script-jobs.server.ts — the launch must-do of 2026-12-18): the page gets a
  // ticket at once and asks after it here; no request is held open while the writer thinks.
  if (form.get("intent") === SCRIPT_STATE_INTENT) return json({ script: (await import("../lib/script-jobs.server")).scriptJobState(shop.id, form.get("id")) });
  const admin = isAdminEmail(account.email);
  if (!capabilitiesFor(shop.activePlan).has("creatorvideo")) return json({ error: tr(lang, "Pick a plan to make this.") }, { status: 403 });
  const code = normalizeContentLang(shop.contentLang), spoken = LANGS[code] ? code : "en";
  if (form.get("intent") === "write") {
    const day = new Date().toISOString().slice(0, 10), c = WRITES.get(shop.id), n = c?.day === day ? c.n : 0;
    if (n >= WRITES_A_DAY && !admin) return json({ error: tr(lang, "That's a lot of looking up for one day. Come back tomorrow.") }, { status: 429 });
    WRITES.set(shop.id, { day, n: n + 1 });
    const { NoSource, writeStick } = await import("../lib/stick-story.server");
    const write = async (): Promise<Response> => {
      try { return json({ story: await writeStick({ topic: String(form.get("topic") || "").slice(0, STICK_TOPIC_MAX), lang: LANGS[spoken] }) }); }
      catch (e) {
        if (e instanceof NoSource) return json({ error: tr(lang, "We couldn't find enough facts with a source for that. Try a more specific topic.") });
        console.error(`[stick] ${e instanceof Error ? e.message.slice(0, 300) : e}`);
        return json({ error: tr(lang, "The story didn't come through. Try again.") });
      }
    };
    if (form.get("bg") === "1") return json({ scriptJob: (await import("../lib/script-jobs.server")).startScriptJob(shop.id, "stick", write, { error: tr(lang, "The story didn't come through. Try again.") }) });
    return write();
  }
  const story = stickStoryIn(form.get("story"));
  if (!story) return json({ error: tr(lang, "Give the story at least two lines.") }, { status: 400 });
  const making = await db.job.count({ where: { shopId: shop.id, type: "GENERATE_VIDEO_AD", status: { in: ["PENDING", "IN_PROGRESS"] }, payload: { contains: '"contentType":"stick"' } } });
  if (making >= 3) return json({ error: tr(lang, "Three are already being made. Wait for one to land in your Archive.") });
  const { refundTokens, spendTokens } = await import("../lib/tokens.server");
  const { enqueueJob } = await import("../lib/job-queue.server");
  const cost = admin ? 0 : STICK_TOKENS;
  let owed = 0, extra = 0;
  try {
    if (cost > 0) { const paid = await spendTokens(shop.id, cost); owed = cost; extra = paid.fromExtra; }
    const job = await enqueueJob(shop.id, "GENERATE_VIDEO_AD", { section: "creator", contentType: "stick", stickStory: JSON.stringify(story), stickVoice: stickVoice(form.get("voice")), stickLang: spoken, ...(cost > 0 ? { prePaid: true, chargedTokens: cost, chargedFromExtra: extra } : {}) });
    owed = 0;
    return json({ job });
  } catch (e) {
    if (owed > 0) { try { await refundTokens(shop.id, owed, extra); } catch { /* the owed-refund path logs inside */ } }
    if (e instanceof Error && e.name === "InsufficientTokensError") return json({ error: e.message });
    console.error("[stick] could not be queued:", e instanceof Error ? e.message : e);
    return json({ error: tr(lang, "Couldn't start the render — try again in a moment.") });
  }
};

// (asking after a story being written reloads nothing on the page — only its answer does)
export const shouldRevalidate: ShouldRevalidateFunction = ({ formData, defaultShouldRevalidate }) => (formData?.get("intent") === SCRIPT_STATE_INTENT ? false : defaultShouldRevalidate);

type Answer = { story?: StickStory; job?: string; error?: string };

export default function Stick() {
  const d = useLoaderData<typeof loader>();
  const t = useT();
  // (the last step is a slide: the bill, then the thumb pulled across sends it — the owner 12-30, components/SlideConfirm)
  const [asking, setAsking] = useState(false);
  const [topic, setTopic] = useState("");
  const [voice, setVoice] = useState<string>(STICK_VOICES[0][0]);
  const [story, setStory] = useState<StickStory | null>(null);
  const [job, setJob] = useState("");
  const [video, setVideo] = useState("");
  const [err, setErr] = useState("");
  const [playing, setPlaying] = useState("");
  const writer = useScriptJob<Answer>("stick", t("We restarted while this was being written — press Start again."));
  const maker = useFetcher<Answer>();
  const writing = writer.state !== "idle", sending = maker.state !== "idle";
  const script = useRef<HTMLElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => { audio.current?.pause(); }, []);
  const hear = (id: string) => {
    audio.current?.pause();
    if (playing === id) { setPlaying(""); return; }
    const a = new Audio(`/voice-samples/${id}.mp3`);
    audio.current = a; setPlaying(id);
    a.onended = () => setPlaying("");
    a.play().catch(() => setPlaying(""));
  };
  useEffect(() => {
    const s = writer.data?.story;
    if (!s) return;
    setStory(s); setJob(""); setVideo(""); setErr("");
    window.setTimeout(() => script.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }, [writer.data]);
  useEffect(() => { if (maker.data?.job) { setJob(maker.data.job); setErr(""); } }, [maker.data]);
  useEffect(() => {
    if (!job || video) return;
    let off = false;
    const look = async () => {
      const fd = new FormData(); fd.append("intent", "shortStatus"); fd.append("jobId", job);
      try {
        const r = await (await fetch("/web/film?_data=routes%2Fweb.film", { method: "POST", body: fd, credentials: "include" })).json() as { url?: string; failed?: boolean; error?: string };
        if (off) return;
        if (r.url) setVideo(r.url); else if (r.failed) { setErr(r.error || ""); setJob(""); }
      } catch { /* asked again */ }
    };
    const id = window.setInterval(() => void look(), 4000);
    return () => { off = true; window.clearInterval(id); };
  }, [job, video]);

  // (an edit is another video: what was made stays in the Archive, and the button is back)
  const edit = (f: (s: StickStory) => StickStory) => { setStory((s) => (s ? f(s) : s)); setJob(""); setVideo(""); };
  const scene = (i: number, p: Partial<StickScene>) => edit((s) => ({ ...s, scenes: s.scenes.map((x, k) => (k === i ? { ...x, ...p } : x)) }));
  const said = err || (!writing && writer.data?.error) || (!sending && maker.data?.error) || "";

  return (
    <div className="sk">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section className="sk-top">
        <div className="sk-form">
          <Link to="/web/film" className="sk-back">‹ {t("Movie Maker")}</Link>
          <h1>{t("Stick Figures")}</h1><p className="sk-lead">{t("Ask a question. We look it up, draw it badly and tell it well.")}</p>
          <label htmlFor="sk-topic">{t("What's the question?")}</label>
          <textarea id="sk-topic" rows={2} maxLength={STICK_TOPIC_MAX} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={t("Leave it blank and we'll surprise you.")} />
          <div className="sk-ideas">{STICK_IDEAS.map((x) => <button key={x} type="button" onClick={() => setTopic(t(x))}>{t(x)}</button>)}</div>
          <b className="sk-h">{t("Who tells it?")}</b>
          <div className="sk-voices">{STICK_VOICES.map(([id, n]) => <span key={id} className={voice === id ? "on" : ""}><button type="button" onClick={() => hear(id)} aria-label={playing === id ? t("Stop") : t("Hear {name}", { name: t(n) })}>{playing === id ? "■" : "▶\uFE0E"}</button><button type="button" aria-pressed={voice === id} onClick={() => { setVoice(id); setJob(""); setVideo(""); }}>{t(n)}</button></span>)}</div>
          <button type="button" className="sk-go" disabled={!d.canFilm || writing} onClick={() => { setErr(""); writer.submit({ intent: "write", topic }, { method: "post" }); }}>{writing ? t("Reading up on it…") : story ? t("Write another") : t("Write my script")}<small>{d.free ? t("Free to read first") : t("Free to read first · the video is {n} tokens", { n: STICK_TOKENS })}</small></button>
          {!d.canFilm ? <p className="sk-err"><Link to="/web#plans">{t("Pick a plan to make this.")}</Link></p> : null}
          {said ? <p className="sk-err" role="alert">{said}</p> : null}
        </div>
        <video className="sk-demo" src="/stick/demo.mp4?v=1" poster="/stick/demo.jpg?v=1" autoPlay muted loop playsInline aria-label={t("An example")} />
      </section>
      {story ? (
        <section className="sk-script" ref={script}>
          <h2>{story.title}</h2><p className="sk-src">✓ {t("Facts from")} <a href={story.source.url} target="_blank" rel="noreferrer nofollow">{story.source.name}</a></p>
          <div className={video ? "sk-two" : ""}>
            <ol>{story.scenes.map((s, i) => (
              <li key={i}><i aria-hidden="true">{i + 1}</i><div>
                <textarea rows={2} value={s.say} maxLength={STICK_SAY_MAX} dir="auto" aria-label={t("Line {n}", { n: i + 1 })} onChange={(e) => scene(i, { say: e.target.value })} />
                <label><span>{t("The drawing")}</span><textarea rows={2} value={s.draw} maxLength={STICK_DRAW_MAX} onChange={(e) => scene(i, { draw: e.target.value })} /></label></div>
                <button type="button" disabled={story.scenes.length <= STICK_SCENES_MIN} onClick={() => edit((x) => ({ ...x, scenes: x.scenes.filter((_, k) => k !== i) }))} aria-label={t("Remove this line")}>×</button></li>))}</ol>
            {video ? <video src={video} controls autoPlay loop playsInline /> : null}
          </div>
          {video ? <a className="sk-go" href={video} download={`${story.title.replace(/[^\p{L}\p{N} ]+/gu, "").trim() || "stick-figures"}.mp4`}>{t("Download")}<small>{t("It's in your Archive too")}</small></a>
            : job ? <p className="sk-wait" role="status"><i aria-hidden="true" />{t("Drawing it. About two minutes. It lands in your Archive too.")}</p>
              : <button type="button" className="sk-go" disabled={sending || !d.canFilm} onClick={() => setAsking(true)}>{sending ? t("Sending…") : t("Make my video")}<small>{d.free ? t("Free for you") : t("{n} tokens", { n: STICK_TOKENS })}</small></button>}
              <SlideConfirm open={asking} title={t("Make this video?")} tokens={d.free ? 0 : STICK_TOKENS} rows={[{ label: t("Video"), value: story.title }]} onClose={() => setAsking(false)} onConfirm={() => { setAsking(false); maker.submit({ intent: "make", story: JSON.stringify(story), voice }, { method: "post" }); }} />
        </section>
      ) : null}
    </div>
  );
}

const CSS = `
.sk{max-width:1040px;margin:0 auto;display:grid;gap:18px;color:#14201A}.sk>*{min-width:0}.sk button{font-family:inherit;cursor:pointer}
.sk :is(button,textarea,a):focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.sk-top{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,310px);gap:28px;align-items:center;padding:24px;border-radius:28px;background:#FEFDF9;box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -28px rgba(60,40,10,.45)}.sk-form{min-width:0}
.sk-back{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:99px;background:#EAF4EC;color:#0A5F38;font:700 13.5px Inter,sans-serif;text-decoration:none}
.sk h1{margin:14px 0 0;font:800 clamp(34px,5vw,56px)/1.03 Poppins,sans-serif;letter-spacing:-.03em}.sk-lead{margin:6px 0 0;font:500 15.5px/1.45 Inter,sans-serif;color:#4A554E}
.sk-form>label,.sk-h{display:block;margin:18px 0 8px;font:700 14.5px Poppins,sans-serif}.sk textarea{display:block;width:100%;box-sizing:border-box;padding:12px 13px;border:1.5px solid #AFBBB3;border-radius:14px;background:#fff;font:500 16px/1.45 Inter,sans-serif;color:#14201A;resize:vertical}
.sk-ideas{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}.sk-ideas button{min-height:38px;padding:0 13px;border:0;border-radius:99px;background:#EAF4EC;color:#0A5F38;font:600 13px/1.25 Inter,sans-serif;text-align:start}
.sk-voices{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.sk-voices span{display:flex;align-items:center;border-radius:14px;background:#fff;box-shadow:0 0 0 1.5px #D7DCCB}.sk-voices .on{box-shadow:0 0 0 2.5px #0C7A46;background:#F1F9F3}
.sk-voices button{min-height:46px;border:0;background:none;color:#14201A}.sk-voices button:first-child{flex:none;width:44px;color:#0A5F38}.sk-voices button:last-child{flex:1;padding:0 10px 0 0;text-align:start;font:700 14px Poppins,sans-serif}
.sk-demo{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:24px;background:#F6F5F2;box-shadow:0 0 0 6px #14201A,0 26px 40px -26px rgba(20,32,26,.8)}
.sk-go{display:block;box-sizing:border-box;width:100%;min-height:64px;margin-top:18px;padding:12px;border:0;border-radius:18px;background:#0C7A46;color:#fff;text-align:center;text-decoration:none;font:800 18px Poppins,sans-serif!important;box-shadow:0 14px 22px -14px rgba(12,122,70,.9)}.sk-go:hover{color:#fff;background:#0A6A3D}.sk-go small{display:block;margin-top:2px;font:600 13px Inter,sans-serif;color:#D9F0E2}.sk-go:disabled{background:#6E8578;box-shadow:none;cursor:default}
.sk-err{margin:12px 0 0;padding:11px 14px;border-radius:13px;background:#FDECEA;color:#8E1F17;font:600 13.5px Inter,sans-serif}
.sk-script{padding:24px;border-radius:28px;background:#FEFDF9;box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -28px rgba(60,40,10,.45);scroll-margin-top:12px}.sk-script h2{margin:0;font:800 24px/1.2 Poppins,sans-serif}.sk-src{margin:4px 0 0;font:600 13.5px/1.4 Inter,sans-serif;color:#0A5F38}.sk-src a{color:#0A5F38}
.sk-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,300px);gap:24px;align-items:start}.sk-two video{display:block;width:100%;margin-top:14px;aspect-ratio:9/16;border-radius:24px;background:#000}
.sk-script ol{display:grid;gap:10px;margin:14px 0 0;padding:0;list-style:none}.sk-script li{display:grid;grid-template-columns:34px minmax(0,1fr) 40px;gap:10px;align-items:start;padding:12px;border-radius:18px;background:#fff;box-shadow:0 0 0 1px #D7DCCB}
.sk-script li>i{display:grid;place-items:center;width:34px;height:34px;border:2.5px solid #14201A;border-radius:50% 46% 52% 48%;font:normal 800 15px Poppins,sans-serif}.sk-script li>button{width:40px;height:44px;border:0;background:none;color:#6B756E;font-size:22px}.sk-script li>button:disabled{opacity:.3}
.sk-script li textarea{font-weight:600}.sk-script li label{display:block;margin-top:8px}.sk-script li label span{display:block;margin-bottom:4px;font:600 12.5px Inter,sans-serif;color:#7D5C12}.sk-script li label textarea{font-weight:500;font-size:15px;background:#FFFBEF;border-color:#E2D4A8}
.sk-wait{display:flex;align-items:center;gap:11px;margin:16px 0 0;padding:16px;border-radius:16px;background:#FFF8E3;font:700 14.5px/1.4 Inter,sans-serif;color:#5E450D}.sk-wait i{flex:none;width:22px;height:22px;border-radius:50%;border:3px solid #EAD9A5;border-top-color:#C99A2E;animation:sk-r .9s linear infinite}@keyframes sk-r{to{transform:rotate(1turn)}}
@media(max-width:760px){.sk-top{grid-template-columns:minmax(0,1fr);padding:18px 16px}.sk-demo{order:-1;width:min(210px,62%);margin:0 auto}.sk-script{padding:18px 14px}.sk-two{grid-template-columns:minmax(0,1fr)}.sk-two video{order:-1;width:min(260px,80%);margin:14px auto 0}}
@media(prefers-reduced-motion:reduce){.sk *{animation:none!important}}
`;
