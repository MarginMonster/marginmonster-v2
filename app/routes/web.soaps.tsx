/* SOAPS (lib/soap-story.ts — the owner, 2026-12-23): food or animals, who is in it, a scandal of theirs or one of ours, every line and shot
 * changed if they like, the episode FILMED, and the next one from where it stopped. Writing is free; making it is the only thing that costs. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { Link, useFetcher, useLoaderData } from "@remix-run/react";
import { useEffect, useRef, useState } from "react";
import { db } from "../db.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { isAdminEmail } from "../lib/admin.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { normalizeContentLang } from "../lib/content-lang";
import { SOAP_CAST, SOAP_CAST_MAX, SOAP_FOODS, SOAP_KINDS, SOAP_IDEA_MAX, SOAP_IDEAS, SOAP_LENGTHS, SOAP_PLACE_MAX, SOAP_SAY_MAX, SOAP_SEE_MAX, SOAP_SHOTS_MIN, soapActor, soapCastOf, soapImg, soapLengthOf, soapStoryIn, soapTokens, soapTraits, soapWords, soapWordsMax, soapWorld, type SoapLength, type SoapShot, type SoapStory, type SoapWorld } from "../lib/soap-story";
import { useT } from "../lib/ui-lang";

export const meta: MetaFunction = () => [{ title: "Soaps · EasyMode" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  // (?with=… — tapped on the cast page)
  const own = await (await import("../lib/soap-story.server")).ownSoapActors(shop.id);
  return json({ own, food: new URL(request.url).searchParams.get("world") === "food", first: soapActor(new URL(request.url).searchParams.get("with"), own)?.id || "", canFilm: capabilitiesFor(shop.activePlan).has("creatorvideo"), free: isAdminEmail(account.email) });
};

/** the languages both the acting and the lettering have (any other shop's are written in English) */
const LANGS: Record<string, string> = { en: "English", es: "Spanish", fr: "French", de: "German", hi: "Hindi" };
/** writing is free to the member and costs us: so many an account a day (counted in this process; an operator's have no end) */
const WRITES = new Map<string, { day: string; n: number }>();
const WRITES_A_DAY = 40;

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  const lang = await readUiLang(request);
  const form = await request.formData();
  const admin = isAdminEmail(account.email);
  if (!capabilitiesFor(shop.activePlan).has("creatorvideo")) return json({ error: tr(lang, "Pick a plan to make this.") }, { status: 403 });
  // (their own creatures are read off the account, never off the form)
  const own = await (await import("../lib/soap-story.server")).ownSoapActors(shop.id);
  if (form.get("intent") === "write") {
    const day = new Date().toISOString().slice(0, 10), c = WRITES.get(shop.id), n = c?.day === day ? c.n : 0;
    if (n >= WRITES_A_DAY && !admin) return json({ error: tr(lang, "That's a lot of stories for one day. Come back tomorrow.") }, { status: 429 });
    WRITES.set(shop.id, { day, n: n + 1 });
    const { writeSoap } = await import("../lib/soap-story.server");
    const after = form.get("after") ? soapStoryIn(form.get("after"), own) : null;
    const cast = String(form.get("cast") || "").split(",").filter((id) => soapActor(id, own)).slice(0, SOAP_CAST_MAX);
    try { return json({ story: await writeSoap({ world: after?.world ?? soapWorld(form.get("world")), idea: String(form.get("idea") || "").slice(0, SOAP_IDEA_MAX), cast, seconds: after?.seconds ?? soapLengthOf(form.get("seconds")), lang: LANGS[normalizeContentLang(shop.contentLang)] || "English", after, own }) }); }
    catch (e) {
      console.error(`[soap] ${e instanceof Error ? e.message.slice(0, 300) : e}`);
      return json({ error: tr(lang, "The story didn't come through. Try again.") });
    }
  }
  const story = soapStoryIn(form.get("story"), own);
  if (!story) return json({ error: tr(lang, "Every shot needs something to see.") }, { status: 400 });
  const making = await db.job.count({ where: { shopId: shop.id, type: "GENERATE_VIDEO_AD", status: { in: ["PENDING", "IN_PROGRESS"] }, payload: { contains: '"contentType":"soap"' } } });
  if (making >= 3) return json({ error: tr(lang, "Three are already being made. Wait for one to land in your Archive.") });
  const { refundTokens, spendTokens } = await import("../lib/tokens.server");
  const { enqueueJob } = await import("../lib/job-queue.server");
  const cost = admin ? 0 : soapTokens(story.seconds);
  let owed = 0, extra = 0;
  try {
    if (cost > 0) { const paid = await spendTokens(shop.id, cost); owed = cost; extra = paid.fromExtra; }
    const job = await enqueueJob(shop.id, "GENERATE_VIDEO_AD", { section: "creator", contentType: "soap", soapStory: JSON.stringify(story), ...(cost > 0 ? { prePaid: true, chargedTokens: cost, chargedFromExtra: extra } : {}) });
    owed = 0;
    return json({ job });
  } catch (e) {
    if (owed > 0) { try { await refundTokens(shop.id, owed, extra); } catch { /* the owed-refund path logs inside */ } }
    if (e instanceof Error && e.name === "InsufficientTokensError") return json({ error: e.message });
    console.error("[soap] could not be queued:", e instanceof Error ? e.message : e);
    return json({ error: tr(lang, "Couldn't start the render — try again in a moment.") });
  }
};

