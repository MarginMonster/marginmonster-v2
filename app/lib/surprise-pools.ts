/* SURPRISE ME, FRESH EVERY TAP — AND IT MAKES SENSE (the owner, 2026-12-10: "Surprise me button cycles through 3 ideas,
 * but needs to totally randomize the prompting"; and the review after it: "In a school after hours: two students on a
 * late study night, and the car's back seat has a…" is nonsense — quality over variety).
 *
 * A genre's pools — WHO (by how many people the film has), WHERE and WHAT GOES WRONG — are combined at random into one
 * sentence, but ONLY where they fit: every place has a KIND, every person and every thing-going-wrong lists the kinds it
 * belongs in, and a sentence is made only of a place, people who would be there, and something that could happen there.
 * The page remembers what it has already said this visit and never says it again while anything new is left. Horror's
 * pools are below; any genre fills the same shape (SURPRISE_POOLS[room]).
 *
 * Horror's are realistic and unsettling, original (no franchise, no famous case), and never gory: the dread is in what
 * is noticed, not in what is done to anybody. */

/** Where a premise can happen: a home; a hospital or care home; a vet's; an office or workplace; a school; outdoors; a
 *  car; a bus or train; a late-night venue (laundromat, gym, cinema…); the roadside (diner, petrol station, rest stop);
 *  somewhere people stay (hotel, motel, lodge…). */
export type PlaceKind = "home" | "care" | "clinic" | "work" | "school" | "outdoors" | "car" | "transit" | "venue" | "roadside" | "travel";
export type Tagged = { text: string; kinds: readonly PlaceKind[] };
export type Place = { text: string; kind: PlaceKind };
export type SurprisePools = {
  /** the people, by how many there are in the film: 1, 2, 3 — a noun phrase, and the kinds of place they would be in */
  who: Readonly<Record<1 | 2 | 3, readonly Tagged[]>>;
  /** where it happens, with its own preposition ("at a highway rest stop"), and its kind */
  where: readonly Place[];
  /** what goes wrong — a clause that can follow "and" or "until" — and the kinds of place it can happen in */
  what: readonly Tagged[];
};

const T = (text: string, ...kinds: PlaceKind[]): Tagged => ({ text, kinds });
const P = (text: string, kind: PlaceKind): Place => ({ text, kind });
/** a building of any kind (its clocks, its lights, its mirrors) */
const BUILDINGS: PlaceKind[] = ["home", "care", "clinic", "work", "school", "venue", "roadside", "travel"];
/** a building that is somebody's work at night (its cameras, its corridors) */
const NIGHT_WORK: PlaceKind[] = ["care", "clinic", "work", "school", "venue"];

