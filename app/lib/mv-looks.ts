/* WHAT THE CAST OF A MUSIC VIDEO WEARS, AND HOW THEY CARRY THEMSELVES (2027-01-01: "A hard ass Chinese restaurant vibe but with rap
 * lyrics and bass" — the place was right, and JAMAL rapped it in his portrait's plain navy tee with his portrait's grin: the clothes
 * were locked to the picture, and every prompt asked for "a natural, genuine expression — NOT angry").
 *
 * The song's own writer says both, once, for the whole video. The OUTFIT goes through the one switch the other movies have (Keep
 * their look / Fit the story) and never over an outfit the maker picked; the MANNER is always the song's. Pure. */
export type MvLook = { name: string; wear: string; manner: string };

const tidy = (v: unknown, max: number): string => {
  const s = String(v ?? "").replace(/["\r\n]+/g, " ").replace(/\s+/g, " ").trim().replace(/[.;,\s]+$/, "");
  return s.length <= max ? s : s.slice(0, max).replace(/[\s,;]+\S*$/, "");
};
const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

export const LOOKS_SCHEMA = { type: "array", items: { type: "object", properties: { name: { type: "string" }, wear: { type: "string" }, manner: { type: "string" } }, required: ["name", "wear", "manner"] } } as const;

/** What the writer is asked. `names` = the artist first ("" when nobody was picked), then the co-stars. */
export function looksAsk(names: string[]): string {
  const who = names.map((n, i) => n || (i ? "" : "THE ARTIST")).filter(Boolean);
  return `LOOKS — also give "looks": one entry for each of ${who.join(", ")}, "name" exactly as written here. ` +
    `"wear" = the ONE outfit they wear in every scene, in 8 to 20 words: real garments with their colors and materials, and any jewelry or headwear — what THIS person would truly wear on camera in THIS song, chosen from the idea's mood and place (hard, tender, rich, street, party, church), never a plain T-shirt by habit. Plain of logos, brand names and words; no mask over the face. ` +
    `"manner" = how they carry themselves, in at most 12 words, taken from the song's mood: a hard song is "cold stare, chin up, jaw set, no smile"; a happy one is "easy grin, loose shoulders, light on their feet". Something a face can really hold: never screaming, snarling or sobbing. ` +
    `They are said HERE and nowhere else: a VISUAL still never says what anyone wears.\n`;
}

/** The writer's answer, one entry per person in the order asked; someone it left out is simply not there. */
export function readLooks(raw: unknown, names: string[]): MvLook[] {
  const got = (Array.isArray(raw) ? raw : []).filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
  return names.flatMap((n, i) => {
    const e = got.find((x) => n && same(String(x.name ?? ""), n)) || (i === 0 && got.length && (!n || !names.some((m) => m && same(String(got[0].name ?? ""), m))) ? got[0] : undefined);
    const wear = tidy(e?.wear, 160), manner = tidy(e?.manner, 90);
    return wear || manner ? [{ name: n, wear, manner }] : [];
  });
}

const lookOf = (looks: unknown, name: string): MvLook | undefined => (Array.isArray(looks) ? (looks as MvLook[]) : []).find((l) => l && typeof l === "object" && same(String(l.name ?? ""), name || ""));

/** How someone carries themselves ("" = nobody said: the prompts read as they did). */
export const mannerOf = (looks: unknown, name: string): string => tidy(lookOf(looks, name)?.manner, 90);

/** THE SWITCH: the outfit each picture is dressed in. What the maker picked is never touched; "story" fills in the rest. */
export function wornOutfits(o: { mode: "keep" | "story"; looks: unknown; people: Array<{ img: string; name: string }>; picked: Record<string, string> }): Record<string, string> {
  const out: Record<string, string> = { ...o.picked };
  if (o.mode === "story") for (const p of o.people) if (p.img && !(out[p.img] || "").trim()) { const w = tidy(lookOf(o.looks, p.name)?.wear, 160); if (w) out[p.img] = w; }
  return out;
}

/** Until the switch is touched: a cast of stock portraits is dressed for the song, a look that was MADE for somebody is kept. */
export const stockPortrait = (img: string): boolean => /^\/avatars\/[a-z0-9-]+_0\.jpg(?:\?.*)?$/i.test(img || "");

/** The face a picture or a clip is asked for. */
export const faceLine = (manner: string): string => (manner ? `their manner: ${manner} — held naturally, never a snarl or a shout` : "with a natural, genuine expression — NOT angry, snarling or aggressive");
