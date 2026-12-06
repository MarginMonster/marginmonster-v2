/* ═══════════ THE SHOT GATE · S1 — THE CONTINUITY SHEET v1 (pure; rules and the engine's own readers, no LLM call) ═══════════
 * The twelfth film, "The Pillow's Secret" (2026-12-05): its shot 12 opened on the board's picture of room nine — the old patient
 * lying in bed nine — two shots after VALENTINA had pulled back the blanket and found that bed EMPTY; its shot 2 opened back at
 * the door shot 1 had just walked away from; a stranger walked through shot 6. Nothing in the engine knew what each shot's
 * picture was ALLOWED to hold. This sheet says it, once per film, for every shot: which place, which STATE of that place (the
 * figure in its bed, gone, back in view), how many people the picture may hold, whether anyone may smile or look into the lens,
 * and whether the figure's bed must be empty. The gate (shot-gate.ts) holds every start still, end frame and take against it.
 *
 * Sources, all existing and free: the place keys (film-seeds.ts → placeKeys), the figure's leaving (acted-staging.ts →
 * figureGoneSince — widened HERE, never there, by figureGoneWide: the skeptic's recall cases), the figure in view (figureIn),
 * the smile the words allow (smileSaid, feelingOf), the beat (beatOf), the clock and the door (record only: placeClockNote,
 * placeStateAt). The sheet is rebuilt on every run (it is deterministic) and never checkpointed; the gate hangs each place's
 * picture reads (placeBaseOf) on it once they are made. Every shot index here is the engine's own `i` (from 0); the lines
 * people read say shot i + 1. */
import { beatOf, feelingOf, placeClockNote, shotPlanOf, type Beat } from "./acted-grammar.ts";
import { RETURN_EMPTY_BED, RETURN_OTHER_BED, figureIn, figureLeavesIn, figureNamedIn, smileSaid, wordless } from "./acted-staging.ts";
import { nameTok } from "./character-prompts.ts";
import { splitLine } from "./dialogue-fit.ts";
import { placeKeys, seedHash } from "./film-seeds.ts";
import { placeStateAt } from "./place-state.ts";

export const SHEET_V = 1 as const;

/* ---- types (published first: the gate's server module builds on them) ---- */

/** Where the film's figure is in a state of a place, as the WORDS have it: lying in its bed; in view and not in a bed (the
 *  reveal, a sighting); gone (its bed emptied, or it left); null — the words never put it in this place. */
export type SheetFigure = "in_bed" | "here" | "gone" | null;
/** A STATE of a place: a run of shots in which the figure's place in it does not change. `from`/`to`: its first and last shot
 *  (it may span visits — the film comes back); `shots`: every shot in it; `id`: "<place key>#<no>" (said in lines and records
 *  only — two states are compared by what they SHOW, momentOf, never by id: a state that comes back gets a new id). */
export type SheetState = { id: string; no: number; from: number; to: number; shots: number[]; figure: SheetFigure; bed: "occupied" | "empty" | null; goneAt: number | null };
/** WHAT A PLACE'S OWN PICTURE SHOWS — the gate's three reads of it (COUNT, IN BED, the engine's whoSeen FIGURE): see placeBaseOf. */
export type PlaceBase = { count: number | null; bed: boolean | null; figureSeen: boolean | null; extras: number; bedRule: boolean | null };
export type SheetPlace = {
  key: string;
  /** the shot the place is first come to */
  first: number;
  /** the shot its picture was drawn from (the engine's masterSceneAt(locFirst)) — the figure's leaving is read from after it */
  master: number;
  visits: Array<[number, number]>;
  states: SheetState[];
  /** a bed is said in the place's words */
  hasBed: boolean;
  /** …and only ONE bed, never another (the words' stand-in for the base read's bedRule — busy wards say "beds", "ward") */
  bedAlone: boolean;
  /** record only: what the place's picture is told of its clock (acted-grammar.ts → placeClockNote) */
  clock: string | null;
  /** the gate's reads of the place's picture, hung on the sheet once they are made (placeBaseOf) */
  base?: PlaceBase;
};
export type SheetShot = {
  /** the engine's index (from 0) and the shot's number as people count it (i + 1) */
  i: number;
  n: number;
  place: string;
  /** the id of the place's state this shot STARTS in */
  state: string;
  stateNo: number;
  /** the figure is gone from the place when this shot starts (figureGoneWide) */
  gone: boolean;
  goneAt: number | null;
  /** the figure is in this place by the words, and not gone (in its bed, or in view) */
  figureHere: boolean;
  silent: boolean;
  beat: Beat | null;
  /** the writer's plan for a spoken shot: "two" | "single" | "over" (acted-grammar.ts → shotPlanOf) */
  plan: string | null;
  speaker: string | null;
  restraint: boolean;
  /** the words (or the line's own feeling) let somebody smile in this shot — SMILE is never asked of it */
  smiles: boolean;
  /** the words have somebody look into the lens — LENS is never asked of it */
  lensSaid: boolean;
  /** the cast actors the shot's words name (the engine's actorsInScene), the figure never among them */
  named: string[];
  /** other people the words put in the picture ("a doctor", "two orderlies") — never the two, never the figure */
  others: number;
  /** record only: the place's door as the words have left it when this shot starts (place-state.ts → placeStateAt) */
  door: "open" | "shut" | null;
  /** record only: what each named person wears over the top (the film's own words) */
  wear: Record<string, string>;
  /** WHAT THIS SHOT HANDS ON — its own changes applied (stateAfter) */
  after: Moment;
};
export type ShotSheet = {
  v: typeof SHEET_V;
  hash: string;
  figure: { who: string; look: string } | null;
  people: Record<string, { look: string; wear: string | null }>;
  places: Record<string, SheetPlace>;
  shots: SheetShot[];
  photographed: boolean;
  restraint: boolean;
  twoHander: boolean;
  creature: boolean;
};
/** WHAT A PICTURE OF A PLACE SHOWS, for comparing two moments — by CONTENT, never by state id (the skeptic: a state that comes
 *  back — gone, then back in bed — gets a new id, and the correct in-bed master would have been faulted). `who`: the figure in
 *  its bed, in view out of it, not in the picture ("none" — gone, or its bed empty by the place's own words), or "unknown" — the
 *  words have not named it in this place yet (a writer often opens a place without her: the eleventh film's corridor, shots 1-2;
 *  the S1 review's probe-mention room, whose shot 3 was faulted STATE and SAME-SEED for a correct picture of her in her bed when
 *  the unnamed opening counted as "gone"); `bed`: the figure's bed. "unknown" is never compared (sameMoment: no verdict). */
