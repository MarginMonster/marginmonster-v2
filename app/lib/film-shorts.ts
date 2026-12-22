/* SHORTS — one punchy clip for TikTok, YouTube Shorts and Reels, made in every genre room of the Movie Maker.
 *
 * The owner, 2026-12-06: "We need added to every film section also 'Shorts' which will be simpler videos … The idea
 * behind shorts would be just a singular short clip designed to get likes and shares or comments. (TikTok / YouTube/
 * insta) Shorter clips easy to describe what happens or generate auto what happens and preview. For example in a
 * basement crawl space, limited speech - Monster Demon crawling towards the camera person … each theme and section
 * needs a shorts category for creation also."
 *
 * v1, ADMIN-ONLY behind FILM_SHORTS (on unless "off"): a fourth "How it's told" card, "Short", in every genre room
 * (and house). Its box is ONE moment; its starters are three per genre, each a hook in the first second with nobody
 * speaking; Start shows the shot read back (the preview — free) and "Make it" queues ONE job.
 *
 * THE ENGINE IS ONE FOUND-FOOTAGE TAKE'S, WITHOUT THE FOUND FOOTAGE (film-shorts.server.ts): one picture drawn the way a
 * take's scene is (drawClothed), then ONE continuous Kling 3 Omni roll with its own sound, started on that picture
 * (take.server.ts → rollTake, keepRoll, the listening and the cut check). No way in, no voice laid over, no camera
 * dressing — so every take and every film is made exactly as it was.
 *
 * Pure: no fetch, no storage, nothing of the server's. Nothing here makes, prices, spends or keeps anything. */
import type { FilmRoom, RoomOption } from "./film-rooms.ts";

/** The Short's key among a room's tellings (RoomOption.key). */
export const SHORT_KEY = "short";
/** The card, said through t(). */
export const SHORT_CARD = { name: "Short", short: "One punchy clip for TikTok, Shorts and Reels" } as const;
/** How long a Short runs: 5 to 10 seconds, 8 unless asked. */
export const SHORT_SECONDS = { min: 5, max: 10, def: 8 } as const;
/** What one second of a Short's roll costs us, in dollars — fal's Kling O3 reference-to-video with its sound on: the pro
 *  tier first (1080p), its standard tier behind it (take.server.ts → rollTake; take-elements.ts measured both). */
export const SHORT_RATE = { pro: 0.14, std: 0.112 } as const;
/** The idea's cap — one moment, said in a line or two (the roll's whole prompt stays far under Kling's 2,500). */
export const SHORT_IDEA_MAX = 300;
export const SHORT_NEEDS_IDEA = "Say what happens, in a few words.";

/** THE SWITCH: an operator's only, and on unless FILM_SHORTS says "off" (any case, any spaces). */
export const shortsOn = (env: Record<string, string | undefined>, admin: boolean): boolean =>
  !!admin && String(env.FILM_SHORTS ?? "").trim().toLowerCase() !== "off";

