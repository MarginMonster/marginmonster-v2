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
import { HEAD_CROP, identityDiffs, parseIdentityRead, type IdentityRead } from "./acted-grammar.ts";
import { SEATED_NOTE, STANDS_NOTE, clipEvent, stagedTwoShot } from "./acted-staging.ts";
// (round 15 · S5 — the hold's faces drawn again end on the house line about light: ACTED_HOLD_HANDON, at the end of this file)
import { NOTHING_GLOWS } from "./acted-staging.ts";

const one = (s: unknown): string => (typeof s === "string" ? s : "").replace(/\s+/g, " ").trim();
const isOff = (v: string | undefined): boolean => (v || "").trim().toLowerCase() === "off";
/** THE SWITCHES — each new behaviour can be turned off on its own, and with it off the film is made exactly as before. */
export const placeCarryOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_PLACE_CARRY);
export const headFitOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_HEAD_FIT);
export const factsFirstOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_FACTS_FIRST);
/** ROUND 9 — THE CAST'S OWN FACES IN EVERY PLACE'S PICTURE (section M, at the end of this file). `ACTED_ANCHOR_FACES=off`:
 *  every place's picture asked, referenced, tried and kept exactly as before. */
export const anchorFacesOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_ANCHOR_FACES);
/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.2. The owner: "we plan to have millions of films made with all realms of generations and
 *   requests". Every first picture of a place was drawn from the WAIST UP and redrawn until the heads were big — the two nurses
 *   standing at a station. A fight, a dance, a chase, a run, a climb or a jump is a WHOLE BODY moving: a place whose moment is
 *   one is drawn as it was before the anchor (anchorMoving; film-dialogue.server.ts → anchorOn). "Runs a hand through her hair"
 *   is nobody running.) */
// (…the review of §4.2: "jumpy" is a feeling, and "MEI jumps as the door slams" a startle — neither is a whole body moving; a
//  horror place told one lost its head-size anchor and its faces came out small)
const ANCHOR_MOVING = /\b(?:fight(?:s|ing)?|fought|brawl\w*|punch(?:es|ed|ing)?|wrestl\w*|danc(?:e|es|ed|ing)|chas(?:e|es|ed|ing)|run(?!-)|runs|running|ran|sprint\w*|climb\w*|jump(?:s|ed|ing)?\b(?!\s+(?:at|as|when|back)\b)|leap(?:s|t|ed|ing)?)\b/i;
const HAND_RUN = /\b(?:run|runs|running|ran)\s+(?:a|his|her|their|one|both)\s+(?:hands?|fingers?|thumbs?|eyes?)\b/gi;
export const anchorMoving = (words: unknown): boolean => ANCHOR_MOVING.test(one(words).replace(HAND_RUN, " "));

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
export function identityShort(name: string, held: IdentityRead | null | undefined, /** THE STORY'S OWN WORDS RESTYLE THIS ONE'S HAIR (round 6, fix 4 — acted-grammar.ts → storyRestyles of heldOwnWords): nothing is said of how it is worn, loose or tied. Unset: as before. */ restyled?: boolean): string {
  const n = one(name);
  if (!n || !held) return "";
  const parts: string[] = [];
  const len = held.length === "long" ? "long" : held.length === "short" ? "short" : "";
  const colour = held.colour === "dark" ? "dark" : held.colour === "light" ? "light" : held.colour === "grey" ? "grey" : "";
  const hair = [len, colour, "hair"].filter(Boolean).join(" ");
  if (restyled) { if (len || colour) parts.push(hair); }
  else if (held.worn === "loose" && held.length !== "short") parts.push(`${hair} worn LOOSE and down, never tied back`);
  else if (held.worn === "tied") parts.push(`${hair} tied back`);
  else if (len || colour) parts.push(hair);
  const beard = held.beard === "full" ? (held.moustache && held.moustache !== "none" ? "a full beard and moustache" : "a full beard") : held.beard === "stubble" ? "stubble" : "";
  const facial = beard || (held.moustache === "full" || held.moustache === "stubble" ? "a moustache" : "");
  if (facial) parts.push(`${facial}, never shaved`);
  if (held.glasses === "yes") parts.push("glasses on");
  return parts.length ? `${n}: ${parts.join("; ")}.` : "";
}
/** …of the two of a place, as one line ("" when nothing is known of either). */
export function factsShort(people: ReadonlyArray<{ name: string; held: IdentityRead | null | undefined; /** (round 6, fix 4: identityShort's `restyled`) */ restyled?: boolean }>): string {
  const said = people.map((p) => identityShort(p.name, p.held, p.restyled)).filter(Boolean);
  return said.length ? `AS IN THEIR PHOTOS — ${said.join(" ")}` : "";
}
/** HOW THEY ARE HELD UP, IN SHORT (acted-staging.ts → postureNote's two notes); anything else as it is. */
export const STANDS_SHORT = "Both stand upright on their feet — nobody squats, crouches, kneels or sits on the floor.";
export const SEATED_SHORT = "Whoever is lower sits on a real seat that belongs here — nobody squats, crouches or kneels on the floor.";
/** (round 9, ACTED_ANCHOR_FACES: the words that stop squatting stay; "on their feet" — which invited the feet into the
 *  frame, the ninth film's white clogs — goes) */