export type Moment = { place: string; who: "in_bed" | "here" | "none" | "unknown"; bed: "occupied" | "empty" | null };

/** A scene as the sheet reads it (the engine's FilmScene and the fixtures both fit). */
export type SheetScene = { visual?: string | null; caption?: string | null; where?: string | null; beat?: string | null; solo?: unknown; thing?: string | null; reads?: string | null; tone?: string | null; feel?: string | null; who?: ReadonlyArray<string | null | undefined> | null };
export type SheetInput = {
  scenes: ReadonlyArray<SheetScene>;
  /** each shot's place key, as the engine has it (locKeyAt); unset: film-seeds.ts → placeKeys(scenes, topic) */
  placeAt?: ReadonlyArray<string>;
  topic?: string | null;
  /** the film's figure (the threat — its name and its look); null: a film with none */
  figure?: { who: string; look?: string | null } | null;
  /** the two who talk and the story's other people (the leaving reader's guard — never the figure) */
  names?: ReadonlyArray<string>;
  /** …per shot, when the film is two to a place (pairsByPlace) */
  namesAt?: ReadonlyArray<ReadonlyArray<string> | null | undefined>;
  /** the cast's lines ("NAME, look") — what the figure is read in view against (figureIn) */
  cast?: ReadonlyArray<string>;
  /** every cast actor's name (the engine's castActors) — counted where a shot's words name them; unset: `names` */
  castNames?: ReadonlyArray<string>;
  /** is the figure, named, in view in these words? (the engine's figureIn + isTheThing); unset: figureIn against `cast` */
  inView?: (words: string) => boolean;
  /** the shot each place's picture was drawn from (masterSceneAt(locFirst)); unset: the place's first shot */
  masterAt?: Readonly<Record<string, number>>;
  restraint?: boolean;
  photographed?: boolean;
  /** two people to a place (isTwoHander); unset: true */
  twoHander?: boolean;
  /** a creature in the cast */
  creature?: boolean;
  /** a world of its own (Fantasy — FilmTemplate.ownWorld): its place's clock is recorded in its insert's own words, as the place
   *  picture is told it (the overfit audit's review, 2026-12-06 — §3.5; the owner: "millions of films … all realms") */
  ownWorld?: boolean;
  looks?: Readonly<Record<string, string>>;
  wear?: Readonly<Record<string, string>>;
  env?: Record<string, string | undefined>;
};

/* ---- small words ---- */

