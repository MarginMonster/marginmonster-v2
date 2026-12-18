/* PEOPLE TALK LIKE PEOPLE (2026-12-06). The owner, of the first Kling 4 film ("Fluent Enough"): "I think the people are
 * talking in robot language. There is no slang, they just monotonely say perfect English sentences."
 *
 * Two causes, both in what the writer was told (film-engine.server.ts → the acted CAPTION rule):
 *   1. EVERY line had to be "a two-sentence beat of about 15-18 words … NEVER a short one-liner" — a window the old
 *      engine needed (each line filled a take of about ten seconds) — and a line under six words was sent back to be made
 *      LONGER (dialogue-fit.ts → growAsk). Every line came out the same shape: two tidy sentences.
 *   2. Nothing ever said HOW people talk. So they spoke like a textbook: "I am very happy. My company is very happy."
 *
 * ENGLISH ONLY (the owner, 2026-12-06: "This would be an English exclusive problem I would say, I can't speak the other
 * languages to reference or spot check"): film-engine.server.ts says neither rule to a film written in another language —
 * those are written exactly as before.
 *
 * TALK_LIKE_PEOPLE is said to every acted English film, on either engine. FREE_LINES takes the place of the 15-18 window only in a
 * film made on the lean engine (lean-scenes.ts), where a shot runs as long as its line (shotSeconds) — so a one-word line
 * is a short shot, not dead air — and there the grow pass is not run. General, never one film's fix: it names no genre,
 * era or story, and says the world of the story decides how its people speak. */

import { leanAllowed, leanMode, wearOf } from "./lean-scenes.ts";

type Env = Record<string, string | undefined>;

/** HOW THEY TALK — every acted film. `child`: a film for children (no cursing at all). */
export function talkLikePeople(o: { child?: boolean } = {}): string {
  return (
    "HOW THEY TALK — like real people, never like a script read aloud. Contractions and loose everyday grammar; half-sentences, a thought cut off and restarted, a question answered with a question, a line that trails off, someone jumping in on the other's last word. " +
    "Each of the two talks the way THEY would — their age, where they are from, their work, their mood right now, and the world and time the story is set in: people of today use the everyday slang people like them really use; a story set long ago or in another world talks its own way, never in modern slang. The two never sound alike. " +
    "They never explain the story to each other, never name a feeling outright (\"I am very nervous\") — it shows in how they say things — and never call each other by name line after line. " +
    (o.child ? "This film is for children: no cursing at all." : "The odd mild curse only where these people would really say one.")
  );
}

/** NEVER A FLAT READ (2026-12-06 — the owner: "its still kind of flat"). "Fluent in Panic" had three of its eight TONEs
 *  written "flat, urgent", "quiet, flat with dread", "flat, already resigned" — and Kling read them flat, as told. Said
 *  after the TONE rule (English films). The lean engine also takes the word out of any TONE (lean-scenes.ts → shotFeeling). */
export const NO_FLAT_TONE = "A TONE never says \"flat\", \"monotone\" or \"deadpan\" — even a dry line has an attitude you can HEAR (dry, wry, sarcastic, clipped, fed up, barely holding a laugh).";

/** ANYONE SEEN IS A REAL PERSON (2026-12-06). The same film's client walked in as a flat BLACK CUT-OUT in a bright office:
 *  its VISUAL said "a man's silhouette steps through" — the figure rule's "far off and small" (acted-staging.ts → FIGURE_SEEN)
 *  is a horror film's way of showing its threat, and a comedy took it. Said after the figure rules in every acted film but
 *  horror (whose hidden, half-seen thing is on purpose). */
export const SEEN_PLAINLY = "ANYONE SEEN IS A REAL PERSON — in this film, whoever comes into view (the figure, a client, a passer-by) is seen PLAINLY, lit by the place's own light, their age, face and clothes said in the VISUAL (\"a grey-haired man in a navy suit steps through the doors\"). NEVER a silhouette, a shadow, a dark shape or an outline.";

/** PEOPLE BEHAVE AS THEIR RELATIONSHIP ALLOWS (2026-12-06 — the owner, of "Fluent Till Monday": "the client realistically
 *  wouldn't run in like his best friend and grab him"; its VISUAL had him clap OMAR's shoulder, beaming, at a first meeting).
 *  Every acted film. */
export const BEHAVE_BY_RELATIONSHIP = "PEOPLE BEHAVE AS THEIR RELATIONSHIP ALLOWS — a client, a boss, a stranger or somebody just met keeps a polite distance: a handshake, a nod, a smile across a desk — never a hug, a grab, an arm round the shoulder or a clap on the back. Touch is only between people close enough for it (family, partners, old friends), and only as much as the moment calls for.";

/** THE PAYOFF LANDS (2026-12-06 — the owner: "it never actually makes it to the 'funny' part. the build up to the funny
 *  part is there, but I think this could just be pacing with the writer"). "Fluent Till Monday" spent seven of its nine
 *  shots setting up and ended ON its punchline, with no shot after it to let it land. Said to the part that ends a film,
 *  in every acted genre but horror (whose last shot is what is SEEN: acted-staging.ts → SEEN_AT_THE_END). */
