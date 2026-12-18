/* WHAT THE WRITERS WERE TOLD — admin only (2026-12-18, the owner: "I WANT TO SEE what is said to the thinking writer at every
 * call and how its structured"). The last writer calls of this server process, whole: the model, the effort, how the answer
 * was asked for, the exact words sent, the schema, and the answer. Every other account gets a 404. Nothing is saved. */
import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { isAdminEmail } from "../lib/admin.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { writerCalls } from "../lib/anthropic.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { account } = await requireWebIdentity(request);
  if (!isAdminEmail(account.email)) throw json({ error: "Not found" }, { status: 404 });
  return json({ calls: writerCalls }, { headers: { "Cache-Control": "no-store" } });
};
