import { json, redirect, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { useEffect, useRef, useState } from "react";
import { MARKETING_TIERS, CREATOR_TIER, annualPrice, planCapacityLine } from "../lib/plan-config";
import { externalOrigin } from "../lib/origin.server";
import { LANDING_I18N, LANG_LABELS, detectLang, type LangKey } from "../lib/landing-i18n";
import { LangToggle } from "../components/LangToggle";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  // Embedded / install traffic always carries a shop param → send to the
  // embedded app area (/app), which performs the App Bridge token exchange.
  // (Redirecting to /auth here breaks fresh installs — it returns null.)
  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  // No shop param → the public marketing page (also serves as the health check).
  // The origin travels to meta() so og:url and og:image can be absolute, which
  // is what every link unfurler requires.
  //
  // Seed the display language from the uiLang cookie SERVER-SIDE so the very
  // first paint is already localized — no English-then-swap flash on reload.
  // (Same cookie the whole app reads; parsed inline to keep this route's deps
  // to its own two files.)
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(/(?:^|;\s*)uiLang=([^;]+)/);
  const raw = m ? decodeURIComponent(m[1]) : "";
  const lang: LangKey = (["en", "es", "fr", "de", "zh", "ur"] as const).includes(raw as LangKey) ? (raw as LangKey) : "en";
  return json({ ok: true, origin: externalOrigin(request), lang });
};

/* Every string here is the site's own hero copy (LANDING_I18N.en), not a fresh
 * claim written for search engines. The page picks its language on the client,
 * so the server-rendered head is English — same as the server-rendered body. */
const TITLE = "EasyMode — make anything, market everything";
const DESCRIPTION =
  "A creative studio that turns any prompt into images, videos, short films, songs and faceless clips — plus a marketing autopilot that turns your store's products into ads and auto-posts them. No store needed to create.";

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const origin = data?.origin || "https://easymodeapp.com";
  const image = origin + "/helpurr-icon.png?v=3";
  return [
    { title: TITLE },
    { name: "description", content: DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "EasyMode" },
    { property: "og:title", content: TITLE },
    { property: "og:description", content: DESCRIPTION },
    { property: "og:url", content: origin + "/" },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary" },
    { name: "twitter:title", content: TITLE },
    { name: "twitter:description", content: DESCRIPTION },
    { name: "twitter:image", content: image },
  ];
};


/* Feature icons. These were emoji — which read as a hobby project next to a
   competitor's drawn set, and rendered as a different glyph on every OS.
   One stroke weight, one 24-grid, currentColor so the tile tints them. */
const FEAT_ICONS: Record<string, JSX.Element> = {
  video: <><rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="m10 9.5 5 2.5-5 2.5z" /></>,
  cartoon: <><path d="M12 3.2 13.7 8 18.5 9.7 13.7 11.4 12 16.2 10.3 11.4 5.5 9.7 10.3 8z" /><path d="M18.2 15.2l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /><path d="M6 16.5l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4L4.1 18.4l1.4-.5z" /></>,
  seo: <><path d="M5.5 3.5h9L19 8v12.5H5.5z" /><path d="M14 3.6V8.2h4.6" /><path d="M8.6 12.4h6.8M8.6 16h4.6" /></>,
  post: <><path d="M21 3.6 10.6 14" /><path d="M21 3.6 14.4 21l-3.8-7-7-3.8z" /></>,
  auto: <><path d="M20.4 12a8.4 8.4 0 1 1-2.6-6.1" /><path d="M20.6 4.2v4.6H16" /><circle cx="12" cy="12" r="2.4" /></>,
  cinema: <><rect x="2.5" y="8" width="19" height="12.5" rx="2.5" /><path d="m3.4 8 3.3-4.2 3.6 4.2M10.3 8l3.3-4.2L17.2 8" /></>,
  shield: <><path d="M12 3.2 19.4 6v6c0 4.2-3 7.3-7.4 8.8C7.6 19.3 4.6 16.2 4.6 12V6z" /><path d="m9 12.1 2.2 2.2 4-4.2" /></>,
  bolt: <><path d="M13.2 2.6 4.8 13.4h6L10.6 21.4 19 10.6h-6z" /></>,
  palette: <><path d="M12 3.4a8.6 8.6 0 0 0 0 17.2c1.3 0 1.8-.9 1.4-1.9-.5-1.2.3-2.3 1.6-2.3h1.4a4.2 4.2 0 0 0 4.2-4.6A8.7 8.7 0 0 0 12 3.4z" /><circle cx="8" cy="10.4" r="1.1" /><circle cx="12" cy="7.9" r="1.1" /><circle cx="15.9" cy="10.2" r="1.1" /></>,
  wand: <><path d="M5 19 14.5 9.5" /><path d="M13 7.5l3 3" /><path d="M18 3.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" /></>,
};

function FeatIcon({ name }: { name: string }) {
  const g = FEAT_ICONS[name];
  if (!g) return null;
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
         strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {g}
    </svg>
  );
}

/* Minimal inline formatting for Helpurr's replies — **bold** → <b>; the
 * container's white-space:pre-wrap keeps line breaks and "- " bullets. No links,
 * tables or code (the persona is told not to use them). */
function renderChat(text: string): (string | JSX.Element)[] {
  return text.split(/\*\*/).map((p, i) => (i % 2 === 1 ? <b key={i}>{p}</b> : p));
}