type Answer = { story?: SoapStory; job?: string; error?: string };

export default function Soaps() {
  const d = useLoaderData<typeof loader>();
  const t = useT();
  const [world, setWorld] = useState<SoapWorld>(soapActor(d.first, d.own)?.world || (d.food ? "food" : "animals"));
  const [kind, setKind] = useState<string>(soapActor(d.first, d.own)?.kind || (d.food ? SOAP_FOODS[0] : SOAP_KINDS[0]));
  const [cast, setCast] = useState<string[]>(d.first ? [d.first] : []);
  const [secs, setSecs] = useState<SoapLength>(15);
  const [idea, setIdea] = useState("");
  const [story, setStory] = useState<SoapStory | null>(null);
  const [job, setJob] = useState("");
  const [video, setVideo] = useState("");
  const [err, setErr] = useState("");
  const writer = useFetcher<Answer>();
  const maker = useFetcher<Answer>();
  const writing = writer.state !== "idle", sending = maker.state !== "idle";
  const script = useRef<HTMLElement>(null);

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
  const edit = (f: (s: SoapStory) => SoapStory) => { setStory((s) => (s ? f(s) : s)); setJob(""); setVideo(""); };
  const shot = (i: number, p: Partial<SoapShot>) => edit((s) => ({ ...s, shots: s.shots.map((x, k) => (k === i ? { ...x, ...p } : x)) }));
  const write = (after?: SoapStory) => { setErr(""); writer.submit({ intent: "write", world, seconds: String(after?.seconds ?? secs), idea: after ? "" : idea, cast: after ? "" : cast.join(","), ...(after ? { after: JSON.stringify(after) } : {}) }, { method: "post" }); };
  const said = err || (!writing && writer.data?.error) || (!sending && maker.data?.error) || "";
  const inIt = story ? soapCastOf(story, d.own) : [];
  const shelf = kind === "Yours" ? d.own : SOAP_CAST.filter((a) => a.world === world && a.kind === kind);
  const over = story ? soapWords(story) - soapWordsMax(story.seconds) : 0;
  const ready = !!story && over <= 0 && !!story.place.trim() && story.shots.every((s) => s.see.trim() && (!s.by || s.say.trim())) && story.shots.some((s) => s.by);

  return (
    <div className="so">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section className="so-top">
        <div className="so-form">
          <Link to="/web/film" className="so-back">‹ {t("Movie Maker")}</Link>
          <h1>{t("Soaps")}</h1><p className="so-lead">{t("Betrayal, secrets and revenge, played by cats, lions or toast.")}</p>
          <div className="so-worlds" role="group" aria-label={t("Who plays it?")}>{([["animals", t("Animals")], ["food", t("Food")]] as [SoapWorld, string][]).map(([k, n]) => <button key={k} type="button" className={world === k ? "on" : ""} aria-pressed={world === k} onClick={() => { if (k !== world) { setWorld(k); setCast([]); setIdea(""); setKind(k === "food" ? SOAP_FOODS[0] : SOAP_KINDS[0]); } }}>{n}</button>)}</div>
          <b className="so-h">{t("Who's in it?")}<small>{t("Pick up to 3, or leave it to us.")}</small></b>
          {cast.length ? <div className="so-picked">{cast.map((id) => soapActor(id, d.own)).map((a) => a ? <button key={a.id} type="button" onClick={() => setCast((c) => c.filter((x) => x !== a.id))} aria-label={t("Remove {name}", { name: a.name })}><img src={soapImg(a)} alt="" /><span>{a.name}</span><i aria-hidden="true">×</i></button> : null)}</div> : null}
          {<div className="so-kinds" role="group" aria-label={world === "food" ? t("Which food?") : t("Which animal?")}>{(world === "food" ? SOAP_FOODS : [...SOAP_KINDS, "Yours"]).map((k) => <button key={k} type="button" className={kind === k ? "on" : ""} aria-pressed={kind === k} onClick={() => setKind(k)}>{t(k)}</button>)}</div>}
          <div className="so-cast">{shelf.map((a) => { const on = cast.includes(a.id); return <button key={a.id} type="button" className={on ? "on" : ""} aria-pressed={on} disabled={!on && cast.length >= SOAP_CAST_MAX} onClick={() => setCast((c) => (on ? c.filter((x) => x !== a.id) : [...c, a.id]))}><img src={soapImg(a)} alt="" width={180} height={240} loading="lazy" /><b>{a.name}</b><span>{soapTraits(a, t)}</span></button>; })}
            {world === "animals" ? <Link className="so-new" to="/web/presenters?forge=1&kind=monster"><i aria-hidden="true">+</i><b>{t("Create your own")}</b><span>{t("Any animal you can describe")}</span></Link> : null}</div>
          <label htmlFor="so-idea">{t("What happens?")}<small>{t("Say it your way. We follow it.")}</small></label>
          <textarea id="so-idea" rows={4} maxLength={SOAP_IDEA_MAX} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={t("Leave it blank and we'll surprise you.")} />
          <div className="so-ideas">{SOAP_IDEAS[world].map((x) => <button key={x} type="button" onClick={() => setIdea(t(x))}>{t(x)}</button>)}</div>
          <b className="so-h">{t("How long?")}</b>
          <div className="so-worlds is-len" role="group" aria-label={t("How long?")}>{SOAP_LENGTHS.map((n) => <button key={n} type="button" className={secs === n ? "on" : ""} aria-pressed={secs === n} onClick={() => setSecs(n)}>{t("{n} seconds", { n })}<small>{d.free ? t("Free for you") : t("{n} tokens", { n: soapTokens(n) })}</small></button>)}</div>
          <button type="button" className="so-go" disabled={!d.canFilm || writing} onClick={() => write()}>{writing ? t("Stirring up trouble…") : story ? t("Write another") : t("Write my episode")}<small>{t("Free to read first")}</small></button>
          {!d.canFilm ? <p className="so-err"><Link to="/web#plans">{t("Pick a plan to make this.")}</Link></p> : null}
          {said ? <p className="so-err" role="alert">{said}</p> : null}
        </div>
        <video className="so-demo" src="/soaps/demo.mp4?v=1" poster="/soaps/demo.jpg?v=1" autoPlay muted loop playsInline controls aria-label={t("An example")} />
      </section>
      {story ? (
        <section className="so-script" ref={script}>
          <h2>{story.title}</h2><p className="so-ep">{t("Episode {n}", { n: story.episode })} · {t("{n} seconds", { n: story.seconds })}</p>
          <label className="so-place"><span>{t("Where it happens")}</span><textarea rows={2} value={story.place} maxLength={SOAP_PLACE_MAX} onChange={(e) => edit((s) => ({ ...s, place: e.target.value }))} /></label>
          <div className={video ? "so-two" : ""}>
            <ol>{story.shots.map((s, i) => (
              <li key={i}><i aria-hidden="true">{i + 1}</i><div>
                {s.where !== undefined ? <label className="so-cut"><span>{t("Cuts to")}</span><textarea rows={1} value={s.where} maxLength={SOAP_PLACE_MAX} onChange={(e) => shot(i, { where: e.target.value })} /></label> : null}
                <div className="so-in" role="group" aria-label={t("Who speaks?")}>{inIt.map((a) => { const on = s.by === a.id; return <button key={a.id} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => shot(i, on ? { by: "", say: "" } : { by: a.id, cast: s.cast.includes(a.id) ? s.cast : [...s.cast, a.id] })}><img src={soapImg(a)} alt="" /><span>{a.name}</span></button>; })}</div>
                {s.by ? <textarea rows={2} value={s.say} maxLength={SOAP_SAY_MAX} dir="auto" aria-label={t("Line {n}", { n: i + 1 })} onChange={(e) => shot(i, { say: e.target.value })} /> : <p className="so-quiet">{t("Nobody speaks. Tap a face to give them a line.")}</p>}
                <label><span>{t("What we see")}</span><textarea rows={3} value={s.see} maxLength={SOAP_SEE_MAX} onChange={(e) => shot(i, { see: e.target.value })} /></label></div>
                <button type="button" className="so-x" disabled={story.shots.length <= SOAP_SHOTS_MIN} onClick={() => edit((x) => ({ ...x, shots: x.shots.filter((_, k) => k !== i) }))} aria-label={t("Remove this shot")}>×</button></li>))}</ol>
            {video ? <video src={video} controls autoPlay loop playsInline /> : null}
          </div>
          {over > 0 ? <p className="so-err" role="alert">{t("Too much talking for {n} seconds. Cut about {w} words.", { n: story.seconds, w: over })}</p> : null}
          {video ? <div className="so-done"><button type="button" className="so-go" disabled={writing} onClick={() => write(story)}>{writing ? t("Stirring up trouble…") : t("Next episode")}<small>{t("Picks up where this one stopped")}</small></button><a className="so-go is-2" href={video} download={`${story.title.replace(/[^\p{L}\p{N} ]+/gu, "").trim() || "soap"}-${story.episode}.mp4`}>{t("Download")}<small>{t("It's in your Archive too")}</small></a></div>
            : job ? <p className="so-wait" role="status"><i aria-hidden="true" />{t("Filming it. About ten minutes. It lands in your Archive too.")}</p>
              : <button type="button" className="so-go" disabled={sending || !ready || !d.canFilm} onClick={() => maker.submit({ intent: "make", story: JSON.stringify(story) }, { method: "post" })}>{sending ? t("Sending…") : t("Make my episode")}<small>{d.free ? t("Free for you") : t("{n} tokens", { n: soapTokens(story.seconds) })}</small></button>}
        </section>
      ) : null}
    </div>
  );
}

