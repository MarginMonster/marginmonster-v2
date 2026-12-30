/* THE STORYBOARD DRAWS THE SHOT THE WRITER WROTE (2026-12-23 — "Someone Is Sweeping": the script said a side view, walking toward the market lights at
 * the right; the board drew its old "two people, medium shot, both faces to us" with the lights BEHIND them, black bars and all, and the film, which
 * opens on that picture, had them walking away from where they were going). A one-take film's board picture is its shot: camera, sides, distances. */

/** the part of the writer's own prompt that says what never changes (the map, the light) */
export function mapOf(story: string): string {
  const s = String(story || ""), at = s.search(/\bFIXED\b|\b(?:What|Everything that) stays (?:fixed|the same)\s*:/), shots = s.search(/\bShot 1\b/i);
  if (at < 0 || shots < at) return "";
  // (up to the first person's own look, "OMAR: a warm …" — on its own line or in one long paragraph)
  const body = s.slice(at, shots).replace(/^(?:FIXED\b|[^:]{0,40}:)[\s:.,\u2013\u2014-]*/, ""), who = body.search(/(?:^|[\n.]\s*)(?:The |THE )?\p{Lu}{2,}(?:[ '’-]\p{Lu}+)*\s*:/u);
  return (who > 0 ? body.slice(0, who + 1) : body).replace(/\s+/g, " ").trim().slice(0, 900);
}

/** shot N as the writer wrote it for the camera ("Shot 6 [17-21s]: …"), without its talk and its sounds: far more exact than the script's short line. "" when the prompt has no such shot */
export function shotIn(story: string, n: number): string {
  const m = String(story || "").match(new RegExp(`\\bShot ${n}\\b[^:\\]]*\\]?\\s*:\\s*([^]*?)(?=\\s*Hard cut\\b|\\s*Shot ${n + 1}\\b|$)`, "i"));
  return (m ? m[1] : "").replace(/[^.!?\n]*\bsays?\b[^"“]*["“][^"”]*["”]\.?/gi, " ").replace(/\s+/g, " ").trim();
}

/** what the script says somebody wears (their "cast" line: "OMAR, a … man, wearing a rust flannel shirt and jeans"); "" when it does not say */
export function wearIn(cast: ReadonlyArray<unknown> | null | undefined, name: string): string {
  const t = name.trim().toLowerCase(), line = (cast || []).map(String).find((c) => { const h = c.trim().toLowerCase(); return h.startsWith(t) && !/[\p{L}\p{N}]/u.test(h.charAt(t.length)); }) || "";
  return (line.match(/\b(?:wearing|dressed in)\s+([^.;]{6,220})/i)?.[1] || "").replace(/\s+/g, " ").trim();
}

/** the film's own words for the hour and the light, out of its map: a long paragraph hid "night" from the artist, and a horror cabin was drawn in daylight (12-24) */
export const lightIn = (map: string): string => (String(map || "").match(/[^.!?]+[.!?]?/g) || []).map((x) => x.trim()).filter((x) => /\b(?:night|midnight|day|daylight|dawn|dusk|evening|morning|afternoon|noon|sunset|sunrise|sun|sunlight|moon|moonlight|lamp|lamps|candle|candles|bulb|bulbs|streetlamp|streetlight|dark|only light)\b/i.test(x)).join(" ").slice(0, 420);

export type BoardPerson = { name: string; wear?: string; creature?: boolean };

export function boardShotAsk(o: { visual: string; where: string; map: string; people: BoardPerson[]; /** the first place's picture is the last reference */ before?: boolean; fix?: string; hint?: string }): string {
  const who = o.people.map((p, i) => `Reference image ${i + 1} is ${p.name}: ${p.creature ? "exactly this creature, in every detail, full size" : `the same face, hair, skin and age${p.wear ? `, wearing ${p.wear}` : ", wearing exactly what they wear there"}`}.`).join(" ");
  return [
    "One frame of a film, a real photograph shot on a 35mm lens. The picture fills the whole frame, edge to edge.",
    lightIn(o.map) ? `THE HOUR AND THE LIGHT, before anything else: ${lightIn(o.map)} What is seen through any door or window is in that same hour.` : "",
    `THE SHOT, exactly as written, with its camera position, its distance, who faces which way and what is at screen left and screen right: ${o.visual.replace(/\s+/g, " ").trim().slice(0, 900)}`,
    o.where ? `THE PLACE, with every one of these things in view, as many as it says: ${o.where.replace(/\s+/g, " ").trim().slice(0, 400)}` : "",
    o.map ? `WHERE EVERYTHING IS IN THIS FILM (keep these sides; show only what this shot sees): ${o.map}` : "",
    "DISTANCE: what the shot calls far, small or in the distance is a tiny cluster of light on the horizon, under a twentieth of the picture's height, hundreds of metres away with empty ground all the way to it: no single tent, table or face can be made out in it. What it calls near is near. In a WIDE shot everybody is seen whole, head to shoes, no taller than half the picture, with the place all round them. Whoever walks or runs a road, a path or a corridor goes ALONG its length, never across it: seen from the side, the road itself runs left to right across the picture, under their feet and on to where they are going.",
    // (12-30, "The Tie Thing": the cat bride stood as in her portrait, arms down, AND held the shot's bouquet with two more arms — the film opened on it and kept all four)
    who ? `WHO: ${who} One of each, and nobody else by name. HOW THEY STAND IS THE SHOT'S, never their reference image's: each has exactly two arms and two hands, doing what the shot says, and no second pair hangs at their sides.` : "Nobody named is in this shot.",
    o.before ? `The last reference image is the place they come from, as this film has already shown it: wherever that place is seen here, it is that same place in the same light. Take nothing else from it, not its camera and not how anybody stands. If it shows the new place far off, they have reached that place now: it is here, around them, and nothing of it is left in the distance.` : "",
    o.hint ? `The light and colour: ${o.hint.replace(/\s+/g, " ").trim().slice(0, 240)}` : "",
    o.fix ? `THE LAST TRY WAS WRONG, put this right: ${o.fix}` : "",
    "It is the moment itself, caught mid-action: nobody poses or looks into the lens unless the shot says so. No writing on the picture.",
  ].filter(Boolean).join("\n");
}

/** FOUR QUESTIONS, NO MORE (12-24 — the owner: "arent the checks fucking it up": it had grown to eight and three draws, and mended nothing the writer had not already put right) */
export const boardShotLook = (o: { visual: string; map: string; names: string[] }): string =>
  `This picture should be this shot of a film: "${o.visual.replace(/"/g, "'").replace(/\s+/g, " ").slice(0, 900)}" Answer with JSON only: {"bars": true|false, "way": true|false, "count": true|false, "far": true|false, "why": "..."}. bars: a flat black strip runs along the whole top or bottom edge, as in a letterboxed film (a dark sky is not a strip). way: false only when the people plainly face or go away from what the shot says they go toward, or step across a road they should be going along. count: ${o.names.length ? `${o.names.join(", ")} are there once each, nobody twice` : "nobody stands out as a main character"}. far: false only when something the shot calls far or small in the distance is a few steps from the people. When the shot does not say, or you are not sure, answer as if right. why: at most 30 words, what to change, "" when all is right.`;

/** null: it could not be read, and the picture is kept */
export function boardShotVerdict(raw: string): { ok: boolean; faults: number; why: string } | null {
  const m = String(raw || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]) as Record<string, unknown>;
    if (typeof j.way !== "boolean") return null;
    const bars = j.bars === true, bad = [bars, j.way === false, j.count === false, j.far === false].filter(Boolean).length;
    return { ok: !bad, faults: bad, why: [bars ? "The picture must reach the very top and bottom edge, with no black strips." : "", String(j.why || "").replace(/\s+/g, " ").trim().slice(0, 240)].filter(Boolean).join(" ") };
  } catch { return null; }
}
