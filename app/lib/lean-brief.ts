/* THE LEAN BRIEF (2026-12-18, the owner: "we are not writing novels"; "trim the brief, keep going full upgrade").
 *
 * The acted horror writer was sent 64,000 characters: 105 rule blocks in one wall, written over six weeks, many of them for a
 * film this engine no longer makes (two people in every shot, the speaker alternating, a last shot with no line and a creature
 * that never comes nearer) and so flatly against the newer ones (only who is there; the charge is filmed). The same film is
 * briefed here in one organised page.
 *
 * What is the maker's own is taken from the long brief WORD FOR WORD — the idea, the chosen cast, the creature, the genders,
 * the safety limits — so nothing about who is in the film or what may be shown is rewritten here. Everything else is said
 * once. A long brief this cannot read (a marker missing) is returned as null and the long brief is used.
 *
 * LEAN_BRIEF=off: the long brief, as before. */

import { FILM_CRAFT, genreCraft } from "./film-craft.ts";
import { shownIn } from "./lean-scenes.ts";

const line = (lines: string[], starts: string): string => lines.find((l) => l.trimStart().startsWith(starts)) || "";

/** THE SHORT RULES, FOR THE FILM IN HAND (12-19 — the owner: "we will need all of the genres up to par on the good fixes and
 *  intelligent writer system"). One set for every acted genre: how a shot is written for the engine (1–8), the creature's two
 *  only where a creature is cast, and how the film ends. Each one is something the engine reads:
 *   3 — a NAME is a presence and nothing else ("the sidewalk is empty, THE KEEPER gone" named him into the shot; "she backs
 *       away" named nobody): lean-scenes.ts → shownIn. The engine sends every word of the VISUAL.
 *   4 — the place's picture is drawn from its WHERE alone, and a place is known by the NAME before the colon
 *       (film-length.ts → oneRoomOneName): a window a shot needs and its WHERE never listed is not in the room.
 *   7 — the engine sets every shot's seconds itself (lean-scenes.ts → scriptShotSeconds); the writer controls the COUNT.
 *   8–12 — the garage and the laundromat (12-19): an "empty" shot filmed with a person staring at the lens, people calm beside
 *       the creature, a film that stopped with nothing decided; a first sight written with the person in it.
 *   LAST SHOT — the owner's yes 12-20: one big move we see (Room Nine ended on Mary looming over them, a pose)
 *   9, 10, 11 — the Room Nine rerun (12-20; the owner, on the three: "Do what you think is right"): MEI stood at the door in
 *       one shot and sat on the bed in the next; "the chain … will not slide out of its track" was filmed as a chain that was
 *       never latched; "Mei… behind you" and nobody turned. (The creature's two rules and the ending are 12–14 now.)
 *   8, 9 — the laundromat again (12-19, the owner: "That dryer door that opened was floating"; "They were at the window looking
 *       through then the monster shifted to inside, but they were not at the window anymore"): "Close on a dryer door" was
 *       filmed as a door standing alone in the middle of the room, and with nobody's place written, every take put the people
 *       where it liked — a Wide of the creature "alone" showed the window they stood at empty, and the next shot had them
 *       "pulling toward the window" they were already at. Each take is filmed apart (lean-scenes.server.ts), so where people
 *       stand is carried from shot to shot by the words alone. */
/** A COMEDY'S OWN FOUR (2026-12-23 — the owner, of "Joan Already Knows": "too robotic and not funny, the concept could have been funny,
 *  but it was lost"; the words shown to him first, his answer: "Yes do it"). */
export const COMEDY_RULES: readonly string[] = [
  "MAKE IT FUNNY. One joke: set it up, then surprise us. Both people speak. The last line is the laugh, and nobody explains it. Lines are said out loud, never whispered unless the idea says so.",
  "KEEP THE IDEA'S OWN EVENTS AND ENDING. The sketch only makes them funnier.",
  "UNDER 20 SECONDS: opener, one beat, punchline. Nothing else.",
  "TALK LIKE PEOPLE. They interrupt, tease, trail off and react to each other. Nobody describes what we can already see.",
];
const RULES_HEAD = "YOU ARE WRITING PROMPTS FOR AN AI VIDEO MODEL. Talk to it like a child: short, plain, literal. It films exactly the words of each shot and nothing else. Simple is better.";
export function leanRulesFor(o: { genre?: string; creature?: boolean } = {}): string {
  const horror = String(o.genre || "horror") === "horror";
  const creature = o.creature ?? horror;
  const comedy = /^(?:comedy|skit)$/.test(String(o.genre || ""));
  const rules = [
    "TELL THIS IDEA. The same people, the same events, in the same order. Add only what joins them.",
    "ONE SHOT, ONE THING. Each VISUAL is one prompt, 3 to 5 seconds: the framing first (\"Wide:\", \"Medium:\", \"Close on JAMAL's face:\"), then one subject doing one simple thing. Under 30 words.",
    `NAME EVERYONE WHO IS IN THE SHOT, in capitals, in that shot's own words — never only "he" or "she". Name NOBODY who is not in it: write "the sidewalk is empty", never a name.${creature ? " The creature is named the same way." : ""} A name puts that face in the picture; no name, no face.`,
    "WHERE is written \"Name: the few things in it\" (\"Basement: concrete floor, wooden stairs, one metal shelf\"), in the SAME words every time we are there. Whatever a shot uses (a door, a window, the stairs) is in its WHERE. It is filmed as one continuous take, and the video model makes the cuts between your shots. Stay in ONE place unless the idea goes somewhere else.",
    "CHANGING PLACES. When they go from one place to the next, ONE unbroken shot carries them across, with BOTH places in the frame: its VISUAL says what is seen of the old one on one side, of the new one on the other, and them crossing (its \"where\" is the new place). Then forward only: never back to the place they left, never arriving twice. A jump the idea means (hours later, a dream, a vision, a teleport): just cut, and let the shot show what kind of jump it is.",
    `ONE SPEAKER PER SHOT, written "NAME: what they say", and the speaker is in that shot.${horror ? " Most shots have no line." : ""} A spoken shot is never over 8 seconds.`,
    "AFTER A LIGHT GOES OUT, every later VISUAL in that room starts \"In the dark, lit only by …:\".",
    "MAKE IT FIT: nobody trims it later. A silent shot is 3 seconds, a spoken one its words divided by 3 (in Chinese, characters by 5), plus 1.5. Add up: over THE LENGTH ASKED, shorten lines or use fewer shots, never more; under it, let a quiet look last longer. Lose no event.",
    `EVERY SHOT SHOWS A PERSON${creature ? ", THE CREATURE," : ""} OR ONE OBJECT MOVING. Never just an empty place. An object is shown where it really is, on what holds it: "Close on the door of one locker in the row along the wall".`,
    `EVERYONE STAYS WHERE THEY ARE until a shot shows them move. Each VISUAL says where each person in it is and which way they face (at the sink, facing the back door). A Wide shows everyone who is in that room; to leave one of them out, make the shot what they see ("JAMAL's POV:") or close on one thing. Someone by the door is still by the door in the next shot; to be on the bed, a shot shows them sit down there.`,
    "WRITE WHAT WE SEE, never what does not happen. A lock that holds: \"The chain is latched across the door. JAMAL yanks at it; it holds.\" Never \"will not\" or \"can't\".",
    "A WARNING IS ANSWERED. After \"behind you\" or \"look out\", the next shot is that person turning, seeing it and reacting.",
    // (no fixed camera and no fixed side — the owner, 12-23: "THATS A RESTRICTION FOR ALL OTHER FILM TYPES")
    "THE ANGLES ARE YOURS. The camera model has no map: it only knows what a shot says. So whenever people move, the shot says what they are going toward and what is behind them.",
    ...(creature ? ["FEAR IS AN ACTION. In every shot with the creature, each person does one scared thing: backs into the wall, grabs the other, drops what they hold, runs. Nobody stands calm near it, nobody walks past it."] : []),
    horror ? "THE LAST SHOT ENDS IT: they get away, or it gets them — one big move we see happen (it grabs one of them; they run out the door). Never a pose: nobody just looms, stares or cowers. Never stop in the middle." : "THE LAST SHOT ENDS IT: the story's turn lands there, and we see it. Never stop in the middle.",
    ...(creature ? ["WHEN THE CREATURE IS FIRST SEEN STANDING OR HIDING, that shot is the creature alone, and it says where: behind what, beside what. The person who sees it gets the next shot."] : []),
    ...(comedy ? COMEDY_RULES : []),
    "READ IT BACK BEFORE YOU ANSWER, as if you were standing on the set. Would a stranger follow it? From each camera, is everything where it was? Does anybody run at what they are running from, or turn up in a place they have not reached? Mend only the shot that breaks, in whatever way suits this film.",
  ];
  return [RULES_HEAD, ...rules.map((r, i) => `${i + 1}. ${r}`)].join("\n");
}
/** ONLY WHAT IS REQUIRED (12-19 — the owner: "Simplify that shit with only things required… running lean as fuck… no rules unless
 *  required to build the video structure"; "We need to be talking to the video models like a child"; "The writer needs to
 *  understand that"; "SIMPLER THE BETTER ONLY WHATS REQUIRED"). A horror film's, with its creature. The 22 before it are
 *  LEAN_BRIEF_RULES_FULL; LEAN_BRIEF_FULL=on brings them back (a horror film only). */