const HORROR: SurprisePools = {
  who: {
    1: [
      T("a night-shift security guard", ...NIGHT_WORK), T("a hospice nurse on her last round", "care"), T("a teenage babysitter", "home"),
      T("a delivery driver on his final drop", "home"), T("a retired schoolteacher who lives alone", "home"), T("a night clerk", "travel"),
      T("a home-care worker", "home"), T("a new tenant on her first night", "home"), T("a widower who can't sleep", "home"),
      T("a student house-sitting for a professor", "home"), T("a cleaner on the late shift", ...NIGHT_WORK), T("a real-estate agent doing one last showing", "home"),
      T("a park ranger on a solo shift", "outdoors"), T("a locksmith called out at midnight", "home"), T("a girl home sick from school", "home"),
      T("a night-shift nurse", "care"), T("a hiker walking alone", "outdoors"), T("a lone traveller", "travel", "transit", "car", "roadside"),
      T("a teacher marking papers late", "school"), T("a night porter", "care", "travel"), T("a commuter on the last train home", "transit"),
      T("a woman who can't sleep", "home", "venue"), T("a vet on call", "clinic"), T("a long-haul trucker", "roadside", "travel"),
    ],
    2: [
      T("two sisters sorting through their late grandmother's things", "home"), T("a couple on their first night somewhere new", "home", "travel"), T("two roommates", "home", "venue"),
      T("a father and his eight-year-old daughter", "home", "travel", "car", "outdoors", "roadside"), T("two night-shift nurses", "care"), T("a pair of urban explorers", "venue", "school", "care", "work"),
      T("newlyweds", "home", "travel"), T("two security guards on the same shift", ...NIGHT_WORK), T("a mother and her teenage son", "home", "car", "transit", "travel", "roadside", "venue"),
      T("two old friends on a road trip", "car", "travel", "roadside", "outdoors"), T("two brothers who haven't spoken in years", "home", "travel", "car"), T("a babysitter and the boy she looks after", "home"),
      T("two campers", "outdoors"), T("a landlord and his new tenant", "home"), T("a vet and her assistant on an after-hours call", "clinic"),
      T("two coworkers locking up for the night", "work", "venue", "clinic"), T("a grandmother and her grandson", "home", "travel"), T("two stranded drivers", "roadside", "car"),
      T("a girl and her best friend at a sleepover", "home"), T("two students on a late study night", "school", "home"), T("a husband and wife who can't sleep", "home", "travel"),
      T("two paramedics between calls", "care", "roadside"), T("a realtor and a buyer", "home"), T("two cousins house-sitting", "home"),
      T("a dad and his son on a fishing trip", "outdoors"), T("two neighbours", "home"), T("two hikers", "outdoors"),
      T("two night-shift cleaners", ...NIGHT_WORK), T("two teachers staying late", "school"), T("two friends on their way home", "transit", "car", "roadside"),
      T("a nurse and the night porter", "care"),
    ],
    3: [
      T("three friends on a weekend away", "travel", "outdoors", "home", "roadside"), T("a family of three on moving day", "home"), T("three roommates", "home", "venue"),
      T("three coworkers on the late shift", "work", "venue", "clinic"), T("three teenagers at a sleepover", "home"), T("a couple and their babysitter", "home"),
      T("three siblings sorting through their father's things", "home"), T("three campers", "outdoors"), T("a mother and her two kids", "home", "car", "transit", "travel", "roadside", "venue"),
      T("three hikers", "outdoors"), T("three night-shift cleaners", ...NIGHT_WORK), T("two parents and their daughter", "home", "travel", "car", "roadside"),
      T("three students", "school", "home"), T("three old school friends", "travel", "home", "roadside"), T("a film crew of three", "venue", "work", "outdoors", "school", "care"),
    ],
  },
  where: [
    P("in a house they just moved into", "home"), P("in an apartment with paper-thin walls", "home"), P("in a farmhouse with no phone signal", "home"),
    P("in a rented cabin by a frozen lake", "home"), P("in a holiday home at the end of a dirt road", "home"), P("in a basement flat", "home"),
    P("in a house on a quiet cul-de-sac", "home"), P("in an old terraced house", "home"),
    P("in an empty hospital wing", "care"), P("in a nursing home at night", "care"), P("in a veterinary clinic after hours", "clinic"),
    P("in an office building on a Sunday", "work"), P("in a self-storage facility", "work"), P("in a call centre after closing", "work"),
    P("in a school after hours", "school"), P("in a university library at closing time", "school"), P("in a boarding-school dormitory", "school"),
    P("at a campsite deep in the woods", "outdoors"), P("in a forest fire lookout tower", "outdoors"), P("on a hiking trail after dark", "outdoors"), P("by a lake at dawn", "outdoors"),
    P("on a night bus with one other passenger", "transit"), P("in a train carriage stopped between stations", "transit"), P("in a car broken down on a back road", "car"),
    P("at a laundromat at 3 a.m.", "venue"), P("in a closed-down shopping mall", "venue"), P("in a 24-hour gym", "venue"),
    P("in a church hall", "venue"), P("in an old cinema", "venue"), P("in a parking garage after closing", "venue"),
    P("in a 24-hour diner", "roadside"), P("at a petrol station on an empty highway", "roadside"), P("at a highway rest stop", "roadside"),
    P("in a hotel's fourteenth-floor corridor", "travel"), P("in a lakeside motel", "travel"), P("in a ski lodge snowed in for the night", "travel"),
    P("in a boarding house by the sea", "travel"), P("in a caravan park out of season", "travel"),
  ],
  what: [
    T("the CCTV shows someone who isn't there", ...NIGHT_WORK, "roadside", "travel"),
    T("the baby monitor answers back", "home"),
    T("every clock in the building has stopped at 3:17", ...BUILDINGS),
    T("there are wet footprints leading away from a locked door", ...BUILDINGS),
    T("the photos on their phone show someone standing behind them", ...BUILDINGS, "outdoors", "car", "transit"),
    T("the radio keeps tuning itself to the same voice", "home", "car", "work", "outdoors", "roadside"),
    T("a child's drawing shows them asleep, drawn from inside the room", "home", "travel"),
    T("a neighbour waves from the window of an empty house", "home"),
    // (two of the old "More in Horror" starting points, 2026-12-12 — "The smile" and "The 3 a.m. knock")
    T("the neighbour across the street has been smiling at their window all night without moving", "home", "travel"),
    T("someone knocks at 3 a.m. saying it's a welfare check, in the voice of someone asleep in the next room", "home", "travel"),
    T("the lift keeps stopping on a floor that doesn't exist", "work", "travel", "care"),
    T("something knocks back from inside the wall", "home", "travel", "care", "school"),
    T("the dog won't stop staring at the top of the stairs", "home"),
    T("their own voice leaves a message they never left", "home", "work", "travel"),
    T("the smart speaker answers a question no one asked", "home"),
    T("a stranger knows their names and where they're headed", "travel", "roadside", "transit"),
    T("the mirror shows the door behind them standing open", "home", "travel", "venue", "school", "care", "roadside"),
    T("every photograph on the walls has one face scratched out", "home", "travel", "school"),
    T("fresh footprints in the snow lead only up to the window", "home", "travel"),
    T("the doorbell camera records someone standing perfectly still for an hour", "home"),
    T("the music box in the nursery plays by itself at the same time each night", "home"),
    T("the house has one more room than the floor plan", "home"),
    T("the TV turns itself on to static and slow breathing", "home", "travel"),
    T("the person they're texting in the next room is somewhere else entirely", "home", "travel", "school"),
    T("the lights go out one by one, getting closer", ...BUILDINGS),
    T("a coat that isn't theirs hangs dripping by the door", "home", "travel"),
    T("the back seat sinks as if someone just sat down", "car"),
    T("the corridor is longer coming back than going", "work", "school", "travel", "care"),
    T("the walkie-talkie picks up a whisper giving them directions", "outdoors", "work"),
    T("a stranger's diary describes everything they did today", "travel", "home", "roadside"),
    T("the figure on the security monitor is standing right behind the camera", ...NIGHT_WORK),
    T("the knocking spells out their names", "home", "travel", "car"),
    T("the satnav keeps routing them back to the same house", "car"),
    T("the guestbook has their signatures from years ago", "travel"),
    T("a window they closed is open again every morning", "home", "travel"),
    T("their reflection moves a second late", ...BUILDINGS),
    T("the voicemail is their own voice, calling from tomorrow", "home", "travel", "car", "transit", "work"),
    T("the new painting in the hallway is of them, asleep", "home", "travel"),
    T("someone has been sleeping in the spare bed", "home"),
    T("the shape at the end of the corridor is gone — and then closer", "work", "school", "travel", "care", "clinic"),
    T("the delivery app shows the driver already inside the house", "home"),
    T("something in the trees stops whenever they stop", "outdoors"),
    T("a second set of footprints keeps pace with theirs", "outdoors"),
    T("someone is calling their names from the trees", "outdoors"),
    T("the passenger at the back hasn't blinked since the last stop", "transit"),
    T("the announcer calls a stop that isn't on any map", "transit"),
    T("the same hitchhiker is standing at every mile marker", "car"),
    T("the customer who came in at midnight never left", "venue", "roadside"),
    T("the lost-property box holds their own phone, full of photos from tomorrow", "venue", "school", "travel", "work"),
    T("the sign-in sheet has one more name on it every night", "school", "care", "clinic"),
    T("a patient discharged last year keeps buzzing from room 9", "care"),
    T("a light keeps blinking back at them from the dark", "outdoors"),
    T("every animal in the kennels turns to face the same empty corner", "clinic"),
  ],
};

