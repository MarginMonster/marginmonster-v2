/* WHO IS IN A MUSIC-VIDEO SHOT, and what each of them is doing.
 *
 * A tester picked a star and two back characters and got videos with ONE back character — who was
 * holding the microphone (2026-11-21). Two causes, both here now:
 *
 *  1. WHO. The default put one co-star, in rotation, in each performance and none in a cut scene, so a
 *     short video could never show the second. A performance now has EVERY picked co-star (two at most).
 *
 *  2. WHAT THEY DO. The picture model was handed three faces and a setting and left to guess the rest —
 *     and its prompt was cut at 460 characters, before the sentence that said who was there. The prompt
 *     built here says it FIRST and briefly: how many people, the artist front and centre and the only
 *     one singing, the others dancing with their mouths closed, and whether a microphone belongs at all
 *     (the owner: "Mics only if necessary or fitting, most music videos don't use a mic").
 *
 * Pure (its one import, mv-sense.ts, is pure too): the builder, the pipeline and the tests share it. */

import type { ShotRole } from "./mv-pace";
// (an explicit .ts: node --test loads this file directly and resolves like a browser — see tsconfig.json)
import { faceLine } from "./mv-looks.ts";
import { RIDE_MAX_COSTARS, rideScene } from "./mv-sense.ts";

/** The most co-stars one shot holds beside the artist (three faces is what the picture model keeps apart). */
export const MAX_COSTARS = 2;

/** Does a microphone BELONG in this setting? Only a live stage or a recording booth — or a scene whose
 *  own words ask for one. Everywhere else a music video is mimed to the track, and a mic in the hand is a
 *  prop nobody asked for. */
export function micFits(visual: string | null | undefined): boolean {
  const v = visual || "";
  // "no microphone", "without a mic" — the scene says there is none
  if (/\b(?:no|without|never)\b[^.;]{0,24}\bmic(?:rophone)?s?\b/i.test(v)) return false;
  // a LIVE show, a booth, or the scene's own words
  if (/\b(?:on ?stage|concert|live (?:show|set|gig|band|performance)|gig|festival|karaoke|(?:recording|vocal|sound) booth|mic(?:rophone)?s?)\b/i.test(v)) return true;
  // a "stage" on its own is a SET — "a sleek rooftop stage with bright lighting" is where a video is
  // filmed, not a concert — and is only a live one with a crowd or a venue in the scene. (The pop look
  // offers "a sleek stage", so nearly every pop performance was written on one and handed a microphone:
  // the owner's "most music videos don't use a mic" was being lost to one word, 2026-11-22.)
  return /\bstage\b/i.test(v) && /\b(?:crowd|audience|fans|packed|sold[- ]out|arena|stadium|venue|club|theat(?:er|re)|tour)\b/i.test(v);
}

/** The SHOTLIST slot that is the dance cut scene (see music-video-pipeline.server.ts). */
export const DANCE_SLOT = 2;

/** Which of the picked co-stars (by index) are in a scene unless the maker says otherwise:
 *   - a PERFORMANCE: all of them — they were picked to be seen with the artist;
 *   - a CUT SCENE: whoever the writer named in it; the dance cut scene has them all (they ARE the
 *     dancers); any other cut scene belongs to the artist or the scenery. */