export const LEAN_BRIEF_RULES_SHORT = leanRulesFor({ genre: "horror", creature: true });

/** THE SHORT RULES AS THEY STOOD BEFORE 12-19, word for word — for a horror film TODAY'S engine films (a creature in a
 *  customer's cast: lean-fallback.ts). That engine draws its people into every shot and reads the beats; the rules above were
 *  reworded for the engine that films whoever a shot names. A film the lean engine does not make is left exactly as it was. */
export const LEAN_BRIEF_RULES_BEFORE = [
  "YOU ARE WRITING PROMPTS FOR AN AI VIDEO MODEL. Talk to it like a child: short, plain, literal. It films exactly the words of each shot and nothing else. Simple is better.",
  "1. TELL THIS IDEA. The same people, the same events, in the same order. Add only what joins them.",
  "2. ONE SHOT, ONE THING. Each VISUAL is one prompt, 3 to 5 seconds: the framing first (\"Wide:\", \"Medium:\", \"Close on JAMAL's face:\"), then one subject doing one simple thing. Under 30 words.",
  "3. NAME WHO IS IN THE SHOT, in capitals, and nobody else. The creature is named the same way. A name puts that face in the picture.",
  "4. WHERE is the room and the few things in it, in the SAME words every time we are there. At most three places.",
  "5. ONE SPEAKER PER SHOT, written \"NAME: what they say\", and the speaker is in that shot. Most shots have no line. A spoken shot is never over 8 seconds.",
  "6. AFTER A LIGHT GOES OUT, every later VISUAL in that room starts \"In the dark, lit only by …:\".",
  "7. THE SHOTS ADD UP to the length given.",
  "8. EVERY SHOT SHOWS A PERSON, THE CREATURE, OR ONE OBJECT MOVING. Never just an empty place. Say which way they face or move: toward the car, toward the window, away from the door.",
  "9. FEAR IS AN ACTION. In every shot with the creature, each person does one scared thing: backs into the wall, grabs the other, drops what they hold, runs. Nobody stands calm near it, nobody walks past it.",
  "10. THE LAST SHOT ENDS IT: they get away, or it gets them — one big move we see happen (it grabs one of them; they run out the door). Never a pose: nobody just looms, stares or cowers. Never stop in the middle.",
].join("\n");

export const leanRulesNow = (env: Record<string, string | undefined> = process.env, o: { genre?: string; creature?: boolean; /** today's engine films it: the rules as they stood */ before?: boolean } = {}): string =>
  env.LEAN_BRIEF_FULL === "on" && String(o.genre || "horror") === "horror" ? LEAN_BRIEF_RULES : o.before ? LEAN_BRIEF_RULES_BEFORE : leanRulesFor(o);

