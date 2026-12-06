/* THE KLING BENCH — admin only (2026-12-06). One Kling request by hand, on the live server, because the fal key lives
 * only there: to try a change to how a take is asked for (the owner: "build actors into the engine… fix it properly, and
 * then, after, run tests") on ONE shot for about a dollar, before a whole film is spent on it. It is the same idea as the
 * film page's admin-only readCastStill: nothing here is shown to a customer, nothing is saved, and every other account
 * gets a 404.
 *
 *   POST intent=submit  endpoint=<one of BENCH_ENDPOINTS or BENCH_KLING4_ENDPOINTS>  input=<JSON body for that endpoint>   → { ok, id }
 *   POST intent=result  endpoint=…  id=<request id>                                              → { ok, status, result? }
 *
 * Every picture, clip or sound the body names must be OUR file: a path under /renders/, /kits/, /avatars/, /voices/ or /cast-elements/ (made into a
 * full URL on our own site here), or a URL already on our site or fal's file store — so the bench can never be pointed at
 * someone else's material. A process-wide cap stops a runaway loop from spending. */

import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { isAdminEmail } from "../lib/admin.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { benchBody, benchEndpointOk, BENCH_ENDPOINTS, BENCH_KLING4_ENDPOINTS, BENCH_MAX_SUBMITS, BENCH_VOICE_ENDPOINTS } from "../lib/kling-bench";

let submits = 0;

export const loader = () => json({ error: "Not found" }, { status: 404 });

export const action = async ({ request }: ActionFunctionArgs) => {
  const { account } = await requireWebIdentity(request);
  if (!isAdminEmail(account.email)) return json({ error: "Not found" }, { status: 404 });
  const key = process.env.FAL_KEY;
  if (!key) return json({ error: "no fal key on this server" }, { status: 503 });
  const form = await request.formData();
  const intent = String(form.get("intent") || "").trim();
  const endpoint = String(form.get("endpoint") || "").trim();
  if (!benchEndpointOk(endpoint)) return json({ error: `endpoint must be one of ${[...BENCH_ENDPOINTS, ...BENCH_KLING4_ENDPOINTS, ...BENCH_VOICE_ENDPOINTS].join(", ")}` }, { status: 400 });
  const auth = { Authorization: `Key ${key}` };

  if (intent === "submit") {
    if (submits >= BENCH_MAX_SUBMITS) return json({ error: `the bench has made ${submits} requests since the server started — the cap` }, { status: 429 });
    let raw: unknown;
    try { raw = JSON.parse(String(form.get("input") || "")); } catch { return json({ error: "input must be JSON" }, { status: 400 }); }
    const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
    const body = benchBody(raw, base);
    if (!body.ok) return json({ error: body.error }, { status: 400 });
    submits++;
    const res = await fetch(`https://queue.fal.run/${endpoint}`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify(body.input) });
    const text = await res.text();
    console.log(`[bench] ${endpoint} submit ${res.status} (${submits}/${BENCH_MAX_SUBMITS})`);
    if (!res.ok) return json({ error: `fal ${res.status}: ${text.slice(0, 600)}` }, { status: 502 });
    let id = "";
    try { id = String((JSON.parse(text) as { request_id?: string }).request_id || ""); } catch { /* below */ }
    return id ? json({ ok: true, id, sent: body.input }) : json({ error: `fal gave no request id: ${text.slice(0, 300)}` }, { status: 502 });
  }

  if (intent === "result") {
    const id = String(form.get("id") || "").trim();
    if (!/^[\w-]{8,80}$/.test(id)) return json({ error: "id?" }, { status: 400 });
    const app = endpoint.split("/").slice(0, 2).join("/");
    const s = await fetch(`https://queue.fal.run/${app}/requests/${id}/status`, { headers: auth });
    const st = s.ok ? ((await s.json()) as { status?: string }) : null;
    if (!st) return json({ ok: true, status: `unreadable (${s.status})` });
    if (st.status !== "COMPLETED") return json({ ok: true, status: st.status });
    const r = await fetch(`https://queue.fal.run/${app}/requests/${id}`, { headers: auth });
    const text = await r.text();
    let result: unknown = text.slice(0, 2000);
    try { result = JSON.parse(text); } catch { /* kept as text */ }
    return json({ ok: r.ok, status: "COMPLETED", result });
  }

  return json({ error: "intent must be submit or result" }, { status: 400 });
};
