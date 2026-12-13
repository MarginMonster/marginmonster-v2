/* THE DOORBELL'S "WHERE" (round 4, 2026-12-13 — the owner approved the ten-porch sheet; #9 "Mobile home").
 *
 * What the page and the server both read about porches, pure: the stock porches' pictures (the stage's, the strip's
 * thumbnails — the take's own full-size picture is house-cam.ts → porchTakePlate), the rules for a member's own porch
 * (made from words, or uploaded — porch.server.ts keeps them), and what making one costs.
 *
 *   STOCK       ten porches (house-cam.ts → PORCH_SPOTS), each drawn once at night in the doorbell's infrared and
 *               relit by day and at dusk from that same picture (google/nano-banana edits, about 4¢ each).
 *   CREATE      describe it → a FREE preview, drawn on the everyday picture model (PORCH_PREVIEWS_PER_DAY a day; the
 *               app's owner has no cap) → "Use it" keeps it in "Your porches". ADMIN-ONLY for now, like the rest.
 *   UPLOAD      a photo of their own front door: jpg, png or webp, PORCH_UPLOAD_MAX_BYTES at most, re-encoded by ffmpeg
 *               with every tag (EXIF, GPS) left behind. Private to the member; deletable (arm-to-confirm).
 *   OTHER CAMERAS  a "Where" row of chips, "Anywhere" first (the idea decides) — the places the POV already has. */
import { PORCH_SPOTS, porchSpotOf } from "./house-cam.ts";
import { POV_PLACES, povPlace } from "./horror-pov.ts";

/** The light a picture is in: the doorbell's night (infrared), the day, the dusk. */
const lightOf = (tod?: string): "" | "-day" | "-evening" => (tod === "day" ? "-day" : tod === "evening" ? "-evening" : "");
/** A stock porch's picture on the stage, by the time of day's light (unknown key: undefined). */
export const porchStagePlate = (key: unknown, tod?: string): string | undefined => {
  const s = porchSpotOf(key) || PORCH_SPOTS.find((x) => x.key === String(key ?? ""));
  return s ? `/landing/ff-porch-${s.key}${lightOf(tod)}.jpg` : undefined;
};
/** …and its small picture on the Where strip. */
export const porchThumb = (key: unknown, tod?: string): string | undefined => {
  const s = porchSpotOf(key) || PORCH_SPOTS.find((x) => x.key === String(key ?? ""));
  return s ? `/landing/ff-porch-${s.key}-t${lightOf(tod)}.jpg` : undefined;
};

