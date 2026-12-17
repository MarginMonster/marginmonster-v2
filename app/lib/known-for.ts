/* WHAT A CREATURE IS KNOWN FOR (the owner 2026-12-17: "we can make stock cast members have the abilities pre filled out, custom
 * monsters they need to prompt the Known for… also editable, limited characters to avoid cramming"). Three short things that can
 * happen when it is around; the writer uses one if it lifts the story, two at most (film-engine.server.ts → pickedAll). */
export const KNOWN_FOR_COUNT = 3;
export const KNOWN_FOR_MAX = 60;
export const knownForClean = (list: unknown): string[] =>
  (Array.isArray(list) ? list : [])
    .filter((k): k is string => typeof k === "string")
    .map((k) => k.replace(/\s+/g, " ").trim().slice(0, KNOWN_FOR_MAX))
    .filter(Boolean)
    .slice(0, KNOWN_FOR_COUNT);