const CSS = `
.so{max-width:1080px;margin:0 auto;display:grid;gap:18px;color:#14201A}.so>*{min-width:0}.so button{font-family:inherit;cursor:pointer}
.so :is(button,textarea,a):focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.so-top{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,310px);gap:28px;align-items:start;padding:24px;border-radius:28px;background:#FEFDF9;box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -28px rgba(60,40,10,.45)}.so-form{min-width:0}
.so-back{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:99px;background:#EAF4EC;color:#0A5F38;font:700 13.5px Inter,sans-serif;text-decoration:none}
.so h1{margin:14px 0 0;font:800 clamp(34px,5vw,56px)/1.03 Poppins,sans-serif;letter-spacing:-.03em}.so-lead{margin:6px 0 0;font:500 15.5px/1.45 Inter,sans-serif;color:#4A554E}
.so-worlds{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:16px;padding:4px;border-radius:16px;background:#E8EDE5}.so-worlds button{min-height:46px;border:0;border-radius:13px;background:none;color:#14201A;font:700 15.5px Poppins,sans-serif}.so-worlds .on{background:#0C7A46;color:#fff}.so-worlds.is-len{margin-top:0}.so-worlds small{display:block;font:600 12.5px Inter,sans-serif;color:#4A554E}.so-worlds .on small{color:#D9F0E2}
.so-form>label small{margin-inline-start:8px;font:500 13px Inter,sans-serif;color:#5A655E}.so-form>label,.so-h{display:block;margin:18px 0 8px;font:700 14.5px Poppins,sans-serif}.so-h small{margin-inline-start:8px;font:500 13px Inter,sans-serif;color:#5A655E}.so textarea{display:block;width:100%;box-sizing:border-box;padding:12px 13px;border:1.5px solid #AFBBB3;border-radius:14px;background:#fff;font:500 16px/1.45 Inter,sans-serif;color:#14201A;resize:vertical}
.so-cast{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px}.so-cast button{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;min-width:0;padding:0 0 9px;border:0;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 0 0 1.5px #D7DCCB;color:#14201A;text-align:center}.so-cast .on{box-shadow:0 0 0 3px #0C7A46;background:#F1F9F3}.so-cast button:disabled{opacity:.45;cursor:default}
.so-cast img{display:block;width:100%;height:auto;aspect-ratio:3/4;object-fit:cover}.so-cast b{display:block;margin-top:7px;padding:0 4px;font:700 13.5px/1.2 Poppins,sans-serif}.so-cast span{display:block;margin-top:2px;padding:0 5px;font:500 12px/1.25 Inter,sans-serif;color:#5A655E}
.so-kinds{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:11px}.so-kinds button{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:99px;background:#EDEFEA;color:#14201A;font:600 13.5px Inter,sans-serif}.so-kinds .on{background:#0C7A46;color:#fff}
.so-picked{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:11px}.so-picked button{display:flex;align-items:center;gap:8px;min-height:44px;padding:3px 13px 3px 3px;border:0;border-radius:99px;background:#0C7A46;color:#fff;font:700 14px Poppins,sans-serif}.so-picked img{width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:50% 6%;background:#fff}.so-picked i{font:normal 700 18px/1 Inter,sans-serif}
.so-new{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:150px;padding:10px 6px;border:2px dashed #8FB39C;border-radius:16px;background:#F4FAF5;color:#0A5F38;text-align:center;text-decoration:none}.so-new:hover{color:#0A5F38;background:#EAF4EC}.so-new i{font:normal 400 38px/1 Poppins,sans-serif}
.so-ideas{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}.so-ideas button{min-height:38px;padding:6px 13px;border:0;border-radius:19px;background:#EAF4EC;color:#0A5F38;font:600 13px/1.25 Inter,sans-serif;text-align:start}
.so-demo{position:sticky;top:12px;display:block;width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:24px;background:#000;box-shadow:0 0 0 6px #14201A,0 26px 40px -26px rgba(20,32,26,.8)}
.so-go{display:block;box-sizing:border-box;width:100%;min-height:64px;margin-top:18px;padding:12px;border:0;border-radius:18px;background:#0C7A46;color:#fff;text-align:center;text-decoration:none;font:800 18px Poppins,sans-serif!important;box-shadow:0 14px 22px -14px rgba(12,122,70,.9)}.so-go:hover{color:#fff;background:#0A6A3D}.so-go small{display:block;margin-top:2px;font:600 13px Inter,sans-serif;color:#D9F0E2}.so-go:disabled{background:#6E8578;box-shadow:none;cursor:default}
.so-go.is-2{background:#fff;color:#0A5F38;box-shadow:0 0 0 2px #0C7A46}.so-go.is-2 small{color:#4A554E}.so-done{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.so-err{margin:12px 0 0;padding:11px 14px;border-radius:13px;background:#FDECEA;color:#8E1F17;font:600 13.5px Inter,sans-serif}
.so-script{padding:24px;border-radius:28px;background:#FEFDF9;box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -28px rgba(60,40,10,.45);scroll-margin-top:12px}.so-script h2{margin:0;font:800 24px/1.2 Poppins,sans-serif}.so-ep{margin:4px 0 0;font:600 13.5px/1.4 Inter,sans-serif;color:#0A5F38}
.so-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,300px);gap:24px;align-items:start}.so-two>video{position:sticky;top:12px;display:block;width:100%;margin-top:14px;aspect-ratio:9/16;border-radius:24px;background:#000}
.so-script ol{display:grid;gap:10px;margin:14px 0 0;padding:0;list-style:none}.so-script li{display:grid;grid-template-columns:34px minmax(0,1fr) 40px;gap:10px;align-items:start;padding:12px;border-radius:18px;background:#fff;box-shadow:0 0 0 1px #D7DCCB}
.so-script li>i{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#14201A;color:#fff;font:normal 800 15px Poppins,sans-serif}.so-x{width:40px;height:44px;border:0;background:none;color:#6B756E;font-size:22px}.so-x:disabled{opacity:.3}
.so-script li textarea{font-weight:600}.so-script li label{display:block;margin-top:8px}.so-script li label span{display:block;margin-bottom:4px;font:600 12.5px Inter,sans-serif;color:#7D5C12}.so-script li label textarea{font-weight:500;font-size:15px;background:#FFFBEF;border-color:#E2D4A8}
.so-in{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:9px}.so-in button{display:flex;align-items:center;gap:7px;min-height:44px;padding:3px 13px 3px 3px;border:0;border-radius:99px;background:#EDEFEA;color:#4A554E;font:700 13.5px Poppins,sans-serif}.so-in .on{background:#0C7A46;color:#fff}.so-in img{display:block;width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:50% 6%;background:#fff}.so-script li .so-cut{margin:0 0 9px}.so-quiet{margin:0;padding:11px 13px;border-radius:14px;background:#F3F5F0;font:500 14px/1.4 Inter,sans-serif;color:#4A554E}
.so-place{display:block;margin-top:14px}.so-place span{display:block;margin-bottom:5px;font:600 12.5px Inter,sans-serif;color:#7D5C12}
.so-wait{display:flex;align-items:center;gap:11px;margin:16px 0 0;padding:16px;border-radius:16px;background:#FFF8E3;font:700 14.5px/1.4 Inter,sans-serif;color:#5E450D}.so-wait i{flex:none;width:22px;height:22px;border-radius:50%;border:3px solid #EAD9A5;border-top-color:#C99A2E;animation:so-r .9s linear infinite}@keyframes so-r{to{transform:rotate(1turn)}}
@media(max-width:760px){.so-top{grid-template-columns:minmax(0,1fr);padding:18px 16px}.so-demo{position:static;order:-1;width:min(210px,62%);margin:0 auto}.so-script{padding:18px 14px}.so-two{grid-template-columns:minmax(0,1fr)}.so-two>video{position:static;order:-1;width:min(260px,80%);margin:14px auto 0}
.so-kinds{flex-wrap:nowrap;overflow:auto hidden;margin:0 -16px 11px;padding:0 16px 4px}.so-cast{grid-template-columns:repeat(3,minmax(0,1fr))}.so-cast img{aspect-ratio:3/4;object-position:50% 0}}
@media(prefers-reduced-motion:reduce){.so *{animation:none!important}}
`;
