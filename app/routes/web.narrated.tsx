/* NARRATED — its own page (the owner, 2026-12-22: "narrated can get its own dedicated neutral flow … Documentary, Informational facts
 * compilations … We can really do something special with this"; "Token charges per second with an 'Up to X length' … on the covers";
 * of the mock-up: "Do it all").
 *
 * TWO SHELVES of covers (narrated-formats.ts): TRUE formats, whose facts are looked up and shown WITH THEIR SOURCES before a word is
 * written, and STORIES made up from the member's idea. A cover opens its panel: the topic, who tells it, the length, the shape. "Write
 * my script" hands all of it to the film page in this tab (packTell), which opens on the script being written. NOTHING IS SPENT here. */
import { json, type ActionFunctionArgs, type LinksFunction, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { SCRIPT_STATE_INTENT, useScriptJob } from "../components/film/useScriptJob";
import type { ShouldRevalidateFunction } from "@remix-run/react";
import { Link, useFetcher, useLoaderData, useNavigate, useSearchParams } from "@remix-run/react";
import { useEffect, useRef, useState } from "react";
import { requireWebIdentity } from "../lib/web-auth.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { isAdminEmail } from "../lib/admin.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { normalizeContentLang } from "../lib/content-lang";
import { NARRATOR_VOICES, characterVoiceSample } from "../lib/character-voices";
import { CAPTION_STYLES, type CaptionStyle } from "../lib/narrated-core";
import { filmPricedFrom, filmQuote, toldPerFor, toldScenesFor, toldSecondStops } from "../lib/film-length";
import { STORY_MOODS, TELL_ENGINES, TELL_FORMATS, TELL_HANDOFF_KEY, factsIn, packTell, tellFormat, type Fact, tellQuick } from "../lib/narrated-formats";
import { TELL_COVER_CSS, TELL_FONTS, TellCover } from "../components/film/TellCovers";
import { LangChips } from "../components/LangChips";
import { useT } from "../lib/ui-lang";

export const meta: MetaFunction = () => [{ title: "Narrated · EasyMode" }];
export const links: LinksFunction = () => [{ rel: "stylesheet", href: TELL_FONTS }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop } = await requireWebIdentity(request);
  const { storyMotionOn } = await import("../lib/story-motion.server");
  return json({ canFilm: capabilitiesFor(shop.activePlan).has("creatorvideo"), priced: filmPricedFrom(process.env.FILM_PRICED), moves: storyMotionOn(), lang: normalizeContentLang(shop.contentLang) });
};

/** looking things up costs us and is free to the member: so many an account a day (counted in this process; an operator's have no end) */
const LOOKS = new Map<string, { day: string; n: number }>();
const LOOKS_A_DAY = 25;
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  const lang = await readUiLang(request);
  const form = await request.formData();
  // THE LOOK-UP RUNS IN THE BACKGROUND (lib/script-jobs.server.ts — the launch must-do of 2026-12-18): the page gets a
  // ticket at once and asks after it here; no request is held open while sources are read.
  if (form.get("intent") === SCRIPT_STATE_INTENT) return json({ script: (await import("../lib/script-jobs.server")).scriptJobState(shop.id, form.get("id")) });
  const f = tellFormat(form.get("format"));
  const idea = String(form.get("idea") || "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (!f?.truth || idea.length < 4) return json({ error: tr(lang, "Tell us what it's about first.") }, { status: 400 });
  if (!capabilitiesFor(shop.activePlan).has("creatorvideo")) return json({ error: tr(lang, "Pick a plan to make this.") }, { status: 403 });
  const day = new Date().toISOString().slice(0, 10);
  const c = LOOKS.get(shop.id);
  const n = c?.day === day ? c.n : 0;
  if (n >= LOOKS_A_DAY && !isAdminEmail(account.email)) return json({ error: tr(lang, "That's a lot of looking up for one day. Come back tomorrow.") }, { status: 429 });
  LOOKS.set(shop.id, { day, n: n + 1 });
  const { NoFacts, findFacts } = await import("../lib/story-facts.server");
  const find = async (): Promise<Response> => {
    try {
      return json({ facts: await findFacts({ format: f.key, idea, secs: Math.max(8, Math.min(300, Number(form.get("secs")) || 30)) }), idea });
    } catch (e) {
      if (e instanceof NoFacts) return json({ error: tr(lang, "We couldn't find enough facts with a source for that. Try a more specific topic.") });
      console.error(`[facts] ${e instanceof Error ? e.message.slice(0, 300) : e}`);
      return json({ error: tr(lang, "The look-up didn't go through. Try again.") });
    }
  };
  if (form.get("bg") === "1") return json({ scriptJob: (await import("../lib/script-jobs.server")).startScriptJob(shop.id, "facts", find, { error: tr(lang, "The look-up didn't go through. Try again.") }) });
  return find();
};