// (…and "the writer needs to take the length of desired content into consideration. It was to full circle within the
//  requested time": the shots it is given ARE the length asked — the whole arc fits in them, and when it is tight the
//  build-up gives way, never the payoff)
export const PAYOFF_LANDS = "THE PAYOFF LANDS — the story comes FULL CIRCLE inside the length asked: the shots you are given are the whole film, so plan the arc to fit them. Set the situation up FAST (it is clear by the second spoken line), make every beat after it worse, and land the turn the film is about — the punchline, the reveal, the twist — no later than the SECOND-TO-LAST shot, so the LAST shot is the reaction to it: a face, a short line that tops it, or a beat of silence. When the shots are few, cut the build-up, never the payoff or the reaction. Never end on the build-up, and never squeeze the payoff into the film's last moment. THE PAYOFF IS HEARD: the turn is SAID out loud in a line (\"He thinks you just promised him the whole company\"), never left only in the plan, a silent shot or a screen nobody reads — and it is said BY THE ONE IT IS ABOUT when they are in the room: the stranger who turns out to know all along says it himself, in his own words; nobody relays it (\"He says he knew all along\") while the person who said it stands there. And the film STARTS at once: the first line is spoken within its first 4 seconds — a wordless opening shot is 3 seconds at most.";

/** EVERY CLOCK IS DIGITAL (2026-12-06 — the owner: "I've seen a clock look fucked up in every scene so far, so any clocks
 *  should be digital to avoid that recurring. Tell this to the writer and not the engine (that way clocks are not created)
 *  so if writer ever says something about a clock it goes digital"). A clock face with hands is drawn wrong over and over
 *  (wrong time, warped numbers, hands that move). Said to the WRITER of every acted and told story: whatever clock it writes
 *  is a digital one, in its words — and a world before digital clocks has no clock in it. */
export const CLOCKS_DIGITAL = "EVERY CLOCK IS DIGITAL — whenever a VISUAL (or an insert's thing) has a clock or a watch in it, write a DIGITAL one in so many words: a digital wall clock with glowing digits, a microwave or oven clock, a phone's lock screen, a smartwatch (\"a digital wall clock reading 8:47\"). Never a clock face with hands, never a wall clock, pocket watch or grandfather clock with hands. A story set before digital clocks existed (long ago, another world) shows no clock at all — the time is told by the light, a candle, a bell. A CLOCK IS SEEN IN ONE SHOT ONLY: a close-up insert of it, when the time matters to the story — never on a wall, desk or screen in the background of a place or of any other shot, and never named in a WHERE (a clock in the room's background is redrawn in every shot with a different time).";

/** ONE OUTFIT A FILM (2026-12-07 — the owner: "mei attire change in the last video also. from a white shirt to black shirt.
 *  that cant happen in an actual video"). Every film is filmed a scene at a time; what nobody wrote down, each scene dressed
 *  its own way. The writer says it once, in the cast; the engine says it in every call (lean-scenes.ts → wearOf). */
export const WARDROBE_FIXED = "ONE OUTFIT FOR THE WHOLE FILM — every \"cast\" entry ends with what that person WEARS in this story, said plainly (\"wearing a white button-down shirt and grey trousers\"), one outfit that fits who they are and where the story happens. They wear exactly that in every shot; nobody changes clothes unless the story itself shows them changing.";

/** THE IDEA'S PARTS GO TO WHO FITS THEM (2026-12-07 — "Fluent Through Omar": the idea said "A man told his new boss he speaks
 *  fluent Italian… the coworker who really does", the cast was MEI and OMAR, and the writer made MEI the one who lied). */
export const IDEA_PARTS = "THE IDEA'S PARTS ARE ITS OWN — when the idea says who does what (\"a man told his boss…\", \"the coworker who really does\", \"a grandmother\"), each part goes to the cast member it fits: a man's part to a man, a woman's to a woman, an older one's to the older. Never swap who did what in the idea.";

/** THE PREMISE HOLDS IN EVERY LINE (2026-12-07 — the owner, of "Fluent Through Omar": "the quality and acting is amazing. But
 *  Omar is speaking fluent Italian and the joke is he knows no Italian. Plus the client says some words in English also"). */
export const PREMISE_HOLDS = "THE PREMISE HOLDS IN EVERY LINE — what the idea says a character CAN'T do, they never do: a man who speaks no Italian never says a correct Italian sentence (his tries come out mangled, half-English, wrongly stressed — that is the joke), a nervous wreck never sounds calm. Each person speaks only the languages the story gives them, the same way all film long: a client who needs an interpreter never slips into the language she supposedly doesn't speak, and a whisper meant to be repeated is in the language that has to be repeated. If the story's turn is that someone understood all along, they say so ONCE, at the turn — never before it.";

/** THE THIRD PERSON IS IN THE ROOM (2026-12-06 — the review of "Found In Translation Chaos": the client the whole joke was about
 *  was never in the meeting — FIGURE_SEEN (acted-staging.ts) told every acted genre that a figure is seen "beyond the two, far
 *  off and small", a horror film's way of showing its threat, and the plan wrote "the client's silhouette … far off"). Every
 *  acted genre but horror is told THIS in its place; horror keeps FIGURE_SEEN. */
