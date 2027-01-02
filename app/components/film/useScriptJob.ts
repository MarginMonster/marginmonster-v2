/* A fetcher for a script that is written in the background (lib/script-jobs.server.ts — the owner, 2026-12-18:
 * script writing "must become a background job"). It looks like the fetcher it replaces — `data`, `state`,
 * `submit` — so the page that used one reads exactly as before:
 *   · submit() posts the same fields plus bg=1; the server answers at once with a ticket;
 *   · the ticket is asked after every few seconds (a second fetcher — never a page reload);
 *   · `state` stays "submitting" until the answer is in, and `data` is then the very answer the open request
 *     used to return ({ treatment } or { error }) — the answer before it stays until then, as a fetcher's does;
 *   · the ticket is kept for this page's address — with what was asked — so a page that was closed while
 *     the script was being written finds its script when it is opened again (`resumed` says so, and
 *     `asked` is what was asked: the page puts itself back the way Start left it);
 *   · a ticket the server lost in a restart is asked again by itself, once — from what was asked, which
 *     the page still holds or the kept ticket carries. */
import { useEffect, useRef, useState } from "react";
import { useFetcher, useRevalidator } from "@remix-run/react";

export const SCRIPT_POLL_MS = 2500;
/** a kept ticket older than this is not picked up again */
export const SCRIPT_TICKET_MS = 30 * 60 * 1000;
export const SCRIPT_STATE_INTENT = "scriptState";

type Fields = Record<string, string>;
type Opts = { method: "post" };
type Answer = { id?: string; state?: string; payload?: unknown; ahead?: number };

/** where a ticket is kept: one for each kind of script and each page address (a horror room never opens a comedy's) */
export const ticketKey = (name: string, where: string): string => `mm-script-job:${name}:${where}`;
/** a kept ticket, read back: its id while it is young enough — and what was asked, when that was kept with it */
export function keptTicket(raw: string | null | undefined, now: number): { id: string; fields: Fields | null } {
  try {
    const o = JSON.parse(raw || "null") as { id?: string; at?: number; fields?: unknown } | null;
    if (!o || typeof o.id !== "string" || !/^[a-f0-9]{24}$/.test(o.id) || !(now - Number(o.at || 0) < SCRIPT_TICKET_MS)) return { id: "", fields: null };
    const f = o.fields && typeof o.fields === "object" && !Array.isArray(o.fields) ? (o.fields as Record<string, unknown>) : null;
    return { id: o.id, fields: f && Object.values(f).every((v) => typeof v === "string") ? (f as Fields) : null };
  } catch { return { id: "", fields: null }; }
}
/** what is put away with a ticket: what was asked, unless it is too big to keep */
export const ticketNote = (id: string, fields: Fields | null, now: number): string => {
  const full = JSON.stringify({ id, at: now, fields });
  return full.length <= 60_000 ? full : JSON.stringify({ id, at: now });
};

