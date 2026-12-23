import { talkLikePeople, VIDEO_PROMPT_RULE } from "./natural-lines.ts";
import { scriptShotSeconds, seenOnly, shotFloor } from "./lean-scenes.ts";
import { PLACE_WORDS_MAX, whereCut } from "./film-length.ts";
/* THE HEAD WRITER'S PASS (2026-12-07 — the owner, after "Fluent Through Omar" and "Fluent In Front Of Her": "makes no actual
 * sense", "It's not even funny", "Why in the fuck can't you figure this shit out"). Rules told to the writer one at a time
 * fixed one fault per film and the next fault came through. So every lean (English) script now gets ONE more read before it
 * reaches the storyboard: a head writer who checks the whole script against the IDEA — does every line keep the premise, does
 * a viewer follow it start to finish, does it land for its genre (a comedy is FUNNY), clocks and screens — and rewrites the
 * lines (and a shot's VISUAL where it must) that fail. The shape stays: the same shots, the same speaker on each, no line
 * much longer than it was — so the seating, the board and the length still hold.
 *
 * Pure: the ask and the taking. The model call is the caller's (film-engine.server.ts). Any trouble: the script as written. */

export type ReviewShot = { caption?: string | null; visual?: string | null; beat?: string | null; where?: string | null };

const LABEL = /^\s*([^:]{1,40}):\s*([\s\S]*)$/;
/** A talking film that came back (almost) all silent — fewer than half its shots have a line ("Two Men Lifting", 2026-12-07:
 *  six shots, not one line, and the head writer was not allowed to give a silent shot one). */
export const tooQuiet = (scenes: ReadonlyArray<ReviewShot>): boolean => scenes.length > 1 && scenes.filter((s) => LABEL.test(String(s.caption || "")) && /[\p{L}\p{N}]/u.test(String(s.caption || "").replace(LABEL, "$2"))).length * 2 < scenes.length;
const wordsIn = (s: string): number => String(s || "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const sheetOf = (scenes: ReadonlyArray<ReviewShot>): string => scenes.map((s, i) => {
  const m = LABEL.exec(String(s.caption || ""));
  const said = m ? `${m[1].trim()}: "${m[2].trim()}"` : "(nobody speaks)";
  const where = String(s.where || "").replace(/\s+/g, " ").trim();
  return `${i + 1}. ${where ? `WHERE: ${where}\n   ` : ""}VISUAL: ${String(s.visual || "").replace(/\s+/g, " ").trim()}\n   LINE: ${said}`;
}).join("\n");

/* THE COLD READ (2026-12-07 — the owner, of "Three Car Lengths": "not understandable without reading the prompt"). The
 * joke was that the interviewer is the driver he cut off that morning — and nothing in the film ever said so. The head
 * writer, reading WITH the idea, could not see the hole: it knew the backstory. So a second reader gets ONLY what a viewer
 * gets — what is seen and what is said, never the idea — and says what it thinks happens and what the joke is. Where that
 * misses the idea, the head writer is handed the misreading and fixes it. */
export function coldReadAsk(o: { genre: string; scenes: ReadonlyArray<ReviewShot> }): string {
  return [
    `You are watching a short ${o.genre} film for the first time. You know NOTHING except what is below: what each shot shows and what is said. Do not guess generously — if something is not shown or said, you do not know it.`,
    `THE FILM:\n${sheetOf(o.scenes)}`,
    `Return "story": in two sentences, who these people are to each other and what happens; "point": ${/comedy/i.test(o.genre) ? "the joke — what is funny, in one sentence (\"none I could see\" if nothing)" : "the turn — what changes, in one sentence"}; "lost": every moment where you did not understand what a line refers to or why someone says it (empty if none); "broken": every moment the film contradicts ITSELF — someone speaks as if they are somewhere they are not (\"don't come down\" to a person already down there), reacts to something they could not see, says their own name to someone else, mentions a thing never shown or heard before, or a light, door or object is back the way it was without anyone changing it (empty if none).`,
  ].join("\n\n");
}
export const COLD_READ_SCHEMA = {
  type: "object",
  properties: { story: { type: "string" }, point: { type: "string" }, lost: { type: "array", items: { type: "string" } }, broken: { type: "array", items: { type: "string" } } },
  required: ["story", "point", "lost", "broken"],
  additionalProperties: false,
} as const;
/** The cold reading as the head writer is handed it — or "" when it found nothing it could not follow. */
export function coldReadNote(answer: unknown, genre: string, lean = false): string {
  const a = (answer && typeof answer === "object" ? answer : {}) as { story?: unknown; point?: unknown; lost?: unknown; broken?: unknown };
  const broken = Array.isArray(a.broken) ? a.broken.map((x) => String(x).trim()).filter(Boolean).slice(0, 8) : [];
  const lost = Array.isArray(a.lost) ? a.lost.map((x) => String(x).trim()).filter(Boolean).slice(0, 6) : [];
  const point = String(a.point ?? "").trim();
  const missed = /comedy/i.test(genre) && /^none\b|not sure|unclear|no joke/i.test(point);
  if (!lost.length && !missed && !broken.length) return "";
  return [`A viewer who saw ONLY the film (not the idea) understood: ${String(a.story ?? "").trim()}`, `They took the ${/comedy/i.test(genre) ? "joke" : "turn"} to be: ${point || "(nothing)"}`, lost.length ? `They were lost at: ${lost.join(" | ")}` : "", broken.length ? `The film CONTRADICTS ITSELF at (fix every one${lean ? "" : " — rule 7"}): ${broken.join(" | ")}` : ""].filter(Boolean).join("\n");
}

/* THE BEAT CHECK (12-17 — the owner's Christmas-basement idea: "the lightbulb breaks" never happened in three scripts). The cold
 * read is blind to the idea on purpose; this reader holds the IDEA against the script and lists each thing the idea says HAPPENS
 * that no shot SHOWS — the head writer is handed that list and must put each one on screen. */
export function beatCheckAsk(o: { idea: string; scenes: ReadonlyArray<ReviewShot> }): string {
  return [
    `THE IDEA the customer wrote:\n${o.idea.trim()}`,
    `THE SCRIPT:\n${sheetOf(o.scenes)}`,
    'Break the IDEA into its beats — each thing it says someone does, sees, hears or feels, or that HAPPENS (an object moves, a light breaks, someone charges). For each beat, check that some shot\'s VISUAL or line SHOWS it, in the idea\'s order. Return "missing": every beat no shot shows, or shows out of order, said plainly (e.g. "the lightbulb breaks before she charges"); empty if every beat is on screen.',
  ].join("\n\n");
}
export const BEAT_CHECK_SCHEMA = { type: "object", properties: { missing: { type: "array", items: { type: "string" } } }, required: ["missing"], additionalProperties: false } as const;
export function beatCheckNote(answer: unknown, lean = false): string {
  const a = (answer && typeof answer === "object" ? answer : {}) as { missing?: unknown };
  const m = Array.isArray(a.missing) ? a.missing.map((x) => String(x).trim()).filter(Boolean).slice(0, 8) : [];
  // (a lean script: the beat takes the place of a shot that only repeats or pauses — never a second event squeezed into a shot
  //  that already has one: rule 2, one shot, one thing)
  if (lean) return m.length ? `The IDEA's events NOT on screen — each one needs a shot of its OWN where it belongs in the idea's order: give it the slot of a shot that only repeats or pauses, never squeeze it into a shot that already shows something else, never tack it onto the last shot. When no shot only repeats or pauses, leave the shots as they are and name the event in "problems": ${m.join(" | ")}` : "";
  return m.length ? `The IDEA's beats NOT on screen (put EVERY one into the VISUAL of the shot where it BELONGS in the idea's order — a beat that comes before another goes into an EARLIER shot, never tacked onto the last one; nothing after the idea's ending — rule 9): ${m.join(" | ")}` : "";
}