export const LEAN_BRIEF_RULES = [
  "THE STORY",
  "1. THE IDEA IS THE STORY. Same people, same place, same events in the same order, the threat exactly as the idea names it. Add only what joins its events and makes them land. Where the idea says how something happens or ends, the idea wins over every rule here (the safety limits still hold).",
  "2. MAKE IT FILMABLE. A vague part becomes one concrete thing we can see. What a camera cannot show (a thought, backstory, a feeling of cold) becomes a look, an action or a short line. What does not fit the length is left out, never squeezed into one shot.",
  "3. CONTEXT FIRST, BUSY FIRST. The first shot shows the people already doing what the idea says, with their hands, in a warm ordinary moment that is already under way (a tree being decorated already has its lights and most of its ornaments on); the first line or two let a stranger know who they are to each other and what they are doing.",
  "4. THE SHAPE: ordinary moment → the first small wrong thing → it builds over several shots → the scare, SEEN → an ending that answers the idea. Every shot changes something, and the shots are in time order: nothing is shown after a shot that has already moved past it. After the idea's last event add at most TWO shots. End on the idea's own payoff, or on a cliffhanger that makes the viewer need the next part; never on a description of something strange, never on the light going out.",
  "",
  "EVERY SHOT IS A PROMPT FOR AN AI VIDEO MODEL",
  "The model films each VISUAL literally, 3 to 5 seconds, from photos of the cast members it names. What is not written is not filmed; anyone named appears; it cannot write words, and it fumbles anything fiddly.",
  "5. ONE SHOT, ONE THING. Start with the framing (\"Wide:\", \"Medium:\", \"Close on JAMAL's face:\", \"Close on the bulb:\", \"JAMAL's POV:\"). Then one subject doing one plain physical thing we watch to its end. Never two events in a shot, and never a chain of them (\"crouches, pushes bins aside, glances back, then squints\" is four shots or one: pick the one that matters). Anything that travels (walking, stairs, a charge, a rolling object) is Medium or Wide. Under 35 words.",
  "6. SIMPLE, CLEAR, WHOLE. Say who moves, which way, from where to where. Everyday moves only: walk, stop, turn, look, crouch, pick up, lift, carry, set down, step back, raise arms. Never fold or open box flaps, tear tape, wrap, tie, unpack or sort through things; a box is already open or stays shut. A small object is named by its shape, size and colour, in the SAME words every time (\"a round red glass Christmas ball the size of an orange\", never just \"an ornament\": the model drew a vase), and it does what such a thing does (a ball ROLLS). The camera stays still unless the shot is someone walking.",
  "7. ONLY WHO IS THERE. A VISUAL names every person in the shot by NAME in capitals, and nobody else: someone in another room is not named, not seen and says nothing. Give each person in the shot their own small action and how they feel. A VISUAL never says what anyone wears: clothes are in \"cast\" only.",
  "8. NATURAL PEOPLE. They lean, shift, glance over, half-smile, talk while doing something. Nobody poses or acts big. Touch only as their relationship allows.",
  "9. NOTHING WRITTEN, NOTHING FAKE. No readable words on anything: every box, bin, sign and label is plain. No brand logos: shoes and clothes are plain. No breath that fogs. A clock is digital, and only ever in its own close shot. A light is shown where it really hangs (\"a bare bulb on its cord from a ceiling joist\"), and never before it is switched on.",
  "10. WHAT HAPPENS STAYS HAPPENED. A bulb that blew stays dark for the rest of the film: EVERY later VISUAL in that room starts with the dark and names the only light left (\"In the dark, lit only by the glow from the stairwell door: …\"), and no later shot shows a lit bulb or lamp there; a door left open stays open, a dropped thing stays on the floor; later VISUALS say so in a few words (\"in the dim glow from the stairwell door\").",
  "",
  "PLACES",
  "11. ORDINARY ROOMS, as a house really looks: an average lived-in family home in normal light, a little cluttered. Never a showroom, never a spooky or abandoned set, never \"eerie\" in the words. The fear comes from what happens in a place that feels safe.",
  "12. A WHERE is a plain list of what kind of room it is and what is in it (\"the basement, a family storage basement: shelves of plain bins, an old bike, a water heater, one bare bulb on a cord\"). The SAME words, letter for letter, every time we are there. It holds only what that room really holds, the way a family leaves it: a few mismatched things, never rows of identical bins or shelves. A room whose light will die has ONE light, named in its WHERE (the bare bulb on its cord), the same one the burst shot shows: no other lamp or fixture in that room.",
  "13. AT MOST THREE PLACES, each visited once, in order; never cut back and forth. Going somewhere is FILMED in its own shots: leaving, the way there, arriving. Never cut into the middle of another room with the person already in it. Stairs between two rooms are a place of their own, with their own WHERE. THE WAY IN IS THE WAY OUT: the door or stairs a person came in by are named in that room's WHERE (\"open wooden stairs up to the hall along the left wall\"), and anyone who flees uses exactly that; no door, stairwell or exit appears that the film has not already shown.",
  "",
  "TALK",
  "14. FEW WORDS, REAL WORDS. Horror is mostly silent: about one shot in three has no line. Lines are how these people really talk: short, casual, contractions, half-finished, a little teasing between people who know each other. Nobody explains the plot or names a feeling. A name is spoken at most once in the film, and always whole: never shortened, never a nickname (Valentina is never \"Val\").",
  "15. A LINE IS SAID WHERE ITS SPEAKER IS, about what they see right then, to someone in the shot with them or plainly to themselves. Nobody calls between rooms; nobody is heard from off screen. A person alone is silent or mutters. Only the cast speak; the creature never does unless the idea says so.",
  "16. A LINE NEVER FIGHTS ITS PICTURE. It is true of what the shot shows, and comes after the thing it reacts to, never before.",
  "",
  "THE CREATURE",
  "17. NAMED, ALWAYS. Every VISUAL it is in, even as a shape, calls it by its NAME in capitals. An unnamed \"figure\" is drawn as a stranger. It behaves exactly as its own line above says. There is ONE of it: never in two places in a shot, and a close shot of its face shows nothing of it elsewhere in the frame.",
  "18. BUILT, NEVER SPAWNED. First a shot of the spot where it will be: EMPTY and dark. Then the effect before the thing (a sound, an object that moved). Then its first sight, barely a sight: far back, half hidden, still, some light just catching its face. Only in a later shot is it clear. Only after that does it come closer.",
  "19. THE PERSON SEES IT, THEN REACTS, with the whole body: turns, freezes, flinches back hard, stumbles into the shelves, drops what they hold. Never calm beside it, and never standing facing it at arm's length as if in talk: from its first clear sight on, they are backing away, pressed against something or running. They look at it, not at each other. NOBODY TALKS TO IT: no \"get away\", \"move\", \"what do you want\", \"please\". Fear is a gasp, a real curse (\"What the fuck.\", \"Oh shit.\"), a scream, a name shouted for help, or no sound at all; then they back away or run. NEVER the movie lines nobody says: \"No, no, no\", \"Oh no\", \"Nope\", \"This can't be happening\", \"Huh\" (alone or opening a line), \"Hello?\" (the owner, 12-18: \"no no no is not realistic\").",
  "20. THE SCARE IS LIT AND SHOWN. A light that dies is its own close shot: the bulb bursts in sparks and glass and the room drops dim. What the idea says happens next (the charge, the grab) gets its own shots after it, lit by what is left (the spill from a doorway, a phone), never pitch black. Its face is always lit enough to see what it is.",
  "",
  "RHYTHM AND TIME",
  "21. CUT LIKE A FILM: a wide to show where we are, the detail up close, a face reacting, the reveal. Never three close singles in a row. Hold the quiet a beat longer than is comfortable, then release.",
  "22. ADD IT UP. A spoken shot runs as long as its line (about 2.6 words a second) plus a breath, never over 8 seconds. Silent shots run their SECS. The shots together come to the length given below.",
].join("\n");

