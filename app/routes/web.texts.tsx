/* TEXT STORIES (lib/text-story.ts — the owner, 2026-12-23: "Do all three of the new styles"): a mood and maybe an idea, the chat written,
 * every message changed right there in the phone, the video made. Writing is free; making it is the only thing that costs. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { SCRIPT_STATE_INTENT, useScriptJob } from "../components/film/useScriptJob";
import type { ShouldRevalidateFunction } from "@remix-run/react";
import { Link, useFetcher, useLoaderData } from "@remix-run/react";
import { SlideConfirm } from "../components/SlideConfirm";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { db } from "../db.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { isAdminEmail } from "../lib/admin.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { normalizeContentLang } from "../lib/content-lang";
import { TEXT_IDEA_MAX, TEXT_LOOKS, TEXT_MOODS, TEXT_PAINT, TEXT_MSGS_MAX, TEXT_SAY_MAX, TEXT_TOKENS, textClock, textMood, textStoryIn, type TextLook, type TextMood, type TextMsg, type TextStory } from "../lib/text-story";
import { useT } from "../lib/ui-lang";

export const meta: MetaFunction = () => [{ title: "Text Stories · EasyMode" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  return json({ canFilm: capabilitiesFor(shop.activePlan).has("creatorvideo"), free: isAdminEmail(account.email) });
};

/** the languages the phone's lettering can write (any other shop's chats are written in English) */
const LANGS: Record<string, string> = { en: "English", es: "Spanish", fr: "French", de: "German" };
/** writing is free to the member and costs us: so many an account a day (counted in this process; an operator's have no end) */
const WRITES = new Map<string, { day: string; n: number }>();
const WRITES_A_DAY = 40;

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  const lang = await readUiLang(request);
  const form = await request.formData();
  // THE STORY IS WRITTEN IN THE BACKGROUND (lib/script-jobs.server.ts — the launch must-do of 2026-12-18): the page gets a
  // ticket at once and asks after it here; no request is held open while the writer thinks.
  if (form.get("intent") === SCRIPT_STATE_INTENT) return json({ script: (await import("../lib/script-jobs.server")).scriptJobState(shop.id, form.get("id")) });
  const admin = isAdminEmail(account.email);
  if (!capabilitiesFor(shop.activePlan).has("creatorvideo")) return json({ error: tr(lang, "Pick a plan to make this.") }, { status: 403 });
  const mood = textMood(form.get("mood"));
  if (form.get("intent") === "write") {
    const day = new Date().toISOString().slice(0, 10), c = WRITES.get(shop.id), n = c?.day === day ? c.n : 0;
    if (n >= WRITES_A_DAY && !admin) return json({ error: tr(lang, "That's a lot of stories for one day. Come back tomorrow.") }, { status: 429 });
    WRITES.set(shop.id, { day, n: n + 1 });
    const write = async (): Promise<Response> => {
      try {
        const { writeText } = await import("../lib/text-story.server");
        return json({ story: await writeText({ idea: String(form.get("idea") || "").slice(0, TEXT_IDEA_MAX), mood, lang: LANGS[normalizeContentLang(shop.contentLang)] || LANGS.en }) });
      } catch (e) {
        console.error(`[text] ${e instanceof Error ? e.message.slice(0, 300) : e}`);
        return json({ error: tr(lang, "The story didn't come through. Try again.") });
      }
    };
    if (form.get("bg") === "1") return json({ scriptJob: (await import("../lib/script-jobs.server")).startScriptJob(shop.id, "text", write, { error: tr(lang, "The story didn't come through. Try again.") }) });
    return write();
  }
  const story = textStoryIn(form.get("story"));
  if (!story) return json({ error: tr(lang, "Give the story at least two lines.") }, { status: 400 });
  const making = await db.job.count({ where: { shopId: shop.id, type: "GENERATE_VIDEO_AD", status: { in: ["PENDING", "IN_PROGRESS"] }, payload: { contains: '"contentType":"textstory"' } } });
  if (making >= 3) return json({ error: tr(lang, "Three are already being made. Wait for one to land in your Archive.") });
  const { refundTokens, spendTokens } = await import("../lib/tokens.server");
  const { enqueueJob } = await import("../lib/job-queue.server");
  const cost = admin ? 0 : TEXT_TOKENS;
  let owed = 0, extra = 0;
  try {
    if (cost > 0) { const paid = await spendTokens(shop.id, cost); owed = cost; extra = paid.fromExtra; }
    const job = await enqueueJob(shop.id, "GENERATE_VIDEO_AD", { section: "creator", contentType: "textstory", textStory: JSON.stringify(story), textMood: mood, ...(cost > 0 ? { prePaid: true, chargedTokens: cost, chargedFromExtra: extra } : {}) });
    owed = 0;
    return json({ job });
  } catch (e) {
    if (owed > 0) { try { await refundTokens(shop.id, owed, extra); } catch { /* the owed-refund path logs inside */ } }
    if (e instanceof Error && e.name === "InsufficientTokensError") return json({ error: e.message });
    console.error("[text] could not be queued:", e instanceof Error ? e.message : e);
    return json({ error: tr(lang, "Couldn't start the render — try again in a moment.") });
  }
};

