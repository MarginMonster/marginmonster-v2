/* CAN OUR SERVER READ A YOUTUBE LINK TODAY? — an operator's check for the Lyric Video's "paste a link".
 *
 * A RESOURCE route (no component): GET /api/lyric-link-check?link=<a YouTube video's link> answers with JSON
 * { ok, seconds, title } or { ok: false, why, detail } (lyric-video.server.ts → linkCheck). It asks the fetching tool
 * for the video's FACTS only: no audio is fetched, nothing is written or made, no tokens — so it asks for no word on
 * whose song it is, and uses none of the day's fetches. `proxy` says whether YT_DLP_PROXY is set (never its value).
 *
 * OPERATORS ONLY, like the Lyric Video's own door (api.lyric-video.tsx): anyone else gets "Not found". */

import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { getWebIdentity } from "../lib/web-auth.server";
import { isAdminEmail } from "../lib/admin.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const id = await getWebIdentity(request);
  if (!id) return json({ error: "Sign in first." }, { status: 401 });
  if (!isAdminEmail(id.account.email)) return json({ error: "Not found" }, { status: 404 });
  const link = (new URL(request.url).searchParams.get("link") || "").trim().slice(0, 2000);
  const { linkCheck } = await import("../lib/lyric-video.server");
  return json(await linkCheck(link), { headers: { "Cache-Control": "no-store" } });
}
