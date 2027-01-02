/* EVERY STYLE'S BEAT, TO HEAR BEFORE ONE IS PICKED (components/film/StyleDeck.tsx — the owner, 2027-01-02: "Do B"). One instrumental a
 * style (public/beats/b-<kind>-<style>.mp3, twelve seconds, nobody singing on it, so never in the wrong language), its tempo, one line of
 * what is heard in it, and its real shape: 24 loudnesses, 1 to 9. They are only to HEAR the style by: the song made is always a beat of
 * its own, written for its words (mv-songcraft.ts). Keys: film-engine GENRES and mv-songcraft SUBGENRES. */
export type Beat = { line: string; bpm: number; wave: string; /** the picture it stands on, where it is not its kind of song's own (public/music-page/p-*) */ scene?: string };
export const BEATS: Readonly<Record<string, Beat>> = {
  // rap
  "rap-trap": { line: "Deep 808s, rolling hi-hats", bpm: 140, wave: "949568979555675686584582" },
  "rap-drill": { line: "Sliding bass, cold piano", bpm: 142, wave: "955555374559526869752593", scene: "garage" },
  "rap-boombap": { line: "Dusty drums, jazz chops", bpm: 90, wave: "883543625959559249325465", scene: "barber" },
  "rap-freestyle": { line: "Bare drums, room for bars", bpm: 95, wave: "958929698496973869676683", scene: "court" },
  "rap-melodic": { line: "Soft pads, bouncy bass", bpm: 130, wave: "975586868642975875296773", scene: "mansion" },
  "rap-oldschool": { line: "Funk bass and brass stabs", bpm: 100, wave: "969947644547742828747744", scene: "carmeet" },
  // pop
  "pop-dancepop": { line: "Bright synths, big kick", bpm: 120, wave: "769999697676866976989772" },
  "pop-edm": { line: "Festival synths, big drop", bpm: 128, wave: "998764457474899997766552", scene: "warehouse" },
  "pop-synthpop": { line: "80s synths, gated drums", bpm: 112, wave: "898843476544537988945662" },
  "pop-ballad": { line: "Slow piano and strings", bpm: 70, wave: "957987885436669554669542" },
  "pop-indiepop": { line: "Jangly guitars, hand claps", bpm: 116, wave: "995589563548368965798572", scene: "grocery" },
  // rock
  "rock-punk": { line: "Fast, loud power chords", bpm: 180, wave: "468947499566857784958492" },
  "rock-alt": { line: "Quiet, then crunchy guitars", bpm: 120, wave: "789858989888422998886884" },
  "rock-indie": { line: "Chiming guitars, driving bass", bpm: 128, wave: "944486969564449844476962", scene: "laundromat" },
  "rock-metal": { line: "Heavy riffs, double kick", bpm: 150, wave: "646975656669765875946442" },
  "rock-classic": { line: "Blues riff and organ", bpm: 112, wave: "979644853834277978544483" },
  // rnb
  "rnb-slowjam": { line: "Electric piano, finger snaps", bpm: 65, wave: "942539944583244594444393" },
  "rnb-neosoul": { line: "Jazzy chords, lazy drums", bpm: 84, wave: "936666993562766968676774" },
  "rnb-afrobeats": { line: "Log drums, bright guitar", bpm: 105, wave: "944453379723533897334464", scene: "market" },
  "rnb-soul": { line: "Horns, tambourine, organ", bpm: 96, wave: "955549233585858936626444", scene: "church" },
  "rnb-trapsoul": { line: "Moody pads, sparse 808s", bpm: 120, wave: "545446933345955555645592", scene: "mansion" },
  // country
  "country-modern": { line: "Big drums, polished guitars", bpm: 92, wave: "769697658456466596877952" },
  "country-classic": { line: "Pedal steel and fiddle", bpm: 108, wave: "976688876988528896899952" },
  "country-outlaw": { line: "Twangy guitar, road groove", bpm: 88, wave: "869999858687874969796952" },
  "country-bluegrass": { line: "Fast banjo and fiddle", bpm: 140, wave: "787676889764786965896982" },
  "country-countrypop": { line: "Acoustic guitar, pop beat", bpm: 104, wave: "982255698655829787553584" },
  // latin
  "latin-reggaeton": { line: "Dembow drums, deep bass", bpm: 92, wave: "926395367975792639546873" },
  "latin-latinpop": { line: "Bright guitars, warm drums", bpm: 100, wave: "964347964447964247964643" },
  "latin-bachata": { line: "Guitar runs and bongos", bpm: 128, wave: "938345788696748789796972" },
  "latin-salsa": { line: "Piano, congas and brass", bpm: 180, wave: "937986569575894894465942" },
  "latin-corridos": { line: "Twelve-string and trombone", bpm: 130, wave: "998776342578989865643473" },
  "latin-latintrap": { line: "Dark pads, heavy 808s", bpm: 130, wave: "947644944736844544924572" },
  // afro
  "afro-afrobeats": { line: "Shakers, bright guitar", bpm: 104, wave: "983345469864454598536433" },
  "afro-amapiano": { line: "Log-drum bass, jazzy piano", bpm: 112, wave: "775958623676889979859683" },
  "afro-highlife": { line: "Clean guitars and horns", bpm: 115, wave: "999989873545555544445742" },
  "afro-afrofusion": { line: "Moody chords, soft drums", bpm: 96, wave: "865289652896538965289552" },
  "afro-afrohouse": { line: "Tribal drums, deep bass", bpm: 122, wave: "899988876655555545452553" },
  // kpop
  "kpop-kdance": { line: "Punchy drums, brass hits", bpm: 124, wave: "886666566554345246889994" },
  "kpop-kballad": { line: "Slow piano and strings", bpm: 70, wave: "369849443464944545455582" },
  "kpop-khiphop": { line: "Crisp trap drums, hard bass", bpm: 140, wave: "955576689644566926466773" },
  "kpop-jpop": { line: "Fast drums, bright guitars", bpm: 150, wave: "767698489778966895689762", scene: "grocery" },
  "kpop-citypop": { line: "Slap bass, sax, night drive", bpm: 108, wave: "975543346998643435889852" },
  // desi
  "desi-bollywood": { line: "Dhol, tabla and strings", bpm: 110, wave: "986434546679997535355693" },
  "desi-bhangra": { line: "Huge dhol, tumbi riff", bpm: 96, wave: "944369443694436945369442" },
  "desi-romantic": { line: "Flute, guitar, soft tabla", bpm: 78, wave: "698765598864597586875342" },
  "desi-qawwali": { line: "Harmonium, tabla, claps", bpm: 120, wave: "968686984588559656784472" },
  "desi-desihiphop": { line: "Sitar loop, hard drums", bpm: 92, wave: "955555555555595359585972", scene: "laundromat" },
  // reggae
  "reggae-roots": { line: "One-drop drums, heavy bass", bpm: 76, wave: "877289469463554672259674" },
  "reggae-dancehall": { line: "Hard digital riddim", bpm: 98, wave: "973457844559744599345792" },
  "reggae-loversrock": { line: "Soft drums, sweet keys", bpm: 72, wave: "769987879976987577833792" },
  "reggae-soca": { line: "Carnival drums and brass", bpm: 158, wave: "847965954955864964965852" },
  // arabic
  "arabic-arabicpop": { line: "Darbuka, strings and oud", bpm: 96, wave: "886394563945649456494462" },
  "arabic-dabke": { line: "Stomping drums, mijwiz", bpm: 110, wave: "994235595483955389344735" },
  "arabic-khaleeji": { line: "Hand claps, frame drums, oud", bpm: 90, wave: "965596469645953697559982" },
  "arabic-mahraganat": { line: "Cairo street synths, hard drums", bpm: 125, wave: "855444557596949882637542" },
  "arabic-rai": { line: "Accordion, trumpet, darbuka", bpm: 100, wave: "895459659679794585729652" },
  // electronic
  "electronic-house": { line: "Piano stabs, rolling bass", bpm: 124, wave: "999989877765662564365253" },
  "electronic-techno": { line: "Pounding kick, synth loop", bpm: 134, wave: "996534489975454699965442" },
  "electronic-dnb": { line: "Fast breaks, deep bass", bpm: 174, wave: "996255765699887765655683" },
  "electronic-trance": { line: "Long build, bright synths", bpm: 138, wave: "566898356799865679976572" },
  "electronic-dubstep": { line: "Growling bass, big drop", bpm: 140, wave: "957855793754687559458342" },
};
const SCENES: Readonly<Record<string, string>> = { rap: "block", pop: "pop", rock: "rock", rnb: "diner", country: "country", latin: "rooftop", afro: "market", kpop: "dance", desi: "wedding", reggae: "beach", arabic: "desert", electronic: "warehouse" };
/** (a picture with no clip of its own stays a picture) */
const STILL = new Set(["laundromat"]);
export function beatOf(genre: string, style: string): Beat & { scene: string; moves: boolean } {
  const b = BEATS[`${genre}-${style}`], scene = b?.scene || SCENES[genre] || "block";
  return { line: b?.line || "", bpm: b?.bpm || 0, wave: b?.wave || "", scene, moves: !STILL.has(scene) };
}
