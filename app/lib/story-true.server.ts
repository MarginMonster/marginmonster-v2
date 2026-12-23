/* THE FACT-FIRST WRITER (narrated-formats.ts → a TRUE format; the owner, 2026-12-22). A documentary, a facts compilation, a piece of
 * history, a case, an explainer, a countdown: the script is written from the facts that were looked up and from nothing else, then
 * read against them by a second pass that mends any line saying more than they do. It hands back the same script a told story is
 * (FilmTreatment), so the pictures, the voice, the captions and the cut are the narrated engine's own. */
import { anthropicText } from "./anthropic.server";
import { toldBand, toldCaptionWords, toldWords } from "./told-length.ts";
import { factsIn, tellFormat, type Fact, type Tell, tellQuick } from "./narrated-formats.ts";
import type { FilmTreatment } from "./film-engine.server";

const SCHEMA = { type: "object", properties: { title: { type: "string" }, musicMood: { type: "string" }, era: { type: "string" }, scenes: { type: "array", items: { type: "object", properties: { visual: { type: "string" }, caption: { type: "string" } }, required: ["visual", "caption"] } } }, required: ["title", "musicMood", "era", "scenes"] } as const;
const FIX = { type: "object", properties: { fixes: { type: "array", items: { type: "object", properties: { scene: { type: "number" }, problem: { type: "string" }, caption: { type: "string" } }, required: ["scene", "problem", "caption"] } } }, required: ["fixes"] } as const;
const numbered = (facts: ReadonlyArray<Fact>): string => facts.map((f, i) => `${i + 1}. ${f.fact}`).join("\n");

/** the seconds its WORDS are counted for: many short captions are read with a breath between each (77 words ran 37 s, not 28) */
// (a QUICK format stops for breath at every cut: "The Dark Below", asked for 30 s, was 88 words and ran 38 — so fewer words, 2026-12-23)
const wordSecs = (o: { secs?: number; still: boolean; tell?: Pick<Tell, "format"> }): number | undefined => (o.secs ? o.secs * (o.still ? 0.84 : tellQuick(o.tell) ? 0.78 : 0.94) : undefined);

