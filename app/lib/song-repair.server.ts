/* REPAIR A SONG INSTEAD OF MAKING IT AGAIN (the owner, 2027-01-01: "they get a song and it's really close but they want to change it …
 * could a prompt be sent for a repair instead of total reroll").
 *
 * Two engines of the same house on fal (their own pages, read that day):
 *   fix a part   mureka/api/song/edit — sings new words over one stretch of the song (3 seconds or longer) and leaves the rest. $0.10
 *   new beat     mureka/v9.5/song/remix — the same words over music described afresh. $0.50
 * Either takes the song by an id from their upload ($0.01, 10 MB at most, good only for the purpose it was uploaded for).
 * NOT in front of a customer: on the operator's bench (api.lab-song-repair.tsx) until the owner has heard it. */

const EDIT = "mureka/api/song/edit", REMIX = "mureka/v9.5/song/remix", UPLOAD = "mureka/api/files/upload";
export const MIN_REPAIR_MS = 3000;

type Obj = Record<string, unknown>;
const auth = () => ({ Authorization: `Key ${process.env.FAL_KEY}`, "content-type": "application/json" });

/** One call on fal's queue, followed to its end. A lost status read is asked again; a deadline is a failure, never an answer. */
async function run(model: string, input: Obj, maxMs: number): Promise<Obj> {
  if (!process.env.FAL_KEY) throw new Error("FAL_KEY not set");
  const sent = await fetch(`https://queue.fal.run/${model}`, { method: "POST", headers: auth(), body: JSON.stringify(input) });
  if (!sent.ok) throw new Error(`${model} ${sent.status}: ${(await sent.text()).slice(0, 240)}`);
  const q = (await sent.json()) as { status_url?: string; response_url?: string };
  if (!q.status_url || !q.response_url) throw new Error(`${model}: no queue address`);
  const until = Date.now() + maxMs;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, 2500));
    const st = await fetch(q.status_url, { headers: auth() }).then((r) => (r.ok ? (r.json() as Promise<{ status?: string }>) : null)).catch(() => null);
    if (st?.status !== "COMPLETED") continue;
    const res = await fetch(q.response_url, { headers: auth() });
    if (!res.ok) throw new Error(`${model} ${res.status}: ${(await res.text()).slice(0, 240)}`);
    return (await res.json()) as Obj;
  }
  throw new Error(`${model}: no answer in ${Math.round(maxMs / 1000)} s`);
}

async function upload(songUrl: string, purpose: "audio" | "remix"): Promise<string> {
  const id = (await run(UPLOAD, { file_url: songUrl, purpose }, 3 * 60_000)).id;
  if (typeof id !== "string" || !id) throw new Error("the song could not be handed over");
  return id;
}
const audioOf = (out: Obj): string => {
  const a = out.audio as { url?: unknown } | undefined;
  if (typeof a?.url !== "string" || !/^https:\/\//.test(a.url)) throw new Error("no song came back");
  return a.url;
};

/** New words over one stretch of the song; everything before and after is left as it was sung. */
export async function repairPart(o: { songUrl: string; startMs: number; endMs: number; words: string }): Promise<string> {
  const a = Math.max(0, Math.round(o.startMs)), b = Math.round(o.endMs);
  if (!(b - a >= MIN_REPAIR_MS)) throw new Error("a part has to be three seconds or longer");
  if (!o.words.trim()) throw new Error("no words to sing");
  return audioOf(await run(EDIT, { upload_audio_id: await upload(o.songUrl, "audio"), edit_start: a, edit_end: b, lyrics: o.words.trim() }, 8 * 60_000));
}
/** The same words over another beat. */
export async function remixBeat(o: { songUrl: string; beat: string; words: string }): Promise<string> {
  return audioOf(await run(REMIX, { upload_audio_id: await upload(o.songUrl, "remix"), prompt: o.beat.trim().slice(0, 1024), lyrics: o.words.trim().slice(0, 5000), num_outputs: 1 }, 10 * 60_000));
}
