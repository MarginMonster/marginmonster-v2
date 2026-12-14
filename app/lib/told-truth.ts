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

export const toldSaidOn = (env: Record<string, string | undefined> = {}): boolean => String(env.STORY_SAID || "").trim().toLowerCase() !== "off";
export const toldPlaceOn = (env: Record<string, string | undefined> = {}): boolean => String(env.STORY_PLACE_HOLDS || "").trim().toLowerCase() !== "off";