export function trueAsk(o: { tell: Tell; topic: string; scenes: number; secs?: number; still: boolean; langName: string }): string {
  const f = tellFormat(o.tell.format)!;
  return `You are an award-winning documentary writer. Write ${f.brief}.\n` +
    `THE SUBJECT: "${o.topic.replace(/["\n]/g, " ").slice(0, 400)}"\n\n` +
    `THE FACTS — looked up, with sources. EVERYTHING you state as true must be in this list, with its numbers, names and dates unchanged. Leave out what does not fit. Never add a fact, a figure, a quote, a name or a cause from memory:\n${numbered(o.tell.facts || [])}\n\n` +
    `Return EXACTLY ${o.scenes} scene${o.scenes === 1 ? "" : "s"}, read by ONE narrator over ${o.still ? "still pictures" : "moving pictures"}. Nobody on screen speaks. Each scene has:\n` +
    `• caption — the narrator's words, to be READ ALOUD: ${toldCaptionWords(o.scenes, wordSecs(o))}. Write for the ear: short, plain, concrete sentences the way a good narrator talks. Numbers a listener can hold. No headings, no lists, no "in this video", no "did you know", no "but here's the thing", no question asked and answered in the same breath, no source named unless it matters.\n` +
    `• visual — the ONE picture seen while that is said, in at most 45 words, in English: a real-looking photograph of exactly what the words are about, one clear subject, the place, the light. Say who or what it is plainly every time (each picture is drawn on its own). Vary the view from scene to scene: wide, close on one thing, from above, from low down. No words, numbers, maps, charts, screens or logos in the picture. A real, named person is never shown with a face: show their hands, their back, their place or the thing itself.${o.still ? "" : " Something in it can move gently: water, dust, an animal, a crowd, the light."}\n` +
    `ONE VOICE, ONE FLOW: read straight through, the captions are one piece of talk by somebody who loves this subject, not a list of facts. Each sentence leads to the next with a real link (so, but, because, by then, and yet).${o.scenes > 3 ? " Mix long and short sentences." : ""}${o.still && o.scenes > 2 ? " The pictures change quickly, so a sentence may run on over two of them: end a caption at a comma when the thought goes on, never on half a phrase." : ""} Prefer the thing a listener can see, smell or feel over the general statement; use fewer facts and tell them well.\n` +
    `The FIRST scene opens on the most gripping true thing, in its first five words. Each scene follows from the last. The LAST scene lands: a true line worth remembering, not a summary and not a request to follow or like.\n` +
    `Nothing gory, cruel or sexual; no brands; no advice about health, money or law.\n` +
    // (THE FIRST ROME, 2026-12-22: glass windows on its street, a glass oil lamp, the Colosseum a ruin beside street lights — each picture
    //  is drawn on its own, and only the caption knew the year)
    `• era — when the film is about another time: the place, the year or period, and, in at most 35 words, what that means for a picture: what people wear, what gives light, what buildings are made of and how NEW and whole they still are, and what did not exist yet. ("Rome, about AD 80: wool tunics and sandals; small open clay oil lamps; brick, plaster and new white marble, the Colosseum just finished; no window glass, no trousers, no street lamps".) A film about today, nature, space or the body: an empty string. In a film of several periods, say each scene's own in its visual and leave this empty.\n` +
    `Also give musicMood (a short phrase for the backing track) and title: 2 to 6 words, specific, no colon.\n` +
    (o.langName === "English" ? "" : `LANGUAGE: every caption and the title are in ${o.langName}, the way a native narrator says it. The visual stays in English.\n`);
}
export const checkAsk = (facts: ReadonlyArray<Fact>, scenes: ReadonlyArray<{ caption?: string }>): string =>
  `You check a narration against the facts it was written from.\nTHE FACTS:\n${numbered(facts)}\n\nTHE NARRATION:\n${scenes.map((s, i) => `${i + 1}. ${s.caption}`).join("\n")}\n\n` +
  `List ONLY the scenes that state something as true that the facts do not say, change a number, a name or a date, or turn "believed" into "known". For each give the scene's number, the problem in a few words, and the caption mended: the same language, tone and about the same number of words, saying only what the facts support. Plain scene-setting that claims nothing is fine. Nothing wrong: an empty list.`;
/** the mended captions put in (PURE) — a fix with no words, or for a scene that is not there, changes nothing */
export function mended<S extends { caption?: string }>(scenes: S[], raw: unknown): { scenes: S[]; changed: number[] } {
  const fixes = Array.isArray((raw as { fixes?: unknown })?.fixes) ? ((raw as { fixes: Array<{ scene?: unknown; caption?: unknown }> }).fixes) : [];
  const changed: number[] = [];
  const out = scenes.map((s, i) => {
    const f = fixes.find((x) => Math.round(Number(x?.scene)) === i + 1);
    const c = typeof f?.caption === "string" ? f.caption.replace(/\s+/g, " ").trim() : "";
    if (!c || c === s.caption) return s;
    changed.push(i);
    return { ...s, caption: c };
  });
  return { scenes: out, changed };
}

/** a picture's words with the film's time said in them (PURE) — each picture is drawn on its own, so each is told */
export const inItsTime = (visual: string, era: string): string => (visual && era ? `${visual.replace(/[.\s]+$/, "")}. The time and place, exactly: ${era}. Everything in the picture belongs to that time.` : visual);

/** A PICTURE WITH NOBODY IN ITS WORDS SAYS SO (PURE) — "The Dark Below", 2026-12-23: told only of a trench wall and of the light fading far
 *  above, the picture model put a crew behind a porthole in one and scuba divers a thousand meters down in the other. */