export const LEAN_BRIEF_FIELDS = [
  "WHAT TO RETURN — one JSON object:",
  "· \"title\": see THE TITLE below. \"musicMood\": a short phrase.",
  "· \"cast\": one entry per chosen person, in the order given, each starting with their exact NAME, then their fixed look and age, then the one outfit they wear all film (\"JAMAL, a … man in his early thirties, wearing a grey henley shirt and dark jeans\"). The creature has no \"cast\" entry.",
  "· \"figure\": the creature's NAME in capitals and its look, in one sentence (leave out when there is none).",
  "· \"places\": each WHERE of the film, once, in order. \"keyObject\": the one object the story turns on, in a few words.",
  "· \"scenes\": the shots, in order. Each has:",
  "    \"visual\" (rule 5) · \"where\" (rule 12) · \"staging\": where the people of this shot are, to each other and the room, in a few plain words",
  "    \"caption\": \"NAME: what they say\" — one speaker — or \"\" for a silent shot · \"tone\": how the line is said (never \"flat\") · \"feel\": two to five words for what the person we watch feels",
  "    \"beat\": for a spoken shot \"two\" (both in frame), \"single\" (the speaker alone, close) or \"over\" (over the listener's shoulder); for a silent shot \"hold\" (the people in the place, one slow thing done; \"secs\" 4 to 8), \"react\" (a silent close-up of one person; \"who\": [\"NAME\"]), \"move\" (one person walks away from us through the place; \"who\": [\"NAME\"]), or \"insert\" (a close shot of ONE THING with nobody in frame; also \"thing\": the object in at most 12 words, the same words every time; about 3 seconds)",
  "    \"secs\": seconds, on every silent shot · \"solo\": \"NAME\" on every shot where that cast member is the only one of the cast in the place",
  "    the LAST shot also has \"button\": \"blackout\"",
].join("\n");

/** WHAT TO RETURN, CUT TO WHAT IS READ (12-19). The block above asks for staging, beats, "who", "solo", a button, the places and
 *  a key object: the engine that films whole shots reads none of them (lean-scenes.ts → the plain shot), old code passes
 *  rewrote the script to suit them, and a beat marked "insert" had its VISUAL rewritten by code. Asked for now: the shot's
 *  words, its place, its line and how it is said — and the seconds of a silent shot. ("feel" too is gone: the engine read it
 *  only where a spoken shot had no "tone" — lean-scenes.ts → delivery.) LEAN_BRIEF_FULL=on: the block above. */
export const leanFieldsFor = (o: { creature?: boolean; /** outside horror: the one more person a story may turn on */ more?: boolean } = {}): string => [
  "WHAT TO RETURN — one JSON object:",
  "· \"title\": see THE TITLE below. \"musicMood\": a short phrase.",
  `· "cast": one entry per chosen person in the order given, then one for each of the story's own people, each starting with their exact NAME, then their fixed look and age, then the one outfit they wear all film ("JAMAL, a … man in his early thirties, wearing a grey henley shirt and dark jeans").${o.creature ? " The creature has no \"cast\" entry." : ""}`,
  ...(o.creature ? ["· \"figure\": the creature's NAME in capitals and its look, in one sentence (leave out when there is none)."] : []),
  "· \"scenes\": the shots, in order. Each has:",
  "    \"visual\": what the camera films (rule 2) · \"where\": the place (rule 4)",
  "    \"caption\": \"NAME: what they say\" — one speaker — or \"\" for a silent shot · \"tone\": how the line is said, two to five words (never \"flat\")",
  "    \"secs\": on a silent shot only: 2, 3 or 4",
  // THE WRITER TALKS TO THE ENGINE ITSELF (the owner, 12-23: "WRITER NEEDS A BRAIN AND THE ABILITY TO INTELLIGENTLY PROMPT WHATS REQUIRED FOR DIFFERENT AND
  //  SPECIFIC SCENES TO BE SENT TO THE ENGINE AND SEEN CORRECTLY IDENTIFYING PROBLEMS BEFORE OCCURING")
  "· \"plan\": THINK FIRST, and take the time it needs. The map of this film as the VIEWER will see it: each place, what is at screen left and at screen right, which way everybody is going in every shot, and how each cut keeps it. Then how each person feels and where they look, shot by shot. A few plain sentences.",
  "· \"risks\": then watch it in your head as a stranger would, made by that literal model. Name every way THIS film could come out wrong, one short line each, with what you will do about it. Go back and change the plan until none of them can happen.",
  "· \"film\": THE PROMPT THE VIDEO MODEL IS SENT, word for word, written by you last, the way its makers ask for it (what you know, above): the whole film in a sentence; what stays fixed, with the map in screen left and screen right; then the shots, \"Shot 1 [0-4s]:\", \"Shot 2 [4-7s]:\" and so on, times touching, the last one ending exactly at the film's length. The same people, events, places and order as your \"scenes\", people by their NAMES, every spoken line exactly as in its caption, in double quotes, in the shot it belongs to. Everything this film needs said, and nothing it does not. Under 4,200 characters.",
].join("\n");
/** …and the answer's shape: only those fields exist, so nothing else can be filled in (film-engine.server.ts → the lean page). */
export const LEAN_TREATMENT_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    musicMood: { type: "string" },
    cast: { type: "array", items: { type: "string" } },
    figure: { type: "string" },
    plan: { type: "string" },
    risks: { type: "array", items: { type: "string" } },
    scenes: {
      type: "array",
      items: {
        type: "object",
        properties: { visual: { type: "string" }, where: { type: "string" }, caption: { type: "string" }, tone: { type: "string" }, secs: { type: "number" } },
        required: ["visual", "where", "caption"],
      },
    },
    film: { type: "string" },
  },
  required: ["plan", "risks", "scenes", "film", "musicMood", "title", "cast"],
} as const;

/** WHO THE WRITER IS, by the genre it writes ("short comedy films", "short films"). */
const GENRE_WORD: Record<string, string> = { horror: "horror ", comedy: "comedy ", skit: "comedy ", thriller: "thriller ", action: "action ", romance: "romantic ", scifi: "science-fiction ", fantasy: "fantasy ", mystery: "mystery ", testmovie: "drama " };

/** A CAPTION AS THE ENGINE READS IT (12-19 — lean-scenes.ts → turnsOf reads only "NAME: words"). "MEI (whispering): Go." lost
 *  its speaker (sent as 'Someone says: "MEI (whispering): Go."'), "MEI: (screams)" was no line at all and the scream was never
 *  asked for, and "(softly) Go." had the direction spoken. The direction goes to the TONE, a sound with no words to the
 *  shot's own words. Pure; anything it does not know is returned as written.
 *  (…and the review, same day: "MEI: *Omar?*" was taken for a sound — the line deleted and "MEI omar?." written into the shot,
 *  which put OMAR's face in the take; "(beat)" became the action "MEI beat."; "(panting)" was dropped because the room had
 *  "pants" hanging in it. Now: marks of emphasis go and the line stays; a pause is nothing; a SOUND is one of a known kind,
 *  added as a sentence about the speaker; and a note that names another of the cast is never written into the shot.) */
