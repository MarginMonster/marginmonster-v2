/* OUR ACTORS, HANDED TO KLING AS ELEMENTS (2026-12-06) — the pure part: who has element pictures, who is in a take, and
 * what the take is told. The request and the voices are take-elements.server.ts; the take is film-dialogue.server.ts.
 *
 * The owner, 2026-12-06: "Build actors into the engine, fix it properly, and then, after, run tests. Keep in mind we
 * already have a cast section and 3D picture model of each avatar with voice also." Kling was handed the shot's start
 * still and words, never the actor: inside a take the face drifted off the still — the thirteenth film's shot 6 read
 * Facenet 0.52 0.76 0.70 0.76 0.72 against VALENTINA's portrait (≤ 0.59 is the same person), a longer face by eye. On the
 * live bench (HANDOFF/plans/ELEMENTS-CALIB.md) the SAME still and stored prompt, with her pictures handed over as
 * @Element1 and the one identity sentence changed, read 0.40 0.39 0.45 0.42 — no new grins, no lens stares, her white
 * cardigan and blue scrubs held, the line said word for word — at the same price ($0.14 a second with sound on fal's
 * O3 pro reference endpoint, as on its image-to-video; standard $0.112). Frame 0 is still the still: a borderline still
 * stays borderline, so the still's own face work stands; elements fix the drift INSIDE a take.
 *
 * What is decided here, and only here (no imports but the prompt cap — the page, the server and a test read it):
 *   - WHO HAS ELEMENTS: ELEMENT_CAST_IDS, each with public/cast-elements/<id>/{front,q-left,q-right,profile}.jpg (1024 px,
 *     calm, mouth closed, grey backdrop — drawn once from the portrait with the Cast section's 3D turn as the angle guide)
 *     and voice.mp3 (10–15 s, for Kling's create-voice). tests/take-elements.test.ts holds every listed id to its 5 files.
 *   - WHO IS AN ACTOR OF OURS: by the PORTRAIT they were cast with (/avatars/<id>_<n>.jpg) — the rule castSampleByFace
 *     already calls "the surest sign of who a cast member is". A shop's own presenter, a monster or creature, and every
 *     cartoon, drawn (anime) or sung film: never elements — their takes are asked exactly as today.
 *   - WHO IS IN A TAKE: a cast member whose NAME (whole word, any case) is in the take's prompt; at most 3 (Kling's limit
 *     with a start frame: "a maximum of 3 element are supported"), in the order the prompt first names them. Never a name
 *     only SAID in the line ("JAMAL, wake up." is VALENTINA's single, not his), and in a shot whose own words say ONE person
 *     is in it — a single, a silent close-up, a line in a one-person place — only that person: Kling's guide, "The elements
 *     must appear in the reference frames", and an element that is not there can be painted in. Never a shot whose people
 *     are seen FROM BEHIND (the reveal and the sighting from behind, the move away down the corridor, the sighting turned to
 *     the door ahead), nor the listener whose back is to us over the shoulder (the take is told by its film — the server
 *     part): the bench measured faced takes only, and a frontal picture handed for a back is the eleventh film's fault
 *     again — heads twisted round to the lens. Every design read of the build left them out the same way.
 *   - WHAT THE TAKE IS TOLD: the identity sentence ("Keep EVERYONE … EXACTLY as in the starting image — identical faces, …
 *     Do NOT morph, age or redraw anyone.", and every other builder's — IDENTITY_SENTENCES) becomes the calibrated mapping
 *     sentence; none found, the mapping sentence leads the prompt. Over Kling's 2,500 characters: no elements — the take is
 *     made today's way (never clamped: the cut would fall on the camera and no-text rules).
 *   - A BOUND VOICE: Kling's guide, "If you choose a subject with a pre-bound voice tone, it's not recommended to set the
 *     tone again in the prompt" — that actor's voice sentence ("NAME's voice, the SAME in every shot: …") is taken out, and
 *     only for an element that carries a voice id. Never for a cast member the maker gave a voice of their OWN — their
 *     clone, a voice they locked, a creature's (`ownVoice`, film-dialogue.server.ts → castVoiceOf's rule): their singles
 *     are re-voiced into it, and a two-shot in the stock voice would give one character two voices in one film.
 * ACTED_ELEMENTS=off: nothing here is asked; every request and prompt is today's, byte for byte. */
import { KLING_PROMPT_MAX } from "./clip-prompt.ts";
import type { FalElement } from "./fal-video-body.ts";

