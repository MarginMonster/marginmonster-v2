/**
 * A TOLD STORY'S PICTURE SHOWS ITS OWN WORDS, IN ITS OWN PLACE (2026-12-14 — the coordinator's Pictures film, OMAR + The
 * Keeper, Hospital):
 *  · the narration said "the pillow smoothing itself beneath a bony hand" and the picture was The Keeper small in a far
 *    doorway: a scene's picture was drawn from its VISUAL alone (narrated-story.server.ts → promptOf), and nothing held it to
 *    what the narrator says over it. saidShown() is said with every scene's picture; STORY_SAID=off drops it.
 *  · the story was set in the picked Hospital, and scene 2 was a home bedroom with a wooden headboard and a table lamp: the
 *    picked place reached only the WRITER, inside the idea (film-genres.ts → placedIdea), never a picture. placeOfIdea()
 *    reads it back off the idea and placeHolds() says it with every picture; STORY_PLACE_HOLDS=off drops it.
 * Both general: any genre, any place, any line.
 */

import { shotInWords } from "./story-shots.ts";

/** The place the maker picked, as placedIdea() wrote it into the idea — "" when none was. */
export function placeOfIdea(idea: string | null | undefined): string {
  const m = /It all happens (?:here|in one place): ([^]*?)\.\s*$/.exec(String(idea || "").trim());
  return m ? m[1].replace(/\s+/g, " ").trim().slice(0, 200) : "";
}

/** The picture is set in the story's place, unless its own words take it somewhere else. */
export function placeHolds(where: string): string {
  const w = String(where || "").replace(/\s+/g, " ").trim();
  return w ? `THE PLACE: this whole story happens in ${w}. Unless the words above name somewhere else, this picture is inside that same place — a room in it is a room OF it (a ward of a hospital, a cabin of a ship, a classroom of a school), furnished and lit as one; never a home's bedroom or living room, never anywhere else.` : "";
}

