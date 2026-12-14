/* THE POSE IS THE WORDS', NEVER THE PORTRAIT'S (2026-12-13 — the POV "The Corridor Turn": the idea said she "stands at the
 * corridor's end, BACK TO CAMERA, facing the wall … at about 6 seconds she snaps her head around"; the still drew her
 * FACING the camera — the portrait's frontal pose — so there was nothing to turn from and the beat never happened).
 * When the words put somebody cast in the picture from the first frame, how they stand, sit, lie or face is said to the
 * picture model in the words' own phrases, and the portrait gives WHO they are only. General: back to the camera,
 * seated, lying, crouched, far away, half behind something. A back view hides the face ON PURPOSE: the looks after the
 * draw ask only that the outline reads, and the likeness look (a face match) is not made. */

/** STANDING, UNMISSABLE (2026-12-13, "Hallway Light": "already stands facing the camera" was drawn SITTING on the carpet in
 *  both draws, twice in a row): positive and concrete, and the negative named */
export const STANDING_SAYS = "STANDING UPRIGHT ON THEIR OWN FEET AT FULL HEIGHT — legs straight, feet flat on the floor, the head as high as a standing adult's, well above a door handle; NOT sitting, NOT kneeling, NOT crouching, NOT lying, never down on the floor; no chair, no stool, no seat, nothing to sit on anywhere near them";

/** the kinds of pose the words can name, each with what the picture model is told it means */
const POSES: ReadonlyArray<{ kind: string; re: RegExp; says: string; hidesFace?: true }> = [
  { kind: "back", hidesFace: true, re: /\b(?:back (?:turned )?(?:is )?(?:to|toward|towards) (?:the |us|the viewer|the lens)\w*|(?:with|her|his|their|its) back (?:turned |to )|back to (?:the )?camera|seen from behind|from behind|facing (?:the |a )?(?:wall|corner|away|the window|the door)\b|faces (?:the |a )?(?:wall|corner)|facing away|turned away|looking away from (?:the )?camera)/i,
    says: "seen FROM BEHIND: the back of the head, the shoulder blades and the heels toward the camera, the face NOT visible, facing away (as the words say)" },
  // (2026-12-13, "The Hallway Light (2)": "she stands at the far end" was drawn SITTING on the floor — "far" was the only
  //  kind read, so nothing said or asked STANDING)
  { kind: "standing", re: /\b(?:stands?|standing|stood|upright|on (?:her|his|their|its) feet)\b/i, says: STANDING_SAYS },
  { kind: "facing", re: /\b(?:fac(?:es|ing) (?:the |us|the viewer)?\s?(?:camera|lens|viewer|us)\b|(?:looks?|looking|stares?|staring) (?:straight |right )?(?:at|into) (?:the )?(?:camera|lens)|toward(?:s)? the camera)/i, says: "FACING the camera, the face toward the lens, as the words say" },
  { kind: "seated", re: /\b(?:sits?|sitting|seated|sat)\b/i, says: "SITTING, as the words say — never standing" },
  { kind: "lying", re: /\b(?:lies|lying|laid|lay) (?:on|in|across|face|flat|curled|still)\b|\blying down\b/i, says: "LYING, as the words say — never standing" },
  { kind: "crouched", re: /\b(?:crouch\w*|squat\w*|hunch\w*|kneel\w*|knelt|curled up|on (?:all fours|hands and knees))\b/i, says: "CROUCHED LOW, as the words say — never standing upright" },
  { kind: "far", re: /\b(?:at the (?:far )?end of|the far end|far (?:down|away|off)|in the distance|distant|small in the (?:frame|picture))\b/i, says: "FAR from the camera, small in the picture, where the words put them — never close" },
  { kind: "half", re: /\b(?:half[- ](?:behind|hidden|in shadow|out of)|partly (?:behind|hidden)|peek\w* (?:out )?(?:from|around|round))/i, says: "HALF HIDDEN behind what the words name — only part of them shows" },
];