/** THE STOCK ACTORS WHO HAVE ELEMENTS — each one's five files are on disk (tests/take-elements.test.ts): the bench's five
 *  first (VALENTINA's and JAMAL's measured there), then the rest of the live cast as their sets were drawn, 2026-12-06 (every
 *  voice 8.5–14.9 s, inside create-voice's 5–30). An actor whose files are not there is not listed — never handed to Kling
 *  half-made. (JAMAL is played by `tunde`: the id is the portrait's, never the role's.) */
export const ELEMENT_CAST_IDS: readonly string[] = [
  "valentina", "tunde", "mei", "omar", "raj",
  "aditi", "andres", "cole", "desmond", "esther", "fatima", "hana", "ingrid", "isla", "keiko", "lin", "marquis", "ravi", "rosa",
];
/** Each actor's element files, under public/cast-elements/<id>/: the frontal picture, three angles, the voice sample. */
export const ELEMENT_PICTURES = { front: "front.jpg", refs: ["q-left.jpg", "q-right.jpg", "profile.jpg"] } as const;
/** A figure whose face is small in all four full-body pictures gets a FACE close-up in place of its profile (round 24, 2026-12-18:
 *  Lullaby's black eyes and painted smile were lost in the lunge). A new file name — the pictures are served immutable. */
export const ELEMENT_REF_OVERRIDES: Readonly<Record<string, readonly string[]>> = { lullaby: ["q-left.jpg", "q-right.jpg", "face.jpg"] };
export const elementRefsFor = (id: string): readonly string[] => ELEMENT_REF_OVERRIDES[id] || ELEMENT_PICTURES.refs;
export const ELEMENT_VOICE_FILE = "voice.mp3";
export const ELEMENT_FILES: readonly string[] = [ELEMENT_PICTURES.front, ...ELEMENT_PICTURES.refs, ELEMENT_VOICE_FILE];
/* CREATURES, LEGENDS AND A SHOP'S OWN AVATARS AS ELEMENTS (2026-12-14 — the owner: "get custom creatures and avatars on
 * there. all systems available"). Their four pictures are not drawn: the FRONT is the portrait they were cast with (face and
 * costume), the three angles are frames of their measured 3D turnaround (presenter-kits — whole body, cut out), laid on the
 * actors' grey backdrop at the actors' size. For a creature the whole body and costume is what holds it (The Keeper is a
 * robe, a hood and two bony hands, not a face), and the turnaround is exactly that. No voice: one that speaks in a voice the
 * maker chose (a creature's character voice, a shop's clone) stays on today's path (lean-scenes.ts → leanCastOf). Built by
 * scripts/build-figure-elements.ts for the stock ones (committed assets), at first use for a shop's own (element-sets.server.ts). */
/** The stock creatures and legends whose four pictures are on disk (tests/figure-elements-1214.test.ts). */
export const ELEMENT_FIGURE_IDS: readonly string[] = [
  "howl", "mary", "keeper", "lullaby", "neighbour", "crook", "grey", "ash", "santa", "bunny", "bigfoot", "mothman", "krampus", "count",
];
/** …their four pictures: an actor's element files without the voice. */
export const FIGURE_ELEMENT_FILES: readonly string[] = [ELEMENT_PICTURES.front, ...ELEMENT_PICTURES.refs];
/** Which turnaround frame each angle is — the three-quarter view each side and the profile. */
export const TURN_ANGLES: ReadonlyArray<readonly [string, number]> = [["q-left.jpg", 45], ["q-right.jpg", 315], ["profile.jpg", 90]];
/** Of n frames to a full turn, the frame at this many degrees from the front. */
export const turnFrameAt = (n: number, degrees: number): number => {
  const total = Math.max(0, Math.floor(Number(n) || 0));
  if (!total) return 0;
  return Math.round((total * ((((degrees % 360) + 360) % 360))) / 360) % total;
};
/** Turnaround frame k's file name ("s08.webp"), as presenter-kit-core.ts writes them. */
export const turnFrameName = (k: number): string => `s${String(k).padStart(2, "0")}.webp`;
/** The element pictures' size: the actors' (front.jpg is 1024 × 1272). */
export const ELEMENT_W = 1024;
export const ELEMENT_H = 1272;
/** ffmpeg's arguments for one element picture: the portrait, filled to the size; a cut-out turnaround frame, on the grey. */
export function elementPictureArgs(src: string, out: string, kind: "portrait" | "turn"): string[] {
  if (kind === "portrait") return ["-y", "-v", "error", "-i", src, "-vf", `scale=${ELEMENT_W}:${ELEMENT_H}:force_original_aspect_ratio=increase,crop=${ELEMENT_W}:${ELEMENT_H},format=yuvj420p`, "-frames:v", "1", "-q:v", "2", out];
  return ["-y", "-v", "error", "-i", src, "-filter_complex", `color=c=0x7f7f7f:s=${ELEMENT_W}x${ELEMENT_H}[bg];[0]scale=-2:${ELEMENT_H - 72}[f];[bg][f]overlay=(W-w)/2:(H-h)/2:format=auto,format=yuvj420p`, "-frames:v", "1", "-q:v", "2", out];
}

