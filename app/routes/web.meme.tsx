/* MEME STORIES (lib/meme-story.ts — the owner, 2026-12-22): find a real story or type one, see it play with the cast, change any line,
 * make it. Writing is free; making it is the only thing that costs. The video is silent on purpose: the song goes on in TikTok. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { SCRIPT_STATE_INTENT, useScriptJob } from "../components/film/useScriptJob";
import type { ShouldRevalidateFunction } from "@remix-run/react";
import { Link, useFetcher, useLoaderData, useSearchParams } from "@remix-run/react";
import { SlideConfirm } from "../components/SlideConfirm";
import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "../db.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { isAdminEmail } from "../lib/admin.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { normalizeContentLang } from "../lib/content-lang";
import { MEME_CAST, MEME_FACES, MEME_IDEA_MAX, MEME_SAY_MAX, MEME_TOKENS, memeActor, memeImg, memeStoryIn, storySeconds, type MemeBeat, type MemeFace, type MemeStory } from "../lib/meme-story";
import { MEME_CSS, MemeStage } from "../components/film/MemeStage";
import { useT } from "../lib/ui-lang";

export const meta: MetaFunction = () => [{ title: "Meme Stories · EasyMode" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  return json({ canFilm: capabilitiesFor(shop.activePlan).has("creatorvideo"), free: isAdminEmail(account.email) });
};

/** the languages the caption fonts can write (Chinese has none: its stories are written in English) */
const LANGS: Record<string, string> = { en: "English", es: "Spanish", fr: "French", de: "German", hi: "Hindi", ur: "Urdu" };
/** writing is free to the member and costs us: so many an account a day (counted in this process; an operator's have no end) */
const WRITES = new Map<string, { day: string; n: number }>();
const WRITES_A_DAY = 30;

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  const lang = await readUiLang(request);
  const form = await request.formData();
  // THE STORY IS WRITTEN IN THE BACKGROUND (lib/script-jobs.server.ts — the launch must-do of 2026-12-18): the page gets a
  // ticket at once and asks after it here; no request is held open while the writer thinks.
  if (form.get("intent") === SCRIPT_STATE_INTENT) return json({ script: (await import("../lib/script-jobs.server")).scriptJobState(shop.id, form.get("id")) });
  const admin = isAdminEmail(account.email);
  if (!capabilitiesFor(shop.activePlan).has("creatorvideo")) return json({ error: tr(lang, "Pick a plan to make this.") }, { status: 403 });
  const code = normalizeContentLang(shop.contentLang);
  const written = LANGS[code] ? code : "en";
  if (form.get("intent") === "write") {
    const real = form.get("real") === "1";
    const idea = String(form.get("idea") || "").replace(/\s+/g, " ").trim().slice(0, MEME_IDEA_MAX);
    if (!real && idea.length < 8) return json({ error: tr(lang, "Tell us what it's about first.") }, { status: 400 });
    const day = new Date().toISOString().slice(0, 10), c = WRITES.get(shop.id), n = c?.day === day ? c.n : 0;
    if (n >= WRITES_A_DAY && !admin) return json({ error: tr(lang, "That's a lot of stories for one day. Come back tomorrow.") }, { status: 429 });
    WRITES.set(shop.id, { day, n: n + 1 });
    const { NoRealStory, writeMeme } = await import("../lib/meme-story.server");
    const a = memeActor(form.get("a"))?.id ?? null, b = memeActor(form.get("b"))?.id ?? null;
    const write = async (): Promise<Response> => {
      try { return json({ story: await writeMeme({ idea, real, a, b: b === a ? null : b, lang: LANGS[written] }) }); }
      catch (e) {
        if (e instanceof NoRealStory) return json({ error: tr(lang, "We couldn't find a real story with a source for that. Try another topic, or leave it blank.") });
        console.error(`[meme] ${e instanceof Error ? e.message.slice(0, 300) : e}`);
        return json({ error: tr(lang, "The story didn't come through. Try again.") });
      }
    };
    if (form.get("bg") === "1") return json({ scriptJob: (await import("../lib/script-jobs.server")).startScriptJob(shop.id, "meme", write, { error: tr(lang, "The story didn't come through. Try again.") }) });
    return write();
  }
  const story = memeStoryIn(form.get("story"));
  if (!story) return json({ error: tr(lang, "Give the story at least two lines.") }, { status: 400 });
  const making = await db.job.count({ where: { shopId: shop.id, type: "GENERATE_VIDEO_AD", status: { in: ["PENDING", "IN_PROGRESS"] }, payload: { contains: '"contentType":"meme"' } } });
  if (making >= 3) return json({ error: tr(lang, "Three are already being made. Wait for one to land in your Archive.") });
  const { refundTokens, spendTokens } = await import("../lib/tokens.server");
  const { enqueueJob } = await import("../lib/job-queue.server");
  const cost = admin ? 0 : MEME_TOKENS;
  let owed = 0, extra = 0;
  try {
    if (cost > 0) { const paid = await spendTokens(shop.id, cost); owed = cost; extra = paid.fromExtra; }
    const job = await enqueueJob(shop.id, "GENERATE_VIDEO_AD", { section: "creator", contentType: "meme", memeStory: JSON.stringify(story), memeLang: written, ...(cost > 0 ? { prePaid: true, chargedTokens: cost, chargedFromExtra: extra } : {}) });
    owed = 0;
    return json({ job });
  } catch (e) {
    if (owed > 0) { try { await refundTokens(shop.id, owed, extra); } catch { /* the owed-refund path logs inside */ } }
    if (e instanceof Error && e.name === "InsufficientTokensError") return json({ error: e.message });
    console.error("[meme] could not be queued:", e instanceof Error ? e.message : e);
    return json({ error: tr(lang, "Couldn't start the render — try again in a moment.") });
  }
};