/** What the narrator says over this picture: the picture shows it. */
export function saidShown(caption: string | null | undefined): string {
  const c = String(caption || "").replace(/["“”]/g, "'").replace(/\s+/g, " ").trim().slice(0, 220);
  return c ? `The narrator says over this picture: "${c}" — the picture SHOWS what those words say is happening, wherever it can be seen: the person, the thing and the action they name are in it, plainly and near enough to see (never only a figure far off). Those words are never written in the picture.` : "";
}

/* EACH VISUAL SHOWS ITS CAPTION — checked at the WRITER (2026-12-14, the coordinator's "Bed Fourteen": scene 2's narration
 * was a warm sheet and a pillow, and its VISUAL — "NEAR AND FAR: Daniel close at the frame's edge, flashlight raised,
 * staring at bed fourteen far off" — drew Daniel mid-corridor waving a flashlight. saidShown() tells the picture what the
 * narrator says; the picture still follows its VISUAL. So once the captions are settled the writer's scenes go back ONCE:
 * every VISUAL beside its CAPTION, and a VISUAL that would not show its caption is rewritten. A rewrite is taken only
 * when it keeps the people both named, still opens with a way of seeing when the old one did, and is a sensible length.
 * STORY_MATCH=off: not asked. */
const flatTold = (s: unknown): string => String(s || "").replace(/\s+/g, " ").trim();
/** The cast names a caption says (the owner, 2026-12-14: the narrator never says the actors' names). */
const nameIn = (t: string, n: string): boolean => !!n.trim() && new RegExp(`(^|[^\\p{L}])${n.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(t);
export const namesSaid = (caption: string | null | undefined, names: ReadonlyArray<string>): string[] => names.filter((n) => nameIn(flatTold(caption), n));
export function toldMatchAsk(scenes: ReadonlyArray<{ visual?: string | null; caption?: string | null }>, unsaid: ReadonlyArray<string> = []): string {
  const said = scenes.map((s) => namesSaid(s.caption, unsaid));
  const sheet = scenes.map((s, i) => `${i + 1}. VISUAL: ${flatTold(s.visual)}\n   CAPTION: ${flatTold(s.caption)}`).join("\n");
  return (
    `These are the scenes of a narrated story, in order. Each scene is ONE picture, drawn from its VISUAL, with the narrator's CAPTION read over it.\n\n${sheet}\n\n` +
    `For EACH scene, take what its CAPTION says is happening — the person, the thing and the action the narrator names — and ask: would a picture drawn from this VISUAL SHOW that, plainly and near enough to see? It FAILS when the caption's thing or action is missing from it, only far off or small, or contradicted (the caption smooths a pillow; the visual has the person far down a corridor waving a torch).\n` +
    `Rewrite every VISUAL that fails so it shows what its caption says: keep its opening way of seeing (its capital label and colon) unless that way cannot show it — then open with the one that does ("A DETAIL:" for a hand, a pillow or a sheet; "CLOSE:" for a face); keep the same people by the same names, the same place and its light, and nobody new; say where each one is. No words written on anything.\n` +
    (said.some((l) => l.length)
      ? `THE ACTORS' NAMES ARE NEVER SAID: ${[...new Set(said.flat())].map((n) => `"${n}"`).join(", ")} ${new Set(said.flat()).size > 1 ? "are the names of the actors" : "is the name of the actor"} playing the part. Scene${said.filter((l) => l.length).length > 1 ? "s" : ""} ${said.map((l, i) => (l.length ? i + 1 : 0)).filter(Boolean).join(", ")} say${said.filter((l) => l.length).length > 1 ? "" : "s"} one in the CAPTION: rewrite that CAPTION so it says none of them — the same meaning, the same length and voice — calling each one by their part in the story ("the porter", "the night nurse"), by "he", "she" or "they", or by a name the story already gave them; a creature by what the story calls it ("the hooded thing", "it"). The VISUALs keep the names.\n`
      : "") +
    `Return "scenes": exactly ${scenes.length} entries, in order, each {"fits": true or false, "visual": the rewritten VISUAL when it fails, else ""${said.some((l) => l.length) ? `, "caption": the rewritten CAPTION for a scene that says an actor's name, else ""` : ""}}.`
  );
}
/** THE CAPTIONS, WITHOUT THE ACTORS' NAMES: the writer's rewrite when it says none of them and is about as long; else the
 *  name changed in code (premise-rules.ts → unnameThreat) to what each one is called (`calledAs`). The idea's own names
 *  are not in `unsaid` (premise-rules.ts → threatsToUnname). */
export function takeToldCaptions(scenes: ReadonlyArray<{ caption?: string | null }>, answer: unknown, unsaid: ReadonlyArray<string>, calledAs: (name: string) => string, unname: (caption: string, name: string, as: string) => string): string[] {
  const got = Array.isArray(answer) ? answer : [];
  const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
  return scenes.map((s, i) => {
    const was = String(s.caption || "");
    if (!namesSaid(was, unsaid).length) return was;
    const a = got[i] as { caption?: unknown } | undefined;
    const now = typeof a?.caption === "string" ? flatTold(a.caption).replace(/^CAPTION:\s*/i, "") : "";
    const fair = now && !namesSaid(now, unsaid).length && words(now) >= words(was) * 0.7 && words(now) <= words(was) * 1.4 + 2;
    return fair ? now : unsaid.reduce((c, n) => unname(c, n, calledAs(n)), was);
  });
}
export function takeToldMatch(scenes: ReadonlyArray<{ visual?: string | null; caption?: string | null }>, answer: unknown, names: ReadonlyArray<string> = []): string[] {
  const got = Array.isArray(answer) ? answer : [];
  const has = (t: string, n: string): boolean => !!n && new RegExp(`(^|[^\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(t);
  return scenes.map((s, i) => {
    const was = String(s.visual || "");
    const a = got[i] as { fits?: unknown; visual?: unknown } | undefined;
    if (!a || a.fits !== false || typeof a.visual !== "string") return was;
    const now = flatTold(a.visual).replace(/^\d+[.)]\s+/, "").replace(/^VISUAL:\s*/i, "");
    if (now.length < 40 || now.length > 1200) return was;
    if (names.some((n) => has(was, n) && has(flatTold(s.caption), n) && !has(now, n))) return was;
    if (shotInWords(was) && !shotInWords(now)) return was;
    // (…and the place it was set at: the places pass wrote "At the closed wing: …" into it, and a design sheet is drawn only
    //  for a place two scenes are set at — the coordinator's second "Bed Fourteen", 2026-12-14, lost its sheet this way)
    const at = /^at [^:]{1,60}:\s*/i.exec(flatTold(was))?.[0] || "";
    if (at && !now.toLowerCase().startsWith(at.trim().toLowerCase())) return `${at.trim()} ${now}`;
    return now;
  });
}
export const toldMatchOn = (env: Record<string, string | undefined> = {}): boolean => String(env.STORY_MATCH || "").trim().toLowerCase() !== "off";

export const toldSaidOn = (env: Record<string, string | undefined> = {}): boolean => String(env.STORY_SAID || "").trim().toLowerCase() !== "off";
export const toldPlaceOn = (env: Record<string, string | undefined> = {}): boolean => String(env.STORY_PLACE_HOLDS || "").trim().toLowerCase() !== "off";
