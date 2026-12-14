/* A TOLD STORY DRESSES EACH PERSON ONCE (2026-12-12).
 *
 * A told horror film made through the customer door — six scenes, one stock actor and a monster: he woke in bed in a dark
 * T-shirt; seconds later, in the same bedroom, he wore his portrait's suit jacket and white shirt (and held a torch nobody
 * had written); in the hallway a black button shirt; at the end the suit again. And in two of the six he was another man —
 * older and heavier-bearded in one, clean-shaven in the last.
 *
 * Why: a scene's picture is drawn from the scene's own words and the person's portrait. The words never said what he wore,
 * so each picture chose — the portrait's clothes ("the same … clothing", CAST_LOCK) or what the moment suggested (a bed: a
 * T-shirt). Nothing held ONE outfit across the film, the way an acted film's wardrobe line does (acted-grammar.ts →
 * wearsExactly). And nothing said in words that the FACE is the portrait's — its age, its hair, its beard.
 *
 * So, decided ONCE per film for each person and said as a fixed sentence in every picture they are in:
 *   1. the story's own words dress them — the writer's ONE outfit at the end of their "cast" entry ("…, wearing a white
 *      shirt and grey trousers": natural-lines.ts → WARDROBE_FIXED, which a told picture never read), or a scene's own
 *      ("MARA in her nurse's scrubs") → that, in every scene, word for word;
 *   2. else they are in bed or asleep at night → plain nightclothes, the same ones, until the story's words name the day;
 *   3. else → exactly the clothes of their portrait.
 * A story that says they CHANGE ("pulls on a raincoat", "now in a hospital gown") is dressed so from that scene on.
 * Decided by rule, from the whole story, so a scene drawn alone (a re-roll) is dressed as the rest were.
 *
 * General by design: no story's words are known here — only garments, a bed, the night and the day.
 * Pure: shared by the server (narrated-story.server.ts → narratedSceneSeeds) and tests/story-wardrobe.test.ts. */
import { nameWords } from "./narrated-core.ts";

/** What one person wears in one scene, and why. `over`: worn OVER the portrait's clothes (a coat, an apron). */
export type Worn = { worn: string; from: "story" | "night" | "portrait" | "table"; over?: boolean };

/** THE WORKING CLOTHES OF A ROLE, when the writer gave the person none (2026-12-14, live bd93e975: "cast": [] came back, and the
 *  night porter was drawn in his portrait's plaid). Only the idea's OWN lead role: its first five words ("A night porter at…",
 *  "Sam, a night guard…") or "as a …" — never a role somebody else in it has ("waits for the doctor", "calls the police"). */
const ROLE_OUTFITS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bporters?\b/i, "a navy short-sleeved porter tunic with an ID badge on a lanyard, navy work trousers and black work shoes"],
  [/\bnurses?\b/i, "navy short-sleeved nurse's scrubs, an ID badge on a lanyard and white clogs"],
  [/\b(?:doctors?|surgeons?|physicians?)\b/i, "a white long-sleeved doctor's coat over light blue scrubs, an ID badge and a stethoscope around the neck"],
  [/\bparamedics?\b/i, "a dark green long-sleeved paramedic uniform with reflective stripes and black boots"],
  [/\b(?:security guards?|guards?|night ?watchm[ae]n|watchm[ae]n)\b/i, "a black long-sleeved security uniform shirt with epaulettes, black trousers, a duty belt and black boots"],
  [/\b(?:police ?(?:man|woman|officers?)|policem[ae]n|policewom[ae]n|cops?|patrol officers?|deputy|deputies|sheriffs?)\b/i, "a navy long-sleeved police uniform shirt with a silver badge, navy trousers, a duty belt and black boots"],
  [/\b(?:chefs?|cooks?)\b/i, "a white double-breasted long-sleeved chef's jacket, black-and-white check trousers and a white apron"],
  [/\bmechanics?\b/i, "grey long-sleeved mechanic's coveralls with oil stains and black work boots"],
  [/\bsoldiers?\b/i, "a green camouflage long-sleeved army uniform, a tan belt and brown combat boots"],
  [/\b(?:priests?|vicars?|pastors?|chaplains?)\b/i, "a black long-sleeved clerical shirt with a white collar, black trousers and black shoes"],
  [/\b(?:cleaners?|janitors?|custodians?)\b/i, "a grey short-sleeved janitor's uniform shirt, grey work trousers and black work shoes"],
  [/\b(?:firefighters?|firem[ae]n)\b/i, "a tan firefighter's turnout coat and trousers with yellow reflective stripes and black boots"],
  [/\bfarmers?\b/i, "a faded blue long-sleeved denim work shirt, brown canvas overalls and muddy rubber boots"],
  [/\bteachers?\b/i, "a pale blue long-sleeved button-down shirt, grey trousers and brown leather shoes"],
  [/\bpilots?\b/i, "a white short-sleeved pilot's shirt with black-and-gold epaulettes, black trousers and black shoes"],
  [/\b(?:waiters?|waitress(?:es)?|bartenders?)\b/i, "a white long-sleeved shirt, a black waistcoat, black trousers and a black apron"],
  // (…and the jobs a story gives most often — live 2026-12-14, the Mystery's village postman drawn in his portrait's plaid)
  [/\b(?:postm[ae]n|postwom[ae]n|mail ?carriers?|mailm[ae]n|letter carriers?|post(?:al)? workers?)\b/i, "a light blue short-sleeved work shirt, navy trousers, black shoes and a brown leather mail satchel over one shoulder"],
  [/\b(?:couriers?|delivery (?:drivers?|m[ae]n|riders?|guys?)|parcel drivers?)\b/i, "a dark grey short-sleeved courier polo shirt, dark grey work trousers, black trainers and a black shoulder bag"],
  [/\blibrarians?\b/i, "a beige cardigan over a white collared shirt, brown corduroy trousers and brown leather shoes"],
  [/\b(?:shopkeepers?|shop ?assistants?|store clerks?|clerks?|cashiers?|grocers?)\b/i, "a dark green long-sleeved shirt under a plain tan shop apron, dark trousers and black shoes"],
  [/\b(?:detectives?|inspectors?)\b/i, "a grey wool overcoat over a white shirt and dark tie, charcoal trousers and black leather shoes"],
  [/\b(?:fisherm[ae]n|fishers?|trawlerm[ae]n)\b/i, "a yellow waterproof fishing jacket over a navy knit jumper, dark waterproof trousers and black rubber boots"],
  [/\bminers?\b/i, "dark blue long-sleeved work coveralls with reflective stripes, a hard hat with a headlamp and black steel-toe boots"],
  [/\blifeguards?\b/i, "a red short-sleeved lifeguard shirt with white lettering-free stripes, red shorts and a whistle on a cord"],
  [/\bbakers?\b/i, "a white short-sleeved baker's shirt, a white apron dusted with flour and checked trousers"],
  [/\bbutchers?\b/i, "a white long-sleeved butcher's coat under a navy-and-white striped apron, dark trousers and black boots"],
  [/\bbarbers?\b/i, "a black short-sleeved barber's tunic, dark jeans and black shoes"],
  [/\b(?:taxi ?drivers?|cab ?drivers?|cabbies|cabby|bus ?drivers?|chauffeurs?)\b/i, "a light blue long-sleeved driver's shirt, a navy tie, navy trousers and black shoes"],
  [/\b(?:flight attendants?|stewards?|stewardess(?:es)?|cabin crew)\b/i, "a navy fitted flight attendant's uniform jacket with a silk scarf at the neck, matching navy skirt or trousers and black shoes"],
  [/\b(?:scientists?|researchers?|lab technicians?|chemists?)\b/i, "a white long-sleeved lab coat over a grey shirt, dark trousers and safety glasses"],
  [/\bjudges?\b/i, "a black judge's robe over a white shirt, dark trousers and black shoes"],
  [/\b(?:lawyers?|attorneys?|solicitors?|barristers?)\b/i, "a charcoal two-piece suit, a white shirt, a dark tie and black leather shoes"],
  [/\b(?:reporters?|journalists?)\b/i, "a navy blazer over a light blue open-collared shirt, grey trousers and brown shoes"],
  [/\bphotographers?\b/i, "a dark olive field jacket over a black tee, dark jeans and boots, a camera on a strap"],
  [/\b(?:coach(?:es)?|referees?|umpires?)\b/i, "a black-and-white striped short-sleeved referee shirt, black trousers and black trainers"],
  [/\bmonks?\b/i, "a plain brown hooded monk's habit tied with a rope belt and sandals"],
  [/\bnuns?\b/i, "a black nun's habit with a white-edged veil and black shoes"],
];
/** THE JOB OF ONE PERSON, as the story's own words give it (live 2026-12-14, the Mystery: Daniel was the village postman,
 *  MEI was not — and with two people picked the idea's lead role could not be given to either): "Daniel, the village
 *  postman", "the postman Daniel", "Daniel works as a postman". The working clothes of that job from the table, or null. */