const one = (s: unknown): string => (typeof s === "string" ? s : s == null ? "" : String(s)).replace(/\s+/g, " ").trim();
const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (k: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])${esc(k)}(?![\\p{L}\\p{N}])`, "iu");

/* ---- THE FIGURE GONE, READ WIDER (the skeptic's recall cases) ----
 * The landed reader (acted-staging.ts → figureGoneSince) was measured only for false alarms. The judge's own probe found it
 * returns null for "The old patient in bed nine climbs out and walks out the door." — a script phrased that way would never
 * have BED or STATE asked, and the film's biggest fault (the patient back in bed) would ship. Widened HERE, never there (its
 * lines are pinned): a figure named as the SUBJECT of a body-leaving verb — climbs, slips or creeps OUT; walks, wanders,
 * shuffles or steps OUT or OFF; gets up and leaves; leaves (at a clause's end, or the ward, room or corridor); has left; is no
 * longer there. One clause (a comma, a mark or a subordinating word ends one — never "and": "gets up and leaves" is one), the
 * figure first in it (nobody of the two before it, nor "she"/"he"), and nothing between the figure and the verb that hands the
 * leaving to somebody else (one of the two, a pronoun, a verb of watching or letting) or denies it ("never", "tries to"). The
 * skeptic's eleven ordinary lines and the judge's eight stay null — tests/shot-sheet.test.ts pins them. */
/** (an OUT-verb is a leaving only with where it goes: the clause's end, "and …", out of the room, ward, door, bed, window or
 *  sight, out (or through) the door or window, out into the corridor or the night. Never "out from under the bed", "out of the
 *  shadows", "out of the dark corner", "out from behind the curtain" — that is the figure APPEARING — nor an out-verb with an
 *  object, "slips out a thin hand from under the blanket": she is still lying in her bed. Read as gone, the shots after it wanted
 *  her bed empty, and R-BED would have drawn her OUT of the bed she lies in — the S1 review's probe-walk and probe-hand lines.) */
const OUT_TO = /out(?:\s+[a-z]+ly)?(?=\s*$|\s+and\b|\s+(?:of|from)\s+(?:the\s+|her\s+|his\s+|its\s+|their\s+)?(?:room|ward|door|doorway|building|house|bed|window|corridor|hall|hallway|sight|view|frame|picture)\b|\s+(?:through\s+)?(?:the|her|his|its|their)\s+(?:door|doorway|window)\b|\s+into\s+(?:the\s+)?(?:corridor|hall|hallway|night|dark|darkness)\b)/;
/* (THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "millions of films made with all realms of generations and requests": "turns
 *  left", "the falling leaves" and "steps off the curb toward them" were read as the figure GONE — a word at a clause's end, and
 *  "off", were enough. A direction or a leaf is no leaving, and stepping off a kerb, a step or a bus — or off TOWARD somebody —
 *  is coming, not going.) */
const OFF_NOT_GONE = String.raw`(?!\s+(?:the\s+|a\s+|her\s+|his\s+|its\s+|their\s+)?(?:curb|kerb|pavement|sidewalk|steps?|stairs?|stool|ladder|bus|train|tram|platform|porch|stage|path|road|boat|ramp|ledge|bottom\s+step)\b)(?![^,;.!?]*\b(?:toward|towards|closer|nearer)\b)`;
const LEFT_NOT_GONE = String.raw`(?<!\b(?:turns?|turned|turning|veers?|veered|bears?|bore|keeps?|kept|swerves?|swerved|glances?|glanced|looks?|looked|the|on\s+the|to\s+the|falling|fallen|fall|dead|dry|autumn|green|tea|few|some|of|its|her|his|their)\s+)`;
export const GONE_WIDE = new RegExp(String.raw`\b(?:climbs?|climbed|clambers?|clambered|crawls?|crawled|slips?|slipped|sneaks?|sneaked|snuck|creeps?|crept)\s+(?:[a-z]+ly\s+)?${OUT_TO.source}|\b(?:walks?|walked|wanders?|wandered|shuffles?|shuffled|limps?|limped|staggers?|staggered|steps?|stepped)\s+(?:[a-z]+ly\s+)?(?:${OUT_TO.source}|off\b${OFF_NOT_GONE})|\b(?:gets?|got)\s+up\s+and\s+(?:leaves?|left|goes|went|walks?\s+(?:out|off)|wanders?\s+(?:out|off)|slips?\s+out)\b|${LEFT_NOT_GONE}\b(?:leaves?|left)(?=\s*$)|\b(?:leaves?|left)\s+(?:the\s+)?(?:ward|room|corridor|hallway|building|house)\b|\bhas\s+(?:already\s+)?left\b|\bis\s+no\s+longer\s+(?:there|here|in\s+the\s+room)\b`, "i");
/** (…and a bare "steps out" in a sentence that says where she comes out FROM — "From the shadows, the old patient steps out." —
 *  is her appearing too) */
const APPEAR_FROM = /\b(?:from|out\s+of)\s+(?:under|beneath|behind|inside|within|(?:the\s+|a\s+|her\s+|its\s+)?(?:shadows?|dark|darkness|gloom|mist|fog|(?:dark\s+)?corners?|closet|wardrobe|cupboard|curtains?))\b/i;
const WIDE_CLAUSE = /\s*[,;:.!?—–]\s*|\s+(?=(?:but|while|as|when|whereas|yet|until|before|after|so|because|though|although|then)\s)/i;
const WIDE_NOT = /\b(?:never|not|no|cannot|won't|doesn't|didn't|refuses?|tries|tried|trying|wants?|wanted|about|begins?|starts?|starting|unable|almost|nearly)\b|n['’]t\b/i;
const WIDE_OTHER = /\b(?:she|he|they|someone|somebody|nobody|everyone|watch(?:es|ed)?|sees?|saw|hears?|heard|lets?|makes?|made|helps?|helped|tells?|told|asks?|asked|feels?|felt|follows?|followed)\b/i;
const NAME_STOP = new Set(["the", "a", "an", "in", "of", "on", "at", "by", "with", "to", "from", "and", "her", "his", "their", "its"]);
/** Is the figure, named in the clause and its subject, the one who LEAVES in these words — by the wider verbs only? */
export function figureLeavesWide(words: string | null | undefined, figure: string | null | undefined, names: ReadonlyArray<string | null | undefined> = []): boolean {
  const fig = one(figure).toLowerCase();
  if (!fig) return false;
  const keys = [fig, ...new Set(fig.split(/[^\p{L}\p{N}]+/u).filter((k) => k && !NAME_STOP.has(k)))];
  const tokens = names.map((n) => one(n).split(/\s+/)[0]).filter(Boolean);
  for (const sentence of one(words).split(/(?<=[.!?])\s+/)) for (const clause of sentence.split(WIDE_CLAUSE)) {
    const m = GONE_WIDE.exec(clause);
    if (!m) continue;
    if (/\bout\b/i.test(m[0]) && !/^(?:gets?|got)\b/i.test(m[0]) && /^\s*(?:and\b|$)/i.test(clause.slice(m.index + m[0].length)) && APPEAR_FROM.test(sentence)) continue;
    const before = clause.slice(0, m.index);
    if (!figureNamedIn(before, fig)) continue;
    const low = before.toLowerCase();
    let start = Infinity, end = -1;
    for (const k of keys) for (const hit of low.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${esc(k)}(?![\\p{L}\\p{N}])`, "gu"))) {
      start = Math.min(start, hit.index ?? 0);
      end = Math.max(end, (hit.index ?? 0) + hit[0].length);
    }
    if (end < 0) continue;
    // (the figure is the clause's subject: nobody of the two, and no "she"/"he", before its first mention; never "the old patient's …")
    const lead = before.slice(0, start);
    if (tokens.some((t) => word(t).test(lead)) || /\b(?:she|he|they)\b/i.test(lead)) continue;
    const between = before.slice(end);
    if (/^['’]s?\b/.test(between)) continue;
    if (tokens.some((t) => word(t).test(between)) || WIDE_NOT.test(between) || WIDE_OTHER.test(between)) continue;
    return true;
  }
  return false;
}
/** WHEN THE FIGURE WENT — figureGoneSince (acted-staging.ts) exactly, with the wider leaving verbs added: a gone the landed
 *  reader finds is found here at the same shot; the wider verbs only ADD. A change at shot j counts from shot j + 1 (the words
 *  of a shot say what happens IN it); a shot whose words put the figure back in view — the shot `to` too — and it is not gone. */
