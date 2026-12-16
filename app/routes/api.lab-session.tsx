import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { labSessionCookie } from "../lib/web-auth.server";

/* THE TEST DOOR (2026-12-16, the owner: "Build the test door"). POST with the header x-lab-key = LAB_RUN_KEY and the answer
 * carries the admin account's session cookie, so a test browser runs the real pages. Anything else: not found. */
export const loader = async (_: LoaderFunctionArgs) => json({ error: "not found" }, { status: 404 });
export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method !== "POST") return json({ error: "not found" }, { status: 404 });
  const cookie = await labSessionCookie(request.headers.get("x-lab-key"));
  if (!cookie) return json({ error: "not found" }, { status: 404 });
  return json({ ok: true }, { headers: { "Set-Cookie": cookie, "Cache-Control": "no-store" } });
};