export function roleFor(name: string | null | undefined, texts: ReadonlyArray<string | null | undefined>): { role: string; worn: string } | null {
  const n = String(name || "").trim();
  if (!n) return null;
  const esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const s = texts.map((t) => String(t || "")).join(" \n ").replace(/[ \t]+/g, " ");
  const windows: string[] = [];
  for (const m of s.matchAll(new RegExp("\\b" + esc + "\\b\\s*(?:,|—|–|\\(|-)\\s*(?:the|a|an|our|their|this)\\s+([^,.;:)\\n]{0,48})", "gi"))) windows.push(m[1]);
  for (const m of s.matchAll(new RegExp("\\b" + esc + "\\b\\s+(?:is|was|works as|worked as|has been)\\s+(?:a|an|the)\\s+([^,.;:\\n]{0,48})", "gi"))) windows.push(m[1]);
  for (const m of s.matchAll(new RegExp("\\b(?:the|a|an)\\s+((?:[\\p{L}-]+\\s+){0,2}[\\p{L}-]+)\\s*,?\\s+" + esc + "\\b", "giu"))) windows.push(m[1]);
  for (const w of windows) {
    const head = w.split(/\s+/).slice(0, 5).join(" ");
    for (const [re, worn] of ROLE_OUTFITS) { const m = re.exec(head); if (m) return { role: m[0].toLowerCase(), worn }; }
  }
  return null;
}
export function roleOutfit(idea: string | null | undefined): { role: string; worn: string } | null {
  const s = String(idea || "").replace(/\s+/g, " ").trim();
  const lead = s.split(" ").slice(0, 5).join(" ");
  // (a job is its words up to the first that joins it to the rest: "a dog groomer AND the dogs…")
  const jobWords = (w: string | undefined): string => String(w || "").split(/\s+\b(?:and|but|or|who|whose|at|in|on|for|when|while|with|until|the|a|an|is|was|has|had)\b/i)[0].trim();
  const asA = jobWords(/\b(?:works? as|working as|job as|as)\s+(?:a|an)\s+((?:[a-z-]+\s+){0,2}[a-z-]+)/i.exec(s)?.[1]);
  for (const [re, worn] of ROLE_OUTFITS) { const m = re.exec(lead) || re.exec(asA); if (m) return { role: m[0].toLowerCase(), worn }; }
  // ("uniform for <role>": a job the table does not know, said as one)
  const job = jobWords(/\b(?:works? as|working as|job as)\s+(?:a|an)\s+((?:[a-z-]+\s+){0,2}[a-z-]+)/i.exec(s)?.[1]);
  return job ? { role: job.toLowerCase(), worn: `the plain everyday work uniform of a ${job.toLowerCase()}` } : null;
}

/** …and the IDEA's lead role ("A village postman notices…") when the story's words tie no job to anybody: it is the lead's —
 *  the picked person named first in the scenes' VISUALs. null when the idea leads with no job, or nobody is named. */
