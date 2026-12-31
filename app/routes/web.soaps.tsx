/* SOAPS (lib/soap-story.ts — the owner, 2026-12-23): food or animals, who is in it, a scandal of theirs or one of ours, every line and shot
 * changed if they like, the episode FILMED, and the next one from where it stopped. Writing is free; making it is the only thing that costs. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { SCRIPT_STATE_INTENT, useScriptJob } from "../components/film/useScriptJob";
import type { ShouldRevalidateFunction } from "@remix-run/react";
import { Link, useFetcher, useLoaderData } from "@remix-run/react";
import { useEffect, useRef, useState } from "react";
import { db } from "../db.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { isAdminEmail } from "../lib/admin.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { CONTENT_LANG_NATIVE, askedContentLang, normalizeContentLang } from "../lib/content-lang";
import { CAPTION_STYLES, captionStyleOf, type CaptionStyle } from "../lib/narrated-core";
import { SOAP_CAST, SOAP_FOODS, SOAP_PICK_MAX, SOAP_PLACES, SOAP_KINDS, SOAP_IDEA_MAX, SOAP_IDEAS, SOAP_LENGTHS, SOAP_SHAPES, SOAP_PLACE_MAX, SOAP_SAY_MAX, SOAP_SEE_MAX, SOAP_SHOTS_MIN, soapActor, soapCastOf, soapImg, soapLengthOf, soapShapeOf, soapStoryIn, soapMinutes, soapTokens, soapTraits, soapFolk, soapWords, soapWordsMax, soapWorld, type SoapActor, type SoapExtra, type SoapLength, type SoapShape, type SoapShot, type SoapStory, type SoapWorld } from "../lib/soap-story";
import { useT } from "../lib/ui-lang";
import { AutoPic, LangChips } from "../components/LangChips";
import { FILM_KIT_CSS } from "../components/film/film-kit-style";
import { HELPURR_CSS, HelpurrSays } from "../components/film/HelpurrBar";
import { LengthSlider } from "../components/film/LengthSlider";
import { RenderRoom } from "../components/film/RenderRoom";
import { WritersRoom } from "../components/film/WritersRoom";
import { SlideConfirm } from "../components/SlideConfirm";

export const meta: MetaFunction = () => [{ title: "Soaps · EasyMode" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  // (?with=… — tapped on the cast page)
  const own = await (await import("../lib/soap-story.server")).ownSoapActors(shop.id);
  // THEIRS SO FAR, each one a tap from its next episode
  const rows = await db.asset.findMany({ where: { shopId: shop.id, type: "VIDEO_AD", title: { startsWith: "Soap — " } }, orderBy: { createdAt: "desc" }, take: 30, select: { id: true, bodyJson: true, metaJson: true } });
  const made = rows.flatMap((r) => { try { const m = (JSON.parse(r.metaJson || "{}") as { soap?: Record<string, unknown> }).soap, story = soapStoryIn(m, own), video = String((JSON.parse(r.bodyJson || "{}") as { videoUrl?: unknown }).videoUrl || ""); return story && video ? [{ id: r.id, story, video, picture: String(m?.picture || "") }] : []; } catch { return []; } });
  return json({ made, lang: normalizeContentLang(shop.contentLang), own, food: new URL(request.url).searchParams.get("world") === "food", first: soapActor(new URL(request.url).searchParams.get("with"), own)?.id || "", canFilm: capabilitiesFor(shop.activePlan).has("creatorvideo"), free: isAdminEmail(account.email) });
};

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
  // (their own creatures are read off the account, never off the form)
  const own = await (await import("../lib/soap-story.server")).ownSoapActors(shop.id);
  if (form.get("intent") === "write") {
    const day = new Date().toISOString().slice(0, 10), c = WRITES.get(shop.id), n = c?.day === day ? c.n : 0;
    if (n >= WRITES_A_DAY && !admin) return json({ error: tr(lang, "That's a lot of stories for one day. Come back tomorrow.") }, { status: 429 });
    WRITES.set(shop.id, { day, n: n + 1 });
    const { writeSoap } = await import("../lib/soap-story.server");
    const after = form.get("after") ? soapStoryIn(form.get("after"), own) : null;
    // (nobody chosen and the idea says who is in it: they are, never the pair we stood there — own-people.server.ts)
    const said = String(form.get("idea") || "").slice(0, SOAP_IDEA_MAX), own2 = form.get("ours") === "1" && said.trim().length > 11 ? (await (await import("../lib/own-people.server")).ideaBrings(said)).people : false;
    const stood = String(form.get("cast") || "").split(",").filter((id) => soapActor(id, own)).slice(0, SOAP_PICK_MAX);
    // (the order says who is in it and nobody was picked: its people are the cast — played by the two on the stage where they can be, 12-30)
    const cast = own2 ? [] : stood;
    // (what their last soaps said is not said again)
    const lately = await db.asset.findMany({ where: { shopId: shop.id, type: "VIDEO_AD", title: { startsWith: "Soap — " } }, orderBy: { createdAt: "desc" }, take: 6, select: { metaJson: true } }).catch(() => []);
    const used = [...new Set(lately.flatMap((r) => { try { return ((JSON.parse(r.metaJson || "{}") as { soap?: { shots?: Array<{ say?: unknown }> } }).soap?.shots || []).map((x) => String(x?.say || "").trim()); } catch { return []; } }).filter(Boolean))].slice(0, 40);
    const write = async (): Promise<Response> => {
      try { return json({ story: await writeSoap({ used, world: after?.world ?? soapWorld(form.get("world")), idea: String(form.get("idea") || "").slice(0, SOAP_IDEA_MAX), cast, seconds: after?.seconds ?? soapLengthOf(form.get("seconds")), lang: askedContentLang(form.get("lang")) || normalizeContentLang(shop.contentLang), captions: captionStyleOf(form.get("captions"), "bold"), place: String(form.get("place") || "").slice(0, SOAP_PLACE_MAX), keepLook: form.get("clothes") !== "story", after, own, ...(own2 && !after ? { shown: stood } : {}) }) }); }
      catch (e) {
        console.error(`[soap] ${e instanceof Error ? e.message.slice(0, 300) : e}`);
        return json({ error: tr(lang, "The story didn't come through. Try again.") });
      }
    };
    if (form.get("bg") === "1") return json({ scriptJob: (await import("../lib/script-jobs.server")).startScriptJob(shop.id, "soap", write, { error: tr(lang, "The story didn't come through. Try again.") }) });
    return write();
  }
  const story = soapStoryIn(form.get("story"), own);
  if (!story) return json({ error: tr(lang, "Every shot needs something to see.") }, { status: 400 });
  if (!admin) delete story.engine;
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

// (asking after a story being written reloads nothing on the page — only its answer does)
export const shouldRevalidate: ShouldRevalidateFunction = ({ formData, defaultShouldRevalidate }) => (formData?.get("intent") === SCRIPT_STATE_INTENT ? false : defaultShouldRevalidate);

type Answer = { story?: SoapStory; job?: string; error?: string };

/** a face: their picture — or, for somebody invented who has not been drawn yet, their letter */
const Face = ({ a }: { a: SoapActor }) => (a.made && !a.own ? <i className="so-letter" aria-hidden="true">{[...a.name][0]}</i> : <i className="so-face" aria-hidden="true" style={{ backgroundImage: `url(${soapImg(a)})` }} />);
/** who stands on the stage when the room opens */
const OPENING: Record<SoapWorld, string[]> = { animals: ["pearl", "max"], food: ["scarlett", "marzano"] };
/** under each caption style, what it looks like — the acted rooms' own words */
const CAP_SAYS: Record<CaptionStyle, string> = { off: "No words on screen", bold: "Big, low in the middle", highlight: "Big, low in the middle · lit word by word", subtitles: "A small line at the bottom" };
/** WHO STANDS FOR A KIND in the picker's row of faces (the owner, 2026-12-29, of the wall of grey pills: "terribly ugly, fix it
 *  in the most attractive way possible"): the first grown one of that animal or food; for "Kids", the first child. */