/* THE HEAD WRITER, FOR A SCRIPT WRITTEN ON THE LEAN PAGE (12-19 — the owner: "keep fixing the the code that rewrites script after
 * writer. please we need accurate stories that are actually good"). The ask below hands the page's short rules to the head
 * writer inside 17,000 characters of older checks — written for an engine that drew two people into every shot and filmed one
 * take a place — and several say the opposite of the rules (an EMPTY shot of the spot before the creature; "give the silent
 * shots their LINES"; rule numbers of a brief the script was not written under). So a script that obeyed the rules was
 * rewritten away from them, and the engine filmed the rewrite. Here it gets the idea, the cast, the SAME rules, the script,
 * the readers' notes — and only the checks the story needs: is it the idea, can a stranger follow it, does the world stay
 * straight, do the people talk like people. HEAD_WRITER_LEAN=off: the ask below, as before. */
function leanHeadAsk(o: { idea: string; genre: string; cast: ReadonlyArray<string>; scenes: ReadonlyArray<ReviewShot>; seconds?: number; coldRead?: string; rules?: string; creature?: boolean }): string {
  const comedy = /comedy|skit/i.test(o.genre);
  const checks = [
    "THE IDEA'S EVENTS ARE ALL ON SCREEN, IN ORDER: each thing the idea says happens is SEEN in a VISUAL (not only said in a line), in the idea's order. Nothing the idea did not ask for is added.",
    "A STRANGER FOLLOWS IT: someone who never read the idea understands, from what is seen and said, who these people are to each other and what is going on.",
    "THE WORLD STAYS STRAIGHT: keep a running map of where each person is, what each one can see from there, and how every light, door and object was left. A line is said in the shot where its speaker IS, to someone in that place or plainly to themselves, about what they can see right then. Nobody reacts to what they could not see. Nothing is back the way it was unless someone is seen changing it.",
    `EVERY LINE SOUNDS LIKE A REAL PERSON: fix any line that reads like a script. ${talkLikePeople({ child: /kid|child/i.test(o.genre) })} No line is said twice in the film.`,
    ...(comedy ? ["IT IS FUNNY: the situation is clear from a joke, not an explanation; each beat goes worse in a more specific, surprising way; the last line lands the punchline and nobody explains it."] : []),
    ...(o.creature ? [
      "THE CREATURE STAYS ON ITS SIDE: go shot by shot and say where it is from the people, behind them or ahead of them. It changes sides only in a shot that shows it move or shows them turn. In a chase it is behind them, farther from the camera, in every shot. Nobody runs toward it. Fix any shot where it has jumped.",
      "THE CREATURE IS BUILT UP, NEVER JUST THERE: before it is first seen, a shot shows a sign of it (a sound, something that moved). If no shot does, the sign takes the place of a shot that only repeats or pauses — never of an event the idea names — and the number of shots stays the same.",
      "NOBODY TALKS TO THE CREATURE: a line said AT it (get away, move, please, what do you want) becomes a gasp, a real curse, a scream, a name shouted for help, or silence. The same for the movie lines nobody says in real fear (No no no, Oh no, Nope, Huh, Hello?, This can't be happening): a real curse, a scream, or silence.",
    ] : []),
    "EVERYONE A VISUAL SHOWS IS ONE OF THE CAST, by name. Nobody else walks in.",
  ];
  return [
    `You are the HEAD WRITER, giving a short ${o.genre.replace(/\s+(?:film|story)$/i, "").toLowerCase()} film's script its last read before it is filmed. An AI video model films each VISUAL exactly as it is written, so a shot that already works is left word for word.`,
    `THE IDEA (the film must BE this idea): ${o.idea}`,
    `THE CAST: ${o.cast.join(" | ")}`,
    o.rules ? `THE RULES THE SCRIPT WAS WRITTEN UNDER — every fix you make keeps every one of them; where the script breaks one, that is a fix too:\n${o.rules}` : "",
    o.seconds ? `THE LENGTH: about ${o.seconds} seconds — lines are short; never make one longer than it is.` : "",
    `THE SCRIPT:\n${sheetOf(o.scenes)}`,
    o.coldRead ? `⚠ THE READERS' NOTES — the script was read by someone who never saw the idea, and checked against the idea:\n${o.coldRead}\nFix THAT first: whatever they missed must be plain from the film itself. THIS IS A FIX PASS: change ONLY the shots these notes are about (and a neighbour when a fix needs it); every other shot comes back word for word — its VISUAL, line, speaker and WHERE untouched. A fix never adds a new event, a new person in a place, or a beat the idea does not have.` : "",
    `Check every shot for these, and FIX every one you find:\n${checks.map((c, i) => `${i + 1}. ${c}`).join("\n")}`,
    `Keep the SHAPE: exactly ${o.scenes.length} shots, in order; a shot where nobody speaks stays silent; a line is as long as it is now or shorter. You MAY give a line to the OTHER cast member when it plainly belongs to them, and you MAY move a shot to another WHERE that this script already uses (copy it exactly) when that is where the moment happens. Rewrite a VISUAL only when one of the checks needs it.`,
    `EACH SHOT IS ONE PIECE: its speaker, line and VISUAL belong together. If you move a picture to another slot, its line moves WITH it; a slot you fill with a new picture gets the line that belongs to that moment, or "" for silence. Read your answer back shot by shot before you give it: does this line fit THIS picture?`,
    `Return "problems" (each fault you found, in a few words — empty if none) and "shots": one entry per shot, in order, each { "speaker": who says it ("" for a silent shot), "line": the line's words WITHOUT the speaker's name ("" for a silent shot), "visual": the shot's VISUAL (as it was, unless you changed it), "where": the shot's WHERE (as it was, unless you moved it — exactly as written in the script) }.`,
  ].filter(Boolean).join("\n\n");
}

/** The one request. `coldRead`: what a viewer without the idea made of it (coldReadNote) — the second pass fixes that.
 *  `lean`: the script was written on the lean page — leanHeadAsk, above. */
