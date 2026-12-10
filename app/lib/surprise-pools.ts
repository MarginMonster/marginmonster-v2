/* SURPRISE ME, FRESH EVERY TAP (the owner, 2026-12-10: "Surprise me button cycles through 3 ideas, but needs to totally
 * randomize the prompting"). A genre's pools — WHO (by how many people the film has), WHERE and WHAT GOES WRONG — are
 * combined at random into one natural sentence. The page remembers what it has already said this session and never
 * says it again while there is anything new to say. Horror's pools are written below; any other genre fills the same
 * shape (SURPRISE_POOLS[room]) and gets the same button.
 *
 * Horror's are realistic and unsettling, original (no franchise, no famous case), and never gory: the dread is in what
 * is noticed, not in what is done to anybody. */

export type SurprisePools = {
  /** the people, by how many there are in the film: 1, 2, 3 (a noun phrase — "a night-shift security guard") */
  who: Readonly<Record<1 | 2 | 3, readonly string[]>>;
  /** where it happens, with its own preposition ("at a highway rest stop") */
  where: readonly string[];
  /** what goes wrong — a clause that can follow "and" or "until" ("the baby monitor answers back") */
  what: readonly string[];
};

const HORROR: SurprisePools = {
  who: {
    1: [
      "a night-shift security guard", "a hospice nurse on her last round", "a teenage babysitter", "a delivery driver on his final drop",
      "a retired schoolteacher who lives alone", "a hotel night clerk", "a home-care worker", "a lighthouse keeper's grandson",
      "a new tenant on her first night", "a radio host doing the graveyard slot", "a widower who can't sleep", "a student house-sitting for a professor",
      "a truck driver on an overnight haul", "a museum cleaner", "a real-estate agent doing one last showing", "a park ranger on a solo shift",
      "a locksmith called out at midnight", "a girl home sick from school", "a dog walker on an early route", "a night-bus driver",
    ],
    2: [
      "two sisters clearing out their late grandmother's things", "a couple on their first night in a rented cabin", "two roommates", "a father and his eight-year-old daughter",
      "two night-shift nurses", "a pair of urban explorers", "newlyweds", "two security guards on the same shift",
      "a mother and her teenage son", "two old friends on a road trip", "a pizza driver and the customer who ordered", "two brothers back in their childhood home",
      "a babysitter and the boy she looks after", "two campers", "a landlord and his new tenant", "a vet and her assistant on an after-hours call",
      "two coworkers locking up for the night", "a grandmother and her grandson", "two stranded drivers", "a girl and her best friend at a sleepover",
      "a priest and the caretaker", "two students on a late study night", "a husband and wife who can't sleep", "two paramedics between calls",
      "a realtor and a buyer", "two cousins house-sitting", "a dad and his son on a fishing trip", "two neighbours", "a ghost-tour guide and the last guest", "two hikers",
    ],
    3: [
      "three friends on a weekend away", "a family of three on moving day", "three roommates", "three coworkers on the late shift",
      "three teenagers at a sleepover", "a couple and their babysitter", "three siblings sorting out their father's house", "three campers",
      "a mother and her two kids", "three hikers", "three night-shift cleaners", "two parents and their daughter",
      "three students", "three old school friends", "a film crew of three",
    ],
  },
  where: [
    "at a laundromat at 3 a.m.", "at a highway rest stop", "in a rented cabin by a frozen lake", "in an empty hospital wing", "in a hotel's fourteenth-floor corridor",
    "in a farmhouse with no phone signal", "in a parking garage after closing", "in a quiet cul-de-sac", "in a basement storage unit", "in an apartment with paper-thin walls",
    "in a closed-down shopping mall", "in a lakeside motel", "on a night bus with one other passenger", "in a school after hours", "in a house they just moved into",
    "in a campsite deep in the woods", "in a lighthouse during a storm", "in a 24-hour diner", "in a church hall", "in a nursing home at night",
    "in a self-storage facility", "in a ski lodge snowed in for the night", "in a train carriage that has stopped between stations", "in an old cinema", "in a holiday home at the end of a dirt road",
    "in a petrol station on an empty highway", "in a forest fire lookout tower", "in a suburban garage", "in an office building on a Sunday", "in a caravan park out of season",
    "in a boarding house by the sea", "in a 24-hour gym", "in a tunnel under the motorway",
  ],
  what: [
    "the CCTV shows someone who isn't there", "the baby monitor answers back", "every clock in the building has stopped at 3:17", "there are wet footprints coming from the locked door",
    "the photos on the phone show someone standing behind them", "the radio keeps tuning itself to the same voice", "a child's drawing shows them asleep, drawn from inside the room", "the neighbour waves from a window of an empty house",
    "the lift keeps stopping on a floor that doesn't exist", "something knocks back from inside the wall", "a phone rings from inside the sealed box", "the dog won't stop staring at the top of the stairs",
    "their own voice leaves a message they never left", "the smart speaker answers a question no one asked", "a stranger on the street knows their name and their room number", "the mirror shows the door behind them open",
    "every photograph in the house has one face scratched out", "the snow outside shows footprints leading only to the window", "the doorbell camera records someone ringing for an hour, perfectly still", "the music box plays by itself at the same time each night",
    "the house has one more room than the floor plan", "the TV turns on to static and a slow breathing", "the person in the next room is somewhere else on the phone", "the lights go out one by one, getting closer",
    "a coat that isn't theirs hangs dripping by the door", "the car's back seat has a dent as if someone is sitting there", "the hallway is longer coming back than going", "the walkie-talkie picks up a whisper giving directions",
    "a stranger's diary describes everything they did today", "the security guard on the monitor is standing right behind the camera", "the knocking spells out their name", "the GPS keeps routing them back to the same house",
    "the guestbook has their signature from years ago", "a window they closed is open again every morning", "their reflection is a second late", "a lullaby comes from the empty nursery",
    "the voicemail is them, calling from tomorrow", "the new painting in the hall is of them, asleep", "someone has been sleeping in the spare bed", "every message they send arrives already read",
    "the shape at the end of the corridor is gone — and then closer", "the delivery app shows a driver waiting inside the house",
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

/** One fresh idea from a genre's pools: the people fit the cast count (1–3; anything else reads as two), nothing said
 *  already (`seen`: the keys handed back before) is said again while anything new is left, and no two ideas in a row
 *  share their "what goes wrong". Returns the sentence and its key (remember it). */
export function surpriseIdea(pools: SurprisePools, o: { people: number; seen: ReadonlyArray<string> }, rand: () => number): { idea: string; key: string } {
  const n = (o.people === 1 || o.people === 3 ? o.people : 2) as 1 | 2 | 3;
  const who = pools.who[n].length ? pools.who[n] : pools.who[2];
  const pick = (k: number) => Math.min(k - 1, Math.floor(rand() * k));
  const seen = new Set(o.seen);
  const lastWhat = o.seen.length ? o.seen[o.seen.length - 1].split("|")[2] : "";
  let best: { idea: string; key: string } | null = null;
  for (let tries = 0; tries < 60; tries++) {
    const a = pick(who.length), b = pick(pools.where.length), c = pick(pools.what.length), s = pick(SHAPES.length);
    const key = `${n}:${a}|${b}|${c}`;
    const idea = SHAPES[s](who[a], pools.where[b], pools.what[c]);
    best = best || { idea, key };
    if (!seen.has(key) && String(c) !== lastWhat) return { idea, key };
  }
  return best!;
}