// (asking after a look-up reloads nothing on the page — only its answer does)
export const shouldRevalidate: ShouldRevalidateFunction = ({ formData, defaultShouldRevalidate }) => (formData?.get("intent") === SCRIPT_STATE_INTENT ? false : defaultShouldRevalidate);

const LINE = "The night shift was supposed to be easy, but at three in the morning the call light in room nine came on, and room nine had been empty for years.".split(" ");
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const STOPS = toldSecondStops();
const near = (s: number): number => STOPS.reduce((b, x, i) => (Math.abs(x - s) < Math.abs(STOPS[b] - s) ? i : b), 0);
const SHAPES = [["9:16", "Vertical"], ["16:9", "Wide"], ["1:1", "Square"]] as const;

export default function Narrated() {
  const d = useLoaderData<typeof loader>();
  const t = useT();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const f = tellFormat(params.get("f"));
  const [still, setStill] = useState(!d.moves);
  const [full, setFull] = useState(false);
  const [idea, setIdea] = useState("");
  const [mood, setMood] = useState<string>("shortstory");
  const [voice, setVoice] = useState("");
  const [at, setAt] = useState(near(30));
  const [shape, setShape] = useState<"9:16" | "16:9" | "1:1">("9:16");
  const [caps, setCaps] = useState<CaptionStyle>("highlight");
  const [lang, setLang] = useState(d.lang);
  const langFetcher = useFetcher();
  const look = useScriptJob<{ facts?: Fact[]; idea?: string; error?: string }>("facts", t("The look-up didn't go through. Try again."));
  // (a look-up still running when the page was closed: its idea is back in the box, so its facts show when they land)
  useEffect(() => { const was = look.resumed ? look.asked?.idea : ""; if (was) setIdea(was); }, [look.resumed]); // eslint-disable-line react-hooks/exhaustive-deps
  const engine = full ? TELL_ENGINES.full : TELL_ENGINES.hd;
  const rate = filmQuote({ way: "narrated", still, scenes: 6, ...(still ? {} : { engine }) }).rate;
  const secs = STOPS[at];
  const scenes = toldScenesFor(secs, still, tellQuick(f?.key));
  const tokens = filmQuote({ way: "narrated", still, scenes, per: toldPerFor(secs, scenes), ...(still ? {} : { engine }) }).tokens;
  const narrator = voice || f?.narrator || "char:nar-documentary";
  const topic = idea.replace(/\s+/g, " ").trim();
  const facts = f?.truth && look.data?.idea === topic ? factsIn(look.data?.facts) : [];
  const looking = look.state !== "idle";
  const ready = !!f && topic.length >= 4 && d.canFilm;

  /* ONE VOICE AT A TIME; the header's line lights up with it, word by word */
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState("");
  const [word, setWord] = useState(-1);
  const stop = () => { audio.current?.pause(); audio.current = null; setPlaying(""); setWord(-1); };
  const hear = (id: string) => {
    const same = playing === id;
    stop();
    if (same) return;
    const a = new Audio(characterVoiceSample(id));
    audio.current = a;
    a.ontimeupdate = () => { if (audio.current === a && a.duration) setWord(Math.floor((a.currentTime / a.duration) * LINE.length)); };
    a.onended = () => { if (audio.current === a) stop(); };
    setPlaying(id);
    a.play().catch(() => { if (audio.current === a) stop(); });
  };
  useEffect(() => () => { audio.current?.pause(); }, []);

  const open = (key: string | null) => { stop(); setVoice(""); setParams(key ? { f: key } : {}, { preventScrollReset: true }); };
  const top = useRef<HTMLDivElement>(null);
  const was = useRef(f?.key || "");
  useEffect(() => { if (was.current === (f?.key || "")) return; was.current = f?.key || ""; top.current?.scrollIntoView({ block: "start" }); }, [f?.key]);
  const lookUp = () => look.submit({ format: f!.key, idea: topic, secs: String(secs) }, { method: "post" });
  const write = () => {
    if (!f) return;
    try {
      window.sessionStorage.setItem(TELL_HANDOFF_KEY, packTell({ tell: { format: f.key, idea: topic, ...(f.truth ? { facts } : {}) }, idea: topic, hero: f.key === "story" ? mood : f.hero, still, engine, narrator, secs, aspect: shape, captions: caps }, Date.now()));
    } catch { return; }
    navigate("/web/film?tell=1");
  };
  const narr = NARRATOR_VOICES.find((v) => v.id === (playing || narrator)) || NARRATOR_VOICES[0];
  const cost = d.priced ? t("{n} tokens", { n: tokens.toLocaleString("en-US") }) : t("Free right now");

  const way = (
    <div className="nr-sw" role="group" aria-label={t("Video or pictures")}>
      {d.moves ? <button type="button" className={still ? "" : "is-on"} aria-pressed={!still} onClick={() => setStill(false)}><b>{t("Video")}</b><small>{t("Every picture moves")}</small></button> : null}
      <button type="button" className={still ? "is-on" : ""} aria-pressed={still} onClick={() => setStill(true)}><b>{t("Pictures")}</b><small>{t("Still pictures")}</small></button>
    </div>
  );
  return (
    <div className="nr" ref={top}>
      <style dangerouslySetInnerHTML={{ __html: TELL_COVER_CSS + NR_CSS }} />
      {!f ? (<>
        <section className="nr-hero">
          <img src="/narrated/hero.jpg" alt="" />
          <div className="nr-in">
            <Link to="/web/film" className="nr-back">‹ {t("Movie Maker")}</Link>
            <span className="nr-lc">{t("Say it. We'll show it.")}</span>
            <h1>{t("Get it")} <em>{t("narrated")}</em></h1>
            <div className="nr-say">
              <button type="button" className="nr-play" onClick={() => hear(narr.id)} aria-label={playing ? t("Stop") : t("Hear {name}", { name: t(narr.label) })}><span aria-hidden="true">{playing ? "■" : "▶\uFE0E"}</span></button>
              <div>
                <div className={`nr-wave${playing ? " is-on" : ""}`} aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDelay: `-${((i * 37) % 11) / 10}s`, animationDuration: `${0.7 + ((i * 13) % 7) / 10}s`, height: `${28 + ((i * 29) % 60)}%` }} />)}</div>
                <p className="nr-line" lang="en">{LINE.map((w, i) => <span key={i} className={!playing || i <= word ? "is-said" : ""}>{w} </span>)}</p>
              </div>
            </div>
            {way}
          </div>
        </section>
        {([true, false] as const).map((truth) => (
          <section key={String(truth)} className="nr-shelf">
            <h2>{truth ? <>{t("True and")} <em>{t("fascinating")}</em></> : <>{t("Told like a")} <em>{t("story")}</em></>}</h2>
            <p>{truth ? t("Give us a topic. We look up the facts first.") : t("Made up from your idea, in any mood.")}</p>
            <div className={`nr-grid${truth ? "" : " is-four"}`}>{TELL_FORMATS.filter((x) => x.truth === truth).map((x) => <TellCover key={x.key} f={x} rate={rate} onPick={open} t={t} />)}</div>
          </section>
        ))}
      </>) : (
        <section className="nr-pn">
          <div className={`nr-big tc is-${f.key}`}><img src={`/narrated/${f.key}.jpg`} alt="" /><button type="button" className="nr-back" onClick={() => open(null)}>‹ {t("Narrated")}</button><span className="tc-t"><b>{t(f.name)}</b><small>{t(f.truth ? "True, with sources" : "Made up from your idea")}</small></span></div>
          <div className="nr-form">
            <div className="nr-f"><label htmlFor="nr-idea">{t("What's it about?")}</label>
              <textarea id="nr-idea" rows={2} maxLength={400} value={idea} placeholder={t(f.ask)} onChange={(e) => setIdea(e.target.value)} />
              <div className="nr-ideas">{f.ideas.map((x) => <button key={x} type="button" onClick={() => setIdea(t(x))}>{t(x)}</button>)}</div>
            </div>
            {f.key === "story" ? <div className="nr-f"><b>{t("What mood?")}</b><div className="nr-chips" role="group" aria-label={t("What mood?")}>{STORY_MOODS.map((m) => <button key={m.hero} type="button" className={mood === m.hero ? "is-on" : ""} aria-pressed={mood === m.hero} onClick={() => setMood(m.hero)}>{t(m.name)}</button>)}</div></div> : null}
            <div className="nr-f"><b>{t("Video or pictures?")}</b>{way}
              {!still ? <div className="nr-chips" role="group" aria-label={t("Quality")}><button type="button" className={full ? "" : "is-on"} aria-pressed={!full} onClick={() => setFull(false)}>720p</button><button type="button" className={full ? "is-on" : ""} aria-pressed={full} onClick={() => setFull(true)}>1080p</button><span>{t("{n} tokens/sec", { n: rate })}</span></div> : null}
            </div>
            <div className="nr-f"><b>{t("Who tells it?")}</b>
              <div className="nr-nar" role="group" aria-label={t("Who tells it?")}>{NARRATOR_VOICES.map((v) => (
                <div key={v.id} className={narrator === v.id ? "is-on" : ""}>
                  <button type="button" className="nr-hear" onClick={() => hear(v.id)} aria-label={playing === v.id ? t("Stop") : t("Hear {name}", { name: t(v.label) })}><span aria-hidden="true">{playing === v.id ? "■" : "▶\uFE0E"}</span></button>
                  <button type="button" className="nr-who" aria-pressed={narrator === v.id} onClick={() => setVoice(v.id)}><b>{t(v.label)}</b><small>{t(v.blurb)}</small></button>
                </div>))}</div>
              <LangChips value={lang} label={t("What language should it speak?")} onPick={(c) => { setLang(c); langFetcher.submit({ intent: "setLang", contentLang: c }, { method: "post", action: "/web" }); }} />
            </div>
            <div className="nr-f"><label htmlFor="nr-len">{t("How long?")}</label>
              <div className="nr-len"><output htmlFor="nr-len">{clock(secs)}</output><input id="nr-len" type="range" min={0} max={STOPS.length - 1} step={1} value={at} aria-valuetext={clock(secs)} onChange={(e) => setAt(Number(e.target.value))} style={{ ["--v" as string]: `${(at / (STOPS.length - 1)) * 100}%` }} /><span>5:00</span></div>
            </div>
            <div className="nr-two">
              <div className="nr-f"><b>{t("Shape")}</b><div className="nr-chips" role="group" aria-label={t("Shape")}>{SHAPES.map(([k, n]) => <button key={k} type="button" className={shape === k ? "is-on" : ""} aria-pressed={shape === k} onClick={() => setShape(k)}>{t(n)}</button>)}</div></div>
              <div className="nr-f"><b>{t("Captions")}</b><div className="nr-chips" role="group" aria-label={t("Captions")}>{CAPTION_STYLES.map((c) => <button key={c.key} type="button" className={caps === c.key ? "is-on" : ""} aria-pressed={caps === c.key} onClick={() => setCaps(c.key)}>{t(c.label)}</button>)}</div></div>
            </div>
            {facts.length ? (
              <div className="nr-facts" role="status"><b>✓ {t("We found {n} facts. This is all the script may say.", { n: facts.length })}</b>
                <ol>{facts.map((x, i) => <li key={i}>{x.fact} <a href={x.url} target="_blank" rel="noreferrer nofollow">{x.source}</a></li>)}</ol></div>
            ) : null}
            {look.data?.error && !looking ? <p className="nr-err" role="alert">{look.data.error}</p> : null}
            {f.truth && !facts.length
              ? <button type="button" className="nr-go" disabled={!ready || looking} onClick={lookUp}>{looking ? t("Reading up on it…") : t("Find the facts")}<small>{looking ? t("About half a minute") : t("Free. You see every source first.")}</small></button>
              : <button type="button" className="nr-go" disabled={!ready} onClick={write}>{t("Write my script")}<small>{t("Free to read first")} · {t("then {cost} for {len}", { cost, len: clock(secs) })}</small></button>}
            {!d.canFilm ? <p className="nr-err"><Link to="/web#plans">{t("Pick a plan to make this.")}</Link></p> : topic.length < 4 ? <p className="nr-hint">{t("Tell us what it's about first.")}</p> : null}
          </div>
        </section>
      )}
    </div>
  );
}