export function defaultCostars(scene: { visual?: string; caption?: string } | undefined, role: ShotRole, slot: number, names: string[]): number[] {
  // a ride in a car holds the artist and ONE other (mv-sense.ts RIDE_MAX_COSTARS — three in a car came
  // back with somebody doubled more often than not); the maker can still put more in
  const cap = rideScene(scene?.visual) ? RIDE_MAX_COSTARS : MAX_COSTARS;
  const all = names.map((_, k) => k).slice(0, cap);
  if (!names.length) return [];
  if (role === "perform") return all;
  const text = `${scene?.visual || ""} ${scene?.caption || ""}`;
  const named = names
    .map((n, k) => ({ n: (n || "").trim(), k }))
    .filter((x) => x.n.length > 1 && new RegExp(`(^|[^\\p{L}])${x.n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, "iu").test(text))
    .map((x) => x.k);
  if (named.length) return named.slice(0, cap);
  return ((slot % 8) + 8) % 8 === DANCE_SLOT ? all : [];
}

const sameName = (s: string | null | undefined): string => (s || "").toLowerCase().replace(/\s+/g, " ").trim();

/** WHO SINGS a scene: the index of the co-star whose verse it is, or -1 for the artist. A scene's
 *  "singer" is a NAME — the song writer's mark, or the maker's pick (a featured verse: mv-feature.ts) —
 *  and a name that is nobody's in the cast is the artist. */
export function singerOf(scene: { singer?: string } | null | undefined, names: string[]): number {
  const want = sameName(scene?.singer);
  if (!want) return -1;
  return names.slice(0, MAX_COSTARS).findIndex((n) => sameName(n) === want);
}

/** WHO IS IN A SHOT: who leads it and who is beside them (-1 = the artist, 0… = a co-star by index).
 *
 *  The artist leads every scene but one kind: a PERFORMANCE in a co-star's own verse, which the co-star
 *  leads — it is their voice at that moment, so it is their mouth on camera. By default they have that
 *  shot to themselves (one face is what the lip-sync does best); the maker can put others beside them.
 *  `listed` is the maker's pick for the scene, already resolved to who (it may name the artist, -1);
 *  with no pick it is the default (defaultCostars). */
export function sceneCast(o: { scene: { visual?: string; caption?: string; singer?: string } | undefined; role: ShotRole; slot: number; names: string[]; listed?: number[] }): { lead: number; others: number[] } {
  const uniq = (xs: number[]): number[] => Array.from(new Set(xs.filter((x) => Number.isInteger(x) && x >= -1 && x < MAX_COSTARS)));
  const k = o.role === "perform" ? singerOf(o.scene || undefined, o.names) : -1;
  if (k >= 0) return { lead: k, others: uniq(o.listed || []).filter((w) => w !== k).slice(0, MAX_COSTARS) };
  const beside = o.listed ?? defaultCostars(o.scene, o.role, o.slot, o.names);
  return { lead: -1, others: uniq(beside).filter((w) => w >= 0).slice(0, MAX_COSTARS) };
}

/** Cut `s` to at most `max` characters at a word. */
export function cutAtWord(s: string, max: number): string {
  const t = (s || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max + 1);
  const at = head.lastIndexOf(" ");
  return (at > max * 0.6 ? head.slice(0, at) : t.slice(0, max)).replace(/[\s,;:.—–-]+$/, "");
}

const COUNT_WORD = ["zero", "one", "two", "three", "four"];
const ORDINALS = ["1st", "2nd", "3rd", "4th"];

/** The microphone rule for one shot, as the picture model is told it. */
export function micLine(micOk: boolean, performing: boolean): string {
  if (!performing) return "Nobody sings and there are NO microphones.";
  return micOk
    ? "Only the artist may hold a microphone — low, clear of the mouth; nobody else has one."
    // (the hands are given something to do: told only "nobody holds one", the picture model drew a singer
    //  with a microphone three tries running — a hand at the mouth is how it draws singing. Told this,
    //  six stills of six had none. Asking it to take one OUT of a finished picture does not work: it
    //  redrew the singer holding it lower. 2026-11-22)
    : "NO microphones or mic stands anywhere — the singer's hands are EMPTY, open and gesturing at chest height.";
}

/* ---- THE WARDROBE IS LOCKED ----
 * The owner, 2026-11-22: "outfits are changing but - we made outfits selectable for cast in the setup and
 * avatar selection … should we lock the selected wardrobe?"
 *
 * What was happening: every cast member is first "styled into the genre" — one picture of them that all
 * their scenes are then drawn from. That styling prompt carried the genre's look, and the looks say what
 * to WEAR ("fashionable wardrobe", "sharp designer streetwear"). So with "Own look" picked, a presenter
 * in a navy suit came out in a sequin bomber in one video and a black blazer in the next; and an outfit
 * the maker had generated and approved in the wardrobe row went to the render as its DESCRIPTION only,
 * to be drawn again from scratch.
 *
 * Now what is picked is what is worn: the styling keeps exactly the clothes in the picture it is given —
 * the presenter's own picture, or the approved picture of the outfit — the genre's look no longer speaks
 * about clothes, and the scene prompts say each person is dressed as in their reference picture. */

/** A genre's look WITHOUT what it says about clothes: the places and the finish stay. */
export function lookWithoutWardrobe(look: string): string {
  const PLACE = /\b(stage|studio|rooftop|interior|street|loft|lounge|club|bar|setting|music video)\b/i;
  const CLOTHES = /\b(wardrobe|streetwear|fashion\w*|outfits?|attire|dressed|clothes|clothing|stylish)\b/i;
  return (look || "").split(/\s*;\s*/).filter((part) => part.trim() && (!CLOTHES.test(part) || PLACE.test(part))).join("; ");
}

/** HOW A CAST MEMBER IS DRESSED INTO THE GENRE — the one picture every scene of theirs is drawn from.
 *  `outfit` = the outfit the maker picked for them, in words ("" = their own look); `outfitPictured` =
 *  the picture being edited already shows them in it (the approved outfit picture). The clothes rule
 *  comes FIRST, then how they are framed (their face has to be big enough to draw every scene from),
 *  then the genre's places: the picture call reads STYLE_PROMPT_MAX characters, and the end of this
 *  prompt is what it loses. */
export const STYLE_PROMPT_MAX = 1100; // (700 until the song's own manner was said in it; 860 until the clothes were asked for blank)
/** MADE BY NOBODY (2027-01-02: "work apron" came back with a real maker's patch on the chest, and every scene is drawn from this picture.
 *  "No logos" had been asked for; said of the cloth itself, three of three came back bare.) */
export const BLANK_CLOTHES = "Every garment is made by nobody: plain blank cloth, the chest, pockets, sleeves, hat and shoes bare, nothing sewn, printed, stitched or stamped on them.";
export function castStylePrompt(o: { genreLabel: string; look: string; perform?: string; outfit?: string; outfitPictured?: boolean; /** how they carry themselves in this song (mv-looks.ts) */ manner?: string; realism?: string }): string {
  const outfit = (o.outfit || "").replace(/\s+/g, " ").trim().slice(0, 160);
  const dressed = outfit && !o.outfitPictured
    // an outfit that was described but never drawn: the words are all there is to go on
    ? `Keep this EXACT person's face and identity identical — same face, hair, skin and build; do NOT swap them for anyone else. Dress them in ${outfit} — that outfit and no other. ${BLANK_CLOTHES}`
    : `Keep this EXACT person identical — same face, hair, skin and build — and keep EXACTLY the clothes they wear in this picture${outfit ? ` (${outfit})` : ""}: same garments, colours and accessories. Do NOT restyle or re-dress them, and do NOT swap them for anyone else.`;
  // (hands empty: styled onto "a sleek stage", a co-star came back holding a microphone — and every scene
  //  of theirs is drawn from this picture; 2026-11-22)
  // (framed from the knees up: left to itself one styling came back a small figure on a huge stage,
  //  and a face that small cannot carry a likeness into the scenes)
  // (the hands hang: drawn performing, the same rap hand signs turned up in every scene, standing in a bread line too; 2027-01-02)
  const shot = `They stand easy, both arms hanging loose at their sides, hands open and relaxed. Their hands are empty — no microphone. They are ALONE in the picture: nobody behind them, no film crew or cameras. Make it a realistic ${o.genreLabel} music-video shot of them — framed from the knees up, the face clear and sharp, ${o.manner ? `${faceLine(o.manner)} (not the expression of this picture)` : `with a natural, genuine expression${o.perform ? " that fits the song (never angry or snarling)" : ""}`}.`;
  return `${dressed} ${shot} ${lookWithoutWardrobe(o.look)}. ${o.realism || ""}`.replace(/\s+/g, " ").trim();
}

/** …AND LOOKED AT (2027-01-02: asked for blank cloth, three test draws came back bare and the next live one wore the patch again): is there a
 *  maker's mark on them that the outfit's own words never asked for? A brand the maker names is theirs to have. */
export const logoCheckPrompt = (outfit: string): string => `Look at the clothes, hat and shoes of the main person in this picture. They were asked to wear: "${outfit}". Is there any maker's label, sewn patch, logo, emblem or word on what they wear that those words do not ask for? Look at the chest, the pockets and the hat. Answer with one word: yes or no.`;
/** …then that one thing is taken off, and nothing else (three of three on the real portrait). */
export const LOGO_OFF_PROMPT = "Keep this photograph exactly as it is: the same person, same face, same pose, same garments and colors, same place, same light. Change one thing only: every maker's label, logo, emblem and word on their clothes, hat and shoes is gone, and the same plain cloth or leather continues where it was.";

/** The still for a shot that has the artist AND co-stars in it. Reference image 1 is the artist; 2 (and
 *  3) the co-stars, in that order. Everything the model must get right comes before the setting, and the
 *  whole thing stays under CAST_PROMPT_MAX so none of it is cut off. (880: a ride in a car needs its own
 *  longer framing and the sit-in-your-seat rule, and at 760 they left the setting 110 characters; the
 *  picture call itself reads up to 900.) */
export const CAST_PROMPT_MAX = 1200; // (all the picture call reads)
/** IT LOOKS REAL (the owner, 2027-01-01: "Needs to feel REAL" · "look pretty obvious ai"; the supermarket clip drawn on these words: "is
 *  fire"). Without them a corner store came back washed in pink and cyan neon, its shelves full of real brands. What the scene's own
 *  words ask for stays: a neon arcade is a neon arcade. */
export const MV_PLACE_RULE = "Its light is what such a place really has: daylight, ceiling lights, lamps, street lights, headlights. NEVER a colored neon wash or a glossy glow unless the idea asks for it. Everything is its real size, used and ordinary.";
const NEON_ASKED = /\b(?:neon|blacklight|laser|strobe|disco|stage lights?|spotlights?|club|arcade|rave)\b/i;
export const realShot = (visual: string | null | undefined): string =>
  `The finished video, shot on location, no film crew or cameras in view: ${NEON_ASKED.test(String(visual || "")) ? "" : "the plain light the place really has, no colored neon glow, "}true colors, used real surfaces, ordinary skin, everything its real size. Packets, bottles, signs, cars and clothes are plain and blank: no words, patches, brand names or logos on anything`;
/** How the people of a CUT SCENE are told to dress — the locked wardrobe, in so many words… */
export const CUT_SCENE_DRESSED = "each with their own face and hair, and each DRESSED EXACTLY as in their reference image — the same garments, the same colours";
/** …said only while the setting keeps at least this much room to be read. */
export const CUT_SCENE_SETTING_MIN = 150;
export function castStillPrompt(o: {
  /** e.g. "Rap / Hip-Hop" */
  genre: string;
  role: ShotRole;
  /** the framing, in a few words ("medium-wide shot, everyone from the knees up") */
  frame: string;
  /** the scene's setting, as written */
  visual: string;
  /** how many co-stars are in the shot (1 or 2) */
  costars: number;
  micOk: boolean;
  /** anything that must also be in the shot (the prop clause) */
  extra?: string;
}): string {
  const k = Math.max(1, Math.min(MAX_COSTARS, o.costars));
  const n = k + 1;
  const others = k === 1 ? `the other person (the ${ORDINALS[1]} reference image)` : `the other two (the ${ORDINALS[1]} and ${ORDINALS[2]} reference images)`;
  const performing = o.role === "perform";
  // (THE WARDROBE IS LOCKED in a cut scene too. "each with their own face, hair and clothes" was not
  //  enough: a two-person cut scene came back re-dressed — the live render of 2026-11-22. It is said
  //  plainly wherever the setting keeps room to be read; a ride in a car is framed in so many words that
  //  the plain form would cut its setting to a stub, and keeps the short one. The check LOOKS, either way.)
  const rolesWith = (dress: string): string => performing
    ? `the ARTIST (the person in the ${ORDINALS[0]} reference image) is front and centre, nearest the camera, facing it and singing; ${others} ${k === 1 ? "is" : "are"} beside and a step behind the artist, dancing to the music, mouth${k === 1 ? "" : "s"} closed, NOT singing; everyone dressed exactly as in their reference image`
    // ("each doing what the setting describes": it used to say "all moving together", and with a framing
    //  of "all of them dancing" a scene set in a car came back with the cast standing up in it — mv-sense.ts)
    : `the artist (the person in the ${ORDINALS[0]} reference image) with ${others}, each doing what the setting describes, ${dress}`;
  // ("DIFFERENT": told only the count, the model made the count with the artist twice and a co-star
  //  missing, and with two co-stars blended into one — the first live storyboard, 2026-11-21)
  const headWith = (dress: string): string => `A photoreal frame from a real ${o.genre} music video. ${othersAsked(o.visual) ? `${COUNT_WORD[n].replace(/^./, (x) => x.toUpperCase())} DIFFERENT people from the reference images, each shown ONCE, AND the other people the setting names.${countLine(o.visual, n)}${ownFaces(o.visual)}` : `EXACTLY ${COUNT_WORD[n]} DIFFERENT people, each shown ONCE`}: ${rolesWith(dress)}. ${micLine(o.micOk, performing)} ${o.frame.replace(/[.\s]+$/, "")}. ${realShot(o.visual)}.`;
  const tail = (o.extra || "").trim().replace(/[.\s]+$/, "");
  const roomWith = (h: string): number => CAST_PROMPT_MAX - h.length - tail.length - 12;
  const plain = headWith(CUT_SCENE_DRESSED);
  const head = performing || roomWith(plain) >= CUT_SCENE_SETTING_MIN ? plain : headWith("each with their own face, hair and clothes");
  // (clear air is said only while the setting keeps its room: a ride in a car has none to spare)
  const air = clearAir(o.visual), airFits = roomWith(head) - air.length >= Math.min(o.visual.length, CUT_SCENE_SETTING_MIN);
  const room = Math.max(80, roomWith(head) - (airFits ? air.length : 0));
  // (no closing full stop: the picture call adds its own before the identity lock)
  return `${head}${airFits ? air : ""} Setting: ${cutAtWord(o.visual, room).replace(/[.\s]+$/, "")}${tail ? `. ${tail}` : ""}`;
}

/** The still for a shot of the artist ALONE that is composed from their reference picture (any shape).
 *  The artist appears once — a wide shot otherwise sometimes grew a second copy of them — and the
 *  microphone rule is said before the setting, where it is read. */
export function soloStillPrompt(o: { genre: string; role: ShotRole; frame: string; visual: string; micOk: boolean; extra?: string }): string {
  const performing = o.role === "perform";
  const head = `A photoreal frame from a real ${o.genre} music video of the artist (the person in the reference image, dressed exactly as in it), who appears ONCE — never a twin or second copy of them${performing ? "; they face the camera, singing" : ""}${othersAsked(o.visual) ? "; the other people the setting names are all there too, just behind and beside them" : ""}.${countLine(o.visual, 1)}${othersAsked(o.visual) ? ownFaces(o.visual) : ""}${clearAir(o.visual)} ${micLine(o.micOk, performing)} Composed as ${o.frame.replace(/[.\s]+$/, "")}. ${realShot(o.visual)}.`;
  const tail = (o.extra || "").trim().replace(/[.\s]+$/, "");
  const room = Math.max(80, CAST_PROMPT_MAX - head.length - tail.length - 12);
  return `${head} Setting: ${cutAtWord(o.visual, room).replace(/[.\s]+$/, "")}${tail ? `. ${tail}` : ""}`;
}

/** The same shot made the other way: the artist's own picture EDITED into the scene (the upright path the
 *  approved videos were made on). Who they are, the microphone rule, the framing, then as much of the
 *  setting as fits — it used to lose most of a long setting to the length limit, mid-sentence. */
export const SOLO_EDIT_MAX = 1640; // (1340 until "a crew of eight" lost everything they were doing, 2027-01-02)  (860 until a group had to be named outright: the setting was what got cut)
export function soloEditPrompt(o: { role: ShotRole; frame: string; visual: string; micOk: boolean; extra?: string }): string {
  const performing = o.role === "perform";
  // (on a stage the model, left to itself, holds the microphone right at the mouth — and the mouth is what
  //  the lip-sync has to move; seen on the first test still, 2026-11-21)
  const mic = (o.micOk && performing ? " If they hold a microphone it stays LOW at the chest — the mouth fully visible." : " NO microphone anywhere.") + clearAir(o.visual);
  // ("whatever the setting says": the wardrobe is locked, and a setting that mentioned a jacket had dressed
  //  the singer in it)
  const group = othersAsked(o.visual) ? ` Around them, add ALL the other people the setting names.${countLine(o.visual, 1)}${ownFaces(o.visual)}${performing ? " The camera is CLOSE: the artist fills the frame, cut off at mid-thigh by its bottom edge — no empty floor in front of them — and the others stand right behind." : /\b(?:wide|establishing|aerial)\b/i.test(o.frame) ? "" : " They fill the frame: the whole group is close to the camera, feet near its bottom edge — no stretch of empty floor in front of them, no big empty sky."}` : "";
  // (a singer a long way off under an empty ceiling: the clip that was called fire has them close, mid-move)
  const close = performing && !othersAsked(o.visual) && !/\b(?:wide|full body|car)\b/i.test(o.frame) ? " The artist is CLOSE and fills the frame, caught mid-movement." : "";
  const head = `Keep this EXACT person identical — same face, hair, skin, build, and the clothes and jewelry of this picture whatever the setting says they wear; do NOT swap them for a different person.${group}${mic} ${realShot(o.visual)}.${close} Compose the shot as ${o.frame.replace(/[.\s]+$/, "")}, in this setting: `;
  const tail = (o.extra || "").trim();
  const room = Math.max(90, Math.min(300, SOLO_EDIT_MAX - head.length - tail.length - 4));
  return `${head}${cutAtWord(o.visual, room).replace(/[.\s]+$/, "")}.${tail ? ` ${tail}` : ""}`.slice(0, SOLO_EDIT_MAX);
}

/** PEOPLE THE SCENE ITSELF ASKS FOR, beside the cast: "six women in balaclavas", "her crew", "a gospel choir" (the owner,
 *  2027-01-01: "someone wants a clip with 6 girls in baclavas" · "They think it, we can make it type of deal"). Every rule here was
 *  written to keep a twin or a stranger OUT; where the scene names people, they belong: nobody counts them as a fault, and the
 *  picture and the video model are told they are there. A lone "a man" is not read as one — that is how a scene says the artist. */
const GROUP = "women|men|girls|guys|boys|ladies|friends|people|dancers|models|rappers|singers|kids|children|neighbours|neighbors|cousins|brothers|sisters|bikers|skaters|soldiers|monks|nuns|cheerleaders|musicians|drummers|guitarists|bandmates|bodyguards|guests|workers|fans|twins|elders|aunties|uncles|grandmothers|figures|women's|performers|backup dancers|boxers|players|riders";
const OTHERS = new RegExp("\\b(?:" + GROUP + ")\\b|\\b(?:crew|gang|choir|band|entourage|squad|troupe|posse|crowd|mob|marching band|wedding party|whole family)\\b", "i");
export const othersAsked = (visual: string | null | undefined): boolean => OTHERS.test(String(visual || "").replace(/\b(?:no|without|empty of)\s+(?:other\s+)?\w+/gi, " "));
const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** HOW MANY of them, where the scene says: "six women in balaclavas" → 6 (asked for six, the picture came back with four: the first
 *  draw of that very scene). 0 = it does not say, or it is a crowd nobody counts. */
export function othersCount(visual: string | null | undefined): number {
  const m = new RegExp("\\b(" + NUMBERS.slice(2).join("|") + "|\\d{1,2})\\s+(?:[\\w'-]+\\s+){0,4}?(?:" + GROUP + ")\\b", "i").exec(String(visual || ""));
  if (!m) return 0;
  const n = /^\d/.test(m[1]) ? Number(m[1]) : NUMBERS.indexOf(m[1].toLowerCase());
  return n >= 2 && n <= 12 ? n : 0;
}
/** WHO they are, in the scene's own words: "young women in black balaclavas and tracksuits". Named outright wherever they are asked
 *  for: with "dressed as it says" and the setting at the end, four scenes of six came back with people in hoodies and party dresses
 *  (the first video made through the app, 2027-01-01). */
export function othersPhrase(visual: string | null | undefined): string {
  const s = String(visual || "");
  const m = new RegExp("(?:[\\w'-]+\\s+){0,4}?\\b(?:" + GROUP + "|crew|gang|choir|band|entourage|squad|troupe|posse|crowd)\\b(?:\\s+and\\s+(?:[\\w'-]+\\s+){0,2}?(?:" + GROUP + "))?(?:\\s+(?:in|with|wearing|dressed)\\s+[^,.;:]+)?", "i").exec(s.replace(new RegExp("^.*?\\b(?=(?:" + NUMBERS.slice(2).join("|") + "|\\d{1,2})\\s+(?:[\\w'-]+\\s+){0,4}?(?:" + GROUP + ")\\b)", "i"), ""));
  if (!m) return "";
  const words = m[0].replace(new RegExp("^(?:" + NUMBERS.slice(2).join("|") + "|\\d{1,2})\\s+(?:of\\s+the\\s+(?:\\w+\\s+)?(?=(?:[\\w'-]+\\s+)*?(?:" + GROUP + ")))?", "i"), "").split(/\s+/);
  // (their clothes, not what they do next: "…and tracksuits following in formation")
  const stop = words.findIndex((w, i) => i > 1 && /^(?:\w{3,}ing|lined|blurred|seated|stand|sit|lean|dance|walk|move|behind|around|beside|near|on|at|by|under|who|that|all|moving)$/i.test(w) && !/^(?:clothing|wearing|matching|evening|wedding|riding|boxing|running|training)$/i.test(w));
  return words.slice(0, stop > 0 ? stop : 14).join(" ").trim();
}
/** …and nobody is the artist again (2027-01-01, "Wok Stay Hot": a crowd of dancers came back as six more of JAMAL, durag and chain included). */
/** a group the scene puts in the same thing — six women in black balaclavas — is meant to match; "in plain clothes", or only counted, is not
 *  (2027-01-02: "eight young men and women in plain clothes … EVERY one looks exactly like that" came back as the star nine times) */
export const sameDress = (visual: string): boolean => { const who = othersPhrase(visual); return /\s(?:in|with|wearing|dressed)\s/i.test(who) && !/\b(?:plain|everyday|ordinary|normal|regular|casual|street|different|their own)\s+(?:\w+\s+)?(?:clothes|clothing|wear|outfits?)\b/i.test(who); };
const ownFaces = (visual: string): string => {
  return sameDress(visual) ? " None of them is the artist again: each is somebody else, with another build and, where a face shows, another face; nobody else wears the artist's own outfit." : " Each of these others is a DIFFERENT person, men and women, with their OWN face, hair, age and clothes: nobody else has the artist's face, headwear, jacket or jewelry.";
};
/** …said so that they are counted: who, how many there are, and where they stand. */
const countLine = (visual: string, cast: number): string => {
  const n = othersCount(visual), who = othersPhrase(visual);
  if (!n) return who ? ` The other people: ${who}${sameDress(visual) ? " — EVERY one of them looks exactly like that" : ""}.` : "";
  const left = Math.ceil(n / 2), right = n - left;
  return ` The other people: EXACTLY ${n} ${who} — ${sameDress(visual) ? `EVERY one of the ${n} looks exactly like that` : `${n} DIFFERENT people`}, all clearly visible, ${left} to the left and ${right} to the right, so ${n + cast} people in all.`;
};
/** IS IT THEM? Counting heads let six strangers in party dresses pass for six women in balaclavas. */
// (the wording is the one that read eight real frames best, 2027-01-01: asked for a bare number it was wrong by one in three)
export const othersCheckPrompt = (who: string): string => `Look at this music-video frame. Leave out the main artist, ONE person. Anybody else with that same face in that same outfit is a COPY of the artist: count them, and they never match. Count ALL the other people, including small ones in the distance and anyone partly hidden (legs, a shoulder, the top of a head). Go head by head from the left edge to the right edge: for EACH head one short numbered line with its rough position as a percentage across the picture, and yes or no for the match. A person MATCHES when they are plainly meant to be one of "${who}": the mask, hat or costume in those words is there and the clothes are that kind (a hoodie or zip top for a tracksuit, a slightly different shade: fine). Without the mask or the costume they do NOT match. Then end with this JSON, its numbers added up from what you wrote: {"others": <number>, "match": <number>}`;
export function parseOthersCheck(raw: string): { others: number; match: number } | null {
  try { const j = JSON.parse((String(raw || "").match(/\{[^{}]*\}/g) || [""]).slice(-1)[0]) as { others?: unknown; match?: unknown }; const others = Number(j.others), match = Number(j.match); return Number.isFinite(others) && Number.isFinite(match) && others >= 0 && match >= 0 ? { others, match: Math.min(match, others) } : null; } catch { return null; }
}
/** How far the group is from what was asked for: 0 = them. (One too many in a crowd of five and up is let be: the reader cannot tell
 *  seven from six, and nor can anybody watching.) */
export const othersWrong = (r: { others: number; match: number }, want: number): number => (r.match === want + 1 && want >= 5 ? 0 : Math.abs(want - r.match)) + Math.max(0, r.others - r.match);
/** THE PICTURE CAME BACK SHORT, OR WITH THE WRONG PEOPLE — what it is asked for then: the same picture with exactly the missing ones
 *  added, or with everybody else changed into who was asked for. (Told "EXACTLY 6 of them" twice, the picture model drew four; handed
 *  that picture and these words, it added the two and touched nothing else.) */
export function addOthersPrompt(visual: string, have: number, want: number, cast: number, wrong = 0): string {
  const who = othersPhrase(visual) || "people dressed exactly like the others", add = want - have;
  const keep = "Keep this photograph as it is: the same artist, same face, same pose, same clothes, same place, same light.";
  const left = Math.ceil(add / 2), right = add - left;
  const where = add === 1 ? "just behind the artist's shoulder" : `${NUMBERS[left] || left} on the artist's left and ${NUMBERS[right] || right} on the right`;
  const change = wrong > 0 || add <= 0 ? ` CHANGE the other people: every single person who is not the artist is now one of ${want} ${who}. Nobody else is in the picture.` : "";
  const more = add > 0 ? ` Add exactly ${add} more so that there are ${want}: ${where}, close enough to be clearly seen.` : add < 0 ? ` Take ${-add} of them out so that exactly ${want} are left.` : "";
  return `${keep}${change}${more} All ${want} look exactly like this: ${who}. ${want + cast} people in all, each clearly visible.${clearAir(visual)} No text, no logos.`;
}
/** CLEAR AIR (the owner, 2027-01-01: "That one has the ai sewer smoke"): picture and video models hang smoke in every night scene.
 *  None, unless the scene itself asks for it. */
export const clearAir = (visual: string | null | undefined): string => (/\b(?:smok\w*|steam\w*|fog\w*|mist\w*|haz[ey]\w*|vapou?r|bonfire|fire|flames?|barbecue|grill|incense)\b/i.test(String(visual || "")) ? "" : " Clear air: no smoke, steam, fog or haze.");
/** What the video model is told about them. */
export const OTHERS_MOTION_LINE = " The artist is one single person, never doubled. The other people in the first frame are part of the scene: the same number of them stay, in the same clothes and masks, moving to the beat and reacting; they never sing.";

/** What the vision check read off a still: people in the foreground; for each cast member in the order
 *  of their reference pictures, whether someone matching them is there (`seen`); whether anyone is in it
 *  twice or is a blend of two of them (`twin`); who holds a microphone; whether anybody is doing
 *  something no real person could be filmed doing there (`odd` — two of the cast were drawn standing up
 *  in the back of a moving convertible: the first featured-verse video, 2026-11-22); and — when the scene
 *  has a prop — whether the prop can be seen. */
export type CastCheck = {
  people: number; mic: "none" | "front" | "other" | "several"; seen?: boolean[]; twin?: boolean; odd?: boolean; prop?: boolean;
  /** THE WARDROBE IS LOCKED — and looked at: for each cast member, in the order of their reference pictures,
   *  whether they wear what their picture wears. The styling kept everyone's clothes and the prompt asked
   *  for them, and a two-person cut scene still came back with the star in a patterned bomber and his
   *  co-star in a sequin dress and a white coat (the live render of 2026-11-22; scenes either side of it
   *  were right). The check read faces and hair, passed it, and it was rendered. */
  dressed?: boolean[];
  /** …and what the reader saw each of them wearing — in their own picture, and in the frame. It is asked to
   *  write these down BEFORE it answers `dressed`: asked for the answer alone, it said "the same". */
  wearsInImage?: string[];
  wearsInFrame?: string[];
};

/** The question put to the vision model about a cast still. The frame is the FIRST image it is shown;
 *  `refs` more follow — the cast's reference pictures, in order — when the check is to say WHO is there
 *  and not only how many (a count of three passed a picture with the artist in it twice and a co-star
 *  missing, and another where two co-stars had been blended into one woman: the first live storyboard,
 *  2026-11-21). `prop` = the thing that must also be in the picture. */
export function castCheckPrompt(o: { refs?: number; prop?: string } = {}): string {
  const p = (o.prop || "").trim();
  const n = Math.max(0, Math.min(3, Math.round(o.refs || 0)));
  const who = n
    ? `The FIRST image is a frame from a music video. The ${n === 1 ? "image after it is the one person" : `${COUNT_WORD[n]} images after it are the ${COUNT_WORD[n]} people`} who must be in it (person 1 is the 2nd image${n > 1 ? ", person 2 the 3rd" : ""}${n > 2 ? ", person 3 the 4th" : ""}). Go only by what can be seen: hair (colour, length, style), facial hair, build, apparent age and clothing.\n`
    : `Look at this music-video frame.\n`;
  return (
    who +
    `Count the people who are clearly IN the frame as its subjects — in the foreground or mid-ground, recognisable. Do NOT count an audience, a crowd, silhouettes, or small blurred figures far in the background.\n` +
    (n ? `For each of the ${COUNT_WORD[n]} people, in order: is someone matching them in the frame?\nIs anyone in the frame there TWICE (a twin or copy of the same person), or a BLEND of two of them (one person's hair on another's clothes)?\n` : "") +
    // THE WARDROBE IS LOCKED — and looked at. Two things about this question were learned on the stills of
    // a real storyboard, with the real reader (web.film.tsx `readCastStill`), 2026-11-22:
    //  · asked only "are they dressed the same?" it answered yes to a man in a floral bomber and jeans
    //    whose picture is a navy suit. Made to WRITE DOWN the garments in the picture and in the frame
    //    first, it saw it: both re-dressed people caught twice in two, three good scenes passed;
    //  · it is about the KIND of garment, not the colour: asked about "the same colours", a green velvet
    //    suit was called wrong because blue light made it look teal — and a false alarm redraws a good
    //    picture and flags it.
    (n ? `For each of the ${COUNT_WORD[n]} people, in order: first name, in a few words, the main garments they wear in THEIR OWN image, and the main garments the matching person wears in the frame. Then say whether it is the SAME OUTFIT. Judge the KIND of garments, not their colour — coloured light, shadow and distance change how a colour looks. It is NOT the same outfit when a garment is plainly a different kind (a bomber or casual jacket where their image has a tailored suit jacket; a dress or skirt where it has trousers; jeans where it has suit trousers) or something big has been added or taken away (a coat, a hat). If they are too small, too far away or too hidden to tell, or not in the frame, answer true.\n` : "") +
    `Say who is HOLDING a microphone (a mic on an empty stand that nobody holds counts as none).\n` +
    `Is anybody doing something a real person could NOT really be filmed doing there — standing, walking or dancing in or on a car or other vehicle (people in a vehicle sit in its seats), floating, a body passing through something solid, or standing on a ledge, an unrailed roof edge or a glass floor over a drop?\n` +
    (p ? `Say whether a real, recognisable ${p} is clearly visible.\n` : "") +
    `Reply with ONLY this JSON: {"people": <number>${n ? `, "seen": [${Array.from({ length: n }, () => "true | false").join(", ")}], "twin": true | false, "wearsInImage": [${Array.from({ length: n }, () => `"<few words>"`).join(", ")}], "wearsInFrame": [${Array.from({ length: n }, () => `"<few words>"`).join(", ")}], "dressed": [${Array.from({ length: n }, () => "true | false").join(", ")}]` : ""}, "mic": "none" | "front" | "other" | "several", "odd": true | false${p ? `, "prop": true | false` : ""}}\n` +
    `"front" = only the person who is front-and-centre / nearest the camera holds one. "other" = someone else holds one and the front person does not. "several" = more than one person holds one.`
  );
}

/** Read the vision model's answer (JSON, possibly with words around it). Null when it can't be read. */
export function parseCastCheck(raw: string): CastCheck | null {
  const m = /\{[^{}]*\}/.exec(raw || "");
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]) as { people?: unknown; mic?: unknown; prop?: unknown; seen?: unknown; twin?: unknown; odd?: unknown; dressed?: unknown; wearsInImage?: unknown; wearsInFrame?: unknown };
    const people = Number(j.people);
    const mic = String(j.mic || "").toLowerCase();
    if (j.people == null || !Number.isFinite(people) || people < 0 || people > 20) return null;
    if (mic !== "none" && mic !== "front" && mic !== "other" && mic !== "several") return null;
    const flags = (v: unknown): boolean[] | undefined => (Array.isArray(v) && v.length <= 3 && v.every((x) => typeof x === "boolean") ? (v as boolean[]) : undefined);
    // (what each one wears, in the reader's few words — kept with the reading, so a "Wrong clothes" flag can be explained)
    const words = (v: unknown): string[] | undefined => (Array.isArray(v) && v.length > 0 && v.length <= 3 && v.every((x) => typeof x === "string") ? (v as string[]).map((x) => x.replace(/\s+/g, " ").trim().slice(0, 90)) : undefined);
    const seen = flags(j.seen), dressed = flags(j.dressed);
    const inImage = words(j.wearsInImage), inFrame = words(j.wearsInFrame);
    return { people: Math.round(people), mic, ...(seen ? { seen } : {}), ...(typeof j.twin === "boolean" ? { twin: j.twin } : {}), ...(dressed ? { dressed } : {}), ...(inImage ? { wearsInImage: inImage } : {}), ...(inFrame ? { wearsInFrame: inFrame } : {}), ...(typeof j.odd === "boolean" ? { odd: j.odd } : {}), ...(typeof j.prop === "boolean" ? { prop: j.prop } : {}) };
  } catch { return null; }
}

