/* The Kling bench's rules (routes/web.lab.kling.tsx), kept pure so they are tested: which endpoints it may call, and the
 * check that every file a request names is OUR file. */

/** The only requests the bench makes: the acted take as it is made today, the same take with the cast handed to Kling as
 *  ELEMENTS (both tiers), and the call that turns a voice sample into a Kling voice id. */
export const BENCH_ENDPOINTS: readonly string[] = [
  "fal-ai/kling-video/o3/pro/image-to-video",
  "fal-ai/kling-video/o3/pro/reference-to-video",
  "fal-ai/kling-video/o3/standard/reference-to-video",
  "fal-ai/kling-video/create-voice",
];

/** …and KLING 4 (2026-12-06 — the lean scene engine, lean-scenes.ts): a whole scene as one call, tried by hand first —
 *  `kling/v4/reference-to-video` (multi_prompt, elements with voice_id, 1080p, $0.235 a second) and its Flash (one prompt,
 *  no voices, 720p, $0.094). A list of its own beside the pinned one above; the bench takes either (benchEndpointOk). */
export const BENCH_KLING4_ENDPOINTS: readonly string[] = [
  "kling/v4/reference-to-video",
  "kling/v4/flash/reference-to-video",
];
/** …and a stock actor's OWN designed voice (ttv-…, which lives only on our fal account) reading a script — to record a new
 *  voice.mp3 for an actor whose sample was read flat (2026-12-06, the owner: "its still kind of flat" — OMAR's sample spans
 *  4 semitones, and a Kling clone copies the reading it was made from). */
export const BENCH_VOICE_ENDPOINTS: readonly string[] = ["fal-ai/minimax/speech-02-hd", /** one test clone, of a made-up stock voice (the owner, 12-24: does a voice cloned on fal speak where ours speak?) */ "fal-ai/minimax/voice-clone"];
/** …and WAN FROM WORDS ALONE (the owner, 12-23: "send just mehroz prompt to wan and see what happens without our guards") */
export const BENCH_WAN_ENDPOINTS: readonly string[] = ["alibaba/wan-3.0/text-to-video", /** the music video's shot, silent as it is filmed today, and the same engine given the song (the owner, 2027-01-02: the rappers' hands "not to the beat") */ "alibaba/wan-3.0/image-to-video", "alibaba/wan-3.0/reference-to-video"];
/** …and the lip-sync every singing shot goes through after */
export const BENCH_SYNC_ENDPOINTS: readonly string[] = ["fal-ai/sync-lipsync/v2/pro"];
/** Is this one of the bench's endpoints? */
export const benchEndpointOk = (endpoint: string): boolean => BENCH_ENDPOINTS.includes(endpoint) || BENCH_KLING4_ENDPOINTS.includes(endpoint) || BENCH_VOICE_ENDPOINTS.includes(endpoint) || BENCH_WAN_ENDPOINTS.includes(endpoint) || BENCH_SYNC_ENDPOINTS.includes(endpoint);

/** Requests one server process will make before it refuses (a runaway loop costs at most this many takes). */
export const BENCH_MAX_SUBMITS = 40;

const OUR_PATH = /^\/(?:renders|kits|avatars|voices|voice-samples|cast-elements)\/[\w.~\-/]+\.(?:jpe?g|png|webp|mp4|mp3|wav|m4a)$/i;
const FAL_FILES = /^(?:[\w-]+\.)*fal\.media$/i;

/** Every string in the request that looks like a file: a path of ours becomes a full URL on our site; a full URL must
 *  already be on our site or fal's file store. Anything else refuses the whole request. Text (prompts) passes as it is. */
export function benchBody(raw: unknown, base: string): { ok: true; input: Record<string, unknown> } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "input must be a JSON object" };
  let ourHost = "";
  try { ourHost = new URL(base).host; } catch { return { ok: false, error: "this server does not know its own address" }; }
  let bad = "";
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") {
      const s = v.trim();
      if (s.startsWith("/")) {
        if (s.startsWith("//") || !OUR_PATH.test(s.split("?")[0])) { bad = bad || s; return v; }
        return base + s;
      }
      if (/^https?:\/\//i.test(s)) {
        let host = "";
        try { host = new URL(s).host; } catch { bad = bad || s; return v; }
        if (host !== ourHost && !FAL_FILES.test(host)) bad = bad || s;
        return s;
      }
      return v;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  const input = walk(raw) as Record<string, unknown>;
  return bad ? { ok: false, error: `not one of our files: ${bad.slice(0, 120)}` } : { ok: true, input };
}