/* A MAKER'S OWN AVATAR AS AN ELEMENT (2026-12-14, LEAN_CUSTOM — lean-scenes.ts → leanCastOf). The same four pictures as a
 * stock figure's: its portrait in front, and three frames of its OWN turnaround (/renders/kit<rowId>-sNN.webp, the full-body
 * turn its creation paid for) on the grey backdrop. Built for $0 by our own ffmpeg the first time a film needs it — never
 * at Register — and kept under /renders by its row and the turnaround's updatedAt, so a rebuilt turn makes a new set. */
export const ownElementName = (rowId: string, stamp: number, file: string): string =>
  `el-${String(rowId || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 40)}-${Math.max(0, Math.round(Number(stamp) || 0))}-${file}`;
export type OwnFigureRow = { status: string; spins: ReadonlyArray<{ look: number; state: string; frames: number }> };
/** Has this avatar a turnaround to build its set from? (The page's own hall figure — web.film.tsx → ownFigure — reads the
 *  same: a ready avatar, a ready first-outfit turn, OWN_FIGURES not off.) */
export const ownFigureReady = (c: OwnFigureRow | null | undefined, env: Record<string, string | undefined> = {}): boolean =>
  String(env.OWN_FIGURES || "").trim().toLowerCase() !== "off" && !!c && c.status === "ready" && c.spins.some((s) => s.look === 0 && s.state === "ready" && s.frames > 0);
/** The turnaround frame one of its three references is cut from, as /renders names it. */
export const ownTurnFrame = (rowId: string, n: number, degrees: number): string => `kit${rowId}-${turnFrameName(turnFrameAt(n, degrees))}`;

/** The version on every element address: the site serves /public files under an immutable cache, so a redrawn set is
 *  fetched again only under a new ?v= (the favicon lesson). */
export const ELEMENTS_V = 1;
/** Kling 3.0 Omni with a first frame: "a maximum of 3 element are supported". */
export const ELEMENTS_MAX = 3;
/** fal's Omni REFERENCE endpoints — the same Kling 3.0 Omni model as the takes' image-to-video, in the mode that takes
 *  elements (fal's image-to-video schema has no such field). Same price per second as the image-to-video tier. */
export const FAL_OMNI_REF = "fal-ai/kling-video/o3/pro/reference-to-video";
export const FAL_OMNI_REF_STD = "fal-ai/kling-video/o3/standard/reference-to-video";
/** Kling voice ids already made from public/cast-elements/<id>/voice.mp3 by fal's create-voice on the production key,
 *  2026-12-06 ($0.007 each; no expiry is documented). A voice made later is kept in the database (take-elements.server.ts). */
export const KNOWN_KLING_VOICES: Readonly<Record<string, string>> = { valentina: "958076419534371472", tunde: "958081200487287468" };

const off = (v: unknown): boolean => String(v ?? "").trim().toLowerCase() === "off";
/** The switch: ACTED_ELEMENTS=off hands no actor to Kling — every take is asked exactly as before. */
export const actedElementsOn = (env: Record<string, string | undefined> = process.env): boolean => !off(env.ACTED_ELEMENTS);
/** …and ACTED_ELEMENT_VOICES=off hands the pictures without the bound voice (the voice sentence is then kept). */
export const elementVoicesOn = (env: Record<string, string | undefined> = process.env): boolean => !off(env.ACTED_ELEMENT_VOICES);

/** A stock actor's id, by the PORTRAIT they were cast with ("/avatars/tunde_0.jpg?v=3" → "tunde") — the same rule as
 *  cast-voice-sample.ts → castSampleByFace. "" for anything else: an upload, a drawn portrait, a /renders picture. */