export function figureGoneWide(o: { visuals: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; figure: string | null | undefined; from: number; to: number; names?: ReadonlyArray<string | null | undefined>; inView?: (words: string) => boolean }): { at: number; words: string; bed: boolean; why: "bed" | "leaves" } | null {
  const fig = one(o.figure);
  if (!fig || o.from < 0 || o.to <= o.from || o.to >= o.places.length) return null;
  let gone: { at: number; words: string; bed: boolean; why: "bed" | "leaves" } | null = null;
  for (let j = o.from + 1; j <= o.to; j++) {
    if (o.places[j] !== o.places[o.to]) continue;
    const v = one(o.visuals[j]);
    const bed = RETURN_EMPTY_BED.test(v) && !RETURN_OTHER_BED.test(v);
    const leaves = !bed && (figureLeavesIn(v, fig, o.names || []) || figureLeavesWide(v, fig, o.names || []));
    if (j < o.to && (bed || leaves)) { gone = { at: j, words: v, bed: bed || /\bbeds?\b/i.test(`${v} ${fig}`), why: bed ? "bed" : "leaves" }; continue; }
    if (gone && !bed && o.inView?.(v)) gone = null;
  }
  return gone;
}

/* ---- the words of a shot ---- */

/** A look into the lens the WORDS ask for — then LENS is never asked of that shot. */
export const LENS_SAID = /\b(?:(?:to|into|at|toward|towards)\s+(?:the\s+)?(?:camera|lens)|(?:looks?|looking|stares?|staring|glances?|glancing|gazes?|gazing|turns?|turning)\s+(?:straight\s+|right\s+|directly\s+)?(?:at|toward|towards)\s+(?:us|the\s+viewer|the\s+audience)|breaks?\s+the\s+fourth\s+wall)\b/i;
export const lensSaid = (t: string | null | undefined): boolean => LENS_SAID.test(one(t));
/** (the figure, lying or up — read in the words right AFTER its mention, its own name's rest taken off them: "the old patient in
 *  bed nine lies rigid" lies, "THE OLD PATIENT IN BED NINE stands pressed into the shadow" is up; the twelfth film's shot 1 has
 *  the two "step quietly toward bed nine" first — their step is never hers) */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "a patient back in bed is extremely specific yo": "lies about where he was" and