export default function Index() {
  const { lang: cookieLang } = useLoaderData<typeof loader>();
  // Language toggle — SEEDED from the uiLang cookie by the loader so the first
  // paint is already localized (no English flash). The client effect only
  // refines it from an explicit localStorage pick / browser language if that
  // differs, which won't flash because the common case already matches.
  const [lang, setLang] = useState<LangKey>(cookieLang);
  useEffect(() => { const d = detectLang(); if (d !== cookieLang) setLang(d); }, [cookieLang]);
  useEffect(() => { try { document.documentElement.lang = lang; document.documentElement.dir = lang === "ur" ? "rtl" : "ltr"; } catch { /* SSR */ } }, [lang]);
  // Carry the landing's language into the APP: the uiLang cookie is what the
  // whole web app (shell, Studio, everything) reads to pick its display
  // language. Mirroring it here — on auto-detect and on every explicit pick —
  // means someone who reads the pitch in Spanish and signs up lands in a
  // Spanish app, not an English one. They can still change it from the header
  // pill anytime. (Content/output language stays a separate control.)
  useEffect(() => {
    try { document.cookie = `uiLang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax`; } catch { /* private mode */ }
  }, [lang]);
  const pick = (l: LangKey) => { setLang(l); try { localStorage.setItem("emLang", l); } catch { /* private mode */ } };
  const t = LANDING_I18N[lang] || LANDING_I18N.en;
  // Two-paths (Create / Market) copy — falls back to English until translated.
  const P = t.paths || LANDING_I18N.en.paths!;
  // The Free + Creator lead pair that heads the pricing — same EN-fallback pattern.
  const E = t.entry || LANDING_I18N.en.entry!;
  // Anonymous-chat copy — same EN-fallback pattern.
  const C = t.chat || LANDING_I18N.en.chat!;
  // Footer nav labels — same EN-fallback pattern.
  const FN = t.footerNav || LANDING_I18N.en.footerNav!;

  // Anonymous Helpurr chat — the no-signup front door. Ephemeral: the thread
  // lives only in React state, so a refresh clears it (which is itself the gentle
  // "make a free account to save this" nudge). Text only; an account is what
  // unlocks saving, multiple chats, and actually making things.
  const [chatMsgs, setChatMsgs] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatCap, setChatCap] = useState<string | null>(null);
  // When a turn errors, this holds the user-message list that failed so the
  // error bubble's Retry button can resend it verbatim — no retyping.
  const [chatErr, setChatErr] = useState<{ role: "user" | "assistant"; content: string }[] | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = chatScrollRef.current; if (el) el.scrollTop = el.scrollHeight; }, [chatMsgs, chatBusy]);
  // The two showcase clips sit ~5,800px down a phone. As autoPlay they downloaded with the page (3.6 MB) and
  // started before the hero clip did. Now each is fetched when its card comes near, plays only while in view,
  // and never for "reduce motion" — the lobby's rule. (A browser without IntersectionObserver plays them, as before.)
  const showRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = showRef.current;
    if (!box) return;
    try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch { /* old browser */ }
    const vids = Array.from(box.querySelectorAll("video"));
    const play = (v: HTMLVideoElement) => { v.muted = true; v.play().catch(() => { /* stays a still */ }); };
    if (!("IntersectionObserver" in window)) { vids.forEach(play); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) play(v); else v.pause();
    }), { rootMargin: "300px 0px" });
    vids.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, []);
  // TAP FOR SOUND. The hero clip is voiced, but a page may only autoplay it muted — so nobody heard it.
  // Sound comes on ONLY on a tap (the clip or the button under it): it plays once from the top, then the
  // clip goes back to its silent loop. A second tap mutes it again.
  const heroRef = useRef<HTMLVideoElement>(null);
  const [heroSound, setHeroSound] = useState(false);
  const silenceHero = () => {
    const v = heroRef.current;
    setHeroSound(false);
    if (!v) return;
    v.muted = true;
    v.loop = true;
    v.play().catch(() => { /* stays a still */ });
  };
  const toggleHeroSound = () => {
    const v = heroRef.current;
    if (!v) return;
    if (!v.muted) { silenceHero(); return; }
    v.loop = false;
    v.currentTime = 0;
    v.muted = false;
    setHeroSound(true);
    v.play().catch(() => silenceHero());
  };
  const HS = t.heroSound || LANDING_I18N.en.heroSound!;
  // `history` lets Retry resend the exact failed turn; `sendChat` wraps it for
  // the composer + chips (which append a fresh user message first).
  const runChat = async (next: { role: "user" | "assistant"; content: string }[]) => {
    setChatErr(null);
    setChatMsgs([...next, { role: "assistant", content: "" }]);
    setChatBusy(true);
    let acc = "";
    try {
      const res = await fetch("/api/helpurr-anon", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next }) });
      if (res.status === 429) {
        const j = (await res.json().catch(() => ({}))) as { note?: string };
        setChatMsgs(next);
        setChatCap(j.note || C.capFirst);
        return;
      }
      if (!res.ok || !res.body) throw new Error("stream failed");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let sep: number;
        while ((sep = buf.indexOf("\n\n")) !== -1) {
          const line = buf.slice(0, sep).split("\n").find((l) => l.startsWith("data:"));
          buf = buf.slice(sep + 2);
          if (!line) continue;
          try {
            const ev = JSON.parse(line.slice(5).trim()) as { t?: string; error?: string };
            if (ev.t) acc += ev.t;
            else if (ev.error && !acc) acc = ev.error;
            if (ev.t || ev.error) setChatMsgs([...next, { role: "assistant", content: acc }]);
          } catch { /* partial frame — wait for the rest */ }
        }
      }
      if (!acc) { setChatMsgs(next); setChatErr(next); }
    } catch {
      setChatMsgs(next);
      setChatErr(next);
    } finally {
      setChatBusy(false);
      if (next.filter((m) => m.role === "user").length >= 10) {
        setChatCap(C.capMore);
      }
    }
  };
  const sendChat = (preset?: string) => {
    const text = (preset ?? chatInput).trim();
    if (!text || chatBusy || chatCap) return;
    setChatInput("");
    runChat([...chatMsgs, { role: "user", content: text }]);
  };
  const retryChat = () => { if (chatErr && !chatBusy) runChat(chatErr); };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="lz">
        <header className="lz-nav">
          <div className="lz-brand">
            <span className="lz-crest" style={{ width: 34, height: 34 }} aria-hidden="true">
              <img src="/helpurr-icon.png?v=3" alt="" />
            </span>
            <span>Easy<b>Mode</b></span>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {/* A compact globe+code+caret pill (store-header style) — no label
                truncation, drops down the native language names. */}
            <LangToggle value={lang} labels={LANG_LABELS} onPick={(c) => pick(c as LangKey)} title="Language" />
            <a className="lz-navlink" href="/web/login">{t.nav.login}</a>
            <a className="lz-navcta" href="/web/signup">{t.nav.start}</a>
          </div>
        </header>

        {/* Only the hero sat inside <main>; the other eight sections were
            outside every landmark, so "skip to content" and screen-reader
            rotor navigation reached the headline and nothing else. */}
        <main>

        <section className="lz-hero">
          <span className="lz-rose lz-rose-hero" aria-hidden="true" />
          <span className="lz-eyebrow">{t.hero.eyebrow}</span>
          <h1>{t.hero.h1a}<span className="lz-grad">{t.hero.h1b}</span></h1>
          <p className="lz-sub">{t.hero.sub}</p>
          <div className="lz-ctas">
            <a className="lz-cta" href="/web/signup"><span className="lz-arr-w">{t.hero.cta}<span className="lz-arr">→</span></span></a>
            <span className="lz-note">{t.hero.note}</span>
          </div>

          {/* THE PROOF, ABOVE THE FOLD. A real EasyMode commercial — made by
              the same pipeline a merchant gets — playing before a single
              claim is read. The pitch is the output. */}
          <div className="lz-heroshow">
            <div className="lz-herorow">
              {/* Desktop-only wings — one phone alone on a wide stage read as
                  a stand-in. Two more formats flank it: an avatar presenter
                  and a cinematic product highlight, both muted loops. */}
              {/* (the wings are display:none under 1024px, but a src made every phone fetch them anyway —
                  1.2 MB racing the hero clip. A <source media> is only taken where the wings show.) */}
              <video
                className="lz-flank"
                poster="/showcase/flank-left.jpg?v=1"
                autoPlay muted loop playsInline
                aria-label="An EasyMode avatar presenter ad"
              >
                <source src="/showcase/flank-left.mp4?v=2" type="video/mp4" media="(min-width:1024px)" />
              </video>
              {/* (the poster is the clip's own "wall of finished ads" frame — it was a small candle photo in a big
                  black box wherever the clip can't play: Low Power, reduce motion) */}
              {/* (/landing/hero-cut.mp4 is /showcase/hero-cut.mp4 with the wall's invented "Verified Buyer" review
                  tile, 6.3–9.6 s, covered by the same green-bottle still the poster uses — audio and every other
                  frame as they were. The original file is untouched.) */}
              <video
                ref={heroRef}
                className="lz-herovid"
                src="/landing/hero-cut.mp4?v=1"
                poster="/landing/hero-wall.jpg?v=1"
                autoPlay muted loop playsInline
                onClick={toggleHeroSound}
                onEnded={silenceHero}
                aria-label="Paste a product link, get a wall of finished ads — the EasyMode pipeline in 15 seconds"
              />
              <video
                className="lz-flank"
                poster="/showcase/flank-right.jpg?v=1"
                autoPlay muted loop playsInline
                aria-label="An EasyMode cinematic product highlight"
              >
                <source src="/showcase/flank-right.mp4?v=2" type="video/mp4" media="(min-width:1024px)" />
              </video>
            </div>
            {/* One lit marquee lamp (the lobby's own bulb and chase curve) where a grey ▶ read as a play button
                that did nothing. The words are unchanged; every language's ▶ is dropped here. */}
            <span className="lz-herotag"><i className="lz-lamp" aria-hidden="true" />{(t.heroTag || LANDING_I18N.en.heroTag || "").replace(/^▶\s*/, "")}</span>
            {/* (the label itself says on/off, so no aria-pressed — both together read "Sound on · tap to mute, pressed") */}
            <button type="button" className={heroSound ? "lz-sound on" : "lz-sound"} onClick={toggleHeroSound}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"
                   strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.6v4.8h3.4l4.6 3.9V5.7L7.4 9.6z" />
                {heroSound ? <path d="M15.6 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
              </svg>
              {heroSound ? HS.off : HS.on}
            </button>
          </div>

          <div className="lz-stats">
            <div><b>9</b><span>{t.stats.types}</span></div>
            <div className="lz-div" />
            <div><b>{t.stats.tap || "1-tap"}</b><span>{t.stats.channels}</span></div>
            <div className="lz-div" />
            <div><b>{t.stats.free || "Free"}</b><span>{t.stats.start}</span></div>
          </div>
        </section>

        {/* TWO PATHS — EasyMode is a creative studio AND a marketing autopilot.
            This row makes the dual nature concrete right under the hero so the
            page never reads as "just a marketing app". */}
        <section className="lz-paths" aria-label="Two ways to use EasyMode">
          <span className="lz-eyebrow">{P.eyebrow}</span>
          <div className="lz-paths-grid">
            <a className="lz-path lz-path-cr" href="/web/signup">
              <span className="lz-path-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3.4a8.6 8.6 0 0 0 0 17.2c1.3 0 1.8-.9 1.4-1.9-.5-1.2.3-2.3 1.6-2.3h1.4a4.2 4.2 0 0 0 4.2-4.6A8.7 8.7 0 0 0 12 3.4z" />
                  <circle cx="8" cy="10.4" r="1.1" /><circle cx="12" cy="7.9" r="1.1" /><circle cx="15.9" cy="10.2" r="1.1" />
                </svg>
              </span>
              <b>{P.create.h}</b>
              <p>{P.create.p}</p>
              <span className="lz-path-go">{P.create.cta} <span className="lz-arr">→</span></span>
            </a>
            <a className="lz-path lz-path-mk" href="/web/signup">
              <span className="lz-path-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3.5 10.5v3a1 1 0 0 0 1 1h2l5 3.8V5.7l-5 3.8h-2a1 1 0 0 0-1 1z" />
                  <path d="M15.5 9a4 4 0 0 1 0 6M18 6.6a7.5 7.5 0 0 1 0 10.8" />
                </svg>
              </span>
              <b>{P.market.h}</b>
              <p>{P.market.p}</p>
              <span className="lz-path-go">{P.market.cta} <span className="lz-arr">→</span></span>
            </a>
          </div>
        </section>

        {/* ANON CHAT — the no-signup front door. Chat with Helpurr right here;
            an account is only needed to save, start new chats, or make things. */}
        <section className="lz-chat" aria-label="Chat with Helpurr, no signup">
          <span className="lz-eyebrow">{C.eyebrow}</span>
          <h2>{C.h2}</h2>
          <p className="lz-show-sub">{C.sub}</p>
          <div className="lz-chatbox">
            <div className="lz-chat-stream" ref={chatScrollRef}>
              {chatMsgs.length === 0 ? (
                <div className="lz-chat-empty">
                  <span className="lz-chat-ava"><img src="/helpurr-head.png?v=5" alt="Helpurr" /></span>
                  <p>{C.greeting}</p>
                  <div className="lz-chat-chips">
                    {C.chips.map((q) => (
                      <button type="button" key={q} onClick={() => sendChat(q)}>{q}</button>
                    ))}
                  </div>
                </div>
              ) : (
                chatMsgs.map((m, i) => {
                  const typing = m.role === "assistant" && !m.content && chatBusy && i === chatMsgs.length - 1;
                  return (
                    <div className={`lz-cmsg ${m.role}`} key={i}>
                      {m.role === "assistant" && <span className="lz-chat-ava sm" aria-hidden="true"><img src="/helpurr-head.png?v=5" alt="" /></span>}
                      <span className="lz-cmsg-tx">
                        {m.content ? renderChat(m.content) : (typing ? (
                          <span className="lz-typing" aria-label="Helpurr is typing"><i /><i /><i /></span>
                        ) : "")}
                      </span>
                    </div>
                  );
                })
              )}
              {/* Error turn: the request failed, so show an apology bubble with a
                  one-tap Retry that resends the exact same messages. */}
              {chatErr && !chatBusy && (
                <div className="lz-cmsg assistant">
                  <span className="lz-chat-ava sm" aria-hidden="true"><img src="/helpurr-head.png?v=5" alt="" /></span>
                  <span className="lz-cmsg-tx">
                    {C.error}
                    <button type="button" className="lz-chat-retry" onClick={retryChat}>↻ {C.retry}</button>
                  </span>
                </div>
              )}
            </div>
            {chatCap ? (
              <div className="lz-chat-cap">
                <p>{chatCap}</p>
                <a className="lz-navcta" href="/web/signup">{t.nav.start} →</a>
              </div>
            ) : (
              <div className="lz-chat-in">
                <textarea value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                  placeholder={C.placeholder} aria-label={C.placeholder} disabled={chatBusy} maxLength={2000} rows={1} />
                <button type="button" onClick={() => sendChat()} disabled={chatBusy || !chatInput.trim()} aria-label="Send message"><span className="lz-arr">→</span></button>
              </div>
            )}
            <div className="lz-chat-foot">
              {C.foot.split("{link}").flatMap((part, i) => (
                i === 0 ? [part] : [<a key="l" href="/web/signup">{C.footLink}</a>, part]
              ))}
            </div>
          </div>
        </section>

        {/* AI trust strip — the engines behind the output, named openly with
            their official brand glyphs (Simple Icons set) so merchants know
            exactly what's building their ads. Greyscale until hover, then
            true brand colour. */}
        <section className="lz-powered" aria-label="AI technology powering EasyMode">
          <span className="lz-eyebrow">{(t.powered || LANDING_I18N.en.powered!).eyebrow}</span>
          <div className="lz-pow-row">
            <span className="lz-pow"><img src="/ai-logos/claude.svg" alt="Claude logo" /><b>Claude</b><i>Anthropic</i></span>
            <span className="lz-pow"><img src="/ai-logos/deepmind.svg" alt="Google DeepMind logo" /><b>Nano&nbsp;Banana</b><i>Google DeepMind</i></span>
            <span className="lz-pow"><img src="/ai-logos/bytedance.svg" alt="ByteDance logo" /><b>Seedream</b><i>ByteDance</i></span>
            <span className="lz-pow"><img src="/ai-logos/kuaishou.svg" alt="Kuaishou logo" /><b>Kling&nbsp;AI</b><i>Kuaishou</i></span>
            <span className="lz-pow"><img src="/ai-logos/minimax.svg" alt="MiniMax logo" /><b>MiniMax</b><i>Speech&nbsp;&amp;&nbsp;Voice</i></span>
          </div>
          <p className="lz-pow-note">{(t.powered || LANDING_I18N.en.powered!).note}</p>
        </section>

        {/* Auto-posting strip — the pipeline doesn't stop at "here's your
            ad": it posts it. Same visual language as the AI strip above so
            the two read as one trust system. */}
        <section className="lz-autopost" aria-label="Automatic posting to social platforms">
          <span className="lz-eyebrow">{(t.autopost || LANDING_I18N.en.autopost!).eyebrow}</span>
          <div className="lz-pow-row">
            <span className="lz-pow"><img src="/ai-logos/tiktok.svg" alt="TikTok logo" /><b>TikTok</b></span>
            <span className="lz-pow"><img src="/ai-logos/instagram.svg" alt="Instagram logo" /><b>Instagram</b></span>
            <span className="lz-pow"><img src="/ai-logos/facebook.svg" alt="Facebook logo" /><b>Facebook</b></span>
          </div>
          <ul className="lz-ap-points">
            {(t.autopost || LANDING_I18N.en.autopost!).points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="lz-pow-note">{(t.autopost || LANDING_I18N.en.autopost!).note}</p>
        </section>

        <section className="lz-feats"><span className="lz-rose lz-rose-feats" aria-hidden="true" />
          {t.features.map((f) => (
            <div className="lz-card" key={f.title}>
              <div className="lz-ic"><FeatIcon name={f.icon} /></div>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </div>
          ))}
        </section>

        {/* Real output — these are the SAME live renders the app serves its
            pickers from (they self-forge on this server; no mock art). */}
        <section className="lz-show"><span className="lz-rose lz-rose-show" aria-hidden="true" />
          <span className="lz-eyebrow">{t.show.eyebrow}</span>
          <h2>{t.show.h2}</h2>
          <p className="lz-show-sub">{t.show.sub}</p>
          {/* Eight pieces. The "Social Proof" card is gone: an invented review signed "Verified Buyer" is not
              something to show as real (FTC). The Viral Post is its own copy with the stray "i" painted out —
              /ad-templates/format-tweet.jpg is the app's picker art and stays as it is. On a phone the two
              moving pieces each take a full row and the six stills sit two-up. */}
          <div className="lz-show-grid" ref={showRef}>
            <figure className="lz-show-card wide" key="commercial">
              <video className="lz-show-vid" src="/showcase/commercial.mp4?v=3" poster="/showcase/commercial-cover.jpg?v=2" preload="none" muted loop playsInline aria-label="EasyMode-generated commercial" />
              <figcaption><b>Commercial</b><span>A cinematic story ad — script, scenes &amp; voice by EasyMode</span></figcaption>
            </figure>
            <figure className="lz-show-card wide" key="creator-faceless">
              <video className="lz-show-vid" src="/showcase/creator-faceless.mp4" poster="/showcase/creator-faceless.jpg" preload="none" muted loop playsInline aria-label="An EasyMode faceless creator video" />
              <figcaption><b>Faceless video</b><span>From a prompt — script, voice &amp; word-synced captions. No store needed.</span></figcaption>
            </figure>
            {[
              "/heroes/avatar.jpg?v=2",
              "/style-tiles/cover.jpg?v=4",
              "/style-tiles/anthemcover.jpg?v=4",
              "/ad-templates/format-magazine.jpg?v=1",
              "/heroes/product.jpg?v=2",
              "/landing/viral-post.jpg?v=1",
            ].map((src, i) => (
              <figure className="lz-show-card" key={src}>
                <span className="lz-show-img" style={{ backgroundImage: `url(${src})` }} />
                <figcaption><b>{t.show.cards[i]?.label}</b><span>{t.show.cards[i]?.sub}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Pricing — rendered from the SAME plan-config the app bills from,
            so the public page can never drift from the real ladder. */}
        <section className="lz-price" id="pricing">
          <span className="lz-eyebrow">{t.price.eyebrow}</span>
          <h2>{E.h2}</h2>
          <p className="lz-show-sub">{E.sub}</p>
          {/* LEAD with the cheap hook: Free + Creator side by side (owner call).
              Creator's price/tokens come from plan-config so they never drift. */}
          <div className="lz-entry">
            <div className="lz-entry-card">
              <div className="lz-entry-name">{E.free.name}</div>
              <div className="lz-entry-amt">{E.free.amt}<small>{E.free.per || "forever"}</small></div>
              <ul className="lz-entry-feats">{E.free.feats.map((f) => <li key={f}>{f}</li>)}</ul>
              <a className="lz-entry-cta ghost" href="/web/signup">{E.free.cta} →</a>
            </div>
            <div className="lz-entry-card feat">
              <span className="lz-price-ribbon">{t.price.ribbon}</span>
              <div className="lz-entry-name">{CREATOR_TIER.name}</div>
              <div className="lz-entry-amt">${CREATOR_TIER.price}<small>{t.price.perMo}</small></div>
              <div className="lz-entry-tag">{E.creator.tagline.replace("{N}", CREATOR_TIER.monthlyTokens.toLocaleString())}</div>
              <ul className="lz-entry-feats">{E.creator.feats.map((f) => <li key={f}>{f}</li>)}</ul>
              <a className="lz-entry-cta" href="/web/signup">{E.creator.cta} →</a>
            </div>
          </div>
          <div className="lz-price-split"><span>{E.storeHdr}</span></div>
          <div className="lz-price-grid">
            {MARKETING_TIERS.map((tier) => (
              <div className={`lz-price-card${tier.highlight ? " feat" : ""}`} key={tier.key}>
                {/* one "Most popular" on the page — Creator's; the highlighted store plan is "Best for stores" */}
                {tier.highlight && <span className="lz-price-ribbon">{t.price.storeRibbon || LANDING_I18N.en.price.storeRibbon}</span>}
                <div className="lz-price-name">{tier.name}</div>
                <div className="lz-price-amt">${tier.price}<small>{t.price.perMo}</small></div>
                <div className="lz-price-alt">{t.price.yearAlt.replace("{Y}", annualPrice(tier).toLocaleString())}</div>
                <div className="lz-price-tok">
                  {/* was a 🪙 emoji inside the copy string, so it shipped in all
                      five languages and rendered as a different coin per OS */}
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"
                       strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.4" /><path d="M12 7.6v8.8M9.7 9.9h3.5a1.9 1.9 0 0 1 0 3.8h-3.5" />
                  </svg>
                  <span>{t.price.tokensMo.replace("{N}", tier.monthlyTokens.toLocaleString())}</span>
                </div>
                {/* Capacity line shows on EVERY language — hiding it from non-EN
                    cards made them shorter and dropped real info. The nouns fall
                    back to English (plan-config, same EN-fallback the page uses
                    throughout); the counts are already locale-formatted. */}
                <div className="lz-price-cap">{planCapacityLine(tier)}</div>
                <ul>{(t.price.tiers[tier.key as "STARTER" | "STUDIO" | "ANTHEM"] || tier.features).map((f: string) => <li key={f}>{f}</li>)}</ul>
                <a className="lz-price-cta" href="/web/signup">{t.price.cta}</a>
              </div>
            ))}
          </div>
          <div className="lz-price-note">{t.price.note}</div>
        </section>

        <section className="lz-faq">
          <span className="lz-eyebrow">{t.faq.eyebrow}</span>
          <h2>{t.faq.h2}</h2>
          <div className="lz-faq-list">
            {t.faq.items.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lz-compare">
          <span className="lz-eyebrow">{t.compare.eyebrow}</span>
          <h2>{t.compare.h2a}<span className="lz-vsname">{t.compare.h2b}</span></h2>
          <p className="lz-compare-sub">{t.compare.sub}</p>
          <div className="lz-vs">
            <div className="lz-vs-col them">
              <div className="lz-vs-h">{t.compare.themH}</div>
              <ul>{t.compare.them.map((l) => <li key={l}>{l}</li>)}</ul>
            </div>
            <div className="lz-vs-col us">
              <span className="lz-rose lz-rose-vs" aria-hidden="true" />
              <div className="lz-vs-h">{t.compare.usH}</div>
              <ul>{t.compare.us.map((l) => <li key={l}>{l}</li>)}</ul>
            </div>
          </div>
        </section>

        <section className="lz-band">
          <div className="lz-band-in">
            <span className="lz-rose lz-rose-band" aria-hidden="true" />
            <h2>{t.band.h2}</h2>
            <p>{t.band.p}</p>
            <a className="lz-cta gold" href="/web/signup"><span className="lz-arr-w">{t.band.cta}<span className="lz-arr">→</span></span></a>
          </div>
        </section>

        </main>
        <footer className="lz-foot">
          <div className="lz-brand small">
            <span className="lz-crest" style={{ width: 26, height: 26 }} aria-hidden="true">
              <img src="/helpurr-icon.png?v=3" alt="" />
            </span>
            {/* was ".io" — a domain we do not own, sitting two elements away
                from mailto:hello@easymodeapp.com. The header wordmark carries
                no TLD either; the real address is in the links below. */}
            <span>Easy<b>Mode</b></span>
          </div>
          <span className="lz-copy">{t.footer.copy}</span>
          <nav className="lz-footlinks" aria-label="Footer">
            <a href="#pricing">{FN.pricing}</a>
            <a href="/privacy">{FN.privacy}</a>
            <a href="/terms">{FN.terms}</a>
            <a href="mailto:hello@easymodeapp.com">{FN.contact}</a>
            <a href="mailto:partners@easymodeapp.com?subject=Affiliate%20program">{FN.affiliates}</a>
          </nav>
        </footer>
      </div>
    </>
  );
}

const CSS = `
/* Font is linked from the document head (app/root.tsx). An @import here
   cost three sequential round trips before any text rendered in Poppins. */
*{box-sizing:border-box}
html,body{margin:0;padding:0}
.lz{--paper:#F4F1E6;--card:#FDFCF7;--ink:#14201A;--ink2:#4A554E;--line:#E4DFCF;
  --green:#0C7A46;--green2:#0F9152;--green-deep:#0A3D26;--gold:#B08526;--gold-hi:#E7C879;--gold-deep:#7E5E13;--mint:#7FE0AC;
  position:relative;min-height:100vh;color:var(--ink);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;overflow-x:hidden;
  background:
    radial-gradient(60% 45% at 50% -5%,rgba(15,145,82,.13),transparent 60%),
    radial-gradient(50% 40% at 92% 4%,rgba(176,133,38,.10),transparent 60%),
    radial-gradient(46% 34% at 4% 46%,rgba(12,122,70,.075),transparent 66%),
    var(--paper);}
.lz-nav{display:flex;align-items:center;justify-content:space-between;max-width:1080px;margin:0 auto;padding:22px 26px;}
.lz-brand{display:flex;align-items:center;gap:9px;font-family:Poppins,sans-serif;font-weight:800;font-size:19px;letter-spacing:-.01em;color:var(--ink);min-width:0;overflow:hidden;white-space:nowrap;}
.lz-brand b{color:var(--gold);font-weight:800}
.lz-brand i{color:var(--gold);font-style:normal;font-size:.7em;opacity:.8}
.lz-brand.small{font-size:15px;opacity:.9}
.lz-navcta{font-family:Poppins,sans-serif;font-weight:800;font-size:13px;color:#fff;text-decoration:none;padding:10px 18px;border-radius:11px;white-space:nowrap;flex:0 0 auto;
  background:linear-gradient(165deg,#12A85E,#0B6B3E);box-shadow:0 5px 14px rgba(12,122,70,.28);transition:filter .12s;}
.lz-navlink{font-weight:700;font-size:13px;color:var(--ink2);text-decoration:none;white-space:nowrap;flex:0 0 auto;}
.lz-navlink:hover{color:var(--ink)}
/* the language pill (31px) and Log in (35px) get 44px to the finger, nothing moved — the lobby's own rule */
.lz-nav .lt-btn,.lz-navlink{position:relative;}
.lz-nav .lt-btn::after,.lz-navlink::after{content:"";position:absolute;inset:-7px -3px;}
.lz-lang{display:inline-flex;align-items:center;gap:5px;font-size:14px;}
.lz-lang select{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:9px;
  padding:6px 8px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;}
.lz-alt{color:var(--green);font-weight:600;}
.lz-navcta:hover{filter:brightness(1.05)}
.lz-hero{max-width:820px;margin:0 auto;padding:52px 26px 30px;text-align:center;}
.lz-eyebrow{font-size:12px;font-weight:800;letter-spacing:.22em;text-transform:uppercase;color:var(--green);display:block;margin-bottom:22px;}
.lz-hero h1{font-family:Poppins,sans-serif;font-weight:800;font-size:clamp(34px,6.4vw,58px);line-height:1.05;letter-spacing:-.03em;margin:0 0 20px;text-wrap:balance;color:var(--ink);}
.lz-grad{background:linear-gradient(100deg,var(--green2),#12A85E 45%,var(--gold));-webkit-background-clip:text;background-clip:text;color:transparent;}
/* ONE gold glint across the brand words on load — light passing over a gilt title, once, then still. The
   glint is a second layer three times the words' width, parked past their right edge at rest; it crosses
   once, left to right. Reduce motion: no glint — the layer stays parked, so nothing shows. */
.lz-grad{background-image:linear-gradient(100deg,transparent 43%,#E9B949 47.5%,#FFF0C4 50%,#E9B949 52.5%,transparent 57%),linear-gradient(100deg,var(--green2),#12A85E 45%,var(--gold));
  background-size:300% 100%,100% 100%;background-repeat:no-repeat;background-position:0 0,0 0;
  animation:lz-glint 1.6s cubic-bezier(.35,.1,.25,1) .6s 1 both;}
@keyframes lz-glint{from{background-position:100% 0,0 0}to{background-position:0 0,0 0}}
@media (prefers-reduced-motion:reduce){.lz-grad{animation:none}}
.lz-sub{font-size:clamp(15px,2.2vw,18px);line-height:1.62;color:var(--ink2);max-width:600px;margin:0 auto 30px;}
.lz-ctas{display:flex;flex-direction:column;align-items:center;gap:11px;}
.lz-cta{position:relative;overflow:hidden;display:inline-flex;isolation:isolate;text-decoration:none;border-radius:15px;padding:2px;
  background:
    repeating-linear-gradient(57deg,rgba(255,220,120,.12) 0 1px,transparent 1px 8px),
    repeating-linear-gradient(123deg,rgba(255,220,120,.09) 0 1px,transparent 1px 8px),
    linear-gradient(165deg,#12A85E,#0B6B3E);
  box-shadow:0 6px 0 #064e2e,0 16px 36px rgba(12,122,70,.34);transition:transform .09s,filter .12s;}
/* The real GStyle rosette, not an approximation. Conic gradients were used
   here to keep the public page light, but the figure is overlapping petal
   loops — rays and rings never looked like it, and it read as a plain disc.
   One cached SVG shared with the app is the honest version. */
/* Masked, not drawn: the SVG's stroke colour is fixed, and masking lets the
   gold be chosen per surface. The right side of each button also darkens —
   in the app the rosette sits on a dark green card, which is the only reason
   thin gold lines read as gold. On flat bright #12A85E they have no contrast
   and come out as pale green scribble. */
.lz-cta::after,.lz-navcta::after,.lz-price-cta::after{content:"";position:absolute;z-index:-1;top:50%;pointer-events:none;background:#FFD24A;
  -webkit-mask-image:url(/gstyle-rosette.svg);-webkit-mask-size:contain;-webkit-mask-position:center;-webkit-mask-repeat:no-repeat;
  mask-image:url(/gstyle-rosette.svg);mask-size:contain;mask-position:center;mask-repeat:no-repeat;
  animation:lz-medallion 60s linear infinite;}
/* Far enough right that the rosette's hollow centre clears the edge — closer
   in, the centre reads as a dark smudge sitting on the button. */
.lz-cta{background:
    repeating-linear-gradient(57deg,rgba(255,220,120,.12) 0 1px,transparent 1px 8px),
    repeating-linear-gradient(123deg,rgba(255,220,120,.09) 0 1px,transparent 1px 8px),
    linear-gradient(100deg,#12A85E 38%,#0A6A3D 78%,#075530),
    linear-gradient(165deg,#12A85E,#0B6B3E);}
.lz-navcta{background:
    linear-gradient(100deg,#12A85E 58%,#0B7443 86%,#095F36),
    linear-gradient(165deg,#12A85E,#0B6B3E);}
@keyframes lz-medallion{to{transform:rotate(360deg)}}
/* Every green button on the page carries the same gold rule + rosette. */
.lz-navcta,.lz-price-cta,.lz-entry-cta:not(.ghost){position:relative;isolation:isolate;overflow:hidden;}
.lz-navcta::before,.lz-price-cta::before,.lz-entry-cta:not(.ghost)::before{content:"";position:absolute;inset:4px;border:1px solid rgba(255,210,74,.42);
  border-radius:8px;pointer-events:none;}
.lz-price-cta::before,.lz-entry-cta:not(.ghost)::before{border-radius:9px;}
@media (prefers-reduced-motion:reduce){.lz-cta::after,.lz-navcta::after,.lz-price-cta::after{animation:none}}
.lz-cta::before{content:"";position:absolute;inset:6px;border:1px solid rgba(255,210,74,.45);border-radius:11px;pointer-events:none;z-index:1;}
.lz-cta:hover{filter:brightness(1.05)}
.lz-cta:active{transform:translateY(3px);box-shadow:0 3px 0 #064e2e,0 8px 18px rgba(12,122,70,.3)}
.lz-arr-w{display:inline-flex;align-items:center;gap:10px;font-family:Poppins,sans-serif;font-weight:800;font-size:16px;color:#fff;padding:15px 30px;}
.lz-arr{transition:transform .15s}
.lz-cta:hover .lz-arr{transform:translateX(3px)}
.lz-note{font-size:12.5px;color:var(--ink2);opacity:.85}
.lz-show-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;}
.lz-feats{position:relative;}
.lz-show{position:relative;}
.lz-rose-feats{position:absolute;top:-70px;right:-120px;transform:scale(.75);opacity:.5;pointer-events:none;}
.lz-rose-show{position:absolute;bottom:-60px;left:-130px;transform:scale(.7);opacity:.5;pointer-events:none;}
.lz-card{display:flex;flex-direction:column;min-height:200px;}
.lz-card .lz-ic{width:56px;height:56px;display:grid;place-items:center;}
.lz-heroshow{margin:40px auto 0;max-width:340px;position:relative;}
.lz-herorow{display:flex;align-items:center;justify-content:center;gap:26px;}
.lz-herovid{width:100%;max-width:340px;aspect-ratio:9/16;object-fit:cover;border-radius:22px;display:block;
  border:1px solid rgba(20,60,40,.18);box-shadow:0 24px 60px -18px rgba(15,55,35,.38),0 4px 14px rgba(15,55,35,.14);background:#0c120e;}
.lz-flank{display:none;width:236px;aspect-ratio:9/16;object-fit:cover;border-radius:18px;
  border:1px solid rgba(20,60,40,.14);box-shadow:0 18px 44px -16px rgba(15,55,35,.3),0 3px 10px rgba(15,55,35,.1);background:#0c120e;opacity:.96;}
@media (min-width:1024px){
  .lz-heroshow{max-width:960px;}
  .lz-flank{display:block;}
}
.lz-herotag{display:block;margin-top:12px;font-size:12px;font-weight:700;color:var(--ink2,#3d4340);opacity:.85;text-align:center;letter-spacing:.02em;}
/* the lobby's tungsten lamp (AuthLobby .lb-rail i), one bulb on its 2.4s chase curve */
.lz-lamp{display:inline-block;width:7px;height:7px;margin-inline-end:8px;vertical-align:1px;border-radius:50%;
  background:radial-gradient(circle at 42% 36%,#FFFDF2 0,#FFF1BD 22%,#FFC95A 50%,#E08A1E 78%,#9A5410 100%);
  box-shadow:0 0 5px 1px rgba(255,190,90,.8),0 0 12px 3px rgba(255,160,50,.34);animation:lz-lamp 2.4s linear infinite;}
@keyframes lz-lamp{0%{opacity:.56}6%,26%{opacity:1}54%,100%{opacity:.56}}
@media (prefers-reduced-motion:reduce){.lz-lamp{animation:none;opacity:1}}
/* TAP FOR SOUND — the clip is voiced; this (or a tap on the clip) is the only thing that unmutes it.
   The pill is 36px to the eye, 44px to the finger (the header's invisible hit-area trick). */
.lz-herovid{cursor:pointer;}
.lz-sound{position:relative;display:flex;align-items:center;gap:6px;width:fit-content;margin:8px auto 0;min-height:36px;padding:0 14px 0 12px;
  border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--green);font:700 12px Inter,sans-serif;cursor:pointer;
  box-shadow:0 2px 6px rgba(20,32,26,.06);transition:border-color .12s,color .12s;}
.lz-sound::after{content:"";position:absolute;inset:-4px -2px;}
.lz-sound:hover{border-color:var(--green2);}
.lz-sound.on{color:var(--gold-deep);border-color:rgba(176,133,38,.5);}
/* (each link was a 15px-tall line at 3.8:1; now a 45px row at full ink, the same 18px apart) */
.lz-footlinks{display:flex;gap:0 8px;flex-wrap:wrap;justify-content:center;margin-top:6px;}
.lz-footlinks a{font-size:12.5px;font-weight:700;color:var(--ink2,#3d4340);text-decoration:none;display:inline-block;padding:15px 5px;}
.lz-footlinks a:hover{opacity:1;text-decoration:underline;}
/* reduce motion: the clip's still stands where the clip stood — above its caption (an ::after came last, under it) */
@media (prefers-reduced-motion: reduce){.lz-herovid{display:none}.lz-flank{display:none}.lz-sound{display:none}.lz-heroshow{display:flex;flex-direction:column;}.lz-heroshow::after{content:"";display:block;order:-1;width:100%;max-width:340px;align-self:center;aspect-ratio:9/16;border-radius:22px;background:url('/landing/hero-wall.jpg?v=1') center/cover;}}
.lz-stats{display:inline-flex;align-items:center;gap:24px;margin-top:42px;padding:16px 28px;border-radius:16px;
  background:linear-gradient(178deg,#FEFDF9,#F7F6EB);border:1px solid #D7DCCB;
  box-shadow:0 10px 30px rgba(20,32,26,.07),inset 0 1px 0 rgba(255,255,255,.85);}
.lz-stats>div{text-align:center}
.lz-stats b{display:block;font-family:Poppins,sans-serif;font-weight:800;font-size:26px;color:var(--green);line-height:1;}
.lz-stats span{font-size:11px;color:var(--ink2)}
.lz-div{width:1px;height:30px;background:var(--line)}
/* The AI trust strip. Quiet by design: wordmarks sit muted until hover so
   the strip reads as infrastructure, not advertising for someone else. */
/* TWO PATHS row — the Create vs Market split under the hero. */
.lz-paths{max-width:960px;margin:38px auto 0;padding:0 26px;text-align:center;}
.lz-paths-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:4px;text-align:left;}
.lz-path{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;text-decoration:none;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:24px 24px 22px;transition:transform .14s,box-shadow .14s,border-color .14s;}
.lz-path:hover{transform:translateY(-3px);box-shadow:0 20px 44px -22px rgba(20,32,26,.4);}
.lz-path-cr:hover{border-color:var(--gold);}
.lz-path-mk:hover{border-color:var(--green2);}
.lz-path-ico{width:46px;height:46px;border-radius:13px;display:grid;place-items:center;margin-bottom:12px;}
.lz-path-cr .lz-path-ico{background:rgba(176,133,38,.14);color:var(--gold-deep);}
.lz-path-mk .lz-path-ico{background:rgba(12,122,70,.1);color:var(--green);}
.lz-path b{font-family:Poppins,sans-serif;font-weight:800;font-size:20px;color:var(--ink);}
.lz-path p{font-size:14px;line-height:1.5;color:var(--ink2);margin:5px 0 12px;}
.lz-path-go{font-family:Poppins,sans-serif;font-weight:800;font-size:13.5px;display:inline-flex;align-items:center;gap:6px;}
.lz-path-cr .lz-path-go{color:var(--gold-deep);}
.lz-path-mk .lz-path-go{color:var(--green);}
.lz-path:hover .lz-arr{transform:translateX(3px);}
@media(max-width:640px){.lz-paths-grid{grid-template-columns:1fr}.lz-paths{margin-top:30px}}
/* Anonymous Helpurr chat — the no-signup front door, on-brand green/cream. */
.lz-chat{max-width:720px;margin:52px auto 0;padding:0 26px;text-align:center;}
.lz-chatbox{margin-top:22px;text-align:left;background:var(--card,#FDFCF7);border:1px solid #D7DCCB;border-radius:20px;
  box-shadow:0 14px 40px rgba(20,32,26,.1),inset 0 1px 0 rgba(255,255,255,.8);overflow:hidden;}
.lz-chat-stream{min-height:210px;max-height:420px;overflow-y:auto;padding:20px;display:flex;flex-direction:column;gap:12px;}
.lz-chat-empty{margin:auto;max-width:440px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;padding:14px 0;}
.lz-chat-empty p{font-size:15px;color:var(--ink,#14201A);line-height:1.5;margin:0;}
.lz-chat-ava{width:52px;height:52px;border-radius:50%;overflow:hidden;background:#EAF3DE;border:1px solid #CFE0B8;flex:0 0 auto;display:grid;place-items:center;}
.lz-chat-ava img{width:100%;height:100%;object-fit:cover;image-rendering:pixelated;}
.lz-chat-ava.sm{width:28px;height:28px;}
.lz-chat-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:2px;}
.lz-chat-chips button{font:600 12.5px Inter,sans-serif;color:var(--green,#0C7A46);background:#F0FAF4;border:1px solid #BFE2CD;border-radius:999px;padding:8px 13px;min-height:44px;cursor:pointer;transition:background .12s;}
.lz-chat-chips button:hover{background:#E2F3E9;}
.lz-cmsg{display:flex;gap:9px;align-items:flex-end;max-width:85%;}
.lz-cmsg.user{margin-left:auto;flex-direction:row-reverse;}
.lz-cmsg-tx{font-size:14.5px;line-height:1.5;padding:10px 14px;border-radius:16px;white-space:pre-wrap;word-break:break-word;}
.lz-cmsg.user .lz-cmsg-tx{background:linear-gradient(165deg,#12A85E,#0B6B3E);color:#fff;border-bottom-right-radius:5px;}
.lz-cmsg.assistant .lz-cmsg-tx{background:var(--paper,#F4F1E6);color:var(--ink,#14201A);border:1px solid var(--line,#E4DFCF);border-bottom-left-radius:5px;}
.lz-chat-in{display:flex;gap:6px;align-items:center;margin:14px 16px 16px;padding:5px 7px 5px 22px;border:1px solid var(--line,#E4DFCF);border-radius:30px;background:#fff;box-shadow:0 1px 6px rgba(20,32,26,.07);transition:box-shadow .16s,border-color .16s;}
.lz-chat-in:focus-within{box-shadow:0 6px 22px rgba(20,32,26,.13);border-color:var(--green2,#12A85E);}
/* Composer is a textarea (Enter sends, Shift+Enter = newline) to match the
   in-app chat — it grows with field-sizing where supported, else scrolls.
   16px, not 15.5: an iPhone zooms the whole page into any field under 16px. */
.lz-chat-in textarea{flex:1;min-width:0;border:0;padding:11px 0;font:inherit;font-size:16px;line-height:1.4;color:var(--ink,#14201A);background:none;resize:none;max-height:120px;overflow-y:auto;field-sizing:content;}
.lz-chat-in textarea:focus{outline:none;}
.lz-chat-in textarea::placeholder{color:var(--ink2,#8A968E);}
.lz-chat-in button{flex:0 0 auto;width:40px;height:40px;border:0;border-radius:50%;background:linear-gradient(165deg,#12A85E,#0B6B3E);color:#fff;font-size:17px;cursor:pointer;display:grid;place-items:center;transition:transform .12s,box-shadow .12s;}
.lz-chat-in button:hover:not(:disabled){transform:scale(1.06);box-shadow:0 4px 12px rgba(12,122,70,.3);}
.lz-chat-in button:disabled{opacity:.4;cursor:default;}
/* Animated typing indicator — three dots bouncing in sequence. Reduced-motion
   users get a static row of dots (no bounce) via the media query below. */
.lz-typing{display:inline-flex;gap:4px;align-items:center;padding:3px 0;}
.lz-typing i{width:7px;height:7px;border-radius:50%;background:var(--green2,#12A85E);opacity:.5;animation:lz-typing 1.2s ease-in-out infinite;}
.lz-typing i:nth-child(2){animation-delay:.18s;}
.lz-typing i:nth-child(3){animation-delay:.36s;}
@keyframes lz-typing{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-4px);opacity:1}}
@media (prefers-reduced-motion:reduce){.lz-typing i{animation:none;opacity:.6}}
/* One-tap Retry inside the error bubble — reuses the pill chip look. */
.lz-chat-retry{display:inline-flex;align-items:center;gap:4px;margin-left:10px;vertical-align:baseline;font:700 12.5px Inter,sans-serif;color:var(--green,#0C7A46);background:#F0FAF4;border:1px solid #BFE2CD;border-radius:999px;padding:4px 11px;cursor:pointer;transition:background .12s;}
.lz-chat-retry:hover{background:#E2F3E9;}
.lz-chat-cap{padding:18px 16px;border-top:1px solid var(--line,#E4DFCF);background:#FCFBF5;text-align:center;}
.lz-chat-cap p{font-size:14px;color:var(--ink,#14201A);margin:0 0 12px;line-height:1.5;}
.lz-chat-cap .lz-navcta{display:inline-block;}
.lz-chat-foot{font-size:12px;color:var(--ink2,#4A554E);text-align:center;padding:10px 16px;border-top:1px solid var(--line,#E4DFCF);opacity:.92;}
.lz-chat-foot a{color:var(--green,#0C7A46);font-weight:700;text-decoration:none;}
.lz-chat-foot a:hover{text-decoration:underline;}
@media(max-width:620px){.lz-chat{padding:0 16px;}.lz-cmsg{max-width:92%;}}
.lz-powered{max-width:900px;margin:44px auto 0;padding:0 26px;text-align:center;}
.lz-autopost{max-width:900px;margin:40px auto 0;padding:0 26px;text-align:center;}
.lz-ap-points{list-style:none;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 10px;margin:16px 0 18px;padding:0;}
.lz-ap-points li{font-size:12.5px;font-weight:700;color:var(--ink2,#3d4340);border:1px solid var(--line,#e4e1d5);
  border-radius:999px;padding:7px 13px;background:rgba(255,255,255,.6);}
.lz-ap-points li::before{content:"✓";margin-right:7px;color:#1f7a4d;font-weight:900;}
.lz-pow-row{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 34px;margin:18px 0 14px;}
.lz-pow{display:inline-flex;flex-direction:column;align-items:center;gap:4px;opacity:.62;filter:grayscale(1);transition:opacity .2s,filter .2s;}
.lz-pow:hover,.lz-pow:focus-within{opacity:1;filter:none;}
/* Touch devices have no :hover, so the strip would stay greyed forever on a
   phone. Coarse pointers get the brand colour always-on — the strip is meant
   to reassure, not to require a mouse-over nobody can perform. */
@media (hover:none){.lz-pow{opacity:1;filter:none;}}
.lz-pow img{width:26px;height:26px;display:block;}
.lz-pow b{font-family:Poppins,sans-serif;font-weight:700;font-size:17px;letter-spacing:-.01em;color:var(--ink);}
.lz-pow i{font-style:normal;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink2);opacity:.75;}
.lz-pow-note{max-width:560px;margin:0 auto;font-size:13.5px;line-height:1.55;color:var(--ink2);opacity:.85;}
@media(max-width:620px){.lz-pow-row{gap:12px 22px;}.lz-pow b{font-size:15px;}}
/* Fixed 4-up, not auto-fit. auto-fit resolved to 5 columns at this max-width,
   so the 8 cards landed 5 + 3 and the second row trailed off with two empty
   slots — the one thing on the page that looked unfinished. 4 x 2 is even. */
.lz-feats{max-width:1000px;margin:56px auto 0;padding:0 26px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;}
.lz-card{background:linear-gradient(178deg,#FEFDF9,#F7F6EB);border:1px solid #D7DCCB;border-radius:18px;padding:22px 20px;
  box-shadow:0 3px 12px rgba(20,32,26,.06),inset 0 1px 0 rgba(255,255,255,.8);
  transition:transform .12s,border-color .12s,box-shadow .12s;}
.lz-card:hover{transform:translateY(-4px);border-color:var(--green2);box-shadow:0 16px 40px rgba(12,122,70,.14)}
.lz-ic{width:46px;height:46px;display:grid;place-items:center;color:var(--green,#0C7A46);border-radius:13px;margin-bottom:14px;
  background:rgba(12,122,70,.09);box-shadow:inset 0 0 0 1px rgba(12,122,70,.2);}
.lz-card h3{font-family:Poppins,sans-serif;font-weight:700;font-size:16px;margin:0 0 7px;letter-spacing:-.01em;color:var(--ink);}
.lz-card p{font-size:13.5px;line-height:1.55;color:var(--ink2);margin:0;}
.lz-show,.lz-price,.lz-faq{max-width:1000px;margin:72px auto 0;padding:0 26px;text-align:center;}
.lz-show h2,.lz-price h2,.lz-faq h2,.lz-chat h2{font-family:Poppins,sans-serif;font-weight:800;font-size:clamp(24px,4vw,34px);letter-spacing:-.02em;margin:10px 0 8px;color:var(--ink);text-wrap:balance;}
.lz-show-sub{font-size:15.5px;color:var(--ink2);margin:0 auto 28px;max-width:56ch;line-height:1.55;}
/* Eight pieces: four across, two even rows (auto-fit left 5 + 3 on a desktop and one card a row — 30% of
   the page — on a phone). A phone goes two-up, the two moving pieces each a full row, so no card is orphaned. */
.lz-show-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;}
/* (four across needs ~860px: under it the cards were ~140px wide, captions ran to four lines and the faceless
   clip's burnt-in words sat on its card caption — so a small tablet goes two-up too, the clips side by side) */
@media(max-width:860px){.lz-show-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}}
@media(max-width:620px){
  .lz-show-card.wide{grid-column:1/-1;aspect-ratio:4/5;}
}
/* the faceless clip burns its word-captions in at ~73% of its height — centred, they ran under the card's own
   caption ("DOESN'T JUST FIND" over "Faceless video"); held to the bottom they sit just above it */
.lz-show-vid[src*="creator-faceless"]{object-position:center bottom;}
.lz-show-card{position:relative;margin:0;aspect-ratio:3/4;background:#0F1512;border:1px solid #D7DCCB;border-radius:18px;overflow:hidden;box-shadow:0 3px 12px rgba(20,32,26,.06);transition:transform .12s,box-shadow .12s;}
.lz-show-card:hover{transform:translateY(-4px);box-shadow:0 16px 40px rgba(12,122,70,.14);}
.lz-show-img{position:absolute;inset:0;display:block;background-size:cover;background-position:center 20%;}
/* The magazine's type runs edge to edge, so a 3:4 crop of its square cut the
   cover mid-word ("ASYMOD"). It shows whole; its white page fills the band above. */
.lz-show-img[style*="format-magazine"]{background-size:contain;background-repeat:no-repeat;background-position:center bottom;background-color:#fff;}
.lz-show-card figcaption{position:absolute;left:0;right:0;bottom:0;padding:30px 12px 11px;text-align:left;background:linear-gradient(180deg,rgba(8,12,10,0),rgba(8,12,10,.55) 40%,rgba(8,12,10,.86));}
.lz-show-card b{display:block;font-family:Poppins,sans-serif;font-size:13.5px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.4);}
.lz-show-card span:not(.lz-show-img){font-size:11.5px;color:rgba(255,255,255,.88);line-height:1.4;display:block;text-shadow:0 1px 2px rgba(0,0,0,.4);}
.lz-price-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:18px;text-align:left;margin-top:26px;}
.lz-price-card{position:relative;background:linear-gradient(178deg,#FEFDF9,#F7F6EB);border:1px solid #D7DCCB;border-radius:20px;padding:26px 24px;
  box-shadow:0 3px 12px rgba(20,32,26,.06),inset 0 1px 0 rgba(255,255,255,.8);display:flex;flex-direction:column;}
.lz-price-card.feat{border-color:rgba(18,168,94,.55);box-shadow:0 18px 44px rgba(12,122,70,.16);}
.lz-price-ribbon{position:absolute;top:-11px;left:50%;transform:translateX(-50%);padding:4px 14px;border-radius:999px;font-family:Poppins,sans-serif;font-weight:800;font-size:11px;color:#fff;background:linear-gradient(165deg,#12A85E,#0B6B3E);box-shadow:0 4px 10px rgba(12,122,70,.3);}
.lz-price-name{font-family:Poppins,sans-serif;font-weight:800;font-size:18px;color:var(--ink);}
.lz-price-amt{font-family:Poppins,sans-serif;font-weight:800;font-size:38px;color:var(--green);margin-top:6px;}
.lz-price-amt small{font-size:15px;color:var(--ink2);font-weight:600;}
.lz-price-alt{font-size:12px;color:var(--ink2);margin-top:2px;}
.lz-price-tok{display:flex;align-items:center;gap:6px;justify-content:flex-start;margin-top:14px;font-weight:700;font-size:13.5px;color:var(--gold-deep);}
.lz-price-cap{font-size:12.5px;color:var(--ink2);margin-top:3px;}
.lz-price-card ul{list-style:none;margin:16px 0 18px;padding:0;display:flex;flex-direction:column;gap:9px;flex:1;}
.lz-price-card li{position:relative;padding-left:24px;font-size:13.5px;line-height:1.45;color:var(--ink2);}
.lz-price-card li::before{content:"✓";position:absolute;left:2px;color:var(--green2);font-weight:900;}
.lz-price-cta{display:block;text-align:center;text-decoration:none;font-family:Poppins,sans-serif;font-weight:800;font-size:14px;color:#fff;padding:13px 18px;border-radius:13px;box-shadow:0 5px 14px rgba(12,122,70,.28);transition:filter .12s;
  background:linear-gradient(100deg,#12A85E 38%,#0A6A3D 78%,#075530),linear-gradient(165deg,#12A85E,#0B6B3E);}
.lz-price-cta:hover{filter:brightness(1.06);}
.lz-price-note{margin-top:20px;font-size:13px;color:var(--ink2);}
/* Free + Creator lead pair — the cheap hook up top; the marketing tiers follow
   under a "Selling a store?" divider. */
.lz-entry{max-width:720px;margin:26px auto 0;display:grid;grid-template-columns:1fr 1fr;gap:18px;text-align:left;}
.lz-entry-card{position:relative;display:flex;flex-direction:column;background:linear-gradient(178deg,#FEFDF9,#F7F6EB);border:1px solid #D7DCCB;border-radius:20px;padding:26px 24px;
  box-shadow:0 3px 12px rgba(20,32,26,.06),inset 0 1px 0 rgba(255,255,255,.8);}
.lz-entry-card.feat{border-color:rgba(18,168,94,.55);box-shadow:0 18px 44px rgba(12,122,70,.16);}
.lz-entry-name{font:800 18px Poppins,sans-serif;color:var(--ink);}
.lz-entry-amt{font:800 38px Poppins,sans-serif;color:var(--green);margin-top:6px;line-height:1;}
.lz-entry-amt small{font-size:15px;color:var(--ink2);font-weight:600;margin-left:3px;}
.lz-entry-tag{font-size:12.5px;color:var(--gold-deep);font-weight:700;margin-top:6px;}
.lz-entry-feats{list-style:none;margin:16px 0 18px;padding:0;display:flex;flex-direction:column;gap:9px;flex:1;}
.lz-entry-feats li{position:relative;padding-left:24px;font-size:13.5px;line-height:1.45;color:var(--ink2);}
.lz-entry-feats li::before{content:"✓";position:absolute;left:2px;color:var(--green2);font-weight:900;}
.lz-entry-cta{display:block;text-align:center;text-decoration:none;font-family:Poppins,sans-serif;font-weight:800;font-size:14px;color:#fff;padding:13px 18px;border-radius:13px;box-shadow:0 5px 14px rgba(12,122,70,.28);transition:filter .12s;
  background:linear-gradient(100deg,#12A85E 38%,#0A6A3D 78%,#075530),linear-gradient(165deg,#12A85E,#0B6B3E);}
.lz-entry-cta.ghost{color:var(--green);background:#fff;border:1px solid var(--green2);box-shadow:none;}
.lz-entry-cta:hover{filter:brightness(1.05);}
.lz-entry-cta.ghost:hover{background:#F0FAF4;filter:none;}
.lz-price-split{display:flex;align-items:center;gap:14px;max-width:720px;margin:36px auto 0;color:var(--ink2);}
.lz-price-split::before,.lz-price-split::after{content:"";flex:1;height:1px;background:var(--line);}
.lz-price-split span{font:700 13px Poppins,sans-serif;white-space:nowrap;}
@media(max-width:640px){.lz-entry{grid-template-columns:1fr;max-width:420px;}}
.lz-faq-list{max-width:660px;margin:26px auto 0;display:flex;flex-direction:column;gap:10px;text-align:left;}
/* The padding lives on the question, not the card, so a tap anywhere on the
   card opens it (it was only the 21px line of text). Same look, open or shut. */
.lz-faq details{background:linear-gradient(178deg,#FEFDF9,#F7F6EB);border:1px solid #D7DCCB;border-radius:14px;padding:0;
  box-shadow:0 2px 8px rgba(20,32,26,.05),inset 0 1px 0 rgba(255,255,255,.8);}
.lz-faq summary{cursor:pointer;padding:15px 18px;font-family:Poppins,sans-serif;font-weight:700;font-size:14.5px;color:var(--ink);}
.lz-faq p{font-size:13.5px;line-height:1.6;color:var(--ink2);margin:-5px 18px 17px;}
.lz-compare{max-width:920px;margin:72px auto 0;padding:0 26px;text-align:center;}
.lz-vsname{color:var(--green2,#12A85E);}
.lz-compare h2{font-family:Poppins,sans-serif;font-weight:800;font-size:clamp(24px,4vw,34px);letter-spacing:-.02em;margin:10px 0 8px;color:var(--ink);text-wrap:balance;}
.lz-compare-sub{font-size:15.5px;color:var(--ink2);margin:0 auto 30px;max-width:52ch;line-height:1.55;}
.lz-vs{display:grid;grid-template-columns:1fr 1fr;gap:16px;text-align:left;}
.lz-vs-col{border-radius:18px;padding:24px 22px;}
.lz-vs-col.them{background:linear-gradient(178deg,#FEFDF9,#F7F6EB);border:1px solid #D7DCCB;box-shadow:0 3px 12px rgba(20,32,26,.06),inset 0 1px 0 rgba(255,255,255,.8);}
.lz-vs-col.us{position:relative;overflow:hidden;isolation:isolate;color:#EAF4EE;
  background:repeating-linear-gradient(57deg,rgba(255,214,102,.06) 0 1px,transparent 1px 7px),repeating-linear-gradient(123deg,rgba(255,214,102,.05) 0 1px,transparent 1px 7px),linear-gradient(160deg,#0E5233,#0A3421 58%,#062417);
  border:1px solid rgba(231,200,121,.34);box-shadow:0 18px 44px rgba(8,42,26,.32);}
.lz-vs-h{font-family:Poppins,sans-serif;font-weight:800;font-size:13px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:14px;}
.lz-vs-col.them .lz-vs-h{color:var(--ink2);}
.lz-vs-col.us .lz-vs-h{color:var(--gold-hi,#E7C879);}
.lz-vs-col ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:11px;}
.lz-vs-col li{position:relative;padding-left:26px;font-size:14px;line-height:1.45;}
.lz-vs-col.them li{color:var(--ink2);}
.lz-vs-col.them li::before{content:"–";position:absolute;left:6px;color:#B0A98E;font-weight:800;}
.lz-vs-col.us li{color:#EAF4EE;}
.lz-vs-col.us li::before{content:"✓";position:absolute;left:2px;color:var(--mint);font-weight:900;}
@media(max-width:600px){.lz-vs{grid-template-columns:1fr}}
/* GStyle rosettes — the REAL engine-turned figure, the same hypotrochoid the
   embedded app spins, served as an asset. Conic gradients can only fake radial
   spokes; this shape is built from overlapping petal loops, and that is what
   makes it shimmer. Gold cut on the dark bands, green cut on cream where gold
   would simply vanish. */
.lz-rose{position:absolute;pointer-events:none;z-index:0;
  background:url(/gstyle-rosette.svg) center/contain no-repeat;
  animation:lz-medallion 44s linear infinite;}
/* isolation, or the hero rosette is invisible: .lz is position:relative with
   z-index:auto, so it makes no stacking context, and a z-index:-1 child of
   .lz-hero escapes all the way behind .lz's own background. */
.lz-hero{position:relative;isolation:isolate;}
/* The gold flower, front and centre of the hero — the mark people recognise
   from the app. It was the green cut parked so far off the right edge that a
   phone never saw it at all. */
.lz-rose-hero{right:-120px;top:-70px;width:440px;height:440px;opacity:.34;z-index:-1;}
@media(max-width:620px){.lz-rose-hero{right:-150px;top:-40px;width:400px;height:400px;opacity:.28;}}
.lz-rose-band{right:-110px;top:50%;width:430px;height:430px;margin-top:-215px;opacity:.3;}
.lz-rose-vs{right:-155px;bottom:-155px;width:310px;height:310px;opacity:.26;}
/* On a phone or an upright tablet the band's rosette sits square behind the
   words, the hollow centre a dark hole in the paragraph; on a phone the vs one
   does the same to the list. There each becomes a small
   corner flourish, as the hero's does. (Wider, the vs one is centred on its
   bottom corner: anywhere further in, its hollow lands on "anything" or
   "products".) */
@media(max-width:960px){.lz-rose-band{right:-150px;top:-150px;margin-top:0;width:300px;height:300px;opacity:.2;}}
@media(max-width:620px){.lz-rose-vs{right:-150px;top:-150px;bottom:auto;width:300px;height:300px;opacity:.2;}}
/* (:not(.lz-rose) — the bare ">*" also caught the rosettes, made them relative
   inline spans, and an inline span ignores its width: both measured 0x0.) */
.lz-band-in>*:not(.lz-rose){position:relative;z-index:1;}
.lz-band-in .lz-rose{z-index:0;}
.lz-vs-col.us>*:not(.lz-rose){position:relative;z-index:1;}
.lz-vs-col.us .lz-rose{z-index:0;}
@media (prefers-reduced-motion:reduce){.lz-rose{animation:none}}
.lz-band{max-width:1000px;margin:64px auto 0;padding:0 26px;}
.lz-band-in{position:relative;isolation:isolate;overflow:hidden;text-align:center;border-radius:24px;padding:52px 32px;color:#EAF4EE;
  background:
    repeating-linear-gradient(57deg,rgba(255,214,102,.06) 0 1px,transparent 1px 7px),
    repeating-linear-gradient(123deg,rgba(255,214,102,.05) 0 1px,transparent 1px 7px),
    linear-gradient(160deg,#0E5233,#0A3421 55%,#072617);
  border:1px solid rgba(231,200,121,.34);box-shadow:0 24px 60px rgba(8,42,26,.4);}
.lz-band-in::before{content:"";position:absolute;inset:12px;border:1px solid rgba(255,210,74,.28);border-radius:16px;pointer-events:none;}
.lz-band-in h2{font-family:Poppins,sans-serif;font-weight:800;font-size:clamp(24px,4vw,34px);letter-spacing:-.02em;margin:0 0 12px;color:#F4EAC8;text-wrap:balance;}
.lz-band-in p{font-size:15.5px;color:rgba(220,240,225,.82);margin:0 auto 26px;max-width:480px;line-height:1.55;}
.lz-foot{max-width:1000px;margin:56px auto 0;padding:24px 26px 40px;display:flex;align-items:center;justify-content:space-between;
  border-top:1px solid var(--line);flex-wrap:wrap;gap:12px;}
.lz-copy{font-size:12.5px;color:var(--ink2);}
/* The mark: the raw tile is deep green and reads as a dark blob on cream, so
   it's set in a gold-rimmed crest and lifted — an emblem, not a smudge. */
.lz-crest{position:relative;flex:0 0 auto;display:inline-grid;place-items:center;border-radius:9px;overflow:hidden;
  border:1.5px solid rgba(199,158,63,.75);box-shadow:0 1px 3px rgba(20,32,26,.18),0 0 0 2px rgba(231,200,121,.16);}
.lz-crest img{width:100%;height:100%;object-fit:cover;display:block;image-rendering:pixelated;filter:brightness(1.16) saturate(1.06);}
.lz-crest::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:linear-gradient(150deg,rgba(255,255,255,.24),transparent 52%);}
@media(max-width:820px){.lz-feats{grid-template-columns:1fr 1fr}}
@media(max-width:520px){.lz-feats{grid-template-columns:1fr}.lz-stats{gap:16px;padding:14px 18px}.lz-stats b{font-size:22px}}
/* ---- Mobile header: four controls on one 390px row is a scrum. The globe
        collapses to the flag-less select, Log in becomes a real bordered
        target, and Start free stays the one loud thing in the bar. ---- */
@media(max-width:620px){
  .lz-nav{padding:14px 16px;gap:8px;}
  .lz-brand{font-size:16px;gap:7px;}
  .lz-lang{font-size:12px;gap:3px;}
  .lz-lang select{padding:7px 6px;font-size:12px;max-width:94px;}
  .lz-navlink{font-weight:800;font-size:12.5px;color:var(--ink);padding:9px 13px;border-radius:11px;
    background:var(--card);border:1px solid var(--line);box-shadow:0 2px 6px rgba(20,32,26,.06);}
  .lz-navcta{font-size:12.5px;padding:10px 15px;}
  .lz-hero{padding:34px 18px 24px;}
  .lz-foot{padding:22px 18px 34px;}
}
/* Phone widths: the brand collapses to the crest alone — the wordmark would
   clip next to the language pill + the two buttons, and a cut-off word reads
   worse than the clean mark. The pill (globe + code) stays, buttons tighten. */
@media(max-width:430px){
  .lz-nav{gap:6px;padding:12px 12px;}
  .lz-brand{font-size:15px;gap:6px;}
  .lz-brand>span:not(.lz-crest){display:none;}
  .lz-navlink{padding:9px 10px;font-size:12px;}
  .lz-navcta{padding:9px 12px;font-size:12px;}
}
`;
