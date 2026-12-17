/* HORROR'S ENDING, FILMED FROM THE CAST (the owner, 2026-12-17: "set it up hurry tf up").
 *
 * Narrated Video's scenes are filmed by Kling 4 from the cast's own pictures (ref-engines.ts → fromCastSceneTake): the
 * build-up, the creature moving on the people, the people fleeing away from it. The acted film's horror ending kept its
 * older sighting machinery (acted-staging.ts → SIGHT_MOVES: "a few slow steps at most — never running, never reaching"),
 * and two test films in a row ended on the creature standing still at the back of the room.
 *
 * So the LAST shot of a horror acted film, when nobody speaks in it, is asked of the same engine the narrated films use:
 * the place, the shot's own VISUAL as its action, and each person's and the creature's pictures. Any failure — no pictures,
 * no engine, a take that fails in the queue — returns "" and the shot is made exactly as before. A provider's refusal is
 * the answer and is not asked again in other words. ACTED_HORROR_EVENT_TAKE=off turns it off. */
import { falEnabled, falVideoPoll } from "./fal-video.server";
import { fromCastSceneTake } from "./ref-engines";
import { actedEventTakeOn, eventCastOf, type Actor } from "./acted-event-take";

const POLL_MS = 10 * 60 * 1000;

/** The ending take: the clip's URL, or "" to make the shot as before. */
export async function horrorEventTake(o: { actors: ReadonlyArray<Actor>; base: string; place: string; visual: string; seconds: number; aspect: string; thing?: string | null; stage: string }): Promise<string> {
  if (!actedEventTakeOn() || !falEnabled() || !o.base || !o.visual.trim()) return "";
  const cast = eventCastOf(o.actors, o.base, o.thing);
  if (!cast.some((c) => c.creature)) return "";
  const take = fromCastSceneTake({ engine: "kling4", place: o.place || o.visual, cast, action: o.visual, told: Math.max(5, Math.round(o.seconds)), aspect: o.aspect });
  if (!take.ok) { console.error(`[testmovie] ${o.stage}: no ending take (${take.error}) — made as before`); return ""; }
  try {
    const res = await fetch(`https://queue.fal.run/${take.take.endpoint}`, { method: "POST", headers: { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(take.take.input) });
    const text = await res.text();
    if (!res.ok) throw new Error(`Kling 4 answered ${res.status}: ${text.slice(0, 300)}`);
    const id = String((JSON.parse(text) as { request_id?: string }).request_id || "");
    if (!id) throw new Error("no request id");
    console.log(`[testmovie] ${o.stage}: the horror ending filmed from the cast (${cast.map((c) => c.name).join(", ")}) on Kling 4`);
    return await falVideoPoll(take.take.endpoint, id, POLL_MS);
  } catch (e) {
    console.error(`[testmovie] ${o.stage}: the ending take failed — made as before: ${e instanceof Error ? e.message.slice(0, 240) : e}`);
    return "";
  }
}