const kindFace = (world: SoapWorld, k: string): string => { const a = k === "Kids" ? SOAP_CAST.find((x) => x.world === world && x.kid) : SOAP_CAST.find((x) => x.world === world && x.kind === k && !x.kid); return a ? soapImg(a) : ""; };
const SOAP_TIPS = [
  "Pick your cast, or just type who is in it. Any animal or fruit you name, I make.",
  "Soaps love a secret, a betrayal or a comeback. End on a twist.",
  "Name the family: a father, a sister, an ex. Anyone you mention shows up.",
  "Under Clothes, Their own look keeps each outfit. Fit the story dresses them for the scene.",
  "When it ends, tap Next episode and the story picks up where it stopped.",
];
const stand = (a: SoapActor): string => (a.own ? a.own : `/soaps/cut/${a.id}.webp?v=5`);

export default function Soaps() {
  const d = useLoaderData<typeof loader>();
  const t = useT();
  const came = soapActor(d.first, d.own), opens: SoapWorld = came?.world || (d.food ? "food" : "animals");
  // (HELPURR'S TIPS ARE THIS ROOM'S — the owner, 2026-12-29: "section specific with genuinely useful tips"; one every 9 s)
  const [tipAt, setTipAt] = useState(0);
  // (the last step is a slide: the bill, then the thumb pulled across sends it — the owner 12-30, components/SlideConfirm)
  const [asking, setAsking] = useState(false);
  useEffect(() => { const id = window.setInterval(() => setTipAt((n) => n + 1), 9000); return () => window.clearInterval(id); }, []);
  const [world, setWorld] = useState<SoapWorld>(opens);
  const [kind, setKind] = useState<string>(came?.kind || (opens === "food" ? SOAP_FOODS[0] : SOAP_KINDS[0]));
  const [cast, setCast] = useState<string[]>(came ? [came.id] : OPENING[opens]);
  const [slot, setSlot] = useState<number | null>(null);
  /** has the maker chosen anybody themselves? the pair standing here when the room opens is ours: it gives way to whoever the idea names */
  const [touched, setTouched] = useState(!!came);
  const [secs, setSecs] = useState<SoapLength>(15);
  const [shape, setShape] = useState<SoapShape>("9:16");
  const rail = useRef<HTMLDivElement>(null);
  const slide = (dir: 1 | -1) => { const r = rail.current; if (r) r.scrollBy({ left: dir * (getComputedStyle(r).direction === "rtl" ? -1 : 1) * r.clientWidth * 0.7, behavior: "smooth" }); };
  const [idea, setIdea] = useState("");
  const [lang, setLang] = useState(d.lang);
  const [captions, setCaptions] = useState<CaptionStyle>("bold");
  const [clothes, setClothes] = useState<"own" | "story">("own");
  const [place, setPlace] = useState("");
  const [placeOwn, setPlaceOwn] = useState<string | null>(null);
  const [story, setStory] = useState<SoapStory | null>(null);
  const [job, setJob] = useState("");
  const [video, setVideo] = useState("");
  const [err, setErr] = useState("");
  /** THE SAME PATH AS A FILM (the owner, 12-23: "the button goes dark and nothing screams loading… the same flow path"): Start leaves the set-up for the
   *  writers' room, then the script, then the film rolling. Back is the set-up again, everything as it was. */
  const [inside, setInside] = useState(false);
  const [sentAt, setSentAt] = useState(0);
  const writer = useScriptJob<Answer>("soap", t("We restarted while this was being written — press Start again."));
  const maker = useFetcher<Answer>();
  const writing = writer.state !== "idle", sending = maker.state !== "idle";
  const script = useRef<HTMLElement>(null), tray = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const show = () => { setInside(true); window.setTimeout(() => page.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  useEffect(() => {
    const s = writer.data?.story;
    if (!s) return;
    setStory({ ...s, shape }); setJob(""); setVideo(""); setErr("");
    show();
  }, [writer.data]);
  useEffect(() => { if (maker.data?.job) { setJob(maker.data.job); setSentAt(Date.now()); setErr(""); show(); } }, [maker.data]);
  // (a story still being written when the page was closed: back in the writers' room, the idea in its box — useScriptJob)
  useEffect(() => { if (!writer.resumed) return; const was = writer.asked?.idea; if (was) setIdea(was); show(); }, [writer.resumed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!job || video) return;
    let off = false;
    const look = async () => {
      const fd = new FormData(); fd.append("intent", "shortStatus"); fd.append("jobId", job);
      try {
        const r = await (await fetch("/web/film?_data=routes%2Fweb.film", { method: "POST", body: fd, credentials: "include" })).json() as { url?: string; failed?: boolean; error?: string };
        if (off) return;
        if (r.url) setVideo(r.url); else if (r.failed) { setErr(/^\s*\[/.test(r.error || "") ? t("That one did not come out right, so it was stopped. Please press Make my episode again.") : r.error || ""); setJob(""); }
      } catch { /* asked again */ }
    };
    const id = window.setInterval(() => void look(), 4000);
    return () => { off = true; window.clearInterval(id); };
  }, [job, video]);

  // (an edit is another video: what was made stays in the Archive, and the button is back)
  const edit = (f: (s: SoapStory) => SoapStory) => { setStory((s) => (s ? f(s) : s)); setJob(""); setVideo(""); };
  const shot = (i: number, p: Partial<SoapShot>) => edit((s) => ({ ...s, shots: s.shots.map((x, k) => (k === i ? { ...x, ...p } : x)) }));
  const extra = (i: number, p: Partial<SoapExtra>) => edit((s) => ({ ...s, extras: s.extras?.map((x, k) => { if (k !== i) return x; const { pic: _was, ...rest } = x; return { ...rest, ...p }; }) }));
  const write = (after?: SoapStory) => { setErr(""); show(); writer.submit({ intent: "write", world, seconds: String(after?.seconds ?? secs), idea: after ? "" : idea, cast: after ? "" : cast.join(","), ...(!after && !touched ? { ours: "1" } : {}), lang, captions, clothes, place: after ? "" : placeOwn ?? SOAP_PLACES.find((p) => p.key === place)?.say ?? "", ...(after ? { after: JSON.stringify(after) } : {}) }, { method: "post" }); };
  const said = err || (!writing && writer.data?.error) || (!sending && maker.data?.error) || "";
  const inIt = story ? soapCastOf(story, soapFolk(story, d.own)) : [];
  const kindsRef = useRef<HTMLDivElement>(null);
  const [kindsEnd, setKindsEnd] = useState(false);
  const shelf = kind === "Yours" ? d.own : SOAP_CAST.filter((a) => a.world === world && a.kind === kind);
  const over = story ? soapWords(story) - soapWordsMax(story.seconds) : 0;
  const ready = !!story && over <= 0 && !!story.place.trim() && story.shots.every((s) => s.see.trim() && (!s.by || s.say.trim())) && story.shots.some((s) => s.by);
  const stars = cast.map((id) => soapActor(id, d.own)).filter((a): a is SoapActor => !!a);
  // (the next episode is being written: it is that soap that is named, not the pair on the stage)
  const shown = story && (!writing || writer.sent?.after) ? inIt : stars;
  const open = (i: number) => { setSlot((s) => (s === i ? null : i)); if (stars[i]) setKind(stars[i].kind); window.setTimeout(() => tray.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60); };
  // (a tap in the tray: into the place that was tapped; somebody already on the stage trades places)
  const put = (id: string) => { setTouched(true); setCast((c) => { const n = [...c], at = slot === null ? n.length : Math.min(slot, n.length), was = n.indexOf(id); if (was >= 0 && at < n.length) n[was] = n[at]; else if (was >= 0) return c; n[at] = id; return n.slice(0, SOAP_PICK_MAX); }); setSlot(null); };
  const go = (w: SoapWorld) => { if (w === world) return; setWorld(w); setCast(OPENING[w]); setSlot(null); setIdea(""); setKind(w === "food" ? SOAP_FOODS[0] : SOAP_KINDS[0]); };
  const missing = placeOwn !== null && !placeOwn.trim() ? t("Describe your setting, or pick a place") : "";
  const picked = [captions === "off" ? t("No captions") : t(CAPTION_STYLES.find((x) => x.key === captions)!.label), placeOwn !== null ? t("Your setting") : place ? t(SOAP_PLACES.find((p) => p.key === place)!.label) : "", CONTENT_LANG_NATIVE[lang], t(SHAPE_NAME[shape]), t("{n} seconds", { n: secs })].filter(Boolean).join(" · ");

  return (
    <div className="so" ref={page}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {inside ? <header className="so-top"><button type="button" onClick={() => { setInside(false); window.setTimeout(() => page.current?.scrollIntoView({ block: "start" }), 60); }}>‹ {t("Back")}</button><h1>{t(world === "food" ? "Fruit Soaps" : "Animal Soaps")}</h1><p>{[...shown.map((a) => a.name), t(SHAPE_NAME[shape])].join(" · ")}</p></header> : null}
      {inside && (writing || !story) ? <section className="so-script"><WritersRoom t={t} faces={shown.map((a) => ({ name: a.name, img: soapImg(a) }))} plot={shown === stars ? idea.trim() : ""} chips={[picked]} writing={writing} onWrite={() => write()} error={writing ? null : said || null} /></section> : null}
      {!inside ? <section className="so-room">
        <div className="so-left">
          <div className={`so-stage is-${world}`} style={{ backgroundImage: `url(/soaps/room/stage-${world}.webp?v=1)` }}>
            <Link to="/web/film" className="so-back">‹ {t("Movies")}</Link>
            <div className="so-worlds" role="group" aria-label={t("Who plays it?")}>{([["animals", t("Animals")], ["food", t("Fruit")]] as [SoapWorld, string][]).map(([k, n]) => <button key={k} type="button" className={world === k ? "on" : ""} aria-pressed={world === k} onClick={() => go(k)}>{n}</button>)}</div>
            <h1>{t(world === "food" ? "Fruit Soaps" : "Animal Soaps")}</h1>
            <p className="so-step1"><b><i>{t("Step {n}", { n: "01" })}</i> · {t("Tap an avatar to change your cast")}</b><span>{t("Anyone else your story mentions is added for you.")}</span></p>
            <div className="so-line" role="group" aria-label={t("Who's in it?")} style={{ ["--n" as string]: Math.min(SOAP_PICK_MAX, stars.length + 1) }}>
              {stars.map((a, i) => <button key={a.id} type="button" className={`${a.kid ? "is-kid" : ""}${a.own ? " is-own" : ""}${slot === i ? " on" : ""}`} aria-label={`${a.name}, ${t("Tap to change")}`} onClick={() => open(i)}><img src={stand(a)} alt="" /><span>{a.name}</span></button>)}
              {stars.length < SOAP_PICK_MAX ? <button type="button" className={`is-add${slot === stars.length ? " on" : ""}`} onClick={() => open(stars.length)}><em aria-hidden="true">+</em><span>{t("Add cast")}</span></button> : null}
            </div>
          </div>
          <div className="so-clothes" role="group" aria-label={t("Clothes")}><b><i aria-hidden="true">👕</i> {t("Clothes")}</b><div>{([["own", t("Their own look")], ["story", t("Fit the story")]] as ["own" | "story", string][]).map(([k, n]) => <button key={k} type="button" className={clothes === k ? "on" : ""} aria-pressed={clothes === k} onClick={() => setClothes(k)}>{n}</button>)}</div><span>{clothes === "own" ? t("Same outfit as their card, every episode.") : t("We dress them for each story.")}</span></div>
          {slot !== null ? <div className="so-tray" ref={tray}>
            <div className="so-tray-h"><b>{stars[slot] ? t("Change {name}", { name: stars[slot].name }) : t("Add cast")}</b>{stars[slot] ? <button type="button" onClick={() => { setTouched(true); setCast((c) => c.filter((_, k) => k !== slot)); setSlot(null); }}>{t("Remove")}</button> : null}<button type="button" className="is-x" onClick={() => setSlot(null)} aria-label={t("Close")}>×</button></div>
            <div className="so-kindrow"><div className="so-kinds" ref={kindsRef} onScroll={(e) => { const el = e.currentTarget; setKindsEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8); }} role="group" aria-label={world === "food" ? t("Which food?") : t("Which animal?")}>{(world === "food" ? SOAP_FOODS : [...SOAP_KINDS, "Yours"]).map((k) => <button key={k} type="button" className={kind === k ? "on" : ""} aria-pressed={kind === k} onClick={() => setKind(k)}>{kindFace(world, k) ? <i aria-hidden="true" style={{ backgroundImage: `url(${kindFace(world, k)})` }} /> : <i aria-hidden="true" className="is-yours">+</i>}<span>{t(k)}</span></button>)}</div>{kindsEnd ? null : <button type="button" className="so-kindmore" aria-label={t("More")} onClick={() => kindsRef.current?.scrollBy({ left: 300, behavior: "smooth" })}>›</button>}</div>
            {(["f", "m"] as const).map((sex) => { const of = shelf.filter((a) => a.sex === sex); return of.length ? <section key={sex} className="so-sex"><h3>{t(sex === "f" ? "Female" : "Male")}</h3><div className="so-cast">{of.map((a) => { const on = cast.includes(a.id); return <button key={a.id} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => put(a.id)}><img src={soapImg(a)} alt="" width={180} height={240} loading="lazy" /><b>{a.name}</b></button>; })}</div></section> : null; })}
            {world === "animals" ? <div className="so-cast is-make"> <Link className="so-new" to="/web/presenters?forge=1&kind=monster"><i aria-hidden="true">+</i><b>{t("Create your own")}</b><span>{t("Any animal you can describe")}</span></Link></div> : null}
          </div> : null}
        </div>
        <div className="so-form">
          <h2 className="so-make">{t("Make a soap")}</h2>
          <div className="so-tip"><HelpurrSays text={t(SOAP_TIPS[tipAt % SOAP_TIPS.length])} /></div>
          <h2 className="so-lab so-lab-sug"><span><i>{t("Step {n}", { n: "02" })}</i> · <label htmlFor="so-idea">{t("What happens?")}</label></span>
            {/* ONE button where four stacked ideas stood (the owner, 2026-12-29: "Those suggestions… take up much too much space") — the acted rooms' own */}
            <button type="button" className="so-sug" onClick={() => { const L = SOAP_IDEAS[world]; const at = L.findIndex((x) => t(x) === idea); setIdea(t(L[(at + 1) % L.length])); }}><span aria-hidden="true">✦</span> {t("Suggest a plot")}</button></h2>
          <textarea id="so-idea" rows={4} maxLength={SOAP_IDEA_MAX} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={t("Say it your way. We follow it.")} dir="auto" />
          <LangChips value={lang} label={t("What language should it speak?")} onPick={setLang} />

          <h2 className="so-lab"><i>{t("Step {n}", { n: "03" })}</i> · {t("Captions")}</h2>
          <div className="so-caps" role="group" aria-label={t("Captions")}>{CAPTION_STYLES.map((c) => <button key={c.key} type="button" className={captions === c.key ? "on" : ""} aria-pressed={captions === c.key} onClick={() => setCaptions(c.key)}><span aria-hidden="true" style={{ backgroundImage: `url(/film-samples/cap-${c.key}.jpg)` }} /><b>{t(c.label)}</b><small>{t(CAP_SAYS[c.key])}</small></button>)}</div>

          <h2 className="so-lab"><i>{t("Step {n}", { n: "04" })}</i> · {t("Where")}</h2>
          <div className="so-rail"><button type="button" className="so-arr" tabIndex={-1} aria-hidden="true" onClick={() => slide(-1)}>‹</button>
          <div className="so-where" ref={rail} role="group" aria-label={t("Where")}>
            <button type="button" className={!place && placeOwn === null ? "on" : ""} aria-pressed={!place && placeOwn === null} onClick={() => { setPlace(""); setPlaceOwn(null); }}><span aria-hidden="true"><AutoPic /></span><b>{t("Automatic")}</b></button>
            <button type="button" className={placeOwn !== null ? "on" : ""} aria-pressed={placeOwn !== null} onClick={() => { setPlace(""); setPlaceOwn((o) => o ?? ""); }}><span className="is-own" aria-hidden="true">✎</span><b>{t("Describe a setting")}</b></button>
            {SOAP_PLACES.map((p) => <button key={p.key} type="button" className={place === p.key ? "on" : ""} aria-pressed={place === p.key} onClick={() => { setPlaceOwn(null); setPlace(p.key); }}><span aria-hidden="true" style={{ backgroundImage: `url(/soaps/room/${p.key}.webp?v=1)` }} /><b>{t(p.label)}</b></button>)}
          </div><button type="button" className="so-arr" tabIndex={-1} aria-hidden="true" onClick={() => slide(1)}>›</button></div>
          {!place && placeOwn === null ? <p className="so-auto">{t("We design the settings to fit your story.")}</p> : null}
          {placeOwn !== null ? <textarea className="so-place-own" rows={2} maxLength={240} value={placeOwn} onChange={(e) => setPlaceOwn(e.target.value)} placeholder={t("e.g. a lake cabin in winter, snow on the porch, one lamp on")} aria-label={t("Describe a setting")} dir="auto" /> : null}

          <h2 className="so-lab"><i>{t("Step {n}", { n: "05" })}</i> · {t("How long?")}</h2>
          <div className="so-length"><LengthSlider stops={[...SOAP_LENGTHS]} value={secs} onChange={(n) => setSecs(soapLengthOf(n))} secondsOf={(n) => n} tokensOf={(n) => soapTokens(soapLengthOf(n))} minutesOf={(n) => soapMinutes(n)} unit="seconds" free={d.free} t={t}
            foot={<><b className="so-foot-h">{t("Shape")}</b><div className="so-shape" role="group" aria-label={t("Shape")}>{SOAP_SHAPES.map((x) => <button key={x} type="button" className={shape === x ? "on" : ""} aria-pressed={shape === x} onClick={() => setShape(x)}><i aria-hidden="true" style={{ aspectRatio: x.replace(":", "/") }} />{t(SHAPE_NAME[x])}</button>)}</div></>} /></div>

          <div className={`so-recap${missing ? " is-missing" : ""}`}><span aria-hidden="true">{stars.length ? stars.map((a) => <Face key={a.id} a={a} />) : <i>?</i>}</span><p>{idea.trim() ? <q>{idea.trim()}</q> : null}{picked}{missing ? <strong role="status">{t("Still needed:")} {missing}</strong> : null}</p></div>
          {story ? <button type="button" className="so-mine" onClick={show}>{t("Back to my script")} ›</button> : null}
          <button type="button" className="so-go" disabled={!d.canFilm || writing || !!missing} onClick={() => write()}><>▶ {t("Start")}</><small>{t("Free script first — review before you spend")}</small></button>
          {!d.canFilm ? <p className="so-err"><Link to="/web#plans">{t("Pick a plan to make this.")}</Link></p> : null}
          {said ? <p className="so-err" role="alert">{said}</p> : null}
        </div>
      </section> : null}
      {inside && story && !writing ? (
        <section className="so-script" ref={script}>
          {job && !video ? <RenderRoom t={t} title={`${story.title} ${story.episode}`} sentAt={sentAt || undefined} minutes={soapMinutes(story.seconds)[1]} archiveHref="/web/archive" faces={inIt.map((a) => ({ name: a.name, img: soapImg(a) })).filter((x) => /\.(?:jpe?g|png|webp)/i.test(x.img))} /> : null}
          <h2>{story.title}</h2><p className="so-ep">{t("Episode {n}", { n: story.episode })} · {t("{n} seconds", { n: story.seconds })}</p>
          <label className="so-place"><span>{t("Where it happens")}</span><textarea rows={2} value={story.place} maxLength={SOAP_PLACE_MAX} onChange={(e) => edit((s) => ({ ...s, place: e.target.value }))} /></label>
          {story.extras?.length ? <div className="so-new-in"><b>{t("New in this story")}</b>{story.extras.map((x, i) => <label key={x.id}><span>{x.name}</span><textarea rows={2} maxLength={200} value={x.look} onChange={(e) => extra(i, { look: e.target.value })} /></label>)}</div> : null}
          <div className={video ? "so-two" : ""}>
            <ol>{story.shots.map((s, i) => (
              <li key={i}><i aria-hidden="true">{i + 1}</i><div>
                {s.where !== undefined ? <label className="so-cut"><span>{t("Cuts to")}</span><textarea rows={1} value={s.where} maxLength={SOAP_PLACE_MAX} onChange={(e) => shot(i, { where: e.target.value })} /></label> : null}
                <div className="so-in" role="group" aria-label={t("Who speaks?")}>{inIt.map((a) => { const on = s.by === a.id; return <button key={a.id} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => shot(i, on ? { by: "", say: "" } : { by: a.id, cast: s.cast.includes(a.id) ? s.cast : [...s.cast, a.id] })}><Face a={a} /><span>{a.name}</span></button>; })}</div>
                {s.by ? <textarea rows={2} value={s.say} maxLength={SOAP_SAY_MAX} dir="auto" aria-label={t("Line {n}", { n: i + 1 })} onChange={(e) => shot(i, { say: e.target.value })} /> : <p className="so-quiet">{t("Nobody speaks. Tap a face to give them a line.")}</p>}
                <label><span>{t("What we see")}</span><textarea rows={3} value={s.see} maxLength={SOAP_SEE_MAX} onChange={(e) => shot(i, { see: e.target.value })} /></label></div>
                <button type="button" className="so-x" disabled={story.shots.length <= SOAP_SHOTS_MIN} onClick={() => edit((x) => ({ ...x, shots: x.shots.filter((_, k) => k !== i) }))} aria-label={t("Remove this shot")}>×</button></li>))}</ol>
            {video ? <video src={video} controls autoPlay loop playsInline /> : null}
          </div>
          {over > 0 ? <p className="so-err" role="alert">{t("Too much talking for {n} seconds. Cut about {w} words.", { n: story.seconds, w: over })}</p> : null}
          {video ? <div className="so-done"><button type="button" className="so-go" disabled={writing} onClick={() => write(story)}>{writing ? t("Stirring up trouble…") : t("Next episode")}<small>{t("Picks up where this one stopped")}</small></button><a className="so-go is-2" href={video} download={`${story.title.replace(/[^\p{L}\p{N} ]+/gu, "").trim() || "soap"}-${story.episode}.mp4`}>{t("Download")}<small>{t("It's in your Archive too")}</small></a></div>
            : job ? null
              : <button type="button" className="so-go" disabled={sending || !ready || !d.canFilm} onClick={() => setAsking(true)}>{sending ? t("Sending…") : t("Make my episode")}<small>{d.free ? t("Free for you") : t("{n} tokens", { n: soapTokens(story.seconds) })}</small></button>}
          {said ? <p className="so-err" role="alert">{said}</p> : null}
          <SlideConfirm open={asking} title={t("Make this episode?")} tokens={d.free ? 0 : soapTokens(story.seconds)}
            rows={[{ label: t("Soap"), value: story.episode > 1 ? `${story.title} · ${story.episode}` : story.title }, { label: t("Length"), value: t("{n} seconds", { n: story.seconds }) }]}
            onClose={() => setAsking(false)} onConfirm={() => { setAsking(false); maker.submit({ intent: "make", story: JSON.stringify(story) }, { method: "post" }); }} />
        </section>
      ) : null}
      {d.made.length || !story ? <section className="so-made"><h2>{d.made.length ? t("Your soaps") : t("An example")}{d.made.length ? <Link to="/web/archive">{t("See all in Archive")} ›</Link> : null}</h2>
        <div>{d.made.length ? d.made.map((m) => <button key={m.id} type="button" onClick={() => { const s = m.story as SoapStory; setWorld(s.world); setStory(s); setShape(soapShapeOf(s.shape)); setJob(""); setErr(""); setVideo(m.video); if (s.lang) setLang(s.lang); show(); }}>{m.picture ? <img src={m.picture} alt="" loading="lazy" /> : null}<b>{m.story.title}</b><span>{t("Episode {n}", { n: m.story.episode })}</span></button>) : <video src="/soaps/demo.mp4?v=1" poster="/soaps/demo.jpg?v=1" autoPlay muted loop playsInline aria-label={t("An example")} />}</div></section> : null}
    </div>
  );
}