/** How wrong a still is, 0 = right: the people it should have (`expectPeople` null = a wide shot where
 *  they are too small to count); every cast member there, each once and nobody blended; nobody doing the
 *  physically impossible; a microphone only where one belongs and only in the singer's hand; and the prop
 *  when the scene has one. A missing or doubled person — or one standing up in a moving car — is worse
 *  than a stray mic. */
export function castFaults(c: CastCheck, expectPeople: number | null, micOk: boolean, performing: boolean, wantProp = false, /** othersAsked: more people than the cast is what was asked */ others: boolean | number = false): number {
  // (with a number asked for, FEWER than the cast and that many is the fault)
  const want = expectPeople == null ? 0 : expectPeople + (typeof others === "number" ? others : 0);
  const count = expectPeople == null || c.people === expectPeople && !others || (others && c.people >= Math.max(want, expectPeople + 1)) ? 0 : others ? 2 + Math.min(3, Math.max(1, want - c.people)) : 2 + Math.min(3, Math.abs(c.people - expectPeople));
  const missing = expectPeople == null ? 0 : 3 * (c.seen || []).filter((s) => s === false).length;
  const twin = expectPeople != null && c.twin === true ? 3 : 0;
  // (someone in the wrong clothes — counted only for someone who IS there, and only in a shot where the
  //  people are big enough to read: a missing person is already counted, and worse)
  const redressed = expectPeople == null ? 0 : 2 * redressedIn(c).length;
  const odd = c.odd === true ? 3 : 0;
  const micWrong = c.mic === "none" ? 0 : c.mic === "front" && micOk && performing ? 0 : c.mic === "front" ? 1 : 2;
  const propGone = wantProp && c.prop === false ? 2 : 0;
  return count + missing + twin + redressed + odd + micWrong + propGone;
}