export type FigurePose = { kinds: string[]; words: string; hidesFace: boolean };

/** The clauses of `text` that hold a pose (verbatim), at most three, and what they mean. null: the words name none. */
export function figurePoseOf(...texts: ReadonlyArray<unknown>): FigurePose | null {
  // (a clause ends at a stop, a dash, or a joint into what happens LATER — ", and at about 6 seconds she turns": the turn
  //  is not how they are in the first frame)
  // (…and what comes AFTER "then", "until", "at N seconds" or ", and she turns" is later — never the first frame: cut off
  //  — 2026-12-13, "stands" is a pose now, and "sits on the bed, then stands up" must stay seated)
  const firstFrame = (t: unknown) => { const s = String(t ?? "").replace(/\s+/g, " "); const m = LATER.exec(s); return m ? s.slice(0, m.index) : s; };
  const clauses = texts.flatMap((t) => firstFrame(t).split(/(?<=[.;!?])\s+|\s+—\s+|,?\s+(?:and |, )?(?:when|before|after)\b/i)).map((c) => (c || "").trim()).filter(Boolean);
  const kinds: string[] = [], said: string[] = [];
  let hidesFace = false;
  for (const p of POSES) {
    const c = clauses.find((x) => p.re.test(x));
    if (!c) continue;
    // ("from behind the door" is a half-hidden figure, not a back view)
    if (p.kind === "back" && /\bfrom behind (?:the|a)\b/i.test(c) && !/\bback\b|facing|turned away/i.test(c)) continue;
    kinds.push(p.kind);
    if (p.hidesFace) hidesFace = true;
    const bare = c.replace(/[.;!?,]+$/, "");
    if (!said.includes(bare)) said.push(bare);
  }
  if (!kinds.length) return null;
  // ("standing" gives way to a more particular body — "stands, then crouches" is split above; "kneeling upright" is crouched)
  if (kinds.includes("standing") && kinds.some((k) => BODY.includes(k) && k !== "standing")) kinds.splice(kinds.indexOf("standing"), 1);
  if (kinds.includes("back") && kinds.includes("facing")) kinds.splice(kinds.indexOf("facing"), 1);
  return { kinds, words: said.slice(0, 3).join("; ").slice(0, 300), hidesFace };
}

/** where the first frame ends in the words: what follows happens later */
const LATER = /,?\s+(?:and |, )?(?:then|until|at (?:about |around )?\d+(?:\.\d+)? seconds?)\b|,\s+and\s+(?=(?:she|he|it|they)\s+(?:slowly |suddenly )?(?:turns?|walks?|moves?|steps?|looks?|lifts?|raises?|comes?|stands? up|sits? down|gets? up))|(?:^|(?<=[.;!?])\s+)(?:then|later|suddenly|at (?:about |around )?\d+(?:\.\d+)? seconds?)\b/i;

/** the kinds that say how the BODY is, and which way it FACES */
const BODY = ["standing", "seated", "lying", "crouched"];
const FACE = ["back", "facing"];

/** THE POSE FROM SEVERAL WORDS, IN ORDER (2026-12-13, "The Hallway Light (2)"): the first words naming a pose give it, and
 *  what they leave out — how the body is, which way it faces — is taken from the next words that say it. The writer's still
 *  said "at the far end" and the idea said "stands": both are kept. null: none of the words names a pose. */
export function poseFrom(...texts: ReadonlyArray<unknown>): FigurePose | null {
  let out: FigurePose | null = null;
  for (const t of texts) {
    const p = figurePoseOf(t);
    if (!p) continue;
    if (!out) { out = { ...p, kinds: [...p.kinds] }; continue; }
    const add = p.kinds.filter((k) => (BODY.includes(k) && !out!.kinds.some((x) => BODY.includes(x))) || (FACE.includes(k) && !out!.kinds.some((x) => FACE.includes(x))));
    if (!add.length) continue;
    out.kinds.push(...add);
    if (add.includes("back")) out.hidesFace = true;
    if (!out.words.includes(p.words)) out.words = `${out.words}; ${p.words}`.slice(0, 300);
  }
  return out;
}