const SOMEBODY = /\b(?:people|person|man|men|woman|women|child|children|boy|girl|crowd|crew|divers?|workers?|sailors?|soldiers?|scientists?|doctors?|nurses?|farmers?|fishermen|pilots?|kings?|queens?|family|families|mother|father|hands?|fingers?|face|figures?|silhouettes?|builders?|merchants?|passengers?|keepers?|hikers?|runners?|players?|dancers?|astronauts?|explorers?|villagers?|guards?|police|detectives?|officers?|someone|somebody|human|humans|body|skin|eyes?|heart|brain|his|her|their)\b/i;
export const nobodyUnless = (visual: string): string => (visual && !SOMEBODY.test(visual) ? `${visual.replace(/[.\s]+$/, "")}. Nobody in the picture: no people at all.` : visual);

export async function writeTrueStory(o: { tell: Tell; topic: string; scenes: number; secs?: number; still: boolean; langName: string }): Promise<FilmTreatment> {
  const facts = factsIn(o.tell.facts);
  const model = o.scenes <= 14 ? process.env.STORY_WRITER_MODEL || "claude-opus-5" : "claude-sonnet-5";
  const ask = trueAsk(o);
  const write = async (extra: string) => {
    const t = JSON.parse(await anthropicText(ask + extra, { model, maxTokens: 900 + o.scenes * 230, jsonSchema: { name: "true_story", schema: SCHEMA as unknown as Record<string, unknown> } })) as { title?: string; musicMood?: string; era?: string; scenes?: Array<{ visual?: string; caption?: string }> };
    const era = String(t.era || "").replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "").slice(0, 320);
    const scenes = (Array.isArray(t.scenes) ? t.scenes : []).map((s) => ({ visual: inItsTime(nobodyUnless(String(s?.visual || "").trim()), era), caption: String(s?.caption || "").replace(/\s+/g, " ").trim() })).filter((s) => s.visual && s.caption).slice(0, o.scenes);
    return { title: String(t.title || "").trim(), musicMood: String(t.musicMood || "").trim(), scenes };
  };
  let t = await write("");
  // (as long as its length says — told-length.ts: a script well under or over its words is asked for once more, and the nearer one kept)
  const want = toldBand(o.scenes, wordSecs(o)).want * o.scenes;
  const said = (x: typeof t): number => x.scenes.reduce((n, s) => n + toldWords(s.caption), 0);
  const off = (x: typeof t): number => (x.scenes.length !== o.scenes ? 1 : 0) + (o.langName === "Chinese" ? 0 : Math.abs(said(x) - want) / want);
  if (off(t) > 0.15 && o.scenes <= 14) {
    try { const again = await write(`\nYour last answer had ${t.scenes.length} scenes and ${said(t)} words in its captions. It must be EXACTLY ${o.scenes} scenes and about ${want} words in all.`); if (off(again) < off(t)) t = again; } catch { /* the first stands */ }
  }
  if (!t.scenes.length) throw new Error("the fact-first writer returned no scenes");
  try {
    const m = mended(t.scenes, JSON.parse(await anthropicText(checkAsk(facts, t.scenes), { model: "claude-sonnet-5", maxTokens: 2500, jsonSchema: { name: "fact_check", schema: FIX as unknown as Record<string, unknown> } })));
    console.log(`[facts] ${o.tell.format} "${t.title}" — ${t.scenes.length} scenes, ${said(t)} of ${want} words; checked against ${facts.length} facts: ${m.changed.length ? `scene${m.changed.length > 1 ? "s" : ""} ${m.changed.map((i) => i + 1).join(", ")} mended` : "nothing to mend"}`);
    t = { ...t, scenes: m.scenes };
  } catch (e) { console.error(`[facts] the check could not run: ${e instanceof Error ? e.message.slice(0, 160) : e}`); throw new Error("the script could not be checked against its facts"); }
  return { title: t.title, musicMood: t.musicMood || "calm, curious, cinematic", cast: [], places: [], keyObject: "", scenes: t.scenes, tell: { format: o.tell.format, idea: o.topic.slice(0, 400), facts, ...(o.secs ? { secs: Math.round(o.secs) } : {}) } } as FilmTreatment;
}
