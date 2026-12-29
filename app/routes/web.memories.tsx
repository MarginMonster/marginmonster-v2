/* REMEMBER THAT TIME… — THE MEMORY BANK (lib/memory-bank.ts — the owner, 2026-12-29: "It will basically prompt you to describe a
 * memory and who who in it, then build it through ai and custom cast creation. Like a memory bank, inside easymode" — and
 * "Could even potentially help dementia and memory patients"). Tell it, say who was there, keep it; Film it opens the Movie
 * Maker with the telling in its box and the people picked. Calm and large on purpose: somebody may be filling this in for
 * a parent. Nothing here writes a script, renders or spends. ADMIN-ONLY until MEMORY_BANK_OPEN=on: he places it. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { Link, useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import { useEffect, useRef, useState } from "react";
import { requireWebIdentity } from "../lib/web-auth.server";
import { isAdminEmail } from "../lib/admin.server";
import { customCastFor } from "../lib/custom-avatars.server";
import { filmsOfMemories, memoriesFor, removeMemory, saveMemory } from "../lib/memory-bank.server";
import { MEMORY_LOOKS, MEMORY_NAME_MAX, MEMORY_PEOPLE_MAX, MEMORY_PLACE_MAX, MEMORY_ROOM, MEMORY_STORY_MAX, MEMORY_STORY_MIN, MEMORY_WHEN_MAX, MEMORY_WHO_MAX, cleanMemory, memoryCastIds, memoryIdea, type MemoryIn, type MemoryLook, type MemoryPerson, type MemoryRow } from "../lib/memory-bank";
import { IDEA_HANDOFF_KEY, packHandoff } from "../lib/idea-route";
import { ROOM_CAST_KEY, mergeRoomCast, packRoomCast, readRoomCast } from "../lib/film-rooms";
import { IDEA_MAX } from "../lib/premise-rules";
import { useT } from "../lib/ui-lang";
import { HELPURR_CSS, HelpurrSays } from "../components/film/HelpurrBar";

export const meta: MetaFunction = () => [{ title: "Remember That Time · EasyMode" }];

const open = (email: string) => isAdminEmail(email) || process.env.MEMORY_BANK_OPEN === "on";
type Face = { id: string; name: string; img: string };
type Film = { id: string; title: string; video: string };

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  if (!open(account.email)) throw new Response("Not found", { status: 404 });
  const memories = await memoriesFor(shop.id);
  // THEIR OWN PEOPLE (made in Cast, with the consent step that is theirs there): who may play somebody in a memory
  let cast: Face[] = [];
  try { cast = (await customCastFor(shop.id)).filter((c) => c.status === "ready" && c.img && !("kind" in c && c.kind)).map((c) => ({ id: c.id, name: c.name, img: c.img })); } catch { cast = []; }
  return json({ memories, films: await filmsOfMemories(shop.id, memories), cast });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  if (!open(account.email)) throw new Response("Not found", { status: 404 });
  const form = await request.formData();
  const intent = String(form.get("intent") || "");
  try {
    if (intent === "remove") return json({ ok: await removeMemory(shop.id, String(form.get("id") || "")), removed: true, error: "", id: "", film: false });
    if (intent === "keep") {
      let raw: unknown = null;
      try { raw = JSON.parse(String(form.get("memory") || "")); } catch { raw = null; }
      const c = cleanMemory(raw);
      if (!c.ok) return json({ ok: false, error: c.error, id: "", film: false, removed: false }, { status: 400 });
      // (somebody may only be played by one of THIS shop's own cast)
      // (…and under that cast member's OWN name, as the shop has it: the film's words say who plays whom)
      const mine = new Map((await customCastFor(shop.id)).map((x) => [x.id, x.name] as const));
      const memory: MemoryIn = { ...c.memory, people: c.memory.people.map((p) => (p.castId && mine.has(p.castId) ? { name: p.name, who: p.who, castId: p.castId, castName: mine.get(p.castId) || "" } : { name: p.name, who: p.who })) };
      const id = await saveMemory(shop.id, memory, String(form.get("id") || "") || undefined);
      if (!id) return json({ ok: false, error: "Your memory bank is full. Remove one to keep another.", id: "", film: false, removed: false }, { status: 400 });
      return json({ ok: true, id, film: form.get("film") === "1", error: "", removed: false });
    }
  } catch (e) {
    console.error("[memories] action failed:", e instanceof Error ? e.message.slice(0, 200) : e);
    return json({ ok: false, error: "We couldn't keep that just now. Try again in a moment.", id: "", film: false, removed: false }, { status: 500 });
  }
  return json({ ok: false, error: "", id: "", film: false, removed: false }, { status: 400 });
};

const BLANK: MemoryPerson = { name: "", who: "" };
/** Questions that bring a memory back: Helpurr asks them one at a time. */
const NUDGES = [
  "Where were you? A kitchen, a beach, the back seat of a car?",
  "Who was there? Add them below, with a few words on how they looked.",
  "What happened that still makes you smile?",
  "What could you hear, or smell? Small things bring it back.",
  "Not sure of the year? A season or “when I was nine” is plenty.",
];