/** Which of the cast (0 = the first reference picture) are in the still but NOT in their own clothes. */
export function redressedIn(c: CastCheck): number[] {
  return (c.dressed || []).map((d, k) => (d === false && (c.seen || [])[k] !== false ? k : -1)).filter((k) => k >= 0);
}

/** What to tell the picture model when a still came back wrong and is being made again: the fault, named. */
export function castFix(c: CastCheck, expectPeople: number | null, micOk: boolean, performing: boolean, prop?: string, others: boolean | number = false): string {
  const out: string[] = [];
  const gone = expectPeople == null ? [] : (c.seen || []).map((s, k) => (s === false ? ORDINALS[k] : "")).filter(Boolean);
  if (gone.length) out.push(`The person in the ${gone.join(" and ")} reference image is MISSING — put them in, with their own face, hair and clothes`);
  if (expectPeople != null && c.twin === true) out.push(`Nobody appears twice and no two people are blended into one — ${COUNT_WORD[expectPeople] || expectPeople} DIFFERENT people`);
  if (!gone.length && expectPeople != null && c.people < expectPeople) out.push(`ALL ${COUNT_WORD[expectPeople] || expectPeople} people must be clearly visible — leave nobody out`);
  if (!others && expectPeople != null && c.people > expectPeople) out.push(`ONLY ${COUNT_WORD[expectPeople] || expectPeople} people — no extra person and no copy of anyone`);
  if (typeof others === "number" && expectPeople != null && c.people < expectPeople + others) out.push(`There are only ${c.people} people: there must be ${expectPeople + others} — the ${expectPeople === 1 ? "artist" : `${COUNT_WORD[expectPeople] || expectPeople} from the reference images`} and ${others} others, every one clearly visible`);
  const wrongClothes = expectPeople == null ? [] : redressedIn(c).map((k) => ORDINALS[k]).filter(Boolean);
  if (wrongClothes.length) out.push(`The person in the ${wrongClothes.join(" and ")} reference image is in the WRONG CLOTHES — dress them EXACTLY as in their reference image: the same garments, the same colours, nothing added`);
  if (c.odd === true) out.push("Everyone does something a real person could really be filmed doing: people in a vehicle SIT in its seats — nobody stands, walks or dances in or on it; up high, everyone is on solid floor back from the edge, behind a wall or railing");
  if (c.mic !== "none" && !(c.mic === "front" && micOk && performing)) out.push(micOk && performing ? "ONLY the artist holds a microphone — nobody else" : "Remove every microphone");
  if (prop && c.prop === false) out.push(`The ${prop} must be clearly visible`);
  return out.join(". ");
}

