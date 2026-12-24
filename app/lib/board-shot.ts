/* THE STORYBOARD DRAWS THE SHOT THE WRITER WROTE (2026-12-23 — "Someone Is Sweeping": the script said a side view, walking toward the market lights at
 * the right; the board drew its old "two people, medium shot, both faces to us" with the lights BEHIND them, black bars and all, and the film, which
 * opens on that picture, had them walking away from where they were going). A one-take film's board picture is its shot: camera, sides, distances. */

/** the part of the writer's own prompt that says what never changes (the map, the light) */
export function mapOf(story: string): string {
  const s = String(story || ""), at = s.search(/\bFIXED\s*:/i), shots = s.search(/\bShot 1\b/i);
  if (at < 0 || shots < at) return "";
  // (up to the first person's own look, "OMAR: a warm …" — on its own line or in one long paragraph)
  const body = s.slice(at, shots).replace(/^FIXED\s*:\s*/i, ""), who = body.search(/(?:^|[\n.]\s*)(?:The |THE )?\p{Lu}{2,}(?:[ '’-]\p{Lu}+)*\s*:/u);
  return (who > 0 ? body.slice(0, who + 1) : body).replace(/\s+/g, " ").trim().slice(0, 900);
}

/** shot N as the writer wrote it for the camera ("Shot 6 [17-21s]: …"), without its talk and its sounds: far more exact than the script's short line. "" when the prompt has no such shot */
export function shotIn(story: string, n: number): string {
  const m = String(story || "").match(new RegExp(`\\bShot ${n}\\b[^:\\]]*\\]?\\s*:\\s*([^]*?)(?=\\s*Hard cut\\b|\\s*Shot ${n + 1}\\b|$)`, "i"));
  return (m ? m[1] : "").replace(/[^.!?\n]*\bsays?\b[^"“]*["“][^"”]*["”]\.?/gi, " ").replace(/\s+/g, " ").trim();
}

export type BoardPerson = { name: string; wear?: string; creature?: boolean };

export function boardShotAsk(o: { visual: string; where: string; map: string; people: BoardPerson[]; /** the first place's picture is the last reference */ before?: boolean; fix?: string; hint?: string }): string {
  const who = o.people.map((p, i) => `Reference image ${i + 1} is ${p.name}: ${p.creature ? "exactly this creature, in every detail, full size" : `the same face, hair, skin and age${p.wear ? `, wearing ${p.wear}` : ", wearing exactly what they wear there"}`}.`).join(" ");
  return [
    "One frame of a film, a real photograph shot on a 35mm lens. The picture fills the whole frame, edge to edge.",
    `THE SHOT, exactly as written, with its camera position, its distance, who faces which way and what is at screen left and screen right: ${o.visual.replace(/\s+/g, " ").trim().slice(0, 900)}`,
    o.where ? `THE PLACE: ${o.where.replace(/\s+/g, " ").trim().slice(0, 400)}` : "",
    o.map ? `WHERE EVERYTHING IS IN THIS FILM (keep these sides; show only what this shot sees): ${o.map}` : "",
    "COUNT THE THINGS: when the shot says one jacket, one lamp or one key, there is exactly one in the whole picture: a rack with one jacket on it is otherwise bare, with nothing like it hanging, lying or stacked anywhere near.",
    "DISTANCE: what the shot calls far, small or in the distance is a tiny cluster of light on the horizon, under a twentieth of the picture's height, hundreds of metres away with empty ground all the way to it: no single tent, table or face can be made out in it. What it calls near is near. In a WIDE shot everybody is seen whole, head to shoes, no taller than half the picture, with the place all round them. Whoever walks or runs a road, a path or a corridor goes ALONG its length, never across it: seen from the side, the road itself runs left to right across the picture, under their feet and on to where they are going.",
    who ? `WHO: ${who} One of each, and nobody else by name.` : "Nobody named is in this shot.",
    o.before ? `The last reference image is the place they come from, as this film has already shown it: wherever that place is seen here, it is that same place in the same light. Take nothing else from it, not its camera and not how anybody stands. If it shows the new place far off, they have reached that place now: it is here, around them, and nothing of it is left in the distance.` : "",
    o.hint ? `The light and colour: ${o.hint.replace(/\s+/g, " ").trim().slice(0, 240)}` : "",
    o.fix ? `THE LAST TRY WAS WRONG, put this right: ${o.fix}` : "",
    "It is the moment itself, caught mid-action: nobody poses or looks into the lens unless the shot says so. No writing on the picture.",
  ].filter(Boolean).join("\n");
}

export const boardShotLook = (o: { visual: string; map: string; names: string[] }): string =>
  `This picture should be this shot of a film: "${o.visual.replace(/"/g, "'").replace(/\s+/g, " ").slice(0, 900)}"${o.map ? ` The film's map: "${o.map.replace(/"/g, "'")}"` : ""} Answer with JSON only: {"bars": true|false, "way": true|false, "sides": true|false, "count": true|false, "far": true|false, "along": true|false, "things": true|false, "why": "..."}. bars: a flat black strip runs along the whole top or bottom edge, as in a letterboxed film (a dark sky with stars, haze, trees or lamps in it is not a strip). way: the people face and move the way the shot says; false when they walk away from what the shot says they walk toward, or it is behind them, or they cross a road the shot has them walk along. sides: what the shot puts at screen left is at the left and at screen right at the right. count: ${o.names.length ? `${o.names.join(", ")} are there once each, nobody twice, and no place is in the picture twice (the same market or house both here and far away)` : "nobody stands out as a main character"}. far: what the shot calls far, small or in the distance is tiny and a long way off, not a few steps from the people; what it calls near is near. things: count each thing the shot gives a number to or calls the one, the only or the last; false when there are more or fewer (one jacket on a rack, and other clothes hang beside or behind it). along: look at the lines and edges of the road, path or corridor they are on, then at their feet: they go the way those lines run. false when they step from one side of it to the other, over its middle line; true when there is no road, or the shot has them cross it. Judge only what the shot says; when it does not say, answer as if right. why: at most 30 words, what to change, "" when all is right.`;

/** null: it could not be read, and the picture is kept */
export function boardShotVerdict(raw: string): { ok: boolean; faults: number; why: string } | null {
  const m = String(raw || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]) as Record<string, unknown>;
    if (typeof j.way !== "boolean") return null;
    const bars = j.bars === true, bad = [bars, j.way === false, j.sides === false, j.count === false, j.far === false, j.along === false, j.things === false].filter(Boolean).length;
    const why = [bars ? "The picture must reach the very top and bottom edge, with no black strips." : "", j.along === false ? "They were crossing the road: put the camera at the roadside so the road runs left to right across the picture, and they walk along it." : "", j.things === false ? "There were more of a thing than the shot says: draw only that one, and leave everything around it bare." : "", String(j.why || "").replace(/\s+/g, " ").trim().slice(0, 240)].filter(Boolean).join(" ");
    return { ok: !bad, faults: bad, why };
  } catch { return null; }
}