/* ---- A MEMBER'S OWN PORCH ---- */
/** Free previews of a porch from words, a day (the app's owner: no cap). */
export const PORCH_PREVIEWS_PER_DAY = 6;
/** Porches a member may keep. */
export const PORCH_KEEP_MAX = 12;
/** An uploaded photo: this many bytes at most. */
export const PORCH_UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
/** The words a porch is described in: this many characters at most, and a few words at least. */
export const PORCH_WORDS_MAX = 300;
export const PORCH_WORDS_MIN = 8;
/** A porch's name, as it is shown on its thumbnail. */
export const PORCH_NAME_MAX = 24;
export const porchNameOf = (v: unknown): string => String(v ?? "").normalize("NFKC").replace(/[^\p{L}\p{N} '&.-]+/gu, "").replace(/\s+/g, " ").trim().slice(0, PORCH_NAME_MAX);
export const porchWordsOf = (v: unknown): string => String(v ?? "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, PORCH_WORDS_MAX);
/** THE PRICE of keeping a porch made from words — BREAK-EVEN (the owner: "creation assets stay break-even"): every
 *  free preview of a day drawn on the everyday model (PORCH_PREVIEWS_PER_DAY × $0.039 = $0.234) and the words' safety
 *  read (~$0.005), at the annual token ($0.036): $0.239 / $0.036 = 6.6 → 7. An upload draws nothing: free. The app's
 *  owner is never charged (and the whole thing is his alone for now). */
export const PORCH_CREATE_TOKENS = 7;

/** THE PICTURE MODEL'S WORDS for a porch from a member's words: the doorbell's own night frame, as the ten were drawn. */
export function porchCreatePrompt(words: string): string {
  return `Wide 16:9 picture. A single frame from a video doorbell's own recording: the camera is in the doorbell beside a front door at chest height, looking straight out through a wide-angle lens with only a slight barrel distortion (straight lines near the edges bow a little). It is an ordinary RECTANGULAR video frame: the picture reaches every edge and all four corners show the place — there is NO black circle, NO round frame, NO dark vignette ring and NO black corners. It is night and the doorbell is in infrared night vision: black and white, soft, grainy, heavily compressed; what is near washed pale by the infrared, what is far falling away into darkness. It is real footage of a real place — never CGI, never a 3D render, never an illustration. THE PLACE, as its owner describes it: ${porchWordsOf(words)} A plain doormat with nothing written on it right below the camera. NOBODY is there. Nothing written anywhere in the picture: no date, no time, no text, no watermark.`;
}

/* ---- THE OTHER CAMERAS' "WHERE" ---- */
/** "Anywhere": the idea's own words decide where it is. */
export const WHERE_ANY = "any";
/** The hand-held cameras that are offered a Where row (the POV has its own places; the house its cameras' names). */
export const WHERE_CAMS: readonly string[] = ["phone", "camcorder", "vhs"];
/** Where the member picked, cleaned: one of the POV's places, else Anywhere. */
export const whereOf = (v: unknown): string => povPlace(v)?.key || WHERE_ANY;
/** The place as the writer is told it (Anywhere: nothing — the idea decides). The place's words are the POV's own,
 *  without their "at night": the time of day says the light. */
export function whereLine(where: unknown): string | null {
  const p = povPlace(where);
  if (!p) return null;
  return `WHERE IT IS — the member picked this place: ${p.words.replace(/\s+at night\b/i, "")}. Everything happens HERE, exactly as described — unless THE IDEA's own words name another place, which outranks it.`;
}
export { POV_PLACES };

/* THE UPLOAD IS LOOKED AT BEFORE IT IS KEPT (2026-12-13 — "Upload your porch" had no screening; it must have one before it
 * can ever open to customers). One strict question to the vision reader (the pasted-in look's model): the outside or the
 * entrance of a home, NOBODY in it (privacy: a stranger's face or a neighbour must never be kept, whoever they are),
 * no nudity, nothing graphic. Anything else — or an answer that cannot be read — is refused with a plain message. */
export const PORCH_SCREEN_QUESTION = "This photo was uploaded to be used as the background of a doorbell-camera video. Answer strictly. ONE: is it a photo of the OUTSIDE or the ENTRANCE of a home — a front door, porch, doorstep, stoop, entryway, gate or front yard? TWO: is there ANY person in it, or any part of one (a face, a body, a hand, a reflection, a person in a picture or on a screen)? THREE: is there any nudity or anything sexual? FOUR: is there anything graphic — blood, gore, violence, a weapon, drugs, a hateful symbol? Answer with JSON only: {\"porch\": true or false, \"people\": true or false, \"nudity\": true or false, \"graphic\": true or false}.";
export type PorchScreen = { ok: true } | { ok: false; why: "people" | "not-porch" | "unsafe" | "unread" };
/** The reader's answer, read strictly: anything it did not say plainly is a no. */
export function readPorchScreen(raw: unknown): PorchScreen {
  const s = String(raw ?? "");
  let o: Record<string, unknown>;
  try { o = JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1)); } catch { return { ok: false, why: "unread" }; }
  const yes = (v: unknown) => v === true || v === "true";
  const no = (v: unknown) => v === false || v === "false";
  if (!o || typeof o !== "object" || ![o.porch, o.people, o.nudity, o.graphic].every((v) => yes(v) || no(v))) return { ok: false, why: "unread" };
  if (yes(o.nudity) || yes(o.graphic)) return { ok: false, why: "unsafe" };
  if (yes(o.people)) return { ok: false, why: "people" };
  if (!yes(o.porch)) return { ok: false, why: "not-porch" };
  return { ok: true };
}
/** What the member is told when an upload is refused (ui-i18n-dict.ts has each, in all five languages). */
export const PORCH_SCREEN_SAYS: Record<Exclude<PorchScreen, { ok: true }>["why"], string> = {
  people: "That photo has people in it — use one of just the doorway, with nobody in it.",
  "not-porch": "That doesn't look like the outside of a home — use a photo of a front door or porch.",
  unsafe: "That photo can't be used — try another.",
  unread: "We couldn't check that photo — try again in a moment.",
};