// (asking after a story being written reloads nothing on the page — only its answer does)
export const shouldRevalidate: ShouldRevalidateFunction = ({ formData, defaultShouldRevalidate }) => (formData?.get("intent") === SCRIPT_STATE_INTENT ? false : defaultShouldRevalidate);

type Answer = { story?: TextStory; job?: string; error?: string };
/** what stands in the phone before anything is written */
const SHOWN: TextStory = { title: "", name: "Mom", clock: "9:41", msgs: [{ me: false, say: "Did you get in the car ok?" }, { me: true, say: "yep just got in. driver's quiet lol" }, { me: false, say: "What color is it?" }, { me: true, say: "black. why?" }, { me: false, say: "The app says yours is white." }] };

export default function Texts() {
  const d = useLoaderData<typeof loader>();
  const t = useT();
  // (the last step is a slide: the bill, then the thumb pulled across sends it — the owner 12-30, components/SlideConfirm)
  const [asking, setAsking] = useState(false);
  const [mood, setMood] = useState<TextMood>("scary");
  const [look, setLook] = useState<TextLook>("ios-dark");
  const [idea, setIdea] = useState("");
  const [story, setStory] = useState<TextStory | null>(null);
  const [job, setJob] = useState("");
  const [video, setVideo] = useState("");
  const [err, setErr] = useState("");
  const writer = useScriptJob<Answer>("text", t("We restarted while this was being written — press Start again."));
  const maker = useFetcher<Answer>();
  const writing = writer.state !== "idle", sending = maker.state !== "idle";
  const phone = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = writer.data?.story;
    if (!s) return;
    setStory(s); setJob(""); setVideo(""); setErr("");
    if (window.innerWidth < 760) window.setTimeout(() => phone.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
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
    const id = window.setInterval(() => void look(), 3000);
    return () => { off = true; window.clearInterval(id); };
  }, [job, video]);

  // (an edit is another video: what was made stays in the Archive, and the button is back)
  const edit = (f: (s: TextStory) => TextStory) => { setStory((s) => (s ? f(s) : s)); setJob(""); setVideo(""); };
  const msg = (i: number, p: Partial<TextMsg>) => edit((s) => ({ ...s, msgs: s.msgs.map((m, k) => (k === i ? { ...m, ...p } : m)) }));
  const s = story || SHOWN;
  // (the preview wears the phone that was picked: the video's own colours)
  const P = TEXT_PAINT[look];
  const worn = { "--bg": P.bg, "--bar": P.bar, "--ln": P.line, "--tx": P.text, "--gr": P.grey, "--in": P.in, "--it": P.inText, "--me": P.me, "--mt": P.meText } as CSSProperties;
  const said = err || (!writing && writer.data?.error) || (!sending && maker.data?.error) || "";

  return (
    <div className="tx">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="tx-side">
        <Link to="/web/film" className="tx-back">‹ {t("Movie Maker")}</Link>
        <h1>{t("Text Stories")}</h1><p className="tx-lead">{t("A story told in messages. It types itself out, with sound.")}</p>
        <div className="tx-moods" role="group" aria-label={t("What mood?")}>{TEXT_MOODS.map(([k, n]) => <button key={k} type="button" className={mood === k ? "on" : ""} aria-pressed={mood === k} onClick={() => setMood(k)}>{t(n)}</button>)}</div>
        <b className="tx-h">{t("Which phone?")}</b>
        <div className="tx-looks" role="group" aria-label={t("Which phone?")}>{TEXT_LOOKS.map(([k, n]) => <button key={k} type="button" className={look === k ? "on" : ""} aria-pressed={look === k} onClick={() => { setLook(k); setJob(""); setVideo(""); }}><img src={`/texts/${k}.jpg?v=1`} alt="" width={240} height={330} /><span>{t(n)}</span></button>)}</div>
        <label htmlFor="tx-idea">{t("What happens? Leave it blank and we'll surprise you.")}</label>
        <textarea id="tx-idea" rows={4} maxLength={TEXT_IDEA_MAX} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={t("e.g. her landlord asks about a plumber he never sent")} />
        <button type="button" className={`tx-go${story ? " is-second" : ""}`} disabled={!d.canFilm || writing} onClick={() => { setErr(""); writer.submit({ intent: "write", idea, mood }, { method: "post" }); }}>{writing ? t("Writing the chat…") : story ? t("Write another") : t("Write my chat")}<small>{d.free ? t("Free to read first") : t("Free to read first · the video is {n} tokens", { n: TEXT_TOKENS })}</small></button>
        {!d.canFilm ? <p className="tx-err"><Link to="/web#plans">{t("Pick a plan to make this.")}</Link></p> : null}
        {said ? <p className="tx-err" role="alert">{said}</p> : null}
        {story ? (
          video ? <a className="tx-go" href={video} download={`${story.title.replace(/[^\p{L}\p{N} ]+/gu, "").trim() || "text-story"}.mp4`}>{t("Download")}<small>{t("It's in your Archive too")}</small></a>
            : job ? <p className="tx-wait" role="status"><i aria-hidden="true" />{t("Making it. Under a minute.")}</p>
              : <><button type="button" className="tx-go" disabled={sending || !d.canFilm} onClick={() => setAsking(true)}>{sending ? t("Sending…") : t("Make my video")}<small>{t("{n} seconds", { n: Math.round(textClock(story).end) })} · {d.free ? t("Free for you") : t("{n} tokens", { n: TEXT_TOKENS })}</small></button>
              <SlideConfirm open={asking} title={t("Make this video?")} tokens={d.free ? 0 : TEXT_TOKENS} rows={[{ label: t("Video"), value: story.title }]} onClose={() => setAsking(false)} onConfirm={() => { setAsking(false); maker.submit({ intent: "make", story: JSON.stringify({ ...story, look }), mood }, { method: "post" }); }} /></>
        ) : null}
        {story && !video ? <p className="tx-tip">{t("Tap any message to change it. Tap the arrows to switch who sends it.")}</p> : null}
      </div>
      <div className="tx-phone" ref={phone}>
        {video ? <video src={video} controls autoPlay loop playsInline /> : (
          <div className={`tx-screen${writing ? " is-busy" : ""}${P.droid ? " is-droid" : ""}`} style={worn}>
            <div className="tx-bar"><b>{s.clock}</b><span aria-hidden="true">5G <i /></span></div>
            <div className="tx-who"><i aria-hidden="true">{([...s.name][0] || "?").toUpperCase()}</i>{story ? <input value={s.name} maxLength={22} aria-label={t("Who they are texting")} onChange={(e) => edit((x) => ({ ...x, name: e.target.value }))} /> : <span>{s.name}</span>}</div>
            <div className="tx-thread">
              <small>{P.droid ? "" : "Today "}{s.clock} PM</small>
              {s.msgs.map((m, i) => (
                <div key={i} className={`tx-m${m.me ? " me" : ""}${s.msgs[i + 1]?.me !== m.me ? " end" : ""}`}>
                  {story ? <span className="tx-grow" data-say={m.say}><textarea rows={1} value={m.say} maxLength={TEXT_SAY_MAX} dir="auto" aria-label={t("Message {n}", { n: i + 1 })} onChange={(e) => msg(i, { say: e.target.value.replace(/[\r\n]+/g, " ") })} /></span> : <span className="tx-grow">{m.say}</span>}
                  {story ? <span className="tx-tools"><button type="button" onClick={() => msg(i, { me: !m.me })} aria-label={t("Switch who sends it")}>⇄</button><button type="button" disabled={s.msgs.length <= 3} onClick={() => edit((x) => ({ ...x, msgs: x.msgs.filter((_, k) => k !== i) }))} aria-label={t("Remove this line")}>×</button></span> : null}
                </div>
              ))}
              {story && s.msgs.length < TEXT_MSGS_MAX ? <button type="button" className="tx-add" onClick={() => edit((x) => ({ ...x, msgs: [...x.msgs, { me: !x.msgs[x.msgs.length - 1].me, say: "…" }] }))}>+ {t("Add a message")}</button> : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const CSS = `
.tx{max-width:1000px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,380px);gap:34px;align-items:start;color:#14201A}.tx button{font-family:inherit;cursor:pointer}
.tx :is(button,input,textarea,a):focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.tx-side{min-width:0;padding:24px;border-radius:26px;background:#FEFDF9;box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -28px rgba(60,40,10,.45)}
.tx-back{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:99px;background:#EAF4EC;color:#0A5F38;font:700 13.5px Inter,sans-serif;text-decoration:none}
.tx h1{margin:14px 0 0;font:800 clamp(34px,5vw,54px)/1.03 Poppins,sans-serif;letter-spacing:-.03em}.tx-lead{margin:6px 0 0;font:500 15.5px/1.45 Inter,sans-serif;color:#4A554E}
.tx-moods{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:18px}.tx-moods button{min-height:46px;border:0;border-radius:14px;background:#fff;box-shadow:0 0 0 1.5px #C9D3CC;color:#14201A;font:700 14px Poppins,sans-serif}.tx-moods .on{background:#0C7A46;color:#fff;box-shadow:none}
.tx label,.tx-h{display:block;margin:18px 0 8px;font:700 14.5px Poppins,sans-serif}.tx-side textarea{display:block;width:100%;box-sizing:border-box;padding:13px;border:1.5px solid #AFBBB3;border-radius:14px;background:#fff;font:500 16px/1.45 Inter,sans-serif;color:#14201A;resize:vertical}
.tx-looks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}.tx-looks button{min-width:0;padding:5px 5px 8px;border:0;border-radius:17px;background:#fff;box-shadow:0 0 0 1.5px #C9D3CC;color:#14201A}.tx-looks .on{background:#0C7A46;color:#fff;box-shadow:0 0 0 2px #0C7A46}
.tx-looks img{display:block;width:100%;height:auto;border-radius:13px;box-shadow:0 0 0 1px rgba(20,32,26,.18)}.tx-looks span{display:block;margin-top:6px;font:700 12.5px/1.2 Poppins,sans-serif}
.tx-go{display:block;box-sizing:border-box;width:100%;min-height:64px;margin-top:14px;padding:12px;border:0;border-radius:18px;background:#0C7A46;color:#fff;text-align:center;text-decoration:none;font:800 18px Poppins,sans-serif!important;box-shadow:0 14px 22px -14px rgba(12,122,70,.9)}.tx-go:hover{color:#fff;background:#0A6A3D}.tx-go small{display:block;margin-top:2px;font:600 13px Inter,sans-serif;color:#D9F0E2}.tx-go:disabled{background:#6E8578;box-shadow:none;cursor:default}
.tx-go.is-second:not(:disabled){background:#EAF4EC;color:#0A5F38;box-shadow:none}.tx-go.is-second:not(:disabled) small{color:#2F6B4B}
.tx-err{margin:12px 0 0;padding:11px 14px;border-radius:13px;background:#FDECEA;color:#8E1F17;font:600 13.5px Inter,sans-serif}.tx-tip{margin:12px 0 0;text-align:center;font:500 13.5px/1.45 Inter,sans-serif;color:#4A554E}
.tx-wait{display:flex;align-items:center;gap:11px;margin:14px 0 0;padding:16px;border-radius:16px;background:#FFF8E3;font:700 14.5px/1.4 Inter,sans-serif;color:#5E450D}.tx-wait i{flex:none;width:22px;height:22px;border-radius:50%;border:3px solid #EAD9A5;border-top-color:#C99A2E;animation:tx-r .9s linear infinite}@keyframes tx-r{to{transform:rotate(1turn)}}
.tx-phone{min-width:0;padding:10px;border-radius:48px;background:#0B0C0E;box-shadow:0 0 0 2px #3A3D42,0 30px 50px -26px rgba(10,20,14,.8);scroll-margin-top:12px}.tx-phone video{display:block;width:100%;aspect-ratio:9/16;border-radius:38px;background:#000}
.tx-screen{display:flex;flex-direction:column;min-height:560px;border-radius:38px;overflow:hidden;background:var(--bg);color:var(--tx);font-family:Inter,sans-serif;transition:opacity .2s}.tx-screen.is-busy{opacity:.45}
.tx-bar{display:flex;justify-content:space-between;padding:14px 26px 0;background:var(--bar);font:600 14px Inter,sans-serif}.tx-bar i{display:inline-block;width:22px;height:11px;margin-inline-start:4px;border:1.5px solid #8E8E93;border-radius:4px;background:linear-gradient(90deg,#FF4B3B 28%,transparent 28%);vertical-align:-1px}
.tx-who{display:grid;justify-items:center;gap:5px;padding:10px 20px 11px;background:var(--bar);border-bottom:1px solid var(--ln);font:500 13px Inter,sans-serif}.tx-who i{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#848A9A;color:#fff;font:normal 500 20px Inter,sans-serif}.tx-who input{width:170px;min-height:32px;border:0;border-radius:9px;background:color-mix(in srgb,var(--gr) 22%,transparent);color:var(--tx);text-align:center;font:600 16px Inter,sans-serif}
.tx-thread{display:flex;flex-direction:column;gap:3px;padding:12px 14px 20px}.tx-thread>small{align-self:center;margin-bottom:9px;font:500 12px Inter,sans-serif;color:var(--gr)}
.tx-m{display:flex;align-items:center;gap:6px;max-width:92%}.tx-m.me{align-self:flex-end;flex-direction:row-reverse}.tx-m.end{margin-bottom:9px}
.tx-grow{position:relative;display:inline-grid;max-width:100%;min-width:0;padding:8px 14px;border-radius:19px;background:var(--in);color:var(--it);font:400 16px/1.3 Inter,sans-serif;overflow-wrap:anywhere}.tx-m.me .tx-grow{background:var(--me);color:var(--mt)}
.tx-screen.is-droid .tx-who{display:flex;align-items:center;gap:12px}.tx-screen.is-droid .tx-who :is(input,label){margin-top:0}.tx-screen.is-droid .tx-who i{background:#7B61C9}.tx-screen.is-droid .tx-who input{text-align:start}.tx-screen.is-droid .tx-grow{border-radius:22px}
.tx-grow[data-say]::after{content:attr(data-say) " ";grid-area:1/1;visibility:hidden;white-space:pre-wrap}.tx-grow textarea{grid-area:1/1;width:100%;min-width:2ch;padding:0;border:0;overflow:hidden;background:none;color:inherit;font:inherit;resize:none;overflow-wrap:anywhere}
.tx-tools{flex:none;display:flex}.tx-tools button{width:32px;height:36px;border:0;background:none;color:var(--gr);font-size:17px}.tx-tools button:hover{color:var(--tx)}.tx-tools button:disabled{opacity:.3}
.tx-add{align-self:center;min-height:42px;margin-top:8px;padding:0 18px;border:1.5px dashed var(--gr);border-radius:99px;background:none;color:var(--tx);font:600 13.5px Inter,sans-serif}
@media(max-width:760px){.tx{grid-template-columns:minmax(0,1fr);gap:18px}.tx-side{padding:18px 16px}.tx-phone{border-radius:40px}.tx-screen{border-radius:31px;min-height:420px}}
@media(prefers-reduced-motion:reduce){.tx *{animation:none!important;transition:none!important}}
`;