/** HOW EACH GENRE'S SHORT LOOKS, IS SHOT AND SOUNDS — by genre room key (film-rooms.ts → roomKeyOf). */
export const SHORT_LOOKS: Readonly<Record<string, { look: string; camera: string; sound: string }>> = {
  // (the owner, of the remade crawl-space Short, 2026-12-06: "Still not real enough" — a horror Short is PHONE FOOTAGE in the dark)
  // (…and of the references he sent, @negativespacepict-style phone horror: "The monster you sent is far too polished and genuinely
  //  not scary or offputting" — the frame is mostly DARK, the flashlight blows out the near surfaces, the thing is only a glimpse)
  horror: { look: "first-person phone footage in near-total darkness: only the phone's flashlight, blowing out the dirt and wood a few inches away and falling off into black, heavy noise and grain, focus hunting, the frame mostly dark; whatever is there is only a GLIMPSE at the very edge of the beam — partly hidden, never fully lit, never centred, never posed", camera: "first-person, the phone in the filmer's own shaking hand as they crawl, the beam swinging, jerky, motion blur, the frame tilting", sound: "the place's own sounds, close and loud — scraping, breathing, creaking wood" },
  thriller: { look: "cold low-key light, hard contrast, a single source", camera: "a slow, steady push in toward the subject", sound: "near-silent room tone, then one sharp real sound — a footstep, a door, a click" },
  drama: { look: "soft natural window light, warm and real", camera: "close and steady at eye level, on the face and the hands", sound: "the room's own quiet — breath, cloth, a chair, a cup set down" },
  comedy: { look: "bright, clean everyday light, the whole gag in view", camera: "a locked-off medium shot, the gag happening in full view", sound: "the real clatter and thud of the gag, and the room around it" },
  romance: { look: "golden-hour light, soft and warm", camera: "a gentle drift toward the two of them", sound: "wind, the city's soft hum, footsteps, a small laugh" },
  fantasy: { look: "natural light with mist and drifting motes, rich colour", camera: "a slow rise that reveals the wonder", sound: "wind, wings, water and the low hum of the place" },
  scifi: { look: "cool practical light from screens and neon, clean and sharp", camera: "a slow glide toward the thing", sound: "machine hum, servo whirs, a soft electronic chirp" },
  action: { look: "hard daylight, dust in the air, high energy", camera: "a fast low tracking shot that keeps up with it", sound: "engines, wind rush, impacts and footsteps, loud and real" },
  mystery: { look: "moody lamplight and fog, deep shadow", camera: "a slow reveal past something in the foreground", sound: "a ticking clock, rain, one creak" },
  moral: { look: "warm everyday daylight, real places", camera: "a steady medium shot at eye level", sound: "the street or the room as it is" },
};
/** GRAIN AND DISTORTION, laid over the finished roll (ffmpeg). The owner, of the remade crawl-space Short (2026-12-06): "Still not
 *  real enough" … "Needs to be more distorted, grainy". A horror Short is finished like cheap phone night footage: heavy moving
 *  grain, a colour fringe, a little softness, crushed contrast and a dark vignette. SHORT_GRAIN=off: the roll as made. */
export const SHORT_GRAIN: Readonly<Record<string, string>> = {
  horror: "noise=alls=34:allf=t+u,chromashift=cbh=3:crh=-3,gblur=sigma=0.7,eq=contrast=1.12:brightness=-0.04:saturation=0.8,vignette=PI/4",
};
// (…and then: "Why would every single one get the same grain" — so the grain follows the IDEA: an idea that asks for a clean or
//  cinematic picture gets none; an idea that asks for footage (a phone, a camcorder, a security camera, VHS) gets it in any room;
//  a horror idea that names no camera gets it, because its fallback IS phone footage.)
const CLEAN_PICTURE = /\b(?:cinematic|tripod|drone|steadicam|35\s?mm|film camera|4k|studio|crisp|clean|polished|daylight)\b/i;
const FOOTAGE_PICTURE = /\b(?:grain\w*|vhs|camcorder|found footage|security cam\w*|cctv|night vision|old (?:tape|video)|bodycam|body cam|dashcam|doorbell cam\w*|phone (?:video|footage|camera))\b/i;
export const shortGrain = (room: string, idea = "", env: Record<string, string | undefined> = process.env): string => {
  if ((env.SHORT_GRAIN || "").trim().toLowerCase() === "off" || CLEAN_PICTURE.test(idea)) return "";
  if (FOOTAGE_PICTURE.test(idea)) return SHORT_GRAIN.horror;
  return SHORT_GRAIN[room] || "";
};
/** QUICK CLIPS (the Movie Maker home's phone) take NO genre's look — the owner 2026-12-21: "Quick clips need to go neutral look not tied to the hub". */
export const QUICK_ROOM = "quick";
const QUICK_LOOK = { look: "natural, true-to-life light the way a good phone camera sees it, bright, clear and real, no stylised grade", camera: "a steady, simple shot that keeps the whole action in view", sound: "the real sounds of the moment" };
const lookOf = (room: string) => (room === QUICK_ROOM ? QUICK_LOOK : SHORT_LOOKS[room] || SHORT_LOOKS.drama);
/** The rooms that have a Short — every genre room. */
export const SHORT_ROOMS: readonly string[] = Object.keys(SHORT_LOOKS);
/** a look the maker can film: a genre room's, or the neutral one — the page and the worker both ask THIS (12-21: the worker kept its own
 *  check, and refused every quick clip the page had taken) */
