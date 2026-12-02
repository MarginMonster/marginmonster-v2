/* ═══════════════════ THE SEVENTH FILM'S PICTURES (2026-12-02, "The Hollow Between Shifts") ═══════════════════
 * Looked at frame by frame: the nurses' station had the right two; room nine's picture of the two failed the look
 * against the photos three times and the LAST try was kept — from there to the end VALENTINA was a ponytailed stranger
 * and JAMAL a lighter-skinned man with straight hair, and every later shot in room nine was cut from that picture. The
 * head of a stock portrait was cut at fixed fractions, which cut OMAR's and RAJ's beards at the mouth and showed JAMAL's
 * sweater; and a place's picture was told its people's hair and how they stand only past what the picture model is given
 * of its moment. Pure helpers for film-dialogue.server.ts (tests/acted-picture-round2.test.ts):
 *
 *  A · THE TWO AS THE FILM FIRST SHOWED THEM. A LATER place's picture is drawn with the film's first place's picture —
 *      the right faces in the right clothes, already looked at — as the reference of WHO the two are and WHAT they wear,
 *      beside each one's own head (carryTwoPicture). A place whose every try still fails the look against the photos is
 *      never kept silently: the try the looks against the photos and the reads score best is kept (bestPlaceTry); when
 *      none is right for both, the two are put into the new place from the first picture (keepTwoPicture) and looked at.
 *      `ACTED_PLACE_CARRY=off`: none of it — every place drawn, and kept, as before.
 *  B · THE HEAD OF A STOCK PORTRAIT, CUT WHERE ITS FACE IS (headCropFor): the five portraits the films are cast from are
 *      measured and LOOKED at (forehead to the bottom of the chin or beard, a collar's edge at most); any other stock
 *      portrait by ONE read of where its head is (FACE_BOX_ASK); a read that cannot be made or makes no sense: the fixed
 *      cut. `ACTED_HEAD_FIT=off`: the fixed cut (HEAD_CROP), as before.
 *  C · FACTS FIRST. A place's picture is told who the two are (their portraits' read facts, in short) and how they are
 *      held up (the posture, in short) FIRST — on its FIRST draw — and the scene's own words after them, all inside what
 *      the picture model is given of the moment (placeMoment: 560 characters for a staged picture, 240 for the close two-
 *      shot). `ACTED_FACTS_FIRST=off`: the moment as before.
 *  D · A SINGLE WITH SOMEBODY AT ITS EDGE has that edge cut off — a closer frame of the same picture, the speaker's side
 *      kept — and is looked at again for one face before it is drawn again (edgeTrimCrop). `ACTED_EDGE_TRIM=off`: drawn
 *      again, then dropped, as before. */
import { HEAD_CROP, type IdentityRead } from "./acted-grammar.ts";
import { SEATED_NOTE, STANDS_NOTE, clipEvent, stagedTwoShot } from "./acted-staging.ts";

const one = (s: unknown): string => (typeof s === "string" ? s : "").replace(/\s+/g, " ").trim();
const isOff = (v: string | undefined): boolean => (v || "").trim().toLowerCase() === "off";
/** THE SWITCHES — each new behaviour can be turned off on its own, and with it off the film is made exactly as before. */
export const placeCarryOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_PLACE_CARRY);
export const headFitOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_HEAD_FIT);
export const factsFirstOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_FACTS_FIRST);

/* ---- B · THE HEAD, CUT WHERE THE FACE IS ---- */

/** Where a portrait's head is, as fractions of the picture: the cut's left edge, top edge, width and height. */
export type HeadBox = { x: number; y: number; w: number; h: number };
/** THE FIVE PORTRAITS THE FILMS ARE CAST FROM, measured (2026-12-02) on a grid laid over each 1152 × 1481 photo and LOOKED
 *  at cut: the top of the hair to just below the chin — or the beard, where there is one — and the hair's own width; a
 *  collar's edge at most (JAMAL's sweater shows only at the two bottom corners, OMAR's and RAJ's collars at the edge).
 *  The fixed cut ended at 58% of the height: OMAR's beard ends at 68%, RAJ's at 72%. */
