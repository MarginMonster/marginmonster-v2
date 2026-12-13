/* THE ONE FILMING — WHAT THEY SAY (2026-12-13).
 * The owner on the speaking cameramen: "wildly fucked… not realistic"; on the POV hospital clip, where a woman plainly
 * stands in the corridor and the filmer asks "is someone supposed to be there": "Why in the fuck would that be perceived
 * as real". And of the first fix's examples: "No one is going to say nonono or oh or nope. swears are appropriate or
 * just running. Or other words that would ACTUALLY be said".
 *
 *   SILENT BY DEFAULT  the one filming says nothing unless THE IDEA gives them words or says they speak. A fixed camera
 *                      never has a voice behind it.
 *   THE REACTION       is an ACTION, not a line: the camera flinches, drops, backs off, turns and RUNS — the picture
 *                      shakes, footsteps, breathing, a door slammed.
 *   WHEN THEY SPEAK    ONE utterance at most, short, after the beat it reacts to: a real swear said like a person would
 *                      ("what the fuck", "holy shit", "Jesus Christ"), or what a person in THAT spot says to somebody
 *                      really there ("Mike, get in the car", "get out!"; "who's in my house?" shouted BEFORE anything
 *                      is seen). Never describing, naming or asking about what is on screen; never a stage word.
 * The check here is the last word: a line it refuses is DROPPED, never voiced — and recorded with its reason. */

/** the most words one utterance may have */
export const FILMER_MOST_WORDS = 6;