export const SURPRISE_POOLS: Readonly<Record<string, SurprisePools>> = { horror: HORROR };

/** How many things the page remembers having said, so it never says one again. */
export const SURPRISE_MEMORY = 400;

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** The shapes a sentence takes (who, where, what). */
const SHAPES: ReadonlyArray<(who: string, where: string, what: string) => string> = [
  (w, p, x) => `${cap(w)} ${p}, and ${x}.`,
  (w, p, x) => `${cap(w)} ${p} — until ${x}.`,
  (w, p, x) => `${cap(p)}: ${w}, and ${x}.`,
];

/** One fresh idea from a genre's pools: a place, people who would be there (as many as the film has — 1 to 3; anything
 *  else reads as two) and something that could happen there. Nothing said already (`seen`: the keys handed back before)
 *  is said again while anything new is left, and no two ideas in a row share their "what goes wrong". Returns the
 *  sentence and its key (remember it). */
export function surpriseIdea(pools: SurprisePools, o: { people: number; seen: ReadonlyArray<string> }, rand: () => number): { idea: string; key: string } {
  const n = (o.people === 1 || o.people === 3 ? o.people : 2) as 1 | 2 | 3;
  const who = pools.who[n].length ? pools.who[n] : pools.who[2];
  const pick = (k: number) => Math.min(k - 1, Math.floor(rand() * k));
  const seen = new Set(o.seen);
  const lastWhat = o.seen.length ? o.seen[o.seen.length - 1].split("|")[2] : "";
  let best: { idea: string; key: string } | null = null;
  for (let tries = 0; tries < 80; tries++) {
    const b = pick(pools.where.length);
    const place = pools.where[b];
    const people = who.map((w, i) => [w, i] as const).filter(([w]) => w.kinds.includes(place.kind));
    const things = pools.what.map((x, i) => [x, i] as const).filter(([x]) => x.kinds.includes(place.kind));
    if (!people.length || !things.length) continue;
    const [w, a] = people[pick(people.length)];
    const [x, c] = things[pick(things.length)];
    const key = `${n}:${a}|${b}|${c}`;
    // (a happening with its own dash never goes into the "— until" shape: one dash a sentence)
    const shapes = x.text.includes("—") ? [SHAPES[0], SHAPES[2]] : SHAPES;
    const idea = shapes[pick(shapes.length)](w.text, place.text, x.text);
    best = best || { idea, key };
    if (!seen.has(key) && String(c) !== lastWhat) return { idea, key };
  }
  return best || { idea: "", key: "" };
}

/** Does this idea's place, people and happening fit together? (for tests and checks) */
export function surpriseFits(pools: SurprisePools, key: string): boolean {
  const m = /^(\d):(\d+)\|(\d+)\|(\d+)$/.exec(key);
  if (!m) return false;
  const who = pools.who[Number(m[1]) as 1 | 2 | 3][Number(m[2])];
  const place = pools.where[Number(m[3])];
  const what = pools.what[Number(m[4])];
  return !!who && !!place && !!what && who.kinds.includes(place.kind) && what.kinds.includes(place.kind);
}