export function stockIdOfFace(faceUrl: string | null | undefined): string {
  const m = /\/avatars\/([a-z0-9-]{1,40})_\d+\.(?:jpe?g|png|webp)(?:[?#].*)?$/i.exec(String(faceUrl || ""));
  return m ? m[1].toLowerCase() : "";
}

/** Where fal fetches an actor's element file: `${base}/cast-elements/<id>/<file>?v=1`, base = the site's own address
 *  (SHOPIFY_APP_URL, no trailing slash — as every seed the takes are handed). */
export const elementFileUrl = (base: string, id: string, file: string): string => `${String(base || "").replace(/\/$/, "")}/cast-elements/${id}/${file}?v=${ELEMENTS_V}`;

/** A RE-RECORDED VOICE SAMPLE (2026-12-06 — the owner: "its still kind of flat"). A Kling clone copies the reading it was
 *  made from, and some samples were read flat (OMAR's spans 4 semitones; lively speech 8+). An actor whose voice.mp3 was
 *  recorded again gets a number here: their sample's address carries it (`&s=<n>`, past the immutable cache), and a Kling
 *  voice kept from an older sample — the database row, or KNOWN_KLING_VOICES — is passed over and made again from the new
 *  one (take-elements.server.ts → klingVoiceFor). No number: as before. */
export const VOICE_SAMPLE_V: Readonly<Record<string, number>> = {
  // OMAR (2026-12-06): his sample spanned 4.0 semitones — the flattest of the 19 — and his clone read 4.4 on a film's line.
  // Now Kling 4's OWN reading of him (16 s, five feelings, 18.4 st), cloned: bound in two calls it held 7–19 st and the same
  // register. The owner: "that voice sounds good… we proceed with Omar but not anyone else".
  omar: 2,
};
export const voiceSampleUrl = (base: string, id: string): string => `${elementFileUrl(base, id, ELEMENT_VOICE_FILE)}${VOICE_SAMPLE_V[id] ? `&s=${VOICE_SAMPLE_V[id]}` : ""}`;
/** Was a kept voice made from the actor's CURRENT sample? */
export const voiceFromCurrentSample = (id: string, src: string): boolean => !VOICE_SAMPLE_V[id] || new RegExp(`[?&]s=${VOICE_SAMPLE_V[id]}(?:&|$)`).test(String(src || ""));

/** ONE ACTOR AS AN ELEMENT (fal's KlingV3ComboElementInput — fal-video-body.ts → FalElement): the frontal picture and its
 *  three angles; `voiceId` only when a Kling voice was made for them. */
export type TakeElement = FalElement;
export function elementOf(base: string, id: string, voiceId?: string): TakeElement {
  return {
    frontalImage: elementFileUrl(base, id, ELEMENT_PICTURES.front),
    referenceImages: elementRefsFor(id).map((f) => elementFileUrl(base, id, f)),
    ...(voiceId ? { voiceId } : {}),
  };
}

/** A FILM'S ACTORS WHO CAN BE ELEMENTS: name → stock id, for the film's whole run. `ownVoice`: the maker gave this one a
 *  voice of their own (castVoiceOf's rule, or a creature's) — handed over with their pictures, never with the stock voice. */
export type TakeCastMember = { name: string; id: string; ownVoice?: true };
export type TakeCast = { cast: ReadonlyArray<TakeCastMember>; aspect: "9:16" | "16:9" | "1:1" };
type CastIn = { name?: string | null; faceUrl?: string | null; kind?: string | null; role?: string | null; ownVoice?: boolean | null } | null | undefined;
/** Who of a film's cast is handed to Kling — null when nobody is (then a take is asked exactly as today):
 *  the switch off; a cartoon, drawn or sung film; or nobody cast by a stock portrait that has elements. Never a creature or
 *  a monster (kind), never the film's thing (role "threat"), never a shop's own presenter (no stock portrait). */
export function takeCastOf(o: { cast: ReadonlyArray<CastIn> | null | undefined; drawn?: boolean; cartoon?: boolean; sing?: boolean; aspect?: string | null }, env: Record<string, string | undefined> = process.env): TakeCast | null {
  if (!actedElementsOn(env) || o.drawn || o.cartoon || o.sing) return null;
  const cast: TakeCastMember[] = [];
  for (const c of o.cast || []) {
    const name = String(c?.name || "").replace(/\s+/g, " ").trim();
    const id = stockIdOfFace(c?.faceUrl);
    // (A STOCK CREATURE IS SENT TOO — live 2026-12-17: 'Nobody Called Four' named The Keeper but handed Kling only JAMAL, and Kling
    //  invented a skeleton in plastic sheeting. A creature with its four pictures on disk goes as an element of pictures only:
    //  no voice is bound to it.)
    const figure = !!id && ELEMENT_FIGURE_IDS.includes(id) && (c?.kind === "monster" || c?.role === "threat");
    if (!name || !id || c?.kind === "cartoon" || (!figure && (!ELEMENT_CAST_IDS.includes(id) || c?.kind === "monster" || c?.role === "threat"))) continue;
    if (!cast.some((x) => nameToken(x.name) === nameToken(name))) cast.push({ name, id, ...(c?.ownVoice || figure ? { ownVoice: true as const } : {}) });
  }
  const aspect = o.aspect === "16:9" || o.aspect === "1:1" ? o.aspect : "9:16";
  return cast.length ? { cast, aspect } : null;
}

/** The word a name is matched by — its first word that is not "the", as the engine matches names (character-prompts.ts →
 *  nameTok): the page's "Valentina" is the script's VALENTINA. */
export function nameToken(name: string | null | undefined): string {
  const w = String(name || "").toLowerCase().split(/[\s,]+/).map((x) => x.replace(/[^\p{L}\p{N}'’-]/gu, "")).filter(Boolean);
  return w.find((x) => x !== "the") || w[0] || "";
}
const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (tok: string, flags = "iu"): RegExp => new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRe(tok)}(?![\\p{L}\\p{N}_])`, flags);

/** A SHOT WHOSE OWN WORDS SAY NOBODY IS IN IT — an insert (acted-grammar.ts → insertRules: "NOBODY comes into the frame: no
 *  face, no figure…"). A name in such a prompt is whose THING it is ("VALENTINA's phone"), not who is seen: handed her
 *  pictures, Kling would put her in the shot. */
const NOBODY_IN_IT = /NOBODY comes into the frame: no face, no figure/;

/** WHAT IS SAID IS NOT WHO IS SEEN: the prompt with every quoted span — the spoken line — blanked to spaces of its length
 *  (so where a name stands, and so the order names come in, is unchanged). "JAMAL, wake up. Please." is VALENTINA's line
 *  in VALENTINA's single: the review's probe of soloTalk handed JAMAL's pictures and his bound voice to a shot he is not in. */
export const spokenOut = (prompt: string): string => String(prompt || "").replace(/"[^"]*"|“[^”]*”/g, (q) => " ".repeat(q.length));

/** A SHOT WHOSE OWN WORDS SAY ONE PERSON IS IN IT — acted-staging.ts → soloTalk ("ONLY ONE person is in this shot — X —"),
 *  acted-grammar.ts → FILM_SOLO_LOOK / FILM_SOLO_LOOK_TIGHT / reactRules / moveRules ("ONE person only"), the silent shot in
 *  a one-person place ("ONE person only — X:"), acted-staging.ts → SOLO_LOOK ("ONE character only"). Its scene words may
 *  name the other one (acted-staging.ts → soloShot: "Omar runs his thumb along the sword while Mei folds the cloth" is
 *  Omar's single; a silent close-up's "What we watch: she hears JAMAL's footsteps"); the other one is not in the frame. */
const ONE_PERSON = /\bONLY ONE person is in this shot\b|\bONE (?:person|character) only\b/;
/** …and who that one is, as each builder names them (the first that says it). */
const ONE_NAMED: readonly RegExp[] = [
  /ONLY ONE person is in this shot — ([^—"]{1,60}?) — /,
  /ONE person only — ([^:—"]{1,60}?): nobody else/,
  /held on ([^.—"]{1,60}?)'s face/,
  /Keep ([^.—"]{1,60}?) (?:and the place )?EXACTLY as in the starting image — the same /,
];
/** null: not a one-person shot. "": one, its words never name them (the first cast name found is that one). Else the
 *  name as the prompt writes it. Read with the spoken words blanked. */
export function onePersonOf(prompt: string): string | null {
  const p = spokenOut(prompt);
  if (!ONE_PERSON.test(p)) return null;
  for (const re of ONE_NAMED) { const m = re.exec(p); if (m) return m[1].trim(); }
  return "";
}

/** A SHOT WHOSE PEOPLE ARE SEEN FROM BEHIND — no elements in it. Its builders' own words: acted-picture.ts → TOWARD_STAY
 *  ("…in the foreground, seen from behind, frozen, facing it — neither turns to the camera": the reveal and the sighting drawn
 *  from behind the two — the twelfth film's shot 13, and the eleventh's), acted-grammar.ts → moveRules ("walks away from the
 *  camera"), acted-staging.ts → sightAheadStay ("turned to that doorway, the side of X's face in view": the two turned to the
 *  door ahead, a back and a profile) — and a writer's scene that says the same of somebody ("the backs of their heads"). The
 *  bench (ELEMENTS-CALIB.md) measured two FACED takes and nothing else; a frontal picture handed to Kling for a figure seen
 *  from behind invites it to turn them round — the eleventh film's heads twisted to the lens. Until a benched take of each
 *  kind has been looked at, such a take is made exactly as today. */
const FROM_BEHIND: readonly RegExp[] = [/\bseen from behind\b/i, /\baway from the camera\b/i, /\bturned to that doorway\b/i, /\bbacks? of (?:the|their|his|her) heads?\b/i];
export const seenFromBehind = (prompt: string): boolean => { const p = spokenOut(prompt); return FROM_BEHIND.some((re) => re.test(p)); };

export type InTake = { name: string; id: string; said: string; ownVoice?: true };
/** WHO IS IN THIS TAKE: each cast member whose name the prompt says (whole word, any case) OUTSIDE its spoken words, as the
 *  prompt writes it, in the order it first names them — at most ELEMENTS_MAX; in a one-person shot, that one only (a name
 *  that is not one of ours: nobody). [] for a shot that says nobody is in it, or whose people are seen from behind.
 *  `leaveOut`: names the film knows are no face here (the listener over the shoulder — take-elements.server.ts).
 *  `only`: names a re-roll's original take was made with (its record — elementsNoteNames). */
export function inTake(prompt: string, cast: TakeCast["cast"], o: { leaveOut?: ReadonlyArray<string> | null; only?: ReadonlyArray<string> | null } = {}): InTake[] {
  const p = String(prompt || "");
  if (NOBODY_IN_IT.test(p)) return [];
  const seen = spokenOut(p);
  if (FROM_BEHIND.some((re) => re.test(seen))) return [];
  const toks = (xs: ReadonlyArray<string> | null | undefined): Set<string> => new Set((xs || []).map((x) => nameToken(x)).filter(Boolean));
  const out = toks(o.leaveOut);
  const only = o.only ? toks(o.only) : null;
  const one = onePersonOf(p);
  const oneTok = one ? nameToken(one) : "";
  const hits: Array<InTake & { at: number }> = [];
  for (const c of cast) {
    const tok = nameToken(c.name);
    if (!tok || out.has(tok) || (only && !only.has(tok)) || (oneTok && tok !== oneTok)) continue;
    // (12-17 — the owner's Christmas-basement film: "a soft hum of a lullaby" put the creature LULLABY on the stairs at 0:29. A
    //  name that is also a word — Lullaby, Grey, Ash, Mary — is a NAME only written as one: capitalised, and not after "a/an/the")
    const re = new RegExp(wordRe(tok).source, wordRe(tok).flags.includes("g") ? wordRe(tok).flags : `${wordRe(tok).flags}g`);
    let m: RegExpExecArray | null = null;
    for (let x = re.exec(seen); x; x = re.exec(seen)) {
      if (asName(seen, x.index, x[0], c.name)) { m = x; break; }
      if (x[0].length === 0) re.lastIndex++;
    }
    if (m && !hits.some((h) => h.id === c.id)) hits.push({ name: c.name, id: c.id, said: m[0], at: m.index, ...(c.ownVoice ? { ownVoice: true as const } : {}) });
  }
  return hits.sort((a, b) => a.at - b.at).slice(0, one === null ? ELEMENTS_MAX : 1).map(({ at: _at, ...w }) => w);
}

/** THE SENTENCE THE TAKE IS TOLD WHO IS WHO — the calibrated one, word for word for two ("VALENTINA is @Element1 and JAMAL
 *  is @Element2: their faces, hair and skin exactly as in their pictures, the same in every frame; clothing, lighting and
 *  place as in the starting image. Do NOT morph, age or redraw anyone."): the FACE from the pictures, the CLOTHES and the
 *  place from the still (the elements' plain tops did not pull the costume on the bench). No quotation mark.
 *  `partial` — somebody else in the frame is NOT handed over (the listener's back over the shoulder): "everyone else" is
 *  kept as in the starting image too, since the sentence replaced said so of everybody (ELEMENTS-DESIGN C4's wording — not
 *  yet benched). */
export function elementsSentence(names: ReadonlyArray<string>, partial = false): string {
  const n = names.map((x) => String(x || "").replace(/["“”]/g, "").trim()).filter(Boolean).slice(0, ELEMENTS_MAX);
  if (!n.length) return "";
  const is = n.map((x, k) => `${x} is @Element${k + 1}`);
  const who = is.length === 1 ? is[0] : `${is.slice(0, -1).join(", ")} and ${is[is.length - 1]}`;
  const faces = n.length === 1 ? "their face, hair and skin" : "their faces, hair and skin";
  return `${who}: ${faces} exactly as in their pictures, the same in every frame; ${partial ? "everyone else, " : ""}clothing, lighting and place as in the starting image. Do NOT morph, age or redraw anyone.`;
}

/** EVERY SENTENCE A TAKE IS TOLD ABOUT WHO PEOPLE ARE "as in the starting image" — the builders, as of 2026-12-06:
 *   clip-prompt.ts → clipRules: look, lookTight, lookShort (photographed, spoken or sung) — and acted-grammar.ts → aliveRules,
 *     which leads the same notes with "As in the starting image —";
 *   acted-grammar.ts → FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT (a photographed single, a one-person place);
 *   acted-grammar.ts → reactRules (a silent close-up) and moveRules (a move, from behind);
 *   acted-staging.ts → SOLO_LOOK, SOLO_LOOK_TIGHT (what a photographed single is told with ACTED_GRAMMAR=off).
 *  `keep` is what of the matched words stays after the mapping sentence (lookShort's "no new objects"). */
export const IDENTITY_SENTENCES: ReadonlyArray<{ re: RegExp; keep?: string }> = [
  { re: /(?:Keep EVERYONE and the setting EXACTLY as|As) in the starting image — identical faces, [\s\S]{0,400}?Do NOT morph, age or redraw anyone\./ },
  { re: /(?:Keep EVERYONE and the setting EXACTLY as|As) in the starting image — same faces, hair, facial hair, skin tone, clothing, lighting and (?:place|background), never morphing, aging or changing\./ },
  { re: /(?:Keep everyone and the setting EXACTLY as|As) in the starting image — same faces, hair, facial hair, clothing and background; no morphing, no new objects/, keep: " No new objects" },
  { re: /Keep the person's face, hair and clothes, and the place and its light, EXACTLY as in the starting image — never morphing, ageing or redrawn\./ },
  { re: /Keep the person's face, hair and clothes, and the place, EXACTLY as in the starting image — never morphing\./ },
  { re: /Keep [^.—]{1,60}? EXACTLY as in the starting image — the same face, hair and skin, the same light; never morphing, ageing or redrawn\./ },
  { re: /Keep [^.—]{1,60}? and the place EXACTLY as in the starting image — the same hair, clothes and build, the same light; never morphing or redrawn\./ },
  { re: /Keep the character and the setting EXACTLY as in the starting image — the identical design, face, hair, colours and outfit, the same place and light; never morphing or redrawn\./ },
  { re: /Keep the character and the setting EXACTLY as in the starting image — same design, colours, outfit and place, never morphing\./ },
];

/** THE TAKE'S PROMPT WITH ITS ELEMENTS NAMED: the first identity sentence becomes the mapping sentence (any later one is
 *  taken out — it would say the faces come from the still); none, the mapping sentence leads. `null` when that is over
 *  `max` (Kling's 2,500): the take is then made today's way — never clamped. */
export function bindElements(prompt: string, names: ReadonlyArray<string>, max: number = KLING_PROMPT_MAX, partial = false): string | null {
  const said = elementsSentence(names, partial);
  const p = String(prompt || "").trim();
  if (!said || !p) return null;
  // (every identity sentence, wherever it is: the FIRST in the prompt is the one that names the elements; the rest of the
  //  prompt — the line, the camera and sound rules — is left character for character)
  const found: Array<{ at: number; end: number; keep: string }> = [];
  for (const { re, keep } of IDENTITY_SENTENCES) {
    const g = new RegExp(re.source, `${re.flags.replace("g", "")}g`);
    for (let m = g.exec(p); m; m = g.exec(p)) found.push({ at: m.index, end: m.index + m[0].length, keep: keep || "" });
  }
  found.sort((a, b) => a.at - b.at);
  let out = "";
  let from = 0;
  let bound = false;
  for (const f of found) {
    if (f.at < from) continue;
    if (!bound) out += p.slice(from, f.at) + said + f.keep;
    // (a later one is taken out whole, with the space before it; what it kept is said as its own words)
    else out += p.slice(from, f.at).replace(/ $/, "") + (f.keep ? ` ${f.keep.trim()}` : "");
    bound = true;
    from = f.end;
  }
  out = bound ? out + p.slice(from) : `${said} ${p}`;
  return out.length <= max ? out : null;
}

/** A BOUND VOICE IS NOT DESCRIBED AGAIN: `name`'s voice sentence — acted-grammar.ts → voiceSentence, " NAME's voice, the SAME
 *  in every shot: …." (and voicePlain's horror form of it), or the older " NAME's voice is …; keep this exact voice in every
 *  shot." (film-dialogue.server.ts → voiceDescFor) — out of the prompt. Anything else is left as it came. */
export function voiceSentenceOut(prompt: string, name: string): string {
  const tok = nameToken(name);
  if (!tok) return prompt;
  const n = escapeRe(tok);
  // (each with the space before it — the rest of the prompt is left character for character)
  return String(prompt || "")
    .replace(new RegExp(`\\s*(?<![\\p{L}\\p{N}_])${n}'s voice, the SAME in every shot: [^.]*\\.`, "giu"), "")
    .replace(new RegExp(`\\s*(?<![\\p{L}\\p{N}_])${n}'s voice is [^.;]*; keep this exact voice in every shot\\.`, "giu"), "")
    .trim();
}

/** The reference endpoint a take with elements is asked on, by the host it would have been made on: fal's pro tier → its
 *  pro reference endpoint, fal standard → standard. Replicate (and anything else): "" — no elements there. */
export function elementsModelFor(host: string | null | undefined): string {
  return host === "fal" ? FAL_OMNI_REF : host === "fal-std" ? FAL_OMNI_REF_STD : "";
}

/** THE SHOT'S OWN RECORD OF IT (its `look`, key "elements" — acted-picture.ts → shotLookWith, at most 200 characters): who
 *  was handed over, then what came of it — "VALENTINA, JAMAL · made with elements, fal O3 pro reference · voice bound:
 *  VALENTINA", "… · fell back to today's take: <why>", "… · not asked: over 2,500 characters with the names in". The owner's
 *  reviews read a piece's own record (?shots=), whose stored prompt is the one BEFORE the names were bound: without this an
 *  element take and today's take could be told apart only on the server's log. A re-roll hands over the same people. */
export const elementsNote = (names: ReadonlyArray<string>, outcome: string): string => `${names.join(", ")} · ${String(outcome || "").replace(/\s+/g, " ").trim()}`.slice(0, 200);
/** …and the names read back off it ([] for no record, or one that names nobody). */
export function elementsNoteNames(note: unknown): string[] {
  if (typeof note !== "string" || !note.includes(" · ")) return [];
  return note.split(" · ")[0].split(", ").map((x) => x.trim()).filter(Boolean).slice(0, ELEMENTS_MAX);
}

/** IS THIS A NAME, OR JUST THE WORD? (12-17 — "a soft hum of a lullaby" put the creature LULLABY on the stairs, twice, on both
 *  engines.) A cast name that is also a word (Lullaby, Grey, Ash, Mary…) is the person only when it is written as a name:
 *  capitalised, and not straight after "a / an / the / of a / some". `at` is where the match starts in `text`. */
export function asName(text: string, at: number, matched: string, name?: string): boolean {
  // (only a one-word name written like a name — "Lullaby", "Grey": a role the writer cast — "THE CLIENT", "the client" — and an
  //  all-caps name are matched as before)
  if (name !== undefined && !/^\p{Lu}[\p{Ll}\p{M}'-]+$/u.test(name.trim())) return true;
  // (…"THE KEEPER", "The Keeper": a capitalised "The" or an all-caps name is the NAME — round 14: the lowercase-article rule
  //  dropped The Keeper from every call, so Kling never had his pictures)
  if (!/\p{Lu}/u.test(matched)) return false;
  if (matched === matched.toUpperCase() && matched.length > 1) return true;
  return !/\b(?:a|an|the|of a|some)\s+$/.test(text.slice(Math.max(0, at - 8), at));
}