export default function Memories() {
  const d = useLoaderData<typeof loader>();
  const t = useT();
  const navigate = useNavigate();
  const fx = useFetcher<typeof action>();
  const [story, setStory] = useState("");
  const [whenText, setWhenText] = useState("");
  const [place, setPlace] = useState("");
  const [look, setLook] = useState<MemoryLook>("film");
  const [people, setPeople] = useState<MemoryPerson[]>([{ ...BLANK }]);
  const [editId, setEditId] = useState("");
  const [arm, setArm] = useState("");
  const [nudge, setNudge] = useState(0);
  const [said, setSaid] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const pending = useRef<MemoryIn | null>(null);
  const busy = fx.state !== "idle";

  useEffect(() => { const id = window.setInterval(() => setNudge((n) => (n + 1) % NUDGES.length), 9000); return () => window.clearInterval(id); }, []);

  /** FILM IT: the telling rides this tab to the Movie Maker's room (never the address), the people picked ride the room's
   *  own cast memory, EXACTLY (`cast=exact`: the room stands nobody of its own beside them) — nobody picked, and the room
   *  opens with empty places: the people are made from the telling. */
  const film = (m: MemoryIn) => {
    try { window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(memoryIdea(m), Date.now(), IDEA_MAX)); } catch { /* the room still opens */ }
    try { window.localStorage.setItem(ROOM_CAST_KEY, packRoomCast(mergeRoomCast(readRoomCast(window.localStorage.getItem(ROOM_CAST_KEY)), MEMORY_ROOM, { cast: memoryCastIds(m), monster: null }))); } catch { /* a private window */ }
    navigate(`/web/film?room=${MEMORY_ROOM}&idea=1&cast=exact`);
  };
  const clear = () => { setStory(""); setWhenText(""); setPlace(""); setLook("film"); setPeople([{ ...BLANK }]); setEditId(""); };
  const send = (andFilm: boolean) => {
    const c = cleanMemory({ story, whenText, place, look, people });
    if (!c.ok) { setSaid(c.error); return; }
    setSaid("");
    pending.current = andFilm ? c.memory : null;
    fx.submit({ intent: "keep", memory: JSON.stringify(c.memory), id: editId, film: andFilm ? "1" : "" }, { method: "post" });
  };
  useEffect(() => {
    const r = fx.data;
    if (!r || fx.state !== "idle") return;
    if (!r.ok) { if (r.error) setSaid(r.error); return; }
    if (r.removed) { setArm(""); return; }
    const m = pending.current;
    pending.current = null;
    if (r.film && m) { film(m); return; }
    clear();
    setSaid("Kept. It's in your memories below.");
  }, [fx.data, fx.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (m: MemoryRow) => {
    setStory(m.story); setWhenText(m.whenText); setPlace(m.place); setLook(m.look); setPeople(m.people.length ? m.people.map((p) => ({ ...p })) : [{ ...BLANK }]); setEditId(m.id); setSaid("");
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const setPerson = (i: number, p: Partial<MemoryPerson>) => setPeople((all) => all.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const short = story.trim().length < MEMORY_STORY_MIN;

  return (
    <div className="mb-page" ref={top}>
      <style dangerouslySetInnerHTML={{ __html: HELPURR_CSS + CSS }} />
      <header className="mb-hero">
        <span className="mb-eyebrow">{t("Your memory bank")}</span>
        <h1 className="mb-h1">{t("Remember that time…")}</h1>
        <p className="mb-sub">{t("Tell us a memory and who was there. We turn it into a short film, and keep it here for you.")}</p>
      </header>

      <section className="mb-card" aria-label={t("Tell a memory")}>
        <div className="mb-help"><HelpurrSays text={t(NUDGES[nudge])} /></div>

        <label className="mb-lab" htmlFor="mb-story"><b>1</b>{t("What happened?")}</label>
        <textarea id="mb-story" className="mb-ta" rows={5} maxLength={MEMORY_STORY_MAX} value={story} onChange={(e) => { setStory(e.target.value); if (said) setSaid(""); }}
          placeholder={t("We drove to the lake in Dad's old red truck. The dog jumped in before anyone else, and Grandma laughed so hard she dropped the picnic basket.")} />
        <div className="mb-count" aria-hidden="true">{story.length}/{MEMORY_STORY_MAX}</div>

        <div className="mb-two">
          <div>
            <label className="mb-lab sm" htmlFor="mb-when">{t("When was it?")} <i>{t("optional")}</i></label>
            <input id="mb-when" className="mb-in" maxLength={MEMORY_WHEN_MAX} value={whenText} onChange={(e) => setWhenText(e.target.value)} placeholder={t("Summer 1987")} />
          </div>
          <div>
            <label className="mb-lab sm" htmlFor="mb-place">{t("Where?")} <i>{t("optional")}</i></label>
            <input id="mb-place" className="mb-in" maxLength={MEMORY_PLACE_MAX} value={place} onChange={(e) => setPlace(e.target.value)} placeholder={t("Grandma's kitchen")} />
          </div>
        </div>

        <div className="mb-lab"><b>2</b>{t("Who was there?")}</div>
        <p className="mb-note">{t("Name them and say how they looked. We create each person from your words, or pick one of your own cast to play them.")}</p>
        <ul className="mb-people">
          {people.map((p, i) => (
            <li key={i} className="mb-person">
              <div className="mb-prow">
                <input className="mb-in" aria-label={t("Their name")} maxLength={MEMORY_NAME_MAX} value={p.name} onChange={(e) => setPerson(i, { name: e.target.value })} placeholder={t("Their name")} />
                <input className="mb-in grow" aria-label={t("Who they are and how they looked")} maxLength={MEMORY_WHO_MAX} value={p.who} onChange={(e) => setPerson(i, { who: e.target.value })} placeholder={t("My grandmother: silver hair, blue cardigan")} />
                {people.length > 1 ? <button type="button" className="mb-x" aria-label={t("Remove this person")} onClick={() => setPeople((all) => all.filter((_, j) => j !== i))}>×</button> : null}
              </div>
              {d.cast.length ? (
                <div className="mb-faces" role="group" aria-label={t("Played by")}>
                  <span className="mb-faces-l">{t("Played by")}</span>
                  <button type="button" className={`mb-face none${p.castId ? "" : " on"}`} aria-pressed={!p.castId} onClick={() => setPerson(i, { castId: undefined, castName: undefined })}>{t("Someone new")}</button>
                  {d.cast.map((c) => (
                    <button key={c.id} type="button" className={`mb-face${p.castId === c.id ? " on" : ""}`} aria-pressed={p.castId === c.id} title={c.name}
                      onClick={() => setPerson(i, p.castId === c.id ? { castId: undefined, castName: undefined } : { castId: c.id, castName: c.name })}><img src={c.img} alt="" loading="lazy" /><em>{c.name}</em></button>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="mb-prow end">
          {people.length < MEMORY_PEOPLE_MAX ? <button type="button" className="mb-ghost" onClick={() => setPeople((all) => [...all, { ...BLANK }])}>+ {t("Add someone")}</button> : <span className="mb-note">{t("Three people is the most one film can hold.")}</span>}
          <Link className="mb-link" to="/web/presenters">{t("Create someone in Cast")} →</Link>
        </div>

        <div className="mb-lab"><b>3</b>{t("How should it look?")}</div>
        <div className="mb-looks" role="radiogroup" aria-label={t("How should it look?")}>
          {MEMORY_LOOKS.map((l) => (
            <button key={l.key} type="button" role="radio" aria-checked={look === l.key} className={`mb-look k-${l.key}${look === l.key ? " on" : ""}`} onClick={() => setLook(l.key)}>
              <span className="mb-look-pic" aria-hidden="true" /><strong>{t(l.name)}</strong><small>{t(l.line)}</small>
            </button>
          ))}
        </div>

        {said ? <p className={`mb-said${fx.data?.ok === false || short ? " warn" : ""}`} role="status">{t(said)}</p> : null}
        <div className="mb-go">
          <button type="button" className="mb-btn" disabled={busy} onClick={() => send(true)}>{busy && pending.current ? t("Opening the Movie Maker…") : t("Film this memory")}</button>
          <button type="button" className="mb-btn quiet" disabled={busy} onClick={() => send(false)}>{editId ? t("Save changes") : t("Keep it for later")}</button>
          {editId ? <button type="button" className="mb-ghost" onClick={clear}>{t("Cancel")}</button> : null}
        </div>
        <p className="mb-fine">{t("Filming opens the Movie Maker with your memory written in. You see the price there before anything is made.")}</p>
      </section>

      <section className="mb-bank" aria-label={t("Your memories")}>
        <h2 className="mb-h2">{t("Your memories")}{d.memories.length ? <span>{d.memories.length}</span> : null}</h2>
        {d.memories.length === 0 ? (
          <div className="mb-empty"><span className="mb-empty-pic" aria-hidden="true" /><p>{t("Nothing kept yet. The first memory you tell will wait for you here.")}</p></div>
        ) : (
          <ul className="mb-grid">
            {d.memories.map((m) => {
              const films: Film[] = d.films[m.id] || [];
              return (
                <li key={m.id} className="mb-mem">
                  {films[0] ? <video className="mb-vid" src={films[0].video} controls playsInline preload="metadata" aria-label={m.title} /> : <div className={`mb-still k-${m.look}`} aria-hidden="true"><span>{t("Not filmed yet")}</span></div>}
                  <div className="mb-mem-b">
                    <h3>{m.title}</h3>
                    {m.whenText || m.place ? <p className="mb-meta">{[m.whenText, m.place].filter(Boolean).join(" · ")}</p> : null}
                    <p className="mb-story">{m.story}</p>
                    {m.people.length ? <p className="mb-with">{t("With {names}", { names: m.people.map((p) => p.name).join(", ") })}</p> : null}
                    {films.length > 1 ? <p className="mb-meta">{t("Filmed {n} times. The newest plays here; the rest are in your Archive.", { n: films.length })}</p> : null}
                    <div className="mb-acts">
                      {arm === m.id ? (
                        <>
                          <span className="mb-ask">{t("Remove this memory? Films you made from it stay in your Archive.")}</span>
                          <button type="button" className="mb-btn danger sm" disabled={busy} onClick={() => fx.submit({ intent: "remove", id: m.id }, { method: "post" })}>{t("Yes, remove it")}</button>
                          <button type="button" className="mb-ghost" onClick={() => setArm("")}>{t("Keep it")}</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="mb-btn sm" onClick={() => film(m)}>{films.length ? t("Film it again") : t("Film it")}</button>
                          <button type="button" className="mb-ghost" onClick={() => change(m)}>{t("Change")}</button>
                          <button type="button" className="mb-ghost" onClick={() => setArm(m.id)}>{t("Remove")}</button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

const CSS = `
.mb-page{max-width:1060px;margin:0 auto;padding:18px 18px 90px;color:var(--ink,#14201A);font-family:Inter,-apple-system,sans-serif}
.mb-hero{position:relative;overflow:hidden;border-radius:26px;padding:34px 30px 30px;background:radial-gradient(120% 140% at 100% 0%,#F6E3B4 0%,rgba(246,227,180,0) 55%),linear-gradient(135deg,#FDFCF7 0%,#F1EBD6 100%);border:1px solid var(--line,#E1DECD);box-shadow:0 10px 30px rgba(20,32,26,.06)}
.mb-hero::after{content:"";position:absolute;right:-30px;bottom:-60px;width:260px;height:260px;border-radius:50%;background:repeating-radial-gradient(circle,rgba(176,133,38,.16) 0 2px,transparent 2px 13px);pointer-events:none}
.mb-eyebrow{display:inline-block;font:700 12px/1 Poppins,Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold-deep,#7E5E13);background:rgba(176,133,38,.14);padding:7px 11px;border-radius:999px}
.mb-h1{font:800 clamp(34px,6vw,56px)/1.04 Poppins,Inter,sans-serif;margin:14px 0 10px;letter-spacing:-.02em;color:#14201A;text-wrap:balance}
.mb-sub{font-size:clamp(16px,2.1vw,19px);line-height:1.5;margin:0;max-width:54ch;color:#4A554E}
.mb-card{margin-top:18px;background:var(--card,#FDFCF7);border:1px solid var(--line,#E1DECD);border-radius:26px;padding:22px 24px 24px;box-shadow:0 6px 22px rgba(20,32,26,.05)}
.mb-help{margin-bottom:6px;min-height:64px}
.mb-lab{display:flex;align-items:center;gap:10px;font:700 19px/1.2 Poppins,Inter,sans-serif;margin:20px 0 8px;color:var(--ink,#14201A)}
.mb-lab b{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--green,#0C7A46);color:#fff;font:700 15px/1 Poppins,Inter,sans-serif}
.mb-lab.sm{font-size:15px;margin:14px 0 6px}
.mb-lab i{font:500 12.5px/1 Inter,sans-serif;font-style:normal;color:var(--ink2,#4A554E);opacity:.8}
.mb-note{margin:0 0 10px;font-size:15px;line-height:1.5;color:var(--ink2,#4A554E);max-width:66ch}
.mb-ta,.mb-in{width:100%;box-sizing:border-box;border:1.5px solid var(--line2,#D7DCCB);border-radius:16px;background:#fff;color:#14201A;font:500 18px/1.5 Inter,-apple-system,sans-serif;padding:14px 16px;transition:border-color .15s,box-shadow .15s}
.mb-in{padding:12px 14px;font-size:17px;min-height:50px}
.mb-ta{resize:vertical;min-height:140px}
.mb-ta:focus,.mb-in:focus{outline:none;border-color:var(--green,#0C7A46);box-shadow:0 0 0 4px rgba(12,122,70,.14)}
.mb-ta::placeholder,.mb-in::placeholder{color:#8B958D}
.mb-count{text-align:right;font-size:12.5px;color:var(--ink2,#4A554E);opacity:.7;margin-top:4px;font-variant-numeric:tabular-nums}
.mb-two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.mb-people{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.mb-person{border:1px dashed var(--line2,#D7DCCB);border-radius:18px;padding:12px;background:rgba(12,122,70,.03)}
.mb-prow{display:flex;gap:10px;align-items:center}
.mb-prow .mb-in{flex:0 0 190px}
.mb-prow .mb-in.grow{flex:1 1 auto;min-width:0}
.mb-prow.end{justify-content:space-between;margin-top:10px;flex-wrap:wrap}
.mb-x{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid var(--line2,#D7DCCB);background:#fff;color:#4A554E;font-size:22px;line-height:1;cursor:pointer}
.mb-x:hover{border-color:#B4483A;color:#B4483A}
.mb-faces{display:flex;align-items:center;gap:8px;margin-top:10px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
.mb-faces-l{flex:none;font:700 12.5px/1 Poppins,Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ink2,#4A554E)}
.mb-face{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 12px 4px 4px;border-radius:999px;border:1.5px solid var(--line2,#D7DCCB);background:#fff;color:#14201A;font:600 14px/1 Inter,sans-serif;cursor:pointer;transition:border-color .15s,background .15s}
.mb-face.none{padding:4px 14px}
.mb-face img{width:36px;height:36px;border-radius:50%;object-fit:cover;object-position:50% 18%}
.mb-face em{font-style:normal;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mb-face.on{border-color:var(--green,#0C7A46);background:rgba(12,122,70,.10)}
.mb-ghost,.mb-link{min-height:44px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;border:1px solid var(--line2,#D7DCCB);background:transparent;color:var(--ink,#14201A);font:600 15px/1 Inter,sans-serif;cursor:pointer;text-decoration:none}
.mb-ghost:hover{border-color:var(--green,#0C7A46);color:var(--green,#0C7A46)}
.mb-link{border:0;color:var(--green,#0C7A46);padding:0 4px}
.mb-looks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.mb-look{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:10px 10px 12px;border-radius:18px;border:2px solid var(--line2,#D7DCCB);background:#fff;color:#14201A;cursor:pointer;transition:border-color .15s,transform .15s,box-shadow .15s}
.mb-look:hover{transform:translateY(-2px)}
.mb-look.on{border-color:var(--green,#0C7A46);box-shadow:0 0 0 4px rgba(12,122,70,.12)}
.mb-look strong{font:700 16px/1.2 Poppins,Inter,sans-serif;margin-top:6px}
.mb-look small{font-size:13.5px;line-height:1.35;color:#4A554E}
.mb-look-pic{aspect-ratio:5/2}
.mb-still{aspect-ratio:16/9}
.mb-look-pic,.mb-still{display:block;width:100%;border-radius:12px;background:linear-gradient(160deg,#F3D9A4 0%,#E2A76B 46%,#7C5A3C 100%);position:relative;overflow:hidden}
.mb-look-pic::after,.mb-still::after{content:"";position:absolute;left:12%;right:12%;bottom:0;height:46%;border-radius:50% 50% 0 0/100% 100% 0 0;background:rgba(20,32,26,.28)}
.k-homevideo .mb-look-pic,.mb-still.k-homevideo{background:linear-gradient(160deg,#B9C7D9 0%,#7F93A8 50%,#39465A 100%);box-shadow:inset 0 0 0 100vmax rgba(255,255,255,.05)}
.k-homevideo .mb-look-pic::before,.mb-still.k-homevideo::before{content:"REC";position:absolute;top:8px;left:10px;font:700 11px/1 monospace;color:#fff;letter-spacing:.1em;padding-left:12px;background:radial-gradient(circle at 4px 50%,#E5483A 0 4px,transparent 4.5px)}
.k-photo .mb-look-pic,.mb-still.k-photo{background:linear-gradient(160deg,#E9D9B8 0%,#C9A979 55%,#8C6B45 100%);filter:sepia(.35) saturate(.8);border:5px solid #fff;box-sizing:border-box;box-shadow:0 2px 8px rgba(20,32,26,.18)}
.mb-said{margin:16px 0 0;padding:12px 14px;border-radius:14px;font-size:15.5px;line-height:1.4;background:rgba(12,122,70,.10);color:#0A5A34}
.mb-said.warn{background:rgba(176,133,38,.16);color:#6A4D0C}
.mb-go{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:18px}
.mb-btn{min-height:56px;padding:0 28px;border-radius:999px;border:0;background:var(--green,#0C7A46);color:#fff;font:700 18px/1 Poppins,Inter,sans-serif;cursor:pointer;box-shadow:0 8px 20px rgba(12,122,70,.28);transition:transform .15s,box-shadow .15s,background .15s}
.mb-btn:hover:not(:disabled){transform:translateY(-1px);background:var(--green2,#12A85E)}
.mb-btn:disabled{opacity:.6;cursor:default}
.mb-btn.quiet{background:#fff;color:var(--green,#0C7A46);border:2px solid var(--green,#0C7A46);box-shadow:none}
.mb-btn.sm{min-height:44px;padding:0 18px;font-size:15px;box-shadow:none}
.mb-btn.danger{background:#B4483A}
.mb-fine{margin:12px 0 0;font-size:13.5px;color:var(--ink2,#4A554E)}
.mb-bank{margin-top:30px}
.mb-h2{display:flex;align-items:center;gap:10px;font:800 26px/1.1 Poppins,Inter,sans-serif;margin:0 0 14px}
.mb-h2 span{font:700 13px/1 Inter,sans-serif;background:rgba(176,133,38,.18);color:var(--gold-deep,#7E5E13);padding:6px 10px;border-radius:999px}
.mb-empty{display:flex;align-items:center;gap:16px;border:1.5px dashed var(--line2,#D7DCCB);border-radius:22px;padding:20px 22px;color:var(--ink2,#4A554E);font-size:16px}
.mb-empty p{margin:0}
.mb-empty-pic{flex:none;width:74px;height:60px;border-radius:6px;background:linear-gradient(160deg,#E9D9B8,#C9A979);border:5px solid #fff;box-shadow:0 3px 10px rgba(20,32,26,.16);transform:rotate(-5deg)}
.mb-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px}
.mb-mem{background:var(--card,#FDFCF7);border:1px solid var(--line,#E1DECD);border-radius:22px;overflow:hidden;box-shadow:0 6px 20px rgba(20,32,26,.06);display:flex;flex-direction:column}
.mb-vid{display:block;width:100%;aspect-ratio:16/9;background:#14201A;object-fit:contain}
.mb-still{border-radius:0;display:grid;place-items:center}
.mb-still.k-photo{border-width:8px}
.mb-still span{position:relative;z-index:1;font:700 12px/1 Poppins,Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#fff;background:rgba(20,32,26,.5);padding:7px 11px;border-radius:999px}
.mb-mem-b{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px;flex:1}
.mb-mem h3{margin:0;font:700 19px/1.25 Poppins,Inter,sans-serif;text-wrap:balance}
.mb-meta{margin:0;font-size:13.5px;color:var(--gold-deep,#7E5E13);font-weight:600}
.mb-story{margin:0;font-size:15px;line-height:1.5;color:var(--ink2,#4A554E);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.mb-with{margin:0;font-size:14px;color:var(--ink,#14201A);font-weight:600}
.mb-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:auto;padding-top:10px}
.mb-ask{flex:1 1 100%;font-size:14px;line-height:1.4;color:#8A2F24}
@media (max-width:640px){
  .mb-page{padding:12px 12px 100px}
  .mb-hero{padding:24px 18px 22px;border-radius:22px}
  .mb-card{padding:16px 14px 18px;border-radius:22px}
  .mb-two{grid-template-columns:1fr;gap:0}
  .mb-prow{flex-wrap:wrap}
  .mb-prow .mb-in{flex:1 1 100%}
  .mb-prow .mb-in.grow{flex:1 1 0}
  .mb-looks{grid-template-columns:1fr}
  .mb-look{flex-direction:row;align-items:center;gap:12px;flex-wrap:wrap}
  .mb-look-pic{width:96px;flex:none}
  .mb-look strong{margin-top:0;flex:1 1 0;min-width:0}
  .mb-look small{flex:1 1 100%}
  .mb-go .mb-btn{flex:1 1 100%}
}
@media (prefers-reduced-motion:reduce){.mb-btn,.mb-look,.mb-face{transition:none}.mb-look:hover,.mb-btn:hover:not(:disabled){transform:none}}
`;