export const isShortRoom = (room: string): boolean => room === QUICK_ROOM || SHORT_ROOMS.includes(room);

/** THREE STARTERS A GENRE ("Surprise me" deals from them) — each ONE moment, the hook on the first frame, nobody
 *  speaking, no words on screen. Said through t(), as every starter is. */
export const SHORT_STARTERS: Readonly<Record<string, readonly [string, string, string]>> = {
  horror: [
    "In a basement crawl space, a demon crawls toward the camera on all fours",
    "A child's swing keeps moving after the playground has emptied",
    "The reflection in the hallway mirror waves a second after you do",
  ],
  thriller: [
    "A car's headlights switch on behind her in the empty parking garage",
    "The elevator stops between floors and its doors open onto a brick wall",
    "The footsteps behind him stop exactly when his do",
  ],
  drama: [
    "A soldier steps through the front door and his old dog freezes, then runs to him",
    "An old woman sets a second cup of tea across from an empty chair",
    "A runner collapses at the finish line and her rival lifts her up",
  ],
  comedy: [
    "A cat stares into the camera as it slowly pushes a full glass off the counter",
    "A man proudly flips a pancake and it lands on the dog",
    "The automatic door refuses to open for one very determined grandma",
  ],
  romance: [
    "Two strangers grab the last umbrella in the shop at the same time",
    "He drops to one knee and the ring box flies out of his hand into the fountain",
    "In the dark cinema her hand finds his, and neither of them looks over",
  ],
  fantasy: [
    "A girl blows on a dandelion and its seeds turn into tiny glowing birds",
    "A dragon's eye opens under the frozen lake as a skater glides over it",
    "An old librarian closes a book and the whole library breathes out light",
  ],
  scifi: [
    "A delivery drone stops outside the kitchen window, turns, and looks in",
    "The moon rises over the city and keeps rising, far too big",
    "A robot vacuum bumps into the wall and a hidden door slides open",
  ],
  action: [
    "A motorbike jumps the gap between two rooftops at sunset",
    "A stuntman slides under a closing garage door and grabs his hat on the way",
    "A skier outruns an avalanche down a narrow gully",
  ],
  mystery: [
    "A locked music box starts playing by itself in the empty attic",
    "Wet footprints cross the dry floor and stop in the middle of the room",
    "The lighthouse lamp turns on, though nobody has lived there for years",
  ],
  moral: [
    "A boy gives his umbrella to an old man and walks home in the rain, grinning",
    "A woman runs half a block to hand a stranger back his dropped wallet",
    "A kid picks up one piece of litter, and the stranger behind him picks up the next",
  ],
};
/** A room's Short starters (none for a room with no Short). */
export const shortStarters = (roomKey: string | null | undefined): string[] => [...(SHORT_STARTERS[String(roomKey ?? "")] || [])];

/** THE SHORT CARD of a genre room: a telling with no hero of its own (heroId "" — no builder is entered, synced or
 *  priced for it: its Start opens the Short's preview on the page). Its picture is the room's told one. */
export function shortOption(room: Pick<FilmRoom, "options">): RoomOption {
  const face = room.options.find((op) => op.key === "told") || room.options[0];
  return { key: SHORT_KEY, name: SHORT_CARD.name, short: SHORT_CARD.short, heroId: "", tmpl: face?.tmpl || "", acted: false, media: face?.media || "" };
}
/** The Short card added, IN PLACE (as film-houses.ts → houseUp stamps its houses), as the LAST telling of every genre
 *  room that has a Short — only when `on` (shortsOn). Off: nothing is touched. Never twice. Returns the same rooms. */
