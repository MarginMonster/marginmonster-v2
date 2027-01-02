/* EVERY CAMERA MOVE IS A FEELING, the half that asks (mv-camera.ts says why). A cent and a few seconds a video, beside its other first
 * steps. Never costs a video anything else: whatever goes wrong here, its shots move as they always did. */
import { anthropicText } from "./anthropic.server";
import { MOVES_SCHEMA, movesAsk, movesOn, readMoves, type Move, type MoveShot } from "./mv-camera";

export async function movesFor(o: { genreLabel: string; shots: MoveShot[] }): Promise<Record<number, Move>> {
  if (!movesOn() || o.shots.length < 2) return {};
  try {
    const raw = await anthropicText(movesAsk(o), { model: "claude-sonnet-5", maxTokens: 500 + o.shots.length * 60, jsonSchema: { name: "moves", schema: MOVES_SCHEMA as unknown as Record<string, unknown>, strict: true } });
    let got: Record<number, Move> = {};
    try { got = readMoves(JSON.parse(raw), o.shots); } catch { /* not an answer: said below */ }
    if (!Object.keys(got).length) console.error(`[mv-camera] nothing could be taken of the answer: ${raw.replace(/\s+/g, " ").slice(0, 240)}`);
    else console.log(`[mv-camera] ${Object.keys(got).length} of ${o.shots.length} shots have their move: ${o.shots.map((s) => (got[s.n] ? `${got[s.n].move}${got[s.n].strong ? "!" : ""}` : "-")).join(" ")}`);
    return got;
  } catch (e) { console.error(`[mv-camera] filmed with the shot list's moves: ${e instanceof Error ? e.message.slice(0, 160) : e}`); return {}; }
}
