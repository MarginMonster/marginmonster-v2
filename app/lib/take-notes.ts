/** STAGING NOTES A TAKE NEEDS SAID OUT LOUD (2026-12-20, "Closer Each Time"). Two things the video engine guessed wrong
 *  because the shot lines left them unsaid, each written the plain way the engine reads best:
 *
 *  - WHO IS AT THE WHEEL. "@Element2 turns the key in the ignition" in one shot, then "@Element1 and @Element2 sit rigid
 *    in the front seats" in the next: the engine sat the first name at the wheel, and the man who turned the key rode
 *    beside him. A shot that puts two or more people in a car's front seats now says who drives: the one a shot of this
 *    take shows turning the key, starting the car or at the wheel.
 *  - A FACE AT THE WINDOW STAYS OUTSIDE. "@Element3's mask slams against the driver window glass beside @Element2's
 *    face" came out with the creature inside the car, no glass between them. A shot where something is pressed, slammed
 *    or knocked against a window (or windshield, or glass) now says it stays outside, on the other side of the glass.
 *
 *  The notes work on a take's shot lines as the engine is sent them (actors written @ElementN), so the same notes serve
 *  a new film and a new take of a finished one (film-recast.ts, which sends its saved words again). A line that already
 *  says it is left as it is. LEAN_STAGING_NOTES=off turns both off. */
type Env = Record<string, string | undefined>;

const EL = /@Element\d+/g;
const sentences = (s: string): string[] => s.match(/[^.!?]+(?:[.!?]+["”’]?|$)\s*/g) || [s];

/** Put `note` after the first sentence of `line` that `at` matches (or at the end). */
function after(line: string, at: RegExp, note: string): string {
  const parts = sentences(line);
  const k = parts.findIndex((p) => at.test(p));
  if (k < 0) return `${line.replace(/\s+$/, "")} ${note}`;
  const head = parts.slice(0, k + 1).join("");
  const tail = parts.slice(k + 1).join("");
  return `${head.replace(/\s+$/, "")} ${note}${tail ? ` ${tail.replace(/^\s+/, "")}` : ""}`;
}

const DRIVES = /\b(?:turns the (?:key|ignition)|turns the key in the ignition|starts the (?:car|engine|truck|van)|grips the (?:steering )?wheel|(?:is|sits) (?:at|behind) the wheel|is driving|puts the (?:car|truck|van) in gear)/i;
const FRONT_SEATS = /\bfront seats?\b|\bdriver(?:'s|’s)? seat and passenger seat\b|\bside by side in the car\b/i;
const SAYS_WHEEL = /\b(?:at|behind) the wheel\b|\bdriver(?:'s|’s)? seat\b|\bdriving\b/i;

/** The take's driver: the actor a shot shows turning the key, starting the car or at the wheel — the @ElementN written
 *  last before those words in their sentence. "" when no shot says. */
export function driverOf(texts: ReadonlyArray<string>): string {
  for (const t of texts) {
    for (const s of sentences(String(t || ""))) {
      const m = DRIVES.exec(s);
      if (!m) continue;
      const before = s.slice(0, m.index).match(EL);
      if (before && before.length) return before[before.length - 1];
    }
  }
  return "";
}

export function wheelNotes(texts: ReadonlyArray<string>, env: Env = process.env): string[] {
  if (env.LEAN_STAGING_NOTES === "off") return texts.slice();
  const driver = driverOf(texts);
  if (!driver) return texts.slice();
  return texts.map((t) => {
    const s = String(t || "");
    if (!FRONT_SEATS.test(s) || SAYS_WHEEL.test(s)) return s;
    const seated = new Set(s.match(EL) || []);
    if (seated.size < 2 || !seated.has(driver)) return s;
    return after(s, FRONT_SEATS, `${driver} is at the wheel.`);
  });
}

const AT_GLASS = /\b(?:slams?|slammed|presses|pressed|bangs?|smacks?|thuds?|knocks?|taps?|pounds?|scratches|claws?|appears?|looms?)\b[^.!?]*?\b(?:against|on|at)\s+(?:the\s+)?(?:[a-z'’-]+\s+){0,2}(?:window|windshield|windscreen|glass|pane)\b/i;
const SAYS_OUTSIDE = /\boutside\b|\bother side of the glass\b|\bthrough the glass\b/i;

/** `creatures`: the take's creature actors (@ElementN). Only a creature, or a face or hand nobody is named for, gets the
 *  note — a person at a window may well be inside, pressing the glass from their side. */
export function glassNotes(texts: ReadonlyArray<string>, creatures: ReadonlyArray<string> = [], env: Env = process.env): string[] {
  if (env.LEAN_STAGING_NOTES === "off") return texts.slice();
  return texts.map((t) => {
    const s = String(t || "");
    if (SAYS_OUTSIDE.test(s)) return s;
    const hit = sentences(s).find((p) => AT_GLASS.test(p));
    if (!hit || /\binside\b|\btrapped\b|\bfrom within\b/i.test(hit)) return s;
    const who = hit.slice(0, (AT_GLASS.exec(hit) as RegExpExecArray).index).match(EL) || [];
    if (who.length && !creatures.includes(String(who[0]))) return s;
    const it = who.length ? who[0] : "It";
    return after(s, AT_GLASS, `${it} stays outside, on the other side of the glass.`);
  });
}

export function stagingNotes(texts: ReadonlyArray<string>, creatures: ReadonlyArray<string> = [], env: Env = process.env): string[] {
  return glassNotes(wheelNotes(texts, env), creatures, env);
}

/** The same notes on a whole prompt as the engine is sent it: the "0–3 s: …" lines under SHOTS change, nothing else. */
const SHOT_LINE = /^(\d+(?:\.\d+)?[–-]\d+(?:\.\d+)? s: )(.*)$/;
export function stagingNotesOnPrompt(prompt: string, env: Env = process.env): string {
  if (env.LEAN_STAGING_NOTES === "off") return prompt;
  const lines = String(prompt || "").split("\n");
  const at = lines.map((l, i) => (SHOT_LINE.test(l) ? i : -1)).filter((i) => i >= 0);
  if (!at.length) return prompt;
  const bodies = at.map((i) => (SHOT_LINE.exec(lines[i]) as RegExpExecArray)[2]);
  // (the take's creatures, from its WHO line: "@Element3 is Keeper, a creature.")
  const creatures = [...String(prompt || "").matchAll(/(@Element\d+) is [^.\n]*?, a creature\b/g)].map((m) => m[1]);
  const noted = stagingNotes(bodies, creatures, env);
  at.forEach((i, k) => { lines[i] = (SHOT_LINE.exec(lines[i]) as RegExpExecArray)[1] + noted[k]; });
  return lines.join("\n");
}