export function withShorts<R extends FilmRoom>(rooms: R[], on: boolean): R[] {
  if (!on) return rooms;
  for (const r of rooms) {
    if (r.kind === "genre" && SHORT_ROOMS.includes(r.key) && r.options.length && !r.options.some((op) => op.key === SHORT_KEY)) r.options = [...r.options, shortOption(r)];
  }
  return rooms;
}

/** A Short's length: whole seconds, 5 to 10, 8 when not said. */
export const shortSeconds = (v: unknown): number => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.max(SHORT_SECONDS.min, Math.min(SHORT_SECONDS.max, n)) : SHORT_SECONDS.def;
};
/** A Short's shape: vertical unless wide is asked for. */
export const shortAspect = (v: unknown): "9:16" | "16:9" => (v === "16:9" ? "16:9" : "9:16");
/** The idea, as one line, capped. */
export const shortIdea = (v: unknown): string => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, SHORT_IDEA_MAX);
/** Music only where the idea asks for it. */
const asksMusic = (idea: string): boolean => /\b(music|song|songs|sing|sings|singing|dance|dances|dancing|dj|beat|band)\b/i.test(idea);

export type ShortAsk = { idea: string; room: string; seconds: number; aspect: "9:16" | "16:9" };

/** THE FIRST FRAME the roll starts on — drawn like a take's scene: photographed, everyone clothed, no words in it — and
 *  the moment ALREADY UNDER WAY, so the hook is there on frame one. */
/** A CREATURE IS A PERSON WHO IS WRONG. The owner, of the first Short (the crawl-space demon, 2026-12-06): "That demon reads
 *  too ai, it needs to be Human like and off putting creepy." So when the idea names a demon, monster, creature, ghost, entity
 *  (…) the picture and the roll are told what is frightening in a real photograph: a human body that is subtly wrong — never
 *  horns, glowing eyes, a costume or a CGI beast. "" when the idea names none. */
const CREATURE_WORDS = /\b(?:demon\w*|monster\w*|creature\w*|ghost\w*|entit(?:y|ies)|thing|figure|zombie\w*|ghoul\w*|wraith\w*|possessed|crawler\w*|witch\w*|spirit\w*)\b/i;
export const shortCreature = (idea: string): { look: string; moves: string } => CREATURE_WORDS.test(idea)
  ? {
      // (the owner, of the bald, pale, hairless version: "The character is the problem" — it read as a mannequin. What is
      //  unsettling in real footage is an ORDINARY PERSON WHO SHOULD NOT BE THERE.)
      // (…and then: "Shorts will be created uniquely and will have many different requests and variations" / "Why would every
      //  horror short use this person?" — so this is a PRINCIPLE, never one fixed character: the idea says what the thing is)
      look: "Whatever the thing is, it is exactly what the idea describes — and it must look REAL, as if truly photographed: real skin, real cloth, real light; never CGI, never a 3D render, never a costume, mask or fantasy monster, never horns or glowing eyes unless the idea asks. If it is human-like, it is a real person who is wrong for that place.",
      moves: "It is only ever SEEN IN GLIMPSES — a pale face or a too-long hand at the edge of the light, then darkness — and it moves WRONG: jerky, too fast then frozen still, its head tilted too far, its eyes never leaving the camera.",
    }
  : { look: "", moves: "" };

export function shortStillPrompt(a: Pick<ShortAsk, "idea" | "room" | "aspect">): string {
  const g = lookOf(a.room);
  const c = shortCreature(shortIdea(a.idea));
  return [
    `A single photographed frame — the very first frame of a ${a.aspect === "16:9" ? "widescreen" : "vertical"} social video: ${shortIdea(a.idea)}.`,
    // (a horror Short's first picture is the DARK SPACE, the thing barely there — version 3 drew it lit and centred, and the roll
    //  follows its first picture; the owner's references show a glimpse, never the creature posed in the beam)
    a.room === "horror"
      ? `The moment is already under way, exactly as the idea sets it — its own place, camera and light come first. The frightening thing is never posed, centred or lit full-on like a portrait: it is half-seen, partly hidden, at the edge of what we can see. Where the idea says nothing about camera or light: ${g.look}.`
      : `The moment is already under way and reads at a glance: the subject large in frame, ${g.look}.`,
    c.look,
    "Real people, real animals and real things in a real place — photographed, never CGI, never a 3D render, never an illustration.",
    // ("Realism is the focus for all films" / "Still not real enough", the owner, 2026-12-06: a Short must look FILMED, not made)
    "It must look like a real, unedited frame from someone's phone video — not a film still, not a render: imperfect framing, the subject not centred, the noise and grain the light really gives, real dirt and clutter, nothing posed or polished.",
    "Everyone in it is fully clothed. No blood, no gore.",
    "No text, no captions, no subtitles, no logos and no watermark anywhere in the picture.",
  ].filter(Boolean).join(" ");
}

