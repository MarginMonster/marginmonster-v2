/* A FILM STOCK, NEVER JUST "CINEMATIC" — the owner's handoff, 2027-01-02 (three shorts whose pictures each named their film): "RULE 1:
 * NAME A FILM STOCK, NEVER JUST WRITE 'CINEMATIC'". "Cinematic" tells a picture engine nothing it can do; a named stock is a look it has
 * seen ten thousand times. ONE STOCK A SONG: the writer already keeps a video in one world ("the same time of day and the same kind of
 * light in every scene", said in each scene), so the stock is read off the scene's own words and comes out the same for the storyboard,
 * a redraw and the render: daylight film by day, tungsten film at night, and black and white or a named stock only where the words ask.
 * A studio session (mv-set.ts) is filmed on a friend's phone and has none. Off: MV_FILM=off. */
export type StockKey = "portra" | "cinestill" | "hp5" | "velvia" | "lomo";
export const STOCKS: Record<StockKey, { name: string; still: string; motion: string }> = {
  portra: { name: "Kodak Portra 400", still: "Shot on Kodak Portra 400 35mm film: soft warm skin tones, gentle contrast, fine grain", motion: "It keeps the look of Kodak Portra 400 film: soft warm skin tones, gentle contrast, fine grain." },
  cinestill: { name: "CineStill 800T", still: "Shot on CineStill 800T 35mm film at night: cool tungsten shadows, a faint red halo on the lamps, fine grain", motion: "It keeps the look of CineStill 800T film at night: cool shadows, a faint red halo on the lamps, fine grain." },
  hp5: { name: "Ilford HP5 Plus", still: "Shot on Ilford HP5 Plus black-and-white film pushed two stops: gritty grain, deep blacks, no color anywhere", motion: "Black and white from the first frame to the last, gritty Ilford HP5 grain: no color ever appears." },
  velvia: { name: "Fuji Velvia 50", still: "Shot on Fuji Velvia 50 slide film: rich greens, deep punchy color, crisp detail", motion: "It keeps the look of Fuji Velvia 50 film: rich greens, deep punchy color." },
  lomo: { name: "LomoChrome Purple", still: "Shot on LomoChrome Purple film: the greens turned purple, a dreamlike color shift, soft grain", motion: "It keeps the look of LomoChrome Purple film: the greens stay purple, soft grain." },
};
const STUDIO = /\b(?:recording studio|vocal booth|control room|studio booth)\b/i;
const NIGHT = /\b(?:at night|night|nighttime|midnight|after dark|late-night|nightclub|streetlights?|street lights?|moonlit|moonlight|headlights|[1-4] ?a\.?m\.?)\b/i;
const DAY = /\b(?:daylight|daytime|morning|noon|midday|afternoon|sunrise|sunset|golden hour|dusk|dawn|sunlit|sunny)\b/i;

/** The stock a scene is shot on, from its own words. "" = none (a phone-filmed studio session). */
export function stockOf(visual: string | null | undefined): StockKey | "" {
  const v = String(visual || "");
  if (STUDIO.test(v)) return "";
  if (/\b(?:black[- ]and[- ]white|black ?& ?white|b&w|monochrome|ilford|hp5)\b/i.test(v)) return "hp5";
  if (/\bvelvia\b/i.test(v)) return "velvia";
  if (/\blomo(?:chrome)?\b/i.test(v)) return "lomo";
  if (/\b(?:cinestill|800t)\b/i.test(v)) return "cinestill";
  return NIGHT.test(v) && !DAY.test(v) ? "cinestill" : "portra";
}
export const filmOn = (env: Record<string, string | undefined> = process.env): boolean => (env.MV_FILM || "").trim().toLowerCase() !== "off";
/** What a scene's PICTURE is told (no closing stop: it goes in with the scene's other rules). */
export const filmStill = (visual: string | null | undefined, env?: Record<string, string | undefined>): string => { const k = filmOn(env) && stockOf(visual); return k ? `${STOCKS[k].still}.` : ""; };
/** What its moving CLIP is told, so the look of the first frame is held to the last. */
export const filmMotion = (visual: string | null | undefined, env?: Record<string, string | undefined>): string => { const k = filmOn(env) && stockOf(visual); return k ? ` ${STOCKS[k].motion}` : ""; };
/** What the scene writer is told, so a look the maker asked for is in every scene's words. */
export const FILM_ASKED_RULE = "if the maker's own words ask for black and white or name a film stock, that is said in each VISUAL too";