const PAUSE_MARK = /^(?:an?\s+)?(?:long\s+|short\s+|brief\s+|heavy\s+|dead\s+)?(?:beat|pause|silence|silent|quiet|nothing|no (?:answer|response|reply|words?)|says nothing|stays silent|\.{2,}|…)$/i;
// (THE SOUND IS READ BY ITS OWN WORD — the review, 12-19: the stem was cut off the end with a list of endings, and the first
//  ending that fit won: "screaming" lost "ming", "gasping" "ping", "shouting" "ting", so 16 common sounds came out "A sound is
//  heard" and a scream already in the shot was written in again. The word is now captured whole and its ending let go.)
const SOUND_BASE = "gasp|scream|shriek|yell|shout|cr(?:y|ies|ied|ying)|sob|weep|wail|whimper|moan|groan|grunt|sigh|laugh|giggl|chuckl|snicker|snort|cough|chok|retch|gag|pant|wheez|breath|exhal|inhal|sniffl?|hiccup|yawn|hum|whistl|growl|snarl|hiss|roar|howl|yelp|squeal|squeak|gulp|swallow|stammer|stutter|mumbl|mutter|murmur|scoff|shush|whisper";
const SOUND_END = "(?:e|es|ed|s|ing|bing|ming|ging|ning|ting|ping|er|ers|ter)?";
const SOUND_WORD = new RegExp(`(?<![\\p{L}])(${SOUND_BASE})${SOUND_END}(?![\\p{L}])`, "iu");
const SOUND_WORDS = new RegExp(SOUND_WORD.source, "giu");
const ONE_SOUND = new RegExp(`^(?:${SOUND_BASE})${SOUND_END}$`, "iu");
const stemOf = (m: RegExpMatchArray | RegExpExecArray): string => (/^cr/i.test(m[1]) ? "cry" : m[1].toLowerCase());
/** a note that is nothing but sounds ("*Screams*", "gasps, then screams") */
const onlySounds = (bare: string): boolean => !bare.replace(SOUND_WORDS, " ").replace(/\b(?:then|and|softly|loudly|quietly|again|out|suddenly)\b|[\s,.!…-]/giu, "").length;
/** A sound heard from somebody the shot does not show: its noun, said with nobody's name. */
const HEARD: Record<string, string> = { gasp: "A gasp", scream: "A scream", shriek: "A shriek", yell: "A yell", shout: "A shout", cry: "A cry", cri: "A cry", sob: "Sobbing", weep: "Weeping", wail: "A wail", whimper: "A whimper", moan: "A moan", groan: "A groan", grunt: "A grunt", sigh: "A sigh", laugh: "A laugh", giggl: "A giggle", chuckl: "A chuckle", snicker: "A snicker", snort: "A snort", cough: "A cough", chok: "Choking", retch: "Retching", gag: "Gagging", pant: "Panting", wheez: "Wheezing", breath: "Breathing", exhal: "A long breath out", inhal: "A sharp breath in", sniff: "A sniff", sniffl: "Sniffling", hiccup: "A hiccup", yawn: "A yawn", hum: "Humming", whistl: "Whistling", growl: "A growl", snarl: "A snarl", hiss: "A hiss", roar: "A roar", howl: "A howl", yelp: "A yelp", squeal: "A squeal", squeak: "A squeak", gulp: "A gulp", swallow: "A swallow", stammer: "Stammering", stutter: "Stuttering", mumbl: "Mumbling", mutter: "Muttering", murmur: "A murmur", scoff: "A scoff", shush: "A shush", whisper: "A whisper" };
const heardNoun = (stem: string): string => HEARD[stem] || HEARD[stem.replace(/e$/, "")] || "A sound";
/** every sound of the note, in order: "A gasp, then a scream" (the review, 12-19: "(gasps, then screams)" kept only the gasp) */
const heardNouns = (bare: string): string => {
  const ns = [...bare.matchAll(SOUND_WORDS)].map((m) => heardNoun(stemOf(m)));
  const uniq = ns.filter((n, i) => ns.indexOf(n) === i);
  return uniq.length ? uniq.map((n, i) => (i ? n.charAt(0).toLowerCase() + n.slice(1) : n)).join(", then ") : "A sound";
};
const conj3 = (w: string): string => (/(?:sh|ch|ss|x)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`);
/** "MEI screams." — one person's sound, said as what they do (the first word made to agree: "scream into the pillow" →
 *  "screams into the pillow"; "hiss" → "hisses", never "MEI hiss." or "MEI, gasps, then screams.") */
const soundSentence = (who: string, sound: string): string => {
  const said = sound.toLowerCase().trim();
  const first = said.split(/\s+/)[0].replace(/[^\p{L}]+$/u, "");
  if (/^(?:a|an|the)$/.test(first)) return `${who} lets out ${said}.`;
  if (/ing$/.test(first)) return `${who} is ${said}.`;
  if (/s$/.test(first) && !/ss$/.test(first)) return `${who} ${said}.`;
  return `${who} ${conj3(first)}${said.slice(first.length)}.`;
};
const baseOf = (w: string): string => (/ies$/i.test(w) ? `${w.slice(0, -3)}y` : /(?:sh|ch|ss|x)es$/i.test(w) ? w.slice(0, -2) : /[^s]s$/i.test(w) ? w.slice(0, -1) : w);
/** "DANIEL and MEI scream." — two or more people's sound, the verb made plural */
const soundSentenceMany = (names: ReadonlyArray<string>, sound: string): string => {
  const who = names.length > 2 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names.join(" and ");
  const said = sound.toLowerCase().trim();
  const first = said.split(/\s+/)[0].replace(/[^\p{L}]+$/u, "");
  if (/^(?:a|an|the)$/.test(first)) return `${who} let out ${said}.`;
  if (/ing$/.test(first)) return `${who} are ${said}.`;
  return `${who} ${said.split(/(\s+)/).map((w) => (ONE_SOUND.test(w.replace(/[^\p{L}]/gu, "")) ? w.replace(/\p{L}+/u, (x) => baseOf(x)) : w)).join("")}.`;
};
/** WHO MAKES THE SOUND, AS THE ENGINE READS THE SHOT (the review, 12-19). The test was the speaker's name anywhere in the
 *  words, so "THE KEEPER gone", "no sign of THE KEEPER", "MEI's POV:" and "where MEI calls down" counted as showing them, and
 *  the sound sent their face into a shot that says they are not in it; "MEI and DANIEL: (scream)" was one name no shot holds,
 *  so the two people on screen screamed "from somewhere out of sight"; and "a tall hooded figure" — the film's one creature,
 *  as the engine reads it (lean-scenes.ts → shapesAreTheThing) — hissed from out of sight. Now each speaker ("MEI and DANIEL",
 *  "DANIEL & MEI", "BOTH" = the people the shot shows) is looked for the way the take looks (lean-scenes.ts → shownIn), and
 *  an unnamed shape counts as the film's one creature. */
const SHAPE = /\b(?:a|an|the)\s+(?:(?:tall|thin|dark|pale|hooded|black|hunched|still|motionless|crooked|robed|faceless|human)[ ,-]+){0,3}(?:shape|figure|silhouette|form|outline)\b/i;
function soundMakers(who: string, visual: string, cast: ReadonlyArray<string>, o: { creatures?: ReadonlyArray<string>; where?: string }): { names: string[]; shape: boolean } {
  const low = (n: string): string => String(n || "").trim().toLowerCase().replace(/^the\s+/, "");
  const creatures = (o.creatures || []).map(low).filter(Boolean);
  const all = /^(?:both|all|everyone|everybody|they|them|together|all of them|the two of them|the others)$/i.test(who.trim());
  const people = cast.map((n) => String(n || "").trim()).filter((n) => n && !creatures.includes(low(n)));
  const said = all ? people : who.split(/\s*(?:,|&|\+|\band\b)\s*/i).map((x) => x.trim()).filter(Boolean);
  const names = said.filter((n) => shownIn(visual, o.where || "", [{ name: n, id: n }]).length > 0);
  if (names.length) return { names, shape: false };
  const shape = creatures.length === 1 && said.some((n) => low(n) === creatures[0]) && SHAPE.test(visual);
  return { names: [], shape };
}
export function leanCaption(caption: unknown, tone?: unknown, visual?: unknown, /** the film's people, by the names the script uses — a note that names another of them is never written into the shot */ cast: ReadonlyArray<string> = [], /** the film's creatures and the shot's WHERE — who a sound is from is read as the take reads it (soundMakers) */ o: { creatures?: ReadonlyArray<string>; where?: string } = {}): { caption: string; tone: string; visual: string } {
  let c = String(caption ?? "").replace(/\s+/g, " ").trim();
  let t = String(tone ?? "").replace(/\s+/g, " ").trim();
  let v = String(visual ?? "").trim();
  if (!c) return { caption: "", tone: t, visual: v };
  const said = (dir: string): void => { const d = dir.replace(/^[\s(\[*]+|[\s)\]*.]+$/g, "").trim(); if (d && !t) t = d.slice(0, 100); };
  // "NAME (direction): line" → "NAME: line"
  const m1 = /^([\p{L}][\p{L}\p{N} .'’-]{0,38}?)\s*[(\[]([^)\]]{1,60})[)\]]\s*:\s*([\s\S]*)$/u.exec(c);
  // (a screenplay's mark — "(V.O.)", "(O.S.)", "(CONT'D)" — is no way of saying a line: it was sent as the tone "V.O")
  if (m1) { if (!/^(?:V\.?\s?O\.?|O\.?\s?S\.?|O\.?\s?C\.?|CONT['’]?D\.?|CONTINUING|CONTINUED)$/i.test(m1[2].trim())) said(m1[2]); c = `${m1[1].trim()}: ${m1[3].trim()}`; }
  const m = /^([^:]{1,40}):\s*([\s\S]*)$/.exec(c);
  if (!m) return { caption: c, tone: t, visual: v };
  const who = m[1].trim();
  let line = m[2].trim();
  // "NAME: (direction) line" → the direction is how it is said
  const m2 = /^[(\[]([^)\]]{1,60})[)\]]\s*([\s\S]*)$/.exec(line);
  if (m2 && /[\p{L}\p{N}]/u.test(m2[2])) { said(m2[1]); line = m2[2].trim(); }
  // "NAME: (…)" / "NAME: *…*" and nothing else
  const m3 = /^([(\[*])([^)\]*]{1,60})[)\]*]\.?$/.exec(line);
  if (m3) {
    const inner = m3[2].trim();
    const bare = inner.replace(/[.!?…]+$/, "").trim();
    // a pause is not a sound and not a word: nothing is said, nothing is done
    if (PAUSE_MARK.test(bare)) return { caption: "", tone: t, visual: v };
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const names = (text: string): boolean => cast.some((n) => { const k = String(n || "").trim(); return !!k && k.toLowerCase() !== who.toLowerCase() && new RegExp(`(?<![\\p{L}])${esc(k)}(?![\\p{L}])`, "iu").test(text); });
    const sound = SOUND_WORD.exec(bare);
    // (…a sound, when it has one of the sound words and is no question; inside *…* only when it is written small ("*gasps*")
    //  or is nothing but sounds ("*Screams*" — the review, 12-19: a capitalised sound was spoken as the word "Screams"))
    if (!!sound && !/\?$/.test(inner) && (m3[1] !== "*" || /^[\p{Ll}]/u.test(bare) || onlySounds(bare))) {
      // a sound, no words: something the person DOES — it joins the shot's words, unless it would name somebody else into them
      if (names(bare)) { if (!t) t = bare.slice(0, 100); return { caption: "", tone: t, visual: v }; }
      const stem = stemOf(sound);
      const end = (x: string): string => `${x.replace(/\s+$/, "")}${/[.!?…]["'’]?$/.test(x.trim()) || !x.trim() ? "" : "."}`;
      // (…unless the shot does not show them — the review, 12-19: "THE KEEPER: (growls)" on DANIEL's close-up became "THE KEEPER
      //  growls." and the creature's pictures were sent into his shot. A sound from somebody the shot does not show is HEARD:
      //  no name goes into the shot. Who it shows is read as the take reads it — soundMakers.)
      const makers = soundMakers(who, v, cast, o);
      if (makers.shape) return { caption: "", tone: t, visual: `${end(v)} ${soundSentence("It", bare)}`.trim() };
      if (!makers.names.length) return { caption: "", tone: t, visual: `${end(v)} ${heardNouns(bare)} is heard from somewhere out of sight.`.trim() };
      // ("pants" hanging on a hook is not panting — the review, 12-19, chain-9)
      const there = stem.length >= 3 && makers.names.every((n) => new RegExp(`(?<![\\p{L}])${esc(n)}(?![\\p{L}])[^.;!?]{0,60}?(?<![\\p{L}])${esc(stem)}${stem === "pant" ? "(?:ing|ed)" : SOUND_END}(?![\\p{L}])`, "iu").test(v));
      if (!there) v = `${end(v)} ${makers.names.length > 1 ? soundSentenceMany(makers.names.map((n) => n.toUpperCase()), bare) : soundSentence(makers.names[0].toUpperCase(), bare)}`.trim();
      return { caption: "", tone: t, visual: v };
    }
    // *Omar?* or (No.) — a spoken line written with marks: the marks go, the line stays
    if (m3[1] === "*" || /^[\p{Lu}\p{N}]/u.test(inner) ) return { caption: `${who}: ${inner}`, tone: t, visual: v };
    // (looks at the door) — a direction with no words: how the shot is played, never spoken, never an action of ours
    if (!t) t = bare.slice(0, 100);
    return { caption: "", tone: t, visual: v };
  }
  // a direction AFTER the words — "Daniel! (screams)" — is how it is said, never spoken (the review, 12-19)
  const m4 = /^([\s\S]*?[\p{L}\p{N}][\s\S]*?)\s*[(\[]([^)\]]{1,60})[)\]]\s*$/u.exec(line);
  if (m4 && !/[(\[]/.test(m4[1])) { said(m4[2]); line = m4[1].trim(); }
  // emphasis marks inside a line are not said: "I *told* you."
  line = line.replace(/\*([^*\n]{1,60})\*/g, "$1");
  return { caption: `${who}: ${line}`, tone: t, visual: v };
}

/** THE SHOTS THAT CAME BACK, KEPT TO THE COUNT — AND THE ENDING WITH THEM (12-19). An answer with more shots than asked was cut
 *  at the count, so the film lost its last shots: the ending the rules ask for. One or two extra are kept (the length fit and
 *  the price both read the script's real run); beyond that the LAST shot is kept and the ones before it go. */
export function leanShotsKept<T>(shots: ReadonlyArray<T>, asked: number): { shots: T[]; dropped: number } {
  const n = Math.max(1, Math.round(asked) || 1);
  const cap = n + Math.max(1, Math.ceil(n / 5));
  if (shots.length <= cap) return { shots: shots.slice(), dropped: 0 };
  return { shots: [...shots.slice(0, cap - 1), shots[shots.length - 1]], dropped: shots.length - cap };
}

/** THE GENRE'S STORY LINE WITHOUT THE OLD ENGINE'S STAGING (the review, 12-19): the long brief's genre line was written for an
 *  engine that put both people in every shot facing the camera — "Something HAPPENS in every shot that the two can do in one
 *  take, both faces toward the camera…", "Chases, jumps and falls … are said, never shown", "with both faces to us". The page
 *  films one subject a shot and shows what happens, so only those words go; the story rules stay word for word. */
const STAGING_WORDS: ReadonlyArray<readonly [string, string]> = [
  [" that the two can do in one take, both faces toward the camera — a door shouldered open, a rope hauled in, a hatch wrenched up, the two hurrying TOWARD the camera together — ", " — a door shouldered open, a rope hauled in, a hatch wrenched up, a run for the way out — "],
  [" Chases, jumps and falls happen between shots and are said, never shown.", ""],
  [" made across the space between them with both faces to us:", " made across the space between them:"],
  [", each still the full length the film asks for;", ";"],
  [" a big, ordinary thing already in view where the two are: every clue of a place is named in the FIRST VISUAL there (a stopped clock, a third cup, muddy boots), and in each later shot one of the two picks one up or points at it.", " a big, ordinary thing in plain view (a stopped clock, a third cup, muddy boots) that one of them picks up or points at."],
];
export const pageGenreLine = (g: string): string => STAGING_WORDS.reduce((s, [from, to]) => s.split(from).join(to), g);
/** The lean brief for an acted film, built from the long one: the maker's own lines kept word for word, the rules said
 *  once. null when the long brief is not one this can read. */
/** THE STORY'S OWN PEOPLE (the owner, 2026-12-23: "The main story prompts need to follow this also in all of the hubs, to prevent restriction. Can
 *  create characters if mentioned"). Nobody was picked and the idea says who is in it: they are the cast. (own-people.server.ts) */
export const OWN_PEOPLE = "THE CAST IS THE IDEA'S OWN PEOPLE — everybody it names or mentions, exactly as it says they are, with its names and ages. A child is a child, an old man is an old man. Nobody named: a simple first name each. Only as many as the idea needs, four at most: somebody who is alone in the idea is alone in the film. Return them as \"cast\", ONE entry each, starting with their one-word name (or THE FATHER, THE CLIENT) and then one fixed look: age, man, woman, boy or girl, where they are from when the idea or its language says it, face, hair, what they wear. In a spoken line people call each other as family and friends really do, never by a description.";
/** …and with a cast that WAS picked, whoever else it needs */
export const ALSO_PEOPLE = "They play the roles that FIT them. Anybody else the idea mentions or the story truly needs (a father, a sister, a child, a waiter, the client) is their OWN character: add them to \"cast\" after the chosen ones, up to four, called by the name or the role the idea gives in capitals (\"ALI\", \"THE FATHER\"), with one fixed look: age, man, woman, boy or girl, face, hair, clothes. They are in shots and speak like anybody else. A grown-up never plays a child. Nobody the idea does not need, and no pets it does not mention. In a spoken line people call each other as family and friends really do, never by a description.";
export function leanBriefFrom(long: string, o: { scenes: number; /** the film's genre key (film-engine.server.ts → tmpl.key); none: horror */ genre?: string; /** the film is NOT the lean engine's (today's engine films it): it is asked for the beats and staging that engine reads — LEAN_BRIEF_FIELDS */ oldFields?: boolean; /** a next episode: what came before (film-series.ts → seriesPageBrief) */ series?: string }): string | null {
  if ((process.env.LEAN_BRIEF || "").trim().toLowerCase() === "off") return null;
  const lines = String(long || "").split("\n");
  const genre = pageGenreLine(line(lines, "Write a short "));
  // (THE WHOLE IDEA — the review, 12-19: an idea typed on several lines, a place picked in the room (it is joined to the idea's
  //  END) and a comedy's chosen sketch (joined to the idea line by line) all reached the writer as the idea's FIRST line,
  //  ending in an unclosed quote — while the head writer was handed all of it and judged the script against words its writer
  //  never saw. Everything from the THEME line to the line that closes the quote is the idea.)
  const themeAt = lines.findIndex((l) => l.trimStart().startsWith("THEME / what it's about:") || (!!o.series && l.trimStart().startsWith("WHAT HAPPENS IN THIS EPISODE:")));
  const themeEnd = themeAt < 0 ? -1 : lines.findIndex((l, i) => i >= themeAt && l.includes('". Tell EXACTLY this'));
  const themeLast = themeAt < 0 ? -1 : themeEnd >= themeAt ? themeEnd : themeAt;
  // (…and the line the brief puts right after it when a starter was dealt — "The maker typed only "clown wedding" — the theme
  //  above was dealt to start from that…" — the review, 12-19: the words the maker typed reached no call at all)
  const dealt = themeLast >= 0 && /^(?:The maker typed only |The theme above was dealt )/.test(String(lines[themeLast + 1] || "").trimStart()) ? lines[themeLast + 1].trim() : "";
  const theme = themeAt < 0 ? (o.series ? "Decide what happens next in this episode." : "") : `${lines.slice(themeAt, themeLast + 1).join("\n")}${dealt ? `\n${dealt}` : ""}`;
  // (the brief's own lines are read only OUTSIDE the idea — an idea line that begins "SAFETY:" is the maker's, never the rule)
  const rest = lines.map((l, i) => (themeAt >= 0 && i > themeAt && i <= themeLast ? "" : l));
  const cast = line(rest, "THE CAST IS ALREADY CHOSEN") || line(rest, "THE CAST IS THE IDEA'S OWN PEOPLE");
  const genders = line(rest, "CAST GENDERS");
  // (a horror film's safety line; any other genre's is its own — "SAFETY: keep it general and true…", word for word)
  const horror = String(o.genre || "horror") === "horror";
  const safety = horror ? line(rest, "This is FICTIONAL") : line(rest, "SAFETY:");
  // (every character is OUR OWN — character-mark.ts → ORIGINAL_CAST: a famous character the idea names is only a hint; kept
  //  word for word. The lean page had left it out since 12-18.)
  const ownCast = line(rest, "EVERY CHARACTER IS OUR OWN");
  // (the brief's OWN length line, at the start of its line — the review, 12-19: "THE LENGTH IS 90 SECONDS of panic…" typed as the
  //  idea's first line was read before the brief's own "THE LENGTH IS 23 SECONDS", and the page asked for 90)
  const secs = Number((rest.join("\n").match(/^\s*THE LENGTH IS (\d+) SECONDS/m) || [])[1]) || 0;
  if (!genre || !theme || !cast || !safety || !secs || !(o.scenes > 0)) return null;
  // (the creature's own line, up to where the long brief turns to the old two-in-every-shot staging of it)
  const threatAll = line(rest, "THE THREAT — chosen by the maker");
  // (the idea's own, described in it: own-people.server.ts)
  const threatOwn = line(rest, "THE THREAT — the idea's own:");
  // (…"THE CHOSEN CREATURES (" with two — the review, 12-19: only the one-creature form was cut)
  const cut = threatAll.search(/ THE CHOSEN CREATURES? \(/);
  const threatLong = cut > 0 ? threatAll.slice(0, cut).trim() : threatAll;
  // THE CREATURE IS ITS PICTURE, NOT A PARAGRAPH (12-19 — the owner: "forget the creature descriptions and abilities bullshit,
  //  its fucking up the qualities i think. they can describe it in the prompt if they like"). The writer gets its NAME; the
  //  video model draws it from its own pictures. LEAN_CREATURE_WORDS=on: its look, movement and "known for", as before.
  const threatName = (threatLong.match(/chosen by the maker:\s*([^—\n]+?)\s+—/) || [])[1] || "";
  // (…and a BRIEF look — the owner, same hour: "brief description okay, but were asking too much": its first clause, 14 words at most)
  // (…cut at a comma, never mid-phrase — the review, 12-19: "…hooded robe, with a cracked", "…covered in matted")
  const lookOf = (said: string): string => {
    const first = said.split(/\s+WHAT THIS IS\b|\s+KNOWN FOR\b|[.;]/)[0].trim();
    const w = first.split(/\s+/);
    if (w.length <= 14) return first.replace(/[,\s]+$/, "");
    const at = w.slice(0, 14).join(" ");
    const k = at.lastIndexOf(",");
    return (k > 0 ? at.slice(0, k) : at).replace(/[,\s]+$/, "");
  };
  const threatLook = lookOf((threatLong.match(/chosen by the maker:\s*[^—\n]+?\s+—\s*([^\n]*)/) || [])[1] || "");
  // (EVERY CREATURE THE MAKER CHOSE — the review, 12-19: with two, the page named only the first, while the checks after it looked
  //  for both and stamped the second onto "the figure" of every shot. One creature: the line as it was.)
  const threatEach = (threatLong.split(/chosen by the maker:\s*/)[1] || "").split(/;\s+(?=[\p{Lu}][^—;\n]{0,40}?\s—\s)/u)
    .map((e) => { const k = e.indexOf(" — "); return k > 0 ? { name: e.slice(0, k).trim(), look: lookOf(e.slice(k + 3)) } : { name: e.replace(/\.\s*$/, "").trim(), look: "" }; })
    .filter((e) => e.name && e.name.length <= 40);
  const threat = threatLong && threatName && process.env.LEAN_CREATURE_WORDS !== "on" && process.env.LEAN_BRIEF_FULL !== "on"
    ? (threatEach.length > 1
      ? `THE THREAT — chosen by the maker: ${threatEach.map((e) => `${e.name}${e.look ? ` — ${e.look}` : ""}`).join("; ")}. Each is drawn from its own picture. What they do comes from the idea.`
      : `THE THREAT — chosen by the maker: ${threatName}${threatLook ? ` — ${threatLook}` : ""}. It is drawn from its own picture. What it does comes from the idea.`)
    : threatLong;
  const title = line(rest, "• THE TITLE").replace(/^\s*•\s*/, "");
  const world = line(rest, "IT IS TODAY'S REAL WORLD").split(":")[0];
  const lang = rest.find((l) => /^(?:LANGUAGE|Write (?:every|all) )/.test(l.trimStart())) || "";
  // (the chosen people are who the story is about: the cast line's own first sentence and its naming rules, no more)
  const castCut = cast.indexOf(" THE CHOSEN CAST PLAY THE IDEA'S ROLES");
  // (ONE CHOSEN PERSON, OR A THIRD THE STORY TURNS ON — the review, 12-19: outside horror the long brief asks a one-person story for
  //  a second voice, and lets ONE more person the story turns on (the client, the boss, the date) into "cast" with a look of their
  //  own, so they get a face — web.film.tsx gives the writer's extra people one of our actors. The page forbade both, so a comedy
  //  about an Italian client had no client. Horror's page is as it was.)
  // (12-23, the owner: every room, horror too — its creature is still only the one the maker chose, never one of these)
  // (ONE IS ENOUGH — the owner, 12-24: "the auto cast feature now prevent stories ment for someone to be alone": told the story "needs a second voice", the writer
  //  had a stranger walk in on somebody home alone)
  const castTail = / The story needs a second voice:/.test(cast)
    ? `They are the ONLY person in it unless the idea itself brings somebody else: nobody is invented to talk to, nobody walks in. Alone, they may say a line to themselves, or nothing at all. ${ALSO_PEOPLE.replace(" or the story truly needs", "")}${horror ? " The creature or the figure is never one of these." : ""}`
    : `${ALSO_PEOPLE}${horror ? " The creature or the figure is never one of these." : ""}`;
  const castLine = castCut > 0
    ? `${cast.slice(0, castCut).trim()} Each is called only by that name. ${castTail}`
    : cast;
  return [
    `You are a film director and screenwriter who writes short ${GENRE_WORD[String(o.genre || "horror")] ?? ""}films people watch twice. You think in pictures and timing; your people act and talk exactly as real people would; you say less than you know. Be intelligent and creative with THE IDEA YOU ARE GIVEN, faithful to it, and find the one small true detail only this story has.`,
    genre,
    o.series || "",
    theme,
    o.oldFields ? "" : ownCast,
    "",
    castLine,
    threat || threatOwn,
    genders,
    world ? `${world}.` : "",
    lang,
    "",
    `Write it as at most ${o.scenes} consecutive SHOTS, ${secs} seconds in all and never over.`,
    "",
    leanRulesNow(process.env, { genre: o.genre, creature: horror || !!threat || !!threatOwn, before: !!o.oldFields }),
    "",
    o.oldFields || (process.env.LEAN_BRIEF_FULL === "on" && horror) ? LEAN_BRIEF_FIELDS : `${FILM_CRAFT}${genreCraft(o.genre) ? `\n${genreCraft(o.genre)}` : ""}\n\n${leanFieldsFor({ creature: horror || !!threat || !!threatOwn, more: !horror })}`,
    title ? `THE TITLE — ${title.replace(/^THE TITLE — /, "")}` : "",
    "",
    safety,
    "",
    process.env.LEAN_BRIEF_FULL === "on" && horror ? "LAST, BEFORE YOU ANSWER: read your shots against the idea once more — every event it names is there, in its order, SEEN — and against rules 5, 7, 13, 18 and 19: one action per shot, only who is there, no door the film never showed, the creature built over several shots, nobody speaking to it. Fix what is not." : "LAST: read your shots once more. Every event of the idea is there, in order. Each shot is one simple thing.",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
}