/** THE IDEA GIVES THEM WORDS — quoted words, or it says they speak. */
export function ideaGivesWords(idea: unknown): boolean {
  const s = String(idea ?? "");
  if (/["“”«»]\s*[^"“”«»]{2,}\s*["“”«»]/.test(s)) return true;
  return /\b(says?|said|saying|shouts?|shouted|shouting|yells?|yelled|yelling|screams?|screamed|screaming|whispers?|whispered|whispering|swears?|swore|swearing|curses?|cursing|calls? out|called out|talks?|talking|narrat\w*|asks?|asked|tells?|told|mutters?|muttered|cries out|cried out|speaks?|spoke|speaking)\b/i.test(s);
}
/** the idea asks for a whisper */
export const ideaWhispers = (idea: unknown): boolean => /\bwhisper/i.test(String(idea ?? ""));

const norm = (s: string): string => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();
/** stage words, never voiced: a gasp, a sigh, "[breathing]" */
const STAGE = /\[[^\]]*\]|\*[^*]*\*|\((?:gasps?|sighs?|breath\w*|pants?|whimpers?|screams?|laughs?)[^)]*\)/gi;
/** whole lines that are noises or stock words nobody says (the owner, 12-13) */
const STOCK = new Set(["oh", "oh no", "oh no no", "oh no no no", "no", "no no", "no no no", "no no no no", "nope", "nope nope", "wait", "wait what", "what", "huh", "whoa", "woah", "ah", "ahh", "uh", "um", "hm", "hmm", "hey", "hello", "hi", "okay", "ok", "what was that", "what is that", "what's that", "what the", "who's there", "who is there", "is someone there", "is anyone there", "anybody there", "anyone there", "gasp", "gasps"]);
const BANNED: Array<[RegExp, string]> = [
  [/\bsupposed to\b/, "asks whether something should be there"],
  [/\bwho'?s there\b|\bwho is there\b/, "asks who is there"],
  [/\b(is|was) (that|this|it|she|he|someone|somebody|anyone|anybody)\b/, "asks about what is on screen"],
  [/\bwhat (is|was) (that|this|it)\b|\bwhat's (that|this)\b/, "asks about what is on screen"],
  [/\b(someone|somebody|anyone|anybody|a (man|woman|girl|boy|kid|child|figure|person|lady|guy))\b/, "names what is on screen"],
  [/\b(there's|there is|look at|do you see|can you see|i see|you see|standing|in the corner|behind (her|him|you|them))\b/, "describes what is on screen"],
  [/^oh\b(?! (my god|god|shit|fuck|christ|jesus|hell))/, "a gasped 'oh'"],
  [/\b(no|nope)\b(?: \b(no|nope)\b)+/, "'no no no'"],
  [/^(nope|wait)\b/, "a stock word"],
  [/\b(guys|subscribe|you won't believe|comment|like this)\b/, "speaks to the audience"],
  [/\b(because|which means|that means|i think it's|it must be)\b/, "explains"],
];
/** slurs are never said — a short list, matched as whole words (swearing itself is fine) */
const SLURS = /\b(n[i1]gg\w*|f[a4]gg?\w*|retard\w*|tranny|sp[i1]c|ch[i1]nk|k[i1]ke|wetback|g[o0]ok)\b/i;

export type FilmerVerdict = { keep: true; text: string } | { keep: false; text: string; reason: string };
/** ONE LINE CHECKED. `seen`: the line comes once the thing is on screen (a question is then never real). */
export function filmerLineCheck(raw: unknown, o: { seen?: boolean } = {}): FilmerVerdict {
  const said = String(raw ?? "").replace(STAGE, " ").replace(/\.{2,}|…/g, " — ").replace(/\s+/g, " ").trim().replace(/^[—–-]\s*|\s*[—–-]$/g, "");
  const text = said.replace(/["“”]/g, "'");
  const n = norm(text);
  if (!n) return { keep: false, text, reason: "no words (a stage noise only)" };
  if (SLURS.test(text)) return { keep: false, text, reason: "a slur" };
  if (STOCK.has(n)) return { keep: false, text, reason: "a stock noise nobody says" };
  const words = n.split(" ").filter(Boolean).length;
  if (words > FILMER_MOST_WORDS) return { keep: false, text, reason: `${words} words (${FILMER_MOST_WORDS} at most)` };
  if (o.seen !== false && /\?/.test(text)) return { keep: false, text, reason: "a question once it is seen" };
  for (const [re, reason] of BANNED) if (re.test(n)) return { keep: false, text, reason };
  return { keep: true, text };
}

export type FilmerDropped = { text: string; reason: string };
/** A TAKE'S LINES CHECKED: none when the idea gives no words; else each checked and the FIRST that passes kept — one
 *  utterance at most. Lines that are not the one filming's (a radio) pass through untouched. */
export function filmerLines<L extends { at: number; text: string; radio?: true }>(lines: L[], o: { allowed: boolean; foundAt?: number }): { kept: L[]; dropped: FilmerDropped[] } {
  const kept: L[] = [], dropped: FilmerDropped[] = [];
  let spoke = false;
  for (const l of lines) {
    if (l.radio) { kept.push(l); continue; }
    if (!o.allowed) { dropped.push({ text: l.text, reason: "the idea gives the one filming no words — silent" }); continue; }
    if (spoke) { dropped.push({ text: l.text, reason: "one utterance a take at most" }); continue; }
    const v = filmerLineCheck(l.text, { seen: o.foundAt === undefined ? true : l.at >= o.foundAt });
    if (!v.keep) { dropped.push({ text: v.text, reason: v.reason }); continue; }
    kept.push({ ...l, text: v.text });
    spoke = true;
  }
  return { kept, dropped };
}

/** HOW IT IS SAID — one plain manner tag or none: never "[shaky breath]", never "[breathing heavily]", and a whisper
 *  only when the idea asks for one. */
export function filmerManner(mood: string | undefined, idea?: unknown): string {
  if (mood === "shouting") return "[shouting]";
  if (mood === "whispering" || mood === "scared" || mood === "terrified") return ideaWhispers(idea) ? "[whispering]" : "[quietly]";
  return "";
}

/** For the writers: the one filming is silent by default, and reacts with the camera. */
export const FILMER_SILENT = "THE ONE FILMING SAYS NOTHING unless THE IDEA gives them words or says they speak: \"says\" is then empty. Their reaction is an ACTION, never a line — the camera flinches, drops, backs off, turns and RUNS: the picture shakes, footsteps, breathing, a door slammed.";
export const FILMER_WORDS = `When THE IDEA does give them words: ONE utterance at most, ${FILMER_MOST_WORDS} words at most, after the beat it reacts to — what a real person filming says out loud right then: a real swear said like a person would ("what the fuck", "holy shit", "Jesus Christ", "fuck — go go go") or words to somebody really there ("Mike, get in the car", "get out!"; "who's in my house?" shouted BEFORE anything is seen). NEVER describe, name or ask about what is on screen ("is someone supposed to be there", "is that a…", "who's there" once it is seen), never "oh", "nope", "no no no", "what was that", never a gasp written out, never a full polite sentence, never explain, never talk to the audience. If a real person would not say exactly that, out loud, right then, write nothing.`;