const SHAPE_NAME: Readonly<Record<SoapShape, string>> = { "16:9": "Wide", "9:16": "Vertical", "1:1": "Square" };

const CSS = FILM_KIT_CSS + HELPURR_CSS + `
.so{max-width:1180px;margin:0 auto;display:grid;gap:18px;color:#14201A}.so>*{min-width:0}.so button{font-family:inherit;cursor:pointer}
.so :is(button,textarea,a):focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.so-room{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:26px;align-items:start}.so-form,.so-left{min-width:0}.so-left{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}.so-left>*{min-width:0}
.so-stage{position:relative;overflow:hidden;aspect-ratio:1/1.02;border-radius:28px;background:#2a1c10 center/cover no-repeat;box-shadow:0 0 0 1px rgba(20,32,26,.35),0 26px 44px -26px rgba(60,40,10,.7);isolation:isolate}
.so-stage::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(18,10,4,.66) 0,rgba(18,10,4,.18) 38%,rgba(18,10,4,0) 60%,rgba(18,10,4,.55) 100%)}
.so-back{position:absolute;z-index:3;top:14px;inset-inline-start:14px;display:inline-flex;align-items:center;min-height:44px;padding:0 15px;border-radius:99px;background:rgba(18,10,4,.62);color:#fff;font:700 14px Inter,sans-serif;text-decoration:none}.so-back:hover{color:#fff;background:rgba(18,10,4,.82)}
.so-worlds{position:absolute;z-index:3;top:14px;inset-inline-end:14px;display:flex;gap:3px;padding:3px;border-radius:99px;background:rgba(18,10,4,.62)}.so-worlds button{min-height:44px;padding:0 15px;border:0;border-radius:99px;background:none;color:#fff;font:700 14px Inter,sans-serif}.so-worlds .on{background:#FFF6E2;color:#14201A}
.so-stage h1{position:absolute;z-index:2;top:70px;inset-inline:18px;margin:0;font:800 clamp(34px,5.4vw,58px)/1 Poppins,sans-serif;letter-spacing:-.035em;color:#FFE9B8;text-shadow:0 3px 18px rgba(0,0,0,.6)}
.so-clothes{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px 12px;margin-top:10px;padding:10px 12px 10px 16px;border-radius:18px;background:#FFFBEF;box-shadow:0 0 0 1.5px #E6DFC8,0 6px 18px -12px rgba(20,32,26,.35)}.so-clothes>b{font:800 13px Poppins,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#0A6A3D;white-space:nowrap}.so-clothes>b i{font-style:normal;margin-inline-end:4px}.so-clothes>div{justify-self:end;display:flex;gap:3px;padding:3px;border-radius:99px;background:#EDE7D3}.so-clothes button{min-height:42px;padding:0 16px;border:0;border-radius:99px;background:none;color:#3A463F;font:700 14px Inter,sans-serif;white-space:nowrap;cursor:pointer;transition:background .18s,color .18s}.so-clothes .on{background:#0C7A46;color:#fff;box-shadow:0 2px 8px -3px rgba(12,122,70,.7)}.so-clothes>span{grid-column:1/-1;font:500 13px/1.35 Inter,sans-serif;color:#4A554E}@media(min-width:901px){.so-left{position:relative}.so-left .so-step1{max-width:min(48%,330px)}.so-clothes{position:absolute;z-index:3;top:calc(80px + clamp(34px,5.4vw,58px));inset-inline-end:14px;margin:0;padding:8px 8px 8px 14px;gap:5px 10px;max-width:46%;background:rgba(18,10,4,.66);box-shadow:0 0 0 1.5px rgba(255,211,110,.55)}.so-clothes>b{color:#FFD36E;font-size:12px}.so-clothes>div{background:rgba(255,255,255,.12)}.so-clothes button{min-height:36px;padding:0 12px;font-size:13px;color:#fff}.so-clothes .on{background:#FFF6E2;color:#14201A;box-shadow:none}.so-clothes>span{display:none}.so-clothes{grid-template-columns:minmax(0,1fr)}.so-clothes>div{justify-self:start}}/* the acted rooms' panel: a ruled tile with a hairline round it; a caption style says what it is; the cast picker opens OVER the stage */
.so-form{padding:16px 16px 18px;border-radius:18px;background:#F3F7F6;background-image:linear-gradient(rgba(26,74,74,.075) 1px,transparent 1px),linear-gradient(90deg,rgba(26,74,74,.075) 1px,transparent 1px);background-size:26px 26px;box-shadow:0 0 0 1px rgba(26,74,74,.16)}
.so-caps small{display:block;margin-top:2px;padding:0 3px;font:500 11px/1.3 Inter,sans-serif;color:#55655D}
@media(min-width:901px){.so-form{padding:16px 22px 20px}.so-left>.so-tray{position:absolute;z-index:6;inset:0 0 auto 0;max-height:100%;overflow-y:auto;overscroll-behavior:contain;border-radius:22px;box-shadow:0 0 0 1px #D7DCCB,0 30px 60px -24px rgba(20,12,4,.6)}}
@media(max-width:520px){.so-clothes{grid-template-columns:minmax(0,1fr)}.so-clothes>div{justify-self:stretch}.so-clothes button{flex:1;padding:0 8px}}
.so-step1{position:absolute;z-index:2;top:calc(80px + clamp(34px,5.4vw,58px));inset-inline-start:18px;max-width:min(76%,330px);margin:0;padding:10px 13px;border-radius:14px;background:rgba(18,10,4,.6);color:#fff}.so-step1 b{display:block;font:700 13px/1.35 Inter,sans-serif}.so-step1 i{font-style:normal;color:#FFD36E}.so-step1 span{display:block;margin-top:2px;font:500 13px/1.35 Inter,sans-serif;color:#F3E6CF}
.so-line{position:absolute;inset:auto 8px 10px;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));grid-template-rows:minmax(0,1fr);align-items:end;justify-items:center;height:62%}
.so-line button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;width:100%;min-width:0;height:100%;padding:0;border:0;background:none}
.so-line button>img{display:block;height:0;min-height:0;flex:1 1 0;width:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 9px 7px rgba(0,0,0,.5));transition:transform .25s}.so-line button:hover>img,.so-line .on>img{transform:scale(1.04);transform-origin:50% 100%}.so-line .is-kid{height:64%}
.so-line .is-own>img{flex:0 1 auto;height:auto;max-width:92%;max-height:74%;border-radius:16px;object-fit:cover}
.so-line span{flex:none;max-width:98%;margin-top:7px;padding:6px 12px;border-radius:99px;overflow:hidden;background:rgba(18,10,4,.78);color:#fff;font:700 13px/1.2 Poppins,sans-serif;text-overflow:ellipsis;white-space:nowrap}.so-line .on span{background:#FFD36E;color:#14201A}
.so-line em{display:grid;place-items:center;width:58px;height:58px;margin-bottom:22px;border:2.5px dashed #FFE9B8;border-radius:50%;background:rgba(18,10,4,.45);color:#FFE9B8;font:normal 500 32px/1 Poppins,sans-serif}
.so-tray{padding:16px;border-radius:24px;background:#FEFDF9;box-shadow:0 0 0 1px #D7DCCB,0 24px 40px -28px rgba(60,40,10,.45);scroll-margin:12px}.so-tray-h{display:flex;align-items:center;gap:8px;margin-bottom:11px}.so-tray-h b{flex:1;font:800 17px Poppins,sans-serif}.so-tray-h button{min-height:44px;padding:0 15px;border:0;border-radius:99px;background:#EDEFEA;color:#14201A;font:700 13.5px Inter,sans-serif}.so-tray-h .is-x{width:44px;padding:0;font-size:22px}
.so-lab{margin:26px 0 10px;font:800 16px Poppins,sans-serif;color:#14201A}.so-lab:first-child{margin-top:2px}.so-lab i{font-style:normal;color:#0A6A3D}.so-h{display:block;margin:15px 0 8px;font:700 14.5px Poppins,sans-serif}
.so textarea{display:block;width:100%;box-sizing:border-box;padding:12px 13px;border:1.5px solid #AFBBB3;border-radius:14px;background:#fff;font:500 16px/1.45 Inter,sans-serif;color:#14201A;resize:vertical}
.so-caps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.so-caps button,.so-where button{min-width:0;padding:4px 4px 9px;border:0;border-radius:15px;background:#fff;box-shadow:0 0 0 1.5px #D7DCCB;color:#14201A}.so-caps span,.so-where span{display:block;aspect-ratio:4/3;border-radius:11px;background:#1b2520 center/cover no-repeat}.so-caps b,.so-where b{display:block;margin-top:7px;font:700 13px/1.25 Poppins,sans-serif}.so-caps .on,.so-where .on{background:#EAF6EE;box-shadow:0 0 0 3px #0C7A46;color:#0A5F38}
.so-where{display:flex;gap:9px;margin:0 -5px;padding:5px 5px 10px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:thin}.so-where button{flex:0 0 124px;scroll-snap-align:start}.so-where span{display:grid;place-items:center;color:#9fe0b8;font:800 26px Poppins,sans-serif}.so-where .is-own{background:#0C7A46;color:#fff}.so-place-own{margin-top:4px}
.so-auto{margin:2px 2px 0;font:600 13.5px/1.4 Inter,sans-serif;color:#4A554E}
.so-len{display:grid;grid-template-columns:1fr 1fr;gap:9px}.so-len button{min-height:66px;padding:9px;border:0;border-radius:16px;background:#fff;box-shadow:0 0 0 1.5px #D7DCCB;color:#14201A}.so-len b{display:block;font:800 22px/1.1 Poppins,sans-serif}.so-len small{font:600 13px Inter,sans-serif;color:#4A554E}.so-len .on{background:#EAF6EE;box-shadow:0 0 0 3px #0C7A46}.so-len .on b{color:#0A5F38}
.so-recap{display:flex;align-items:center;gap:12px;margin-top:22px;padding:12px 14px;border-radius:18px;background:#FEFDF9;box-shadow:0 0 0 1.5px #0C7A46}.so-recap.is-missing{background:#FFF8E3;box-shadow:0 0 0 1.5px #C99A2E}.so-recap>span{display:flex;flex:none;padding-inline-start:10px}.so-recap i{display:grid;place-items:center;width:40px;height:40px;margin-inline-start:-10px;border-radius:50%;object-fit:cover;object-position:50% 6%;background:#14201A;box-shadow:0 0 0 2px #fff;color:#fff;font:normal 700 17px Poppins,sans-serif}.so-recap .so-face{width:44px;height:44px}.so-recap p{min-width:0;margin:0;font:600 13.5px/1.45 Inter,sans-serif}.so-recap q{display:-webkit-box;margin-bottom:2px;overflow:hidden;font-weight:500;color:#4A554E;-webkit-line-clamp:2;-webkit-box-orient:vertical}.so-recap strong{display:block;margin-top:2px;color:#7D5C12}
.so-made{min-width:0}.so-made h2{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:6px 0 11px;font:800 20px Poppins,sans-serif}.so-made h2 a{font:700 14px Inter,sans-serif;color:#0A5F38}.so-made>div{display:flex;gap:11px;margin:0 -4px;padding:4px 4px 12px;overflow-x:auto}.so-made button{position:relative;flex:0 0 158px;aspect-ratio:9/14;padding:0;border:0;border-radius:20px;overflow:hidden;background:#14201A;color:#fff;text-align:start}.so-made button::after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(8,14,10,.88))}.so-made img{display:block;width:100%;height:100%;object-fit:cover}.so-made b,.so-made button span{position:absolute;z-index:1;inset-inline:12px;bottom:30px;font:700 14.5px/1.25 Poppins,sans-serif}.so-made button span{bottom:11px;font:600 12.5px Inter,sans-serif;color:#DDE7DF}.so-made video{width:200px;aspect-ratio:9/16;border-radius:20px;object-fit:cover;background:#000}
.so .so-face{display:block;flex:none;width:38px;height:38px;border-radius:50%;background:#D9D4CC 50% 5%/235% auto no-repeat}
.so-letter{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#7D5C12;color:#fff;font:normal 800 17px Poppins,sans-serif}.so-new-in{display:grid;gap:8px;margin-top:14px;padding:13px;border-radius:18px;background:#FFF8E3}.so-new-in>b{font:700 14.5px Poppins,sans-serif;color:#5E450D}.so-new-in label{display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px;align-items:center;font:700 14px Poppins,sans-serif}.so-new-in textarea{font-size:15px}
.so-sex h3{display:flex;align-items:center;gap:10px;margin:14px 0 10px;font:800 15px Poppins,sans-serif;color:#0A5F38}.so-sex h3::after{content:"";flex:1;height:1.5px;background:#D7DCCB}.so-cast.is-make{margin-top:14px}
.so-cast{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}.so-cast button{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;min-width:0;padding:0 0 9px;border:0;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 0 0 1.5px #D7DCCB;color:#14201A;text-align:center}.so-cast .on{box-shadow:0 0 0 3px #0C7A46;background:#F1F9F3}.so-cast button:disabled{opacity:.45;cursor:default}
.so-cast img{display:block;width:100%;height:auto;aspect-ratio:3/4;object-fit:cover}.so-cast b{display:block;margin-top:7px;padding:0 4px;font:700 13.5px/1.2 Poppins,sans-serif}.so-cast span{display:block;margin-top:2px;padding:0 5px;font:500 12px/1.25 Inter,sans-serif;color:#5A655E}
.so-kinds{display:flex;gap:4px;margin:0 -16px 12px;padding:4px 16px 8px;overflow:auto hidden;scrollbar-width:none;scroll-snap-type:x proximity;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 34px),transparent)}.so-kinds::-webkit-scrollbar{display:none}.so-kindrow{position:relative}.so-kindmore{position:absolute;z-index:2;top:15px;inset-inline-end:-6px;width:36px;height:36px;border:0;border-radius:50%;background:#0C7A46;color:#fff;font:900 22px/1 Poppins,sans-serif;padding:0 0 3px;cursor:pointer;box-shadow:0 6px 14px -6px rgba(12,122,70,.9)}[dir=rtl] .so-kindmore{transform:scaleX(-1)}
.so-kinds button{flex:none;display:grid;justify-items:center;gap:5px;width:70px;padding:2px 0 0;border:0;background:none;color:#46564E;font:600 12px/1.2 Inter,sans-serif;cursor:pointer;scroll-snap-align:start}
.so-kinds i{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:#E9E6E1 50% 5%/330% auto no-repeat;box-shadow:0 0 0 2px #fff,0 0 0 3px #D7DCCB;transition:box-shadow .16s,transform .16s;font:400 26px/1 Poppins,sans-serif;font-style:normal;color:#0C7A46}.so-kinds i.is-yours{background:#EAF6EE}
.so-kinds span{max-width:68px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.so-kinds .on{color:#0A6A3D;font-weight:800}.so-kinds .on i{box-shadow:0 0 0 2px #fff,0 0 0 4.5px #0C7A46,0 8px 16px -8px rgba(12,122,70,.8);transform:scale(1.06)}
@media(hover:hover){.so-kinds button:hover i{transform:scale(1.06)}}
.so-new{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:150px;padding:10px 6px;border:2px dashed #8FB39C;border-radius:16px;background:#F4FAF5;color:#0A5F38;text-align:center;text-decoration:none}.so-new:hover{color:#0A5F38;background:#EAF4EC}.so-new i{font:normal 400 38px/1 Poppins,sans-serif}
.so-lab-sug{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.so-sug{min-height:36px;padding:0 14px;border:0;border-radius:99px;background:#fff;color:#0A5F38;font:700 13px Inter,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;box-shadow:inset 0 0 0 1.5px rgba(12,122,70,.35)}.so-sug span{color:#C9A03A}@media(hover:hover){.so-sug:hover{background:#EAF6EE}}
.so-ideas{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}.so-ideas button{min-height:38px;padding:6px 14px;border:0;border-radius:19px;background:#fff;color:#0A5F38;font:600 13px/1.25 Inter,sans-serif;text-align:start;box-shadow:inset 0 0 0 1.5px rgba(12,122,70,.28),0 1px 2px rgba(20,32,26,.06);transition:background .15s,box-shadow .15s}@media(hover:hover){.so-ideas button:hover{background:#EAF6EE;box-shadow:inset 0 0 0 1.5px #0C7A46}}
.so{scroll-margin-top:84px}.so-top{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:4px 14px;scroll-margin-top:80px}.so-top button{min-height:44px;padding:0 16px;border:0;border-radius:99px;background:#fff;color:#14201A;font:700 15px Inter,sans-serif;box-shadow:0 0 0 1px rgba(20,32,26,.12)}.so-top h1{margin:0;font:800 clamp(24px,4vw,34px)/1.1 Poppins,sans-serif;letter-spacing:-.02em}.so-top p{grid-column:1/-1;margin:0;font:600 15px/1.4 Inter,sans-serif;color:#4A554E}
.so-mine{display:block;width:100%;min-height:48px;margin-top:16px;border:0;border-radius:14px;background:#fff;color:#0A5F38;font:700 15px Inter,sans-serif;box-shadow:0 0 0 2px #0C7A46}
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
@media(max-width:900px){.so-room{grid-template-columns:minmax(0,1fr);gap:18px}.so-stage{aspect-ratio:1/1.3}.so-line{height:56%}.so-form>.so-ideas{flex-wrap:nowrap;margin-inline:-14px;padding:0 14px 4px;overflow-x:auto;scrollbar-width:none}.so-form>.so-ideas button{flex:none}}
@media(max-width:760px){.so-new-in label{grid-template-columns:minmax(0,1fr);gap:4px}.so-script{padding:18px 14px}.so-two{grid-template-columns:minmax(0,1fr)}.so-two>video{position:static;order:-1;width:min(260px,80%);margin:14px auto 0}
.so-cast{grid-template-columns:repeat(3,minmax(0,1fr))}.so-cast img{aspect-ratio:3/4;object-position:50% 0}}
@media(prefers-reduced-motion:reduce){.so *{animation:none!important}}
.so-make{margin:0 0 10px;font:800 clamp(24px,3vw,30px)/1.1 Poppins,sans-serif;letter-spacing:-.02em}.so-tip{margin:0 0 20px}
.so-form .so-lab{font:800 14px/1.3 Poppins,sans-serif;letter-spacing:.1em;text-transform:uppercase}.so-form .so-lab~.so-lab{margin-top:22px;padding-top:20px;border-top:1px solid rgba(20,32,26,.1)}
.so-rail{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px}.so-rail .so-where{scrollbar-width:none;margin-inline:0;padding-inline:3px}.so-rail .so-where::-webkit-scrollbar{display:none}
.so-arr{display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#0C7A46;color:#fff;font:800 18px/1 Inter,sans-serif}@media(pointer:coarse){.so-rail{grid-template-columns:minmax(0,1fr)}.so-arr{display:none}}
.so-length .fk-len{background:#fff;box-shadow:0 0 0 1px rgba(20,32,26,.1),0 12px 24px -20px rgba(20,32,26,.5)}.so-length .fk-len-foot{margin-top:14px;padding-top:14px;border-top:1px solid rgba(20,32,26,.1)}
.so-foot-h{display:block;margin:0 0 9px;font:700 12.5px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#4A554E}
.so-shape{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.so-shape button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 6px;border:0;border-radius:10px;background:#fff;color:#14201A;font:700 14px Inter,sans-serif;box-shadow:0 0 0 1px rgba(20,32,26,.14)}.so-shape i{height:16px;border:2px solid currentColor;border-radius:3px;box-sizing:border-box}.so-shape i[style*="16/9"],.so-shape i[style*="16 / 9"]{height:11px}.so-shape .on{background:#EAF6EF;box-shadow:0 0 0 2px #0C7A46;color:#0A5F38}
.so .so-go:not(.is-2){position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(100deg,#12A85E 38%,#0A6A3D 78%,#075530)}.so .so-go:not(.is-2)::before{content:"";position:absolute;inset:4px;border:1px solid rgba(255,210,74,.42);border-radius:14px;pointer-events:none}.so .so-go:not(.is-2)::after{content:"";position:absolute;z-index:-1;top:50%;right:-70px;width:190px;height:190px;margin-top:-95px;opacity:.55;pointer-events:none;background:#FFD24A;-webkit-mask:url(/gstyle-rosette.svg) center/contain no-repeat;mask:url(/gstyle-rosette.svg) center/contain no-repeat}
`;