export function useScriptJob<T extends { error?: string }>(name: string, lostMessage: string): { data: T | undefined; state: "idle" | "submitting"; submit: (fields: Fields, opts?: Opts) => void; pickUp: (where: string) => boolean; ahead: number; resumed: boolean; asked: Fields | null; sent: Fields | null } {
  const main = useFetcher<T & { scriptJob?: string }>();
  const poll = useFetcher<{ script?: Answer }>();
  const revalidator = useRevalidator();
  const [job, setJob] = useState("");
  const [data, setData] = useState<T | undefined>(undefined);
  const [ahead, setAhead] = useState(0);
  const [resumed, setResumed] = useState(false);
  const last = useRef<Fields | null>(null);
  /** a ticket found kept when the page opened, until the server has said it knows it */
  const fromKept = useRef(false);
  const again = useRef(false);
  /** the last answer this hook has dealt with. Between a ticket landing and being taken up there is one render where the fetcher is
   *  idle and nothing is asked after yet: it is NOT "done" — read as such, a page took the script before it for the new one (2027-01-01) */
  const taken = useRef<unknown>(undefined);
  const mainRef = useRef(main); mainRef.current = main;
  const pollRef = useRef(poll); pollRef.current = poll;
  const revalRef = useRef(revalidator); revalRef.current = revalidator;
  const key = () => ticketKey(name, typeof window === "undefined" ? "" : window.location.pathname + window.location.search);
  // (the ticket is put away under the address it was asked at, and taken away from THAT place — the address can
  //  change while a script is written, and a ticket left behind would hand the same script over twice)
  const keptAt = useRef("");
  const keep = (id: string) => {
    try {
      if (id) { keptAt.current = key(); window.localStorage.setItem(keptAt.current, ticketNote(id, last.current, Date.now())); }
      else { window.localStorage.removeItem(keptAt.current || key()); keptAt.current = ""; }
    } catch { /* private mode */ }
  };
  const done = () => { setJob(""); setAhead(0); keep(""); };

  // a script that was being written when this page was last open
  useEffect(() => {
    try {
      const kept = keptTicket(window.localStorage.getItem(key()), Date.now());
      if (kept.id) { keptAt.current = key(); last.current = kept.fields; fromKept.current = true; setJob(kept.id); }
    } catch { /* private mode */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** pick up the script asked for at another address of this page (the Music room: left, and walked back into) */
  const pickUp = (where: string): boolean => {
    try {
      const k = ticketKey(name, where), kept = keptTicket(window.localStorage.getItem(k), Date.now());
      if (!kept.id) return false;
      keptAt.current = k; last.current = kept.fields; fromKept.current = true; setJob(kept.id);
      return true;
    } catch { return false; }
  };

  // the server's first answer: a ticket — or the answer itself (a refusal said before any writing)
  useEffect(() => {
    const d = main.data;
    taken.current = d;
    if (!d) return;
    if (typeof d.scriptJob === "string" && d.scriptJob) { setJob(d.scriptJob); keep(d.scriptJob); }
    else setData(d as T);
  }, [main.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // asking after the ticket
  useEffect(() => {
    if (!job) return;
    const ask = () => { if (pollRef.current.state === "idle") pollRef.current.submit({ intent: SCRIPT_STATE_INTENT, id: job }, { method: "post" }); };
    const first = setTimeout(ask, 1200);
    const every = setInterval(ask, SCRIPT_POLL_MS);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [job]);

  // what it said
  useEffect(() => {
    const s = poll.data?.script;
    if (!s || !job || s.id !== job) return;
    // A KEPT TICKET IS "RESUMED" ONLY ONCE THE SERVER KNOWS IT as this account's, still being written, written, or lost in
    // a restart: one it does not know (another sign-in on this browser) — or one that had failed — puts nothing back on
    // the page, and what was asked with it is forgotten.
    if (fromKept.current) {
      fromKept.current = false;
      if (s.state === "waiting" || s.state === "writing" || s.state === "done" || s.state === "lost") setResumed(true);
      else last.current = null;
    }
    if (s.state === "waiting") { setAhead(Math.max(1, Number(s.ahead) || 1)); return; }
    if (s.state === "writing") { setAhead(0); return; }
    if (s.state === "done" || s.state === "failed") {
      setData((s.payload || { error: lostMessage }) as T);
      done();
      if (revalRef.current.state === "idle") revalRef.current.revalidate();
      return;
    }
    done();
    // a ticket this account does not have (another sign-in on this browser, or long gone): dropped, nothing said
    if (s.state !== "lost") return;
    // lost in a restart: asked again once, from what was asked
    if (last.current && !again.current) { again.current = true; mainRef.current.submit({ ...last.current, bg: "1" }, { method: "post" }); }
    else setData({ error: lostMessage } as T);
  }, [poll.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (fields: Fields, _opts?: Opts) => {
    last.current = fields;
    again.current = false;
    setResumed(false);
    // (the last answer stays until the new one is in — as a fetcher's does)
    done();
    main.submit({ ...fields, bg: "1" }, { method: "post" });
  };
  const busy = main.state !== "idle" || !!job || (!!main.data?.scriptJob && taken.current !== main.data);
  // (`sent`: what is being written right now — a fetcher's `formData`, for a page that reads what it asked)
  return { data, state: busy ? "submitting" : "idle", submit, pickUp, ahead, resumed, asked: resumed ? last.current : null, sent: busy ? last.current : null };
}
