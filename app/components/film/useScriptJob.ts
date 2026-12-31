/* A fetcher for a script that is written in the background (lib/script-jobs.server.ts — the owner, 2026-12-18:
 * script writing "must become a background job"). It looks like the fetcher it replaces — `data`, `state`,
 * `submit` — so the page that used one reads exactly as before:
 *   · submit() posts the same fields plus bg=1; the server answers at once with a ticket;
 *   · the ticket is asked after every few seconds (a second fetcher — never a page reload);
 *   · `state` stays "submitting" until the answer is in, and `data` is then the very answer the open request
 *     used to return ({ treatment } or { error }) — the answer before it stays until then, as a fetcher's does;
 *   · the ticket is kept for this page's address, so a page that was closed while the script was being
 *     written finds its script when it is opened again;
 *   · a ticket the server lost in a restart is asked again by itself, once, while the page still holds what
 *     was asked; a page that no longer does is told to press Start again. */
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
/** a kept ticket, read back: its id while it is young enough */
export function keptTicket(raw: string | null | undefined, now: number): string {
  try {
    const o = JSON.parse(raw || "null") as { id?: string; at?: number } | null;
    return o && typeof o.id === "string" && /^[a-f0-9]{24}$/.test(o.id) && now - Number(o.at || 0) < SCRIPT_TICKET_MS ? o.id : "";
  } catch { return ""; }
}

export function useScriptJob<T extends { error?: string }>(name: string, lostMessage: string): { data: T | undefined; state: "idle" | "submitting"; submit: (fields: Fields, opts?: Opts) => void; ahead: number } {
  const main = useFetcher<T & { scriptJob?: string }>();
  const poll = useFetcher<{ script?: Answer }>();
  const revalidator = useRevalidator();
  const [job, setJob] = useState("");
  const [data, setData] = useState<T | undefined>(undefined);
  const [ahead, setAhead] = useState(0);
  const last = useRef<Fields | null>(null);
  const again = useRef(false);
  const mainRef = useRef(main); mainRef.current = main;
  const pollRef = useRef(poll); pollRef.current = poll;
  const revalRef = useRef(revalidator); revalRef.current = revalidator;
  const key = () => ticketKey(name, typeof window === "undefined" ? "" : window.location.pathname + window.location.search);
  // (the ticket is put away under the address it was asked at, and taken away from THAT place — the address can
  //  change while a script is written, and a ticket left behind would hand the same script over twice)
  const keptAt = useRef("");
  const keep = (id: string) => {
    try {
      if (id) { keptAt.current = key(); window.localStorage.setItem(keptAt.current, JSON.stringify({ id, at: Date.now() })); }
      else { window.localStorage.removeItem(keptAt.current || key()); keptAt.current = ""; }
    } catch { /* private mode */ }
  };
  const done = () => { setJob(""); setAhead(0); keep(""); };

  // a script that was being written when this page was last open
  useEffect(() => {
    try { const id = keptTicket(window.localStorage.getItem(key()), Date.now()); if (id) { keptAt.current = key(); setJob(id); } } catch { /* private mode */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the server's first answer: a ticket — or the answer itself (a refusal said before any writing)
  useEffect(() => {
    const d = main.data;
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
    if (s.state === "waiting") { setAhead(Math.max(1, Number(s.ahead) || 1)); return; }
    if (s.state === "writing") { setAhead(0); return; }
    if (s.state === "done" || s.state === "failed") {
      setData((s.payload || { error: lostMessage }) as T);
      done();
      if (revalRef.current.state === "idle") revalRef.current.revalidate();
      return;
    }
    // lost in a restart (or unknown): asked again once while this page still holds what was asked
    done();
    if (last.current && !again.current) { again.current = true; mainRef.current.submit({ ...last.current, bg: "1" }, { method: "post" }); }
    else setData({ error: lostMessage } as T);
  }, [poll.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (fields: Fields, _opts?: Opts) => {
    last.current = fields;
    again.current = false;
    // (the last answer stays until the new one is in — as a fetcher's does)
    done();
    main.submit({ ...fields, bg: "1" }, { method: "post" });
  };
  return { data, state: main.state !== "idle" || job ? "submitting" : "idle", submit, ahead };
}
