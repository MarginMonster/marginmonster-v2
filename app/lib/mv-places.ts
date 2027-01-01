/* WHERE A MUSIC VIDEO HAPPENS (the owner, 2027-01-01, of the new Music page: "an option for where with the visuals also for every clip that
 * goes to video" · "People will want custom places also" · "we cannot limit the cuts or how the system makes the videos").
 *
 * A place is a STARTING VIBE: what is tapped tells the writer where the video lives; its cut scenes may still go anywhere the words need.
 * It travels in the field the studio template already had (mv-set.ts → filmMvSet): "" = we pick, "studio" = the studio session, a place's
 * key, or "own:" and the maker's own words. Nothing here is a server's: the page and the writer read the same list. */
import { mvSetOf } from "./mv-set.ts";

export type MvPlace = { key: string; /** what the card says */ label: string; /** what the writer is told */ says: string; /** the genres it is offered to first */ for: readonly string[] };
export const MV_PLACES: readonly MvPlace[] = [
  { key: "block", label: "On the block", says: "a real neighbourhood street in daylight: parked cars, front yards, friends hanging around", for: ["rap"] },
  { key: "garage", label: "Parking garage", says: "a concrete parking garage: ramps, pillars, painted bays, plain strip lights", for: ["rap", "electronic"] },
  { key: "mansion", label: "Mansion pool party", says: "the poolside of a big modern hillside house in the afternoon, friends partying around the water", for: ["rap", "latin"] },
  { key: "carmeet", label: "Car meet", says: "a night car meet in a parking lot: lowered cars, hoods up, a crowd leaning on them", for: ["rap"] },
  { key: "court", label: "Basketball gym", says: "an old school basketball gym: wooden bleachers, a scuffed court, players around", for: ["rap"] },
  { key: "barber", label: "Barbershop", says: "a busy neighbourhood barbershop: chairs, mirrors, clippers, customers waiting", for: ["rap", "rnb"] },
  { key: "pop", label: "Pop stage", says: "a concert stage in front of a big crowd", for: ["pop"] },
  { key: "grocery", label: "Grocery store", says: "an ordinary supermarket: aisles, shopping carts, bright ceiling lights", for: ["pop", "kpop"] },
  { key: "laundromat", label: "Laundromat", says: "a plain coin laundromat: a row of washing machines, an aisle to dance in", for: ["pop", "rnb"] },
  { key: "dance", label: "Dance studio set", says: "a huge plain studio set in one pale colour, made for a dance routine", for: ["kpop", "pop"] },
  { key: "rock", label: "Rock club", says: "a small packed rock club: a low stage, amps, the crowd right at the front", for: ["rock"] },
  { key: "warehouse", label: "Warehouse party", says: "a raw brick warehouse party: a DJ table, bare bulbs on a string, people dancing all around", for: ["electronic", "rock"] },
  { key: "diner", label: "Late-night diner", says: "an old roadside diner at night: a vinyl booth, the counter, a cook at work", for: ["rnb", "country"] },
  { key: "church", label: "Church choir", says: "a small wooden church in daylight, with a robed choir", for: ["rnb"] },
  { key: "country", label: "Golden field", says: "an open field by a country road in low evening sun", for: ["country"] },
  { key: "rooftop", label: "City rooftop", says: "a flat apartment rooftop in the city near sunset: laundry lines, water tanks, the skyline", for: ["latin", "arabic"] },
  { key: "market", label: "Street market", says: "a busy open-air street market in daylight: fabric and fruit stalls, people everywhere", for: ["afro", "arabic"] },
  { key: "beach", label: "Fishing beach", says: "a fishing beach in bright daylight: painted wooden boats, sand, small waves", for: ["reggae", "afro", "latin"] },
  { key: "wedding", label: "Wedding courtyard", says: "the courtyard of an old house at a big daytime wedding: marigolds, guests dancing, drummers", for: ["desi"] },
  { key: "desert", label: "Desert road", says: "a desert road among dunes in late afternoon sun, two dusty 4x4s", for: ["arabic", "country"] },
];
const BY_KEY = new Map(MV_PLACES.map((p) => [p.key, p]));
export const mvPlaceOf = (v: unknown): MvPlace | null => BY_KEY.get(String(v ?? "")) || null;
export const OWN_PLACE_MAX = 200;
/** What the field may hold, cleaned: "", "studio", a place's key, or "own:…" with words in it. */
export const mvWhereOf = (v: unknown): string => {
  const s = typeof v === "string" ? v : "";
  if (s.startsWith("own:")) { const w = s.slice(4).replace(/\s+/g, " ").trim().slice(0, OWN_PLACE_MAX); return w ? `own:${w}` : ""; }
  return mvSetOf(s) || (BY_KEY.has(s) ? s : "");
};
/** The place in words for the writer; "" where none was picked, and for the studio session (it has its own whole brief). */
export const placeWords = (v: unknown): string => { const w = mvWhereOf(v); return w.startsWith("own:") ? w.slice(4) : mvPlaceOf(w)?.says || ""; };
/** Said to the writer after what a VISUAL is. It stands above "a different location in every scene", and leaves the cuts free. */
export const placeRule = (v: unknown): string => {
  const w = placeWords(v);
  return w ? `• WHERE IT HAPPENS — the maker picked this place: "${w}". It stands above the "different location in every scene" rule: the first scene and every PERFORMANCE are there, each in a different corner of it and seen from a different side, and its own look (its surfaces, its light, its people) is said in each of those VISUALS. A CUT SCENE may go wherever the words of the song go, in the same light. Nothing of it is swapped for something more usual.\n` : "";
};
/** The places in the order a genre's maker would look for them: its own first, the rest as they stand. */
export const placesFor = (genre: string): MvPlace[] => [...MV_PLACES].sort((a, b) => Number(b.for[0] === genre) - Number(a.for[0] === genre) || Number(b.for.includes(genre)) - Number(a.for.includes(genre)));