const NR_CSS = `
.nr{max-width:1240px;margin:0 auto;color:#14201A;scroll-margin-top:12px}
.nr button{font-family:inherit;cursor:pointer}
.nr :is(button,textarea,input,a):focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.nr-hero{position:relative;overflow:hidden;border-radius:28px;background:linear-gradient(180deg,#FEFDF9,#F1EEE3);box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -30px rgba(60,40,10,.5)}
.nr-hero>img{position:absolute;inset-inline-end:0;top:0;height:100%;width:62%;object-fit:cover;object-position:70% 50%;-webkit-mask:linear-gradient(90deg,transparent,#000 42%);mask:linear-gradient(90deg,transparent,#000 42%)}
.nr[dir=rtl] .nr-hero>img,[dir=rtl] .nr-hero>img{transform:scaleX(-1)}
.nr-in{position:relative;max-width:560px;padding:32px 36px}
.nr-back{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border:0;border-radius:99px;background:rgba(255,255,255,.92);font:700 13.5px Inter,sans-serif;color:#0C7A46;text-decoration:none}
.nr-lc{display:block;margin-top:14px;font:800 17px Poppins,sans-serif;color:#8F6A17}
.nr h1{margin:0;font:800 clamp(38px,5vw,62px)/1.04 Poppins,sans-serif;letter-spacing:-.03em;color:#14201A}.nr h1 em{font-style:normal;color:#A9801F}
.nr-say{display:flex;align-items:center;gap:13px;margin-top:16px;padding:13px 15px;border-radius:18px;background:rgba(255,255,255,.93);box-shadow:0 0 0 1px #D7DCCB}
.nr-play{flex:none;width:48px;height:48px;border:0;border-radius:50%;background:#0C7A46;color:#fff;font-size:15px;box-shadow:0 8px 14px -6px rgba(12,122,70,.7)}
.nr-wave{display:flex;align-items:center;gap:3px;height:20px}.nr-wave i{width:3px;border-radius:3px;background:#C99A2E;opacity:.55}
.nr-wave.is-on i{opacity:1;animation:nr-w 1s ease-in-out infinite alternate}@keyframes nr-w{from{height:22%}to{height:100%}}
.nr-line{margin:5px 0 0;font:600 13.5px/1.4 Inter,sans-serif;color:#8B948D}.nr-line .is-said{color:#14201A}
.nr-sw{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:14px}
.nr-sw button{border:0;border-radius:16px;padding:11px 14px;text-align:start;background:#fff;color:#14201A;box-shadow:0 0 0 1px #C9D3CC}
.nr-sw b{display:block;font:800 15px Poppins,sans-serif}.nr-sw small{font:600 12px Inter,sans-serif;color:#4A554E}
.nr-sw .is-on{background:#0C7A46;color:#fff;box-shadow:0 10px 18px -10px rgba(12,122,70,.9)}.nr-sw .is-on small{color:#D9F0E2}
.nr-shelf h2{margin:30px 0 3px;font:800 clamp(22px,2.2vw,28px)/1.2 Poppins,sans-serif;letter-spacing:-.02em;color:#14201A}.nr-shelf h2 em{font-style:normal;color:#9A741B}
.nr-shelf>p{margin:0 0 14px;font:500 14px Inter,sans-serif;color:#4A554E}
.nr-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:16px}.nr-grid.is-four{grid-template-columns:repeat(4,1fr)}
.nr-pn{display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:22px;align-items:start}
.nr-big.tc{position:sticky;top:16px;aspect-ratio:3/4}.nr-big .tc-t{bottom:20px;inset-inline:20px}.nr-big .tc-t b{font-size:clamp(34px,3.4vw,46px)!important}.nr-big .tc-t small{font-size:14px}.nr-big .nr-back{position:absolute;z-index:3;top:14px;inset-inline-start:14px}
@media(hover:hover){.nr-big.tc:hover{transform:none}}
.nr-form{display:grid;gap:22px;padding:24px;border-radius:26px;background:#FEFDF9;box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -26px rgba(60,40,10,.45)}.nr-form>*{min-width:0}
.nr-f{min-width:0}.nr-f>label,.nr-f>b{display:block;margin-bottom:8px;font:800 15.5px Poppins,sans-serif}
.nr-f textarea{display:block;width:100%;box-sizing:border-box;padding:13px;border:1.5px solid #AFBBB3;border-radius:14px;background:#fff;font:500 16px/1.45 Inter,sans-serif;color:#14201A;resize:vertical}.nr-f textarea::placeholder{color:#6B756E}
.nr-ideas,.nr-chips{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.nr-ideas{margin-top:9px}.nr-f .nr-sw{margin-top:0}.nr-sw+.nr-chips{margin-top:9px}
.nr-ideas button{min-height:38px;padding:0 13px;border:0;border-radius:99px;background:#EAF4EC;color:#0A5F38;font:600 13px/1.25 Inter,sans-serif;text-align:start}
.nr-chips button{min-height:42px;padding:0 15px;border:0;border-radius:99px;background:#fff;box-shadow:0 0 0 1.5px #C9D3CC;color:#14201A;font:700 13.5px Inter,sans-serif}.nr-chips .is-on{background:#0C7A46;color:#fff;box-shadow:none}.nr-chips span{font:700 13px Inter,sans-serif;color:#7D5C12}
.nr-nar{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:9px}
.nr-nar>div{display:flex;align-items:center;border-radius:15px;background:#fff;box-shadow:0 0 0 1.5px #D7DCCB}.nr-nar>.is-on{box-shadow:0 0 0 2.5px #0C7A46;background:#F1F9F3}
.nr-hear{flex:none;width:44px;height:44px;margin-inline-start:7px;border:0;border-radius:50%;background:#E3F1E8;color:#0A5F38;font-size:13px}
.nr-who{flex:1;min-width:0;padding:10px 12px 10px 10px;border:0;background:none;text-align:start;color:#14201A}.nr-who b{display:block;font:700 14px Poppins,sans-serif}.nr-who small{font:500 12px/1.3 Inter,sans-serif;color:#4A554E}
.nr-lang{display:flex;align-items:center;gap:10px;margin-top:11px;font:700 13px Inter,sans-serif;color:#4A554E}
.nr-len{display:flex;align-items:center;gap:13px;font:600 13px Inter,sans-serif;color:#4A554E}.nr-len output{min-width:66px;font:800 28px Poppins,sans-serif;color:#0C7A46;font-variant-numeric:tabular-nums}
.nr-len input{flex:1;min-width:0;height:44px;margin:0;background:none;-webkit-appearance:none;appearance:none;cursor:pointer}
.nr-len input::-webkit-slider-runnable-track{height:10px;border-radius:9px;background:linear-gradient(90deg,#0C7A46 var(--v),#DDE4DA var(--v))}[dir=rtl] .nr-len input::-webkit-slider-runnable-track{background:linear-gradient(270deg,#0C7A46 var(--v),#DDE4DA var(--v))}
.nr-len input::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:-9px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px #0C7A46,0 4px 8px rgba(0,0,0,.2)}
.nr-len input::-moz-range-track{height:10px;border-radius:9px;background:#DDE4DA}.nr-len input::-moz-range-progress{height:10px;border-radius:9px;background:#0C7A46}.nr-len input::-moz-range-thumb{width:26px;height:26px;border:3px solid #0C7A46;background:#fff}
.nr-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:22px}
.nr-facts{padding:15px 16px;border-radius:16px;background:#FFF8E3;color:#3B3322;font:500 13.5px/1.45 Inter,sans-serif;animation:nr-in .4s}.nr-facts>b{color:#5E450D;font-weight:800}.nr-facts ol{margin:10px 0 0;padding-inline-start:20px;display:grid;gap:8px}.nr-facts a{color:#0A5F38;font-weight:700}@keyframes nr-in{from{opacity:0;transform:translateY(8px)}}
.nr-go{width:100%;min-height:66px;border:0;border-radius:18px;background:#0C7A46;color:#fff;font:800 18px Poppins,sans-serif!important;box-shadow:0 14px 22px -14px rgba(12,122,70,.9)}.nr-go small{display:block;margin-top:2px;font:600 13px Inter,sans-serif;color:#D9F0E2}.nr-go:disabled{background:#8FB5A0;box-shadow:none;cursor:default}
.nr-err{margin:0;padding:11px 14px;border-radius:13px;background:#FDECEA;color:#8E1F17;font:600 13.5px Inter,sans-serif}.nr-hint{margin:-12px 0 0;text-align:center;font:600 13px Inter,sans-serif;color:#7D5C12}
@media(max-width:899px){
  .nr-hero>img{width:100%;height:178px;object-position:50% 34%;-webkit-mask:linear-gradient(#000 45%,transparent);mask:linear-gradient(#000 45%,transparent)}
  .nr-in{padding:16px}.nr-lc{margin-top:86px}
  .nr-grid,.nr-grid.is-four{grid-template-columns:1fr 1fr;gap:12px}
  .nr-pn{grid-template-columns:minmax(0,1fr);gap:14px}.nr-big.tc{position:relative;top:0;aspect-ratio:auto;height:190px}.nr-big>img{object-position:50% 32%}
  .nr-form{padding:18px 16px}.nr-nar{display:flex;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:3px 16px}.nr-nar>div{flex:none;width:214px}
}
@media(min-width:900px) and (max-width:1180px){.nr-grid{grid-template-columns:repeat(3,1fr)}}
@media(prefers-reduced-motion:reduce){.nr *{animation:none!important;transition:none!important}}
`;