// (asking after a story being written reloads nothing on the page — only its answer does)
export const shouldRevalidate: ShouldRevalidateFunction = ({ formData, defaultShouldRevalidate }) => (formData?.get("intent") === SCRIPT_STATE_INTENT ? false : defaultShouldRevalidate);

type Answer = { story?: MemeStory; job?: string; error?: string };
const FACE_NAME: Record<MemeFace, string> = { calm: "Calm", happy: "Happy", sad: "Sad", angry: "Angry", shocked: "Shocked" };

export default function Meme() {
  const d = useLoaderData<typeof loader>();
  const t = useT();
  // (the last step is a slide: the bill, then the thumb pulled across sends it — the owner 12-30, components/SlideConfirm)
  const [asking, setAsking] = useState(false);
  const [params] = useSearchParams();
  const [real, setReal] = useState(true);
  const [idea, setIdea] = useState("");
  const [cast, setCast] = useState<string[]>(() => (memeActor(params.get("a")) ? [params.get("a")!] : []));
  const [story, setStory] = useState<MemeStory | null>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [job, setJob] = useState("");
  const [video, setVideo] = useState("");
  const [err, setErr] = useState("");
  const writer = useScriptJob<Answer>("meme", t("We restarted while this was being written — press Start again."));
  const maker = useFetcher<Answer>();
  const writing = writer.state !== "idle", sending = maker.state !== "idle";
  const stage = useRef<HTMLDivElement>(null);
  const goTo = useCallback((i: number) => setAt(i), []);

  useEffect(() => {
    const s = writer.data?.story;
    if (!s) return;
    setStory(s); setAt(0); setPlaying(true); setJob(""); setVideo(""); setErr("");
    window.setTimeout(() => stage.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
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

  const pick = (id: string) => setCast((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-2)));
  // (an edit is another video: what was made stays in the Archive, and the button is back)
  const edit = (f: (s: MemeStory) => MemeStory) => { setStory((s) => (s ? f(s) : s)); setJob(""); setVideo(""); };
  const beat = (i: number, p: Partial<MemeBeat>) => { edit((s) => ({ ...s, beats: s.beats.map((b, k) => (k === i ? { ...b, ...p } : b)) })); setPlaying(false); setAt(i); };
  const write = () => { setErr(""); writer.submit({ intent: "write", real: real ? "1" : "0", idea, a: cast[0] || "", b: cast[1] || "" }, { method: "post" }); };
  const ready = d.canFilm && !writing && (real || idea.trim().length >= 8);
  const said = err || (!writing && writer.data?.error) || (!sending && maker.data?.error) || "";
  const nameOf = (w: MemeBeat["who"]) => (story && w ? memeActor(w === "a" ? story.a : story.b)?.name || "" : t("Action"));

  return (
    <div className="mm-meme">
      <style dangerouslySetInnerHTML={{ __html: MEME_CSS + CSS }} />
      <header className="mp-hero">
        <Link to="/web/film">‹ {t("Movie Maker")}</Link>
        <h1>{t("Meme Stories")}</h1><p>{t("Real stories, told by memes. Add a song and post it.")}</p>
        <span aria-hidden="true">{([["yuna", "calm"], ["chad", "happy"], ["granny", "calm"], ["dre", "shocked"], ["lucia", "calm"]] as const).map(([id, f]) => <img key={id} src={memeImg(id, f)} alt="" />)}</span>
      </header>
      <section className="mp-card">
        <div className="mp-tabs" role="group" aria-label={t("What happens?")}>
          <button type="button" className={real ? "on" : ""} aria-pressed={real} onClick={() => setReal(true)}><b>{t("Find a real story")}</b><small>{t("From the news, with its source")}</small></button>
          <button type="button" className={real ? "" : "on"} aria-pressed={!real} onClick={() => setReal(false)}><b>{t("Use my idea")}</b><small>{t("You type it, we write it")}</small></button>
        </div>
        <label htmlFor="mp-idea">{real ? t("About what? Leave it blank and we'll surprise you.") : t("What happens?")}</label>
        <textarea id="mp-idea" rows={4} maxLength={MEME_IDEA_MAX} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={real ? t("e.g. a kind stranger") : t("e.g. he texts his boss by mistake")} />
        <h2>{t("Who's in it")} <small>{cast.length ? cast.map((c) => memeActor(c)?.name).join(" + ") + (cast.length === 1 ? ` + ${t("one we pick")}` : "") : t("Tap two, or let us pick")}</small></h2>
        <div className="mp-cast">{MEME_CAST.map((c) => <button key={c.id} type="button" className={cast.includes(c.id) ? "on" : ""} aria-pressed={cast.includes(c.id)} onClick={() => pick(c.id)}><img src={memeImg(c.id, "calm")} alt="" loading="lazy" /><b>{c.name}</b></button>)}</div>
        <button type="button" className="mp-go" disabled={!ready} onClick={write}>{writing ? (real ? t("Looking for a good one…") : t("Writing your story")) : story ? t("Write another") : real ? t("Find my story") : t("Write my story")}<small>{d.free ? t("Free to read first") : t("Free to read first · the video is {n} tokens", { n: MEME_TOKENS })}</small></button>
        {!d.canFilm ? <p className="mp-err"><Link to="/web#plans">{t("Pick a plan to make this.")}</Link></p> : null}
        {said ? <p className="mp-err" role="alert">{said}</p> : null}
      </section>
      {story ? (
        <section className="mp-card mp-edit" ref={stage}>
          <div className="mp-see">
            {video ? <video src={video} controls autoPlay muted loop playsInline /> : <MemeStage story={story} playing={playing && !writing} at={at} onAt={goTo} />}
            {!video ? <button type="button" className="mp-play" onClick={() => { if (!playing) setAt(0); setPlaying(!playing); }}>{playing ? t("Pause") : t("Play it")} · {t("{n} seconds", { n: Math.round(storySeconds(story)) })}</button> : null}
          </div>
          <div className="mp-lines">
            <h2>{story.title}</h2>
            {story.source ? <p className="mp-src">✓ {t("True story, from")} <a href={story.source.url} target="_blank" rel="noreferrer nofollow">{story.source.name}</a></p> : null}
            <ol>{story.beats.map((b, i) => (
              <li key={i} className={at === i ? "on" : ""}>
                <button type="button" className="mp-who" onClick={() => beat(i, { who: b.who === "a" ? "b" : b.who === "b" ? "" : "a" })} aria-label={t("Who says it: {name}. Tap to change", { name: nameOf(b.who) })}>
                  {b.who ? <img src={memeImg(b.who === "a" ? story.a : story.b, b.face)} alt="" /> : <i aria-hidden="true">✱</i>}<small>{nameOf(b.who)}</small></button>
                <div>
                  <input type="text" value={b.say} maxLength={MEME_SAY_MAX} dir="auto" aria-label={t("Line {n}", { n: i + 1 })} onFocus={() => { setPlaying(false); setAt(i); }} onChange={(e) => beat(i, { say: e.target.value })} />
                  {b.who && at === i && !playing ? <div className="mp-faces" role="group" aria-label={t("Face")}>{MEME_FACES.map((f) => <button key={f} type="button" className={b.face === f ? "on" : ""} aria-pressed={b.face === f} onClick={() => beat(i, { face: f })}>{t(FACE_NAME[f])}</button>)}</div> : null}
                </div>
                <button type="button" className="mp-x" disabled={story.beats.length <= 3} onClick={() => { edit((s) => ({ ...s, beats: s.beats.filter((_, k) => k !== i) })); setAt(0); }} aria-label={t("Remove this line")}>×</button>
              </li>))}</ol>
            {video ? (<>
              <a className="mp-go" href={video} download={`${story.title.replace(/[^\p{L}\p{N} ]+/gu, "").trim() || "meme-story"}.mp4`}>{t("Download")}<small>{t("It has no sound on purpose")}</small></a>
              <div className="mp-song"><b>♫ {t("Now add the song")}</b><span>{t("Start a post in TikTok or Instagram, tap Add sound, and search “Memory Reboot”, or any song you like. Adding it there keeps your post from being muted.")}</span></div>
            </>) : job ? <p className="mp-wait" role="status"><i aria-hidden="true" />{t("Making it. About two minutes. It lands in your Archive too.")}</p>
              : <button type="button" className="mp-go" disabled={sending || !d.canFilm} onClick={() => setAsking(true)}>{sending ? t("Sending…") : t("Make my video")}<small>{d.free ? t("Free for you") : t("{n} tokens", { n: MEME_TOKENS })}</small></button>}
              <SlideConfirm open={asking} title={t("Make this video?")} tokens={d.free ? 0 : MEME_TOKENS} rows={[{ label: t("Video"), value: story.title }]} onClose={() => setAsking(false)} onConfirm={() => { setAsking(false); maker.submit({ intent: "make", story: JSON.stringify(story) }, { method: "post" }); }} />
          </div>
        </section>
      ) : null}
    </div>
  );
}

const CSS = `
.mm-meme{max-width:1080px;margin:0 auto;color:#14201A;display:grid;gap:18px}.mm-meme>*{min-width:0}.mm-meme button{font-family:inherit;cursor:pointer}
.mm-meme :is(button,input,textarea,a):focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.mp-hero{position:relative;overflow:hidden;min-height:230px;padding:22px clamp(18px,3vw,36px);border-radius:28px;background:radial-gradient(60% 90% at 78% 0,#3E6B55,transparent),linear-gradient(100deg,#10261B,#14201A);color:#fff;box-shadow:0 0 0 1.5px rgba(201,154,46,.6)}
.mp-hero>a{position:relative;z-index:2;display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:99px;background:rgba(255,255,255,.94);color:#0C7A46;font:700 13.5px Inter,sans-serif;text-decoration:none}
.mp-hero h1{position:relative;z-index:2;margin:16px 0 0;font:800 clamp(34px,5vw,58px)/1.02 Poppins,sans-serif;letter-spacing:-.03em;color:#fff}.mp-hero p{position:relative;z-index:2;max-width:300px;margin:8px 0 0;font:500 15px/1.45 Inter,sans-serif;color:#D9F0E2}
.mp-hero>span{position:absolute;inset-inline-end:0;bottom:0;display:flex;height:100%;align-items:flex-end}.mp-hero>span img{height:108%;width:auto;margin-inline-start:-92px;margin-bottom:-3%}
.mp-card{min-width:0;padding:22px;border-radius:26px;background:#FEFDF9;box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -28px rgba(60,40,10,.45)}
.mp-card h2{margin:20px 0 10px;font:800 17px Poppins,sans-serif}.mp-card h2 small{font:600 13.5px Inter,sans-serif;color:#0A5F38}
.mp-tabs{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mp-tabs button{min-height:64px;padding:11px 14px;border:0;border-radius:17px;background:#fff;color:#14201A;text-align:start;box-shadow:0 0 0 1.5px #C9D3CC}.mp-tabs b{display:block;font:800 15.5px Poppins,sans-serif}.mp-tabs small{font:500 12.5px Inter,sans-serif;color:#4A554E}
.mp-tabs .on{background:#0C7A46;color:#fff;box-shadow:none}.mp-tabs .on small{color:#D9F0E2}
.mp-card>label{display:block;margin:18px 0 8px;font:700 14.5px Poppins,sans-serif}.mp-card textarea{display:block;width:100%;box-sizing:border-box;padding:13px;border:1.5px solid #AFBBB3;border-radius:14px;background:#fff;font:500 16px/1.45 Inter,sans-serif;color:#14201A;resize:vertical}
.mp-cast{display:flex;gap:9px;overflow-x:auto;scrollbar-width:none;margin:0 -22px;padding:4px 22px 8px}.mp-cast button{flex:none;width:96px;padding:0 0 8px;overflow:hidden;border:0;border-radius:16px;background:linear-gradient(#DCE9DF 70%,#fff 70%);box-shadow:0 0 0 1.5px #D7DCCB;color:#14201A}.mp-cast .on{background:linear-gradient(#BFE3CC 70%,#0C7A46 70%);box-shadow:0 0 0 3px #0C7A46;color:#fff}
.mp-cast img{display:block;width:100%;aspect-ratio:1/1.1;object-fit:cover;object-position:50% 0}.mp-cast b{display:block;margin-top:6px;font:700 12.5px Poppins,sans-serif;white-space:nowrap}
@media(min-width:900px){.mp-cast{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));overflow:visible}.mp-cast button{width:auto}.mp-cast b{font-size:11px;overflow:hidden;text-overflow:ellipsis}}
.mp-go{display:block;box-sizing:border-box;width:100%;min-height:64px;margin-top:16px;padding:12px;border:0;border-radius:18px;background:#0C7A46;color:#fff;text-align:center;text-decoration:none;font:800 18px Poppins,sans-serif!important;box-shadow:0 14px 22px -14px rgba(12,122,70,.9)}.mp-go:hover{color:#fff;background:#0A6A3D}.mp-go small{display:block;margin-top:2px;font:600 13px Inter,sans-serif;color:#D9F0E2}.mp-go:disabled{background:#6E8578;box-shadow:none;cursor:default}
.mp-err{margin:12px 0 0;padding:11px 14px;border-radius:13px;background:#FDECEA;color:#8E1F17;font:600 13.5px Inter,sans-serif}
.mp-edit{display:grid;grid-template-columns:minmax(220px,300px) minmax(0,1fr);gap:26px;align-items:start;scroll-margin-top:12px}.mp-see{position:sticky;top:14px;container-type:inline-size}.mp-see video{display:block;width:100%;aspect-ratio:9/16;border-radius:26px;background:#000}
.mp-play{display:block;width:100%;min-height:44px;margin-top:14px;border:0;border-radius:99px;background:#EAF4EC;color:#0A5F38;font:700 14px Inter,sans-serif}
.mp-lines h2{margin:0;font-size:22px}.mp-src{margin:4px 0 0;font:600 13.5px/1.4 Inter,sans-serif;color:#0A5F38}.mp-src a{color:#0A5F38}
.mp-lines ol{display:grid;gap:8px;margin:14px 0 0;padding:0;list-style:none}.mp-lines li{display:grid;grid-template-columns:62px minmax(0,1fr) 40px;gap:9px;align-items:center;padding:7px;border-radius:16px;background:#fff;box-shadow:0 0 0 1px #D7DCCB}.mp-lines li.on{box-shadow:0 0 0 2px #0C7A46;background:#F5FBF7}
.mp-who{padding:0;border:0;background:none;color:#14201A;text-align:center}.mp-who img,.mp-who i{display:grid;place-items:center;width:50px;height:46px;margin:0 auto;border-radius:12px;background:#DCE9DF;object-fit:cover;object-position:50% 12%;font:normal 800 18px Poppins,sans-serif;color:#7D5C12}.mp-who small{display:block;margin-top:2px;overflow:hidden;font:600 11px Inter,sans-serif;white-space:nowrap;text-overflow:ellipsis}
.mp-lines input{width:100%;box-sizing:border-box;min-height:44px;padding:0 11px;border:1.5px solid transparent;border-radius:11px;background:transparent;font:600 16px Inter,sans-serif;color:#14201A}.mp-lines .on input,.mp-lines input:hover{border-color:#AFBBB3;background:#fff}
.mp-faces{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}.mp-faces button{min-height:36px;padding:0 11px;border:0;border-radius:99px;background:#fff;box-shadow:0 0 0 1.5px #C9D3CC;font:700 12.5px Inter,sans-serif;color:#14201A}.mp-faces .on{background:#0C7A46;color:#fff;box-shadow:none}
.mp-x{width:40px;height:44px;border:0;border-radius:11px;background:none;color:#6B756E;font-size:22px}.mp-x:disabled{opacity:.3}
.mp-song{margin-top:12px;padding:14px 16px;border-radius:16px;background:#FFF8E3;color:#3B3322}.mp-song b{display:block;font:800 15px Poppins,sans-serif;color:#5E450D}.mp-song span{display:block;margin-top:4px;font:500 14px/1.5 Inter,sans-serif}
.mp-wait{display:flex;align-items:center;gap:11px;margin:16px 0 0;padding:16px;border-radius:16px;background:#FFF8E3;font:700 14.5px/1.4 Inter,sans-serif;color:#5E450D}.mp-wait i{flex:none;width:22px;height:22px;border-radius:50%;border:3px solid #EAD9A5;border-top-color:#C99A2E;animation:mp-r .9s linear infinite}@keyframes mp-r{to{transform:rotate(1turn)}}
@media(max-width:760px){.mp-hero{min-height:350px}.mp-hero>span{height:50%;inset-inline:0;justify-content:center}.mp-hero>span img{height:112%;margin-inline-start:-64px}.mp-hero>span img:first-child{margin-inline-start:0}.mp-card{padding:18px 16px}.mp-cast{margin:0 -16px;padding-inline:16px}.mp-edit{grid-template-columns:minmax(0,1fr)}.mp-see{position:relative;top:0;width:min(250px,74%);margin:0 auto}}
@media(prefers-reduced-motion:reduce){.mm-meme *{animation:none!important}}
`;