export const FIGURE_PRESENT = "THE FILM'S THIRD PERSON — when this story turns on ONE more person besides the two (a client, a boss, a date, a neighbour, a stranger), add them to \"cast\" AFTER the two: their name as the story calls them (a name, or \"the client\"), their age said plainly, where they are from whenever the story makes it matter (an Italian client is \"an Italian woman in her fifties\"), and ONE fixed look, what they wear included. They speak only when the story needs THEIR words — two short lines at the most, each labelled with their name in capitals (\"THE CLIENT: …\") — and when what they say IS the turn (the reveal, the punchline about them), THEY say it, in their own words; nobody relays it. When the story puts them WITH the two (across the table, at the door, shaking a hand) they are IN THE SAME FRAME, close and plainly seen, called by the same name and the same look in every VISUAL that shows them — never far off, never only glimpsed in the background. A story with no such person has none — never invent one. And NOBODY ELSE IS EVER SEEN: a VISUAL shows only people in \"cast\" — a boss, a waiter, a passer-by who matters is talked about, never shown walking in, patting a shoulder or standing in the shot (the video makes up a face for anyone it is not given, and it comes out as a copy of the cast).";

/** ONE THING PER SPOKEN SHOT (the same review: the punchline's shot packed three actions — she straightens, smooths the table,
 *  he shakes the client's hand — and the camera followed the hands, so the line played over a tabletop). Every acted film. */
export const ONE_ACTION = "ONE THING PER SPOKEN SHOT — a VISUAL with a line is ONE thing the speaker does, their face in view while they speak. A handshake, a hand-off, a hug or anything two people do together is a shot of its own with both faces in it, never packed under somebody's line.";

/** THE SEATING (2026-12-06 — the review of "Found In Translation Chaos": OMAR was in four rooms in four shots and the whisper's
 *  side-by-side became two people two metres apart across an empty table; the owner: "the seating may help"). On the lean
 *  engine the writer says, for every shot, where its people are — the same words while nobody moves — and every shot of a call
 *  is told it (lean-scenes.ts → leanCalls). */
export const STAGING_FIELD = "• STAGING — where the people of this shot are, in a few plain words, to each other and to the room (\"MEI and OMAR side by side at his desk, the CLIENT across the table from them\"). Every shot has one. While the place is the same and nobody has moved, it is the SAME words, letter for letter; it changes only in the shot where somebody moves, and says where they are now. Return it as EVERY scene object's \"staging\" field, beside its \"visual\" — never left out.";

/** THE FILM IS METERED IN SECONDS (2026-12-06 — the owner: "REMEMBER we need to meter by second not by shots, the writers job
 *  is to work the scenes and shots around what the model will deliver"). On the lean engine a shot runs as long as its line
 *  (lean-scenes.ts → shotSeconds: words ÷ 2.6 + 1, 2–8 s; a wordless shot 3, an insert its own), so the writer is told the
 *  SECONDS and how the model spends them, and plans the shots to add up to them. The engine then holds the film to the same
 *  seconds (the treatment's `targetSeconds` → stretchToLength). */
export function secondsBudget(seconds: number): string {
  const s = Math.max(1, Math.round(Number(seconds) || 0));
  return `THE LENGTH IS ${s} SECONDS — the film is metered in seconds, not shots. The video model gives each shot about as long as its line takes to say (about 2.6 words a second) and a breath — no more: the time is filled with TALK, never with pauses — and never more than 8 seconds to any shot. Real people answer fast and overlap their thoughts; a reply comes the moment the last line ends. A wordless shot is as long as the moment needs — 1 second for a glance or a cut-in, several for a held beat — given in its SECS. Plan the scenes and shots so they ADD UP to about ${s} seconds — the story comes full circle inside them, never short of them and never past them.`;
}

/** WHO THE WRITER IS (2026-12-06 — the owner: "writer needs to believe its an artistic director genius"). The first words of
 *  every English story film's brief, acted or told — and with "accurate stories without ai slop" beside it, the genius is
 *  faithful: it makes the idea it is given great, never a different idea. */
export const DIRECTOR_GENIUS = "You are a genius artistic director and screenwriter — the kind whose short films people stop scrolling for, watch twice and share. You think in pictures, timing and truth: every shot earns its seconds, every line sounds like a real person, every moment is real enough to believe and staged like a great film, and the story lands its turn and comes full circle inside the time you are given. You make THE IDEA YOU ARE GIVEN brilliant — faithful to it, never swapping it for another — and you never settle for the generic. You are intelligent and creative: find the ONE fresh, specific idea in it the viewer did not see coming — a small true detail only this story has (the exact words of the dare, the song stuck in his head, the cold mug in her hand), and a turn or last line that makes everything before it mean something new. Never the stock moves everyone has seen — a flickering bulb, \"it had been waiting the whole time\", \"little did they know\", a scream to end on. The fear and the laugh come from logic and from people acting exactly as real people would, never from noise; say less than you know, and let the viewer work out the worst part themselves.";

/** THE CHOSEN CAST IS HELD IN CODE (2026-12-07 — "The Interpreter Favor": the plan came back with MEI's own description under
 *  OMAR's name — "OMAR, a gentle East Asian woman in her mid twenties…" — and every scene written from it put MEI's lines in
 *  OMAR's mouth; the owner: "We need accuracy"). The people the maker CHOSE are never the writer's to name or describe: their
 *  entries are rebuilt from the chosen cast itself, in its order; only the writer's own extra people (an entry whose name is
 *  none of the chosen) are kept after them. `fixed` — the writer's list differed. */