export function headWriterAsk(o: { idea: string; genre: string; cast: ReadonlyArray<string>; scenes: ReadonlyArray<ReviewShot>; seconds?: number; coldRead?: string; rules?: string; lean?: boolean; creature?: boolean }): string {
  if (o.lean && (process.env.HEAD_WRITER_LEAN || "").trim().toLowerCase() !== "off") return leanHeadAsk(o);
  const sheet = sheetOf(o.scenes);
  return [
    `You are the HEAD WRITER of a hit ${o.genre} show, giving a short film's script its last pass before it is filmed. Be ruthless and specific.`,
    `THE IDEA (the film must BE this idea): ${o.idea}`,
    `THE CAST: ${o.cast.join(" | ")}`,
    // (THE THINKING WRITER, 12-18 — the owner: "make sure it knows the deal and what it's required": it holds the writer's
    //  whole brief, so every fix it makes still keeps every rule the script was written under)
    o.rules ? `THE BRIEF THE SCRIPT WAS WRITTEN UNDER — every fix you make keeps every rule in it; where the script breaks one, that is a fix too:\n${o.rules}` : "",
    o.seconds ? `THE LENGTH: about ${o.seconds} seconds — lines are short; never make one longer than it is.` : "",
    `THE SCRIPT:\n${sheet}`,
    o.coldRead ? `⚠ THE COLD READ — this script was shown to someone who never saw the idea:\n${o.coldRead}\nFix THAT first: whatever they missed must be plain from the film itself. THIS IS A FIX PASS: change ONLY the shots these notes are about (and a neighbour when a fix needs it); every other shot comes back word for word — its VISUAL, line, speaker and WHERE untouched. A fix never adds a new event, a new person in a place, or a beat the idea does not have.` : "",
    `Check every shot for these, and FIX every one you find:`,
    `1. THE PREMISE HOLDS: whatever the idea says a character can't do, they never do in any line (a man who speaks no Italian never says a correct Italian sentence — his attempts come out mangled). Each person speaks only the languages the story gives them, all film long. A whisper meant to be repeated is in the language that has to be repeated.`,
    `2. A VIEWER FOLLOWS IT WITHOUT THE IDEA: a first-time viewer, who never read the idea, understands from the lines and what is seen who these people are to each other, who wants what, and the turn. ANYTHING THE JOKE OR TURN DEPENDS ON THAT HAPPENED BEFORE THE FILM (they met in traffic this morning; she wrote the review) IS SAID OUTRIGHT in the first two lines or shown in the first shot — a viewer cannot laugh at a backstory they were never told. Nothing happens that the story did not set up; nobody acts against what they want.`,
    `3. IT LANDS: ${/comedy/i.test(o.genre) ? "it is GENUINELY FUNNY — write like a top sketch-show room, not a sitcom pilot. The first laugh comes within the first two lines (no slow setup: the situation is clear from a joke, not an explanation). Every line after it is either a laugh or makes the next one bigger: escalate — each attempt goes worse in a more specific, surprising way. Specific beats generic (\"your company smells like old cheese\" beats \"I said something wrong\"). Use a CALLBACK — something set up early pays off late. The funniest line is the turn; the last line tops it or lands a final sting, and nobody explains a joke. Cut every line that only moves the plot." : "it lands for its genre — the turn surprises and is felt; the last moment stays with the viewer. It has ONE FULL-SWING MOMENT (the owner, of the drama \"Half of Nothing Left\": \"it kind of lacks context or a full swing moment\"): the confrontation, confession or reveal played at full force — said outright and shown, never only hinted — and what it is about is made clear early, so when it comes it hits."} The turn comes no later than the second-to-last shot.`,
    `4. WHAT A LINE POINTS AT IS IN ITS SHOT ("Level Four, Probably", 2026-12-08: "Omar, that's a motorbike" while Omar stood at a silver car and the bike was by her — the owner: "muddy to watch"): whenever a line names or points at a thing ("that's a motorbike", "this one", "look at the dent"), that shot's VISUAL puts the speaker and the one they talk to AT that thing, the thing plainly in frame — and the thing a joke turns on is the SAME thing in every shot that shows it.`,
    // (6. the owner, 12-17: "remember the cast dialogue need to speak like humans with slang, not robotically" — this pass rewrites
    //  lines, and it was never told how people talk; natural-lines.ts → talkLikePeople, the writer's own rule)
    `6. EVERY LINE SOUNDS LIKE A REAL PERSON — fix any line that reads like a script or a robot. ${talkLikePeople({ child: /kid|child/i.test(o.genre) })}`,
    // (7. the owner, 12-17, of a 1-minute horror: "Mei is talking about a woman in the corner, then he says she is still there
    //  don't come down. Bulbs gone, doors open… SHIT AINT CINEMA" — the review never tracked the room: who is where, who can
    //  see what, what has been set up. Every film, every genre.)
    `7. THE WORLD STAYS STRAIGHT — walk the script shot by shot keeping a running map, and fix every line or VISUAL that breaks it: (a) WHERE each person is (room, floor, near/far): a line only makes sense from where its speaker stands — nobody says "don't come down" to someone already down there, "come to my voice" only to someone out of sight; anyone who moves is SEEN moving in a VISUAL. (b) WHO SEES WHAT: a person reacts only to what they could see or hear from there; the one who sees a thing first is the one who says it; nobody describes aloud what the viewer is already watching ("something just rolled at me") — they react to it (a breath, a name, a swear, one short question). (c) WHO TALKS TO WHOM: never a person saying their own name to someone else, or answering their own line; a name in a line belongs to someone else in the scene. (d) NOTHING ARRIVES FROM NOWHERE: a sound, object or person a line refers to has been heard or seen in an EARLIER shot's VISUAL or line ("That's not the furnace" needs the noise first). (e) WHAT HAPPENED STAYS HAPPENED: a light that died stays dark, a door that opened stays open, a thing that was seen is still remembered — until a VISUAL changes it. (f) CAUSE AND EFFECT: every reaction has its cause on screen, every escalation is earned by the shot before it, and the film ENDS on something that answers the idea — never on a loose line.`,
    /horror|thrill|scary|mystery/i.test(o.genre)
      ? `8. IT SCARES LIKE CINEMA: dread first — a sign (a sound, a moved object, a cold breath) before any glimpse, a glimpse before the thing acts, and ONE simple rule the threat keeps. As it gets close the lines get SHORTER and quieter, then nothing at all — fear is shown in VISUALS (a hand over a mouth, backing into a wall), not explained in dialogue. Nobody calmly discusses the monster. The scare lands on a cut, and the last shot leaves the audience with a turn, not a summary.`
      : "",
    `5. NOTHING IMPOSSIBLE TO FILM: no clock except in one close-up insert; nothing is read off a screen, note or sign — what matters is said aloud. Every person a VISUAL shows is one of THE CAST — rewrite any VISUAL that brings in anyone else (a boss walking over, a colleague patting a shoulder): the video invents a face for them, and it comes out as a copy of the cast. A THING THE STORY TURNS ON IS NAMED CONCRETELY in every VISUAL that shows it — "a thick stack of crisp fifty-dollar bills, sharp and in focus", never "the money" ("Half of Nothing Left": the money they handled "looks like a blur and not money"). CLOSE-UPS ONLY OF SIMPLE THINGS ("The Ring He Wore", the owner: "the wrench, the battery in the car, the details are not realistic"): a close-up or insert shows ONE simple object — a ring, a watch, a key, a cup, a photo — never machinery, an engine bay, a battery, wiring, or hands working a tool; the video renders those wrong. Show that work in a wider shot, on the person's face and body, or let the line say it.`,
    tooQuiet(o.scenes)
      ? `Keep the SHAPE: exactly ${o.scenes.length} shots, in order; a shot that has a speaker keeps that SPEAKER. ⚠ THIS SCRIPT IS ALMOST ALL SILENT — a talking film with no talk. Give the silent shots their LINES now (leave at most one shot in three silent), each with its "speaker": one of THE CAST, exactly as named. Lines are short. You may rewrite a VISUAL to match.`
      : `Keep the SHAPE: exactly ${o.scenes.length} shots, in order; a shot where nobody speaks stays silent; a line is as long as it is now or shorter. You MAY give a line to the OTHER cast member when it plainly belongs to them (the one who knows where the box is says where it is), and you MAY move a shot to another WHERE that this script already uses (copy it exactly) when that is where the moment happens (a line about the cold basement is never said in the living room). Rewrite a VISUAL when the story needs it.`,
    // (10–11. the owner, 12-18: "We need the writers to understand how to prompt the ai… regardless of ask" and "focus more on
    //  toning the video and stuff within it" — round 30's JAMAL grinned with his arms folded on the cold stairs, written "easy and
    //  unbothered"; round 29's "Close-up of JAMAL. The bulb bursts… THE KEEPER glides at JAMAL" never showed the charge)
    `10. EVERY VISUAL WORKS AS A PROMPT FOR THE VIDEO MODEL — read each VISUAL as the model will, literally, and rewrite any that would not film right. ${VIDEO_PROMPT_RULE}`,
    `11. THE TONE IS RIGHT IN EVERY SHOT: each person's face and body fit the moment the STORY is in, not just their own line — once the first wrong thing has happened (the cold, a sound, a moved object) nobody grins, smirks, folds their arms or looks relaxed; unease shows (a glance over the shoulder, a held breath, tight jaw) and grows shot by shot to fear. Before it, the ordinary is truly warm and real. The film's look and sound stay in one tone from the first shot to the last.`,
    // (12–13. round 32, 12-18 — the owner: "we need them to understand things better and deliver more accurate scenes": "it's like a
    //  freezer down here" said over the shut door before he reached it; "Stay right where you are" said to nobody; DANIEL's line
    //  read "reassuring herself"; a storage basement given a sofa and a TV, its bins "labeled" — the model wrote gibberish on them)
    `12. EVERY LINE FITS ITS MOMENT: it is said in the shot where the speaker IS, about what they can see or know at that instant (nobody remarks on a place before they are in it); it is said to someone in the room, or plainly to themselves; and its TONE fits who says it (his/her, their age and mood).`,
    `13. EVERY PLACE IS REAL AND PLAIN: its WHERE holds only what that kind of room really holds (a storage basement has shelves, bins, a furnace, a water heater — no sofa or TV unless the idea says it is a den), every box, bin and sign is PLAIN with nothing written on it, and the same place reads the same in every shot of it.`,
    `14. NOBODY TALKS TO THE CREATURE, AND NO DOOR APPEARS FROM NOWHERE (the owner, 12-18): a line said AT the threat (get away, move, please) becomes a gasp, a curse, a scream, a name shouted for help, or silence. The same for the movie lines nobody says in real fear (No no no, Oh no, Nope, Huh, Hello?, This can't be happening — in any spelling or as part of a longer line): a real curse, a scream, or silence. Anyone who flees leaves by the door or stairs the film already showed them come in by, named in that room's WHERE.`,
    `9. THE IDEA'S BEATS ARE ALL ON SCREEN, IN ORDER: every event the idea names happens in a VISUAL (not only in a line), in the idea's order, each built up before the next. No two VISUALs are the same — an insert is never repeated word for word.`,
    `EACH SHOT IS ONE PIECE: its speaker, line and VISUAL belong together. If you move a picture to another slot, its line moves WITH it; a slot you fill with a new picture gets the line that belongs to that moment, or "" for silence. Read your answer back shot by shot before you give it: does this line fit THIS picture?`,
    `Return "problems" (each fault you found, in a few words — empty if none) and "shots": one entry per shot, in order, each { "speaker": who says it ("" for a silent shot), "line": the line's words WITHOUT the speaker's name ("" for a silent shot), "visual": the shot's VISUAL (as it was, unless you changed it), "where": the shot's WHERE (as it was, unless you moved it — exactly as written in the script) }.`,
  ].filter(Boolean).join("\n\n");
}

