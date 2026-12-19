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

const line = (lines: string[], starts: string): string => lines.find((l) => l.trimStart().startsWith(starts)) || "";

/** ONLY WHAT IS REQUIRED (12-19 — the owner: "Simplify that shit with only things required… running lean as fuck… no rules unless
 *  required to build the video structure"; "We need to be talking to the video models like a child"; "The writer needs to
 *  understand that"; "SIMPLER THE BETTER ONLY WHATS REQUIRED"). Seven rules: each one is something the engine reads to build
 *  the film. The 22 before it are LEAN_BRIEF_RULES_FULL; LEAN_BRIEF_FULL=on brings them back. */
export const LEAN_BRIEF_RULES_SHORT = [
  "YOU ARE WRITING PROMPTS FOR AN AI VIDEO MODEL. Talk to it like a child: short, plain, literal. It films exactly the words of each shot and nothing else. Simple is better.",
  "1. TELL THIS IDEA. The same people, the same events, in the same order. Add only what joins them.",
  "2. ONE SHOT, ONE THING. Each VISUAL is one prompt, 3 to 5 seconds: the framing first (\"Wide:\", \"Medium:\", \"Close on JAMAL's face:\"), then one subject doing one simple thing. Under 30 words.",
  "3. NAME WHO IS IN THE SHOT, in capitals, and nobody else. The creature is named the same way. A name puts that face in the picture.",
  "4. WHERE is the room and the few things in it, in the SAME words every time we are there. At most three places.",
  "5. ONE SPEAKER PER SHOT, written \"NAME: what they say\", and the speaker is in that shot. Most shots have no line. A spoken shot is never over 8 seconds.",
  "6. AFTER A LIGHT GOES OUT, every later VISUAL in that room starts \"In the dark, lit only by …:\".",
  "7. THE SHOTS ADD UP to the length given.",
  // (12-19 — the garage and the laundromat: an "empty" shot was filmed with a person staring at the lens, people stood calm
  //  beside the creature, and the film stopped with nothing decided. The owner: "FIX THE SCRIPTERS… MAKE THE SHIT RIGHT".)
  "8. EVERY SHOT SHOWS A PERSON, THE CREATURE, OR ONE OBJECT MOVING. Never just an empty place. Say which way they face or move: toward the car, toward the window, away from the door.",
  "9. FEAR IS AN ACTION. In every shot with the creature, each person does one scared thing: backs into the wall, grabs the other, drops what they hold, runs. Nobody stands calm near it, nobody walks past it.",
  "10. THE LAST SHOT ENDS IT: they get away, or it gets them. Never stop in the middle.",
].join("\n");

export const leanRulesNow = (env: Record<string, string | undefined> = process.env): string => (env.LEAN_BRIEF_FULL === "on" ? LEAN_BRIEF_RULES : LEAN_BRIEF_RULES_SHORT);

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

/** The lean brief for an acted horror film, built from the long one: the maker's own lines kept word for word, the rules said
 *  once. null when the long brief is not one this can read. */
export function leanBriefFrom(long: string, o: { scenes: number }): string | null {
  if ((process.env.LEAN_BRIEF || "").trim().toLowerCase() === "off") return null;
  const lines = String(long || "").split("\n");
  const genre = line(lines, "Write a short ");
  const theme = line(lines, "THEME / what it's about:");
  const cast = line(lines, "THE CAST IS ALREADY CHOSEN");
  const genders = line(lines, "CAST GENDERS");
  const safety = line(lines, "This is FICTIONAL");
  const secs = Number((long.match(/THE LENGTH IS (\d+) SECONDS/) || [])[1]) || 0;
  if (!genre || !theme || !cast || !safety || !secs || !(o.scenes > 0)) return null;
  // (the creature's own line, up to where the long brief turns to the old two-in-every-shot staging of it)
  const threatAll = line(lines, "THE THREAT — chosen by the maker");
  const cut = threatAll.indexOf(" THE CHOSEN CREATURE (");
  const threatLong = cut > 0 ? threatAll.slice(0, cut).trim() : threatAll;
  // THE CREATURE IS ITS PICTURE, NOT A PARAGRAPH (12-19 — the owner: "forget the creature descriptions and abilities bullshit,
  //  its fucking up the qualities i think. they can describe it in the prompt if they like"). The writer gets its NAME; the
  //  video model draws it from its own pictures. LEAN_CREATURE_WORDS=on: its look, movement and "known for", as before.
  const threatName = (threatLong.match(/chosen by the maker:\s*([^—\n]+?)\s+—/) || [])[1] || "";
  // (…and a BRIEF look — the owner, same hour: "brief description okay, but were asking too much": its first clause, 14 words at most)
  const threatLook = ((threatLong.match(/chosen by the maker:\s*[^—\n]+?\s+—\s*([^\n]*)/) || [])[1] || "").split(/\s+WHAT THIS IS\b|\s+KNOWN FOR\b|[.;]/)[0].split(/\s+/).slice(0, 14).join(" ").replace(/[,\s]+$/, "");
  const threat = threatLong && threatName && process.env.LEAN_CREATURE_WORDS !== "on" && process.env.LEAN_BRIEF_FULL !== "on"
    ? `THE THREAT — chosen by the maker: ${threatName}${threatLook ? ` — ${threatLook}` : ""}. It is drawn from its own picture. What it does comes from the idea.`
    : threatLong;
  const title = line(lines, "• THE TITLE").replace(/^\s*•\s*/, "");
  const world = line(lines, "IT IS TODAY'S REAL WORLD").split(":")[0];
  const lang = lines.find((l) => /^(?:LANGUAGE|Write (?:every|all) )/.test(l.trimStart())) || "";
  // (the chosen people are who the story is about: the cast line's own first sentence and its naming rules, no more)
  const castCut = cast.indexOf(" THE CHOSEN CAST PLAY THE IDEA'S ROLES");
  const castLine = castCut > 0
    ? `${cast.slice(0, castCut).trim()} They play the idea's own roles, called only by these names. Do not add any other named character, and no pets; unnamed background people are fine where the place calls for them.`
    : cast;
  return [
    "You are a film director and screenwriter who writes short horror films people watch twice. You think in pictures and timing; your people act and talk exactly as real people would; you say less than you know. Be intelligent and creative with THE IDEA YOU ARE GIVEN, faithful to it, and find the one small true detail only this story has.",
    genre,
    theme,
    "",
    castLine,
    threat,
    genders,
    world ? `${world}.` : "",
    lang,
    "",
    `Write it as ${o.scenes} consecutive SHOTS, about ${secs} seconds in all.`,
    "",
    leanRulesNow(),
    "",
    LEAN_BRIEF_FIELDS,
    title ? `THE TITLE — ${title.replace(/^THE TITLE — /, "")}` : "",
    "",
    safety,
    "",
    process.env.LEAN_BRIEF_FULL === "on" ? "LAST, BEFORE YOU ANSWER: read your shots against the idea once more — every event it names is there, in its order, SEEN — and against rules 5, 7, 13, 18 and 19: one action per shot, only who is there, no door the film never showed, the creature built over several shots, nobody speaking to it. Fix what is not." : "LAST: read your shots once more. Every event of the idea is there, in order. Each shot is one simple thing.",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
}