export function leadRole(idea: string | null | undefined, names: ReadonlyArray<string>, visuals: ReadonlyArray<string | null | undefined>): { name: string; role: string; worn: string } | null {
  const r = roleOutfit(idea);
  if (!r) return null;
  const all = visuals.map((v) => String(v || "")).join(" \n ");
  const at = names.map((n) => ({ n, k: all.search(new RegExp("\\b" + String(n || "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i")) })).filter((x) => x.n && x.k >= 0).sort((a, b) => a.k - b.k);
  return at.length ? { name: at[0].n, ...r } : null;
}
/** NO REAL ORGANISATION ON ANYBODY (live 2026-12-14, the Mystery: the postman's shirt carried the real postal service's eagle).
 *  Its name is taken out of an outfit or a VISUAL the writer wrote — "a navy USPS uniform shirt" → "a navy postal uniform
 *  shirt" — so nothing asks a picture model for it. The words a name stands for are kept where they say what the thing IS. */
const REAL_ORGS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(?:U\.?\s?S\.?\s?P\.?\s?S\.?|(?:the\s+)?(?:United States|U\.S\.)\s+Postal\s+Service|Royal\s+Mail|Canada\s+Post|Australia\s+Post|Deutsche\s+Post|La\s+Poste|Correos|Poste\s+Italiane|An\s+Post|PostNL|Japan\s+Post)(?:['’]s)?\b/gi, "postal"],
  [/\b(?:FedEx|Fed\s?Ex|UPS|DHL|Amazon\s+Prime|Evri|DPD|TNT|USPS)(?:['’]s)?\b/g, "delivery"],
  [/\b(?:NYPD|LAPD|CPD|LVMPD|Metropolitan\s+Police|Scotland\s+Yard|RCMP|FBI|CIA|DEA|ATF|Interpol|Gendarmerie)(?:['’]s)?\b/g, "police"],
  [/\b(?:FDNY|LAFD)(?:['’]s)?\b/g, "fire"],
  [/\b(?:NHS|Red\s+Cross|Kaiser\s+Permanente|Mayo\s+Clinic)(?:['’]s)?\b/g, "hospital"],
  [/\b(?:Delta\s+Air\s+Lines|United\s+Airlines|American\s+Airlines|British\s+Airways|Lufthansa|Emirates|Qantas|Air\s+France|KLM|Ryanair|easyJet|Southwest\s+Airlines|JetBlue)(?:['’]s)?\b/g, "airline"],
  [/\b(?:Starbucks|McDonald['’]?s|Burger\s+King|KFC|Walmart|Costco|Tesco|Sainsbury['’]?s|Aldi|Lidl|IKEA|Home\s+Depot|7-?Eleven|Uber(?:\s+Eats)?|Lyft|DoorDash|Deliveroo)(?:['’]s)?\b/g, "shop"],
  [/\b(?:Nike|Adidas|Under\s+Armour|Coca-?Cola|Pepsi|Red\s+Bull)(?:['’]s)?\b/g, ""],
];
/** …AND NO ORGANISATION'S KIND ON A GARMENT, from the first draw (live 2026-12-14, the Mystery run 4: "a navy-blue postal-service
 *  short-sleeved shirt" drew a patch on its chest on both goes). The kind next to a garment — postal, post-office, mail, courier,
 *  delivery, airline, hospital, "-service", company — goes, and the garment is a WORK one: "a navy-blue short-sleeved work shirt".
 *  The bag or tool that says the job (a mail satchel) is left. A police, fire or security uniform is left as it is. */
const ORG_KIND = String.raw`(?:postal(?:[- ]service)?|post[- ]office|mail(?:[- ]carrier)?|courier|delivery|airline|hospital|company|corporate|[\p{L}]+-service)`;
const GARMENT_AFTER = new RegExp(String.raw`\b${ORG_KIND}\s+((?:[\p{L}-]+\s+){0,2}?)(?:uniform\s+)?(shirts?|polos?|tunics?|jackets?|tops?|blouses?|shorts|trousers|skirts?|uniforms?|caps?|hats?|vests?)\b`, "giu");
export function genericWorn(worn: string | null | undefined): string {
  const s = String(worn || "");
  return s.replace(GARMENT_AFTER, (_m, mid: string, g: string) => (/^uniforms?$/i.test(g) ? `${mid}work uniform` : /^(?:shirts?|polos?|tunics?|jackets?|tops?|blouses?|vests?)$/i.test(g) ? `${mid}work ${g}` : `${mid}${g}`)).replace(/\bwork\s+work\b/gi, "work").replace(/\s{2,}/g, " ");
}
export function noRealOrgs(text: string | null | undefined): string {
  let s = String(text || "");
  for (const [re, as] of REAL_ORGS) s = s.replace(re, as);
  // (…and the mark itself: "with the eagle", "bearing its crest")
  s = s.replace(/,?\s*\b(?:with|bearing|showing|carrying)\s+(?:the\s+|a\s+|an\s+|its\s+)?(?:[\p{L}-]+\s+){0,2}(?:logos?|emblems?|eagles?|crests?|insignias?|wordmarks?)\b/giu, "").replace(/\ban\s+(?=(?:postal|delivery|police|fire|hospital|airline|shop)\b)/gi, "a ");
  return s.replace(/\b(postal|delivery|police|fire|hospital|airline|shop)\s+\1\b/gi, "$1").replace(/\s{2,}/g, " ").replace(/\s+([,.;:])/g, "$1").trim();
}
/** HOW OLD THEY LOOK, as their look says it — "in her thirties", "middle-aged", "elderly" — or "". */
const AGE_SAID = /\b(?:in (?:his|her|their) (?:early |mid[- ]?|late )?(?:teens|twenties|thirties|forties|fifties|sixties|seventies|eighties)|(?:early |mid[- ]?|late )?(?:twenties|thirties|forties|fifties|sixties|seventies)|middle-aged|elderly|teenage|(?:aged?|about) \d{2}|\d{2}-year-old)\b/i;
export const ageOf = (look: string | null | undefined): string => AGE_SAID.exec(String(look || ""))?.[0] || "";
/** …AS A NUMBER OF YEARS, the middle of what is said — "in her mid twenties" 25, "early thirties" 32, "middle-aged" 50 — or
 *  null. The story's ONE age for a person (live 2026-12-14, the library Mystery: MEI read about forty CLOSE, about twenty in the
 *  next two scenes, and the cast check passed all three): the cast check's age read is held to it, ±8 years. */
const DECADE: Record<string, number> = { teens: 10, twenties: 20, thirties: 30, forties: 40, fifties: 50, sixties: 60, seventies: 70, eighties: 80 };
export function ageYears(said: string | null | undefined): number | null {
  const s = String(said || "").toLowerCase();
  const n = /\b(\d{2})\b/.exec(s);
  if (n) return Number(n[1]);
  if (/middle-aged/.test(s)) return 50;
  if (/elderly/.test(s)) return 75;
  if (/teenage/.test(s)) return 16;
  const d = /(early |mid[- ]?|late )?(teens|twenties|thirties|forties|fifties|sixties|seventies|eighties)/.exec(s);
  if (!d) return null;
  const base = DECADE[d[2]];
  if (d[2] === "teens") return /early/.test(d[1] || "") ? 14 : /late/.test(d[1] || "") ? 18 : 16;
  return base + (/early/.test(d[1] || "") ? 2 : /late/.test(d[1] || "") ? 8 : 5);
}
/** How far a drawn age may stray from the story's one age before the person is not them. */
export const AGE_BAND = 8;
/** …said of them in every picture (live 2026-12-14, the Mystery: MEI read about twenty far off in one scene, forty in the next). */
export function ageHeld(name: string, age: string): string {
  const n = tidy(name), a = tidy(age);
  return n && a ? n + " is " + (/^(?:in |middle-aged|elderly|teenage)/i.test(a) ? a : a + " in age") + " in this picture as in every other — near or far, small or large in the frame, never drawn younger or older." : "";
}
/** The nightclothes of a story set today, and of one whose world is its own (film-genres.ts → ownWorld). One fixed
 *  description each: the same words in every scene are what keep the same garment. */
export const NIGHTCLOTHES = "plain pyjamas — a grey long-sleeved cotton top and dark blue cotton trousers";
export const NIGHTCLOTHES_OWN_WORLD = "a plain long off-white linen nightshirt";

// (a whole outfit, or the one garment the words name)
const FULL = String.raw`uniforms?|scrubs|pyjamas|pajamas|nightgowns?|nightdress(?:es)?|nightshirts?|dress(?:es)?|sundress(?:es)?|gowns?|suits?|tuxedos?|robes?|bathrobes?|armou?r|overalls|coveralls|dungarees|jumpsuits?|wetsuits?|spacesuits?|swimsuits?|costumes?|tracksuits?|kimonos?|saris?|cassocks?|tunics?|onesies?|fatigues|leotards?|shirts?|t-shirts?|tees?|blouses?|sweaters?|jumpers?|hoodies?|sweatshirts?|cardigans?|jerseys?|jeans|trousers|pants|slacks|skirts?|shorts|leggings|waistcoats?|vests?`;
// (worn over whatever else they wear)
const OVER = String.raw`coats?|overcoats?|raincoats?|trench ?coats?|jackets?|aprons?|cloaks?|capes?|parkas?|anoraks?|ponchos?|shawls?`;
const GARMENT = new RegExp(`^(?:${FULL}|${OVER})$`, "i");
const OVER_ONLY = new RegExp(`^(?:${OVER})$`, "i");
const NIGHTWEAR = /^(?:pyjamas|pajamas|nightgowns?|nightdress(?:es)?|nightshirts?|bathrobes?|onesies?)$/i;
/** How the words dress somebody: a state ("wearing", "in her …") or a CHANGE ("pulls on", "now in"). */
const TRIGGER = /\b(now wearing|now dressed in|now in|has changed into|changed into|changes into|puts on|pulls on|slips into|slips on|wearing|wears|dressed in|clad in|still in|in)\s+/gi;
const CHANGES = /^(?:now |has changed|changed|changes|puts|pulls|slips)/i;
const DETERMINER = /^(?:a|an|his|her|their|its)$/i;
/** A word that ends a garment's description before it began: "in a room WHERE a coat hangs" names no outfit. */
const NOT_A_MODIFIER = /^(?:where|with|of|on|at|by|and|or|that|which|who|is|was|are|to|from|near|beside|behind|under|over|into|as|while|when|then|the|a|an|his|her|their|for|but|not|no)$/i;
/** After the garment: it is only where something is ("his coat POCKET", "her dress SHOP"). */
const PART_OF_IT = /^(?:pockets?|closet|rack|hooks?|hangers?|shop|store|bag|box|drawer|rehearsal|code|size|sense)$/i;
const NEGATED = /\b(?:not|no longer|never|without|out of|isn['’]t|wasn['’]t)\s*$/i;
const word = (t: string): string => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const endsClause = (t: string): boolean => /[,;:.!?—–)]$/.test(t);
const tidy = (s: string | null | undefined): string => String(s || "").replace(/["“”]/g, "").replace(/\s+/g, " ").replace(/[\s.;,]+$/, "").trim();
const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Reads "(a|his|…) (up to four describing words) GARMENT" off the front of `tokens`. */
function garmentAt(tokens: string[], needDeterminer: boolean): { words: string[]; last: string; next: number } | null {
  let k = 0;
  const out: string[] = [];
  if (tokens[k] && DETERMINER.test(tokens[k])) out.push(tokens[k++]);
  else if (needDeterminer) return null;
  for (let mods = 0; k < tokens.length && mods <= 4; k++, mods++) {
    const w = word(tokens[k]);
    if (!w) return null;
    if (GARMENT.test(w)) {
      if (!endsClause(tokens[k]) && tokens[k + 1] && PART_OF_IT.test(word(tokens[k + 1]))) return null;
      return { words: [...out, w], last: w, next: endsClause(tokens[k]) ? -1 : k + 1 };
    }
    if (NOT_A_MODIFIER.test(w) || endsClause(tokens[k]) || !/^[\p{L}\p{N}'’-]+$/u.test(w)) return null;
    out.push(w);
  }
  return null;
}

/** WHAT THESE WORDS SAY {name} WEARS — null when they say nothing. Only what follows the name in its own sentence, with
 *  nobody else named in between ("OMAR, in his grey overalls, …"; never "the figure in a black coat watches OMAR"). */
export function wornSaid(words: string | null | undefined, name: string, others: ReadonlyArray<string> = []): { worn: string; change: boolean; over: boolean; night: boolean } | null {
  const names = nameWords((name || "").trim());
  if (!names.length) return null;
  const mine = new RegExp(`(^|[^\\p{L}\\p{N}])(?:${names.map(esc).join("|")})(?![\\p{L}\\p{N}])`, "gu");
  const theirs = others.flatMap((o) => nameWords((o || "").trim())).filter((w) => !names.includes(w));
  const other = theirs.length ? new RegExp(`(^|[^\\p{L}\\p{N}])(?:${theirs.map(esc).join("|")})(?![\\p{L}\\p{N}])`, "u") : null;
  for (const sentence of String(words || "").replace(/\s+/g, " ").split(/(?<=[.!?;])\s+/)) {
    for (const m of sentence.matchAll(mine)) {
      const after = sentence.slice((m.index || 0) + m[0].length);
      if (/^['’]s?(?![\p{L}\p{N}])/u.test(after)) continue; // "OMAR's …": whose something is, not what they wear
      for (const t of after.matchAll(TRIGGER)) {
        const at = t.index || 0;
        if (at > 90) break;
        const between = after.slice(0, at);
        if ((other && other.test(between)) || NEGATED.test(between)) continue;
        const bare = t[1].toLowerCase() === "in";
        const tokens = after.slice(at + t[0].length).split(" ").filter(Boolean).slice(0, 14);
        const got = garmentAt(tokens, bare);
        if (!got) continue;
        const said = [...got.words];
        // ("… and a grey cardigan", "… over a white shirt": one garment more, the same way)
        if (got.next > 0 && /^(?:and|over|with)$/i.test(tokens[got.next] || "")) {
          const more = garmentAt(tokens.slice(got.next + 1), false);
          if (more) said.push(tokens[got.next].toLowerCase(), ...more.words);
        }
        const over = said.filter((w) => GARMENT.test(w)).every((w) => OVER_ONLY.test(w));
        return { worn: said.join(" ").slice(0, 140), change: CHANGES.test(t[1]), over, night: NIGHTWEAR.test(got.last) };
      }
    }
  }
  return null;
}

/** THE WRITER'S ONE OUTFIT, off the end of a "cast" entry's look: "a warm man in his late thirties with a groomed beard,
 *  wearing a white button-down shirt and grey trousers" → "a white button-down shirt and grey trousers". "" when the
 *  entry says none. Carried word for word. */
// (…the LAST "wearing" — 2026-12-14, the coordinator's second "Bed Fourteen": a writer that copies the picked person's look,
//  clothes and all, and then dresses them for the story wrote two, and the FIRST — the portrait's plaid — was carried)
export function entryWorn(look: string | null | undefined): string {
  const s = String(look || "").replace(/\s+/g, " ").trim();
  let at = -1;
  for (const m of s.matchAll(/\b(?:wearing|dressed in|wears)\s+/gi)) at = (m.index ?? 0) + m[0].length;
  if (at < 0) return "";
  const m = /^([^.;]{3,200}?)\s*[.;]?\s*$/.exec(s.slice(at));
  return m ? tidy(m[1]).slice(0, 140) : "";
}
/** A picked person's look WITHOUT its clothes, as a told story's writer is handed it: the face, hair and build are theirs;
 *  what they wear is the story's (TOLD_WARDROBE). "…with a full beard, wearing a plaid flannel shirt and a cap" → "…with a
 *  full beard". */
export const lookWithoutWear = (look: string | null | undefined): string =>
  String(look || "").replace(/\s+/g, " ").replace(/,?\s*\b(?:wearing|dressed in|clad in)\b[^.;]*/gi, "").replace(/\s+([,.;])/g, "$1").trim();

/** ONE MORE GO FOR A LIKENESS (2026-12-14, live c232e22f, the Motel story: scene 3 failed its three goes on Daniel's likeness —
 *  no cap — and the best of them was kept with it). Said FIRST, before the scene's own words, which are drawn again as they were:
 *  nothing new in the story, only who these people are. `who`: each missed person's name and their reference image's number. */
export function likenessFirst(who: ReadonlyArray<{ name: string; ref: number }>): string {
  const list = who.filter((w) => tidy(w.name) && w.ref >= 1).map((w) => `${tidy(w.name)} is EXACTLY the person in reference image ${w.ref}`);
  return list.length ? `FIRST, ABOVE ALL: ${list.join("; ")} — the same face, age, build, skin, hair and hairline, the same beard, and the same cap or hat (or none) as in that image, seen as clearly as the scene allows. Everything else is drawn as these words say. ` : "";
}

/** A LOOK THAT IS NO LOOK (2026-12-14, live c232e22f: "Daniel, Daniel, the brand's own presenter character, wearing…"). A
 *  person forged with no description is stored as "<name>, the brand's own presenter character" (api.character.tsx) — a
 *  line for the Presenters page, never a look: it is never sent to a writer or a picture. "" when that is all there is;
 *  a look that starts with the person's own name has the name taken off (it is said once, in front of it). */
export const PLACEHOLDER_LOOK = /,?\s*\bthe brand['’]s own presenter character\b\.?/gi;
export function realLook(name: string, look: string | null | undefined): string {
  const n = tidy(name);
  let s = String(look || "").replace(PLACEHOLDER_LOOK, "").replace(/\s+/g, " ").trim();
  if (n && s.toLowerCase().startsWith(n.toLowerCase())) s = s.slice(n.length).replace(/^[\s,:;—–-]+/, "");
  return s.replace(/^[\s,.;]+|[\s,;]+$/g, "");
}
/** WHAT A PORTRAIT SHOWS OF A PERSON, asked once when their stored look is no look (realLook ""): the reader answers in
 *  one line of fixed features — the clothes are the story's, so only what is on their head is said of what they wear. */
// (what is on their head is said EXACTLY, after a marker, in the reader's own words — 2026-12-14: Daniel's is a trucker cap with a
//  cream front panel and a dark mesh back that sits high, read as "a bald head" by one reader and defaulted to "a black baseball cap"
//  by another; the cap line and the cast check use this text as it is: headwearOf)
export const PORTRAIT_LOOK_ASK = "This is a portrait of one person. Describe ONLY what stays the same about them, in ONE line of at most 45 words, in this order: apparent age, build (lean, average, heavyset), skin tone, hair (colour, length and style, or bald or shaved), beard or moustache (or clean-shaven), glasses if any. Then end the line with \" — on their head: \" and EXACTLY what is on their head in this picture: its kind (baseball cap, trucker cap, beanie, hat…) and the colour of each part you can see (front, back, brim, any patch) — or \"nothing\". A cap that sits high on the head, or whose front is pale, is still a cap: never call a capped head bald or shaved. Start with \"a man\" or \"a woman\" or \"a person\". Say NOTHING of their other clothes, the background, the light or the mood. Reply with ONLY that line.";
export function takePortraitLook(raw: string | null | undefined): string {
  const s = String(raw || "").replace(/^["'\s]+|["'\s]+$/g, "").replace(/\s+/g, " ").trim()
    // (the marker kept as one plain clause; "nothing" on their head is no clause at all)
    .replace(/\s*[—–-]+\s*on (?:their|his|her) head:\s*(?:nothing|none|bare|no (?:cap|hat|headwear))\b[^]*$/i, "")
    .replace(/\s*[—–-]+\s*on (?:their|his|her) head:\s*/i, ", on their head: ");
  return /^(?:a|an)\s+(?:man|woman|person|boy|girl|young|old|older|middle-aged|teenage)\b/i.test(s) && s.length >= 12 ? s.slice(0, 260).replace(/[.\s]+$/, "") : "";
}

/** A PICKED PERSON'S CAST ENTRY IN A TOLD STORY IS THEIR OWN LOOK (2026-12-14, live 784e8199: the writer returned "Daniel, a man
 *  in his forties with a lean weathered face, short grey-flecked hair and a tired stoop, wearing a navy…" for a heavyset bearded
 *  man in a cap — the pictures held, the portrait was passed, but every engine that reads the cast's words read the invention).
 *  Their look as it was picked, without its clothes (lookWithoutWear) but with what is on their head, then ONLY the writer's
 *  outfit (entryWorn of what it wrote). `look`: the picked look; `written`: the writer's entry for them. */
const HEADWEAR = /\b(?:cap|caps|hat|beanie|beret|bandana|headscarf|head ?wrap|hijab|turban|kufi|durag|hood up)\b/i;
export function toldCastEntry(name: string, look: string | null | undefined, written: string | null | undefined): string {
  const said = realLook(name, look).replace(/[.;]+$/, "");
  const own = lookWithoutWear(said).replace(/[.;,]+$/, "") || said;
  const head = own === said ? "" : (entryWorn(said).split(/,|;|\band\b|\bwith\b/i).map((x) => x.trim()).find((x) => HEADWEAR.test(x)) || "");
  const worn = entryWorn(written);
  return `${tidy(name)}${own ? `, ${own}` : ""}${head && !HEADWEAR.test(own) ? `, in ${head.replace(/^(?:his|her|their)\s+/i, "a ")}` : ""}${worn ? `, wearing ${worn}` : ""}`;
}

/** In bed, by words that leave no doubt — and asleep or waking, which is a bed only at night. */
const IN_BED = /\b(?:in (?:(?:his|her|their|the|a) )?(?:own )?bed|under the (?:covers|blankets?|duvet|sheets|quilt|bedclothes)|bedcovers|(?:on|against|into) (?:his|her|their|the) pillows?)\b/i;
const ASLEEP = /\b(?:asleep|sleeping|sleeps|wakes?|woken|awakens?|awoken|jolts? awake|startles? awake)\b/i;
/** …but not a bed or a sleep that is no nightclothes: a ward, a nap, a seat, a camp. */
const NOT_NIGHTCLOTHES = /\b(?:hospital|ward|gurney|stretcher|clinic|infirmary|naps?|napping|dozes?|dozing|sofa|couch|armchair|sleeping bag|tent|hammock|bunk|barracks|trench|at (?:his|her|their|the|a) desk|at the wheel|back ?seat|on the (?:bus|train|plane))\b/i;
/** THE WORDS ABOUT {name} ONLY (2026-12-14, Horror "The Sheets Are Warm": the porter stood at a hospital bed with THE KEEPER
 *  "under the sheets" in it — the bed was read as his, and scene 2 dressed him in NIGHTCLOTHES, a grey long-sleeved top and
 *  dark trousers, between two scenes in his uniform). A sentence that names somebody else, or a someone/something, and not
 *  {name} is not about {name}. Unset name: every sentence. */
const SOMEONE_ELSE = /\b(?:someone|somebody|something|a figure|the figure|a shape|the shape|a body|the body|a stranger|the stranger)\b/i;
export function wordsAbout(words: string | null | undefined, name = "", others: ReadonlyArray<string> = []): string {
  const w = String(words || "");
  const n = String(name || "").trim();
  if (!n) return w;
  const has = (s: string, who: string): boolean => !!who.trim() && new RegExp(`\\b${esc(who.trim())}\\b`, "i").test(s);
  return w.split(/(?<=[.!?])\s+/).filter((s) => has(s, n) || !(others.some((o) => has(s, o)) || SOMEONE_ELSE.test(s))).join(" ");
}
/** Is {name} in bed for the night in these words? `night`: the scene is at night (story-picture.ts → storyNight). */
/* …ONLY WHEN THEY ARE THE ONE IN IT (2026-12-14, the coordinator's second "Bed Fourteen": "Daniel kneels at the fourth bed…
 * beneath the lifted blanket his own face stares back… sleeping in the warm sheets" dressed the KNEELING Daniel in
 * nightclothes). A sentence whose bed is a DOUBLE's — "his own face", "himself lying there", his twin — or where they are
 * upright beside it (kneeling, standing, lifting the blanket) and not getting into it, does not put them in bed. */
const A_DOUBLE = /\b(?:his|her|their) own (?:face|body|eyes|double|reflection|sleeping)\b|\b(?:himself|herself|themselves)\b|\b(?:his|her|their) (?:double|twin|doppelg[aä]nger|copy)\b|\banother (?:him|her|of (?:him|her))\b/i;
const UPRIGHT_BY = /\b(?:kneel(?:s|ing)?|knelt|stand(?:s|ing)?|stood|walk(?:s|ing)?|crouch(?:es|ing)?|lift(?:s|ing)?|pulls? (?:back|down)|peel(?:s|ing)? back|lean(?:s|ing)? over|bend(?:s|ing)? over|peer(?:s|ing)?|reach(?:es|ing)?)\b/i;
const INTO_BED = /\b(?:lies down|lays down|lie down|climbs? (?:in|into)|gets? (?:in|into) (?:the |his |her )?bed|crawls? (?:in|into)|falls? asleep|drifts? off)\b/i;
export function abedIn(words: string | null | undefined, night = false, name = "", others: ReadonlyArray<string> = []): boolean {
  const w = wordsAbout(words, name, others).split(/(?<=[.!?])\s+/).filter((s) => !A_DOUBLE.test(s) && !(UPRIGHT_BY.test(s) && !INTO_BED.test(s))).join(" ");
  if (NOT_NIGHTCLOTHES.test(w)) return false;
  return IN_BED.test(w) || (night && ASLEEP.test(w));
}
/** The story's words name the DAY: the night, and its nightclothes, are over. (Asked only of a scene that is not at
 *  night — "three in the morning" is the night: story-picture.ts → storyNight.) */
export const DAY_NAMED = /\b(?:morning|sunrise|daylight|sunlight|sunlit|sunny|noon|midday|afternoon|by day|next day|following day|(?:days?|weeks?|months?|years?) (?:later|after)|breakfast|lunch)\b/i;

/** WHAT {name} WEARS IN EACH SCENE OF THE STORY — one entry a scene, null where they are not in it. `scenes`: every scene
 *  of the story in its order — its words (the picture's, then the narration's), whether {name} is in its picture, and
 *  whether it is at night. `others`: everybody else the story names. `entry`: the outfit their "cast" entry gives them
 *  (entryWorn) — the story's own dress from its first scene. */
export function storyWardrobe(o: { name: string; scenes: ReadonlyArray<{ words: string; in: boolean; night?: boolean }>; others?: ReadonlyArray<string>; ownWorld?: boolean; entry?: string | null; /** a role's working clothes, when the writer gave none — roleOutfit */ table?: string | null }): Array<Worn | null> {
  // (no real organisation's name in what they wear — noRealOrgs, live 2026-12-14)
  o = { ...o, entry: o.entry ? genericWorn(noRealOrgs(o.entry)) : o.entry };
  const PORTRAIT: Worn = tidy(o.entry) ? { worn: tidy(o.entry).slice(0, 140), from: "story" } : tidy(o.table) ? { worn: tidy(o.table).slice(0, 140), from: "table" } : { worn: "", from: "portrait" };
  const nightclothes: Worn = { worn: o.ownWorld ? NIGHTCLOTHES_OWN_WORLD : NIGHTCLOTHES, from: "night" };
  let base: Worn = PORTRAIT;
  // (the writer's ONE exact outfit, off the cast entry, is the line in every scene: a scene that only re-words it — "in his
  //  uniform" — is not a new outfit; only a CHANGE the words show is. 2026-12-14, TOLD_WARDROBE)
  const fixed = PORTRAIT.from === "story" || PORTRAIT.from === "table";
  let night: Worn | null = null; // on while it is their night
  const out: Array<Worn | null> = [];
  o.scenes.forEach((s, i) => {
    const day = !s.night && DAY_NAMED.test(s.words || "");
    if (!s.in) { if (day) night = null; out.push(null); return; }
    const said = wornSaid(s.words, o.name, o.others || []);
    const same = (w: Worn | null): boolean => !!said && !!w && w.worn.toLowerCase() === said.worn.toLowerCase();
    if (said && said.night) night = same(night) ? night : { worn: said.worn, from: "story" };
    else if (said) {
      if (!same(base) && !(fixed && !said.change)) {
        const next: Worn = { worn: said.worn, from: "story", ...(said.over ? { over: true } : {}) };
        // (the story's own dress, first said in a later scene and not as a change, is what they wore all along —
        //  wherever they were dressed from their portrait)
        if (base.from === "portrait" && !said.change) for (let k = 0; k < i; k++) if (out[k] && out[k]!.from === "portrait") out[k] = next;
        base = next;
      }
      night = null;
    } else if (abedIn(s.words, !!s.night, o.name, o.others || [])) night = night || nightclothes;
    else if (day) night = null;
    out.push(night || base);
  });
  return out;
}

/** THE WARDROBE SENTENCE of one person in one scene's picture. `ref`: which reference image is their portrait (1-based). */
/** A BADGE CARRIES NO NAME (live 2026-12-14, the motel: Daniel's badge was printed "Daniel"). Said in a picture where anybody's
 *  outfit has a badge, a name tag, a lanyard or an ID: blank, or a small plain logo — never a name, never a cast member's. */
const BADGE_WORN = /\b(?:badges?|name ?tags?|lanyards?|ID cards?|IDs?|name plates?)\b/i;
export function badgeNote(worn: ReadonlyArray<string | null | undefined>, names: ReadonlyArray<string>): string {
  if (!worn.some((w) => BADGE_WORN.test(String(w || "")))) return "";
  const who = names.map((n) => String(n || "").trim()).filter(Boolean);
  return "Every badge, name tag or ID card is drawn BLANK or with a small plain logo — no name and no words on it" + (who.length ? ", never \"" + who.join("\" or \"") + "\"" : "") + ".";
}
/** THE LEGS ARE SAID (live 2026-12-14, the motel: khaki trousers in one scene, dark in the others — the outfit named only a
 *  shirt). An outfit from the story or the table that names a top and nothing for the legs gets plain dark trousers, the
 *  same in every scene; a whole garment (a dress, a uniform, coveralls, a robe, a habit) and the night's clothes are left. */
const LEGS = /\b(?:trousers|pants|jeans|slacks|shorts|skirts?|leggings|chinos|joggers|sweatpants|overalls|coveralls|dungarees|jumpsuits?|dress(?:es)?|gowns?|robes?|habits?|scrubs|uniforms?(?!\s+(?:shirt|tunic|top|polo|jacket|blouse|sweater|jumper|vest))|suits?|kilts?|saris?|kimonos?|cassocks?|onesies?|pyjamas|pajamas|nightgowns?|nightshirts?|wetsuits?|habit|tracksuits?)\b/i;
export const withLegs = (worn: string): string => (!tidy(worn) || LEGS.test(worn) ? worn : tidy(worn) + ", with plain dark trousers");
export function wornLine(name: string, w: Worn | null | undefined, ref: number): string {
  const n = tidy(name);
  if (!n || !w || !(ref >= 1)) return "";
  const same = "the same garments in the same colours in every scene of this story, never a different top";
  if (w.from === "portrait" || !tidy(w.worn)) return `${n} wears exactly the clothes of reference image ${ref} — ${same}.`;
  if (w.over) return `${n} wears ${tidy(w.worn).slice(0, 140)} over exactly the clothes of reference image ${ref} — ${same}.`;
  // (in bed: the face, hair and beard only — never a cap in bed; dressed by the story: the head stays theirs, cap and all)
  const head = w.from === "night" ? "face, hair and beard only" : "face, hair, beard and cap or hat (or none)";
  const outfit = withLegs(tidy(w.worn)).length <= 140 ? withLegs(tidy(w.worn)) : tidy(w.worn).slice(0, 140);
  return `${n} wears exactly this: ${outfit} — ${same}. Reference image ${ref} gives ${n}'s ${head}: its ${w.from === "night" ? "" : "other "}clothes are replaced by these, whatever is said below about clothing.`;
}

/** What a picture model must keep about the characters it is shown (moved here from narrated-story.server.ts, to be read
 *  beside the wardrobe). `dressed`: the people this picture's words dress (wornLine, from the story): the lock's "the same
 *  … clothing" was said AFTER "its other clothes are replaced by these" and won — the coordinator's third live run, 2026-12-14,
 *  reproduced locally: a navy porter tunic said, the portrait's plaid flannel drawn in every scene. */
export const STORY_CAST_LOCK = "CRITICAL: every character taken from a reference image is the EXACT same one here — the same face, body, colours, fur or skin, markings, hair and clothing, and nothing added to what it wears. A creature stays a creature and a cartoon character stays a cartoon character: never made human, never redrawn in another style. A real person stays the exact same individual at the same age. Each keeps its own colours whatever this scene's lighting. Draw ONLY the characters named for this picture — nobody else from the reference images.";
export function castLock(dressed: ReadonlyArray<string> = []): string {
  const who = dressed.map((n) => tidy(n)).filter(Boolean);
  if (!who.length) return STORY_CAST_LOCK;
  const list = who.length > 1 ? `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]}` : who[0];
  return STORY_CAST_LOCK.replace("hair and clothing, and nothing added to what it wears.", `hair and clothing, and nothing added to what it wears — EXCEPT the clothes of ${list}: ${who.length > 1 ? "they wear" : `${list} wears`} the outfit said above for this story INSTEAD of the clothes in ${who.length > 1 ? "their" : "the"} reference picture, which gives the face, hair, beard and the cap or hat they wear in it.`);
}
/** THE FACE IS THE PORTRAIT'S — said of every PERSON drawn from a picture: the age, the hair and the beard are what
 *  drifted (an older, heavier-bearded man in one scene; a clean-shaven one in the last). */
export function faceHeld(name: string, ref: number, hat = ""): string {
  const n = tidy(name);
  // (a cap or hat the person always wears is NAMED: "the same cap or hat (or none)" left it to the picture model, and in a
  //  close-up in a porter's coverall Daniel came out bare-headed — live 1cd3926d, 2026-12-14; the owner's first complaint
  //  that day was a bald Daniel)
  const head = tidy(hat) ? `${tidy(hat)} on ${n}'s head exactly as in reference image ${ref} — never taken off, whatever ${n} wears` : "the same cap or hat (or none)";
  return n && ref >= 1 ? `${n}'s face is exactly the face in reference image ${ref}: the same age, hair and hairline, the same beard at the same length or the same clean-shaven chin, ${head} — never older, younger, balder or more or less bearded.` : "";
}
/** The cap or hat a look says the person wears ("…, in a black baseball cap", "wearing a red beanie and a hoodie") — or "". */
const HAT_SAID = /\b(?:a|an|his|her|their)\s+(?:[a-z-]+\s+){0,3}?(?:baseball cap|cap|hat|beanie|beret|bandana|headscarf|head ?wrap|hijab|turban|kufi|durag)\b/i;
export function headwearOf(look: string | null | undefined): string {
  // (the portrait reader's own words, after its marker, as they are — PORTRAIT_LOOK_ASK)
  const said = /\bon (?:their|his|her) head:\s*([^;.]+)/i.exec(String(look || "").replace(/\s+/g, " "))?.[1]?.replace(/,?\s*wearing\b[^]*$/i, "").trim() || "";
  if (said) return /^(?:nothing|none|bare)\b/i.test(said) ? "" : said;
  const m = HAT_SAID.exec(String(look || "").replace(/\s+/g, " "));
  return m ? m[0].replace(/^(?:his|her|their)\s+/i, "a ") : "";
}

/** NO LIGHT IN A HAND THE WORDS DO NOT PUT ONE IN. A night scene is told its light is "what is really there — a lamp, a
 *  torch, a phone, the moon" (acted-staging.ts → NIGHT_LINE; NIGHT_STYLE_LIGHT names a torch again): read as a list of
 *  props, and a man woken in his bedroom was drawn holding a torch. Said behind them, in a scene whose own words name no
 *  such light. */
export const NIGHT_HANDS = "Those lights are only what may light the place: nobody holds or carries a torch, a lantern, a candle or a phone unless these words put it in their hand.";
const LIGHT_NAMED = /\b(?:torch(?:es|light)?|flashlights?|lanterns?|candles?|phones?|lighters?|match(?:es)?|lamps?)\b/i;
export const nightHands = (words: string | null | undefined, night: boolean): string => (night && !LIGHT_NAMED.test(String(words || "")) ? NIGHT_HANDS : "");