/** What the picture model is told of the pose: the words' own clause and what it means — and that the portrait gives
 *  WHO only. "" with no pose. */
export function poseLine(p: FigurePose | null | undefined, which = "the reference image"): string {
  if (!p) return "";
  const means = POSES.filter((x) => p.kinds.includes(x.kind)).map((x) => x.says).join("; ");
  return `HOW THEY ARE IN THIS PICTURE, in the words' own phrase: "${p.words}" — that is, ${means}. ${which.charAt(0).toUpperCase() + which.slice(1)} gives WHO they are ONLY; how they stand, sit or face is the words' alone, whatever it shows.`;
}

/** THE POSE SAID FIRST (2026-12-13, "Corridor, Back Turned": the live still came out frontal — the pose was never told, and a
 *  frontal portrait handed in as the reference won): ahead of everything else in the picture's prompt. "" with no pose. */
export function poseFirst(p: FigurePose | null | undefined): string {
  if (!p) return "";
  const means = POSES.filter((x) => p.kinds.includes(x.kind)).map((x) => x.says).join("; ");
  // (the body said before the words' phrase — "standing" can never be read past; and the portrait is never something
  //  to differ FROM: "never posed as in it" sat a standing woman down, her portrait being a standing one — 2026-12-13)
  const body = p.kinds.includes("standing") ? `${STANDING_SAYS}. ` : "";
  const rest = body ? POSES.filter((x) => p.kinds.includes(x.kind) && x.kind !== "standing").map((x) => x.says).join("; ") : means;
  return `${body}HOW THEY ARE, before anything else: "${p.words}"${rest ? ` — ${rest}` : ""}. Any reference picture of them gives WHO they are only; their pose is the words', whatever that picture shows.`;
}
/** The after-draw look's pose question (footage-cast.ts → castLitQuestion). */
export const poseQuestion = (p: FigurePose): string => `THREE: is the figure posed as these words say — "${p.words}" (${POSES.filter((x) => p.kinds.includes(x.kind)).map((x) => POSE_ASKED[x.kind] || x.kind).join(", ")})? Judge the body — standing, sitting, lying or crouched — and which way they face; a different one is false.${p.kinds.includes("standing") ? " Are they STANDING upright on their feet, full height, legs straight? Sitting, kneeling, crouching or down on the floor is NO — false. If ANY chair, stool, bench or seat is under them, or their knees are bent over a seat, they are SITTING — false." : ""}`;
/** A look's own words that say the body is NOT standing (2026-12-13, phone "The Hallway Light (6)": why said "sits facing
 *  the camera at the far end" and posed came back true — she sat on the floor for 6 s). "not sitting" is not one. */