/** What the VIDEO model is told about the people in a shot it is about to animate. `costars` = how many
 *  are in the still beside the artist. */
export function castMotionLine(costars: number, performing: boolean, others = false): string {
  const k = Math.max(0, Math.min(MAX_COSTARS, costars));
  if (!k) return "";
  const n = k + 1;
  if (others) return performing ? ` The artist — front and centre — is the ONLY one singing. Everybody else moves to the beat with their mouth closed. Everyone in the first frame stays, in the same clothes and masks — nobody appears, vanishes or is duplicated.` : ` Everyone in the first frame stays, in the same clothes and masks — nobody appears, vanishes or is duplicated — and nobody sings.`;
  return performing
    ? ` The artist — front and centre — is the ONLY one singing: only the artist's mouth forms the words. The ${k === 1 ? "other person dances" : "other two dance"} and move${k === 1 ? "s" : ""} to the beat with ${k === 1 ? "their mouth" : "their mouths"} closed and never sing${k === 1 ? "s" : ""}. The same ${COUNT_WORD[n]} people stay in frame the whole time — nobody appears, vanishes or is duplicated.`
    : ` The same ${COUNT_WORD[n]} people stay in frame the whole time — nobody appears, vanishes or is duplicated — and nobody sings.`;
}

/** The video model must not invent a microphone (it loves to hand a singer one), and must not take away
 *  one that the still already shows. */