export const STANDS_ANCHOR = "Both stand upright — nobody squats, crouches, kneels or sits on the floor.";
export function postureShort(note: string | null | undefined, /** ACTED_ANCHOR_FACES (round 9): STANDS_ANCHOR for STANDS_SHORT. Unset: as before. */ anchor?: boolean): string {
  const n = one(note);
  return n === STANDS_NOTE ? (anchor ? STANDS_ANCHOR : STANDS_SHORT) : n === SEATED_NOTE ? SEATED_SHORT : n;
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
export function carryPerson(o: { name: string; side?: "left" | "right" | "" | null; head: number; look?: string | null; /** ROUND 9 (ACTED_ANCHOR_FACES): the number of this one's face AT REST — `head` is then their own photo's head (the FACE), this the EXPRESSION only. Unset: as before. */ calm?: number; /** ROUND 9 (ACTED_ANCHOR_FACES) with NO calm head (it did not come): `head` is their own photo's head — the FACE only, the expression this moment's own, never the photo's smile; reference 1 gives the clothes and where they stand. Unset: as before. */ anchor?: boolean }): string {
  const n = one(o.name) || "this person";
  const look = one(o.look).replace(/["“”]/g, "'").slice(0, 200);
  if (o.calm || o.anchor) return `${n}${look ? ` (${look})` : ""} — the SAME person as the one ${sideWord(o.side)} reference image ${CARRY_FROM} (which gives ${n}'s clothes and where ${n} stands), with the FACE of reference image ${o.head}, ${n}'s own photo — face, skin tone, age and the hair as it grows there — and ${o.calm ? `the expression of reference image ${o.calm}, ${n}'s face at rest` : "this moment's own expression, never the photo's smile"}; the hair worn as in reference image ${CARRY_FROM} (loose or tied), wearing EXACTLY what ${n} wears in reference image ${CARRY_FROM} — the same garments in the same colours, nothing added, nothing swapped`;
  return `${n}${look ? ` (${look})` : ""} — the SAME person as the one ${sideWord(o.side)} reference image ${CARRY_FROM}, with the face of reference image ${o.head}, ${n}'s own photo: the same face, the same hair worn the same way (its colour, length, and loose or tied), skin tone, apparent age and build, wearing EXACTLY what ${n} wears in reference image ${CARRY_FROM} — the same garments in the same colours, nothing added, nothing swapped`;
}
/** What reference 1 is (and is not), and who is who — said where a staged picture says its room and its faces. */
export function carryNotes(o: { nameA: string; nameB: string; setting: string; /** ROUND 9 (ACTED_ANCHOR_FACES): the references are [the earlier place, A at rest, B at rest, A's photo, B's photo] — reference 1 gives the clothes and who stands where, never a face. Unset: as before. */ anchor?: boolean; /** …with NO calm heads (they did not come): [the earlier place, A's photo, B's photo] — anchorRefs(false) */ noCalm?: boolean }): { roomNote: string; faceNote: string } {
  const a = one(o.nameA) || "the first person", b = one(o.nameB) || "the second person";
  const setting = one(o.setting).slice(0, 140) || "this place";
  if (o.anchor) {
    const r = anchorRefs(!o.noCalm);
    return {
      roomNote: ` Reference image ${CARRY_FROM} is a frame from EARLIER in this same film, in ANOTHER place: it gives what these two WEAR and who stands where, and nothing else — never their faces. Copy NOTHING else of it — not its room, walls, furniture, counter, desk, screens, lights or windows, not their poses and not its framing: the place here is ${setting}, drawn as that place.`,
      faceNote: ` WHO IS WHO: reference image ${r.faceA} is ${a}'s own photo and ONLY ${a}'s; reference image ${r.faceB} is ${b}'s own photo and ONLY ${b}'s — the photos give the FACES (face, skin tone, age, the hair as it grows), never the clothes${r.calmA ? `. Reference images ${r.calmA} and ${r.calmB} are ${a}'s and ${b}'s faces at rest — the EXPRESSION only.` : " and never the photo's smile."} Where a face in reference image ${CARRY_FROM} differs from the photo, the PHOTO is right. Never one's look given to the other.`,
    };
  }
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
export function carryLead(o: { nameA: string; nameB: string; sideA?: "left" | "right" | "" | null; sideB?: "left" | "right" | "" | null; setting: string; /** ROUND 9 (ACTED_ANCHOR_FACES): reference 1 gives the clothes and who stands where; the FACES are the photos (4, 5). Unset: as before. */ anchor?: boolean; /** …with NO calm heads: the photos are 2 and 3, the expression the moment's own — anchorRefs(false) */ noCalm?: boolean }): string {
  const a = one(o.nameA) || "the first person", b = one(o.nameB) || "the second person";
  const at = (n: string, s: string | null | undefined): string => (s === "left" || s === "right" ? `${n} (on the ${s.toUpperCase()} there)` : n);
  const setting = one(o.setting).slice(0, 140) || "another place";
  if (o.anchor) {
    const r = anchorRefs(!o.noCalm);
    return `THE SAME TWO PEOPLE, NOW IN ANOTHER PLACE: reference image ${CARRY_FROM} is an earlier frame of this film with ${at(a, o.sideA)} and ${at(b, o.sideB)} in it — it gives their CLOTHES and who stands where. Their FACES are their own photos: ${a} is the person in reference image ${r.faceA} and ${b} the person in reference image ${r.faceB}. Copy each one's FACE exactly as the photo shows it — face shape, jaw, eyes, brows, nose, mouth, skin tone and age — and their hair as it grows there (its texture, volume and length, the beard's own length and shape), worn exactly as in reference image ${CARRY_FROM} (loose stays loose and down, tied stays tied); ${r.calmA ? `references ${r.calmA} and ${r.calmB} are their faces at rest — the EXPRESSION only` : "each with this moment's own expression, never the photo's smile"}. The same clothes in the same colours as reference image ${CARRY_FROM} — now in ${setting}. Only the place, how they stand and the camera change; nobody else's face, hair or age.`;
  }
  return `THE SAME TWO PEOPLE, NOW IN ANOTHER PLACE: reference image ${CARRY_FROM} is an earlier frame of this film with ${at(a, o.sideA)} and ${at(b, o.sideB)} in it. Draw exactly those two people again — the same faces, skin tone and age, the same hair worn exactly as it is in reference image ${CARRY_FROM} (loose stays loose and down, tied stays tied), the same clothes in the same colours — now in ${setting}. Only the place, how they stand and the camera change; nobody else's face, hair or age.`;
}
/** THE WHOLE ASK of a later place's picture — carryLead, then acted-staging.ts → stagedTwoShot (its staging, moment, mood
 *  and look as any place's) — references: 1 the first place's picture, 2 and 3 the two heads, 4 the film's thing when it
 *  is in view (`thingNote`, bound to reference 4). "" when there is no staging (the place is drawn as before).
 *  ROUND 9 (`anchor` — ACTED_ANCHOR_FACES): references 1 the earlier place (the clothes, who stands where), 2 and 3 the two
 *  CALM heads (the expression), 4 and 5 their own photos' heads (the FACES), 6 the thing — and the waist-up frame said
 *  right after the lead (ANCHOR_FRAME), the staging's own framing from the waist up too (acted-staging.ts → WAIST_UP).
 *  `noCalm` (the calm heads did not come — calmFaceFor fell back to the photo's head): references 1 the earlier place, 2 and
 *  3 their own photos' heads (the FACES, never the photo's smile), 4 the thing — anchorRefs(false). */
export function carryTwoPicture(o: { staging: unknown; setting: string; nameA: string; nameB: string; sideA?: "left" | "right" | "" | null; sideB?: "left" | "right" | "" | null; lookA?: string | null; lookB?: string | null; act?: string; mood?: string; look?: string; comp: string; ownWorld?: boolean; /** (the overfit audit's review, 2026-12-06 — §4.5; the owner: "millions of films … all realms") a Fantasy or Sci-Fi place whose words name a glow: never "nothing glows" — stagedTwoShot `glow` */ glow?: boolean; thingNote?: string; anchor?: boolean; noCalm?: boolean }): string {
  const bare = !!o.anchor && !!o.noCalm;
  const notes = carryNotes({ nameA: o.nameA, nameB: o.nameB, setting: o.setting, ...(o.anchor ? { anchor: true } : {}), ...(bare ? { noCalm: true } : {}) });
  const staged = stagedTwoShot({
    staging: o.staging, setting: one(o.setting).slice(0, 140) || "a cinematic interior",
    personA: carryPerson(bare ? { name: o.nameA, side: o.sideA, head: CARRY_HEAD_A, anchor: true, look: o.lookA } : o.anchor ? { name: o.nameA, side: o.sideA, head: ANCHOR_FACE_A, calm: ANCHOR_CALM_A, look: o.lookA } : { name: o.nameA, side: o.sideA, head: CARRY_HEAD_A, look: o.lookA }),
    personB: carryPerson(bare ? { name: o.nameB, side: o.sideB, head: CARRY_HEAD_B, anchor: true, look: o.lookB } : o.anchor ? { name: o.nameB, side: o.sideB, head: ANCHOR_FACE_B, calm: ANCHOR_CALM_B, look: o.lookB } : { name: o.nameB, side: o.sideB, head: CARRY_HEAD_B, look: o.lookB }),
    act: o.act, mood: o.mood, consistency: TWO_DISTINCT, roomNote: notes.roomNote, faceNote: notes.faceNote, thingNote: o.thingNote || "", comp: o.comp, ownWorld: o.ownWorld, look: o.look,
    ...(o.glow ? { glow: true } : {}),
    ...(o.anchor ? { waistUp: true } : {}),
  });
  const lead = carryLead({ nameA: o.nameA, nameB: o.nameB, sideA: o.sideA, sideB: o.sideB, setting: o.setting, ...(o.anchor ? { anchor: true } : {}), ...(bare ? { noCalm: true } : {}) });
  return staged ? (o.anchor ? `${lead} ${ANCHOR_FRAME} ${staged}` : `${lead} ${staged}`) : "";
}
/** THE LAST RESORT (every try of a later place failed the look against the photos for somebody): the SAME two, copied
 *  from the first place's picture — faces, hair, clothes — put into the new place, which is all that is drawn anew; they
 *  stand as its moment has them. References: 1 the first place's picture, 2 and 3 the two heads.
 *  ROUND 9 (`anchor`): the references of carryTwoPicture's anchor — the clothes copied from 1, the FACES from the photos (4, 5),
 *  the expression from the calm heads (2, 3) — and the waist-up frame. `noCalm`: the FACES from the photos (2, 3), the
 *  expression the moment's own — anchorRefs(false). */
export function keepTwoPicture(o: { nameA: string; nameB: string; sideA?: "left" | "right" | "" | null; setting: string; moment?: string | null; posture?: string | null; notes?: string | null; comp: string; anchor?: boolean; noCalm?: boolean }): string {
  const a = one(o.nameA) || "the first person", b = one(o.nameB) || "the second person";
  const sideA = o.sideA === "right" ? "right" : "left", sideB = sideA === "left" ? "right" : "left";
  const moment = clipEvent(o.moment, 200).replace(/[\s.]+$/, "");
  const setting = one(o.setting).slice(0, 140) || "another place";
  const r = anchorRefs(!o.noCalm);
  return [
    `Reference image ${CARRY_FROM} is a frame of a film with two people in it: ${a} on the ${sideA} and ${b} on the ${sideB}.`,
    o.anchor
      ? `Make the NEXT place of the same film: these SAME two people — the very same clothes in the same colours and the hair worn the same way as in reference image ${CARRY_FROM}, and each one's FACE, skin tone, age and hair as it grows from their own photo (${a}: reference image ${r.faceA}; ${b}: reference image ${r.faceB}) — now in ${setting}.`
      : `Make the NEXT place of the same film: these SAME two people, copied from reference image ${CARRY_FROM} — the very same faces, skin tone, hair (its colour and length, worn the same way), age and build, and the very same clothes in the same colours — now in ${setting}.`,
    o.anchor ? ANCHOR_FRAME : "",
    `EVERYTHING around them is that place, drawn as that place with its own walls, floor, furniture and light; NOTHING of reference image ${CARRY_FROM}'s room is left in it — none of its counters, desks, screens, windows or walls.`,
    moment ? `The moment: ${moment}.` : "",
    one(o.posture),
    `${a} stays on the ${sideA} and ${b} on the ${sideB}, both faces toward the camera, turned three-quarters, sharp and well lit, a natural distance apart in a medium shot, ${one(o.comp) || "the frame's own composition"}.`,
    o.anchor
      ? `Reference images ${r.faceA} and ${r.faceB} are ${a}'s and ${b}'s own photos — their FACES, never their clothes${r.calmA ? "" : " and never the photo's smile"}; where a face in reference image ${CARRY_FROM} differs from the photo, the photo is right.${r.calmA ? ` Reference images ${r.calmA} and ${r.calmB} are their faces at rest — the EXPRESSION only.` : ""}`
      : `Reference images ${CARRY_HEAD_A} and ${CARRY_HEAD_B} are ${a}'s and ${b}'s own photos — their FACES only, never their clothes.`,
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
export type PlaceTry = { n: number; url: string; seen: number; misses?: number | null; /** SENT BACK by a look the scoring below cannot see — a face turned away from the camera, somebody on the floor, hair not as the film's first place has it (repair, 2026-12-02: such a try ranked first and was logged "both found as their photos" — the "Dryer Number Seven" failure the faces look exists to stop) */ rejected?: boolean; /** ROUND 15 (ACTED_PLACE_SMILE): read SMILING by the place's smile look — never a rejection: it breaks only a full tie (the twelfth film, "The Pillow's Secret", 2026-12-05) */ grin?: boolean };
/** THE TRY TO KEEP when no try passed every look: a try no look sent back before any that one did; then the most people
 *  found as their photos; then the fewest differences in the reads (an unread try after every read one); then the later
 *  try (it was told more). null: no try. */
export function bestPlaceTry<T extends PlaceTry>(tries: ReadonlyArray<T>): T | null {
  let best: T | null = null;
  const miss = (t: T): number => (typeof t.misses === "number" ? t.misses : 99);
  for (const t of tries) {
    if (!t || !t.url) continue;
    if (best && !!t.rejected !== !!best.rejected) { if (!t.rejected) best = t; continue; }
    // (ROUND 15 — ACTED_PLACE_SMILE: as many found and as few differences — the one NOT smiling; likeness always first. The twelfth
    //  film's corridor was drawn grinning. No try carries `grin` with the switch off: ranked exactly as before.)
    if (best && t.seen === best.seen && miss(t) === miss(best) && !!t.grin !== !!best.grin) { if (!t.grin) best = t; continue; }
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
/** WAS THE LINE'S ENDING HEARD — its last written word matched among the heard ones, the words this line as written (lineEdges
 *  `tail`: the test talkedOn and voiceAfterLineRun stand on)? ROUND 14 · S4 — the review of S3 (ACTED_BREATH; the eleventh film,
 *  "The Woman Who Wouldn't Blink", 2026-12-05): talksOn answers false BOTH for a take that did not talk on and for one whose
 *  line's ending was never heard as written — a name the timer spelled its own way, another speaker's words — and "did not talk
 *  on" was taken from it: such a take was held a second past a last word nobody timed. Only a take whose ending WAS heard is
 *  held (film-dialogue.server.ts → trimClip). */
export function lineEndHeard(words: ReadonlyArray<HeardWord> | null | undefined, line: string): boolean {
  return lineEdges(lineSpanFromWords(words, line))?.tail === true;
}
/* ---- ROUND 13 · A VOICE AFTER THE LINE, IN THE SPEAKER'S OWN PITCH (ACTED_STRAY_VOICE) ----
 * The tenth film's shot 8: "What?" — her own take's reaction to the pillow rising by itself, 1.1 s after "…haven't even moved.", as
 * loud as her line (−10 dB peak) and in her pitch (205–235 Hz; the line's median 203). The word timer wrote no word for the 0.25 s
 * syllable, so talksOn said no, the gate never ran, and the cast-voice step turned the stray into her cast voice. Asked of the take's
 * own sound, with no word at all: once the line can end (its last written word heard — lineEdges — and STRAY_VOICE.after past it,
 * beyond what the gate keeps), are STRAY_VOICE.frames or more 20 ms frames in a row VOICED in the line's own pitch — normalized
 * autocorrelation r ≥ 0.8 over 40 ms, F0 within 0.7–1.45× the line's median, each step within 8% (a held pitch, never a drone's
 * octave jumps), within 12 dB of the line's level? Then the take is gated as one that talked on (film-dialogue.server.ts →
 * trimClip, gateAt) — never ended early (the pillow and the note ARE the shot). Measured on the tenth film (stray/voice-after.mjs):
 * once in nine spoken shots — shot 8 — and never on shot 9's 100 Hz drone, a click, or shot 4's tail as he leaves. */
export const strayVoiceOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_STRAY_VOICE);
/* (THE REPAIR — both reviews of round 13: a steady tone in the speaker's band passed for a voice — a drone at 100 Hz after a man's
 *  line, a monitor's 500 Hz beep read at 250 Hz, a held note: each would buy a split and a gate. A voice MOVES: the tenth film's
 *  "What?" ran 205–235 Hz (×1.15); a drone, a beep or a held note stays within the pitch read's own step (one lag, ≤ 1.5 %). A run
 *  whose highest pitch is under `move` × its lowest is no voice.) */
export const STRAY_VOICE = { win: 0.04, hop: 0.02, r: 0.8, lo: 0.7, hi: 1.45, step: 0.08, db: 12, frames: 4, after: 0.35, minHz: 50, maxHz: 400, floor: 0.12, move: 1.03 } as const;
type PitchFrame = { t: number; db: number; f0: number; r: number };
/** (40 ms windows every 20 ms: the level, and the pitch by normalized autocorrelation — the period, never a multiple of it: the
 *  shortest lag within 5% of the best that is a peak. A window under `floorDb` is not looked at for a pitch.) */
function pitchFrames(x: Float32Array, rate: number, from: number, to: number, floorDb = -Infinity): PitchFrame[] {
  const W = Math.round(rate * STRAY_VOICE.win), H = Math.round(rate * STRAY_VOICE.hop);
  const minLag = Math.max(2, Math.floor(rate / STRAY_VOICE.maxHz)), maxLag = Math.ceil(rate / STRAY_VOICE.minHz);
  const end = Math.min(x.length, Math.round(to * rate));
  const rs = new Float64Array(maxLag + 2);
  const out: PitchFrame[] = [];
  for (let s = Math.max(0, Math.round(from * rate)); s + W + maxLag <= end; s += H) {
    let e = 0;
    for (let i = 0; i < W; i++) e += x[s + i] * x[s + i];
    const db = 10 * Math.log10(e / W + 1e-12);
    if (!(db > floorDb)) { out.push({ t: s / rate, db, f0: 0, r: 0 }); continue; }
    let best = 0, bestLag = 0;
    rs.fill(0);
    for (let lag = minLag; lag <= maxLag; lag++) {
      let c = 0, e2 = 0;
      for (let i = 0; i < W; i++) { const b = x[s + i + lag]; c += x[s + i] * b; e2 += b * b; }
      const r = c / Math.sqrt(e * e2 + 1e-12);
      rs[lag] = r;
      if (r > best) { best = r; bestLag = lag; }
    }
    let lag = bestLag;
    for (let k = minLag; k < bestLag; k++) if (rs[k] >= 0.95 * best && rs[k] >= rs[k - 1] && rs[k] >= rs[k + 1]) { lag = k; break; }
    out.push({ t: s / rate, db, f0: lag ? rate / lag : 0, r: lag ? rs[lag] : 0 });
  }
  return out;
}
const medianOf = (a: number[]): number => { const s = [...a].sort((p, q) => p - q); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
/** …where it is: the run's start and end (s, in the take), its lowest and highest pitch, and the line's own pitch; null — none, or
 *  the line's last written word was not heard (no span to look after), or the line itself has no voiced frames. `pcm`: the take's
 *  sound as 16-bit little-endian mono samples at `rate`. */
export function voiceAfterLineRun(o: { words: ReadonlyArray<HeardWord> | null | undefined; line: string; pcm: Uint8Array | null | undefined; rate?: number }): { start: number; end: number; lo: number; hi: number; lineHz: number } | null {
  const rate = o.rate || 16000;
  const span = lineSpanFromWords(o.words, o.line);
  const edge = lineEdges(span);
  if (!span || !edge || !edge.tail || !o.pcm || o.pcm.byteLength < 4) return null;
  const view = new DataView(o.pcm.buffer, o.pcm.byteOffset, o.pcm.byteLength);
  const n = o.pcm.byteLength >> 1;
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = view.getInt16(i * 2, true) / 32768;
  const inLine = pitchFrames(x, rate, span.start, span.end).filter((f) => f.r >= STRAY_VOICE.r);
  if (inLine.length < STRAY_VOICE.frames) return null;
  const lineHz = medianOf(inLine.map((f) => f.f0)), level = medianOf(inLine.map((f) => f.db));
  const after = pitchFrames(x, rate, span.end + STRAY_VOICE.after, n / rate, level - STRAY_VOICE.db);
  const ok = after.map((f) => f.r >= STRAY_VOICE.r && f.f0 >= STRAY_VOICE.lo * lineHz && f.f0 <= STRAY_VOICE.hi * lineHz && f.db > level - STRAY_VOICE.db);
  for (let k = 0; k < after.length;) {
    if (!ok[k]) { k++; continue; }
    let j = k;
    while (j + 1 < after.length && ok[j + 1] && Math.abs(after[j + 1].f0 / after[j].f0 - 1) <= STRAY_VOICE.step) j++;
    if (j - k + 1 >= STRAY_VOICE.frames) {
      const run = after.slice(k, j + 1).map((f) => f.f0);
      const lo = Math.min(...run), hi = Math.max(...run);
      if (hi >= STRAY_VOICE.move * lo) return { start: Math.round(after[k].t * 1000) / 1000, end: Math.round((after[j].t + STRAY_VOICE.win) * 1000) / 1000, lo, hi, lineHz };
    }
    k = j + 1;
  }
  return null;
}
/** …as a yes or no (film-dialogue.server.ts → trimClip: such a take's vocal is gated, at STRAY_VOICE.floor). */
export function voiceAfterLine(o: { words: ReadonlyArray<HeardWord> | null | undefined; line: string; pcm: Uint8Array | null | undefined; rate?: number }): boolean {
  return !!voiceAfterLineRun(o);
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
/** …and which way it faces, when the words say: "facing the wall" → its back half to us. (Round 6, fix 8 — the eighth
 *  film's last shot, "stands pressed flat to the wall, facing it", gave "" and the patient peeked out at the two, lit:
 *  "pressed (flat) to / against the wall or the corner" and "…wall, facing it" now say the same — never "her back pressed
 *  against the wall", which faces the room. `ACTED_REVEAL_FACING=off`: the round-2 words only.) */
export const revealFacingOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_REVEAL_FACING);
const TURNED_AWAY = "turned AWAY from the camera, its face to the wall: only the back of its head and its hair show, never its face";
const PRESSED_TO_WALL = /\bpressed\s+(?:(?:flat|close|hard|tight)\s+)?(?:to|against|into)\s+(?:the|a|its|her|his)\s+(?:wall|corner)\b/i;
const BACK_TO_WALL = /\b(?:back|backs|spine|shoulders?)\s+(?:(?:pressed|flat)\s+)?(?:to|against)\b|\b(?:back|backs|spine|shoulders?)\s+pressed\b/i;
const WALL_FACING_IT = /\b(?:wall|corner)\s*,\s*facing\s+it\b/i;
export function revealFacing(moment: unknown, env: Record<string, string | undefined> = process.env): string {
  const m = one(moment);
  if (/\bfacing\s+(?:the|a|its)\s+(?:wall|corner)\b|\b(?:its|her|his)\s+back\s+(?:turned|to)\b|\bback\s+to\s+(?:us|the room|them)\b/i.test(m)) return TURNED_AWAY;
  if (revealFacingOn(env) && (WALL_FACING_IT.test(m) || (PRESSED_TO_WALL.test(m) && !BACK_TO_WALL.test(m)))) return TURNED_AWAY;
  return "";
}
/** A FAR, UNLIT FIGURE'S WORDS, without the clause that lights it ("…, her thin white hair catching the lamp's weak light"
 *  — said beside "unlit, away from every lamp", the editor lit her by the lamp). Every other word as written. */
const LIT_CLAUSE = /\b(?:catch(?:es|ing)?|lit\s+by|bathed\s+in|in\s+the\s+glow\s+of|glow(?:s|ing)?\s+in|gleam(?:s|ing)?\s+in|shin(?:es|ing)\s+in)\b[^,.;!?]*\b(?:light|lamp|lamplight|glow|moonlight|torchlight)\b/i;
export function unlitMoment(moment: unknown): string {
  const m = one(moment);
  if (!LIT_CLAUSE.test(m)) return m;
  return m.split(/(?<=[.!?])\s+/).map((s) => {
    const stop = /[.!?]$/.test(s) ? s.slice(-1) : "";
    const parts = s.replace(/[.!?]$/, "").split(/\s*,\s*/);
    if (parts.length < 2) return s;
    // (a lit clause goes from its start to the end of its light; what follows it — "as Valentina and Jamal freeze…" — stays)
    const kept = [parts[0], ...parts.slice(1).map((p) => {
      const hit = LIT_CLAUSE.exec(p);
      if (!hit) return p;
      const tail = p.slice((hit.index ?? 0) + hit[0].length).replace(/^\s+/, "");
      return /^(?:as|while|when|until|and)\s/i.test(tail) ? tail : "";
    }).filter(Boolean)];
    return `${kept.join(", ").replace(/[\s,]+$/, "")}${stop}`;
  }).join(" ");
}
/** The references of a reveal seen from behind the two, in this order (an absent one is not counted). */
export function revealTowardRefs(o: { thing?: string | null; two?: string | null }): { thing: number; two: number } {
  const thing = o.thing ? 2 : 0;
  return { thing, two: o.two ? (thing ? 3 : 2) : 0 };
}
/* (ROUND 14 — THE REVEAL FROM BEHIND SHOWS THEM BOTH, AND IS LOOKED AT: ACTED_REVEAL_BACKS. The eleventh film, "The Woman Who
 *  Wouldn't Blink", 2026-12-05: its last picture — the two from behind, the patient far off — came back as TWO short-haired MEN;
 *  VALENTINA was gone. Image 1 was the last frame of shot 10's take, handed on unread: JAMAL's back filling it, her face hidden
 *  behind him. And nothing looked at who was in the result — its one look is for an unclothed figure. Test draws afterwards, the
 *  same words from a picture that shows them both, came back right: so the words stay (revealTowardPicture, below, byte for
 *  byte) and two things are added. The picture it is drawn FROM is one that shows both of the two (the engine: each candidate
 *  through whoSeen, else the place's own picture). And the picture that comes back is READ once, coarsely — one image, one word:
 *  a clear NO → drawn ONCE more through the same editors and looks, the second kept only when it reads YES, else the FIRST. The
 *  picture is never dropped for this read: without it the last shot is seeded from the very frame that lost her. A read that
 *  does not come, or an unclear answer: kept. `ACTED_REVEAL_BACKS=off`: the base, the draw and the picture as before, no read.) */
export const revealBacksOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_REVEAL_BACKS);
/** (a cast member's sex as the film knows it — the page's own word for them, else read off their look; null: not known) */
export type CastSex = "f" | "m" | null | undefined;
/** A WOMAN-AND-MAN CAST — one of each, both known. Any other (two women, two men, a sex the film does not know) is asked the
 *  COUNT only: from behind, a coarse read cannot tell two of a kind apart, and a guess would buy a redraw. */
export const womanAndMan = (a: CastSex, b: CastSex): boolean => (a === "f" && b === "m") || (a === "m" && b === "f");
export const REVEAL_BACKS_PAIR_ASK = "Look at this film frame. The people NEAREST the camera are seen from behind: look only at them, never at anyone small and far off beyond them. Are the two people nearest the camera ONE WOMAN and ONE MAN? Judge by hair, build and clothes. Answer NO only when it is plain — both are men, both are women, or only one person is nearest the camera. Answer with ONE word: YES or NO.";
export const REVEAL_BACKS_COUNT_ASK = "Look at this film frame. The people NEAREST the camera are seen from behind: look only at them, never at anyone small and far off beyond them. Are there TWO people nearest the camera? Answer NO only when it is plain — only one person is nearest the camera, or more than two are. Answer with ONE word: YES or NO.";
/** The one question asked of the reveal's still, for this cast. */
export function revealBacksAsk(a: CastSex, b: CastSex): string {
  return womanAndMan(a, b) ? REVEAL_BACKS_PAIR_ASK : REVEAL_BACKS_COUNT_ASK;
}
/** Its answer: true YES, false a clear NO, null no read — nothing came, or an unclear answer (kept, never drawn again). */
export function parseRevealBacks(text: unknown): boolean | null {
  const t = String(text ?? "").trim().toUpperCase();
  return /^\W*YES\b/.test(t) ? true : /^\W*NO\b/.test(t) ? false : null;
}
/** IS IT DRAWN ONCE MORE? Only on a clear NO. */
export const revealBacksAgain = (first: boolean | null | undefined): boolean => first === false;
/** WHICH PICTURE IS KEPT: the second only when the first read a clear NO and the second reads YES; in every other case — the
 *  second did not come (`undefined`), was not read (null) or read NO too — the FIRST. Never neither. */
export function revealBacksKeep(first: boolean | null | undefined, second: boolean | null | undefined): "first" | "second" {
  return first === false && second === true ? "second" : "first";
}
/** …and what the shot's record says of it (film-dialogue.server.ts → lookNote, `backs`), in a few words. */
export function revealBacksSaid(first: boolean | null | undefined, second?: boolean | null): string {
  if (first !== false) return first === true ? "YES" : "no read - kept";
  return second === undefined ? "NO - the second picture did not come: the first is kept" : `NO - drawn once more: ${second === true ? "YES" : `${second === false ? "NO" : "no read"} - the first is kept`}`;
}
/** WHAT THE REVEAL IS ASKED, SEEN FROM BEHIND THE TWO. `thingRef` / `twoRef`: the number of the thing's picture and of the
 *  two's first picture among the references (0: not handed over — the editor that takes one picture). `thingKind` as
 *  acted-staging.ts → ThingRef. Never longer than `max`. */
export function revealTowardPicture(o: { nameA: string; nameB: string; lookA?: string | null; lookB?: string | null; facts?: string | null; moment: string; twoRef?: number; thingRef?: number; thingKind?: "creature" | "figure" | "scene" | null; thingName?: string | null; thingLook?: string | null; outdoors?: boolean; max?: number; /** the switches (round 6 — revealFacingOn); unset: the process's */ env?: Record<string, string | undefined> }): string {
  const a = one(o.nameA) || "the first of the two", b = one(o.nameB) || "the second of the two";
  const place = o.outdoors ? "this place" : "this room";
  const spot = revealSpot(o.moment) || (o.outdoors ? "at the darkest far edge of this place" : "in the darkest far corner of this room");
  const facing = revealFacing(o.moment, o.env);
  const look = (n: string, l: string | null | undefined): string => { const w = one(l).replace(/["“”]/g, "'").slice(0, 150); return w ? `${n} — ${w}` : n; };
  const who = o.thingRef
    ? o.thingKind === "creature" ? `the creature in reference image ${o.thingRef} — that exact creature (its look, never its pose), nothing else of that picture`
    : o.thingKind === "scene" ? `the far-off figure in reference image ${o.thingRef} — that exact figure, the same hair and clothes (its look, never its pose); never the two people in that picture, nothing else of it`
    : `the figure in reference image ${o.thingRef} — that exact figure, the same hair and clothes (its look, never its pose), nothing else of that picture`
    : one(o.thingLook) ? `${one(o.thingName) || "the figure"}: ${one(o.thingLook).replace(/["“”]/g, "'").slice(0, 160)}` : one(o.thingName) || "a figure";
  // (round 6, fix 8: the figure is unlit, far off — the clause that lights it is not said: unlitMoment)
  const moment = clipEvent(revealFacingOn(o.env) ? unlitMoment(o.moment) : o.moment, 260).replace(/["“”]/g, "'").replace(/[\s.;,]+$/, "");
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
export function towardClipNotes<T extends { look: string; lookTight: string; lookShort: string }>(notes: T, said: { stay: string; react: string; /** its picture turned it AWAY (revealFacing — the repair of round 6): its clip says so too, and it does not move */ away?: boolean }): T {
  const turned = (s: string): string => (said.away ? s.replace(REVEAL_FACE_LIT, REVEAL_TURNED_AWAY).replace(REVEAL_HEAD_TILTS, "It does not move at all.") : s);
  const fix = (s: string): string => turned(s.split(said.stay).join(TOWARD_STAY).split(said.react).join(TOWARD_REACT).replace(/\bIn the dark behind them stands\b/g, "Far beyond them, in the darkest part of the place, stands"));
  return { ...notes, look: fix(notes.look), lookTight: fix(notes.lookTight), lookShort: fix(notes.lookShort) };
}
/** (THE REVEAL TURNED AWAY, IN ITS CLIP — the repair of round 6, fix 8: the eighth film's last picture had the patient's back to us,
 *  and its clip still said "only the pale shape of its face in the light … it tilts slowly to one side" — told so, the engine
 *  may turn her round to the two) */
const REVEAL_FACE_LIT = /only the pale shape of its face in the light(?:, a little too high up)?\./g;
const REVEAL_HEAD_TILTS = /Only its HEAD moves: it tilts slowly to one side\./g;
export const REVEAL_TURNED_AWAY = "turned away from us, its face to the wall: only the back of its head and its hair show, and it never turns round.";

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
/* ---- ROUND 12 · WHERE THE DOOR IS (the ninth film's sighting — acted-staging.ts → sightEyes) ----
 * The sighting was an edit of the station as the hold left it, whose only door stood at the far LEFT edge; told the patient was
 * "through a door ALREADY in the photo" and that both heads had turned "toward it … faces in view", the editor built a NEW door
 * straight between their heads. The door's side is read ONCE off that picture (one image, one word back) and the two are told it is
 * there. A door in the middle, behind the people, or none: "" — they are told only "to ONE SIDE". ACTED_SIGHT_EYES=off: not read. */
export const DOOR_SIDE_ASK = "Look at this film frame. Is there a DOOR or a DOORWAY in it, open or shut? Answer with ONE word: LEFT if the most clearly visible one is in the left third of the picture, RIGHT if it is in the right third, MIDDLE if it is in the middle third or straight behind the people, NONE if there is no door at all.";
export function parseDoorSide(text: unknown, /** the switches (round 14 — ACTED_SIGHT_AHEAD); anything but a record of them: the process's */ env?: unknown): "left" | "right" | "middle" | "" {
  const t = String(text ?? "").trim().toUpperCase();
  // (ROUND 14 — ACTED_SIGHT_AHEAD: a reader that answers CENTER / CENTRE means the middle. It was read as no door at all, and the
  //  two were told "to ONE SIDE … never straight behind them" of a door straight behind them. Off: "" for it, as before.)
  // (S4 — the review of S2: only a PLAIN object is a record of switches — an array is an object too, and one handed over by a
  //  caller that maps a list — (text, index, list) — would have been read as the switches: the process's then)
  const centre = /^\W*CENT(?:ER|RE)\b/.test(t) && !isOff(((env && typeof env === "object" && !Array.isArray(env) ? env : process.env) as Record<string, string | undefined>).ACTED_SIGHT_AHEAD);
  // (the repair: MIDDLE is said as it is — acted-staging.ts → sightEyes "middle"; "" only for NONE or no read)
  return /^\W*LEFT\b/.test(t) ? "left" : /^\W*RIGHT\b/.test(t) ? "right" : /^\W*MIDDLE\b/.test(t) || centre ? "middle" : "";
}
/* ---- THE REPAIR OF ROUND 12 · CAN SHE BE SEEN (ACTED_SIGHT_SEEN — acted-grammar.ts → sightSeenOn) ----
 * The review of round 12 on the ninth film's base frame: a posed sighting puts her lying, small and far, through a door at the
 * frame's edge — and nothing checked that she could be seen; the clip then told Kling she was there, and told of a figure the
 * still does not show, the engine draws one (round 6's own lesson). A sighting drawn with its own pose is READ once (one image,
 * one word back); NO → drawn once more; NO again → not used: the shot is made from its place's picture, and its clip is never
 * told of the one it would have shown (withoutFigure). A read that does not come is no verdict: the picture is kept. */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "a patient back in bed is extremely specific yo": "LYING in a bed" was asked of
//  a sighting whose words had somebody lying on a floor, a sofa or the grass — and NO sent a right picture back. LYING down.)
export function sightSeenAsk(kind: "lying" | "seated"): string {
  return `Look at this film frame. Far off in it — beyond the people in front, or through a door — is there a person ${kind === "lying" ? "LYING down" : "SITTING"} that a viewer would notice at a glance (a head, a face, a body)? Answer with ONE word: YES or NO.`;
}
/** true YES, false NO, null no read */
export function parseSightSeen(text: unknown): boolean | null {
  const t = String(text ?? "").trim().toUpperCase();
  return /^\W*YES\b/.test(t) ? true : /^\W*NO\b/.test(t) ? false : null;
}
/* ---- ROUND 13 · ARE THEY LOOKING AT HER (ACTED_SIGHT_GAZE — acted-grammar.ts → sightGazeOn) ----
 * The tenth film's sighting still was read once — "can she be seen" (YES) — and kept with both heads turned onto the corridor's
 * wall. A spoken sighting through a door is now read for the eyes too (one image, one word back; parseSightSeen): NO → drawn once
 * more, and the new one kept only when its gaze reads YES and she can still be seen; else the first is kept — she is never lost
 * over the eyes, and a sighting is never drawn more than twice in all. */
export function sightGazeAsk(kind?: "lying" | "seated" | null): string {
  const who = kind === "lying" ? "A person lies in a bed seen through a door." : kind === "seated" ? "A person sits far off, seen through a door." : "Someone is seen far off, through a door.";
  // (the repair — the viewer's review: a picture with both faces turned clean away from the camera read YES; each face must still show)
  return `Look at this film frame. ${who} Are BOTH people in front looking AT that person — eyes and faces aimed into the doorway, not at a wall, the floor, each other or the camera — with each face still at least partly in view, not only the back of a head? Answer with ONE word: YES or NO.`;
}
/* ---- ROUND 14 · HAVE THEY TURNED TO THE DOOR AHEAD OF THEM (ACTED_SIGHT_AHEAD — acted-grammar.ts → sightAheadOn) ----
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — shot 3: its sighting's door was read MIDDLE, straight behind the
 * two, and its still came back with both heads twisted round to the lens. Nothing read it for the eyes: the gaze read above is made
 * only for a door on one side, and it asks for "each face still at least partly in view" — which the right picture of a door
 * straight ahead (the two TURNED to it, seen from behind and a little to the side: acted-staging.ts → sightAheadEyes) would fail.
 * So an ahead sighting has its own question, of a spoken AND a wordless one — one image, one word back, read by parseSightAhead:
 * since the calibration below the question asks for the fault itself, so a YES — somebody looks back at us — is NOT turned, and
 * a NO is turned. Not turned → drawn once more, never more than one more in all, and the new one kept only when it reads turned
 * and she can still be seen; else the FIRST is kept — and then its clip is told the words as before, the door "in the MIDDLE
 * of the picture", never the ahead words over a picture that did not turn. A read that does not come: kept, as turned. */
/*  (THE CALIBRATION OF S2's READ, 2026-12-05 — the question asks for the FAULT itself. The first words — "Are BOTH people in front
 *   turned TOWARD that doorway … with NO face turned to the camera?" — were put to six real pictures with a small hosted reader and
 *   answered NO to ALL of them, the two proven right draws included: a face in PROFILE is taken for a face turned to the camera,
 *   so every film would have bought a redraw and then the NO path. Asked whether anybody LOOKS BACK AT THE CAMERA, the same
 *   pictures separate: the eleventh film's failed still (seed03 — both twisted round to the lens) YES; the two proven draws NO,
 *   NO; three draws of the ask the engine now builds NO, NO and — her face three-quarters to us — YES; the station's own picture
 *   and the reveal seen from behind NO. So the answer is read the other way round — parseSightAhead: YES, somebody looks back at
 *   us, is NOT turned to the door — and everything after it keeps its meaning. `kind` stays for its callers; it no longer
 *   changes the words.) */
export function sightAheadAsk(_kind?: "lying" | "seated" | null): string {
  return "Look at this film frame. Look only at the people nearest the camera. Is any of them LOOKING BACK AT THE CAMERA — the face turned toward us, the eyes on the lens or on something on our side? A face seen from the side, or the back of a head, is NOT looking at the camera. Answer with ONE word: YES or NO.";
}
/** HAVE THE TWO TURNED TO THE DOOR — the answer to sightAheadAsk, read the other way round: YES (somebody looks back at the camera)
 *  → false, NOT turned; NO → true, turned; anything else → null, no read (kept, as turned). */
export function parseSightAhead(text: unknown): boolean | null {
  const t = String(text ?? "").trim().toUpperCase();
  return /^\W*YES\b/.test(t) ? false : /^\W*NO\b/.test(t) ? true : null;
}
/** IS IT DRAWN ONCE MORE? Only on a clear NO, and only when no second picture was drawn for this sighting already (`draws` — the
 *  "can she be seen" read may have bought one): a sighting is never drawn more than twice in all. */
export const sightAheadAgain = (first: boolean | null | undefined, draws: number): boolean => first === false && draws < 2;
/** WHICH PICTURE IS KEPT: the second only when the first read a clear NO, the second reads YES and the one they see can still be
 *  seen in it (`seenSecond` — a clear NO there costs it; no read of it: kept); in every other case — the second did not come
 *  (`undefined`), was not read (null), read NO too, or lost her — the FIRST. Never neither: she is never lost over the turn. */
export function sightAheadKeep(first: boolean | null | undefined, second: boolean | null | undefined, seenSecond?: boolean | null): "first" | "second" {
  return first === false && second === true && seenSecond !== false ? "second" : "first";
}
/** WHAT THE KEPT STILL READ, for its clip (acted-staging.ts → sightDoorAt, sightEyesTalk `ahead`): "yes" — the two are turned to
 *  the door (the first read YES, or no answer came; or the second was kept): the ahead words. "no" — the first read a clear NO and
 *  is the one kept: the words as before, its door "in the MIDDLE of the picture". */
/*  (THE REVIEW OF S2 — A NO THAT STANDS, OVER A PICTURE THAT DID TURN SOMEBODY: `backToUs`. The first picture was drawn with the
 *   ask that puts the listener's back to us. Kept after a NO as any faces-in-view sighting, one that turned only ONE of the two —
 *   or a right picture the read got wrong — had its clip told "faces in view" over a back, its take's last frame read for two
 *   faces (NO) and the take bought once more from the same still, which cannot come back with a face the still never had, and
 *   the still itself called the place as it now is. So the first picture, kept after a NO, is looked at once with the engine's
 *   own memoised reader (whoSeen): a clear "not both faces in view" → `backToUs` → kept APART and told exactly as a YES is.
 *   Both faces seen — the eleventh film's own still, seed03 — or a read that does not come: the NO, as it was.) */
export function sightAheadTold(first: boolean | null | undefined, second?: boolean | null, seenSecond?: boolean | null, backToUs?: boolean): "yes" | "no" {
  return first !== false || sightAheadKeep(first, second, seenSecond) === "second" || backToUs === true ? "yes" : "no";
}
/** …and what the shot's record says of it (film-dialogue.server.ts → lookNote, `ahead`), in a few words. `second` undefined: the
 *  second picture did not come; `notAgain`: a second picture had already been drawn for this sighting, so none was asked for;
 *  `backToUs`: the first picture, kept after a NO, has a back to us — kept apart (the review of S2, above). */
export function sightAheadSaid(first: boolean | null | undefined, second?: boolean | null, o: { seenSecond?: boolean | null; notAgain?: boolean; backToUs?: boolean } = {}): string {
  if (first !== false) return first === true ? "YES" : "no read - kept";
  const kept = o.backToUs ? "the first is kept - but a back is to us in it (not both faces in view): kept apart, as turned" : "the first is kept, its door said in the MIDDLE of the picture";
  if (o.notAgain) return `NO - not drawn again (a second picture was already drawn): ${kept}`;
  if (second === undefined) return `NO - the second picture did not come: ${kept}`;
  if (second === true) return o.seenSecond === false ? `NO - drawn once more: YES, but the one they see cannot be seen - ${kept}` : "NO - drawn once more: YES";
  return `NO - drawn once more: ${second === false ? "NO" : "no read"} - ${kept}`;
}
/** THE SPEAKER'S OWN FACE RIDES ALONG (the plan's note on the two test draws: the woman's profile drifts from the cast — nothing
 *  but the frame and the figure's picture was passed): where the draw takes a list of pictures and the figure's is the second,
 *  the speaker's CALM head is the third, and the still says whose face it is. Not proven by a draw of its own, so it has its own
 *  switch: ACTED_SIGHT_AHEAD_FACE=off — the two pictures the test draws were made from, no word of a third. */
export const sightAheadFaceOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_SIGHT_AHEAD_FACE);
/** (her / his, as an ahead sighting's still says it of one of the two — a sex the film does not know: "their", which it leaves unsaid) */
export const prOfSex = (sex: CastSex): "her" | "his" | "their" => (sex === "f" ? "her" : sex === "m" ? "his" : "their");
export const noGrinOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_NO_GRIN);
export const NO_GRIN = "No smirk and no nervous laugh: the corners of the mouth stay down the whole shot, even on the last word.";
/** Is it said? Only where the shot's feeling may not smile (acted-grammar.ts → feelingOf `smile`), in a horror film AND on a
 *  frightened feel, to a speaker who is a person (never a creature). */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §3.6. The owner: "There can be grins in horror movies homie" / "millions of films … all
 *   realms of generations and requests". It was `horror || afraid`: a romance "stunned" at a proposal, a kid "trembling with
 *   excitement", were told "the corners of the mouth stay down" in every genre, and in horror it could contradict a grin the
 *   script itself wrote. Now a horror film's frightened line only.) */
export function noGrinFor(o: { on?: boolean; speaker?: string | null; creature?: boolean; smile?: boolean; horror?: boolean; afraid?: boolean }): string {
  return o.on !== false && one(o.speaker) && !o.creature && !o.smile && (o.horror && o.afraid) ? NO_GRIN : "";
}
/* ---- ROUND 14 · S3 · THE TAKE ITSELF IS LOOKED AT FOR A GRIN (ACTED_TAKE_LOOK) ----
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — shot 11, a single of JAMAL, "There's nothing in that corner,
 * there never was, I'll prove it to you right now.": from a serious still the take grinned wide, teeth bared, at 2.75–3.05 s.
 * Everything round 13 says was said to it. Nothing ever looked at a take's ACTING — the engine reads stills and last frames —
 * and the same held sentence gave no grin in shots 2 and 5: words only change the odds. So a held horror line's take is looked
 * at. Calibrated on that film's stored takes (scratchpad r14/calib/take-look.mjs): a frame every 0.4 s from 0.15 s, six to a
 * sheet; on FULL frames the reader missed shot 11's grin, with each frame cut to the top 62% and the middle 70% it read YES on
 * both sheets, and NO on shots 5, 8 and 12 — and it missed the brief grins of shot 4 (an over-the-shoulder, the face small and
 * to one side) and shot 6 (a wide walk). So it is a net for the blatant grin in a CLOSE shot, not a guarantee:
 *   · a SINGLE (a horror film's spoken, photographed line of one person; never a creature's, a sighting's, a line the scene's
 *     own words smile through, a loud one, or a light one): its seed still is read first, one tile, the same cut — a still that
 *     already smiles is drawn once more through its own draw path, and its clip is then not taken again (a second take cannot
 *     cure a smile its picture starts on); else the trimmed take is read, and on a YES it is taken ONCE more with the firm face
 *     (acted-grammar.ts → firmDeliver), the second kept only when it reads a clear NO. One retake a shot, TWO a film.
 *   · an OVER-THE-SHOULDER: read and recorded, never drawn or taken again (its face is too small for the read to be trusted).
 * A read that does not come is no verdict: nothing is drawn or taken again for it. ACTED_TAKE_LOOK=look: every read is made
 * and recorded, nothing is drawn or taken again; =off: no read at all — every step as before. */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §2.1. The owner: "There can be grins in horror movies homie", and "we plan to have millions
 *   of films made with all realms of generations and requests". This check was built from ONE take — JAMAL's bravado grin in the
 *   eleventh nurse film — and putting the shot gate on "record" never stood it down. So it WATCHES by default: unset, or any word
 *   but "on", is "look" — every grin is still read and written down, nothing is redrawn or taken again. ACTED_TAKE_LOOK=on: it
 *   acts, as it did; =off: no read at all.) */
export const takeLookMode = (env: Record<string, string | undefined> = process.env): "on" | "look" | "off" => {
  const v = (env.ACTED_TAKE_LOOK || "").trim().toLowerCase();
  return v === "off" ? "off" : v === "on" ? "on" : "look";
};
/** The one question, of a sheet of the take's frames and of its seed still alike (the words that were calibrated). */
export const TAKE_LOOK_ASK = "These are frames, in order (left to right, top row first), from ONE shot of a horror film in which a frightened or serious line is spoken. A mouth open to speak is NOT a smile. In ANY frame is anyone SMILING, GRINNING or LAUGHING — the corners of the mouth pulled up and back, the cheeks lifted, the teeth bared in a smile? Answer with ONE word: YES or NO.";
/** Its answer: true — YES, somebody smiles; false — a clear NO; null — no read (nothing came, or an unclear answer). */
export function parseTakeLook(text: unknown): boolean | null {
  const t = String(text ?? "").trim().toUpperCase();
  return /^\W*YES\b/.test(t) ? true : /^\W*NO\b/.test(t) ? false : null;
}
/** THE FRAMES LOOKED AT: one every TAKE_LOOK_STEP s from TAKE_LOOK_FROM s of the TRIMMED take, never its last 0.05 s, at most
 *  TAKE_LOOK_MOST. (The grin of shot 11 lasted 0.3 s: six frames spread over a take miss it more often than they catch it.) */
/*  (ROUND 14 · S4 — the review of S3: TAKE_LOOK_MOST was 12 — two sheets, the first 4.55 s of a take — and a horror line's take,
 *   its look HELD (ACTED_BREATH: a second after the last word, 0.3 s before the first), now runs to about 5.8 s: the held look,
 *   where a face relaxes into a smile, was never read. 18 — a third sheet, to 6.95 s; the step stays 0.4 s. A third sheet is
 *   asked only of a take longer than 5.0 s whose first two both read NO — the repair's correction: it said 4.6 s, but the
 *   thirteenth frame stands at 4.95 s and must be 0.05 s short of the end.) */
export const TAKE_LOOK_FROM = 0.15;
export const TAKE_LOOK_STEP = 0.4;
export const TAKE_LOOK_MOST = 18;
/** …six to a sheet, three across and two down */
export const TAKE_LOOK_PER_SHEET = 6;
export function takeLookTimes(dur: number): number[] {
  const times: number[] = [];
  if (!(dur > 0)) return times;
  for (let k = 0; k < TAKE_LOOK_MOST; k++) {
    const t = +(TAKE_LOOK_FROM + k * TAKE_LOOK_STEP).toFixed(2);
    if (!(t < dur - 0.05)) break;
    times.push(t);
  }
  return times;
}
/** (ROUND 14 · THE REPAIR — THE LENGTH THE FRAMES ARE ASKED WITHIN: the take's PICTURE, where it is shorter than its container. A
 *  clip's sound runs a few hundredths of a second past its picture (the eleventh film's shot 12: container 4.266 s, picture
 *  4.25 s, last frame at 4.208 s), and a frame asked after the last picture's own time is no frame — the sheet it stands on
 *  is then not made at all. `picture`: the picture stream's length (film-join.server.ts → streamSeconds `video`); null, NaN
 *  or 0 — not measured: the container's, as before. By the picture's length every time takeLookTimes gives is at or before
 *  the last frame, at 24 and at 30 frames a second (a frame lasts under the 0.05 s the times stop short of the end).) */
export function takeLookWithin(container: number, picture: number | null | undefined): number {
  const c = container > 0 ? container : 0;
  return typeof picture === "number" && picture > 0 ? Math.min(c, picture) : c;
}
/** …sheet by sheet: one sheet for up to six frames, two when over six, three when over twelve (S4); a sheet short of six shows
 *  its last frame again (a sheet is always 3 × 2). [] for a take too short to have a frame. */
export function takeLookSheets(dur: number): number[][] {
  const times = takeLookTimes(dur);
  const sheets: number[][] = [];
  for (let k = 0; k < times.length; k += TAKE_LOOK_PER_SHEET) {
    const part = times.slice(k, k + TAKE_LOOK_PER_SHEET);
    while (part.length < TAKE_LOOK_PER_SHEET) part.push(part[part.length - 1]);
    sheets.push(part);
  }
  return sheets;
}
/** EACH FRAME IS CUT TO ITS FACE before it is read (ffmpeg): a single's — the top 62% and the middle 70% of the frame; an
 *  over-the-shoulder's — the top 62%, its whole width (the face is to one side) — then 640 px wide. */
export const TAKE_LOOK_TILE = "crop=iw*0.7:ih*0.62:iw*0.15:0,scale=640:-2";
export const TAKE_LOOK_TILE_OVER = "crop=iw:ih*0.62:0:0,scale=640:-2";
export const takeLookTile = (over?: boolean): string => (over ? TAKE_LOOK_TILE_OVER : TAKE_LOOK_TILE);
/** …and six of them laid on one sheet — the filter graph over six inputs (each the take, sought to its frame), out as [sheet]. */
export function takeLookSheetFilter(over?: boolean): string {
  const tile = takeLookTile(over);
  const cut = Array.from({ length: TAKE_LOOK_PER_SHEET }, (_, k) => `[${k}:v]${tile}[f${k}]`).join(";");
  return `${cut};[f0][f1][f2]hstack=3[a];[f3][f4][f5]hstack=3[b];[a][b]vstack[sheet]`;
}
/** WHAT THE SHEETS SAID, TOGETHER: YES when any sheet reads YES; NO only when every sheet read a clear NO; else no read. */
export function takeLookRead(sheets: ReadonlyArray<boolean | null | undefined>): boolean | null {
  if (sheets.some((s) => s === true)) return true;
  return sheets.length > 0 && sheets.every((s) => s === false) ? false : null;
}
/** IS THIS SHOT LOOKED AT, AND MAY IT BE TAKEN AGAIN — the gate, told of the shot. "retake": a SINGLE, with the switch on — read,
 *  and taken once more on a YES; "look": read and recorded only — an over-the-shoulder, or a single with ACTED_TAKE_LOOK=look;
 *  "": not this shot — no read is made. Only a horror film's spoken, photographed line of ONE speaker who is a person; never a
 *  sighting, a line the scene's own words have them smile through, a loud one, or a light one (its feeling may smile, or it is
 *  said dry and tired — acted-grammar.ts → horrorLight). */
export function takeLookFor(o: { mode?: "on" | "look" | "off"; horror?: boolean; spoken?: boolean; photographed?: boolean; oneSpeaker?: boolean; single?: boolean; over?: boolean; creature?: boolean; sighted?: boolean; smiles?: boolean; loud?: boolean; light?: boolean }): "retake" | "look" | "" {
  if (!o.mode || o.mode === "off") return "";
  if (!o.horror || !o.spoken || !o.photographed || !o.oneSpeaker || o.creature || o.sighted || o.smiles || o.loud || o.light) return "";
  if (o.single) return o.mode === "look" ? "look" : "retake";
  return o.over ? "look" : "";
}
/** No more than this many takes are made again for a grin in one film (about a dollar each). */
export const TAKE_LOOK_FILM_MAX = 2;
/** (the takes already made again for a grin in this film, counted off its shots' own records — so a film picked up after a
 *  restart counts the same: every `grin` that says a second take was asked for) */
export function takeLookRetakes(looks: ReadonlyArray<Record<string, string> | null | undefined>): number {
  return looks.filter((l) => /^YES - (?:taken again|the second take did not come)/.test(String(l?.grin || ""))).length;
}
/** THE SEED STILL — is it drawn once more? Only on a clear YES (it smiles), and only where a shot may be redone ("retake"). */
export const stillLookAgain = (first: boolean | null | undefined, gate: "retake" | "look" | ""): boolean => first === true && gate === "retake";
/** …and which still is kept: the second only when the first smiled and the second reads a clear NO; in every other case — it did
 *  not come or was not kept by its own looks (`undefined`), was not read (null), or smiles too — the FIRST. Never neither. */
export function stillLookKeep(first: boolean | null | undefined, second: boolean | null | undefined): "first" | "second" {
  return first === true && second === false ? "second" : "first";
}
/** …what the shot's record says of it (film-dialogue.server.ts → lookNote, `still`). `second` undefined: the second picture did
 *  not come, or its own looks did not keep it. */
export function stillLookSaid(first: boolean | null | undefined, second?: boolean | null, o: { gate?: "retake" | "look" | "" } = {}): string {
  if (first !== true) return first === false ? "NO" : "no read";
  if (o.gate !== "retake") return "YES - read only: not drawn again";
  if (second === undefined) return "YES - the second picture did not come (or was not this one, alone, in this top): the first is kept";
  return second === false ? "YES - drawn again: NO" : `YES - drawn again: ${second === true ? "YES" : "no read"} - the first is kept`;
}
/** THE TAKE — what is done about a grin: "retake" — taken ONCE more; else why it is not: "look" — this shot is read only (an
 *  over-the-shoulder, or ACTED_TAKE_LOOK=look); "still" — its seed still already smiled (and was drawn again where it may be:
 *  a second take cannot cure a smile the picture starts on, and a shot is redone once for one reason); "cap" — TAKE_LOOK_FILM_MAX
 *  takes were already made again in this film. "" — no grin was read (a clear NO, or no read): nothing is done. */
export function takeLookNext(first: boolean | null | undefined, o: { gate: "retake" | "look" | ""; stillSmiled?: boolean; retakes?: number }): "retake" | "look" | "still" | "cap" | "" {
  if (first !== true) return "";
  if (o.gate !== "retake") return "look";
  if (o.stillSmiled) return "still";
  return (o.retakes || 0) >= TAKE_LOOK_FILM_MAX ? "cap" : "retake";
}
/** …and which take is kept: the second only when the first grinned and the second reads a clear NO; in every other case — it did
 *  not come (`undefined`), was not read (null), or grins too — the FIRST. */
export function takeLookKeep(first: boolean | null | undefined, second: boolean | null | undefined): "first" | "second" {
  return first === true && second === false ? "second" : "first";
}
/** …what the shot's record says of it (film-dialogue.server.ts → lookNote, `grin`). `not`: why a grin was not taken again
 *  (takeLookNext); `second` undefined: the second take did not come. */
export function takeLookSaid(first: boolean | null | undefined, second?: boolean | null, o: { not?: "look" | "still" | "cap" | "" } = {}): string {
  if (first !== true) return first === false ? "NO" : "no read";
  if (o.not === "look") return "YES - read only: not taken again";
  if (o.not === "still") return "YES - not taken again: its still already smiled";
  if (o.not === "cap") return `YES - not taken again: ${TAKE_LOOK_FILM_MAX} takes were already made again in this film`;
  if (second === undefined) return "YES - the second take did not come: the first is kept";
  return second === false ? "YES - taken again: NO" : `YES - taken again: ${second === true ? "YES" : "no read"} - the first is kept`;
}
/* ---- ROUND 15 · S2 · THE TAKE LOOK READS FRAMES, NOT SHEETS (ACTED_TAKE_FRAMES) ----
 * The twelfth film, "The Pillow's Secret", 2026-12-05. Its reviewers found grins round 14's take look had read NO: shot 4's RETAKE
 * (a toothy grin of about a second, 0.3–1.15 s of the cut clip), shot 7 (a soft pursed smile, 1.2–2.2 s, and a closing smirk) — and
 * shot 10, VALENTINA alone at the empty bed, grinned into the lens and was never looked at: it is the SOLO STRETCH, whose spoken
 * shot hands its own frame on as a shot of the two does, so the take look never saw it as a single. Replayed on the cut shot clips
 * (scratchpad r15/calib/TAKE-LOOK.md): the engine's own sheets — six small face tiles to a picture — read every one of those
 * grins NO, with its ask and with a smirk-aware one, and with a tighter crop; the SAME reader on ONE frame, whole, 1280 px wide,
 * with the calibrated still ask (SMILE-ASK.md — 31 of 31 stills right) read shot 4's grin at 0.95 s and shot 7's smile at 1.25
 * and 1.65 s YES, and ten serious talking frames NO. The sheet was the fault: six small faces are read leniently.
 *   · THE TAKE: each time takeLookTimes gives (unchanged — from 0.15 s every 0.4 s, at most 18, within the picture's length) is
 *     cut as ONE frame of the trimmed take, whole, `scale=1280:-2`, and read on its own — lookAt (Haiku, four tokens), with
 *     TAKE_FRAME_ASK — in order, stopping at the FIRST YES (its time is said); an unclear answer is no verdict for that frame
 *     (null), and the frames together are read as the sheets were (takeLookRead: YES when one reads YES, NO only when every one
 *     read a clear NO). Known miss: a closed-lip smirk with the eyes shut (1 frame of 17 in the calibration).
 *   · THE SEED STILL (film-dialogue.server.ts → stillLooked): the same — the whole still at 1280 px, lookAt, TAKE_FRAME_ASK.
 *   · THE SOLO STRETCH's spoken shots: looked at as a single is (takeFramesStretch), and taken once more on a grin through the
 *     single's own retake — the same picture, length and end frame, its own stretch rules riding along, and (the repair) what
 *     its one alone was told — acted inward, or a call kept in the frame — told again beside the firm face (takeFramesAlone).
 * Everything else as round 14: the gate (takeLookFor), the retake rules, TAKE_LOOK_FILM_MAX, the record's `grin` and `still`. About
 * 3–4 cents a take on Haiku (fewer: it stops at the first YES). ACTED_TAKE_FRAMES=off: the sheets, the tile and the read of
 * round 14, exactly — no frame cut, no frame read, no stretch shot looked at. */
export const takeFramesOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_TAKE_FRAMES);
/** The one question, of each frame of a take and of a seed still alike — SMILE-ASK.md "The wording to SHIP", word for word. */
export const TAKE_FRAME_ASK = "This is ONE frame of a horror film. Look closely at every person's face, one at a time. Is anyone SMILING in any way — a grin, a laugh, a smirk or a half-smile, even with the lips closed: the corners of the mouth turned up, the cheeks lifted? A mouth open in fear, or open to speak, is NOT a smile; a level, tense or frightened mouth is NOT a smile. Answer with ONE word: YES or NO.";
/** …of the picture as the calibration sent it: the WHOLE frame, nothing cut away, 1280 px wide (ffmpeg). */
export const TAKE_FRAME_CUT = "scale=1280:-2";
/** (a reader that does not answer at all — no words came back — this many frames in a row is not asked again for that take: the
 *  look that cannot be made never costs a shot, nor eighteen waits for a reader that is down. Its verdict: no read.) */
export const TAKE_FRAMES_DRY = 2;
/** WHAT A TAKE'S FRAMES SAID, in a few words — the shot's record (`frames`) and its one log line. `times`: every time the take
 *  has; `reads`: what each frame read, in order, as far as the reading went (true — YES, false — a clear NO, null — no verdict). */
export function takeFramesSaid(times: ReadonlyArray<number>, reads: ReadonlyArray<boolean | null | undefined>): string {
  const n = times.length;
  if (!n) return "no read - the take is too short to have a frame";
  const yes = reads.findIndex((r) => r === true);
  if (yes >= 0) return `YES at ${Number(times[yes]).toFixed(2)} s - reading stopped (${yes + 1} of ${n} frames read)`;
  const unclear = reads.filter((r) => r !== true && r !== false).length;
  if (!unclear && reads.length === n) return `NO in all ${n} frames`;
  return `no read - ${unclear} of ${reads.length} frames read gave no clear answer${reads.length < n ? ` (${n - reads.length} not asked: the reader did not answer)` : ""}`;
}
/** IS THIS A SOLO STRETCH'S SPOKEN SHOT, LOOKED AT AS A SINGLE? With the switch on: a shot of the stretch (`stretch` — who is alone
 *  in it is named) whose line is said by the one alone (`spoken` — film-dialogue.server.ts → soloSpoken), not already a cut-in
 *  (a single or an over-the-shoulder is looked at as itself). The gate it then meets is the single's (takeLookFor). */
export function takeFramesStretch(o: { on?: boolean; stretch?: boolean; spoken?: boolean; single?: boolean; over?: boolean }): boolean {
  return o.on !== false && !!o.stretch && !!o.spoken && !o.single && !o.over;
}
/** ROUND 15 · S2 — THE REPAIR (the review of S2): WHAT A SOLO STRETCH SHOT TAKEN AGAIN KEEPS of the words its one alone was told.
 *  The single's retake builds the prompt again with the firm face in place of the first take's face words — and in the stretch
 *  those words held more than a face. The twelfth film ("The Pillow's Secret", 2026-12-05), shot 10: its retake would have lost
 *  "VALENTINA is alone, thinking aloud — … the head turned toward something in the room, the eyes on it" and been told "the eyes
 *  fixed;" on nothing — in a one-person close shot, the lens (the ninth film's fault); a call said alone (the tenth film's shot 9
 *  shape) would have lost the doorway and "stays inside the room, in the frame, to the end of the shot" — and a take that walks
 *  out of its frame reads a clear NO for a smile, and is kept. `inward` (acted-grammar.ts → soloInward): kept whole — it names no
 *  feel in brackets and no mask. `call` (soloCall): from "<NAME> calls it out" to its end, its voice ("raised just enough to
 *  carry", or "low, every word heard") said beside the way out — never its "face is UNDERPLAYED (…)", the held face the firm one
 *  replaces, nor "the brows drawn together, the mouth open only as far as the words need", which the firm face says in its own
 *  words (and the prompt keeps its fuller look-note). A call in another shape: all of it, as the first take had it. "" — neither
 *  was told. */
export function takeFramesAlone(o: { inward?: unknown; call?: { face?: unknown; toward?: unknown } | null }): string {
  const flat = (s: unknown): string => (typeof s === "string" ? s : "").replace(/\s+/g, " ").trim();
  const inward = flat(o.inward);
  if (inward) return inward;
  const face = flat(o.call?.face);
  if (!face) return "";
  // (the sentence the call is said in: from the last full stop before "calls it out")
  const at = face.search(/[^\s.!?][^.!?]*\bcalls it out\b/);
  if (at < 0) return face;
  const kept = face.slice(at).replace(/;\s*the brows drawn together, the mouth open only as far as the words need(?=\.)/, "");
  const voice = /\bthe voice (?:raised just enough to carry|low, every word heard)\b/.exec(face.slice(0, at));
  const toward = flat(o.call?.toward);
  const way = toward ? kept.indexOf(` calls it out ${toward}`) : -1;
  if (!voice || way < 0) return kept;
  const end = way + ` calls it out ${toward}`.length;
  return `${kept.slice(0, end)}, ${voice[0]}${kept.slice(end)}`;
}

/** A WORDLESS SHOT WHOSE OWN WORDS NAME A VOICED SOUND keeps its vocal (the split hears a moan or a breath as a voice).
 *  (Repair, 2026-12-02: an animal's voice — a bark, a whine, a yelp, a roar, a purr — a snore, a screech, a death rattle, a
 *  gurgle, a croak, a sniffle, a squeal were missed, and their vocal part went; "sight", "single", "pants", "pantry",
 *  "sober" and "her voice drops" — a spoken shot's own voice — were taken for one. Whole words now; "calls out" is SPEECH, below: in a spoken shot it is
 *  the line itself.) */
/* (…and THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests": a
 *  grunt, a cheer, a yawn, a whoop, a holler — an action film's effort, a sports film's win, a kids' film's yawn — were not on
 *  the list, and their wordless shots went silent. They are voices.) */
const VOICED_SOUND = /(?<![\p{L}])(?:grunt\w*|cheer(?:s|ed|ing)?|yawn\w*|whoop\w*|holler\w*|scream\w*|shriek\w*|moan\w*|groan\w*|sob(?:s|bed|bing)?|cr(?:y|ies|ied|ying)|wail\w*|whimper\w*|laugh\w*|giggl\w*|chuckl\w*|hum|hums|humm\w*|sing(?:s|ing|er|ers)?|sang|sung|lullab\w*|whisper\w*|murmur\w*|mutter\w*|(?<!(?:her|his|their|its|my|your|our)\s+)voices?|breath\w*|gasp\w*|pant(?:ed|ing)|wheez\w*|hiss\w*|growl\w*|snarl\w*|howl\w*|chant\w*|shout\w*|yell\w*|sigh(?:s|ed|ing)?|cough\w*|retch\w*|choke\w*|choking|whistl\w*|bark\w*|whin(?:e|es|ed|ing)|whinn\w*|yelp\w*|roar\w*|snor\w*|screech\w*|rattl\w*|gurgl\w*|croak\w*|sniff\w*|squeal\w*|squeak\w*|purr\w*|meow\w*|mew(?:s|ed|ing)?|chirp\w*|neigh(?:s|ed|ing)?|bleat\w*|hoot\w*|cackl\w*|snickers?|snickered|snickering)(?![\p{L}])/iu;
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

/* ═══════════════════ THE EIGHTH FILM'S PICTURES (2026-12-02, "The Note Under Nine") — ROUND 6 ═══════════════════
 * Looked at frame by frame: shot 12 over JAMAL's shoulder was an older stranger the log called "IS VALENTINA"; the
 * sighting's take dropped VALENTINA inside its own 8 s and its last frame was handed on as "the last frame that had the
 * two" — shot 5 then gave her line to a picture of JAMAL alone and her deed to the patient; the patient got up and left
 * long before the story said so; VALENTINA's ponytail was read "loose" in the wide frame; the reveal's patient faced the
 * two, lit, though the words had her pressed to the wall facing it; and the patient's portrait came with its own room.
 * Pure helpers for film-dialogue.server.ts (tests/acted-round6-picture.test.ts); each behind its own switch.
 *
 *  I · WHOSE FACE IT IS — READ AND LOGGED ONLY (`ACTED_FACE_SAME=off`: not read). The face turned to us, cut out, beside
 *      the CALM head, one strict question. Proven on new faces (proofs6/report-face-gate): no age gap separates a stranger
 *      from the right face and the reader says NO to every real JAMAL — so it is NEVER a reason to draw again or to choose
 *      a try; the answer is written in the log for the next film to be judged by.
 *  J · WHO IS SEEN (whoSeenAsk / parseWhoSeen): are both of the two in a picture — and is the figure? Asked of the LAST
 *      frame a take hands on, of a spoken shot's seed, of a deed's picture (`ACTED_SIGHT_HOLD`, `ACTED_SPEAKER_SEEN`).
 *  K · THE HAIR, READ CLOSE (`ACTED_HAIR_CROP=off`): a wide frame's read called a ponytail "loose"; the same person cut
 *      out (head and shoulders, half a head-width each side, never past the middle between the two) reads TIED.
 *  L · THE FIGURE'S PORTRAIT ON NOTHING (`ACTED_FIGURE_PLAIN=off`): drawn on a plain backdrop and cut to the figure, so no
 *      room of its own rides into the pictures it is handed to. */
export const faceSameOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_FACE_SAME);
export const sightHoldOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_SIGHT_HOLD);
export const speakerSeenOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_SPEAKER_SEEN);
/** A WORDLESS SHOT OF A HORROR FILM, AND A SIGHTING, KEEP THEIR TWO (acted-staging.ts → KEEP_TWO): the eighth film's shot 2
 *  cut away inside its own take and VALENTINA was gone. `ACTED_KEEP_TWO=off`: only a film that is not horror, never a sighting. */
export const keepTwoOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_KEEP_TWO);
export const hairCropOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_HAIR_CROP);
export const figurePlainOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_FIGURE_PLAIN);
/** THE SIGHTING KEEPS ITS PLACE (the owner, 2026-12-02: the patient "appears inside an invented room … they look out of
 *  place" — acted-staging.ts → sightingPicture `keepPlace`). `ACTED_SIGHT_PLACE=off`: the sighting's words as before. */
export const sightPlaceOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_SIGHT_PLACE);
// (fix 7's switch, ACTED_NAMED_FIGURE=old, is the writer's own: acted-grammar.ts → namedFigureOn — one switch for the page and the engine)
/** A CAST ROW THAT IS THE SCRIPT'S OWN FIGURE (round 6, fix 7): no photo, no line of its own, and the name the script gives
 *  its figure ("PATIENT" for "THE PATIENT IN BED NINE" — by the word a name goes by, as the engine keys names: the first
 *  word that is not "the"). Such a row is never one of the film's people. */
export function isFigureRow(row: { name?: string | null; faceUrl?: string | null }, o: { figure?: string | null; speakers?: ReadonlyArray<string | null | undefined> }): boolean {
  const tok = (n: unknown): string => { const w = one(n).toLowerCase().split(/[\s,]+/).filter(Boolean); return w.find((x) => x !== "the") || w[0] || ""; };
  const k = tok(row.name), f = tok(o.figure);
  return !row.faceUrl && !!k && !!f && k === f && !(o.speakers || []).some((s) => tok(s) === k);
}

/* ---- I · WHOSE FACE IT IS ---- */

/** THE QUESTION, word for word as it was tried (diag8/fault2 "final-jamal"; proofs6/face-same-holdout: 16 answers of 16
 *  ended on its three fixed lines). The LEFT side is the face cut out of the film's picture; the RIGHT, the actor's calm head. */
export const FACE_SAME_ASK = "This image holds TWO face pictures side by side, divided by a white bar: LEFT and RIGHT. The RIGHT one is an actor's own portrait photo. The LEFT one is a frame from a film that is meant to show THAT SAME ACTOR. Light, expression, make-up, hairstyle, clothes and camera angle may all differ — ignore them. Judge only the FACE: its shape and jawline, the eyes and brows, the nose (bridge and width), the mouth and lips, the cheekbones, and the apparent age. First write, for LEFT and for RIGHT, in a few words each: apparent age in years, face shape, eyes and brows, nose, mouth. Then say what differs. Answer NO if the LEFT face would be taken by a viewer for a DIFFERENT person — another actor who merely shares the hair colour and skin tone, or one who looks clearly older or younger (more than about eight years) — and YES only if a viewer would accept it as the same actor. End with EXACTLY these three lines and nothing after them:\nLEFT AGE: one whole number of years\nRIGHT AGE: one whole number of years\nSAME: YES or NO";
export type FaceSame = { same: boolean; ageLeft: number | null; ageRight: number | null };
/** Its fixed lines (the last of each, the prose before them aside); null when there is no SAME line. */
export function parseFaceSame(text: unknown): FaceSame | null {
  let same: boolean | null = null, ageLeft: number | null = null, ageRight: number | null = null;
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const l = raw.replace(/[*_`#>]+/g, " ").trim().toUpperCase();
    const s = /^SAME\s*[:=–—-]\s*(YES|NO)\b/.exec(l);
    if (s) same = s[1] === "YES";
    const a = /^(LEFT|RIGHT)\s+AGE\s*[:=–—-]\s*~?\s*(\d{1,3})\b/.exec(l);
    if (a) { if (a[1] === "LEFT") ageLeft = Number(a[2]); else ageRight = Number(a[2]); }
  }
  return same === null ? null : { same, ageLeft, ageRight };
}
/** What the log says of one read — never a verdict: nothing is drawn again or chosen on it. */
export function faceSameLine(r: FaceSame | null | undefined, o: { who: string; what: string; calm: boolean }): string {
  const ref = `${one(o.who)}'s ${o.calm ? "CALM head" : "portrait head"}`;
  if (!r) return `face read — the ${o.what}'s face beside ${ref}: could not be read (LOG ONLY)`;
  const ages = r.ageLeft != null && r.ageRight != null ? ` (ages ${r.ageLeft} vs ${r.ageRight}, ${Math.abs(r.ageLeft - r.ageRight)} apart)` : "";
  return `face read — the ${o.what}'s face beside ${ref}: ${r.same ? "the SAME person" : "NOT the same person"}${ages} — LOG ONLY: nothing is drawn again or chosen on it (the reader says NO to the right JAMAL too)`;
}
/** WHERE THE FACE TURNED TO US IS, in one film frame (a single, an over-the-shoulder) — four numbers. Not yet tried on the
 *  reader: a box that cannot be read, or makes no sense, is no read (logged). */
export const FACE_TOWARD_BOX_ASK =
  "This is a frame of a film. Find the face of the ONE person who FACES the camera — never anyone seen from behind, or only as a shoulder or the back of a head at the edge of the frame. Say where that person's HEAD is, in percent of the picture: 0 is the top edge (or the left edge), 100 the bottom edge (or the right edge). The head is the hair and the face only — never a hand or an arm, even one raised to the head. Answer in EXACTLY 4 lines, each the label, a colon and ONE whole number, nothing else:\nHAIR TOP: the highest point of their hair or head\nCHIN: the lowest point of their chin — or of the beard, when there is one\nLEFT: the leftmost point of their hair or head\nRIGHT: the rightmost point of their hair or head";
/** a box's four numbers off `prefix`ed lines ("" one face; "LEFT " / "RIGHT " a two-person read) — loose limits: a head
 *  in a wide frame is 13–35 points tall (proofs6/report-hair-crop) */
function boxLines(text: unknown, prefix: "" | "LEFT" | "RIGHT"): FaceBox | null {
  const got: Partial<FaceBox> = {};
  const keys: Record<string, keyof FaceBox> = { "HAIR TOP": "top", TOP: "top", CHIN: "chin", LEFT: "left", "FAR LEFT": "left", RIGHT: "right", "FAR RIGHT": "right" };
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const l = raw.replace(/[*_`#>]+/g, " ").replace(/^[\s\-•\d.)]+(?=[A-Z])/i, "").trim().toUpperCase();
    const m = (prefix ? new RegExp(`^${prefix}\\s+(HAIR\\s+TOP|TOP|CHIN|FAR\\s+LEFT|FAR\\s+RIGHT)\\s*[:=–—-]\\s*(\\d{1,3}(?:\\.\\d+)?)`) : /^(HAIR\s+TOP|TOP|CHIN|LEFT|RIGHT)\s*[:=–—-]\s*(\d{1,3}(?:\.\d+)?)/).exec(l);
    const k = m ? keys[m[1].replace(/\s+/g, " ")] : undefined;
    if (k && !(k in got)) got[k] = Number(m![2]);
  }
  const { top, chin, left, right } = got;
  if ([top, chin, left, right].some((v) => typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100)) return null;
  if (chin! - top! < 3 || right! - left! < 2) return null;
  return { top: top!, chin: chin!, left: left!, right: right! };
}
export function parseFaceTowardBox(text: unknown): FaceBox | null {
  return boxLines(text, "");
}
/** WHERE EACH OF THE TWO HEADS IS, in one look (proofs6/crop-read — its wording; parsed on 5 pictures of 5). */
export const FACES_BOX_ASK =
  "Two people are the main subject of this picture: one on the LEFT of the frame and one on the RIGHT. Say where EACH one's HEAD is, in percent of the picture: 0 is the top edge (or the left edge), 100 the bottom edge (or the right edge). The head is the hair and the face only — never a hand or an arm, even one raised on or over the head, and never the other person. Answer in EXACTLY 8 lines, each the label, a colon and ONE whole number, nothing else — first the 4 lines for the person on the LEFT of the frame, then the same 4 for the person on the RIGHT:\nLEFT HAIR TOP: the highest point of their hair or head\nLEFT CHIN: the lowest point of their chin — or of the beard, when there is one\nLEFT FAR LEFT: the leftmost point of their hair or head\nLEFT FAR RIGHT: the rightmost point of their hair or head\nRIGHT HAIR TOP: (the same, for the person on the RIGHT)\nRIGHT CHIN: (the same)\nRIGHT FAR LEFT: (the same)\nRIGHT FAR RIGHT: (the same)";
/** { left, right } — a side null when its numbers are missing or make no sense; both null when the two sides cross. */
export function parseFacesBox(text: unknown): { left: FaceBox | null; right: FaceBox | null } {
  const L = boxLines(text, "LEFT"), R = boxLines(text, "RIGHT");
  if (L && R && (L.left + L.right) / 2 >= (R.left + R.right) / 2) return { left: null, right: null };
  return { left: L, right: R };
}
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
/** ffmpeg's crop of [x0, x1] × [y0, y1] (fractions), each number taken DOWN to three places — never past the picture's edge */
const cropIn = (x0: number, y0: number, x1: number, y1: number): string => {
  const d = (n: number): number => Math.floor(n * 1000 + 1e-9) / 1000;
  const x = d(x0), y = d(y0);
  return `crop=iw*${d(x1 - x)}:ih*${d(y1 - y)}:iw*${x}:ih*${y}`;
};
/** THE FACE, CUT OUT for the face read: the head the box gives, a little more each side (the reader's boxes run loose). */
export function faceCropOf(b: FaceBox | null | undefined): string | null {
  if (!b) return null;
  const w = (b.right - b.left) / 100, h = (b.chin - b.top) / 100;
  const x0 = clamp01(b.left / 100 - 0.15 * w), x1 = clamp01(b.right / 100 + 0.15 * w);
  const y0 = clamp01(b.top / 100 - 0.1 * h), y1 = clamp01(b.chin / 100 + 0.1 * h);
  return x1 - x0 > 0.01 && y1 - y0 > 0.01 ? cropIn(x0, y0, x1, y1) : null;
}
/** ONE OF THE TWO, HEAD AND SHOULDERS (the hair read close — proofs6/report-hair-crop's tighter cut, 8 of 10 crops one
 *  person): 0.15 of the head's height above it, two head-heights below the chin, HALF a head-width each side — never past
 *  the middle between the two heads' centres. null: no box for that side. */
export function bustCropOf(boxes: { left: FaceBox | null; right: FaceBox | null }, side: "left" | "right"): string | null {
  const b = boxes[side];
  if (!b) return null;
  const hw = (b.right - b.left) / 100, hh = (b.chin - b.top) / 100;
  let x0 = clamp01(b.left / 100 - 0.5 * hw), x1 = clamp01(b.right / 100 + 0.5 * hw);
  const other = boxes[side === "left" ? "right" : "left"];
  if (other) {
    const mid = ((b.left + b.right) / 2 + (other.left + other.right) / 2) / 200;
    if (side === "left") x1 = Math.min(x1, mid); else x0 = Math.max(x0, mid);
  }
  const y0 = clamp01(b.top / 100 - 0.15 * hh), y1 = clamp01(b.chin / 100 + 2 * hh);
  return x1 - x0 > 0.01 && y1 - y0 > 0.01 ? cropIn(x0, y0, x1, y1) : null;
}
/** ffmpeg -filter_complex of the face read's one image: input 0 (the picture) cut to the face, input 1 (the head), each
 *  512 high, a 20-pixel white bar between — how the proof's side-by-sides were made. */
export function faceSameFilter(crop: string): string {
  return `[0]${crop},scale=-2:512,setsar=1,pad=iw+20:512:0:0:white[l];[1]scale=-2:512,setsar=1[r];[l][r]hstack=inputs=2`;
}

/* ---- J · WHO IS SEEN ---- */

/** The engine's own "are both of them in it" question (film-dialogue.server.ts, the wordless shot's last frame) — word for
 *  word when no figure is asked about; with one, a second fixed line: is the figure anywhere in the picture. */
export function whoSeenAsk(o: { a: string; b: string; figure?: string | null }): string {
  const lead = `Person A is: ${one(o.a)}. Person B is: ${one(o.b)}.`;
  const f = one(o.figure).replace(/["“”]/g, "'").slice(0, 220);
  if (!f) return `${lead} Are BOTH of them clearly visible in this image, each with their face in view? Answer YES or NO and nothing else.`;
  return `${lead} Answer TWO questions about this image, in EXACTLY 2 lines, each the label, a colon and YES or NO, nothing else:\nBOTH: are BOTH of them clearly visible, each with their face in view?\nFIGURE: is ${f} anywhere in the picture — however small and far off, down a hall or through a door, sitting or standing?`;
}
export type WhoSeen = { both: boolean | null; figure: boolean | null };
/** Its answer: the BOTH and FIGURE lines, or a bare YES / NO for "both" (the one-question form). null: nothing readable. */
export function parseWhoSeen(text: unknown): WhoSeen | null {
  let both: boolean | null = null, figure: boolean | null = null;
  const t = String(text ?? "");
  for (const raw of t.split(/\r?\n/)) {
    const l = raw.replace(/[*_`#>]+/g, " ").trim().toUpperCase();
    const m = /^(BOTH|FIGURE)\s*[:=–—-]\s*(YES|NO)\b/.exec(l);
    if (m) { if (m[1] === "BOTH") both = m[2] === "YES"; else figure = m[2] === "YES"; }
  }
  if (both === null && figure === null) {
    const bare = /^\s*[*_`]*\s*(YES|NO)\b/i.exec(t);
    if (bare) both = bare[1].toUpperCase() === "YES";
  }
  return both === null && figure === null ? null : { both, figure };
}
/** Both of the two are in it — unless the read plainly said NO (a read that cannot be made never costs a shot). */
export const bothSeen = (r: WhoSeen | null | undefined): boolean => !r || r.both !== false;
/** ROUND 14 — A SPOKEN TWO-SHOT'S LAST FRAME IS LOOKED AT BEFORE IT IS HANDED ON (ACTED_HANDON_SEEN). The eleventh film, "The
 *  Woman Who Wouldn't Blink", 2026-12-05: shot 10's take ended with JAMAL's back filling the frame and VALENTINA's face hidden
 *  behind him. That frame was handed on as "the last frame that had the two" and kept as room nine's latest still: shot 11's
 *  single was cut from it (the back it showed drawn as a belted grey ROBE) and the reveal was drawn from it (two men). Only a
 *  wordless shot's or a sighting's last frame was read (ACTED_SIGHT_HOLD). A SPOKEN shot of the two's is now read too — the
 *  same memoised whoSeen, about a cent — when what follows takes something from it: one that lost a face is not the frame the
 *  next cut-in is drawn from (the frame of the two before it, else the place's own picture), nor the place's latest still. The
 *  real last frame is left as it is for a shot that carries straight on. `ACTED_HANDON_SEEN=off`: handed on unread, as before. */
export const handOnSeenOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_HANDON_SEEN);
/** IS IT READ? Told of the shot AFTER it. Only when that one is `here` — in the same place — and is NOT a plain carry-on of the
 *  same two: a line the writer planned as the two of them (`plan` "two" — acted-grammar.ts → shotPlanOf), under the same camera
 *  (`tr` "continue"), that is not the film's last shot (the reveal's), a sighting, a shot one of them is alone in, nor due a
 *  fresh angle (`anchor`). So: a cut-in, a wordless beat, a new angle, a sighting, the reveal, a script that plans nothing — read.
 *  (Of a film no line is ever cut into, the engine says "two".) Another place next: nothing of this frame is handed on, and
 *  it is not read. */
export function handOnRead(next: { here?: boolean; tr?: string | null; spoken?: boolean; plan?: string | null; last?: boolean; alone?: boolean; sighting?: boolean; anchor?: boolean }): boolean {
  if (!next.here) return false;
  return !(next.tr === "continue" && !!next.spoken && next.plan === "two" && !next.last && !next.alone && !next.sighting && !next.anchor);
}
/** …AND WHAT THE READS DECIDED IS KEPT ON THE SHOT (round 14 — the eleventh film was diagnosed without its server's log: which
 *  frame a picture grew out of, and what a look had said of it, had to be worked out from the frames). A shot's `look` is one
 *  small object of short strings — { handOn: "lost a face - the place's own picture is handed on", backs: "NO - drawn once
 *  more: YES" } — kept beside its prompt. Read back off a record: only its string values, each cut short; null when there is
 *  none — an older record, or a film made with the switches off, has no `look` at all. */
export function shotLookOf(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) { const s = one(v).slice(0, 200); if (k && s) out[k] = s; }
  return Object.keys(out).length ? out : null;
}
/** (one more thing a read decided, put on a shot's `look` — the same key said again replaces what it said) */
export function shotLookWith(look: Record<string, string> | null | undefined, key: string, said: unknown): Record<string, string> | null {
  return shotLookOf({ ...(look || {}), [key]: said });
}

/* ---- K · THE HAIR, READ CLOSE ---- */

/** The read of the cut-out (proofs6/crop-read: 3 loose three-quarter views read LOOSE and not gathered; the ponytail at
 *  3.2 s read TIED and gathered 4 times of 4) — identityAsk's lines with HAIR GATHERED asked before HAIR WORN, and LOOSE
 *  told so that a hanging ponytail is not it. Asked of the cut-out only, never of a whole frame. */
export const HAIR_CROP_ASK = "Look at the ONE person in this picture. Answer in EXACTLY 7 lines, each one the label below, a colon and ONE of the words offered for it — nothing else, no other words:\nMOUSTACHE: NONE, STUBBLE or FULL (hair on the upper lip)\nBEARD: NONE, STUBBLE or FULL (hair on the chin, the jaw and the cheeks)\nGLASSES: YES or NO (glasses worn on the face)\nHAIR LENGTH: SHORT (above the chin), MEDIUM (from the chin to the shoulders) or LONG (past the shoulders)\nHAIR GATHERED: YES or NO. YES when ANY of the hair is pulled back and gathered behind or on top of the head (a ponytail, a bun, a clip, a braid), however little of it shows: seen from the side or three-quarters, hair lying smooth from the hairline back to a tail or a knot behind the head or at the nape is YES. NO only when the hair falls free around the face and over the shoulders or down the back, or is too short to gather\nHAIR WORN: LOOSE (falling free around the face and over the shoulders, not gathered), TIED (pulled back or up: a ponytail, a bun, a braid) or SHORT (too short to tie)\nHAIR COLOUR: DARK (black or dark brown), LIGHT (blonde, red or light brown) or GREY (grey or white)\nJudge only what is SEEN, never the expression, the pose or the light. Long hair pulled back behind the head is TIED, even when the tie itself is hidden. Stubble is a short shadow of hair; a beard or a moustache that is plainly grown is FULL.";
export type CropRead = IdentityRead & { gathered?: "yes" | "no" };
export function parseHairCrop(text: unknown): CropRead | null {
  const base = parseIdentityRead(text) as CropRead | null;
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const m = /^HAIR\s+GATHERED\s*[:=–—-]\s*([A-Z]+)/.exec(raw.replace(/[*_`#>]+/g, " ").replace(/^[\s\-•\d.)]+/, "").toUpperCase());
    const v = m ? (m[1] === "YES" ? "yes" : m[1] === "NO" ? "no" : undefined) : undefined;
    if (v) return { ...(base || {}), gathered: v };
  }
  return base;
}
/** Is the close read wanted for this person: their portrait reads hair worn LOOSE, and not SHORT (what a ponytail hides) — a
 *  length its two reads disagreed on (agreedRead drops it: VALENTINA's waves read medium once and long once) is no reason to
 *  skip it (the repair of round 6). */
export const hairCropWanted = (held: IdentityRead | null | undefined): boolean => !!held && held.worn === "loose" && held.length !== "short";
/** WHAT THE CLOSE READ FINDS NOT AS THE PORTRAIT — the engine's compare with hair on, and: held LOOSE against a cut-out
 *  either line of which says gathered. */
export function hairCropDiffs(held: IdentityRead | null | undefined, seen: CropRead | null | undefined): string[] {
  const out = identityDiffs(held, seen, { hair: true });
  if (held && seen && !out.includes("hair worn") && held.worn === "loose" && (seen.worn === "tied" || seen.gathered === "yes") && seen.worn !== "short") out.push("hair worn");
  return out;
}
/** WHICH SIDE EACH OF THE TWO IS ON, as the pair read has it (the way round with fewer differences — identityPairDiffs's own
 *  choice); null when both ways differ alike (it cannot be told). */
export function pairSides(left: IdentityRead | null | undefined, right: IdentityRead | null | undefined, a: IdentityRead | null | undefined, b: IdentityRead | null | undefined, o: { hair?: boolean } = {}): "a-left" | "a-right" | null {
  if (!left || !right || !a || !b) return null;
  const n1 = identityDiffs(a, left, o).length + identityDiffs(b, right, o).length;
  const n2 = identityDiffs(a, right, o).length + identityDiffs(b, left, o).length;
  return n1 === n2 ? null : n1 < n2 ? "a-left" : "a-right";
}

/* ---- L · THE FIGURE'S PORTRAIT ON NOTHING ---- */

/** Said LAST, after the format's look line ("dark … at night", which won: the patient's portrait came in a dark room with a
 *  rainy window, a desk lamp and a nightstand — and that room rode into the sighting with her; proofs6/report-figure-misc). */
export const PLAIN_BACKDROP = "THE BACKGROUND IS EMPTY, whatever the look above says: this one figure stands alone against a plain, flat, even grey studio backdrop — no room, no wall, no window, no door, no bed, no furniture, no lamp and nothing else behind or around them; lit evenly enough that the whole figure, head to feet, is clearly seen.";
export function onPlainBackdrop(prompt: string): string {
  const p = one(prompt);
  return p ? `${p} ${PLAIN_BACKDROP}` : p;
}
/** WHERE THE WHOLE FIGURE IS in its portrait — one read, four numbers; the portrait is then cut to it. */
export const FIGURE_BOX_ASK = "This is a full-length portrait of ONE figure. Say where the WHOLE figure is, in percent of the picture: 0 is the top edge (or the left edge), 100 the bottom edge (or the right edge) — from the top of the head or hair to the lowest point of the feet or the clothes, and from the leftmost to the rightmost point of the body, the arms or the clothes. Answer in EXACTLY 4 lines, each the label, a colon and ONE whole number, nothing else:\nTOP: the highest point of the figure\nBOTTOM: the lowest point of the figure\nLEFT: the leftmost point of the figure\nRIGHT: the rightmost point of the figure";
export type FigureBox = { top: number; bottom: number; left: number; right: number };
export function parseFigureBox(text: unknown): FigureBox | null {
  const got: Partial<FigureBox> = {};
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const m = /^(TOP|BOTTOM|LEFT|RIGHT)\s*[:=–—-]\s*(\d{1,3}(?:\.\d+)?)/.exec(raw.replace(/[*_`#>]+/g, " ").replace(/^[\s\-•\d.)]+(?=[A-Z])/i, "").trim().toUpperCase());
    const k = m ? (m[1].toLowerCase() as keyof FigureBox) : undefined;
    if (k && !(k in got)) got[k] = Number(m![2]);
  }
  const { top, bottom, left, right } = got;
  if ([top, bottom, left, right].some((v) => typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100)) return null;
  if (bottom! - top! < 30 || right! - left! < 8) return null;
  return { top: top!, bottom: bottom!, left: left!, right: right! };
}
/** …the cut: the figure and a narrow margin (3% of the picture above and below, 6% each side) — null: nothing worth cutting
 *  (it already fills the picture). */
export function figureCropOf(b: FigureBox | null | undefined): string | null {
  if (!b) return null;
  const x0 = clamp01(b.left / 100 - 0.06), x1 = clamp01(b.right / 100 + 0.06);
  const y0 = clamp01(b.top / 100 - 0.03), y1 = clamp01(b.bottom / 100 + 0.03);
  if (x1 - x0 > 0.9 && y1 - y0 > 0.9) return null;
  return cropIn(x0, y0, x1, y1);
}

/* ═══════════════════ THE NINTH FILM'S BOARD (2026-12-02) — ROUND 9: THE CAST'S OWN FACES IN EVERY PLACE ═══════════════════
 * The live board drew strangers for VALENTINA and JAMAL (the places were right): the corridor's two were drawn head to toe
 * in the dark — heads 11–15% of the frame's height, her face about 85 px of a 2752 × 1536 picture — and passed every look
 * that decides (hair, beard and clothes in words); room nine was then drawn FROM that picture. The 7th and 8th films' good
 * first places had heads at 33–40% and 17–21%. The fix has three parts, all behind `ACTED_ANCHOR_FACES` (anchorFacesOn,
 * above), for two PHOTOGRAPHED people of the cast only — never a creature, a cartoon or a drawn film:
 *
 *  M1 · THE ANCHOR FRAME, MEASURED. Every two-person place picture is asked for from the WAIST UP (ANCHOR_FRAME — and the
 *       staging's own framing too, acted-staging.ts → WAIST_UP), and each try that passed the other looks is MEASURED
 *       (film-dialogue.server.ts → facesBoxOfPic → headShares): the nearer head under ANCHOR_HEAD_MIN of the picture's
 *       shorter side, or the farther under ANCHOR_FAR_MIN, is drawn again; every try too small — the biggest is kept and the
 *       place is marked `small`: no later place is carried from it. A box that cannot be read passes, as every look does.
 *  M2 · THE PHOTOS FIRST (anchorLead): the first place's ask OPENS with who the two are by their photos — the 12-02 test
 *       draws behind carryLead found the binding first fixed VALENTINA in later places; the first place never had it.
 *  M3 · THE PIXEL-TRUE HEADS IN A CARRIED PLACE: [the earlier place, calm A, calm B, head A, head B, thing?] — reference 1
 *       gives the clothes and who stands where, the photos' heads the FACES, the calm heads the EXPRESSION (carryTwoPicture /
 *       keepTwoPicture `anchor`), so a drifted first place can no longer hand its faces on. When a calm head did not come:
 *       [the earlier place, head A, head B, thing?], the expression the moment's own (`noCalm`, anchorRefs(false)). */

/** M1 — the frame, said right after the binding (renderSideBySideTwoShot's photoLead; carryTwoPicture / keepTwoPicture
 *  `anchor`). The camera moves closer; the two stay as far apart as their staging says (the owner's 11-24 "too close" was
 *  about the distance between them). */
export const ANCHOR_FRAME = "A medium shot from the WAIST UP — no knees, no feet, no floor along the bottom of the frame; both faces large.";
/** M1 — the NEARER (bigger) of the two heads, hair top to chin, at least this share of the picture's SHORTER side (about
 *  261 px at nano-banana-pro's 2K, in 16:9 or 9:16 alike): between the ninth film's strangers (11–15%) and the eighth's
 *  station (17–21%, the right faces). (Repair of round 9, review-render: it was the SMALLER head against this line — the
 *  eighth station's far head itself read 17%, one point from being sent back, and a staging that puts one of the two two or
 *  three steps back — depth, levels, doing — draws that one at about 13–16%: every try of such a place would have been
 *  "too small".) */
export const ANCHOR_HEAD_MIN = 0.17;
/** M1 — …and the FARTHER (smaller) head at least this share: the one a staging puts a few steps back may be smaller, never
 *  as small as the ninth film's corridor (11%). One head read alone is held to ANCHOR_HEAD_MIN (it may be the near one). */
export const ANCHOR_FAR_MIN = 0.12;
/** a picture's width over its height, from its aspect ("16:9" → 1.78; a number as it is; anything else: 9:16) */
const ratioOf = (aspect: string | number | null | undefined): number => {
  if (typeof aspect === "number" && Number.isFinite(aspect) && aspect > 0) return aspect;
  const m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(String(aspect || "").trim());
  return m && Number(m[1]) > 0 && Number(m[2]) > 0 ? Number(m[1]) / Number(m[2]) : 9 / 16;
};
/** M1 — HOW BIG THE FACES ARE: the smaller of the two heads the read found (FACES_BOX_ASK → parseFacesBox), hair top to chin,
 *  as a share of the picture's shorter side. One side read: that one (the other is no bigger than unknown — a share under
 *  the line is still under it). Neither: null (not read — it passes). */
export function headShare(boxes: { left: FaceBox | null; right: FaceBox | null } | null | undefined, aspect: string | number | null | undefined): number | null {
  return headShares(boxes, aspect).small;
}
/** M1 — BOTH heads' sizes, as headShare measures them: the smaller (`small`, what headShare says) and the bigger (`big`, the
 *  nearer one). One side read: both that one. Neither: both null. */
export function headShares(boxes: { left: FaceBox | null; right: FaceBox | null } | null | undefined, aspect: string | number | null | undefined): { small: number | null; big: number | null } {
  const r = ratioOf(aspect);
  const tall = Math.max(1, 1 / r);
  const heights = [boxes?.left, boxes?.right].filter((b): b is FaceBox => !!b).map((b) => ((b.chin - b.top) / 100) * tall);
  const at = (v: number) => Math.round(v * 1000) / 1000;
  return heights.length ? { small: at(Math.min(...heights)), big: at(Math.max(...heights)) } : { small: null, big: null };
}
/** M1 — the faces of a try are too small to recognise (null — not read — never is): the nearer head under ANCHOR_HEAD_MIN, or
 *  the farther under ANCHOR_FAR_MIN. `big` unsaid (or no bigger): the one share is held to ANCHOR_HEAD_MIN, as before. */
export const headsTooSmall = (share: number | null | undefined, big?: number | null): boolean =>
  typeof share === "number" && (typeof big === "number" && big > share ? big < ANCHOR_HEAD_MIN || share < ANCHOR_FAR_MIN : share < ANCHOR_HEAD_MIN);
/** M1 — EVERY TRY TOO SMALL: the one with the biggest faces among those that passed every other look (the later one on a
 *  tie: it was told more); null: none. */
export function biggestTry<T extends { share: number | null }>(tries: ReadonlyArray<T>): T | null {
  let best: T | null = null;
  for (const t of tries) if (t && (!best || (t.share ?? 0) >= (best.share ?? 0))) best = t;
  return best;
}
/** M2 — THE PHOTOS FIRST: what the first place's ask opens with (renderSideBySideTwoShot's `photoLead`), each one bound to
 *  their photo by its number in that call's own references. `dressed`: the story dresses them (else they wear the photo's
 *  clothes, and only the expression and the place change). */
export function anchorLead(o: { nameA: string; nameB: string; refA: number; refB: number; dressed?: boolean }): string {
  const a = one(o.nameA) || "the first person", b = one(o.nameB) || "the second person";
  const change = o.dressed ? "Only the expression (this moment's own, never the photo's studio smile), the clothes and the place change" : "Only the expression (this moment's own, never the photo's studio smile) and the place change — each wears exactly what their photo shows";
  return `THE TWO ACTORS, FROM THEIR PHOTOS: ${a} is the person in reference image ${o.refA} and ${b} the person in reference image ${o.refB}. Copy each one's FACE exactly as the photo shows it — face shape, jaw, eyes, brows, nose, mouth, skin tone and age — and their HAIR exactly as it grows there: its texture (waves, curls, coils), volume, height and length, and the beard's own length and shape. ${change}; no word below changes a face.`;
}
/** M1 + M2 — the whole opening of the first place's ask: the binding, then the frame. */
export function anchorOpening(o: { nameA: string; nameB: string; refA: number; refB: number; dressed?: boolean }): string {
  return `${anchorLead(o)} ${ANCHOR_FRAME}`;
}
/** M3 — the references of a carried place (and of its last resort): 1 the earlier place, 2 and 3 the calm heads, 4 and 5 the
 *  photos' heads, 6 the film's thing. */
export const ANCHOR_CALM_A = 2, ANCHOR_CALM_B = 3, ANCHOR_FACE_A = 4, ANCHOR_FACE_B = 5, ANCHOR_THING = 6;
/** M3 — the numbers of a carried place's references, with the calm heads (`calm`: [place, calm A, calm B, photo A, photo B,
 *  thing]) or without them — when a calm head did not come, calmFaceFor hands back the photo's own head, and the same head
 *  would have gone in twice and been told it was the face AT REST (the portrait's grin — review-render, round 9): then
 *  [place, photo A, photo B, thing], the expression the moment's own. */
export function anchorRefs(calm: boolean): { faceA: number; faceB: number; calmA: number; calmB: number; thing: number } {
  return calm
    ? { faceA: ANCHOR_FACE_A, faceB: ANCHOR_FACE_B, calmA: ANCHOR_CALM_A, calmB: ANCHOR_CALM_B, thing: ANCHOR_THING }
    : { faceA: CARRY_HEAD_A, faceB: CARRY_HEAD_B, calmA: 0, calmB: 0, thing: CARRY_THING };
}

/* ---- ROUND 15 · S3 · THE PLACE'S PICTURE IS LOOKED AT FOR A SMILE (ACTED_PLACE_SMILE) ----
 * The twelfth film, "The Pillow's Secret", 2026-12-05. Its board drew the corridor five times: draw 1 had VALENTINA grinning,
 * draw 3 both of them — in a horror film whose every face is told "nobody smiles" — and nothing ever looked at a place's
 * picture for a smile (round 14's look reads a single's still and a take, never the place the whole film is cut from). The
 * calibration (scratchpad r15/calib/SMILE-ASK.md): the WHOLE frame, 1280 px wide, on Claude Haiku 4.5 with the still ask the
 * take look now reads too (TAKE_FRAME_ASK) — 31 of 31 stills right, the closed-mouth smirk the first wording missed included,
 * inserts with no face NO (safe on any still). Fifteen test draws of the carried corridor drew no grin, with today's words or
 * with new ones (CARRY-DRAWS.md): whatever made the board's grins, the LOOK is the tool that catches one.
 *   · WHERE (placeSmileFor): masterFor's tries — every place's picture of the two, the first place too — in a horror film with
 *     the grammar's beats, photographed, no creature in the cast or the pair, the film's thing not in this place's first
 *     moment, and no smile in the place's own words (acted-staging.ts → smileSaid).
 *   · WHEN: a try that passed the looks before it (the cast in words, both faces, posture, the same hair, the size) — the
 *     cheaper sendings-back first; the read against the portraits after it, so a try sent back for a smile has not paid for it.
 *   · YES on a try before the last: drawn again, marked `grin` (never `rejected` — a rejected grin with the right faces lost
 *     to strangers in bestPlaceTry), and told PLACE_NO_SMILE at the head of its moment when nothing else is said there (the
 *     portraits' words fill that head, and the two together cut the clock's note). YES on the last try: kept, as every look
 *     keeps its last. NO, an unclear answer, no picture to read: passed.
 *   · AFTER THE TRIES (placeSmileBack): the try sent back ONLY for a smile is put beside the picture kept — a smile is never
 *     traded for a stranger.
 * ACTED_PLACE_SMILE=off: nothing cut, nothing read, nothing drawn again, nothing said, nothing ranked otherwise. */
export const placeSmileOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_PLACE_SMILE);
/** The one question of a place's picture — SMILE-ASK.md "The wording to SHIP", word for word (the take look's TAKE_FRAME_ASK). */
export const PLACE_SMILE_ASK = "This is ONE frame of a horror film. Look closely at every person's face, one at a time. Is anyone SMILING in any way — a grin, a laugh, a smirk or a half-smile, even with the lips closed: the corners of the mouth turned up, the cheeks lifted? A mouth open in fear, or open to speak, is NOT a smile; a level, tense or frightened mouth is NOT a smile. Answer with ONE word: YES or NO.";
/** …of the picture as the calibration sent it: the WHOLE frame, nothing cut away, 1280 px wide (ffmpeg -vf). */
export const PLACE_SMILE_TILE = "scale=1280:-2";
/** What a try drawn again for a smile is told first in its moment. Never "both mouths closed": a mouth open in fear or to
 *  speak is no smile (the ask's own rule), and a place may hold a third person (the skeptic of round 15, minor 5). */
export const PLACE_NO_SMILE = "Nobody smiles or grins: no teeth bared in a smile.";
/** IS THIS PLACE'S PICTURE LOOKED AT FOR A SMILE? The switch; a horror film with the grammar's beats; photographed (never a
 *  drawn film or a cartoon); no creature in the cast or the pair; the film's thing not in this place's first moment; and no
 *  smile in the place's own words (`smilesHere` — acted-staging.ts → smileSaid: the script made that smile). */
export function placeSmileFor(o: { on?: boolean; horror?: boolean; beats?: boolean; photographed?: boolean; creature?: boolean; thingInView?: boolean; smilesHere?: boolean }): boolean {
  return !!o.on && !!o.horror && !!o.beats && !!o.photographed && !o.creature && !o.thingInView && !o.smilesHere;
}
/** What one read of a try decided, for its "[testmovie]" line. `untold`: drawn again with the portraits' words already at the
 *  head of its moment — the no-smile words are not added there (the two together cut the clock's note: never cut). */
export function placeSmileSaid(read: boolean | null | undefined, o: { last?: boolean; untold?: boolean } = {}): string {
  if (read === true) return o.last ? "SMILING — KEPT (the last try): LOOK at this place's picture" : o.untold ? "SMILING — drawn again (the portraits' words head its moment: the no-smile words are not added, never to cut what follows them)" : `SMILING — drawn again, told: ${PLACE_NO_SMILE}`;
  return read === false ? "nobody smiling" : "no read — passed";
}
/** THE TRY SENT BACK ONLY FOR A SMILE, BESIDE THE PICTURE KEPT (the skeptic of round 15, important 1 — a smile is never traded
 *  for a stranger). The looks in the loop never compare FACES — the cast look reads clothes in words, the portraits' read hair
 *  and beards — so a serious stranger can pass where a right-faced grin was sent back. Both are looked at against each one's
 *  own photo (characterIsIn — what bestPlaceTry ranks by): the smiling try is KEPT when more of the two are seen in it; and,
 *  when the picture kept failed a likeness look (`why`), also when as many are seen and the reads against the portraits find
 *  no difference in it, cannot read it, or find fewer than in the picture kept. Otherwise — a tie — the picture kept stays. */
export function placeSmileBack(o: { keptSeen: number; backSeen: number; why?: string; backMisses?: number | null; keptMisses?: number | null }): boolean {
  if (o.backSeen > o.keptSeen) return true;
  if (!o.why || o.backSeen < o.keptSeen) return false;
  const back = typeof o.backMisses === "number" ? o.backMisses : null;
  const kept = typeof o.keptMisses === "number" ? o.keptMisses : null;
  return back === null || back === 0 || (kept !== null && back < kept);
}
/** …its log line (after "[film] held — <place>: "): both seen counts, the reads when they were made (`backMisses` undefined:
 *  not read), and what is kept. */
export function placeSmileBackSaid(o: { back: number; kept?: number | null; why?: string; keptSeen: number; backSeen: number; backMisses?: number | null; keptMisses?: number | null; swapped: boolean }): string {
  const of = (n: number): string => `${n} of the two`;
  const kept = o.kept ? `try ${o.kept}` : "the picture kept";
  const diffs = (n: number): string => `${n} difference${n === 1 ? "" : "s"}`;
  const reads = o.backMisses === undefined ? "" : o.backMisses === null ? "; its faces could not be read against the portraits" : `; the reads find ${diffs(o.backMisses)} from their photos in it${typeof o.keptMisses === "number" ? ` (${diffs(o.keptMisses)} in ${kept})` : ""}`;
  return `try ${o.back}, sent back ONLY for a smile, is seen as ${of(o.backSeen)} and ${kept}${o.why ? ` (kept ${o.why})` : ""} as ${of(o.keptSeen)}${reads} — ${o.swapped ? `try ${o.back} is KEPT, SMILING: LOOK at this place's picture` : `${kept} stays`}`;
}

/* ---- ROUND 15 · S4 · A PLACE COME BACK TO IS AS THE STORY LEFT IT (ACTED_RETURN_STATE) ----
 * The twelfth film, "The Pillow's Secret", 2026-12-05: VALENTINA, alone in room nine, found bed nine EMPTY (shot 10); JAMAL came
 * in (shot 12) and the film cut straight to the board's room-nine picture — the old patient lying in that bed, JAMAL bent at
 * the door handle. The arrival rule cut to the place's picture of the two on purpose, and nothing knew the bed was empty. The
 * FIRST shot back in a place — the arrival after a solo stretch, or a return from another place — is now drawn as the story
 * left the place, when BOTH gates say the film's figure is gone from it:
 *   · its WORDS (acted-staging.ts → figureGoneSince — tight: an empty bed said as such, or the figure as the subject of a verb
 *     of leaving; the shot that comes back putting it in view again: not gone);
 *   · its PIXELS (returnStateFire): the picture the viewer LAST saw of the place (the stretch's own picture; else the place's
 *     latest still from an earlier visit) read WITHOUT the figure, and the place's own picture read WITH it — whoSeen, the
 *     engine's memoised read, about 2 cents. A word that misfires where the viewer last saw the figure costs those 2 cents and
 *     never an edit.
 * Then ONE picture (returnStatePicture), in the shape the test draws proved (scratchpad r15/calib/RETURN-DRAWS.md — 4 of 4
 * right: the bed empty, the patient gone, JAMAL upright, the note in hand, nobody smiling):
 *   · an ARRIVAL → the stretch's own picture (image 1 — the room as the viewer saw it a second before: no jump at the cut) with
 *     the other one added from the place's picture of the two (image 2);
 *   · a return from ANOTHER place → the place's picture of the two, edited: the figure named ONLY by its look, never "whoever
 *     else" (a second patient or a doctor in that picture stays).
 * Read after the draw: both of the two seen and the figure NOT (returnStateKeep — a read that cannot be made keeps nothing);
 * drawn once more at most. Kept on the job either way (an empty url for one not kept). ACTED_RETURN_STATE=off: nothing read,
 * nothing drawn — every picture as before. */
export const returnStateOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_RETURN_STATE);
/** What the place's words say once the figure's bed is empty — the edit's, and every later picture's there (placeNow). */
export const RETURN_BED_EMPTY = "The bed is EMPTY: nobody lies in it — its blanket pulled back off the mattress, the sheets flat and bare.";
/** (the test draws' own sentence — the horror clip's, said of a picture) */
export const RETURN_REAL = "Anyone in the picture — the living and the dead alike — is clothed, and lit only by the lights already there: nothing glows from within.";
/** …and in a film that is not horror (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of
 *  generations and requests": "the living and the dead alike" was said to a comedy's friend who stormed out). */
export const RETURN_REAL_PLAIN = "Everyone in the picture is clothed, and lit only by the lights already there.";
/** DRAW IT? The words have the figure gone (`gone`), the picture the viewer last saw of the place reads WITHOUT it (`last`
 *  false), and the place's own picture reads WITH it (`master` true). A read that could not be made (null) never draws. */
export function returnStateFire(o: { gone: boolean; last: boolean | null | undefined; master: boolean | null | undefined }): boolean {
  return !!o.gone && o.last === false && o.master === true;
}
/** KEEP IT? Both of the two plainly seen in it, and the figure plainly NOT — never a read that could not be made. */
export const returnStateKeep = (r: WhoSeen | null | undefined): boolean => !!r && r.both === true && r.figure === false;
/** (a person named by the first words of a look) */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests": only the
//  ward's and the ghost story's nouns named a figure — a neighbour, a landlord, a guest, a husband who left was never named, and
//  the place was never shown without them. Any plain word for a person now.)
const LOOK_PERSON = /\b(?:woman|man|girl|boy|child|kid|lady|gentleman|figure|person|patient|nurse|doctor|stranger|priest|nun|soldier|teenager|teen|toddler|baby|widow|widower|grandmother|grandfather|grandma|grandpa|mother|father|sister|brother|bride|groom|ghost|corpse|neighbou?r|landlord|landlady|tenant|guest|visitor|friend|husband|wife|son|daughter|uncle|aunt|cousin|boss|waiter|waitress|clerk|driver|officer|guard|cop|janitor|caretaker|teacher|student|boyfriend|girlfriend|partner|twin|hiker|sailor|fisherman|farmer|hunter|clown|monk|keeper|watchman|chef|cook|singer|dancer)$/i;
/** (what they wear, as the look says it: "in a hospital gown") */
const LOOK_WEAR = /\b(?:in|wearing)\s+(?:(?:a|an|the|her|his|their)\s+)?((?:[a-z-]+\s+){0,2}?(?:gown|nightgown|nightdress|nightshirt|dress|robe|bathrobe|pajamas|pyjamas|coat|raincoat|overcoat|shirt|uniform|scrubs|sweater|cardigan|hoodie|suit|jacket|veil|cloak|shawl|habit|smock|apron))\b/i;
/** THE FIGURE, NAMED ONLY BY ITS LOOK — the edit takes out that one, never "whoever else": "an elderly woman, thin and silver-
 *  haired, lying rigid in a hospital gown, …" → "the elderly woman in the hospital gown" (the test draw's own words). "" when
 *  the look does not open on a person (the place is then not edited — a figure nobody can name is never taken out). */
export function figureByLook(look: string | null | undefined): string {
  const l = one(look).replace(/["“”«»]/g, "");
  const head = (l.split(/[,;:(—–]/)[0] || "").split(/\s+(?:in|wearing|with|who|that|holding)\s+/i)[0].trim().replace(/^(?:an?|the)\s+/i, "");
  if (!head || head.split(/\s+/).length > 5 || !LOOK_PERSON.test(head)) return "";
  const wear = LOOK_WEAR.exec(l);
  return `the ${head.toLowerCase()}${wear ? ` in the ${wear[1].toLowerCase()}` : ""}`;
}
/** THE PICTURE OF THE PLACE AS THE STORY LEFT IT — the test draws' two asks (r15/calib/return/ask-a.txt, ask-b.txt):
 *  `from` "stretch" — an edit of the stretch's own picture (the FIRST image, `stayer` alone in it) with `arriver` added from the
 *  place's picture of the two (the SECOND image — `arriverSide` of it; `arriverSex` for "the man"/"the woman"); `arrives`: the
 *  shot's words have them come in (else its `moment` is said); `holds`: the thing `stayer` holds (the caller adds whose picture
 *  it is). `from` "place" — an edit of the place's picture: `sides`, and `gone`, the figure by its look (figureByLook — "" draws
 *  nothing); its `moment`. `bed`: the figure's bed is empty. `kept`: what the place's words already keep (a door shut). "": not
 *  enough to ask it. */
export function returnStatePicture(o: { from: "stretch" | "place"; bed: boolean; sides?: ReadonlyArray<{ name: string; side: string }>; gone?: string; stayer?: string; arriver?: string; arriverSide?: string; arriverSex?: CastSex; arrives?: boolean; holds?: string; moment?: string; kept?: string; horror?: boolean }): string {
  const moment = one(o.moment);
  const said = moment ? `At this moment: ${/[.!?]$/.test(moment) ? moment : `${moment}.`}` : "";
  const kept = one(o.kept) ? `Already so, and kept exactly so: ${one(o.kept)}` : "";
  const last = `${o.horror ? "Nobody smiles. " : ""}One photograph of one instant — never panels or a before-and-after. No text anywhere.`;
  if (o.from === "stretch") {
    const s = one(o.stayer), a = one(o.arriver);
    if (!s || !a) return "";
    const noun = o.arriverSex === "m" ? "man" : o.arriverSex === "f" ? "woman" : "person";
    const side = o.arriverSide === "left" || o.arriverSide === "right" ? `on the ${o.arriverSide.toUpperCase()} of the SECOND image` : "in the SECOND image";
    const pron = o.arriverSex === "m" ? "He" : o.arriverSex === "f" ? "She" : a;
    const holds = one(o.holds);
    return [
      `Edit the FIRST image, a frame from a live-action film. Keep its camera and framing, its light, the room and every piece of its furniture exactly where they are, and ${s} with the same face, hair and clothes.${o.bed ? " The bed stays EMPTY, as it is: nobody lies in it." : ""}`,
      `Add ${a} to it: the ${noun} ${side} — the same face, skin, hair${o.arriverSex === "m" ? ", beard" : ""} and the same clothes as there.`,
      o.arrives ? `${pron} has JUST come in: upright on both feet, a few steps inside the room, turned toward ${s}, hands free. ${s} stays in the same spot, upright${holds ? `, holding the ${holds} in both hands` : ""}.` : said,
      "Nobody else is in the picture. Nothing else in the room is added, removed or moved.",
      kept,
      o.horror ? RETURN_REAL : RETURN_REAL_PLAIN,
      last,
    ].filter(Boolean).join(" ");
  }
  const gone = one(o.gone);
  if (!gone) return "";
  const left = (o.sides || []).find((x) => x.side === "left")?.name, right = (o.sides || []).find((x) => x.side === "right")?.name;
  return [
    "Edit this photo, a frame from a live-action film. Keep the camera and the framing, the light, the room and every piece of its furniture exactly where they are, and both people with the same faces, hair and clothes.",
    left && right ? `${left} is the one on the left; ${right} is the one on the right; each stays on that side.` : "",
    `WHAT THE STORY HAS CHANGED HERE SINCE THIS PICTURE: ${o.bed ? `${RETURN_BED_EMPTY} ` : ""}${gone[0].toUpperCase()}${gone.slice(1)}${o.bed ? " who lay in that bed" : ""} is not in the room.`,
    said,
    kept,
    "Nothing else in the room is added, removed or moved.",
    o.horror ? RETURN_REAL : RETURN_REAL_PLAIN,
    last,
  ].filter(Boolean).join(" ");
}
/** WHAT THE FIRST SHOT BACK DECIDED — the shot's record (`state`) and its one log line. `at`: the shot whose words had the figure
 *  go; `last` / `master`: what the two pixel reads said of the figure (undefined: not read — `last` with no picture to read);
 *  `tries`: each draw, whether a picture came and what its read said; `noLook`: a return from another place whose figure has
 *  no look to be named by. */
export function returnStateSaid(o: { at: number; last?: boolean | null; master?: boolean | null; from?: "stretch" | "place"; tries?: ReadonlyArray<{ came: boolean; read: WhoSeen | null | undefined }>; noLook?: boolean }): string {
  const head = `gone since shot ${o.at + 1} by its words`;
  const yn = (b: boolean | null | undefined): string => (b === true ? "YES" : b === false ? "NO" : "unread");
  if (o.last !== false) return `${head} - not drawn: ${o.last === undefined ? "no picture of how the film last showed the place" : o.last === true ? "the film last showed the place WITH them" : "the picture the film last showed could not be read"}`;
  if (o.master !== true) return `${head} - not drawn: the place's own picture ${o.master === false ? "does not show them" : "could not be read for them"}`;
  if (o.noLook) return `${head} - not drawn: no look to name them by`;
  const tries = o.tries || [];
  const kept = tries.findIndex((t) => t.came && returnStateKeep(t.read));
  const from = o.from === "stretch" ? "the stretch's picture, the other added" : "the place's picture";
  if (kept >= 0) return `${head} - drawn from ${from}: try ${kept + 1} KEPT (both seen, them not)`;
  const reads = tries.map((t, n) => `try ${n + 1}: ${!t.came ? "no picture" : !t.read ? "no read" : `both ${yn(t.read.both)}, them ${yn(t.read.figure)}`}`).join("; ");
  return `${head} - drawn from ${from}, NOT kept (${reads || "nothing drawn"}) - the place's own picture, as before`;
}

/* ---- ROUND 15 · S5 · THE SHOT AFTER A WORDLESS HOLD STARTS WHERE THE HOLD ENDED (ACTED_HOLD_HANDON) ----
 * The twelfth film, "The Pillow's Secret", 2026-12-05. Shot 1 — a wordless hold, the two easing room nine's door open — was
 * filmed walking to the bed, and its last frame had VALENTINA's back to us: the round-6 look (ACTED_SIGHT_HOLD) rightly would
 * not hand it on. But every fallback it had — the place's latest still, the change picture shot 1 drew from the take's START,
 * the place's own picture — is a picture from BEFORE the take: shot 2 opened back at the door, JAMAL bent at the handle, and
 * walked to the bed all over again. A hold that moves the two and ends with a face turned away always rewound. Now (the
 * skeptic's better fix — scratchpad r15/twelfth-review/REVIEWS-twelfth.md, fault "rewind"):
 *   · A REAL FRAME FIRST (holdBackTimes): the trimmed take is read BACKWARD from its end — a frame every 0.4 s within its last
 *     1.5 s, whole and at its own size, by the engine's own who-is-seen look (whoSeen, about a cent each) — and the latest one
 *     READ as showing both is handed on, the take cut there: the next shot continues it (a seamless join — no edit, no
 *     identity risk). Never where the take ends on a picture it was held to, or on what it does to its place.
 *   · ONLY THEN THE SAME INSTANT DRAWN AGAIN (holdFacesAsk): asked first whether both are still IN the picture, faces aside
 *     (holdPresentAsk — one gone: nobody is painted back in); the whole body turns, never a head twisted on a back; the two
 *     PORTRAITS give the faces, never the place's picture (it carries the very pose the take walked away from); kept only on
 *     a POSITIVE both-read (holdHandedOn), and handed to the next shot only — never the place's latest still.
 *   · NEVER when the next shot is the reveal or a sighting (both are drawn from the hold's real frame and want the backs, or a
 *     turn), in another place, one of them alone, or a frame the maker approved (holdBackWhyNot).
 * What it decided goes on the shot's record under its own key, `hold` (holdSaid) — never `handOn`, which the restart rule
 * reads. ACTED_HOLD_HANDON=off: nothing read, cut, drawn or noted — every hold hands on what it handed on before. */
export const holdHandOnOn = (env: Record<string, string | undefined> = process.env): boolean => !isOff(env.ACTED_HOLD_HANDON);
/** How far back from a take's end a real frame may be handed on (the skeptic's "the last ~1.5 s"). */
export const HOLD_BACK_SECS = 1.5;
/** …one frame read every this many seconds (as the take look samples a take). */
export const HOLD_BACK_STEP = 0.4;
/** A take's "last frame" is this far before its end (extractLastFrame cuts it at -sseof -0.2): the frame read at `t` is the one
 *  handed on, and the take is kept to `t` + this — as every take hands on its last frame. */
export const HOLD_LAST_AT = 0.2;
/** …and a hold is never cut shorter than this many seconds. */
export const HOLD_KEEP_MIN = 2.0;
/** THE TIMES A HOLD'S TAKE IS READ AT, latest first: HOLD_BACK_STEP apart, back from the frame already read (HOLD_LAST_AT before
 *  its end), within its last HOLD_BACK_SECS, never leaving it shorter than HOLD_KEEP_MIN. [] for a take too short to cut. */
export function holdBackTimes(dur: number): number[] {
  const out: number[] = [];
  if (!(dur > 0) || !Number.isFinite(dur)) return out;
  for (let k = 1; k < 100; k++) {
    const t = Math.round((dur - HOLD_LAST_AT - k * HOLD_BACK_STEP) * 100) / 100;
    if (dur - t > HOLD_BACK_SECS + 1e-9 || t + HOLD_LAST_AT < HOLD_KEEP_MIN - 1e-9) break;
    out.push(t);
  }
  return out;
}
/** WHY A HOLD WHOSE LAST FRAME LOST A FACE IS NOT LOOKED BACK — "" when it is. `own`: the frame read was its take's own last
 *  frame (a cut-in hands on another); `here`: the next shot is in the same place, `tr` how it is cut to; `reveal`, `sighting`,
 *  `alone`, `approved`: what the next shot is. */
export function holdBackWhyNot(o: { own?: boolean; here?: boolean; tr?: string | null; reveal?: boolean; sighting?: boolean; alone?: boolean; approved?: boolean }): string {
  if (!o.own) return "the frame it hands on is not its own take's";
  if (!o.here || o.tr === "location") return "the next shot is in another place";
  if (o.reveal) return "the next shot is the reveal";
  if (o.sighting) return "the next shot is a sighting";
  if (o.alone) return "one of them is alone in the next shot";
  if (o.approved) return "the next shot starts from a frame the maker approved";
  return "";
}
/** ARE BOTH STILL IN THE PICTURE, faces aside? (the skeptic: whoSeen's NO cannot tell a face turned away from a person who has
 *  walked out of the frame — the eighth film's case — and an edit told both stand where they stand would paint them back in) */
export function holdPresentAsk(o: { a: string; b: string }): string {
  return `Person A is: ${one(o.a)}. Person B is: ${one(o.b)}. Faces aside: are BOTH of them IN this image — each one somewhere in the frame, even with their back to us or their face turned away or hidden? Answer YES or NO and nothing else.`;
}
/** …its answer: true or false; null when nothing readable came back. */
export function holdPresentRead(text: unknown): boolean | null {
  const r = parseWhoSeen(text);
  return r ? r.both : null;
}
const holdUnquote = (s: unknown): string => one(s).replace(/["“”«»„‟‹›‘‚‛`´]/g, "");
/** THE SAME INSTANT, BOTH FACES IN — the edit of the hold's last frame (the FIRST photo), with the two portraits (the SECOND is
 *  `a`, the THIRD `b`) for their faces only. The whole body turns with the face (the skeptic: VALENTINA's back was to us — a
 *  head and shoulders turned "a little" is a head twisted on a back); where they stand, every door, the light: kept. `sides`:
 *  who is on which side; `wears`: what each wears, in the film's own words (a portrait's clothes are not the film's); `kept`:
 *  what the place's words keep (a door open), 320 characters at most. Never a quotation mark. "" without both names.
 *  A SLIGHTLY TIGHTER two-shot (the review's investigator's ask; the review of S5): the next shot starts on it with a straight
 *  cut, and the same framing with the bodies swung round is a jump cut — a closer camera is a cut to a new set-up, as the owner
 *  accepted, and the faces, tiny in the twelfth film's wide, are big enough for the both-read that keeps it. */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §3.10. The owner: "There can be grins in horror movies homie" / "we plan to have millions of
 *   films made with all realms of generations and requests". "Nobody smiles." and NOTHING_GLOWS were said to every genre's
 *   hand-off picture after a wordless hold — a comedy's or a romance's two were drawn straight-faced. `horror`: as before; any
 *   other film: "Each face keeps the feeling it has in the FIRST photo." — the take's own face, whatever it was.) */
export const HOLD_FACES_KEPT = "Each face keeps the feeling it has in the FIRST photo.";
export function holdFacesAsk(o: { a?: string | null; b?: string | null; sides?: ReadonlyArray<{ name: string; side: string }>; wears?: { a?: string | null; b?: string | null }; kept?: string | null; /** (§3.10) a horror film: "Nobody smiles." and NOTHING_GLOWS; otherwise HOLD_FACES_KEPT */ horror?: boolean }): string {
  const a = holdUnquote(o.a), b = holdUnquote(o.b);
  if (!a || !b) return "";
  const sides = (o.sides || []).map((p) => ({ name: holdUnquote(p?.name), side: one(p?.side).toLowerCase() })).filter((p) => p.name && (p.side === "left" || p.side === "right"));
  const who = sides.length ? ` ${sides.map((p) => `${p.name} is the one on the ${p.side}`).join("; ")}.` : "";
  const wear = (n: string, w: unknown): string => { const s = holdUnquote(w).replace(/[\s.;,]+$/, "").slice(0, 140); return s ? ` ${n} wears ${s}.` : ""; };
  const kept = holdUnquote(o.kept).slice(0, 320);
  const faces = o.horror ? ` Nobody smiles. ${NOTHING_GLOWS}` : ` ${HOLD_FACES_KEPT}`;
  return `Edit the FIRST photo, the last frame of a take from a live-action film: a slightly tighter two-shot of this very instant. Keep the place, the light and everything in it exactly as they are, every door as it stands, and both people EXACTLY WHERE THEY STAND in it, each on their own side, with the same hair and clothes.${who} The SECOND photo is ${a} and the THIRD photo is ${b}: each one's FACE only — never their clothes, their pose or where they stand.${wear(a, o.wears?.a)}${wear(b, o.wears?.b)} Change ONE thing: whoever has their back or their face turned away from us has turned round toward the other, body and head together — the face three-quarters to us and the body turned with it, never straight at the camera — so that BOTH faces are in view. Nobody steps anywhere, nothing is added and nobody else appears.${kept ? ` Already so, and kept exactly so: ${kept}` : ""}${faces} One photograph of one instant — never panels or a before-and-after. No text anywhere.`;
}
/** THE PICTURE HANDED ON — only on a POSITIVE read of both (round 14's review of S1: a substitute frame needs one); else "". */
export const holdHandedOn = (faced: string | null | undefined, read: WhoSeen | null | undefined): string => (faced && read?.both === true ? faced : "");
/** WHAT A WORDLESS HOLD'S HAND-ON DECIDED — the shot's record (`hold`) and its log line. `read`: the take's last frame as read;
 *  `why`: not looked back (holdBackWhyNot); `real`: the real frame handed on — its time, and the seconds cut off the take's
 *  end; `uncut`: the time of a real frame read as both where the take could not be cut; `back`: how many real frames were
 *  read; `noCut`: why the take's end is not cut at all; `present`: the in-the-picture read (undefined: not asked); `drawn`:
 *  what the same instant drawn again came to. */
export function holdSaid(o: { read: WhoSeen | null | undefined; why?: string; real?: { at: number; off: number } | null; uncut?: number; back?: number; noCut?: string; present?: boolean | null; drawn?: "faced" | "not both" | "none" | "not photographed" }): string {
  if (o.read?.both === true) return "both seen - handed on";
  if (o.read?.both !== false) return "not read - handed on";
  const place = "the place's picture is handed on";
  if (o.why) return `lost a face - not looked back: ${o.why} - ${place}`;
  if (o.real) return `lost a face - a real frame at ${o.real.at.toFixed(2)} s has both: the take is cut there (${o.real.off.toFixed(2)} s off its end) and that frame is handed on`;
  const head = o.noCut ? `lost a face - its end is not cut (${o.noCut})`
    : typeof o.uncut === "number" ? `lost a face - a real frame at ${o.uncut.toFixed(2)} s had both, but the take could not be cut there`
    : o.back ? `lost a face - no real frame in its last ${HOLD_BACK_SECS} s read as both (${o.back} read)` : "lost a face - no real frame to read back";
  if (o.drawn === "not photographed") return `${head}; not drawn again (no portraits to draw the faces from) - ${place}`;
  if (o.present === false) return `${head}; one of the two is out of the picture: nobody is painted back in - ${place}`;
  if (o.present !== true) return `${head}; whether both are still in it could not be read: nothing is drawn - ${place}`;
  if (o.drawn === "faced") return `${head}; the same instant, drawn again with both faces in, is handed on (a straight cut)`;
  return `${head}; the same instant ${o.drawn === "not both" ? "drawn again was not read as both" : "could not be drawn again"} - ${place}`;
}