export const STOCK_HEADS: Readonly<Record<string, HeadBox>> = {
  tunde_0: { x: 0.22, y: 0, w: 0.56, h: 0.59 },
  valentina_0: { x: 0.17, y: 0.05, w: 0.66, h: 0.5 },
  omar_0: { x: 0.22, y: 0.06, w: 0.56, h: 0.625 },
  raj_0: { x: 0.2, y: 0.05, w: 0.6, h: 0.68 },
  mei_0: { x: 0.2, y: 0, w: 0.6, h: 0.57 },
};
/** A stock portrait's own name from its address ("/avatars/tunde_0.jpg" → "tunde_0"); "" for anything else. */
export function stockHeadKey(src: string | null | undefined): string {
  const m = /\/avatars\/([a-z0-9-]{1,40}_\d+)\.(?:jpe?g|png|webp)(?:[?#].*)?$/i.exec(String(src || ""));
  return m ? m[1].toLowerCase() : "";
}
const f3 = (n: number): string => String(Math.round(n * 1000) / 1000);
/** ffmpeg's crop for a box (the same form as HEAD_CROP). */
export function cropOf(b: HeadBox): string {
  return `crop=iw*${f3(b.w)}:ih*${f3(b.h)}:iw*${f3(b.x)}:ih*${f3(b.y)}`;
}
/** WHERE THE HEAD IS, asked ONCE of a stock portrait that is not measured above — one image, four numbers. */
export const FACE_BOX_ASK =
  "This is a head-and-shoulders portrait photo of one person. Say where their HEAD is, in percent of the picture: 0 is the top edge (or the left edge), 100 the bottom edge (or the right edge). Answer in EXACTLY 4 lines, each the label, a colon and ONE whole number, nothing else:\nHAIR TOP: the highest point of the hair or the head\nCHIN: the lowest point of the chin — or of the beard, when there is one\nLEFT: the leftmost point of the hair or the head\nRIGHT: the rightmost point of the hair or the head";
/** The read's four numbers, in percent; null when any is missing or they make no sense together. */
export type FaceBox = { top: number; chin: number; left: number; right: number };
export function parseFaceBox(text: unknown): FaceBox | null {
  const got: Partial<FaceBox> = {};
  const keys: Record<string, keyof FaceBox> = { "HAIR TOP": "top", TOP: "top", CHIN: "chin", LEFT: "left", RIGHT: "right" };
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const m = /^(HAIR\s+TOP|TOP|CHIN|LEFT|RIGHT)\s*[:=–—-]\s*(\d{1,3}(?:\.\d+)?)\s*%?/.exec(raw.replace(/[*_`#>]+/g, " ").replace(/^[\s\-•\d.)]+(?=[A-Z])/i, "").trim().toUpperCase());
    const k = m ? keys[m[1].replace(/\s+/g, " ")] : undefined;
    if (k && !(k in got)) got[k] = Number(m![2]);
  }
  const { top, chin, left, right } = got;
  if ([top, chin, left, right].some((v) => typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100)) return null;
  if (chin! - top! < 25 || right! - left! < 20) return null;
  return { top: top!, chin: chin!, left: left!, right: right! };
}
/** The cut from a read: a little above the hair, just below the chin, just outside the hair — no wider, as a share of
 *  the picture's width, than it is tall as a share of its height (kept on the head's middle) — inside the picture; null when the head it describes is too small, too big or too low to
 *  be a portrait's head (the fixed cut). Tried on the five measured portraits (Replicate's Claude Sonnet 4.6, 2026-12-02):
 *  the reader puts the chin 0–5 points LOWER than it is and the sides wide, so nothing is added below the chin it says,
 *  little at the sides — every chin and beard was whole, with a collar's band at most. */
export function boxOfFace(r: FaceBox | null | undefined): HeadBox | null {
  if (!r) return null;
  const y = Math.max(0, r.top / 100 - 0.03), bottom = Math.min(1, r.chin / 100 + 0.005);
  const h = bottom - y;
  const mid = (r.left + r.right) / 200;
  const half = Math.min((r.right - r.left) / 200 + 0.01, h / 2);
  const x = Math.max(0, mid - half), right = Math.min(1, mid + half);
  const box = { x, y, w: right - x, h };
  if (box.h < 0.3 || box.h > 0.92 || box.w < 0.3 || bottom > 0.9) return null;
  return box;
}
/** THE CUT a stock portrait's head is given: measured (STOCK_HEADS), else from its read (boxOfFace), else the fixed cut. */
export function headCropFor(src: string | null | undefined, read?: FaceBox | null): { crop: string; from: "measured" | "read" | "fixed" } {
  const measured = STOCK_HEADS[stockHeadKey(src)];
  if (measured) return { crop: cropOf(measured), from: "measured" };
  const box = boxOfFace(read);
  return box ? { crop: cropOf(box), from: "read" } : { crop: HEAD_CROP, from: "fixed" };
}

/* ---- C · FACTS FIRST ---- */

/** THE STORY'S DESCRIPTION OF ANYBODY ELSE IN A PLACE'S FIRST SCENE (film-dialogue.server.ts → withLooks: "… (Who else is
 *  in it, as the story describes them: the patient in bed nine — a frail woman in her eighties….)"), taken out of the scene
 *  so that placeMoment can say it as a whole HEAD item, without its brackets — cut after the facts and the posture, the
 *  scene lost the description at a clause and kept an open bracket (repair, 2026-12-02). `scene` is the rest, as it was. */
export const WHO_ELSE_LEAD = " (Who else is in it, as the story describes them: ";
export function splitWhoElse(scene: string | null | undefined): { scene: string; whoElse: string } {
  const s = String(scene ?? "");
  const at = s.indexOf(WHO_ELSE_LEAD);
  const end = at >= 0 ? s.indexOf(".)", at + WHO_ELSE_LEAD.length) : -1;
  if (at < 0 || end < 0) return { scene: s, whoElse: "" };
  const said = one(s.slice(at + WHO_ELSE_LEAD.length, end));
  return { scene: one(`${s.slice(0, at)} ${s.slice(end + 2)}`), whoElse: said ? `Who else is in it, as the story describes them: ${said}.` : "" };
}

/** WHO SOMEBODY IS, IN SHORT — their portrait's read facts (acted-grammar.ts → IdentityRead) as a place's picture is told
 *  them on its FIRST draw: "JAMAL: short dark hair; a full beard and moustache, never shaved." "" when nothing is known.
 *  (A MEDIUM length gives no length word, as identityWords: VALENTINA's waves read MEDIUM in her photo, LONG in a frame.) */
export function identityShort(name: string, held: IdentityRead | null | undefined): string {
  const n = one(name);
  if (!n || !held) return "";
  const parts: string[] = [];
  const len = held.length === "long" ? "long" : held.length === "short" ? "short" : "";
  const colour = held.colour === "dark" ? "dark" : held.colour === "light" ? "light" : held.colour === "grey" ? "grey" : "";
  const hair = [len, colour, "hair"].filter(Boolean).join(" ");
  if (held.worn === "loose" && held.length !== "short") parts.push(`${hair} worn LOOSE and down, never tied back`);
  else if (held.worn === "tied") parts.push(`${hair} tied back`);
  else if (len || colour) parts.push(hair);
  const beard = held.beard === "full" ? (held.moustache && held.moustache !== "none" ? "a full beard and moustache" : "a full beard") : held.beard === "stubble" ? "stubble" : "";
  const facial = beard || (held.moustache === "full" || held.moustache === "stubble" ? "a moustache" : "");
  if (facial) parts.push(`${facial}, never shaved`);
  if (held.glasses === "yes") parts.push("glasses on");
  return parts.length ? `${n}: ${parts.join("; ")}.` : "";
}
/** …of the two of a place, as one line ("" when nothing is known of either). */
export function factsShort(people: ReadonlyArray<{ name: string; held: IdentityRead | null | undefined }>): string {
  const said = people.map((p) => identityShort(p.name, p.held)).filter(Boolean);
  return said.length ? `AS IN THEIR PHOTOS — ${said.join(" ")}` : "";
}
/** HOW THEY ARE HELD UP, IN SHORT (acted-staging.ts → postureNote's two notes); anything else as it is. */
export const STANDS_SHORT = "Both stand upright on their feet — nobody squats, crouches, kneels or sits on the floor.";
export const SEATED_SHORT = "Whoever is lower sits on a real seat that belongs here — nobody squats, crouches or kneels on the floor.";
export function postureShort(note: string | null | undefined): string {
  const n = one(note);
  return n === STANDS_NOTE ? STANDS_SHORT : n === SEATED_NOTE ? SEATED_SHORT : n;
}
/** What the picture model is given of a place's moment (image-generation.server.ts → renderSideBySideTwoShot cuts it
 *  there): a staged picture's 560 characters, the close two-shot's 240. */
export const MOMENT_STAGED = 560;
export const MOMENT_CLOSE = 240;
/** at least this much of the scene's own words is kept after the head (or all of them, when they are shorter) */
const SCENE_FLOOR = 120;
/** THE MOMENT OF A PLACE'S PICTURE, FACTS FIRST — `head` (who they are; how they stand) first, each whole when it fits
 *  and cut at its last whole clause when it does not; then the scene's own words, cut at a sentence or a clause when
 *  they must be; then each `note` that still fits (whole, else cut at its last whole clause). Never longer than `budget`. */
export function placeMoment(o: { head: ReadonlyArray<string | null | undefined>; scene?: string | null; notes?: ReadonlyArray<string | null | undefined>; budget: number }): string {
  const budget = Math.max(0, Math.floor(o.budget));
  const scene = one(o.scene);
  let out = "";
  const used = (): number => (out ? out.length + 1 : 0);
  const add = (t: string): void => { out = out ? `${out} ${t}` : t; };
  const headRoom = budget - (scene ? Math.min(scene.length, SCENE_FLOOR) + 1 : 0);
  for (const h of o.head) {
    const t = one(h);
    if (!t) continue;
    const room = headRoom - used();
    if (t.length <= room) add(t);
    else if (room >= 60) { const cut = clipEvent(t, room - 1); if (cut && cut.length <= room) add(cut); }
  }
  const room = budget - used();
  if (scene && room >= 40) { const s = scene.length <= room ? scene : clipEvent(scene, room - 1); if (s && s.length <= room) add(s); }
  // (a note that does not fit whole is cut at its last whole clause when there is real room for one — the hair line read
  //  off the photos leads with the hair, which is what a place's picture got wrong; never a bare heading of a note)
  for (const n of o.notes || []) {
    const t = one(n);
    if (!t) continue;
    const left = budget - used();
    if (t.length <= left) add(t);
    else if (left >= 140) { const cut = clipEvent(t, left - 1); if (cut && cut.length >= 100 && cut.length <= left) add(cut); }
  }
  return out;
}

/* ---- A · THE TWO AS THE FILM FIRST SHOWED THEM ---- */

/** The keep-them-distinct sentence of a photographed two-shot — word for word image-generation.server.ts's own. */
export const TWO_DISTINCT = "Keep the two people clearly distinct and do NOT blend or swap their faces, hair or clothing, and reproduce each person's EXACT facial hair — the same beard, mustache and stubble on each — identically; never add, remove, thin or fade anyone's facial hair.";
/** The references of a later place's picture, in this order. */
export const CARRY_FROM = 1, CARRY_HEAD_A = 2, CARRY_HEAD_B = 3, CARRY_THING = 4;
const sideWord = (s: string | null | undefined): string => (s === "left" ? "on the LEFT of" : s === "right" ? "on the RIGHT of" : "in");
/** Who one of the two is, in a later place's picture: the one on their side of the first place's picture (reference 1)
 *  and the face of their own photo's head — in exactly the clothes of reference 1. */
export function carryPerson(o: { name: string; side?: "left" | "right" | "" | null; head: number; look?: string | null }): string {
  const n = one(o.name) || "this person";
  const look = one(o.look).replace(/["“”]/g, "'").slice(0, 200);
  return `${n}${look ? ` (${look})` : ""} — the SAME person as the one ${sideWord(o.side)} reference image ${CARRY_FROM}, with the face of reference image ${o.head}, ${n}'s own photo: the same face, the same hair worn the same way (its colour, length, and loose or tied), skin tone, apparent age and build, wearing EXACTLY what ${n} wears in reference image ${CARRY_FROM} — the same garments in the same colours, nothing added, nothing swapped`;
}
/** What reference 1 is (and is not), and who is who — said where a staged picture says its room and its faces. */
export function carryNotes(o: { nameA: string; nameB: string; setting: string }): { roomNote: string; faceNote: string } {
  const a = one(o.nameA) || "the first person", b = one(o.nameB) || "the second person";
  const setting = one(o.setting).slice(0, 140) || "this place";
  return {
    roomNote: ` Reference image ${CARRY_FROM} is a frame from EARLIER in this same film, in ANOTHER place: it shows WHO these two are and WHAT they wear, and nothing else. Copy NOTHING else of it — not its room, walls, furniture, counter, desk, screens, lights or windows, not their poses and not its framing: the place here is ${setting}, drawn as that place.`,
    faceNote: ` WHO IS WHO: reference image ${CARRY_HEAD_A} is ${a}'s face and ONLY ${a}'s; reference image ${CARRY_HEAD_B} is ${b}'s face and ONLY ${b}'s — the photos give the FACES only, never the clothes. These are the SAME two people as in reference image ${CARRY_FROM}, in the same clothes, now in this place: never a different face, skin tone, hair colour, hairstyle or age, and never one's look given to the other.`,
  };
}
/** WHAT A LATER PLACE'S PICTURE IS ASKED FIRST — before the staging's long words: the same two people as reference 1, in
 *  their clothes and with their hair worn as it is there, now in this place. (Test draws, 2026-12-02, the seventh film's
 *  station → room nine, on nano-banana-pro: told this only at the END of a 7,000-character ask, the picture had JAMAL
 *  right and VALENTINA a stranger with her hair tied back; with these words first, three draws of three had her hair loose
 *  — two plainly her, one with curlier hair than hers — and JAMAL right in all four; drawn from the station's frame with
 *  the patient far down its corridor, the patient was not carried into room nine.) */
export function carryLead(o: { nameA: string; nameB: string; sideA?: "left" | "right" | "" | null; sideB?: "left" | "right" | "" | null; setting: string }): string {
  const a = one(o.nameA) || "the first person", b = one(o.nameB) || "the second person";
  const at = (n: string, s: string | null | undefined): string => (s === "left" || s === "right" ? `${n} (on the ${s.toUpperCase()} there)` : n);
  const setting = one(o.setting).slice(0, 140) || "another place";
  return `THE SAME TWO PEOPLE, NOW IN ANOTHER PLACE: reference image ${CARRY_FROM} is an earlier frame of this film with ${at(a, o.sideA)} and ${at(b, o.sideB)} in it. Draw exactly those two people again — the same faces, skin tone and age, the same hair worn exactly as it is in reference image ${CARRY_FROM} (loose stays loose and down, tied stays tied), the same clothes in the same colours — now in ${setting}. Only the place, how they stand and the camera change; nobody else's face, hair or age.`;
}
/** THE WHOLE ASK of a later place's picture — carryLead, then acted-staging.ts → stagedTwoShot (its staging, moment, mood
 *  and look as any place's) — references: 1 the first place's picture, 2 and 3 the two heads, 4 the film's thing when it
 *  is in view (`thingNote`, bound to reference 4). "" when there is no staging (the place is drawn as before). */
export function carryTwoPicture(o: { staging: unknown; setting: string; nameA: string; nameB: string; sideA?: "left" | "right" | "" | null; sideB?: "left" | "right" | "" | null; lookA?: string | null; lookB?: string | null; act?: string; mood?: string; look?: string; comp: string; ownWorld?: boolean; thingNote?: string }): string {
  const notes = carryNotes({ nameA: o.nameA, nameB: o.nameB, setting: o.setting });
  const staged = stagedTwoShot({
    staging: o.staging, setting: one(o.setting).slice(0, 140) || "a cinematic interior",
    personA: carryPerson({ name: o.nameA, side: o.sideA, head: CARRY_HEAD_A, look: o.lookA }),
    personB: carryPerson({ name: o.nameB, side: o.sideB, head: CARRY_HEAD_B, look: o.lookB }),
    act: o.act, mood: o.mood, consistency: TWO_DISTINCT, roomNote: notes.roomNote, faceNote: notes.faceNote, thingNote: o.thingNote || "", comp: o.comp, ownWorld: o.ownWorld, look: o.look,
  });
  return staged ? `${carryLead({ nameA: o.nameA, nameB: o.nameB, sideA: o.sideA, sideB: o.sideB, setting: o.setting })} ${staged}` : "";
}
/** THE LAST RESORT (every try of a later place failed the look against the photos for somebody): the SAME two, copied
 *  from the first place's picture — faces, hair, clothes — put into the new place, which is all that is drawn anew; they
 *  stand as its moment has them. References: 1 the first place's picture, 2 and 3 the two heads. */
export function keepTwoPicture(o: { nameA: string; nameB: string; sideA?: "left" | "right" | "" | null; setting: string; moment?: string | null; posture?: string | null; notes?: string | null; comp: string }): string {
  const a = one(o.nameA) || "the first person", b = one(o.nameB) || "the second person";
  const sideA = o.sideA === "right" ? "right" : "left", sideB = sideA === "left" ? "right" : "left";
  const moment = clipEvent(o.moment, 200).replace(/[\s.]+$/, "");
  const setting = one(o.setting).slice(0, 140) || "another place";
  return [
    `Reference image ${CARRY_FROM} is a frame of a film with two people in it: ${a} on the ${sideA} and ${b} on the ${sideB}.`,
    `Make the NEXT place of the same film: these SAME two people, copied from reference image ${CARRY_FROM} — the very same faces, skin tone, hair (its colour and length, worn the same way), age and build, and the very same clothes in the same colours — now in ${setting}.`,
    `EVERYTHING around them is that place, drawn as that place with its own walls, floor, furniture and light; NOTHING of reference image ${CARRY_FROM}'s room is left in it — none of its counters, desks, screens, windows or walls.`,
    moment ? `The moment: ${moment}.` : "",
    one(o.posture),
    `${a} stays on the ${sideA} and ${b} on the ${sideB}, both faces toward the camera, turned three-quarters, sharp and well lit, a natural distance apart in a medium shot, ${one(o.comp) || "the frame's own composition"}.`,
    `Reference images ${CARRY_HEAD_A} and ${CARRY_HEAD_B} are ${a}'s and ${b}'s own photos — their FACES only, never their clothes.`,
    TWO_DISTINCT,
    one(o.notes),
    `Photoreal, a real photographed film frame. No caption, no subtitle, no watermark.`,
  ].filter(Boolean).join(" ");
}

/* ---- D · A SINGLE WITH SOMEBODY AT ITS EDGE ---- */

/** THE SWITCH (`ACTED_EDGE_TRIM=off`: a single with a second face at its edge is drawn again, then dropped, as before). */
export const edgeTrimOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_EDGE_TRIM);
/** How much of a single is kept when its far edge is cut off. */
export const EDGE_KEEP = 0.8;
/** A CLOSER FRAME OF THE SAME SINGLE (the seventh film: both of JAMAL's singles were lost on "somebody else at its edge" —
 *  drawn again from the station's frame, he was right, in his own scrubs, and VALENTINA's profile filled the last eighth
 *  of the frame, the side he looks toward). The speaker stood on `side` of the place's picture and looks toward the other
 *  edge, where the one spoken to is: that edge is cut off — the speaker's 80% of the width, the top 80% of the height
 *  less a sliver — and scaled back to the frame's size (`size`, when it is known; else as near as whole pixels allow) —
 *  ffmpeg's filter. The picture is then looked at again for ONE face. */
export function edgeTrimCrop(side: "left" | "right", size?: { w: number; h: number } | null): string {
  const k = EDGE_KEEP;
  const back = size && size.w > 0 && size.h > 0 ? `scale=${Math.round(size.w)}:${Math.round(size.h)}` : `scale=trunc(iw/${k}/2)*2:trunc(ih/${k}/2)*2`;
  return `crop=iw*${k}:ih*${k}:${side === "left" ? "0" : `iw*${f3(1 - k)}`}:ih*0.04,${back},setsar=1`;
}

/** ONE TRY of a place's picture as it is scored: how many of the two the look against their own photo found in it
 *  (`seen`, 0–2), and how many of the portraits' facts its read found different (`misses`; null: not read, or it could
 *  not be read). */
export type PlaceTry = { n: number; url: string; seen: number; misses?: number | null; /** SENT BACK by a look the scoring below cannot see — a face turned away from the camera, somebody on the floor, hair not as the film's first place has it (repair, 2026-12-02: such a try ranked first and was logged "both found as their photos" — the "Dryer Number Seven" failure the faces look exists to stop) */ rejected?: boolean };
/** THE TRY TO KEEP when no try passed every look: a try no look sent back before any that one did; then the most people
 *  found as their photos; then the fewest differences in the reads (an unread try after every read one); then the later
 *  try (it was told more). null: no try. */
export function bestPlaceTry<T extends PlaceTry>(tries: ReadonlyArray<T>): T | null {
  let best: T | null = null;
  const miss = (t: T): number => (typeof t.misses === "number" ? t.misses : 99);
  for (const t of tries) {
    if (!t || !t.url) continue;
    if (best && !!t.rejected !== !!best.rejected) { if (!t.rejected) best = t; continue; }
    if (!best || t.seen > best.seen || (t.seen === best.seen && (miss(t) < miss(best) || (miss(t) === miss(best) && t.n > best.n)))) best = t;
  }
  return best;
}
/** A try in a few words, for the log: "try 2: both found as their photos, 1 difference in the reads". */
export function placeTryLine(t: PlaceTry | null | undefined): string {
  if (!t) return "no try";
  const who = t.seen >= 2 ? "both found as their photos" : t.seen === 1 ? "ONE of the two found as their photo" : "NEITHER found as their photo";
  const reads = typeof t.misses === "number" ? `, ${t.misses} difference${t.misses === 1 ? "" : "s"} in the reads` : ", not read";
  return `try ${t.n}: ${who}${reads}${t.rejected ? " (SENT BACK by a look: a face turned away, somebody on the floor, or hair not as the first place)" : ""}`;
}

/* ═══════════════════ THE SEVENTH FILM'S SOUND (2026-12-02) ═══════════════════
 * E · ONLY THE WRITTEN LINE IS HEARD. Between VALENTINA's line in shot 3 ("…like something's there.") and JAMAL's in shot 4,
 *     a voice said "Let it out, the Keralipa." — nobody wrote it. Measured on the film (the vocal split the cast-voice step
 *     uses, cjwbw/demucs, and the word timer the trims use, whisperx): her line's voice ends at 21.25 s, the vocal stem then
 *     drops to −45…−55 dB for 0.4 s, and the stray runs 21.7–22.9 s, out of her moving mouth; whisperx wrote no word for it —
 *     it stretched her last word "there." from 20.94 to 22.88 s, so the tail was kept as part of the line. The clip's own
 *     vocal is now GATED to where its written line is spoken — the heard words matched to the written ones, the last one cut
 *     to the length a word can have, and the voice's own run around them — and silenced outside it with short fades; a
 *     WORDLESS shot's vocal goes entirely (unless its own words name a voiced sound: a moan, a whisper, breathing). Fails
 *     open: words that cannot be matched to the line leave the vocal whole. `ACTED_VOICE_GATE=off`: no gate. */
export const voiceGateOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_VOICE_GATE);
export type HeardWord = { word: string; start: number; end: number };
/** A word as it is compared: lower case, no accents, letters and digits only ("Something's" → "somethings"). */
export function wordKey(w: unknown): string {
  return String(w ?? "").normalize("NFKD").replace(/\p{M}+/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}
/** The written line's words, as compared. */
export function lineWords(line: unknown): string[] {
  return String(line ?? "").split(/[\s\-–—/]+/).map(wordKey).filter(Boolean);
}
const editDistance = (a: string, b: string): number => {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
};
/** Is a heard word the written one? The same; one the start of the other (both four letters or more); or one letter off
 *  (two, from seven letters) — the word timer's spellings ("medication" / "medications", "Val" / "Vall"). */
export function sameWord(heard: string, written: string): boolean {
  if (!heard || !written) return false;
  if (heard === written) return true;
  const long = Math.max(heard.length, written.length);
  if (heard.length >= 4 && written.length >= 4 && (heard.startsWith(written) || written.startsWith(heard))) return true;
  return long >= 4 && editDistance(heard, written) <= (long >= 7 ? 2 : 1);
}
/** The longest a spoken word lasts, by its letters: a timer that gives one word two seconds has given it whatever came
 *  after it (the seventh film's "there.", 1.94 s, held the stray words). */
export function wordMaxSeconds(word: unknown): number {
  return Math.min(1.2, 0.25 + 0.09 * wordKey(word).length);
}
/** WHERE THE WRITTEN LINE IS SPOKEN in a take, from its heard words: the written words matched to the heard ones in order
 *  (the longest match; the later written words to the earliest heard ones it can) — from the first matched word's start to
 *  the last matched word's end, cut to the length a word can have. `lastStart` = where that last word begins;
 *  `firstWritten` / `lastWritten` = which WRITTEN words (0-based) the first and last matched ones are. null when under half
 *  the written words (and under two) are heard: the take is not this line, and nothing is cut. */
export function lineSpanFromWords(heard: ReadonlyArray<HeardWord> | null | undefined, line: unknown): { start: number; end: number; lastStart: number; matched: number; of: number; firstWritten: number; lastWritten: number } | null {
  const want = lineWords(line);
  const got = (heard || []).filter((w) => w && Number.isFinite(w.start) && Number.isFinite(w.end) && w.end >= w.start).map((w) => ({ ...w, key: wordKey(w.word) })).filter((w) => w.key);
  if (!want.length || !got.length) return null;
  const n = got.length, m = want.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) dp[i][j] = sameWord(got[i - 1].key, want[j - 1]) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const pairs: Array<[number, number]> = [];
  for (let i = n, j = m; i > 0 && j > 0;) {
    if (dp[i - 1][j] === dp[i][j]) i--;
    else if (dp[i][j - 1] === dp[i][j]) j--;
    else { pairs.push([i - 1, j - 1]); i--; j--; }
  }
  const matched = pairs.length;
  if (matched < Math.max(2, Math.ceil(m * 0.5))) return null;
  const [fi, fj] = pairs[pairs.length - 1], [li, lj] = pairs[0];
  const first = got[fi], last = got[li];
  return { start: first.start, end: Math.min(last.end, last.start + wordMaxSeconds(last.word)), lastStart: last.start, matched, of: m, firstWritten: fj, lastWritten: lj };
}
/** THE LINE'S EDGES, AS WRITTEN (repair, 2026-12-02). The word timer writes a name or a number its own way — "Carol Lipa" for
 *  "Keralipa", "3" for "Three", "1998." for "nineteen ninety-eight", "Well," for a whispered "Val," — so a line's first or
 *  last written word can be SAID and still not be matched: cut or silenced from the last matched word, the name was cut off
 *  the take and the mouth said "Kerali-" with no sound. An edge whose written words were not all heard is therefore never
 *  cut or silenced on that side (`head` / `tail` false: kept whole there); more than EDGE_UNHEARD written words unheard at
 *  either edge is not this line as written — another speaker first, its sentences in another order — and nothing is done
 *  (null). A line heard from its first written word to its last is gated and cut exactly as before. */
export const EDGE_UNHEARD = 3;
export function lineEdges(span: { of: number; firstWritten: number; lastWritten: number } | null | undefined): { head: boolean; tail: boolean } | null {
  if (!span) return null;
  const lead = span.firstWritten, trail = span.of - 1 - span.lastWritten;
  if (!(lead >= 0) || !(trail >= 0) || lead > EDGE_UNHEARD || trail > EDGE_UNHEARD) return null;
  return { head: lead === 0, tail: trail === 0 };
}
/** Can the gate match this line's words at all? A line written without spaces between its words (Chinese, Japanese, Thai,
 *  Lao, Khmer, Burmese) is ONE "word" to lineWords and is never matched — the gate is then inert for it, and says so. */
export function gateCanMatch(line: unknown): boolean {
  return !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u.test(String(line ?? ""));
}
/** How loud a vocal stem is, every `step` seconds (RMS, dBFS), from 16-bit little-endian mono samples at `rate`. */
export function levelsOf(pcm: Uint8Array, rate = 16000, step = 0.05): number[] {
  const view = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const n = pcm.byteLength >> 1;
  const w = Math.max(1, Math.round(rate * step));
  const out: number[] = [];
  for (let at = 0; at + w <= n; at += w) {
    let s = 0;
    for (let k = at; k < at + w; k++) { const v = view.getInt16(k * 2, true) / 32768; s += v * v; }
    out.push(10 * Math.log10(s / w + 1e-12));
  }
  return out;
}
/** THE VOICE'S RUNS in a vocal stem: windows louder than 15 dB under its SPEAKING level (the median of its windows within
 *  20 dB of its loud ones — its 90th percentile; never a floor under −50 dB), joined across quiet shorter than `gap` seconds.
 *  [] when nothing in it is a voice. (Measured on the seventh film's stem: the line spoken at about −22 dB, the 0.4 s between
 *  it and the stray words at −41 to −50 — the bleed of the split; a floor 30 dB under the loud level ran the two together.) */
export function voicedRuns(levels: ReadonlyArray<number>, step = 0.05, gap = 0.25): Array<{ start: number; end: number }> {
  const heardAt = levels.filter((v) => Number.isFinite(v) && v > -60).sort((a, b) => a - b);
  if (!heardAt.length) return [];
  const loud = heardAt[Math.min(heardAt.length - 1, Math.floor(heardAt.length * 0.9))];
  if (loud < -45) return [];
  const speakingAt = heardAt.filter((v) => v > loud - 20);
  const floor = Math.max(-50, speakingAt[Math.floor(speakingAt.length / 2)] - 15);
  const runs: Array<{ start: number; end: number }> = [];
  levels.forEach((v, k) => {
    if (!(v > floor)) return;
    const s = k * step, e = (k + 1) * step;
    const last = runs[runs.length - 1];
    if (last && s - last.end < gap) last.end = e;
    else runs.push({ start: s, end: e });
  });
  return runs.map((r) => ({ start: Math.round(r.start * 1000) / 1000, end: Math.round(r.end * 1000) / 1000 }));
}
/** How much is kept before the line's first word, and after its last. */
export const GATE_LEAD = 0.12, GATE_TAIL = 0.15, GATE_FADE = 0.06;
/** THE GATE OF ONE TAKE'S VOCAL — the stretch kept, in seconds; `spans` [] = none of it (a wordless shot); null = keep it
 *  whole (the words were not heard, or not this line). `stray` = the seconds of voice the gate takes out (0: nothing to do —
 *  the take is left as it is). The kept stretch runs from the line's first word (back to where that voice began, at most
 *  0.3 s before it) to the end of the voice the last word is in — never past 0.35 s after that word can end — and a breath
 *  (GATE_LEAD, GATE_TAIL) either side. (Repair, 2026-12-02: an edge whose written words were not all heard is kept whole on
 *  that side — lineEdges; and a voice of more than 0.3 s BEFORE the line stays heard: the trim keeps that picture, and
 *  silenced it was a mouth moving with no sound — the owner's old complaint.) */
export function voiceGate(o: { words: ReadonlyArray<HeardWord> | null | undefined; line: string; levels: ReadonlyArray<number>; step?: number; dur: number }): { spans: Array<[number, number]>; stray: number; why: string } | null {
  const step = o.step || 0.05;
  const dur = Math.max(0, Number(o.dur) || 0);
  const runs = voicedRuns(o.levels, step);
  const voiced = (a: number, b: number): number => runs.reduce((s, r) => s + Math.max(0, Math.min(b, r.end) - Math.max(a, r.start)), 0);
  const all = voiced(0, dur);
  if (!one(o.line)) return { spans: [], stray: Math.round(all * 100) / 100, why: "a shot nobody speaks in: none of its vocal" };
  const span = lineSpanFromWords(o.words, o.line);
  const edge = lineEdges(span);
  if (!span || !edge) return null;
  const at = (t: number) => runs.find((r) => r.start - step <= t && t <= r.end + step) || null;
  const head = at(span.start);
  let start = edge.head ? Math.max(0, (head ? Math.max(head.start, span.start - 0.3) : span.start) - GATE_LEAD) : 0;
  if (voiced(0, start) > 0.3) start = 0;
  const tail = at(span.lastStart);
  // (the end of the voice the last word is in — where the voice stopped, even before the timer's end of that word — never
  //  more than 0.35 s after the end that word can have)
  const end = edge.tail ? Math.min(dur, (tail ? Math.min(tail.end, span.end + 0.35) : span.end) + GATE_TAIL) : dur;
  const stray = Math.round((all - voiced(start, end)) * 100) / 100;
  const kept = !edge.head && !edge.tail ? " (neither its first nor its last written word heard as written: kept whole)" : !edge.head ? " (its first written word not heard as written: everything before it kept)" : !edge.tail ? " (its last written word not heard as written: everything after it kept)" : "";
  return { spans: [[Math.round(start * 1000) / 1000, Math.round(end * 1000) / 1000]], stray, why: `the line (${span.matched} of ${span.of} words heard) is kept ${start.toFixed(2)}–${end.toFixed(2)} s${kept}` };
}
/** ffmpeg's volume filter for a gate: 1 inside each kept stretch, 0 outside, with GATE_FADE fades; spans [] = silence. */
export function gateVolume(spans: ReadonlyArray<readonly [number, number]>, fade = GATE_FADE): string {
  if (!spans.length) return "volume=0";
  const f = Math.max(0.01, fade);
  const minus = (v: number): string => (v < 0 ? `+${(-v).toFixed(3)}` : `-${v.toFixed(3)}`);
  const one1 = ([a, b]: readonly [number, number]): string => `clip(min((t${minus(a - f)})/${f.toFixed(3)}\\,(${(b + f).toFixed(3)}-t)/${f.toFixed(3)})\\,0\\,1)`;
  const expr = spans.map(one1).reduce((x, y) => `max(${x}\\,${y})`);
  return `volume=eval=frame:volume=${expr}`;
}
/** THE SPLIT'S OWN DELAY (measured 2026-12-02 on the seventh film's shot 3 — sync-probe, then sync-fix: 0.0 ms): the vocal
 *  split (cjwbw/demucs) hands back both of its parts 25.1 ms LATE against the take — its mp3 encoder's delay, 1,105 samples
 *  at 44.1 kHz, carried as sound (a WAV sent in gives the same) — and the limiter's look-ahead (alimiter, its 5 ms attack)
 *  delays what comes out of it 5 ms more: rebuilt as it was, a gated take's sound was 30 ms behind its picture. */
export const SPLIT_DELAY = 0.02506, LIMITER_DELAY = 0.005;
/** THE GATED TAKE'S SOUND, rebuilt from the split's two parts (ffmpeg -filter_complex; input 1 the vocal, input 2 the rest
 *  — the take is input 0): each part freed of the steady offset the split leaves in it (a 20 Hz high-pass, BEFORE the gate
 *  multiplies it — the rest part carried about three times the take's DC offset, and a gated offset is a thump); the vocal
 *  gated on its OWN timeline, where its words and levels were measured; both pulled back by SPLIT_DELAY; mixed, limited,
 *  and the limiter's delay taken back (by a trim — every ffmpeg has it; the limiter's own `latency` option is newer). */
export function gateMixFilter(spans: ReadonlyArray<readonly [number, number]>): string {
  const back = `atrim=start=${SPLIT_DELAY},asetpts=PTS-STARTPTS`;
  return `[1:a]aresample=48000,highpass=f=20,${gateVolume(spans)},${back},apad[v];[2:a]aresample=48000,highpass=f=20,${back},apad[r];[v][r]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95:level=0,atrim=start=${LIMITER_DELAY},asetpts=PTS-STARTPTS[a]`;
}
/** Is the take PLAINLY TALKING ON after its written line — the timer's last matched word runs 0.4 s past the length a word
 *  can have, or a heard word starts 0.25 s or more after the line can end (ONE is enough: a stray the timer writes as one
 *  word left the take whole, and the gate then silenced a moving mouth — repair, 2026-12-02)? With where its line is; null
 *  when not, or when its last written word was not heard as written, or the words are not this line as written (lineEdges). */
function talkedOn(words: ReadonlyArray<HeardWord> | null | undefined, line: string): { span: NonNullable<ReturnType<typeof lineSpanFromWords>>; after: HeardWord[] } | null {
  const span = lineSpanFromWords(words, line);
  const edge = lineEdges(span);
  if (!span || !edge || !edge.tail) return null;
  const heard = (words || []).filter((w) => w && Number.isFinite(w.start) && Number.isFinite(w.end));
  const last = heard.find((w) => w.start === span.lastStart);
  const after = heard.filter((w) => w.start > span.lastStart + 0.01 && w.start >= span.end + 0.25 && wordKey(w.word));
  const stretched = !!last && last.end - span.end > 0.4;
  return stretched || after.length >= 1 ? { span, after } : null;
}
/** …as a yes or no: the take's vocal is gated later only where it is (film-dialogue.server.ts → trimClip, gateAt) — a take
 *  that does not talk on has nothing stray to take out, and its breaths are its own. */
export function talksOn(words: ReadonlyArray<HeardWord> | null | undefined, line: string): boolean {
  return !!talkedOn(words, line);
}
/** How long after the drop the take's sound is looked at for the voice coming back. */
export const TALK_BACK_LOOK = 2;
/** THE TAKE ENDS WITH ITS LINE (the same seventh-film shot): gated, the stray words are gone but the mouth that said them
 *  still moves for 1.2 s after the line. Where the take plainly goes on talking after its written line — the timer's last
 *  matched word runs 0.4 s past the length a word can have, or two heard words follow it — and its sound (the take's own,
 *  before any split: `levels` every `step` s) drops 10 dB under the line's own level for 0.2 s after that word and then
 *  comes back as loud as the line for 0.4 s, the take is ENDED where that drop begins (the caller keeps its usual breath
 *  after it). With heard words after the line and no drop, it ends where the line's last word can end. null: nothing to cut.
 *  (Repair, 2026-12-02: never where the line's last written word was not heard as written — "…that door, Carol Lipa." cut
 *  the name off the take; ONE heard word after the line is enough — talkedOn; the voice coming back is looked for in the
 *  TALK_BACK_LOOK seconds after the drop, never at the clip's far end, and a return 10 dB or more LOUDER than the line is a
 *  bang, a slam or a sting, not the take talking on — shot 9 with the reveal's sound after it was ended before the sound;
 *  and a shot whose own words name a sound that is not a voice (`sound` — namesSound: three knocks answering the line) is
 *  never cut on loudness alone: only on heard words.) */
export function strayTailCut(o: { words: ReadonlyArray<HeardWord> | null | undefined; line: string; levels: ReadonlyArray<number>; step?: number; dur: number; sound?: boolean }): number | null {
  const step = o.step || 0.05;
  const talked = talkedOn(o.words, o.line);
  if (!talked) return null;
  const { span, after } = talked;
  const at = (t: number): number => Math.max(0, Math.min(o.levels.length - 1, Math.floor(t / step)));
  const inLine = o.levels.slice(at(span.start), at(span.end) + 1).filter((v) => Number.isFinite(v) && v > -70).sort((a, b) => a - b);
  // (the line's SPEAKING level: the median of its windows within 20 dB of its loud ones — its pauses left out)
  const spoken = inLine.filter((v) => v > (inLine[Math.floor(inLine.length * 0.9)] ?? 0) - 20);
  if (spoken.length >= 4 && !o.sound) {
    const level = spoken[Math.floor(spoken.length / 2)];
    const quiet = Math.round(0.15 / step), back = Math.round(0.4 / step), look = Math.round(TALK_BACK_LOOK / step);
    for (let k = at(span.lastStart + 0.1); k <= at(span.end + 0.5) && k + quiet < o.levels.length; k++) {
      if (!o.levels.slice(k, k + quiet).every((v) => v < level - 8)) continue;
      const next = o.levels.slice(k + quiet, k + quiet + look);
      const loud = next.filter((v) => v >= level - 6).length;
      if (loud >= back && !next.some((v) => v > level + 10)) return Math.round(Math.max(span.lastStart + 0.1, k * step) * 1000) / 1000;
      break;
    }
  }
  return after.length >= 1 && span.end < o.dur - 0.6 ? Math.round(span.end * 1000) / 1000 : null;
}
/* ---- F · THE REVEAL, SEEN FROM BEHIND THE TWO ----
 * The seventh film's last shot ("In the dark corner untouched by the night-light, Patient In Bed Nine stands rigid, facing the
 * wall … as Valentina and Jamal freeze near the empty bed") was drawn INTO the place's picture, its camera kept: the patient
 * stood lit, right beside the man, close to the lens; he looked at the floor; nobody faced her. Not frightening. It is now a
 * NEW CAMERA on the very next instant: low behind the two — their backs and shoulders large in the foreground, frozen, turned
 * toward it — and the figure SMALL and FAR in the darkest part of the place, exactly where the words put it, unlit, never
 * beside either of them. Image 1 is the place as the film left it; the thing's own picture and the first picture of the two
 * (who they are, from behind: hair and clothes) ride along where the editor takes them. `ACTED_REVEAL_TOWARD=off`: the reveal
 * is drawn into the place's picture, its camera kept, as before. */
export const revealTowardOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_REVEAL_TOWARD);
const SPOT = /(?<![\p{L}])(?:in|at|by|near|inside|against|under|beneath|beyond)\s+(?:the|a|an|its|their)\s+(?:[\p{L}'’-]+\s+){0,3}(?:corner|doorway|door|end|window|alcove|closet|wardrobe|curtain|curtains|stairs|staircase|landing|hall|hallway|corridor|shadows?|dark|treeline|trees|tree line|edge|wall|back)(?![\p{L}])(?:\s+(?:of|untouched|beyond|behind|past|where|by|near)\s+[^,.;:!?]{0,50})?/iu;
/** WHERE THE THING IS, in its moment's own words ("in the dark corner untouched by the night-light"); "" when they say none. */
export function revealSpot(moment: unknown): string {
  const m = SPOT.exec(one(moment).replace(/["“”]/g, ""));
  const s = m ? m[0].replace(/[\s,]+$/, "").slice(0, 120) : "";
  return s ? `${s[0].toLowerCase()}${s.slice(1)}` : "";
}
/** …and which way it faces, when the words say: "facing the wall" → its back half to us. */
export function revealFacing(moment: unknown): string {
  const m = one(moment);
  if (/\bfacing\s+(?:the|a|its)\s+(?:wall|corner)\b|\b(?:its|her|his)\s+back\s+(?:turned|to)\b|\bback\s+to\s+(?:us|the room|them)\b/i.test(m)) return "turned AWAY from the camera, its face to the wall: only the back of its head and its hair show, never its face";
  return "";
}
/** The references of a reveal seen from behind the two, in this order (an absent one is not counted). */
export function revealTowardRefs(o: { thing?: string | null; two?: string | null }): { thing: number; two: number } {
  const thing = o.thing ? 2 : 0;
  return { thing, two: o.two ? (thing ? 3 : 2) : 0 };
}
/** WHAT THE REVEAL IS ASKED, SEEN FROM BEHIND THE TWO. `thingRef` / `twoRef`: the number of the thing's picture and of the
 *  two's first picture among the references (0: not handed over — the editor that takes one picture). `thingKind` as
 *  acted-staging.ts → ThingRef. Never longer than `max`. */
export function revealTowardPicture(o: { nameA: string; nameB: string; lookA?: string | null; lookB?: string | null; facts?: string | null; moment: string; twoRef?: number; thingRef?: number; thingKind?: "creature" | "figure" | "scene" | null; thingName?: string | null; thingLook?: string | null; outdoors?: boolean; max?: number }): string {
  const a = one(o.nameA) || "the first of the two", b = one(o.nameB) || "the second of the two";
  const place = o.outdoors ? "this place" : "this room";
  const spot = revealSpot(o.moment) || (o.outdoors ? "at the darkest far edge of this place" : "in the darkest far corner of this room");
  const facing = revealFacing(o.moment);
  const look = (n: string, l: string | null | undefined): string => { const w = one(l).replace(/["“”]/g, "'").slice(0, 150); return w ? `${n} — ${w}` : n; };
  const who = o.thingRef
    ? o.thingKind === "creature" ? `the creature in reference image ${o.thingRef} — that exact creature (its look, never its pose), nothing else of that picture`
    : o.thingKind === "scene" ? `the far-off figure in reference image ${o.thingRef} — that exact figure, the same hair and clothes (its look, never its pose); never the two people in that picture, nothing else of it`
    : `the figure in reference image ${o.thingRef} — that exact figure, the same hair and clothes (its look, never its pose), nothing else of that picture`
    : one(o.thingLook) ? `${one(o.thingName) || "the figure"}: ${one(o.thingLook).replace(/["“”]/g, "'").slice(0, 160)}` : one(o.thingName) || "a figure";
  const moment = clipEvent(o.moment, 260).replace(/["“”]/g, "'").replace(/[\s.;,]+$/, "");
  const parts = (withMoment: boolean, withLooks: boolean): string => [
    `A NEW CAMERA ANGLE ON THE VERY NEXT INSTANT of a live-action horror film. Reference image 1 is ${place} a moment ago: the same place — its walls, floor, furniture, lamp and light — now seen from a new camera position.`,
    `THE CAMERA IS BEHIND ${a} AND ${b}, at their shoulder height, a few steps behind them, a WIDE frame with the whole of ${place} beyond them in view: in the FOREGROUND, large, sharp and dark against ${place}, are the two of them seen from BEHIND — the backs of their heads and their shoulders, at most the edge of a cheek in profile — frozen where they stand, both turned toward the far dark part of ${place}, staring into it.`,
    `They are the SAME two people as in reference image ${o.twoRef || 1}: ${withLooks ? `${look(a, o.lookA)}; ${look(b, o.lookB)}` : `${a} and ${b}`} — the same hair worn the same way, the same skin tone and build, the same clothes in the same colours.${o.facts && withLooks ? ` ${one(o.facts)}` : ""}`,
    withMoment && moment ? `The moment: ${moment}.` : "",
    `FAR BEYOND THEM, deep in the picture, ${spot}, stands ONE figure — ${who}${facing ? ` — ${facing}` : ""}. It is SMALL and FAR in the frame — the whole of it no taller than a third of the picture's height, much smaller than either of the two — deep in shadow, away from every lamp and unlit: only its faint pale shape shows against the dark. It is never beside or between the two, never in the light, never near the camera, never looking at the camera.`,
    `Between them and it: the dark, empty floor of ${place}. Only the place's own dim light; nothing glows. Nobody smiles; no face turns to the camera. Everyone is fully clothed.`,
    `Photographed: a real film frame with the grain and colour of reference image 1, dim and cold. No text anywhere.`,
  ].filter(Boolean).join(" ");
  const max = o.max || 2400;
  for (const [m, l] of [[true, true], [false, true], [false, false]] as Array<[boolean, boolean]>) { const p = parts(m, l); if (p.length <= max) return p; }
  return parts(false, false).slice(0, max);
}
/** THE CLIP OF A REVEAL SEEN FROM BEHIND THE TWO: the drawn reveal's words (acted-staging.ts → silentRules, revealClip) say
 *  "faces in view", "in the dark behind them", "one of them turns to look at it" — of a picture whose two face away from us,
 *  toward it. Those sentences are said as the picture is. */
export const TOWARD_STAY = "Both of them stay where they are in the foreground, seen from behind, frozen, facing it — neither turns to the camera.";
export const TOWARD_REACT = "Both of them FREEZE where they stand, staring at it — whatever their hands were doing stops dead; nobody screams, nobody runs, nobody turns to the camera.";
export function towardClipNotes<T extends { look: string; lookTight: string; lookShort: string }>(notes: T, said: { stay: string; react: string }): T {
  const fix = (s: string): string => s.split(said.stay).join(TOWARD_STAY).split(said.react).join(TOWARD_REACT).replace(/\bIn the dark behind them stands\b/g, "Far beyond them, in the darkest part of the place, stands");
  return { ...notes, look: fix(notes.look), lookTight: fix(notes.lookTight), lookShort: fix(notes.lookShort) };
}

/* ---- G · A HELD THING KEEPS ITS LOOK IN ITS PLACE ----
 * The seventh film: JAMAL stirs a brown paper cup at the nurses' station in shot 1; three shots later, in the same place,
 * "Jamal sets his cup down firmly" — and the cup he sets down is BLUE. No picture was drawn between: the frame shot 4 grew
 * out of had no cup in it, and the clip, told of "his cup", made one. Every still of a place is already an edit of a picture
 * of that place (its first picture, its latest still, the frame before); the clip is what is told the thing in words only.
 * A thing in hand that the place has shown before is now read ONCE off the place's first picture (else its latest still) —
 * its colour, material and size, a few words — and every later clip there whose words name it is told it is that same one.
 * `ACTED_PROP_LOOK=off`: nothing is read or said, as before. */
export const propLookOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_PROP_LOOK);
/** the things a hand holds, carries or sets down (a place's fixtures are never one: a bed, a door, a desk) */
// (never a word that is as often something else: "can", "key", "file", "glass", "camera" — "the camera pushes in")
const PROPS = ["cup", "mug", "bottle", "flask", "thermos", "phone", "pen", "pencil", "clipboard", "chart", "folder", "notebook", "book", "tray", "flashlight", "torch", "lantern", "candle", "keys", "bag", "backpack", "umbrella", "tablet", "radio", "walkie-talkie", "map", "letter", "envelope", "photo", "photograph", "box", "lighter", "newspaper", "syringe", "stethoscope", "badge", "lanyard"];
const PROP_RE = new RegExp(`(?<![\\p{L}])(?:a|an|the|his|her|their|its|my|your|our|this|that)\\s+(?:[\\p{L}'’-]+\\s+){0,2}(${PROPS.join("|")})(?:s|es)?(?![\\p{L}])`, "giu");
/** THE THINGS IN HAND these words name, in order, each once ("Jamal sets his cup down firmly" → ["cup"]). */
export function heldProps(words: unknown): string[] {
  const out: string[] = [];
  for (const m of String(words ?? "").matchAll(PROP_RE)) { const p = m[1].toLowerCase(); if (!out.includes(p)) out.push(p); }
  return out;
}
/** What a picture is asked of the thing — one image, a few words back. */
export function propLookAsk(prop: string): string {
  const p = one(prop).toLowerCase() || "thing";
  return `In this film frame, look at the ${p}. Say ONLY how it looks, in at most 8 words: its colour, its material and its size — for example "a small brown paper coffee cup". Nothing else: no where, no who. If there is no ${p} anywhere in the picture, answer NONE.`;
}
/** The read's few words, or "" (NONE, no answer, or not a look). */
export function parsePropLook(text: unknown, prop: string): string {
  const t = String(text ?? "").split(/\r?\n/).map((l) => l.replace(/^[\s\-•*"“”'`]+|[\s"“”'`.]+$/g, "")).find(Boolean) || "";
  if (!t || /^none\b/i.test(t) || /\b(?:no|not|cannot|can't|isn't|there is no)\b/i.test(t) || t.length > 70) return "";
  const p = one(prop).toLowerCase();
  const kin = PROP_KIN.find((g) => g.includes(p)) || [p];
  return p && kin.some((w) => t.toLowerCase().includes(w)) ? t.replace(/["“”]/g, "") : "";
}
/** (what a read may call the same thing: a cup it calls a mug is still the cup) */
const PROP_KIN: ReadonlyArray<ReadonlyArray<string>> = [["cup", "mug"], ["flashlight", "torch"], ["photo", "photograph", "picture"], ["bag", "backpack"], ["phone", "smartphone"], ["flask", "thermos", "bottle"]];
/** …said to a later clip in the same place whose words name it. */
export function propNote(prop: string, look: string): string {
  const p = one(prop).toLowerCase(), l = one(look).replace(/^(?:a|an|the)\s+/i, "");
  return p && l ? `The ${p} is the same ${l} seen earlier in this place — the same colour, size and material; never a different ${p}.` : "";
}

/* ---- H · A FRIGHTENED FACE NEVER GRINS ----
 * The seventh film's shot 12 — JAMAL, "Val, that corner, tell me you heard that too, tell me I'm not losing my mind right
 * now.", feel "frightened, bracing" — was played with a wide nervous grin. Its clip WAS told "Nobody smiles at any moment."
 * (acted-staging.ts → faceNote, shortened by acted-grammar.ts → faceBeside) and "JAMAL's face is UNDERPLAYED (frightened,
 * bracing): the eyes a little wider — never a gaping mouth…" (heldClip, whose own "no grin" is left out where "nobody
 * smiles" was said). Nothing named what a line like that invites: the half-laugh of somebody scared. A spoken shot whose
 * feeling may not smile, in a horror film or on a frightened feel, is told so in one short sentence, with the delivery the
 * prompt builder never drops. `ACTED_NO_GRIN=off`: not said. */
export const noGrinOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_NO_GRIN);
export const NO_GRIN = "No smirk and no nervous laugh: the corners of the mouth stay down the whole shot, even on the last word.";
/** Is it said? Only where the shot's feeling may not smile (acted-grammar.ts → feelingOf `smile`), in a horror film or on a
 *  frightened feel, to a speaker who is a person (never a creature). */
export function noGrinFor(o: { on?: boolean; speaker?: string | null; creature?: boolean; smile?: boolean; horror?: boolean; afraid?: boolean }): string {
  return o.on !== false && one(o.speaker) && !o.creature && !o.smile && (o.horror || o.afraid) ? NO_GRIN : "";
}

/** A WORDLESS SHOT WHOSE OWN WORDS NAME A VOICED SOUND keeps its vocal (the split hears a moan or a breath as a voice).
 *  (Repair, 2026-12-02: an animal's voice — a bark, a whine, a yelp, a roar, a purr — a snore, a screech, a death rattle, a
 *  gurgle, a croak, a sniffle, a squeal were missed, and their vocal part went; "sight", "single", "pants", "pantry",
 *  "sober" and "her voice drops" — a spoken shot's own voice — were taken for one. Whole words now; "calls out" is SPEECH, below: in a spoken shot it is
 *  the line itself.) */
const VOICED_SOUND = /(?<![\p{L}])(?:scream\w*|shriek\w*|moan\w*|groan\w*|sob(?:s|bed|bing)?|cr(?:y|ies|ied|ying)|wail\w*|whimper\w*|laugh\w*|giggl\w*|chuckl\w*|hum|hums|humm\w*|sing(?:s|ing|er|ers)?|sang|sung|lullab\w*|whisper\w*|murmur\w*|mutter\w*|(?<!(?:her|his|their|its|my|your|our)\s+)voices?|breath\w*|gasp\w*|pant(?:ed|ing)|wheez\w*|hiss\w*|growl\w*|snarl\w*|howl\w*|chant\w*|shout\w*|yell\w*|sigh(?:s|ed|ing)?|cough\w*|retch\w*|choke\w*|choking|whistl\w*|bark\w*|whin(?:e|es|ed|ing)|whinn\w*|yelp\w*|roar\w*|snor\w*|screech\w*|rattl\w*|gurgl\w*|croak\w*|sniff\w*|squeal\w*|squeak\w*|purr\w*|meow\w*|mew(?:s|ed|ing)?|chirp\w*|neigh(?:s|ed|ing)?|bleat\w*|hoot\w*|cackl\w*|snickers?|snickered|snickering)(?![\p{L}])/iu;
/** …and the words that name SPEECH heard: in a shot NOBODY speaks in they are somebody heard and not seen — "her name is
 *  called", "says Jamal's name", "Her name echoes", "A child counts", "speaks, too low"; in a spoken shot they are its own
 *  line ("she says") and never a reason to keep a stray voice. Never one said NOT to be ("Nobody says a word", "Neither of
 *  them speaks", "She doesn't call out"): that is the shot nobody speaks in, exactly. */
const SPEECH_SOUND = /(?<![\p{L}])(?:call(?:s|ed|ing)?|says?|said|speak(?:s|ing)?|spoke|spoken|echo(?:es|ed|ing)?|counts?|counting|counted|name|names|voices?)(?![\p{L}])/giu;
const SAID_NOT = /(?:(?<![\p{L}])(?:no|not|nobody|no one|none|neither|never|without|nothing)|n['’]t)(?:\s+[\p{L}'’-]+){0,3}\s*$/iu;
function namesSpeech(s: string): boolean {
  for (const m of s.matchAll(SPEECH_SOUND)) if (!SAID_NOT.test(s.slice(Math.max(0, (m.index ?? 0) - 48), m.index))) return true;
  return false;
}
export function namesVoicedSound(words: unknown, o: { wordless?: boolean } = {}): boolean {
  const s = String(words ?? "");
  return VOICED_SOUND.test(s) || (!!o.wordless && namesSpeech(s));
}
/** A SHOT WHOSE OWN WORDS NAME A SOUND THAT IS NOT A VOICE — a knock, a bang, a slam, a creak, footsteps, a ring (repair,
 *  2026-12-02: "Did you hear that?" and three knocks after it — the take was ended on loudness at the first quiet, before
 *  the knocks the shot was written for). Its tail is then cut only on heard words (strayTailCut → `sound`). Read loosely: a
 *  word taken for a sound that is not one ("dark rings under her eyes") only leaves the tail as the old trim finds it. */
const NON_VOICE_SOUND = /(?<![\p{L}])(?:knock\w*|bang\w*|slam\w*|thud\w*|thump\w*|crash\w*|creak\w*|clatter\w*|clang\w*|clank\w*|clunk\w*|rattl\w*|rings?|ringing|rang|buzz\w*|beep\w*|scrap(?:e|es|ed|ing)|scratch\w*|footsteps?|steps|click\w*|snap(?:s|ped|ping)?|tap(?:s|ped|ping)?|drip\w*|shatter\w*|smash\w*|crack(?:s|ed|ing|le|les|led|ling)?|boom\w*|rumbl\w*|alarm\w*|siren\w*|chime\w*|bells?|tick\w*|noise\w*|sounds?|sting|thunder\w*|gunshots?|shots? rings?|blast\w*|pound\w*|hammer\w*)(?![\p{L}])/iu;
export function namesSound(words: unknown): boolean {
  return NON_VOICE_SOUND.test(String(words ?? ""));
}