//  "lies to her" were read as lying IN BED — a lie told is no lying down; and sheetOf reads it only where the place has a bed)
const LIES = /\b(?:lies|lying|lay|laid|asleep|sleeps|sleeping|tucked|propped|bedridden)\b(?!\s+(?:about|to|for|through|under\s+oath)\b)|\b(?:back\s+)?in\s+(?:the\s+|her\s+|his\s+|its\s+|their\s+)?bed\b/i;
const UP = /\b(?:stands?|standing|stood|sits?\s+up|sitting\s+up|walks?|walking|crouch\w*|pressed\s+into|steps?|stepping|shuffl\w*|wanders?|hovers?|looms?)\b/i;
const PERSON_NOUN = /^(?:woman|man|girl|boy|child|kid|lady|figure|person|patient|nurse|doctor|stranger|priest|nun|soldier|ghost|mother|father|sister|brother|bride|widow|creature|thing|shape)$/i;
const nounsOf = (t: string): string[] => one(t).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => PERSON_NOUN.test(w));
function figureLies(words: string, figure: string, look: string): boolean {
  const w = one(words);
  const nameWords = one(figure).toLowerCase().split(/\s+/).filter(Boolean);
  const head = nounsOf(figure)[0] || nameWords.find((x) => !NAME_STOP.has(x)) || "";
  if (head) {
    const rest = nameWords.slice(nameWords.lastIndexOf(head) + 1).join(" ");
    for (const m of w.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${esc(head)}(?![\\p{L}\\p{N}])`, "giu"))) {
      let after = w.slice((m.index ?? 0) + m[0].length).split(/[,;.!?—–]/)[0].trim();
      if (rest && after.toLowerCase().startsWith(rest)) after = after.slice(rest.length);
      after = after.split(/\s+/).slice(0, 8).join(" ");
      if (UP.test(after)) return false;
      if (LIES.test(after)) return true;
    }
  }
  return LIES.test(`${figure} ${look}`);
}
/** (other people the words put in the picture — an indefinite, definite or possessive person-noun ("a waitress", "the
 *  bartender", "their neighbor", "Mei's mom"), never a possessive itself, never a picture of one, never the figure's own words,
 *  never one of the cast named right after it ("her husband Omar"). Generous on purpose: a person counted that is not there only
 *  lets a picture hold one more; one not counted that IS there buys a retake for nothing — the S1 review: a comedy's waitress,
 *  bartender, barista, driver, teacher went uncounted (the list knew only the twelfth film's hospital and police), so COUNT read
 *  3 > 2 on a correct picture, retook it and flagged it, shot after shot, until the film's retakes were gone.) */
// (…and THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "millions of films made with all realms of generations and requests": an
//  assistant, the fans, "a square full of tourists" still went uncounted — "full of", "crowded with", "packed with" are said of a
//  crowd as often as "some", and a film's extras are its genre's own people.)
const PEOPLE = /\b(a|an|another|one|two|three|four|some|several|many|other|full\s+of|crowded\s+with|packed\s+with|filled\s+with|lots\s+of|dozens\s+of|hundreds\s+of|the|his|her|their|our|my|your|(?!(?:it|that|he|she|there|here|what|who|where|let)['’]s\b)\p{L}+['’]s)\s+(?:[a-z-]+\s+){0,2}?(assistant|assistants|fans|spectator|spectators|onlooker|onlookers|bystander|bystanders|reporter|reporters|photographer|photographers|colleague|colleagues|coworker|coworkers|friend|friends|man|woman|men|women|girl|girls|boy|boys|child|children|kid|kids|baby|babies|toddler|toddlers|teen|teens|teenager|teenagers|nurse|nurses|doctor|doctors|surgeon|surgeons|paramedic|paramedics|orderly|orderlies|guard|guards|bouncer|bouncers|stranger|strangers|visitor|visitors|patient|patients|person|people|figure|figures|officer|officers|cop|cops|detective|detectives|sheriff|deputy|janitor|priest|nun|soldier|soldiers|crowd|waiter|waiters|waitress|waitresses|bartender|bartenders|barman|barmaid|barista|baristas|cashier|cashiers|clerk|clerks|receptionist|receptionists|driver|drivers|cabbie|chef|chefs|cook|cooks|host|hosts|hostess|manager|boss|landlord|landlady|maid|nanny|butler|teacher|teachers|student|students|pupil|pupils|customer|customers|guest|guests|diners|patron|patrons|passenger|passengers|shopper|shoppers|tourist|tourists|passer-by|passers-by|passerby|passersby|pedestrian|pedestrians|worker|workers|neighbou?r|neighbou?rs|mom|moms|mum|mums|mother|mothers|dad|dads|father|fathers|parent|parents|husband|husbands|wife|wives|son|sons|daughter|daughters|sister|sisters|brother|brothers|grandmother|grandfather|grandma|grandpa|granny|aunt|uncle|cousin|cousins|lady|ladies|gentleman|gentlemen|guy|guys)(?![\p{L}'’])/giu;
const IMAGE_OF = /\b(?:photo|photograph|picture|painting|portrait|poster|drawing|image|doll|statue|reflection|shadow|silhouette|sign|chart|file|folder|note)\b/i;
/** (a plural person-noun, "the guests", "their kids": at least two) */
const PLURAL_NOUN = /(?:[^s]s|men|children|people|wives)$/i;
/** (a person-noun that only names a THING — "the guest room", "the passenger seat", "a nurse station": nobody) */
const NOUN_OF_THING = /^\s+(?:rooms?|seat|beds?|station|desk|booth|lounge|quarters|uniforms?|badges?|cart|trolley|list|lot|entrance)\b/i;
/** `skip`: the figure's own words (its name, its look); `known`: the person-nouns the figure and the two go by ("patient",
 *  "woman", "man") — "the woman" (or "her patient") said of one already in the picture is never another person; "a woman" is.
 *  `castToks`: the cast's name tokens — "her husband Omar" is Omar, never another person. */
function othersIn(words: string, skip: ReadonlyArray<string>, known: ReadonlySet<string>, castToks: ReadonlyArray<string> = []): number {
  const w = one(words);
  let n = 0;
  for (const m of w.matchAll(PEOPLE)) {
    const at = m.index ?? 0;
    const text = m[0].toLowerCase();
    if (skip.some((s) => s && (s.includes(text) || text.includes(s)))) continue;
    const rest = w.slice(at + m[0].length);
    if (/^['’]/.test(rest) || NOUN_OF_THING.test(rest)) continue;
    const det = m[1].toLowerCase(), noun = m[2].toLowerCase();
    if ((det === "the" || /^(?:his|her|their|our|my|your)$/.test(det) || /['’]s$/.test(det)) && known.has(noun.replace(/(?:men)$/, "man").replace(/s$/, ""))) continue;
    const next = /^\s*,?\s*(\p{L}+)/u.exec(rest)?.[1]?.toLowerCase();
    if (next && castToks.includes(next)) continue;
    if (IMAGE_OF.test(w.slice(Math.max(0, at - 40), at).split(/\s+/).slice(-4).join(" "))) continue;
    const num = det === "two" ? 2 : det === "three" ? 3 : det === "four" ? 4 : 0;
    n += num || (noun === "people" || noun === "crowd" ? 2 : /^(?:a|an|another|one)$/.test(det) ? 1 : det === "some" || det === "several" || PLURAL_NOUN.test(noun) ? 2 : 1);
  }
  return n;
}

/* ---- THE SHEET ---- */

/** THE CONTINUITY SHEET of a film — see the head of this file. */
export function sheetOf(o: SheetInput): ShotSheet {
  const scenes = o.scenes || [];
  const n = scenes.length;
  const places = o.placeAt && o.placeAt.length === n ? o.placeAt.map((p) => one(p)) : placeKeys(scenes, o.topic);
  const fig = o.figure && one(o.figure.who) ? { who: one(o.figure.who), look: one(o.figure.look) } : null;
  const names = (o.names || []).map(one).filter(Boolean);
  const cast = (o.cast || []).map(one).filter(Boolean);
  const castNames = (o.castNames || names).map(one).filter(Boolean).filter((c) => !fig || nameTok(c) !== nameTok(fig.who));
  const inView = o.inView || ((v: string): boolean => !!fig && !!figureIn(v, { speakers: names, cast, names }));
  const visuals = scenes.map((s) => one(s?.visual));
  const restraint = !!o.restraint, photographed = !!o.photographed, twoHander = o.twoHander !== false, creature = !!o.creature;

  // (each place: its first shot, the shot its picture was drawn from, its visits, its beds)
  const placeList: SheetPlace[] = [];
  const byKey: Record<string, SheetPlace> = {};
  for (let i = 0; i < n; i++) {
    const k = places[i];
    let p = byKey[k];
    if (!p) {
      const shotsHere = places.map((x, j) => (x === k ? j : -1)).filter((j) => j >= 0);
      const words = [one(scenes[i]?.where), ...shotsHere.map((j) => visuals[j])].join(" . ");
      const hasBed = /\bbeds?\b/i.test(words);
      const where = one(scenes[i]?.where);
      const masterAt = o.masterAt?.[k];
      let clock: string | null = null;
      try { clock = placeClockNote(scenes, { places, at: k, env: o.env, ...(o.ownWorld ? { digital: false } : {}) }) || null; } catch { clock = null; }
      p = byKey[k] = {
        key: k, first: i, master: typeof masterAt === "number" && masterAt >= 0 && masterAt < n && places[masterAt] === k ? masterAt : i,
        visits: [], states: [], hasBed,
        bedAlone: hasBed && !/\bbeds\b/i.test(where) && !/\bward\b/i.test(where) && !RETURN_OTHER_BED.test(words),
        clock,
      };
      placeList.push(p);
    }
    const last = p.visits[p.visits.length - 1];
    if (last && last[1] === i - 1) last[1] = i; else p.visits.push([i, i]);
  }

  // (WHEN THE FIGURE IS GONE: at the START of shot i — figureGoneWide to i; and once shot i is done — its own words applied too:
  //  figureGoneWide over a shot after it, in the same place, with no words of its own)
  const namesFor = (i: number): ReadonlyArray<string> => (o.namesAt?.[i]?.length ? o.namesAt[i]! : names);
  const goneOf = (i: number, after: boolean) => !fig ? null : figureGoneWide({
    visuals: after ? [...visuals.slice(0, i + 1), ""] : visuals, places: after ? [...places.slice(0, i + 1), places[i]] : places,
    figure: fig.who, from: byKey[places[i]].master, to: after ? i + 1 : i, names: namesFor(i), inView,
  });
  const startGone = visuals.map((_, i) => goneOf(i, false));
  // (the place's own words — its `where`, the shot its picture was drawn from — say its bed is empty from the start: the eleventh
  //  film's room nine, "with an empty bed")
  const emptyFromStart = (p: SheetPlace): boolean => {
    const w = `${one(scenes[p.first]?.where)} . ${visuals[p.master]}`;
    return p.hasBed && RETURN_EMPTY_BED.test(w) && !RETURN_OTHER_BED.test(w);
  };
  const momentFor = (i: number, after: boolean): { figure: SheetFigure; bed: "occupied" | "empty" | null; goneAt: number | null } => {
    if (!fig) return { figure: null, bed: null, goneAt: null };
    const k = places[i];
    const p = byKey[k];
    const g = after ? goneOf(i, true) : startGone[i];
    if (g) return { figure: "gone", bed: g.bed ? "empty" : null, goneAt: g.at };
    // (not gone: the figure as the LATEST words here that put it in view have it — lying in its bed, or up out of it; words that
    //  never put it in view here: not in this place. Its bed is empty once it has been gone here, or when the place says so.)
    let lastSeen = -1, wasGone = false;
    for (let j = p.first; j <= i; j++) {
      if (places[j] !== k) continue;
      if (inView(visuals[j])) lastSeen = j;
      if (startGone[j]) wasGone = true;
    }
    if (lastSeen < 0) return { figure: null, bed: emptyFromStart(p) ? "empty" : null, goneAt: null };
    // (…lying IN BED only where this place has a bed — the overfit audit, §4.6)
    if (p.hasBed && figureLies(visuals[lastSeen], fig.who, fig.look)) return { figure: "in_bed", bed: "occupied", goneAt: null };
    return { figure: "here", bed: wasGone || emptyFromStart(p) ? "empty" : null, goneAt: null };
  };

  // (the states of each place: a new one wherever what the picture shows changes)
  const startOf: Array<{ figure: SheetFigure; bed: "occupied" | "empty" | null; goneAt: number | null }> = [];
  const stateOf: SheetState[] = [];
  for (let i = 0; i < n; i++) {
    const p = byKey[places[i]];
    const m = momentFor(i, false);
    startOf[i] = m;
    const cur = p.states[p.states.length - 1];
    if (cur && cur.figure === m.figure && cur.bed === m.bed) { cur.to = i; cur.shots.push(i); stateOf[i] = cur; continue; }
    const st: SheetState = { id: `${p.key}#${p.states.length + 1}`, no: p.states.length + 1, from: i, to: i, shots: [i], figure: m.figure, bed: m.bed, goneAt: m.goneAt };
    p.states.push(st);
    stateOf[i] = st;
  }

  // (the person-nouns already in the picture: the figure's, and the two's own looks — "a glamorous Latina woman", "a … man")
  const known = new Set<string>([...nounsOf(`${fig?.who || ""} ${fig?.look || ""}`), ...cast.filter((c) => names.some((nm) => nameTok(nm) === nameTok(c))).flatMap((c) => nounsOf(c))]);
  const castToks = [...new Set([...castNames, ...names].map((c) => nameTok(c)).filter(Boolean))];
  const shots: SheetShot[] = [];
  for (let i = 0; i < n; i++) {
    const s = scenes[i] || {};
    const k = places[i];
    const st = stateOf[i];
    const caption = one(s.caption);
    const silent = wordless(caption);
    const speaker = silent ? null : one(splitLine(caption).name) || null;
    const hay = `${visuals[i]} ${caption}`;
    const named = castNames.filter((c) => { const t = nameTok(c); return !!t && word(t).test(hay); });
    const skip = [fig?.who.toLowerCase() || "", fig?.look.toLowerCase() || ""].filter(Boolean);
    const others = othersIn(visuals[i], skip, known, castToks);
    const feel = feelingOf({ feel: s.feel, tone: s.tone });
    // (the door, record only: what the words have left it since the film came to this place in this visit)
    const visitFrom = byKey[k].visits.find(([a, b]) => i >= a && i <= b)?.[0] ?? i;
    let door: "open" | "shut" | null = null;
    try { door = placeStateAt(scenes, i, (j) => j >= visitFrom && places[j] === k)?.openings.find((x) => /\bdoors?\b/i.test(x.what))?.now ?? null; } catch { door = null; }
    const wear: Record<string, string> = {};
    for (const c of named) { const w = one(o.wear?.[c]); if (w) wear[c] = w; }
    const am = momentFor(i, true);
    shots.push({
      i, n: i + 1, place: k, state: st.id, stateNo: st.no,
      gone: st.figure === "gone", goneAt: startOf[i].goneAt,
      figureHere: st.figure === "in_bed" || st.figure === "here",
      silent, beat: beatOf(s), plan: shotPlanOf(s), speaker, restraint,
      smiles: smileSaid(hay) || feel.smile,
      lensSaid: lensSaid(visuals[i]),
      named, others, door, wear,
      after: { place: k, who: whoOf(am.figure, am.bed), bed: am.bed },
    });
  }

  const people: Record<string, { look: string; wear: string | null }> = {};
  for (const c of castNames) people[c] = { look: one(o.looks?.[c]), wear: one(o.wear?.[c]) || null };
  const hash = seedHash(JSON.stringify({ s: scenes.map((s) => [one(s?.visual), one(s?.caption), one(s?.where), one(s?.beat)]), places, fig, names, castNames, restraint, photographed, twoHander, creature }));
  return { v: SHEET_V, hash, figure: fig, people, places: Object.fromEntries(placeList.map((p) => [p.key, p])), shots, photographed, restraint, twoHander, creature };
}

/* ---- moments: what a picture of a place shows, compared by content ---- */

/** (a state's figure as a picture shows it: no figure by the words — "none" when the place's own words empty its bed (the
 *  eleventh film's room nine), else "unknown": never named here yet is not "gone") */
const whoOf = (f: SheetFigure, bed: SheetState["bed"]): Moment["who"] => (f === "in_bed" ? "in_bed" : f === "here" ? "here" : f === "gone" || bed === "empty" ? "none" : "unknown");
/** THE MOMENT SHOT `i` STARTS IN — what its start still must show of its place. */
export function momentAt(sheet: ShotSheet, i: number): Moment | null {
  const s = sheet.shots[i];
  if (!s) return null;
  const st = sheet.places[s.place]?.states.find((x) => x.id === s.state);
  return st ? { place: s.place, who: whoOf(st.figure, st.bed), bed: st.bed } : null;
}
/** WHAT SHOT `i` HANDS ON — the moment its last frame shows: its start, with its own changes applied (the bed it empties is
 *  empty, the figure it sends off is gone). The skeptic's fix: a take's end was stamped with the shot's START state, so the shot
 *  that carries on from the frame where the bed was just found empty was faulted for a correct continuation. In the same place
 *  this is the next shot's start, unless the next shot's own words put the figure back in view (then that shot's start picture
 *  must show it, and a frame that does not is rightly not its start). */
export function stateAfter(sheet: ShotSheet, i: number): Moment | null {
  return sheet.shots[i]?.after ?? null;
}
/** ARE TWO MOMENTS THE SAME PICTURE OF THE PLACE? true / false; null — they cannot be told apart (another place, or the bed's
 *  state unknown on one side while who is in it agrees, or the figure not yet named on either side — then only two beds the
 *  words set, and differ, tell them apart). Never by state id. */
export function sameMoment(a: Moment | null | undefined, b: Moment | null | undefined): boolean | null {
  if (!a || !b || a.place !== b.place) return null;
  if (a.who === "unknown" || b.who === "unknown") return a.bed && b.bed && a.bed !== b.bed ? false : null;
  if (a.who !== b.who) return false;
  if (a.bed && b.bed && a.bed !== b.bed) return false;
  return true;
}

/* ---- THE PLACE'S OWN PICTURE, READ (the gate's three base reads: COUNT, IN BED, whoSeen FIGURE) ---- */

/** What the place's picture holds, for every later question there: `extras` — people beyond the two (and the figure, when it
 *  is seen) the board's picture was approved with (a busy ward's), so they are allowed; `bedRule` — the only one lying in a bed
 *  there is the figure (someone lies in a bed exactly when the figure is seen), so IN BED can be asked once the figure is gone;
 *  never when somebody else may lie in a bed (extras beside a bed). A read that could not be made: null (the words decide). */
export function placeBaseOf(count: number | null | undefined, bedYes: boolean | null | undefined, figureSeen: boolean | null | undefined, figureInThisPlace = true): PlaceBase {
  const c = typeof count === "number" && Number.isFinite(count) && count >= 0 ? Math.round(count) : null;
  const b = typeof bedYes === "boolean" ? bedYes : null;
  const seen = typeof figureSeen === "boolean" ? figureSeen && figureInThisPlace : null;
  const extras = c === null ? 0 : Math.max(0, c - 2 - (seen ? 1 : 0));
  const bedRule = b === null || seen === null ? null : b === seen && !(b && extras > 0);
  return { count: c, bed: b, figureSeen: seen, extras, bedRule };
}
/** (the sheet with a place's base reads hung on it — a new sheet, the old one untouched) */
export function withBase(sheet: ShotSheet, key: string, base: PlaceBase): ShotSheet {
  const p = sheet.places[key];
  if (!p) return sheet;
  return { ...sheet, places: { ...sheet.places, [key]: { ...p, base } } };
}
/** May IN BED be asked in this place? The base read's rule; with none (unread), the words': one bed, never a ward's. */
export const bedRuleOf = (p: SheetPlace | null | undefined): boolean => !!p && (p.base?.bedRule ?? p.bedAlone);

/** ONE LOG LINE for a shot — "SHEET room nine #2 (gone since 10) max 2 asks SMILE LENS COUNT BED". `facts` (shot-gate.ts →
 *  factsAt) adds the head-count and the questions; a question that is only recorded is said in lower case. */
export function sheetLine(sheet: ShotSheet, i: number, facts?: { maxPeople: number; ask: Record<string, boolean>; decide: Record<string, boolean> } | null): string {
  const s = sheet.shots[i];
  if (!s) return "SHEET -";
  const st = sheet.places[s.place]?.states.find((x) => x.id === s.state);
  const what = st?.figure === "gone" ? ` (gone since ${(s.goneAt ?? 0) + 1})` : st?.figure === "in_bed" ? " (in bed)" : st?.figure === "here" ? " (in view)" : "";
  const asks = facts ? Object.keys(facts.ask).filter((q) => facts.ask[q]).map((q) => (facts.decide[q] ? q.toUpperCase() : q.toLowerCase())) : [];
  return `SHEET ${s.place.slice(0, 32)} #${s.stateNo}${what}${facts ? ` max ${facts.maxPeople} asks ${asks.length ? asks.join(" ") : "none"}` : ""}`.slice(0, 200);
}