export const HEAD_WRITER_SCHEMA = {
  type: "object",
  properties: {
    problems: { type: "array", items: { type: "string" } },
    shots: { type: "array", items: { type: "object", properties: { speaker: { type: "string" }, line: { type: "string" }, visual: { type: "string" }, where: { type: "string" } }, required: ["speaker", "line", "visual", "where"], additionalProperties: false } },
  },
  required: ["problems", "shots"],
  additionalProperties: false,
} as const;

/** The pass taken, shot by shot, only where it keeps the shape: the same count, each speaker kept, a silent shot silent, no
 *  line more than a few words longer than it was. Anything else: that shot as written. */
export function takeHeadWriter<T extends ReviewShot>(scenes: ReadonlyArray<T>, answer: unknown, cast: ReadonlyArray<string> = [], o: { /** a script written on the lean page: its WHERE is "Name: things", and two rooms may share a name */ lean?: boolean; /** the film's creatures, by name — on a lean script never given a new line */ creatures?: ReadonlyArray<string> } = {}): { scenes: T[]; problems: string[]; changed: number } {
  // (a lean script is mostly silent BY ITS RULES — rule 5, "most shots have no line" — so "almost all silent" is no reason there
  //  to give a silent shot a line: the review, 12-19, saw the creature given "Come outside." that way)
  const quiet = !o.lean && tooQuiet(scenes);
  // (…and never a NEW line for the creature on a lean script — a thing given lines sends the film to today's engine:
  //  lean-fallback.ts → script)
  const creatureKey = (w: unknown): string => String(w ?? "").split(/[,:(—–]/)[0].trim().toLowerCase().replace(/^the\s+/, "");
  const isCreature = (w: unknown): boolean => !!o.lean && !!creatureKey(w) && (o.creatures || []).some((c) => creatureKey(c) === creatureKey(w));
  // (who may be given a line in a silent shot: one of the cast, by the word the cast list uses — the first word of its entry)
  const castName = (w: unknown): string => { const k = String(w ?? "").trim().toLowerCase(); const hit = cast.map((c) => String(c).split(/[,:(—–]/)[0].trim()).find((c) => c && (c.toLowerCase() === k || c.toLowerCase().split(/\s+/)[0] === k)); return hit ? hit.toUpperCase() : ""; };
  const a = (answer && typeof answer === "object" ? answer : {}) as { problems?: unknown; shots?: unknown };
  const problems = Array.isArray(a.problems) ? a.problems.map((p) => String(p).replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 12) : [];
  const shots = Array.isArray(a.shots) ? a.shots : [];
  if (shots.length !== scenes.length) return { scenes: [...scenes], problems, changed: 0 };
  let changed = 0;
  const wheres = [...new Set(scenes.map((x) => String(x.where || "").replace(/\s+/g, " ").trim()).filter(Boolean))];
  // (A PLACE RE-WORDED IN EVERY SHOT OF IT IS TAKEN — the review, 12-19: the room check asks a bare WHERE ("Laundromat") to be
  //  written "Name: the few things in it", but only a WHERE the script already had could be taken, so the new wording was
  //  snapped back to the bare one and the fix pass was spent for nothing. When every shot of a place comes back with the same
  //  new wording of that place's own name, it is taken for all of them. A lean script only.)
  const placeLabel = (w: string) => w.toLowerCase().split(/[,:—]/)[0].trim();
  const reworded = new Map<string, string>();
  if (o.lean) {
    const back = new Map<string, string[]>();
    scenes.forEach((s, i) => {
      const w = String(s.where || "").replace(/\s+/g, " ").trim();
      const sh = (shots[i] && typeof shots[i] === "object" ? shots[i] : {}) as { where?: unknown };
      if (w) back.set(w, [...(back.get(w) || []), String(sh.where ?? "").replace(/\s+/g, " ").trim()]);
    });
    // (…only when the new wording ADDS to the place — "Laundromat" → "Laundromat: a row of dryers…", "…three shut doors" → "…three
    //  shut doors, a runner rug" — never another room of that name: "The house at night: the hallway" is not "…: the kitchen")
    const adds = (from: string, to: string) => to.toLowerCase().startsWith(from.toLowerCase().replace(/[.\s]+$/, ""));
    // (…cut whole at the place's limit, as the writer's own page is — the review, 12-19, places-12: the editor cut it mid-word)
    for (const [w, got] of back) if (got[0] && got[0] !== w && got.every((g) => g === got[0]) && !wheres.includes(got[0]) && placeLabel(got[0]) === placeLabel(w) && adds(w, got[0])) { const cut = whereCut(got[0], PLACE_WORDS_MAX); if (cut !== w) reworded.set(w, cut); }
  }
  // (WHAT THE SCRIPT ALREADY SAYS, AND WHERE A LINE WENT — the review, 12-19: a line the creature already had, moved WITH its
  //  picture, was refused as a new creature line; a person's line moved to another shot was silenced where it was and refused
  //  where it went, so it left the film.)
  const normLine = (x: unknown): string => String(x ?? "").replace(/\s+/g, " ").trim().toLowerCase().replace(/[.!?…]+$/u, "");
  const escRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const oldLine = scenes.map((s) => { const mm = LABEL.exec(String(s.caption || "")); return mm ? { who: mm[1].trim(), line: normLine(mm[2]) } : null; });
  const creatureOwn = new Set(oldLine.filter((x): x is { who: string; line: string } => !!x && isCreature(x.who)).map((x) => x.line));
  const creatureTurnIn = (l: string): boolean => !!o.lean && (o.creatures || []).some((c) => { const k = String(c || "").trim().replace(/^the\s+/i, ""); return !!k && new RegExp(`(?:^|[\\s.!?…])(?:the\\s+)?${escRe(k)}\\s*:`, "iu").test(l); });
  const answerLineAt = (j: number): string => { const sj = (shots[j] && typeof shots[j] === "object" ? shots[j] : {}) as { line?: unknown }; return normLine(String(sj.line ?? "").replace(/^\s*[^:]{1,40}:\s*/, "")); };
  const movedAway = (i: number): boolean => { const own = oldLine[i]; return !!own && !!own.line && shots.some((_, j) => j !== i && answerLineAt(j) === own.line); };
  const inScript = (l: string, i: number): boolean => { const k = normLine(l); return !!k && oldLine.some((x, j) => j !== i && !!x && x.line === k); };
  const out = scenes.map((s, i) => {
    const sh = (shots[i] && typeof shots[i] === "object" ? shots[i] : {}) as { speaker?: unknown; line?: unknown; visual?: unknown; where?: unknown };
    const m = LABEL.exec(String(s.caption || ""));
    // (…the speaker's own name is taken off the front only when it IS the name — "Mei? THE KEEPER: Come outside." kept the
    //  creature's turn and gave its words to MEI)
    const rawLine = String(sh.line ?? "");
    const line = rawLine.replace(/^\s*[^:]{1,40}:\s*/, (x) => (m && x.replace(/:\s*$/, "").trim().toLowerCase() === m[1].trim().toLowerCase() ? "" : x)).replace(/\s+/g, " ").trim();
    const visual = String(sh.visual ?? "").replace(/\s+/g, " ").trim();
    let next: T = s;
    // (THE SHOT IS ONE PIECE — round 33, 12-18: the thinking head writer added "pulls the cord" and moved the pictures down a
    //  shot, but a line was taken only where the shot's shape held — so "Why's it so cold down here?" stayed at the tree and
    //  "That's not a mask" came three shots before the Keeper is seen. When the pass gives a picture, its line goes WITH it: a
    //  cast speaker's line (up to 25 words) is taken, and "" makes the shot silent. HEAD_WRITER_PAIRS=off: as before.)
    const pairs = (process.env.HEAD_WRITER_PAIRS || "").trim().toLowerCase() !== "off" && !!visual && visual !== String(s.visual || "").replace(/\s+/g, " ").trim();
    const pairWho = castName(sh.speaker) || (m && String(sh.speaker ?? "").trim().toLowerCase() === m[1].trim().toLowerCase() ? m[1].trim() : "");
    // (…a line the creature ALREADY has moves with its picture; a creature turn tucked into a person's line — "Mei? THE KEEPER:
    //  Come outside." — is a new creature line too)
    const creatureLine = !!line && (isCreature(pairWho || sh.speaker) || creatureTurnIn(rawLine)) && !(m && isCreature(m[1])) && !creatureOwn.has(normLine(line));
    if (creatureLine) { /* the creature is given no new line: the caption stays as written */ }
    else if (pairs && line && pairWho && wordsIn(line) <= 25) { if (String(s.caption || "").trim() !== `${pairWho}: ${line}`) next = { ...next, caption: `${pairWho}: ${line}` }; }
    else if (pairs && !line && m) next = { ...next, caption: "" };
    // (SILENCE, AS ANSWERED — the review, 12-19: speaker "" and line "" on a spoken shot is the answer's own word for a silent
    //  shot, and "NOBODY TALKS TO THE CREATURE" asks for exactly that; the line stayed. A lean script only.)
    // (…an entry with nothing in it is no answer — the review, 12-19: null or {} silenced the shot)
    else if (o.lean && m && !line && !String(sh.speaker ?? "").trim() && !!visual) next = { ...next, caption: "" };
    else if (m && line && wordsIn(line) <= wordsIn(m[2]) + 4 && line !== m[2].trim()) next = { ...next, caption: `${m[1].trim()}: ${line}` };
    // (a silent shot is given its line only in a film that came back almost all silent — and only by one of the cast)
    // (…or, on a lean script, a line the script already had that the answer MOVED here)
    else if (!m && (quiet || (!!o.lean && inScript(line, i))) && line && wordsIn(line) <= 25 && castName(sh.speaker)) next = { ...next, caption: `${castName(sh.speaker)}: ${line}` };
    if (visual && visual.length <= 400 && visual !== String(s.visual || "").trim()) next = { ...next, visual };
    // (A PICTURE THAT MOVED TAKES HOW IT IS PLAYED WITH IT — the review, 12-19: a picture moved to another slot left its tone, feel
    //  and seconds behind, so "You're so jumpy." was said "calm, a small smile". A lean script only.)
    if (o.lean && visual && visual !== String(s.visual || "").replace(/\s+/g, " ").trim()) {
      // (…FROM THE SHOT IT CAME FROM, AND ONLY WHAT WENT WITH IT — the review, 12-19: the tone was copied though the line stayed
      //  put, so the line lost how it is said and a silent shot got it; seconds went into a spoken shot, where they are not
      //  used, and the silent beat lost its length; of two shots with that picture, the first was taken, not the one that moved.)
      const vis = (x: unknown) => String(x ?? "").replace(/\s+/g, " ").trim();
      const same = scenes.map((_, j) => j).filter((j) => j !== i && vis(scenes[j].visual) === visual);
      const left = same.filter((j) => { const sj = (shots[j] && typeof shots[j] === "object" ? shots[j] : {}) as { visual?: unknown }; return !!vis(sj.visual) && vis(sj.visual) !== vis(scenes[j].visual); });
      const from = left.length ? left[0] : same.length ? same[0] : -1;
      if (from >= 0) {
        const src = scenes[from] as unknown as Record<string, unknown>;
        const nx = { ...next } as unknown as Record<string, unknown>;
        const keys = [...(String(next.caption || "").trim() === String(scenes[from].caption || "").trim() ? ["tone", "feel"] : []), ...(!String(next.caption || "").trim() ? ["secs"] : [])];
        for (const k of keys) { if (src[k] === undefined) delete nx[k]; else nx[k] = src[k]; }
        // (a spoken shot is timed by its line: a silent beat's seconds left in the slot go)
        if (String(next.caption || "").trim()) delete nx.secs;
        next = nx as unknown as T;
      }
    }
    // (12-17: a line given to the cast member it belongs to — only another of the cast, only a shot that already speaks)
    const mNow = LABEL.exec(String(next.caption || ""));
    const who = castName(sh.speaker);
    if (mNow && who && who.toLowerCase() !== mNow[1].trim().toLowerCase() && !(isCreature(who) && !isCreature(mNow[1]))) next = { ...next, caption: `${who}: ${mNow[2].trim()}` };
    // (…and a shot moved to the place it happens — only to a WHERE the script already uses)
    const wantWhere = String(sh.where ?? "").replace(/\s+/g, " ").trim().toLowerCase();
    // (BY ITS NAME TOO — round 37, 12-18: the head writer moved the last shots back to the basement but reworded the WHERE
    //  ("…with the stairs and the bulb"), no exact match was found, and a basement shot was filmed in the living room. The
    //  place is found by its label — the words before the first comma — and keeps the script's own wording.)
    const labelOf = (w: string) => w.toLowerCase().split(/[,:—]/)[0].trim();
    // (…AND AMONG SEVERAL OF THAT NAME, THE NEAREST — the review, 12-19: the page writes a WHERE as "Name: the things in it", so
    //  the label is the NAME, and "The house at night: the upstairs hallway, three shut doors" came back with one thing added and
    //  became the first WHERE called "The house at night" — the kitchen. The script's WHERE of that name that shares the most
    //  words with what came back; its own shot's WHERE when that is one of them.)
    const wordsOf = (w: string) => new Set(w.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((x) => x.length > 2));
    const nearest = (cands: string[]): string | undefined => {
      if (cands.length < 2 || !o.lean) return cands[0];
      const own = String(s.where || "").replace(/\s+/g, " ").trim();
      const want = wordsOf(wantWhere);
      const score = (w: string) => { let n = 0; for (const x of wordsOf(w)) if (want.has(x)) n++; return n + (w === own ? 0.5 : 0); };
      return cands.slice().sort((x, y) => score(y) - score(x))[0];
    };
    const hitWhere = reworded.get(String(s.where || "").replace(/\s+/g, " ").trim()) || (wantWhere ? wheres.find((w) => w.toLowerCase() === wantWhere) || nearest(wheres.filter((w) => labelOf(w) === labelOf(wantWhere))) : undefined);
    if (hitWhere && hitWhere !== String(s.where || "").replace(/\s+/g, " ").trim()) next = { ...next, where: hitWhere };
    if (next !== s) changed++;
    return next;
  });
  // (A LINE THAT MOVED IS NEVER LOST — when the shot the answer moved a line to did not take it, it is given back where it was)
  if (o.lean) {
    const said = new Set(out.map((x) => { const mm = LABEL.exec(String(x.caption || "")); return mm ? normLine(mm[2]) : ""; }).filter(Boolean));
    out.forEach((x, i) => {
      const own = oldLine[i];
      if (own && !String(x.caption || "").trim() && movedAway(i) && !said.has(own.line)) { out[i] = { ...x, caption: scenes[i].caption } as T; said.add(own.line); }
    });
    changed = out.filter((x, i) => JSON.stringify(x) !== JSON.stringify(scenes[i])).length;
  }
  return { scenes: out, problems, changed };
}

/* THE FIT (2026-12-09 — the owner: "Hitting the correct length needs fixed"). Asked 23 s, "The Cheap One" ran 38; asked 29,
 * "The Ring He Wore" ran 40 and "Room Nine Calling" 33. The script's real run is measured (lean-scenes.ts → leanRunSeconds,
 * the figure the price uses) and, when it is over the length asked, the head writer cuts it to fit: lines shortened, whole
 * shots dropped — a silent beat or a repeated point first — never the setup, the turn or the last line. The shots that stay
 * keep their order, speakers and everything else the engine reads. */
export function fitAsk(o: { idea: string; genre: string; scenes: ReadonlyArray<ReviewShot>; runs: number; target: number; /** a script written on the lean page: most of its shots are silent, and the silent shots ARE the story */ lean?: boolean }): string {
  if (o.lean) return [
    `You are the HEAD WRITER. This ${o.genre} short runs about ${Math.round(o.runs)} seconds; the length asked is ${Math.round(o.target)} seconds. CUT IT TO FIT — about ${Math.round(o.target)} seconds.`,
    `THE IDEA: ${o.idea}`,
    `THE SCRIPT — each shot's seconds, as it will be filmed, are in brackets (no shot runs under ${shotFloor()} seconds, so a shorter line only helps a shot that runs longer than that):\n${sheetOf(o.scenes).replace(/^(\d+)\. /gm, (_x, n: string) => `${n}. (${scriptShotSeconds(o.scenes[Number(n) - 1])} s) `)}`,
    `How to cut: FIRST shorten lines (same speaker, same meaning, fewer words). Drop a whole shot ONLY when another shot already shows the same thing, or when it only pauses. NEVER drop a shot in which something the idea names happens, the first shot, or the last shot. Keep the order. A film a little long is better than a film missing an event.`,
    `Return "shots": one entry per shot above, in order, each { "keep": true or false, "line": the line's words WITHOUT the speaker's name — shorter or the same ("" for a silent shot) }.`,
  ].join("\n\n");
  return [
    `You are the HEAD WRITER. This ${o.genre} short runs about ${Math.round(o.runs)} seconds; the length asked is ${Math.round(o.target)} seconds. CUT IT TO FIT — about ${Math.round(o.target)} seconds, never more.`,
    `THE IDEA: ${o.idea}`,
    `THE SCRIPT (a spoken line takes about 2.6 words a second plus a breath; a silent shot takes 1–4 seconds):\n${sheetOf(o.scenes)}`,
    `How to cut: shorten lines (same speaker, same meaning, fewer words); DROP whole shots that only repeat a point, describe, or pause — silent beats first. NEVER drop the opening setup, the turn or the final line. Keep the order.`,
    `Return "shots": one entry per shot above, in order, each { "keep": true or false, "line": the line's words WITHOUT the speaker's name — shorter or the same ("" for a silent shot) }.`,
  ].join("\n\n");
}
export const FIT_SCHEMA = {
  type: "object",
  properties: { shots: { type: "array", items: { type: "object", properties: { keep: { type: "boolean" }, line: { type: "string" } }, required: ["keep", "line"], additionalProperties: false } } },
  required: ["shots"],
  additionalProperties: false,
} as const;
/** The fit taken: the kept shots, each line no longer than it was (its speaker kept); the last shot always kept; at least two
 *  shots left. Anything off — a count that does not match, too few kept — the script as it was. */
export function takeFit<T extends ReviewShot>(scenes: ReadonlyArray<T>, answer: unknown, o: { /** a script written on the lean page: its first shot is kept too, and a line is shortened only where that shortens its shot */ lean?: boolean } = {}): { scenes: T[]; dropped: number; shortened: number } {
  const a = (answer && typeof answer === "object" ? answer : {}) as { shots?: unknown };
  const shots = Array.isArray(a.shots) ? a.shots : [];
  if (shots.length !== scenes.length) return { scenes: [...scenes], dropped: 0, shortened: 0 };
  let shortened = 0;
  const kept: T[] = [];
  scenes.forEach((s, i) => {
    const sh = (shots[i] && typeof shots[i] === "object" ? shots[i] : {}) as { keep?: unknown; line?: unknown };
    const last = i === scenes.length - 1;
    if (sh.keep === false && !last && !(o.lean && i === 0)) return;
    const m = LABEL.exec(String(s.caption || ""));
    const line = String(sh.line ?? "").replace(/\s+/g, " ").trim();
    // (…and on a lean script only where it shortens the shot — the review, 12-19: no shot runs under its floor, so a seven-word
    //  line cut to two bought nothing and the writer's line was lost: "Last load, finally. My arms are dead." → "Last load.")
    const shorter = !!m && !!line && wordsIn(line) < wordsIn(m[2]) && wordsIn(line) >= 1;
    if (shorter && (!o.lean || scriptShotSeconds({ ...s, caption: `${m![1].trim()}: ${line}` }) < scriptShotSeconds(s))) { kept.push({ ...s, caption: `${m![1].trim()}: ${line}` }); shortened++; }
    else kept.push(s);
  });
  if (kept.length < 2) return { scenes: [...scenes], dropped: 0, shortened: 0 };
  return { scenes: kept, dropped: scenes.length - kept.length, shortened };
}

/* THE ROOM CHECK (2026-12-17 — the owner, after rounds 8 and 9: "if someone must be in room together to have verbal exchange - no
 * speaking from another room" … "Scenes need to be as long as possible to prevent the bad room cuts"). Read off the script, no
 * model: a line said by someone the shot's VISUAL never puts in that place (someone calling down the stairs), and a cut BACK to
 * a place the film already left (the stairs, the basement, the stairs again). Each became a jump in the film: Kling put the
 * caller in the room, or drew the room anew. "" when the script is clean. ACTED_ROOM_CHECK=off: "". */
export function roomCheckNote(scenes: ReadonlyArray<{ visual?: string; caption?: string; where?: string; beat?: string }>, env: Record<string, string | undefined> = process.env, cast: ReadonlyArray<string> = [], o: { /** a script written on the lean page: the engine films a return to a place (lean-scenes.ts → startsOn), and its rules have their own numbers */ lean?: boolean } = {}): string {
  if (env.ACTED_ROOM_CHECK === "off") return "";
  const lean = !!o.lean;
  const norm = (w: string | undefined) => String(w || "").trim().toLowerCase();
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const notes: string[] = [];
  // who is SEEN in each place: everyone any visual set there names
  const placeText = new Map<string, string>();
  scenes.forEach((s) => { const k = norm(s.where); placeText.set(k, `${placeText.get(k) || ""} ${String(s.visual || "")}`); });
  scenes.forEach((s, i) => {
    const m = String(s.caption || "").match(/^\s*([^:\n]{1,40}):/);
    if (!m || s.beat === "insert") return;
    const who = m[1].trim();
    const tok = who.split(/\s+/).pop() || who;
    const re = new RegExp(`(?<![\\p{L}])${esc(tok)}(?![\\p{L}])`, "iu");
    const own = String(s.visual || "").replace(new RegExp(`${esc(tok)}[\x27’]s\\s+(?:voice|scream|shout|call|cry|whisper)`, "giu"), "");
    if (!re.test(own)) notes.push(`Shot ${i + 1}: ${who} speaks but this shot does not show ${who} in "${String(s.where || "").slice(0, 60)}" — either ${who} is there and the VISUAL shows them, or the line goes (nobody speaks from another room).`);
  });
  // (a bare WHERE — "the basement" — is drawn as any basement: round 11's became a finished den with a sofa and a TV)
  const bare = [...new Set(scenes.map((s) => String(s.where || "").trim()).filter((w) => w && !/[—,:-]/.test(w) && w.replace(/^(?:the|a|an)\s+/i, "").split(/\s+/).length <= 2))];
  for (const w of bare) notes.push(lean
    ? `WHERE "${w}" is too bare to draw the same way twice — write it "Name: the few things in it", the same words in every shot there.`
    : `WHERE "${w}" is too bare to draw the same way twice — say what KIND of place it is, the same words in every shot there (rule 16): "${w} — …" with its floor, walls, light and what fills it.`);
  // places returned to
  const seen: string[] = [];
  let prev = "";
  scenes.forEach((s, i) => {
    const k = norm(s.where);
    if (k && k !== prev) {
      if (seen.includes(k) && !lean) notes.push(`Shot ${i + 1}: the film cuts BACK to "${String(s.where || "").slice(0, 60)}", a place it already left — play each place as ONE unbroken stretch; never cut back and forth between places.`);
      seen.push(k);
    }
    prev = k;
  });
  // (every cast member is NAMED in a VISUAL — round 10: Lullaby was only ever "a pale shape", so the video engine was never
  //  handed her picture and she never appeared. A name in a line or a lowercase word does not count.)
  for (const c of cast) {
    const nm = String(c).split(/[,:(—–]|\s-\s/)[0].trim();
    const tok = nm.replace(/^the\s+/i, "").split(/\s+/).pop() || nm;
    if (!tok || tok.length < 3) continue;
    const re = new RegExp(`(?<![\\p{L}])${esc(tok)}(?![\\p{L}])`, "u");
    const cap = new RegExp(`(?<![\\p{L}])${esc(tok[0].toUpperCase() + tok.slice(1).toLowerCase())}(?![\\p{L}])|(?<![\\p{L}])${esc(tok.toUpperCase())}(?![\\p{L}])`, "u");
    if (!scenes.some((s) => cap.test(String(s.visual || "")))) notes.push(`${nm} is never NAMED in any VISUAL — wherever ${nm} is in a shot, even half seen in the dark, the VISUAL calls them "${nm.toUpperCase()}" ("${nm.toUpperCase()}, a pale shape in the corner…"), or the picture never shows them.`);
    void re;
  }
  void placeText;
  return notes.length ? `ROOM CHECK — fix every one${lean ? "" : " (rules 11 and 12)"}:\n${notes.join("\n")}` : "";
}

/** What can only be the creature, on a lean script: a shape, a figure, a silhouette or a creature — a form or a thing only with a
 *  creature's word before it ("a dark form"). */
const LEAN_VAGUE = /\b(?:a|an|the)\s+(?:(?:(?:pale|dark|tall|thin|small|white|grey|gray|black|bent|still|wet|hooded|hunched|shadowy)\s+){1,3}(?:form|thing)|(?:(?:pale|dark|tall|thin|small|white|grey|gray|black|bent|still|wet|hooded|hunched|shadowy)\s+){0,3}(?:shape|figure|silhouette|creature))\b/;
/** THE UNNAMED CREATURE, NAMED (2026-12-17, round 10's backstop): a cast member the finished script never names in a VISUAL,
 *  while some VISUAL has "a pale shape", "the figure", "two pale bare feet"… — that phrase gets the name in front, so the video
 *  engine is handed their picture. Scenes unchanged when everyone is named. ACTED_NAME_UNNAMED=off: unchanged. */
export function nameTheUnnamed<T extends { visual?: string }>(scenes: ReadonlyArray<T>, cast: ReadonlyArray<string>, env: Record<string, string | undefined> = process.env, o: { /** a script written on the lean page: `cast` is the film's CREATURES only, and only a word that can only be one is named — "a hand", "the man", "a woman" are the people's (12-19: an unused name was glued onto "a hand") */ lean?: boolean } = {}): T[] {
  const out = scenes.map((s) => ({ ...s }));
  if (env.ACTED_NAME_UNNAMED === "off") return out;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const VAGUE = o.lean
    ? /\b(?:a|an|the)\s+(?:(?:pale|dark|tall|thin|small|white|grey|gray|black|bent|still|wet|hooded|hunched|shadowy)\s+){0,3}(?:shape|figure|silhouette|form|thing|creature)\b/i
    : /\b(?:a|an|the|two)\s+(?:(?:pale|dark|tall|thin|small|white|grey|gray|black|bent|still|wet|bare)\s+){0,3}(?:shape|figure|silhouette|form|thing|feet|hand|hands|face|woman|girl|man)\b/i;
  for (const c of cast) {
    const nm = String(c).split(/[,:(—–]|\s-\s/)[0].trim();
    const tok = nm.replace(/^the\s+/i, "").split(/\s+/).pop() || nm;
    if (!tok || tok.length < 3) continue;
    const cap = new RegExp(`(?<![\\p{L}])(?:${esc(tok[0].toUpperCase() + tok.slice(1).toLowerCase())}|${esc(tok.toUpperCase())})(?![\\p{L}])`, "u");
    if (out.some((s) => cap.test(String(s.visual || "")))) continue;
    if (o.lean) {
      // (ONLY WHAT CAN BE THE CREATURE — the review, 12-19: "DANIEL signs a form", "the thing DANIEL dropped", "MEI is a dark shape
      //  against the window" and "a small figure of a saint" were all given the creature's name, and its pictures were sent for
      //  them. A form or a thing is the creature only with a creature's word before it; a phrase that says what somebody named
      //  is, that is "of" something, or that is gone is left alone; "the figure's hand" becomes "THE KEEPER's hand".)
      out.forEach((s) => {
        const v = String(s.visual || "");
        const re = new RegExp(LEAN_VAGUE.source, "giu");
        for (let hit = re.exec(v); hit; hit = re.exec(v)) {
          const before = v.slice(0, hit.index), after = v.slice(hit.index + hit[0].length);
          if (/^\s+of\b/i.test(after) || /^\s*,?\s*(?:is\s+|was\s+)?gone\b/i.test(after)) continue;
          // (…said of somebody NAMED: "MEI is a dark shape", "MEI, a dark shape…" at the start of a clause — never "DANIEL freezes
          //  as a tall figure steps out", "outside is a pale figure" or "Behind MEI, a dark shape rises": the review, 12-19)
          if (/(?:\p{Lu}{2,}['’]?\s+(?:is|was|as)\s+|(?:^\s*|[.:;!?]\s+)(?:\p{Lu}{2,}['’]?\s+){0,2}\p{Lu}{2,}['’]?\s*,\s*)$/u.test(before)) continue;
          s.visual = /^['’]s\b/u.test(after) ? `${before}${nm.toUpperCase()}${after}` : `${before}${nm.toUpperCase()} (${hit[0]})${after}`;
          break;
        }
      });
    } else out.forEach((s) => { const v = String(s.visual || ""); if (VAGUE.test(v)) s.visual = v.replace(VAGUE, (m) => `${nm.toUpperCase()} (${m})`); });
  }
  return out;
}

/** NO TALKING FROM ANOTHER ROOM, ENFORCED (2026-12-17 — the owner: "if someone must be in room together to have verbal exchange -
 *  no speaking from another room"). Rounds 9 and 12: a line called down the stairs made the video engine put the caller IN the
 *  basement (as a speaker she became a picture in that room, and the one she answered was filmed over her shoulder). A line
 *  whose speaker no VISUAL of that stretch of the place shows ("VALENTINA's voice from the stairs" is her voice, not her) is
 *  dropped; the shot plays silent. ACTED_PRESENT_LINES=off: unchanged. */
export function presentOnlyLines<T extends { visual?: string; caption?: string; where?: string }>(scenes: ReadonlyArray<T>, env: Record<string, string | undefined> = process.env): { scenes: T[]; dropped: string[] } {
  const out = scenes.map((s) => ({ ...s }));
  const dropped: string[] = [];
  if (env.ACTED_PRESENT_LINES === "off") return { scenes: out, dropped };
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const norm = (w: unknown) => String(w || "").trim().toLowerCase();
  const seenWords = (v: string) => v.replace(/\b([\p{L}]+)['’]s\s+(?:voice|scream|screams|shout|shouts|cry|cries|call|calls|whisper|whispers|laugh|sob|sobs|gasp)\b/giu, "");
  for (let i = 0; i < out.length; ) {
    let j = i + 1;
    while (j < out.length && norm(out[j].where) === norm(out[i].where)) j++;
    const text = out.slice(i, j).map((s) => seenOnly(seenWords(String(s.visual || "")), String(s.where || ""))).join(" ");
    for (let k = i; k < j; k++) {
      const m = String(out[k].caption || "").match(/^\s*([^:\n]{1,40}):/);
      if (!m) continue;
      const tok = m[1].trim().replace(/^the\s+/i, "").split(/\s+/).pop() || "";
      if (tok.length < 2) continue;
      const re = new RegExp(`(?<![\\p{L}])${esc(tok)}(?![\\p{L}])`, "iu");
      if (!re.test(text)) { dropped.push(`shot ${k + 1}: ${m[1].trim()}`); out[k].caption = ""; }
    }
    i = j;
  }
  return { scenes: out, dropped };
}

/* THE LINE CHECK (round 33, 2026-12-18 — the owner: "deliver more accurate scenes"). The review passes reorder shots, and a
 * line can be left a shot or two early: "Tinsel, tinsel... there. The star." said on the stairs, two shots before he lifts
 * the star; "That's just a coat, right?" before he has turned to see anything. One last read: every line against the
 * picture it plays over; a line that belongs to another shot is moved there (into a silent shot of the same speaker's
 * place), or cut when no shot fits it. Pictures are never changed. */
export function lineFitAsk(scenes: ReadonlyArray<ReviewShot>): string {
  return [
    "You check one thing in a short film's script: does each spoken line play over the RIGHT picture?",
    "A line fits its shot only if the speaker is in that shot's place at that moment and is reacting to what has ALREADY happened on screen by then — never to something shown in a later shot (no \"the star\" before he finds it, no \"is that a coat?\" before he looks at it, no \"it's cold down here\" before he is down there).",
    `THE SCRIPT:\n${sheetOf(scenes)}`,
    'Return "moves": one entry for each line that is in the WRONG shot: { "from": its shot number, "to": the shot number where it fits (a silent shot where that speaker is), or 0 to cut it when no shot fits }. Lines already in the right shot are not listed. Empty if all fit.',
  ].join("\n\n");
}

export const LINE_FIT_SCHEMA = {
  type: "object",
  properties: { moves: { type: "array", items: { type: "object", properties: { from: { type: "number" }, to: { type: "number" } }, required: ["from", "to"], additionalProperties: false } } },
  required: ["moves"],
  additionalProperties: false,
} as const;

/** The moves taken: a line goes only into a shot that is silent (after the other moves), or is cut (to 0). */
export function takeLineFit<T extends ReviewShot>(scenes: ReadonlyArray<T>, answer: unknown): { scenes: T[]; moved: string[] } {
  const a = (answer && typeof answer === "object" ? answer : {}) as { moves?: unknown };
  const moves = (Array.isArray(a.moves) ? a.moves : []).map((m) => m as { from?: unknown; to?: unknown })
    .map((m) => ({ from: Math.round(Number(m.from)) - 1, to: Math.round(Number(m.to)) - 1 }))
    .filter((m) => m.from >= 0 && m.from < scenes.length && m.to >= -1 && m.to < scenes.length && m.from !== m.to);
  const out = scenes.map((s) => ({ ...s })) as T[];
  const lifted = moves.map((m) => ({ ...m, cap: String(scenes[m.from].caption || "") })).filter((m) => LABEL.test(m.cap));
  for (const m of lifted) out[m.from] = { ...out[m.from], caption: "" };
  const moved: string[] = [];
  for (const m of lifted) {
    if (m.to < 0) { moved.push(`cut ${m.from + 1}: ${m.cap.slice(0, 50)}`); continue; }
    if (String(out[m.to].caption || "").trim()) { out[m.from] = { ...out[m.from], caption: m.cap }; continue; }
    out[m.to] = { ...out[m.to], caption: m.cap };
    moved.push(`${m.from + 1}→${m.to + 1}: ${m.cap.slice(0, 50)}`);
  }
  return { scenes: out, moved };
}
