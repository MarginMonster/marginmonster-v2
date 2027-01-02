/* EVERY CAMERA MOVE IS A FEELING — the owner's handoff, 2027-01-02: "RULE 2: EVERY CAMERA MOVE IS A FEELING. Push in: now it matters.
 * Pull out: now you're alone. Crane up: the world is bigger. Tracking: come with me. Orbit: you're the hero. Handheld: something's wrong.
 * Dolly zoom: the floor just dropped. Stronger move = stronger feeling." A shot's move used to be its place in the shot list's — the first
 * shot pushed in, the fifth orbited, whatever was being sung. Now it is chosen from the words sung in that shot: the writer reads the
 * whole lyric, finds the chorus and the build, and gives each shot the one move that feels like it. One move a shot; one dolly zoom a
 * video at most. This file is the plain half; asking the writer is mv-camera.server.ts. Whatever goes wrong, a shot keeps the move it
 * always had. Off: MV_MOVES=off. */
export type MoveKey = "push" | "pull" | "crane" | "track" | "orbit" | "handheld" | "dolly";
export type Move = { move: MoveKey; strong: boolean };
export type MoveShot = { n: number; singing: boolean; lyric: string; visual: string };
export const MOVES: Record<MoveKey, { feel: string; soft: string; strong: string }> = {
  push: { feel: "push in: now it matters", soft: "a slow, steady push in toward them", strong: "a fast, committed push in toward them" },
  pull: { feel: "pull out: now they are alone", soft: "a slow pull back away from them, the place opening up around them", strong: "a fast pull back that leaves them small in the place" },
  crane: { feel: "crane up: the world is bigger", soft: "a crane shot rising slowly above them, the place spreading out below", strong: "a crane shot sweeping high up above the whole place" },
  track: { feel: "tracking: come with me", soft: "a tracking shot gliding alongside them", strong: "a fast tracking shot racing alongside them" },
  orbit: { feel: "orbit: they are the hero", soft: "a slow orbit around them", strong: "a quick, sweeping orbit around them" },
  handheld: { feel: "handheld: something is wrong, or it is raw and close", soft: "a close handheld camera, breathing and slightly unsteady", strong: "a rough, restless handheld camera, close in" },
  dolly: { feel: "dolly zoom: the floor just dropped", soft: "a dolly zoom: the camera pulls back while the lens zooms in, so they keep their size and the background rushes away", strong: "a dolly zoom: the camera pulls back while the lens zooms in, so they keep their size and the background rushes away" },
};
export const MOVE_KEYS = Object.keys(MOVES) as MoveKey[];
/** a singer's mouth has to be read: nothing that lifts the camera off them or bends the picture */
const SINGING_OK: ReadonlySet<MoveKey> = new Set(["push", "pull", "orbit", "track", "handheld"]);
export const movesOn = (env: Record<string, string | undefined> = process.env): boolean => (env.MV_MOVES || "").trim().toLowerCase() !== "off";

/** What the writer is asked: one move for every shot, from what is sung in it. */
export function movesAsk(o: { genreLabel: string; shots: ReadonlyArray<MoveShot> }): string {
  return `You are the director of photography on a ${o.genreLabel} music video. Every camera move is a feeling:\n${MOVE_KEYS.map((k) => `• ${k} — ${MOVES[k].feel}`).join("\n")}\n\n` +
    `Read the whole lyric below first: find the chorus (the lines that come back), the build into it, and any breakdown. Then give every shot the ONE move whose feeling is the feeling of the words sung in it.\n` +
    `• A verse mostly tracks or pushes in slowly. A build cranes up or pushes in. A chorus orbits. A breakdown, or a line about being alone or hurt, pulls out or goes handheld. These are where to start, not a rule: the words of the shot decide.\n` +
    `• "strong" is true only where the feeling is strong — the chorus, the biggest line. A stronger move is a stronger feeling, and a video that is all strong moves feels like nothing: most shots are false.\n` +
    `• dolly: once in the whole video at most, on its single biggest moment, and only in a CUT shot. Most videos have none.\n` +
    `• A SINGING shot faces the camera and its mouth must be read: push, pull, orbit, track or handheld only.\n` +
    `• Never the same move in three shots running.\n\n` +
    o.shots.map((s) => `SHOT ${s.n} — ${s.singing ? "SINGING" : "CUT"} — sung: "${s.lyric.replace(/["\s]+/g, " ").trim().slice(0, 160) || "(no words)"}" — ${s.visual.replace(/\s+/g, " ").slice(0, 180)}`).join("\n");
}
export const MOVES_SCHEMA = { type: "object", properties: { shots: { type: "array", items: { type: "object", properties: { n: { type: "integer" }, move: { type: "string", enum: ["push", "pull", "crane", "track", "orbit", "handheld", "dolly"] }, strong: { type: "boolean" } }, required: ["n", "move", "strong"], additionalProperties: false } } }, required: ["shots"], additionalProperties: false } as const;

/** What is taken of the answer: a real move for a real shot; a singer never craned over or bent; one dolly zoom, on a cut shot. */
export function readMoves(raw: unknown, shots: ReadonlyArray<MoveShot>): Record<number, Move> {
  const out: Record<number, Move> = {};
  let list = (raw as { shots?: unknown } | null)?.shots;
  if (typeof list === "string") { try { const j = JSON.parse(list) as unknown; list = Array.isArray(j) ? j : (j as { shots?: unknown } | null)?.shots; } catch { list = []; } }
  let dolly = false;
  for (const s of Array.isArray(list) ? (list as Array<{ n?: unknown; move?: unknown; strong?: unknown }>) : []) {
    const shot = shots.find((x) => x.n === Number(s?.n));
    let move = String(s?.move || "") as MoveKey;
    if (!shot || out[shot.n] || !MOVES[move]) continue;
    if (shot.singing && !SINGING_OK.has(move)) move = "push";
    if (move === "dolly") { if (dolly) move = "push"; else dolly = true; }
    out[shot.n] = { move, strong: s?.strong === true && !shot.singing };
  }
  return out;
}
/** How the engine is told it. "" = leave the shot the move it had: nothing chosen, or a close-up of a singing face, which is held
 *  almost still so the lips can be matched. */
export function camSaid(m: Move | undefined, singing: boolean, frame: string): string {
  if (!m || !MOVES[m.move]) return "";
  if (singing && /close-?up/i.test(frame) && !/medium close-?up/i.test(frame)) return "";
  return MOVES[m.move][m.strong && !singing ? "strong" : "soft"];
}
