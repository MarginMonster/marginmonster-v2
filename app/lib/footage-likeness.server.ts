/* THE STOCK CAST'S LIKENESS, LOOKED AT (2026-12-13, the owner on the bedroom clip: "Cast needs to carry").
 * The owner's 12-05 pick: Replicate face-match (Facenet512, the pinned build) — a still with one of OUR stock actors in it
 * is compared with that actor's own portrait (public/avatars/<id>_0.jpg); never a member's photo or face. It CHOOSES:
 * the first draw is looked at, a draw that is not them (distance over LIKENESS_CUT) is drawn ONCE more, and the closer of
 * the two is kept — never a loop, and "no face found" (a figure too small, turned away, in the dark) is no failure. */
import fs from "node:fs";
import path from "node:path";
import { LIKENESS_CUT } from "./footage-cast";

/** the pinned face-match build (scratchpad identity matrix, round 10) */
export const FACEMATCH_VERSION = "adf1446079e66b6f800017f63b53e49bfa581ab6df761fb3f52a6f94da68ba17";

const dataUri = (file: string): string => `data:image/jpeg;base64,${fs.readFileSync(file).toString("base64")}`;

/** Facenet distance between a still (a URL the model can fetch, or a file on disk) and a stock actor's portrait — null
 *  when there is no face to compare (or the look cannot be made: the picture is then taken as it is). */
export async function stockLikeness(still: string, portraitPath: string): Promise<number | null> {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) return null;
  try {
    const portrait = path.join(process.cwd(), "public", portraitPath.replace(/^\/+/, ""));
    if (!fs.existsSync(portrait)) return null;
    const image1 = /^https?:|^data:/.test(still) ? still : dataUri(still);
    const res = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "wait=60" },
      body: JSON.stringify({ version: FACEMATCH_VERSION, input: { image1, image2: dataUri(portrait), recognition_model: "Facenet512" } }),
    });
    let p = (await res.json()) as { status?: string; output?: { distance?: unknown }; urls?: { get?: string } };
    for (let i = 0; i < 30 && p.urls?.get && p.status !== "succeeded" && p.status !== "failed" && p.status !== "canceled"; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      p = (await (await fetch(p.urls.get, { headers: { Authorization: `Bearer ${token}` } })).json()) as typeof p;
    }
    const d = p.status === "succeeded" ? p.output?.distance : undefined;
    return typeof d === "number" && Number.isFinite(d) ? Math.round(d * 1000) / 1000 : null;
  } catch (e) {
    console.error(`[likeness] the look could not be made — the picture is taken as it is: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
    return null;
  }
}
export { LIKENESS_CUT };