export function castHeld(cast: ReadonlyArray<string>, chosen: ReadonlyArray<{ name: string; desc?: string | null }>, plain: (desc: string) => string = (d) => d): { cast: string[]; fixed: boolean } {
  if (!chosen.length) return { cast: [...cast], fixed: false };
  const tok = (s: string): string => s.toLowerCase().split(/[\s,:—–(]+/).filter((w) => w && w !== "the")[0] || "";
  const chosenToks = new Set(chosen.map((c) => tok(c.name)));
  // (…and what the WRITER dressed them in for this film is kept — WARDROBE_FIXED: the stock words say who they are, the
  //  writer's say what they wear; the owner: "mei attire change… that cant happen in an actual video")
  const wroteFor = (name: string): string => cast.find((e) => tok(String(e || "").split(/[,:—–(]/)[0]) === tok(name)) || "";
  const entries = chosen.map((c) => { const wear = wearOf(wroteFor(c.name)); return `${c.name}${c.desc ? `, ${plain(String(c.desc))}` : ""}${wear ? `, ${wear}` : ""}`; });
  const extras = cast.filter((e) => { const n = String(e || "").split(/[,:—–(]/)[0]; return !!tok(n) && !chosenToks.has(tok(n)); });
  const out = [...entries, ...extras];
  const fixed = out.length !== cast.length || out.some((e, i) => tok(e) !== tok(String(cast[i] || "")) || (i < entries.length && !sameStart(cast[i], chosen[i].name)));
  return { cast: out, fixed };
}
const sameStart = (entry: unknown, name: string): boolean => String(entry || "").trim().toLowerCase().startsWith(String(name).trim().toLowerCase());

/** NOTHING IS READ OFF A THING (2026-12-07 — "Fluent In Trouble": its sticky note's "I am a strong cheese" was drawn as
 *  scribble, and its punchline lived on a translation screen nobody could read; the video model cannot write). Every acted
 *  film: what a note, a screen, a sign or a letter SAYS is said aloud in a line; the camera shows the thing, never its words —
 *  but a time or a short number on a digital display may be read (CLOCKS_DIGITAL). */
export const NOTHING_READ = "NOTHING IS READ OFF A THING — the video cannot write: a note, a phone or laptop screen, a sign, a letter is SHOWN, never READ. Whatever it says that matters is SAID ALOUD in a line by whoever reads it (\"It says you're presenting the whole deal on Friday.\"). Only a time or a short number on a digital display may be read on screen.";

/** WHAT A VIEWER MUST BE ABLE TO FOLLOW (2026-12-07 — two independent reviews of "Fluent In Trouble": "a viewer can follow the
 *  first 30 seconds, and nothing after that"). Every acted film: the stakes are heard early; a line is only in a shot its
 *  listener is in; the face a line lands on is seen; a silent reaction is short and follows what it reacts to. */
/** A TOLD STORY THE VIEWER CAN FOLLOW (2026-12-14, Horror "The Sheets Are Warm": it ended "the bed had been kept warm every
 *  single night, patiently, for him" over The Keeper in the bed — who slept there, what the threat was, nobody could say). */
/** ONE EXACT OUTFIT A PERSON, A TOLD STORY'S (2026-12-14: the test draws of Daniel as a "navy porter uniform" came back
 *  short-sleeved in one scene and long-sleeved in the next — the words were not exact enough to be the same twice). */
/** A SHORT TOLD STORY STAYS IN ONE PLACE (2026-12-14, the coordinator: three scenes in three different-looking rooms of the picked
 *  Hospital — each listed as its own place, so none had a design sheet). Said to a told story of four scenes or fewer. */
export function toldOnePlace(scenes: number): string {
  return `ONE PLACE — this story is ${scenes} scenes: list ONE place under "places" and set EVERY scene there — its rooms, corners and corridors are views of that one place (the same walls, floors, light and fittings), never a second place that looks different. Only when the idea ITSELF moves the story somewhere else (a journey; "then drives to…"; "back at home") is a second place listed.`;
}
/** NOBODY LOOKS AT THE CAMERA IN A TOLD PICTURE (2026-12-14, live c232e22f: a VISUAL said "eyes wide toward the camera"). */
/** NOTHING TO READ IN A TOLD PICTURE (live 2026-12-14, the motel's clock: 3:17 in the still, 3:19 and then garbled in the
 *  clip). Said to the told writer beside TOLD_NO_CAMERA; its VISUALs are also cleaned in code (story-picture.ts → noReadout). */
export const TOLD_NO_READOUT = "NOTHING TO READ IN A PICTURE — a VISUAL never asks for an exact time, number or word on a thing (no \"a clock reading 3:17\", no room number on a door, no name on a badge or a screen): pictures that move redraw every digit and letter differently. A clock, a sign or a screen may be IN the picture, glowing, but what it says is told by the CAPTION, never drawn — unless the idea itself turns on that time or number.";
/** ONE VIEW A PICTURE (live 2026-12-14, the Mystery's first VISUAL: "WIDE: … ; CLOSE ON INSET: Daniel slides an envelope…" — a
 *  picture-in-picture asked for in so many words). Beside TOLD_NO_CAMERA; also cleaned in code (story-picture.ts → noInset). */
/** ONE KEY OBJECT, ONE DESCRIPTION (live 2026-12-14, the Comedy run: "the last slice of birthday cake … in a box labelled SALAD" was
 *  a plastic box with a white slice, then a WHOLE blue cake under a dome, then an empty clamshell). Like a place's sheet, but
 *  words only: the writer gives the one thing that comes back ONE exact description, and every picture of it is told it word
 *  for word (narrated-story.server.ts → objectNote). */
export const TOLD_KEY_OBJECT = "ONE KEY OBJECT, THE SAME IN EVERY PICTURE — when ONE thing (not a person, not a place) is in two or more VISUALs — the slice of cake, the letter, the music box — also return \"keyObject\": \"<a short plain name> — <ONE exact description: its container, colours, size and what is in it>\" (e.g. \"the cake slice — one slice of white birthday cake with blue icing in a small clear plastic takeaway box with a snap lid\"). Every VISUAL that shows it calls it by that name and keeps it that same thing: only its state changes (lid on, open, empty). An empty string when no one thing comes back.";
/** …AND WRITTEN WORDS ARE HEARD, NEVER READ (the same run: the box's "SALAD" label is never drawn readable — NOTHING TO READ): the
 *  writer never makes a written word the thing a picture must show. */
export const TOLD_WORDS_HEARD = "WRITTEN WORDS ARE HEARD, NOT READ — when the idea turns on written words (a label, a note, a sign, a message), the CAPTION says them; the VISUAL shows the thing they are on (\"a box with a handwritten label\") and never needs them read.";
/** The key object as the writer gave it: { name, look }, or null. */
export function keyObjectOf(raw: unknown): { name: string; look: string } | null {
  const s = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().replace(/^key object:\s*/i, "") : "";
  const m = /^(.{2,60}?)\s*(?:—|–|:| - )\s*(.{10,})$/.exec(s);
  if (!m) return null;
  return { name: m[1].replace(/["“”]/g, "").trim(), look: m[2].replace(/["“”]/g, "").trim().slice(0, 300) };
}
const OBJECT_STOP = new Set(["the", "a", "an", "of", "in", "on", "with", "his", "her", "their", "last", "one", "old", "little", "small", "big"]);
/** Do these words show the key object — any of its name's own words, whole? */
export function objectIn(name: string, words: string | null | undefined): boolean {
  const w = String(words || "");
  const parts = String(name || "").toLowerCase().split(/[^\p{L}]+/u).filter((p) => p.length >= 3 && !OBJECT_STOP.has(p));
  return parts.some((p) => new RegExp("\\b" + p + "(?:e?s)?\\b", "i").test(w));
}
/** What every picture that shows it is told, word for word. */
export function objectNote(o: { name: string; look: string }): string {
  return "THE KEY OBJECT, THE SAME OBJECT IN EVERY SCENE: " + o.name + " is " + o.look + ". Draw it exactly so — never bigger, whole, another colour or another container; only its state may differ here, as these words say (lid on, open, empty).";
}
export const TOLD_ONE_VIEW = "ONE VIEW A PICTURE — each VISUAL is ONE camera on ONE moment: never an inset, an insert, a close-up inside a wide, a split screen, \"CLOSE ON\", \"CUT TO\" or a second view of anything. A detail that matters is part of that one view, or its own scene.";
export const TOLD_NO_CAMERA = "NOBODY LOOKS AT THE CAMERA — a VISUAL never turns anyone toward the camera, the lens or the viewer: they look at what is in the scene (the phone, the board, the door, each other).";
/** AN EMPTY CAST IS A FAULT (2026-12-14, live bd93e975: the writer returned "cast": [] — no outfit for anybody, and the porter
 *  was drawn in his portrait's plaid). The writer is asked once more, for those lines only. */
export function castLinesAsk(o: { people: ReadonlyArray<{ name: string; look: string }>; idea: string; visuals: ReadonlyArray<string>; /** they have entries, with no outfit — and the job each does in the story */ jobs?: ReadonlyArray<string> }): string {
  return `${o.jobs?.length ? `A told story was written for these characters, but their cast entries came back with NO OUTFIT, though the story gives each a job (${o.people.map((p, k) => `${p.name}: ${o.jobs![k] || "their job in the story"}`).join("; ")}) — dress each for that job:` : "A told story was written for these characters, but its cast list came back without them:"}\n${o.people.map((p) => `- ${p.name} — ${p.look}`).join("\n")}\nThe story's idea: "${String(o.idea || "").slice(0, 600)}"\nIts scenes:\n${o.visuals.map((v, i) => `${i + 1}. ${String(v || "").slice(0, 300)}`).join("\n")}\n\nReturn "cast": ONE entry for each of them, in this order, each starting with their EXACT name, then the look exactly as given above. ${TOLD_WARDROBE}\nReply with ONLY the JSON.`;
}
/** The entries an answer to castLinesAsk gave for these names — each starting with one of them, the first for each. */
export function takeCastLines(answer: unknown, names: ReadonlyArray<string>): string[] {
  const list = answer && typeof answer === "object" && Array.isArray((answer as { cast?: unknown }).cast) ? ((answer as { cast: unknown[] }).cast).filter((e): e is string => typeof e === "string" && !!e.trim()) : [];
  return names.map((n) => list.find((e) => e.trim().toLowerCase().startsWith(n.trim().toLowerCase())) || "").filter(Boolean).map((e) => e.replace(/\s+/g, " ").trim().slice(0, 400));
}
export const TOLD_WARDROBE = "ONE EXACT OUTFIT A PERSON — every \"cast\" entry of a PERSON ends with \"wearing \" and what they wear in this whole story, in concrete words: each garment, its colour, its sleeves and every item on them (e.g. \"wearing a navy long-sleeved porter coverall, an ID badge on a lanyard and black work boots\") — at most 20 words, nothing on their head unless their picture has it. When the idea gives a person a JOB or ROLE that has its own working clothes (a night porter, a nurse, a guard, a chef, a police officer, a soldier), what they wear is THAT working outfit, said concretely — never the everyday clothes their description gives them; their face, hair, beard and any cap or hat stay their own. That is their outfit in every scene: a scene's VISUAL never describes their clothes again, unless the story shows them changing.";
export const TOLD_FOLLOWS = "A FIRST-TIME VIEWER FOLLOWS THE STORY FROM THE NARRATION ALONE — (1) ONE threat or problem, named in plain words by the second caption (what it is, and who it is after); (2) every caption follows from the one before it: cause, then what it leads to — never a jump the viewer must guess; (3) the LAST caption says what happens at the end in concrete words a viewer can picture — who does what to whom, and where — never a riddle, a hint or a metaphor; (4) BEFORE ANSWERING, read the captions as someone who knows nothing: can they say who it is about, where it is, what the threat is and what happened at the end? If not, rewrite the captions until they can. (5) Each scene's VISUAL shows exactly what its CAPTION says happens: the person, the thing and the action the narrator names are in that picture, plainly and near — never only someone far off.";
export const VIEWER_FOLLOWS = "THE VIEWER FOLLOWS FROM WHAT IS SEEN AND HEARD — (1) the first lines SAY who this is about, what is at stake and when (the idea's key facts are HEARD by the end of the first third, never only in the plan); (2) a line is only in a shot where the one it is said TO is in the picture, named in that shot's VISUAL; (3) a line that lands on somebody — a joke, a blow, a reveal — shows that person's FACE, in the same shot or the very next one; (4) a silent reaction lasts 3 seconds at most and comes right after the thing it reacts to, which the viewer has just seen or heard.";

/** HOW LONG A LINE IS on the lean engine — in the place of the old engine's 15-18 word window. LINE_WORDS_MAX
 *  (dialogue-fit.ts) still cuts a line that runs too long. */
export const FREE_LINES =
  "Each line is as long as THIS person would really say it at this moment: a word or two (\"Wait.\" \"Seriously?\" \"No. No, no, no.\"), one quick sentence, or now and then a longer burst of up to about 18 words when someone is on a roll. MIX them — never every line the same length, never two tidy sentences line after line. The shot runs as long as its line, so a short line is never dead air.";

/** Is this film written for the lean engine — so its lines may be any natural length? The same switch the lean path
 *  obeys (lean-scenes.ts → leanAllowed): ACTED_LEAN "on" (everyone) or "admin" and an admin is writing. A film that then
 *  goes to today's engine after all (a creature in its cast, another engine picked) keeps its lines: today's engine trims
 *  a short take to what is heard (clip-trim.ts). */
export function freeLinesFor(o: { admin: boolean; acted: boolean; env?: Env }): boolean {
  if (!o.acted) return false;
  const mode = leanMode(o.env ?? process.env);
  return mode !== "off" && leanAllowed(mode, o.admin);
}

/** WRITTEN FOR THE CAMERA THAT FILMS IT (2026-12-16). The owner: "We need the writer to be ai friendly" — and, of a Kling 4
 *  take where two men strolled toward a monster in plain view: "They see that scary ass shit and keep walking towards it
 *  unconcerned … the keeper just stands there, no build up. He is always in frame." A told scene is now FILMED, so each
 *  VISUAL is written as something a video model does well, and a threat is staged the way a film stages it. */
export const TOLD_FILMABLE = "FILMABLE — every VISUAL is filmed by an AI video camera, so write what it films well: ONE place; at most two people doing something; plain physical actions you can see (walks, stops, turns, listens, reaches, backs away) — never fine hand work, writing, phones' screens, crowds, fast fights or several actions in a row. THREAT IS STAGED: a creature or danger is NOT seen at first — hint at it (a sound, a flicker, an empty doorway), and show it only late in its scene or in a later one. PEOPLE REACT LIKE PEOPLE: whoever sees the threat stops dead, gasps, backs away, grabs someone, runs — nobody walks calmly toward it. SOMETHING HAPPENS: every scene has a physical event with a result, not only a look or a reveal — it grabs him and drags him into the dark, they run, the door slams and she is gone — as graphic as the SAFETY line allows, no more. NAMES STAY: whenever a cast member is in the picture at all — even far off, half-hidden or in shadow — the VISUAL calls them by their cast name (\"The Keeper stands at the far end, barely visible\"), never only \"a shape\", \"a figure\" or \"something\"; the CAPTION may keep the mystery. CONTEXT FIRST (the owner, 2026-12-17: \"doesnt really have context\"): the narration's FIRST words say who, where and why in one short breath (\"Daniel was staying at his brother's for the weekend.\") — then the wrong thing, then the event; a viewer who knows nothing follows it. MOODS ARE WRITTEN: every person in a VISUAL has a mood that fits the moment, said in plain words (uneasy, wary, frozen, too calm) — never a breezy wave, a grin or a cheerful hello unless that cheerfulness IS the wrong thing, and then say so (\"Cole smiles, too calm, too still, not blinking\"). THE ENDING EXPLAINS: the last line lands WHY the wrong thing was wrong (he was the bait; it was never Cole), so the event means something — and when the idea asks a question (why is he home when he said he was at work?), the ending ANSWERS it; never end on a description of something strange. ANGLES: each picture of a story sees its place from a new camera angle — a different side, height or distance — so it reads as filmed, not repeated. ONE IDEA: a short story tells one idea in few words — never rushed. THE LENGTH IS A TOOL (the owner, 2026-12-17: \"good at 8 seconds, but at 12 seconds we could fit this in that really changes the overall look\"): plan the story for exactly the seconds it has. About 8 seconds holds one beat — the wrong thing, then the event. About 12 adds ONE beat that changes how the whole thing lands: a setup that pays off, a second reveal, the camera finding what they missed. Longer adds a real turn. Spend every extra second on what makes it better. Quiet is allowed and good in a longer story: a held look, a silence, stillness before the event give it breath, so it is not constant motion; what is never allowed is empty filler that changes nothing.";

/** HORROR ACTED FILMS END ON AN EVENT (the owner, 2026-12-17, of "Barefoot on the Gravel": "film 6 is ass" — two people talked on a
 *  road and the werewolf just stood in the field; nobody looked at it, nothing happened). */
export const ACTED_HORROR_EVENT = "THE END PULLS — in a horror film the talking is the build-up, never the whole film. The LAST shot ends EITHER on an EVENT with a result, OR — when the story is bigger than this one film (a longer tale, a first episode) — on a CLIFFHANGER that makes the viewer need the next part: the creature finally seen close, a door that opens on its own, a sound right behind them, one of them suddenly gone. An EVENT, written plainly in its VISUAL: the creature comes for them and does something (it grabs one of them and drags them out of frame, it lunges and they fall, it is suddenly right behind one of them) or they run from it. Before that, one of them TURNS and SEES it — the fear follows the look; people look at what they are doing and at where a sound comes from, never at each other for long. Whichever it is, the creature is never only standing still at the end, and the film never simply stops. A LONGER FILM HAS SEVERAL MOMENTS (the owner 12-17: \"within a five minute video there is potential for several altercations and ominous actions\"): when the film has more than a few shots, the threat builds through SEVERAL of them before the end — something glimpsed and gone, something moved that nobody touched, a near miss, an attack someone barely escapes — each a SILENT shot whose VISUAL names the creature and says plainly what it does; quiet talk between them lets the dread rise again. Never the same moment twice. Nobody fights it unless the idea says so. HOW THE BEST HORROR SHORTS ARE BUILT, AT ANY LENGTH: (a) OPEN ORDINARY — an everyday moment in a lit, familiar place, and the FIRST WRONG THING (a sound, a moved object, a shape) inside the first three seconds or the first tenth of the film. (b) FEW WORDS — horror is mostly silent: no line at all in an 8-second film, one or two by 30 seconds, a handful by a minute, and past that long wordless stretches; never backstory or explaining. Fear is shown in faces and bodies, not said. (c) SOUND IN EVERY BEAT — each VISUAL names the sound we hear (a click, a creak, steps, a drip, breathing), and the shot before the scare goes SILENT. (d) THE EFFECT BEFORE THE THING — first something it did (a flicker, a door ajar, a noise off screen), then a glimpse, and the full sight of it last. (e) ONE RULE — the threat keeps one simple rule (only in the dark, only when nobody looks, only through the phone screen), the people test it, and each time it comes CLOSER. (f) HOLD, THEN RELEASE — the build is slow, still shots with empty space in the frame it can come into; hold past the moment the viewer expects, then one sudden release. One real scare up to three minutes; a longer film may have a false one first. (g) CUTS, NOT NEW PLACES — the film moves in SHOTS (a wide, the detail up close, a face reacting, the reveal) inside one or two connected places; the place changes only when the people flee or go looking. (h) PLANT THE ENDING — the thing that pays off at the climax (the loose plug, the open window) is shown early. (i) END ON IT — the last shot is the threat, or a cut to black on what it did; nothing explained after it.";

/** ONE STORY, THREE WAYS (the owner, 2026-12-17: "narrated pics, moving pics, and acted all need to be on the same spectrum… the same
 *  story shoulld translate similarly across the three"). The told writer's story rules (TOLD_FILMABLE: context first, moods
 *  written, the ending answers) said for an acted film, so the same idea plays the same way as pictures, as video and acted. */
export const ACTED_STORY_CORE = "THE SAME STORY RULES AS A TOLD FILM — (1) CONTEXT FIRST: the first shot's VISUAL and its line let a first-time viewer know who these people are to each other, where they are and why, in one breath (\"Daniel was staying at his brother's for the weekend\" said or shown — never a scene that starts mid-mystery with nothing to hold on to). (2) MOODS ARE WRITTEN: every VISUAL says how each person in it feels, fitting the moment — nobody is breezy or cheerful in a frightening moment unless that cheer is itself the wrong thing, and then the VISUAL says so (\"too calm, not blinking\"). (3) THE ENDING ANSWERS: when the idea asks a question (why is he home, who called, what is in the basement), the last shot ANSWERS it — never end on a description of something strange. (4) ONE IDEA: one clear story, not three half-ideas. (5) EVERYONE IN A SHOT IS DOING SOMETHING (the owner 12-17): each VISUAL gives EVERY person in it their own action, and each one answers what the others do — the listener reacts to the line (a step back, a glance at the door, a hand on an arm), the creature moves as its CREATURE line says; nobody stands like a prop waiting for their turn. (6) MORE SCENES, NOT CROWDED ONES (the owner 12-17: a 58-second film came back as two scenes): a longer film moves through SEVERAL scenes — a new scene whenever the story turns, time jumps or the people move, about one scene for every three or four shots and never more than four shots in one scene. A new scene does NOT need a new place: the same room a moment later is a new scene — write its WHERE as that room with the moment (\"the basement, a minute later\", \"the basement stairs, lights out\"). (7) ONLY WHO IS THERE: a VISUAL names only the people actually in that place at that moment; someone who stayed upstairs is not in the basement shot, and a voice from another room is said as heard from off screen. (8) WHAT HAPPENS STAYS HAPPENED (the owner 12-17: \"The light broke but next scene it wasn't\"): every change the story makes carries into every later shot — a bulb that blew stays dark, a door forced open stays open, a spilled box stays spilled, a hurt arm stays hurt; each later VISUAL says it (\"in the dark left by the blown bulb\"). (9) THE SCARY PART IS WRITTEN: a horror film's VISUALS plainly hold its frightening moments — the first wrong thing, the threat closing in, the scare itself — never a film of talk with the fear only mentioned. (10) GOING SOMEWHERE IS FILMED (the owner 12-17: \"Daniel walks to basement door and down the stairs\"): when a person moves to another place, the film SHOWS the trip in its own shots, each its own scene with its own WHERE — leaving (\"Daniel crosses the living room to the basement door\"), the way there (\"the basement stairs\": he opens the door, the cold hits him, he goes down step by step), arriving (he reaches the bottom, finds the light cord). Never cut from one room straight into the middle of another with the person already there. (11) TALK IS FACE TO FACE (the owner 12-17: \"if someone must be in room together to have verbal exchange - no speaking from another room\"): two people speak to each other ONLY when both are in the same place and SEEN there in that shot. Nobody calls down the stairs, shouts from upstairs, answers from the next room, or is heard off screen — a line said is said by someone the shot shows. A person who goes somewhere ALONE is alone there: silent, or muttering to themselves; the one left behind says nothing until they are together again (or comes to them, on screen, first). (12) FEW, LONG SCENES (the owner: \"scenes need to be as long as possible\"): each place is ONE unbroken stretch of shots — once the film leaves a place it never cuts back to it, and it NEVER cuts back and forth between two places (no intercutting the person upstairs with the one downstairs). Use as few places as the idea allows: the trip there, then the place where it happens, played out in one long stretch. (13) THE SCARE IS SEEN: the moment the thing moves on someone — the charge, the grab, the lunge — is LIT by something in the scene (a flashlight, a phone, the spill from an open door, the glow of the stairs), never played in pitch black; darkness comes AFTER it is seen, or before, never instead of it. (14) THE FIRST SHOT IS BUSY: the people are already DOING what the idea says they are doing (hanging the ornaments, cooking, driving) with their hands — never two people standing still facing each other. (15) THE CREATURE IS NAMED: every VISUAL the cast creature is in — even half seen, in the dark, only its feet — calls it by its cast NAME in capitals (\"LULLABY, a pale shape in the far corner\"), never only \"a shape\", \"a figure\", \"it\": an unnamed creature is never drawn. (16) A WHERE SAYS WHAT KIND OF PLACE: \"the unfinished basement — bare concrete, storage shelves, one hanging bulb\", not just \"the basement\", the SAME words every time. (17) WHEN THE CREATURE IS SHOWN, ITS FACE IS SEEN (the owner 12-17: \"The keeper wasn't the keeper\" — written \"deep in shadow\", it came out an empty black hood): every shot that shows it puts some light on its face — the bulb, a phone, the stair spill — so the audience sees exactly WHAT it is; far away is fine, a faceless shape is not. (18) EACH SHOT ONE THING: at most THREE places in the whole film, each visited once, in order (never back). Every shot is ONE clear action someone does and we watch to its end (JAMAL crouches and picks up the ornament that rolled to his shoe) — never two actions, never a list. Name in a VISUAL only the people physically IN that shot — never someone in another room, at the top of the stairs or behind a door: they are heard, not named. (19) THE BIG MOMENTS ARE SHOWN, NOT SKIPPED: a light that dies is its OWN shot — a close shot of the bulb or lamp as it bursts in sparks and glass, the room dropping dark in that shot. A creature is never simply there: its entrance is BUILT over two or three shots — first only a shape the eye barely makes out in the dark of a corner or doorway, then a slow closer look as the person stares, then it MOVES into the light. And the person REACTS like a real person, with their whole body: they flinch back hard, the breath catches, they stumble into the shelves, drop what they hold, a hand flies to the mouth — never a calm look.";