/** THE ROLL'S DIRECTION (`ref`: how the engine names the picture — take.ts → TAKE_REF): one moment, the hook in the
 *  first second, the camera and the action said plainly, real sound, nobody speaking, no music unless the idea asks,
 *  no words on screen, an end that loops. */
export function shortDirection(a: Pick<ShortAsk, "idea" | "room" | "seconds">, ref: string): string {
  const g = lookOf(a.room);
  const idea = shortIdea(a.idea);
  return [
    `One continuous ${shortSeconds(a.seconds)}-second shot with no cuts, starting exactly on ${ref}.`,
    `ONE MOMENT: ${idea}.`,
    "THE HOOK LANDS IN THE FIRST SECOND: the action is already moving on the first frame — no slow build, no establishing shot.",
    `CAMERA: ${g.camera} — unless the idea names its own camera (a security camera, a dashcam, a tripod, daylight…), which always comes first.`,
    `Keep every person, creature and thing exactly as in ${ref}.`,
    shortCreature(idea).moves,
    `SOUND: real sound only — ${g.sound}; ${asksMusic(idea) ? "the music the moment itself has in it" : "no music"}, no narrator, nobody speaks.`,
    "The shot ends close to the way it began, so it can loop.",
    "No on-screen text, captions, subtitles or logos.",
  ].filter(Boolean).join(" ");
}

/** THE PREVIEW the page shows before anything is spent — the shot read back in plain words (each said through t()). */
export function shortPreview(a: ShortAsk): { hook: string; camera: string; sound: string; seconds: number; shape: "Vertical" | "Wide" } {
  const g = lookOf(a.room);
  return { hook: shortIdea(a.idea), camera: g.camera, sound: asksMusic(a.idea) ? `${g.sound}, and its music` : `${g.sound} — no music`, seconds: shortSeconds(a.seconds), shape: a.aspect === "16:9" ? "Wide" : "Vertical" };
}

/** WHAT ONE SHORT COSTS US, in dollars: its seconds at the pro tier (and at the standard tier it falls back to). A roll
 *  the engine spoke or cut in is rolled once more (TAKE_REROLLS) — at most twice this. */
export const shortCost = (seconds: unknown): { pro: number; std: number } => {
  const s = shortSeconds(seconds);
  return { pro: Math.round(s * SHORT_RATE.pro * 100) / 100, std: Math.round(s * SHORT_RATE.std * 100) / 100 };
};

/** THE JOB A SHORT IS QUEUED AS — or why not. Everything is read from what the page sent and held to the rules here. */
export function shortJob(f: { idea?: unknown; room?: unknown; seconds?: unknown; aspect?: unknown }): { ok: true; ask: ShortAsk; payload: Record<string, unknown> } | { ok: false; error: string } {
  const idea = shortIdea(f.idea);
  const room = String(f.room ?? "").trim().toLowerCase();
  if (idea.length < 8) return { ok: false, error: SHORT_NEEDS_IDEA };
  if (!isShortRoom(room)) return { ok: false, error: "Pick a genre first." };
  const ask: ShortAsk = { idea, room, seconds: shortSeconds(f.seconds), aspect: shortAspect(f.aspect) };
  return { ok: true, ask, payload: { section: "creator", contentType: "short", shortIdea: ask.idea, shortRoom: ask.room, shortSeconds: ask.seconds, shortAspect: ask.aspect } };
}