export const MIC_MOTION_LINE = " Do NOT add a microphone: if none is visible in the first frame, there is none in the whole shot. If the singer already holds one, they keep holding it the same way, low and clear of the mouth.";
/** The same rule for a cut scene, where nobody sings. */
/** …and where NO microphone belongs the word is never said: told "do NOT add a microphone", the video model drew one into an empty hand
 *  (Wan, "Wok Stay Hot", 2027-01-01 — it takes no negative prompt). The hands are told what they DO, as the still's are (micLine). */
export const HANDS_LINE = " What is in their hands in the first frame is all they ever hold, and what a hand holds it keeps hold of: an empty hand stays empty and open, and moves with the rhythm.";
export const handsLine = (visual: string, performing: boolean): string => (micFits(visual) ? (performing ? MIC_MOTION_LINE : NO_NEW_MIC_LINE) : performing ? HANDS_LINE : HANDS_LINE_QUIET);
/** ("…and moves with the rhythm" was said in the shots nobody sings in too: the hands rapped and the mouth did not) */
export const HANDS_LINE_QUIET = " What is in their hands in the first frame is all they ever hold, and they keep hold of it to the last frame: an empty hand stays empty.";
/** A SHOT THAT IS NOT SUNG DOES NOT LOOK SUNG (the owner, 2027-01-02, of "Proof at Four": "there is some missing lip syncs (hands moving mouth
 *  not) … it looks like he was supposed to in a few of those"): with the mouth told to stay shut, the artist still turned to camera and talked
 *  with their hands through the crew scene and the bread line. */