export const NOT_STANDING_WHY = /(?<!\b(?:not|never|no|nor|isn't|without)\s)\b(?:sits?|sitting|seated|kneel\w*|knelt|crouch\w*|squat\w*|lies|lying|on the floor|on the ground)\b/i;
/** the features of a signature that are of the FACE — not to be judged on a face too small to see (2026-12-13) */
export const FACE_FEATURE = /\b(?:eyes?|eyed|smile|smiling|grin\w*|mouth|lips|teeth|jaw|gaze|stare|staring|brows?|nose|cheeks?|face)\b/i;
const POSE_ASKED: Record<string, string> = { back: "seen from behind — the back of the head, the shoulder blades, the heels; a face turned toward the camera is false", standing: "standing upright", facing: "facing the camera", seated: "sitting", lying: "lying down", crouched: "crouched low", far: "far from the camera", half: "half hidden" };

/** …and what MUST READ of somebody whose face is hidden on purpose: their outline, never a turned-round face. */
export const OUTLINE_READS = "BUT IT MUST READ: its outline — head, hair, shoulders and back — is clearly visible at a glance even when the picture is small, lit by the spill of this place's own light; it is NEVER turned round to show its face, and never lost in black.";

/** WHAT THE WRITER KEEPS OF THE IDEA, word for word (2026-12-13, "The Corridor Turn": "back to camera, facing the wall" was
 *  lost from the picture and "slowly turns her head" became the cast figure's own "snaps"). */
export const IDEA_WORDS_KEPT = "THE IDEA'S OWN WORDS FOR HOW ARE KEPT, WORD FOR WORD: how somebody stands, sits, lies or faces at the start (\"back to the camera, facing the wall\", \"sitting on the bed\") is in the scene's words and the first beat exactly so, and how they move (\"slowly turns her head\") is in the beat exactly so — a cast figure's own way of moving only fills in where the idea does not say how. Where the idea says somebody stops or stands, that is where they end.";

/* WHAT MAKES THEM THEM, EVERY FRAME (2026-12-13, "The Hallway Light": Lullaby's portrait — head tilted hard, a smile far too
 * wide, hair hanging to one side — came out upright, head straight, mouth neutral, though the idea itself said "a smile that
 * is too wide"). A stock figure's own signature, read off its continuity note ("wrong ONLY in …", "Keep the …"), is said
 * in the take's direction as a constant that holds to the last frame. "" for a note with neither. */
/*  …AND FROM BEHIND TOO (2026-12-13, POV "The Corridor": Crook seen from behind had an upright neck and ordinary arms — the
 *  finished-clip look found "bent neck, long limbs" missing). What shows from any side — a neck bent hard, limbs far too
 *  long — is said for a back view as well; only the face is waived. */
/** THE SIGNATURE AS A STATE HELD ON THE TAKE'S CLOCK (2026-12-13, POV "The Turn in the Corridor" and phone "The Hallway
 *  Light (3)": both stills had it — signed:true — and the finished clips relaxed it: Crook's neck straight and her arms
 *  ordinary, Lullaby's head upright, her hair dry, her smile smaller. Said as a constant at the end, the engine let it go
 *  as the take went on). Said with the clock, early, as what the body DOES for every second of it. "" for none. */
/** words that keep a figure STILL ("she does not move at all", "stands motionless") */
export const NOT_MOVING = /\b(?:does ?n[o']t|do ?n[o']t|never|not) (?:move[sd]?|moving|stirs?)\b|\bmotionless\b|\b(?:stands?|stays?|is|waits?) (?:perfectly |completely |utterly |dead |stock[- ])?still\b|\bnot (?:a|one) (?:muscle|movement)\b/i;
/** …and what is said of one, beside the signature (2026-12-13, "Hallway Light (2)": the line said "she does not move at
 *  all"; the tilt held 0–2 s, then she straightened and raised a hand to her chest) */
export const HELD_LIKE_A_PHOTO = "The figure holds EXACTLY the first frame's pose the whole take — the head as tipped over as it is, the hands where they are — like a photograph; only breathing.";
/* ---- THE OPEN MOUTH HAS DEPTH (2026-12-14, house "Back Door" with Grey: on the wide infrared camera, ~7-9 s, his mouth a flat
 *  black disc popping on and off — the rule reached the rush only, and the who line carrying it was the first dropped to
 *  fit). Said in every still and every take of a figure whose signature is an open mouth, on a line of its own. ---- */
export const OPEN_MOUTH_SIG = /\b(?:open mouth|mouth (?:open|wide|hangs)|jaw (?:always )?hang\w*|bared teeth|dark O)\b/i;
export const MOUTH_DEPTH = "The open mouth has depth — lips and shadow inside, the same shape in every frame, never a flat black disc.";
export const mouthDepthOf = (signature: string | null | undefined): string => (OPEN_MOUTH_SIG.test(String(signature || "")) ? MOUTH_DEPTH : "");

export function heldSignature(signature: string, seconds: number, words = ""): string {
  const s = String(signature || "").trim();
  if (!s) return NOT_MOVING.test(words) ? HELD_LIKE_A_PHOTO : "";
  if (NOT_MOVING.test(words)) return `${heldSignature(s, seconds)} ${HELD_LIKE_A_PHOTO}`;
  // (…the two the clips let go, said in the body: "The Hallway Light (4)" — head a few degrees over, hair clean and brushed)
  const held = s.replace(/^ALWAYS, EVERY FRAME[^:]*:\s*/, `HELD THE WHOLE TAKE, 0 to ${seconds} seconds, every frame, through every movement — never relaxing, never straightening, not for a moment: `)
    .replace(/\bthe tilted head\b/i, "the head tipped hard to one side, ear near the shoulder")
    .replace(/\bthe long wet dark hair\b/i, "the long dark hair soaking wet and stringy, never dry or brushed");
  return mouthDepthOf(s) ? `${held} ${MOUTH_DEPTH}` : held;
}
/* EACH FEATURE ON ITS OWN (2026-12-13, phone "The Hallway Light (4)": Lullaby's smile and black eyes held, her head only a few
 * degrees over and her hair clean and brushed — the still was passed "signed" as one lump, its why beginning "…displays the
 * wide smile and dark eyes but the head t…"; the clip cannot hold what the still does not have). A signature is split into
 * its features, each asked of the still on its own, and a redraw opens with the missing ones IN PHYSICAL TERMS. */
/** a signature's features, one by one: "her solid black eyes", "the tilted head", "the long wet dark hair"… */
export function signatureFeatures(signature: string): string[] {
  const s = String(signature || "").replace(/^ALWAYS, EVERY FRAME[^:]*:\s*/, "").replace(/\s*—\s*never.*$/, "").trim();
  if (!s) return [];
  // (a new feature starts where a list comma or "and" is followed by its own the/her/his… — "her smile, which is far too
  //  wide" and "her neck, bent hard to one side" stay whole)
  const out = s.split(/;\s*|,\s*(?:and\s+)?(?=(?:the|her|his|its|their|he|she)\s)|\s+and\s+(?=(?:the|her|his|its|their)\s)/i)
    .map((w) => w.trim().replace(/[.\s]+$/, ""))
    .filter((f) => f.length > 3 && !/^(?:the|her|his|its|their)$/i.test(f));
  return out.slice(0, 8);
}
/** WHAT A BLACK-AND-WHITE INFRARED PICTURE CAN SHOW OF A SIGNATURE (2026-12-13, house "The Back Door (2)": the still step
 *  grew to 84–93 s — Grey's "ashen grey human skin, clouded milky eyes" were judged missing in IR and drawn again). A
 *  clause that is only the COLOUR of the skin or the eyes is left out of the check; shapes, the mouth, the clothes stay.
 *  The prompt still says the whole signature — this is only what the still is LOOKED at for. */
const SKIN_EYES = /\b(?:skin|complexion|eyes?)\b/i;
const TONE = /\b(?:gr[ae]y|ashen|pale|pallid|waxy|sheen|milky|clouded|green\w*|blue\w*|red\w*|yellow\w*|pink\w*|purple\w*|bruised|blotch\w*|white|tone|colou?r\w*|tint\w*|flush\w*|sallow|jaundiced|glassy)\b/i;
export function irSignature(signature: string): string {
  const feats = signatureFeatures(signature);
  if (!feats.length) return signature;
  const kept = feats
    .map((f) => f.split(/,\s*(?:and\s+)?/).filter((c) => !(SKIN_EYES.test(c) && TONE.test(c))).join(", "))
    .filter((f) => f.trim().length > 3);
  if (!kept.length) return "";
  if (kept.length === feats.length && kept.every((f, i) => f === feats[i])) return signature;
  const head = /^ALWAYS, EVERY FRAME[^:]*:\s*/.exec(signature)?.[0] ?? "";
  const tail = /\s*—\s*never.*$/.exec(signature)?.[0] ?? ".";
  return `${head}${kept.join("; ")}${tail}`;
}

/** WHAT A FEATURE IS IN THE BODY — said to a redraw that lost it (a few degrees of tilt read as "tilted"): known ones in
 *  physical terms; anything else, its own words. */
const PHYSICAL: Array<[RegExp, string]> = [
  [/\btilt(?:ed|s)?\s+head\b|\bhead\b.*\btilt/i, "the head tipped hard over to one side, about 40 degrees, the ear nearly touching the shoulder"],
  [/\bneck\b.*\bbent\b|\bbent\b.*\bneck\b/i, "the neck bent hard to one side, about 60 degrees, the head lying almost on the shoulder"],
  [/\blimbs?\b.*\btoo long\b|\barms?\b.*\btoo long\b/i, "the arms far too long, hanging straight down with the hands past the knees; the legs too long for the body"],
  [/\bwet\b[^,;]*\bhair\b|\bhair\b[^,;]*\bwet\b/i, "the hair soaking wet: dark, heavy and stringy, in thin strands clinging to the face and shoulders, dripping — never dry, clean or brushed"],
  [/\btangled\b[^,;]*\bhair\b/i, "the hair long, matted and tangled, hanging down over the face"],
  [/\bsmile\b[^;]*\btoo wide\b|\btoo wide\b[^;]*\bsmile\b/i, "the smile stretched far too wide, its corners reaching almost to the ears"],
  [/\bblack eyes\b|\beyes\b[^,;]*\bblack\b/i, "the eyes solid black from lid to lid: no white, no iris"],
  [/\bfixed\b[^,;]*\bsmile\b|\bunmoving smile\b/i, "a fixed smile that never moves"],
];
export const physicalOf = (feature: string): string => PHYSICAL.find(([re]) => re.test(feature))?.[1] || feature;
/** the opening of a redraw that lost features: each, in the body, first */
export const missingFix = (features: readonly string[]): string =>
  features.length ? `THE LAST PICTURE LOST WHAT MAKES THEM THEM — FIRST, IN THE BODY, PLAINLY: ${features.map(physicalOf).join("; ")}.` : "";
export function castSignature(continuity: unknown, back = false): string {
  const s = String(continuity ?? "").replace(/\s+/g, " ");
  // (…or, where the look is not said as "wrong ONLY in", the first sentence's own list: "He is a dead man walking who still
  //  looks like a real person: ashen grey human skin, clouded milky eyes, and his lips … a dark O" — 2026-12-13, "The Back
  //  Door": Grey's signature was his shirt, trousers and boot alone, and he rolled as an ordinary man in a plaid shirt)
  const wrong = /\bwrong ONLY in ([^:.]+)/i.exec(s)?.[1]?.trim() || /^[^.:]*\b(?:is|are)\b[^.:]*:\s*([^.]+)\./i.exec(s)?.[1]?.trim() || "";
  const keep = /\bKeep (?:the |her |his |its |their )?([^.]+)\./i.exec(s)?.[1]?.trim() || "";
  const parts = [wrong, keep ? `the ${keep.replace(/^the /i, "")}` : ""].filter(Boolean);
  if (!parts.length) return "";
  if (back) return `ALWAYS, EVERY FRAME, EVEN FROM BEHIND (the body shows it from any side): ${parts.join("; ")} — never straightened; only the face may be hidden.`.slice(0, 320);
  return `ALWAYS, EVERY FRAME, whatever they do: ${parts.join("; ")} — never straightened, dropped or closed.`.slice(0, 320);
}