export const QUIET_HANDS = " This shot is NOT a performance: the artist never raps, sings or talks with their hands to the camera. A hand that holds or plays something in the first frame (an instrument, a case, a wheel, a cup) goes on holding or playing it to the last frame: it is never put down and never disappears. EMPTY hands rest (loose at their sides, in pockets, arms folded) or do exactly what the moment says; they may walk, or nod and rock to the beat. Nobody new comes into the shot: only the people already in the first frame are in it.";
export const NO_NEW_MIC_LINE = " Do NOT add a microphone that is not already in the first frame.";

/* ── WHOSE MOUTH THE LIP-SYNC MODEL MAY DRIVE ──────────────────────────────────────────────────────────
 * The lip-sync model is built for a human face. On a creature it mostly finds no face and leaves the clip
 * as it was — and now and then it finds one for a few frames and pastes a blurred human mouth onto a
 * muzzle (a werewolf's music video, 2026-11-22: three frames at 8.2 s, the rest of both performances
 * untouched). So a singer whose mouth is not a human one keeps the motion clip's own singing — the video
 * model already moves the jaw with the performance — and the lip-sync model is not run on them at all.
 * People are never asked about; a character is looked at once (a ghost bride has a human mouth, a
 * werewolf, a skull and a cartoon puppy do not). */
export const MOUTH_CHECK_PROMPT = `Look at the character in this image. Does it have a HUMAN mouth — human lips on a human-shaped face (a person, or a human-like character such as a ghost, a vampire, a zombie, an elf or a doll)? Answer "other" for an animal's muzzle, snout or beak, a bare skull, a mask or a robot's faceplate, a cartoon animal's mouth, or a face whose mouth cannot be seen. Reply with ONLY this JSON: {"mouth":"human"} or {"mouth":"other"}.`;
/** What the look said — null when it said nothing usable (the caller then changes nothing). */
export function parseMouthCheck(raw: string): "human" | "other" | null {
  const m = /"mouth"\s*:\s*"(human|other)"/i.exec(String(raw || ""));
  return m ? (m[1].toLowerCase() as "human" | "other") : null;
}
/** The file a picture address ends in — how a cast picture is recognised whether it is written as a path
 *  or as a whole address ("/avatars/howl_0.jpg", "https://…/avatars/howl_0.jpg?v=3"). */
export const pictureFile = (u: string | null | undefined): string => String(u || "").split(/[?#]/)[0].split("/").pop() || "";
